import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries } from '../../data';
import { getHeritages } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { collectSituationalEffects } from '../../utils/situationalEffects';
import { getOriginChoices } from '../../utils/originGrants';
import { foundrySlug } from '../../utils/foundrySlug';
import { getActiveRules, manualRuleKey } from '../../utils/activeRules';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

/* Una scelta di retaggio decide da sola le regole che la nominano («swimming-animal:aquatic»): prima della scelta il pannello
 * mostrava una riga da spuntare per ogni opzione, che non attivava nulla di non gia' coperto dalla scelta (e «Water Dwelling» in inglese). */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const optionNames = (name: string): string[] => ((getHeritages().find(h => h.name === name)!.rules ?? []) as Array<Record<string, unknown>>)
    .filter(r => r.key === 'ChoiceSet' && typeof r.rollOption === 'string' && Array.isArray(r.choices)).map(r => r.rollOption as string);
const HERITAGES = () => getHeritages().filter(h => optionNames(h.name).length > 0);

const sheet = (name: string, heritageChoices?: Record<string, string>): Character => {
    const heritage = getHeritages().find(h => h.name === name)!;
    const ancestry = ancestries.find(a => foundrySlug(a.name) === heritage.ancestrySlug) ?? ancestries.find(a => a.name === 'Human')!;
    return recalculateCharacter({ ...createEmptyCharacter(), level: 20, ancestryId: ancestry.id, heritageId: heritage.id, ...(heritageChoices ? { heritageChoices } : {}) } as Character);
};
/** Rows of the panel whose condition still names an option of the heritage's own choice */
const rowsAskingTheChoice = (character: Character, options: string[]) => {
    const effects = collectSituationalEffects(character);
    const names = (atom: string) => options.some(o => atom.replace(/^not:/, '').startsWith(`${o}:`));
    return [
        ...[...effects.unresolved, ...effects.rollModifiers, ...effects.staticDegree, ...effects.staticRollTwice, ...effects.weaponDegree]
            .filter(e => e.rollAtoms.some(names)).map(e => `${e.kind}: ${e.rollAtoms.join(' & ')}`),
        ...effects.groups.filter(g => names(g.toggle)).map(g => `group: ${g.toggle}`),
    ];
};
const panel = (character: Character) => renderToStaticMarkup(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>);

describe('retaggi con una scelta: nessuna riga che chiede la scelta nel pannello situazionale', () => {
    it('i retaggi coperti sono quelli dei dati', () => {
        expect(HERITAGES().map(h => h.name)).toEqual(expect.arrayContaining(['Swimming Animal', 'Kijimuna Gnome']));
    });

    it('prima della scelta e con ognuna delle scelte, nessuna riga nomina le opzioni del retaggio', () => {
        const found: string[] = [];
        for (const heritage of HERITAGES()) {
            const options = optionNames(heritage.name);
            found.push(...rowsAskingTheChoice(sheet(heritage.name), options).map(r => `${heritage.name}, senza scelta: ${r}`));
            for (const choice of getOriginChoices('heritage', heritage.id)) {
                for (const option of choice.options) {
                    found.push(...rowsAskingTheChoice(sheet(heritage.name, { [choice.flag]: option.value }), options).map(r => `${heritage.name}, ${option.value}: ${r}`));
                }
            }
        }
        expect(found.join('\n')).toBe('');
    }, 60000);

    it('Animale Nuotatore: senza scelta il pannello non ha righe di Velocità né testo inglese', () => {
        const html = panel(sheet('Swimming Animal'));
        expect(html).not.toMatch(/Water Dwelling|solo se: Acquatico/);
        expect(sheet('Swimming Animal').speed.swim ?? 0).toBe(0);
    });

    it('la scelta applica da sola le Velocità', () => {
        expect(sheet('Swimming Animal', { swimmingAnimal: 'water-dwelling' }).speed).toMatchObject({ land: 20, swim: 20 });
        expect(sheet('Swimming Animal', { swimmingAnimal: 'aquatic' }).speed.swim).toBe(30);
        expect(panel(sheet('Swimming Animal', { swimmingAnimal: 'water-dwelling' }))).not.toMatch(/Water Dwelling/);
    });

    // Il ricalcolo non legge la vecchia riga del nuoto spuntata a mano (la riga per toglierla non c'è più):
    // al caricamento la migrazione la trasforma nella scelta (utils/heritageChoiceMigration.test.ts)
    it('Gnomo Kijimuna: nel ricalcolo la vecchia spunta a mano della riga del nuoto non basta, con o senza la scelta', () => {
        const base = sheet('Kijimuna Gnome');
        const swimRule = getActiveRules(base).find(r => r.source.kind === 'heritage' && r.rule.key === 'BaseSpeed' && JSON.stringify(r.rule.predicate).includes('kijimuna-gnome:swim'))!;
        const key = manualRuleKey(swimRule.source, swimRule.rule);
        const climb = getOriginChoices('heritage', base.heritageId).find(c => c.options.some(o => o.value === 'climb'))!;
        for (const choices of [undefined, { [climb.flag]: 'climb' }]) {
            const saved = recalculateCharacter({ ...sheet('Kijimuna Gnome', choices), activeToggles: [key] });
            expect(saved.speed.swim ?? 0, JSON.stringify(choices)).toBe(0);
            expect(saved.activeToggles).toContain(key);
        }
    });

    it('Gnomo Kijimuna: nel pannello in italiano, con la scalata scelta, niente condizioni in inglese', () => {
        const flag = getOriginChoices('heritage', getHeritages().find(h => h.name === 'Kijimuna Gnome')!.id).find(c => c.options.some(o => o.value === 'climb'))!.flag;
        const text = panel(sheet('Kijimuna Gnome', { [flag]: 'climb' })).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '\'');
        // «Kijimuna» e' nel nome italiano; cio' che non deve comparire sono lo slug dell'opzione e le parole inglesi
        expect(text.replace(/\s+/g, ' ')).toContain('(Gnomo Kijimuna; solo se: Azione: Scalare)');
        expect(text).not.toMatch(/kijimuna-gnome|kijimuna gnome|\bclimb\b|\baction\b|\bsuccess\b|only if/i);
    });

    it('Gnomo Kijimuna: scelta la scalata, il successo che diventa critico resta sul tiro di Scalare', () => {
        const choice = getOriginChoices('heritage', getHeritages().find(h => h.name === 'Kijimuna Gnome')!.id).find(c => c.options.some(o => o.value === 'climb'))!;
        const effects = collectSituationalEffects(sheet('Kijimuna Gnome', { [choice.flag]: 'climb' }));
        const degree = effects.rollModifiers.filter(e => e.kind === 'degree' && e.source.name === 'Kijimuna Gnome');
        expect(degree.map(e => e.rollAtoms)).toEqual([['action:climb']]);
        const swim = getOriginChoices('heritage', getHeritages().find(h => h.name === 'Kijimuna Gnome')!.id).find(c => c.options.some(o => o.value === 'swim'))!;
        expect(sheet('Kijimuna Gnome', { [swim.flag]: 'swim' }).speed.swim).toBe(15);
    });
});
