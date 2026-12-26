import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries, backgrounds, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getEffectByName } from '../../data/effectLibrary';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getBuffBonus } from '../../utils/conditionModifiers';
import { calculateSavingThrow } from '../../utils/pf2e-math';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

/* Season of Ghosts, Famiglia «Litigiosa»: «you gain a +1 status bonus to your saving throws until the end of your next turn» quando
 * il fratello fallisce in modo critico. È una situazione del tavolo: il giocatore la accende nel pannello situazionale. L'effetto di
 * riferimento di Foundry è campaign-effects/season-of-ghosts/effect-bickering-family.json (FlatModifier saving-throw, status, +1). */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const TOGGLE = 'self:effect:bickering-family';
const NAMES = ['Close Ties', 'Folklore Enthusiast', 'Northridge Scholar', 'Outskirt Dweller', 'Southbank Traditionalist', 'Willowshore Urchin'];
const SAVES = ['fortitude', 'reflex', 'will'] as const;

const sheet = (background: string, backgroundChoices?: Record<string, string>, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id,
    backgroundId: backgrounds.find(b => b.name === background)!.id, ...(backgroundChoices ? { backgroundChoices } : {}), ...extra,
});
const BICKERING = { variant: 'family', variantFamily: 'bickering' };
const turn = (character: Character, on: boolean) => recalculateCharacter(setSituationToggle(character, TOGGLE, on));
const rows = (character: Character) => groupsForPanel(collectSituationalEffects(character).groups).filter(g => g.toggle === TOGGLE);
const saveBonuses = (character: Character) => SAVES.map(save => getBuffBonus(character.buffs, save));
const panel = (character: Character) => renderToStaticMarkup(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>)
    .replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '\'').replace(/\s+/g, ' ');

