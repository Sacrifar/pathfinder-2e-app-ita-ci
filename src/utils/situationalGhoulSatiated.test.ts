import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';

// Ghoul con Grave Strength (+5 ft se sazio) e Glutton for Flesh (+10 ft se «pienamente sazio» invece di +5):
// `ghoul-fully-satiated` è il nome di un'opzione con toggle (RollOption di Glutton for Flesh) che richiede `ghoul-satiated`.
// Con «sazio» spento il +10 non deve diventare una conferma manuale (+3 m senza essere sazi): sta sotto il toggle.
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 10, ancestryId: human,
        feats: [feat('Ghoul Dedication', 2), feat('Grave Strength', 6), feat('Glutton for Flesh', 10)],
    } as Character);

const speedEntries = (ch: Character) => {
    const s = collectSituationalEffects(ch);
    return {
        manual: s.unresolved.filter(e => e.source.name === 'Grave Strength' && e.bonusSelectors?.includes('speed')),
        grouped: s.groups.flatMap(g => g.effects.filter(e => e.source.name === 'Grave Strength' && e.bonusSelectors?.includes('speed')).map(e => ({ toggle: g.toggle, value: e.value }))),
    };
};

const land = (ch: Character, ...toggles: string[]) => recalculateCharacter(toggles.reduce((c, t) => setSituationToggle(c, t, true), ch)).speed.land;

// Chi è pienamente sazio è anche sazio (Glutton for Flesh: «If you Consume Flesh while satiated, you become fully satiated»):
// il toggle «pienamente sazio» accende anche «sazio», i bonus di status alla Velocità non si sommano (+10, non +15).
describe('Ghoul: ricalcolo della Velocità con i toggle di sazietà', () => {
    it('solo «pienamente sazio» acceso: +10 ft (3 m), e «sazio» risulta acceso', () => {
        const base = build().speed.land;
        const ch = setSituationToggle(build(), 'ghoul-fully-satiated', true);
        expect(ch.activeToggles).toEqual(expect.arrayContaining(['ghoul-fully-satiated', 'ghoul-satiated']));
        expect(land(build(), 'ghoul-fully-satiated')).toBe(base + 10);
    });
    it('solo «sazio»: +5; entrambi accesi: resta +10, non +15 (stesso bonus di status)', () => {
        const base = build().speed.land;
        expect(land(build(), 'ghoul-satiated')).toBe(base + 5);
        expect(land(build(), 'ghoul-satiated', 'ghoul-fully-satiated')).toBe(base + 10);
        expect(land(build(), 'ghoul-fully-satiated', 'ghoul-satiated')).toBe(base + 10);
    });
    it('accendere «sazio» (che non richiede altri toggle) non accende nient\'altro', () => {
        const ch = setSituationToggle(build(), 'ghoul-satiated', true);
        expect(ch.activeToggles).toEqual(['ghoul-satiated']);
    });
    // «Pienamente sazio» è un caso di «sazio» (Glutton for Flesh: predicato `ghoul-satiated`): spegnere «sazio» spegne anche «pienamente sazio»
    // (la sazietà è finita del tutto), altrimenti restava acceso un toggle le cui regole non valgono e la Velocità tornava a +10 per sbaglio.
    it('spegnere «sazio» con «pienamente sazio» acceso spegne entrambi: nessun toggle e Velocità base', () => {
        const base = build().speed.land;
        const on = setSituationToggle(build(), 'ghoul-fully-satiated', true);
        expect(on.activeToggles).toEqual(expect.arrayContaining(['ghoul-fully-satiated', 'ghoul-satiated']));
        const off = setSituationToggle(on, 'ghoul-satiated', false);
        expect(off.activeToggles ?? []).toEqual([]);
        expect(recalculateCharacter(off).speed.land).toBe(base);
    });
    it('spegnere solo «pienamente sazio» lascia «sazio» acceso (+5)', () => {
        const base = build().speed.land;
        const off = setSituationToggle(setSituationToggle(build(), 'ghoul-fully-satiated', true), 'ghoul-fully-satiated', false);
        expect(off.activeToggles).toEqual(['ghoul-satiated']);
        expect(recalculateCharacter(off).speed.land).toBe(base + 5);
    });
    it('spegnere «sazio» con «pienamente sazio» spento non cambia nient\'altro e non tocca altri toggle', () => {
        const ch = setSituationToggle(setSituationToggle(build(), 'ghoul-satiated', true), 'altro-toggle', true);
        const off = setSituationToggle(ch, 'ghoul-satiated', false);
        expect(off.activeToggles).toEqual(['altro-toggle']);
    });
});

describe('Ghoul: Velocità da sazietà (Grave Strength + Glutton for Flesh)', () => {
    it('con «sazio» spento nessuna conferma manuale per il +5 né per il +10', () => {
        const { manual } = speedEntries(build());
        expect(manual).toEqual([]);
    });
    it('con «sazio» spento il +10 sta sotto il toggle «pienamente sazio», il +5 sotto «sazio»', () => {
        const { grouped } = speedEntries(build());
        expect(grouped.filter(g => g.value === 10)).toEqual([{ toggle: 'ghoul-fully-satiated', value: 10 }]);
        expect(grouped.filter(g => g.value === 5)).toEqual([{ toggle: 'ghoul-satiated', value: 5 }]);
    });
    it('con «sazio» acceso: ogni valore compare una sola volta e mai tra le conferme manuali', () => {
        const on = recalculateCharacter(setSituationToggle(build(), 'ghoul-satiated', true));
        const { manual, grouped } = speedEntries(on);
        expect(manual).toEqual([]);
        expect(grouped.filter(g => g.value === 10)).toHaveLength(1);
        expect(grouped.filter(g => g.value === 5)).toHaveLength(1);
    });
});
