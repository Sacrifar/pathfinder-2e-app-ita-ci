import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries, backgrounds, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getAncestries, getArmor, getBackgrounds, getGear, getHeritages, getShields, getWeapons } from '../../data/pf2e-loader';
import { ancestryTranslations, getContentNameIt, heritageTranslations } from '../../data/translations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { listOptionalRollModifiers, type OptionalRollModifier } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { localizeSourceByKind, localizeSourceName } from '../../utils/sourceNameLabel';
import { foundrySlug } from '../../utils/foundrySlug';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

/* QA E1-3, G: nei «Modificatori opzionali per un tiro», sul pulsante del tiro e nel titolo del tiro il nome del background usciva in
 * inglese («Fleshwarp Researcher»). Il modificatore teneva solo il nome della fonte e lo si cercava senza sapere di che tipo fosse. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); clearArmedModifiers(); });
afterEach(() => { clearArmedModifiers(); vi.unstubAllGlobals(); });

const human = () => ancestries.find(a => a.name === 'Human')!.id;
const sheet = (extra: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 2, ancestryId: human(), classId: classes.find(c => c.name === 'Fighter')!.id, ...extra });
const text = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '\'').replace(/\s+/g, ' ');
const modifierOf = (character: Character, source: string) => listOptionalRollModifiers(character).find(m => m.source === source)!;
const rollTitle = (modifier: OptionalRollModifier) => {
    clearArmedModifiers();
    setArmedModifier(modifier, true);
    return applyArmedModifiers(modifier.selectors[0], 0).labelSuffix;
};

describe('Ricercatore di Deformazioni e Navigatore Notturno: il nome è italiano dove si legge', () => {
    it.each([
        ['Fleshwarp Researcher', 'fleshwarp-researcher', 'Ricercatore di Deformazioni'],
        ['Nocturnal Navigator', 'can-clearly-identify-the-stars', 'Navigatore Notturno'],
    ])('%s: nella riga facoltativa, sul pulsante e nel titolo del tiro', (name, toggle, nameIt) => {
        const character = recalculateCharacter(setSituationToggle(sheet({ backgroundId: backgrounds.find(b => b.name === name)!.id }), toggle, true));
        const modifier = modifierOf(character, name);
        expect(modifier, 'modificatore facoltativo').toBeTruthy();
        const panel = text(<SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} />);
        expect(panel).toContain(nameIt);
        expect(panel).not.toContain(name);
        const tick = text(<OptionalModifierTicks mods={[modifier]} />);
        expect(tick).toContain(nameIt);
        expect(tick).not.toContain(name);
        const title = rollTitle(modifier);
        expect(title).toContain(nameIt);
        expect(title).not.toContain(name);
    });
});

/** Il nome italiano di una fonte secondo la tabella del suo tipo */
const ITALIAN: Record<string, (name: string) => string | undefined> = {
    background: name => getContentNameIt('background', name),
    heritage: name => heritageTranslations[name]?.nameIt ?? getContentNameIt('heritage' as never, name),
    ancestry: name => ancestryTranslations[name]?.nameIt,
    item: name => getContentNameIt('equipment', name),
};

describe('oggetto che si chiama come un talento', () => {
    // il talismano «Lucky Keepsake» e il talento omonimo hanno due nomi italiani: per tipo vince quello dell'oggetto
    it.each([['Lucky Keepsake'], ['Pilgrim\'s Token']])('%s', name => {
        expect(localizeSourceByKind('item', name, 'it')).toBe(getContentNameIt('equipment', name));
        expect(localizeSourceByKind('feat', name, 'it')).toBe(getContentNameIt('feat', name));
        expect(localizeSourceByKind('item', name, 'en')).toBe(name);
    });
});

describe('guardia: nessuna fonte col nome inglese nei modificatori facoltativi in italiano', () => {
    const wrong = (kind: string, name: string, character: Character): { seen: number; bad: string[] } => {
        const mine = listOptionalRollModifiers(character).filter(m => m.source === name);
        const expected = ITALIAN[kind](name);
        const bad = mine.flatMap(m => {
            if (!expected) return [`${kind} ${name}: nessun nome italiano`];
            const onTick = m.sourceIt ?? localizeSourceName(m.source, 'it');
            const onRoll = m.name === name ? (m.nameIt ?? localizeSourceName(m.name, 'it')) : undefined;
            return [
                ...(onTick === expected ? [] : [`${kind} ${name}: sul pulsante «${onTick}» invece di «${expected}»`]),
                ...(onRoll === undefined || onRoll === expected ? [] : [`${kind} ${name}: nel tiro «${onRoll}» invece di «${expected}»`]),
            ];
        });
        return { seen: mine.length ? 1 : 0, bad };
    };
    const run = <T extends { id: string; name: string; rules?: unknown[] }>(kind: string, sources: T[], build: (source: T) => Character, atLeast: number) => {
        const bad: string[] = [];
        let seen = 0;
        for (const source of sources.filter(s => (s.rules?.length ?? 0) > 0)) {
            const result = wrong(kind, source.name, build(source));
            seen += result.seen;
            bad.push(...result.bad);
        }
        expect([...new Set(bad)]).toEqual([]);
        expect(seen, `fonti di tipo ${kind} con un modificatore facoltativo`).toBeGreaterThanOrEqual(atLeast);
    };

    // 18 e non 19: il +2 di Evaso dal Tempo con l'Occultismo ora è automatico, senza spunta (initiativeStatistic.ts, fix-innati-7)
    it('background', () => run('background', getBackgrounds(), b => sheet({ backgroundId: b.id }), 18), 120000);

    it('retaggio', () => run('heritage', getHeritages(), h => sheet({ heritageId: h.id, ancestryId: ancestries.find(a => foundrySlug(a.name) === h.ancestrySlug)?.id ?? human() }), 20), 120000);

    // nessuna stirpe dei dati produce oggi un modificatore facoltativo: si controlla il nome per tipo, quello che userebbe
    it('stirpe: il nome per tipo è quello della tabella delle stirpi', () => {
        const english = getAncestries().filter(a => !ITALIAN.ancestry(a.name) || localizeSourceByKind('ancestry', a.name, 'it') !== ITALIAN.ancestry(a.name)).map(a => a.name);
        expect(english).toEqual([]);
    });

    it('oggetto indossato o impugnato', () => run('item', [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()].filter(i => ((i as { rules?: Array<{ key?: string }> }).rules ?? []).some(r => r.key === 'FlatModifier' || r.key === 'AdjustDegreeOfSuccess' || r.key === 'RollTwice')) as never,
        (item: { id: string; name: string }) => sheet({ level: 20, equipment: [{ id: item.id, name: item.name, quantity: 1, bulk: 0, invested: true, worn: true, wielded: { hands: 1 } } as never] }), 20), 300000);

    it('chi ha solo il nome (velocità e sensi condizionati, note dei tiri) conosce background e stirpi', () => {
        const english = [...getBackgrounds().map(b => ['background', b.name]), ...getAncestries().map(a => ['ancestry', a.name])]
            .filter(([kind, name]) => ITALIAN[kind](name) && ITALIAN[kind](name) !== name && localizeSourceName(name, 'it') === name)
            .map(([kind, name]) => `${kind} ${name}`);
        expect(english).toEqual([]);
    });
});