describe('Famiglia Litigiosa: interruttore del pannello situazionale', () => {
    it.each(NAMES)('%s: con «Litigiosa» c’è una riga, spenta; accesa dà +1 di status ai tre tiri salvezza', name => {
        const off = sheet(name, BICKERING);
        expect(rows(off)).toHaveLength(1);
        expect(rows(off)[0].on).toBe(false);
        expect(saveBonuses(off)).toEqual([0, 0, 0]);
        const on = turn(off, true);
        expect(rows(on)[0].on).toBe(true);
        expect(rows(on)[0].effects.map(e => [e.kind, e.value, e.bonusType, e.selectors, e.needsRoll, e.rollAtoms])).toEqual([['modifier', 1, 'status', ['saving-throw'], false, []]]);
        expect(saveBonuses(on)).toEqual([1, 1, 1]);
        // il numero che il giocatore vede sulla scheda
        expect(SAVES.map(save => calculateSavingThrow(on, save) - calculateSavingThrow(off, save))).toEqual([1, 1, 1]);
        expect(getBuffBonus(on.buffs, 'ac')).toBe(0);
        expect(saveBonuses(turn(on, false))).toEqual([0, 0, 0]);
    });

    it('con le altre scelte non c’è la riga e una spunta salvata non dà nulla', () => {
        const others: Array<Record<string, string> | undefined> = [
            undefined, { variant: 'none' }, { variant: 'family' }, { variant: 'family', variantFamily: 'typical' }, { variant: 'family', variantFamily: 'close-knit' },
            { variant: 'foundling' }, { variant: 'foundling', variantFoundling: 'bitter' },
            // il ramo lasciato: «Litigiosa» resta salvata ma non conta
            { variant: 'foundling', variantFamily: 'bickering' }, { variant: 'none', variantFamily: 'bickering' },
        ];
        for (const choices of others) {
            const character = sheet('Willowshore Urchin', choices, { activeToggles: [TOGGLE] });
            expect(rows(character), JSON.stringify(choices)).toEqual([]);
            expect(saveBonuses(character), JSON.stringify(choices)).toEqual([0, 0, 0]);
        }
    });

    it('un altro background con la stessa scelta salvata non ha la riga', () => {
        expect(rows(sheet('Guard', BICKERING))).toEqual([]);
    });

    it('il cumulo con gli altri bonus e penalità di status lo fa il motore', () => {
        const buff = (bonus: number) => ({ id: 'manuale', name: 'Prova', bonus, type: 'status' as const, selector: 'all-saves' as const, duration: 3, source: 'Custom' });
        expect(saveBonuses(turn(sheet('Close Ties', BICKERING, { buffs: [buff(2)] }), true))).toEqual([2, 2, 2]);
        expect(saveBonuses(turn(sheet('Close Ties', BICKERING, { buffs: [buff(1)] }), true))).toEqual([1, 1, 1]);
        expect(saveBonuses(turn(sheet('Close Ties', BICKERING, { buffs: [buff(-1)] }), true))).toEqual([0, 0, 0]);
    });

    it('un solo posto: niente tiro facoltativo, niente voce nella libreria Effetti, il ricalcolo ripetuto non raddoppia', () => {
        for (const character of [sheet('Close Ties', BICKERING), turn(sheet('Close Ties', BICKERING), true)]) {
            expect(listOptionalRollModifiers(character).filter(m => /bickering|close ties/i.test(JSON.stringify(m)))).toEqual([]);
            expect(collectSituationalEffects(character).unresolved.filter(u => /close ties/i.test(u.source.name))).toEqual([]);
        }
        const twice = recalculateCharacter(turn(sheet('Close Ties', BICKERING), true));
        expect(twice.buffs.filter(b => b.bonus === 1 && b.selector === 'all-saves')).toHaveLength(1);
        expect(getEffectByName('Bickering Family')).toBeUndefined();
    });

    /* Il ricalcolo ora legge i FlatModifier del background la cui condizione è vera. Oltre alla Litigiosa tocca tre background che nel
     * pannello avevano già i loro interruttori, finora senza effetto su nessun numero */
    it.each([
        // «outdoors in direct sunlight, you gain a +1 circumstance bonus to the skill check» (Fascinating Performance)
        ['Sun Dancer', ['fascinate-outdoors-in-bright-sun'], 'skill-performance', 1],
        // «during the night when you can see the moon… +1 circumstance bonus to Survival checks to discern weather»
        ['Tide Watcher', ['discern-weather', 'nighttime-with-visible-moon'], 'skill-survival', 1],
        // «…this bonus increases to +2 if you're in the vicinity of the ocean»
        ['Tide Watcher', ['discern-weather', 'nighttime-with-visible-moon', 'near-the-ocean'], 'skill-survival', 2],
        // «+2 circumstance bonus on the first skill check you attempt before the end of your turn to fulfill that wish»
        ['Wished Alive', ['make-a-wish'], 'skill-diplomacy', 2],
    ] as const)('%s con %j: %s sale di %i; spento, di niente', (name, toggles, selector, bonus) => {
        expect(getBuffBonus(sheet(name).buffs, selector)).toBe(0);
        const on = recalculateCharacter(toggles.reduce<Character>((character, atom) => setSituationToggle(character, atom, true), sheet(name)));
        expect(getBuffBonus(on.buffs, selector)).toBe(bonus);
        expect(getBuffBonus(recalculateCharacter(on).buffs, selector)).toBe(bonus);
        expect(saveBonuses(on)).toEqual([0, 0, 0]);
        const off = recalculateCharacter(toggles.reduce<Character>((character, atom) => setSituationToggle(character, atom, false), on));
        expect(getBuffBonus(off.buffs, selector)).toBe(0);
    });

    /* Simbionte Meccanico: «any time you attempt a skill check for the entity's skill, the GM can offer you a +1 circumstance bonus to the
     * check, as though the entity were Aiding you». L'abilità è la scelta del background: il selettore della regola la richiama */
    describe('Simbionte Meccanico: l’abilità dell’entità è la scelta del background', () => {
        const AIDING = 'entity-is-aiding';
        const aid = (character: Character, on = true) => recalculateCharacter(setSituationToggle(character, AIDING, on));
        const row = (character: Character) => groupsForPanel(collectSituationalEffects(character).groups).filter(g => g.toggle === AIDING);
        const bonuses = (character: Character) => [getBuffBonus(character.buffs, 'skill-diplomacy'), getBuffBonus(character.buffs, 'skill-athletics')];

        it('accesa, +1 di circostanza alla sola abilità scelta; spenta, niente', () => {
            const off = sheet('Mechanical Symbiosis', { entitySkill: 'diplomacy' });
            expect(row(off)).toHaveLength(1);
            expect(bonuses(off)).toEqual([0, 0]);
            const on = aid(off);
            expect(bonuses(on)).toEqual([1, 0]);
            expect(saveBonuses(on)).toEqual([0, 0, 0]);
            expect(bonuses(recalculateCharacter(on))).toEqual([1, 0]);
            expect(bonuses(aid(on, false))).toEqual([0, 0]);
        });

        it('la riga in italiano dice quale abilità', () => {
            const text = panel(sheet('Mechanical Symbiosis', { entitySkill: 'diplomacy' }));
            expect(text).toContain('L\'entità ti aiuta');
            expect(text).toContain('+1 Circostanza – Diplomazia (Simbionte Meccanico)');
            expect(text).not.toMatch(/Entity Is Aiding|rulesSelections|\{item/);
        });

        it('cambiata la scelta il bonus si sposta', () => {
            const diplomacy = aid(sheet('Mechanical Symbiosis', { entitySkill: 'diplomacy' }));
            const athletics = recalculateCharacter({ ...diplomacy, backgroundChoices: { entitySkill: 'athletics' } });
            expect(bonuses(athletics)).toEqual([0, 1]);
        });

        it('senza la scelta non c’è la riga e una spunta salvata non dà nulla', () => {
            const character = sheet('Mechanical Symbiosis', undefined, { activeToggles: [AIDING] });
            expect(row(character)).toEqual([]);
            expect(character.buffs.filter(b => b.source === 'feat:Mechanical Symbiosis')).toEqual([]);
            expect(listOptionalRollModifiers(character).filter(m => /mechanical|rulesSelections/i.test(JSON.stringify(m)))).toEqual([]);
            expect(panel(character)).not.toMatch(/L'entità ti aiuta|Entity Is Aiding|Simbionte Meccanico/);
        });
    });

    it('un FlatModifier del background che dipende dal bersaglio resta un tiro facoltativo, mai un bonus fisso', () => {
        const character = sheet('Political Scion');
        expect(character.buffs.filter(b => b.source === 'feat:Political Scion')).toEqual([]);
    });

    it('in italiano la riga si chiama come richiesto e non mostra scelte da confermare', () => {
        const text = panel(sheet('Willowshore Urchin', BICKERING));
        expect(text).toContain('Famiglia Litigiosa: +1 di status ai TS');
        expect(text).not.toMatch(/background-variant|bickering|solo se/i);
    });
});
