/**
 * Lotto G0 · B8: un solo conteggio dei Punti Focalizzazione per lo Psichico d'archetipo.
 * Prima il modale dell'archetipo mostrava una riserva sua (`psychicArchetype.focusPool`, sempre piena) mentre amp e pannello incantesimi spendevano
 * `spellcasting.focusPool`: spendendo un punto con un amp il modale restava a 1/1.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { classes, ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getArchetypeSummary, getFocusPoints } from './psychicArchetype';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    expect(f, name).toBeDefined();
    // slot di classe: gli slot «archetipo» contano solo con Archetipo Gratuito (isInactiveArchetypeFeat)
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const fighter = (level: number, feats: CharacterFeat[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats,
} as Character);
const spend = (c: Character): Character => ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: c.spellcasting!.focusPool!.current - 1 } } });

describe('lotto G0 · B8: riserva di Focalizzazione dello Psichico d\'archetipo', () => {
    const base = () => fighter(8, [feat('Psychic Dedication', 2), feat('Basic Psychic Spellcasting', 4), feat('Psi Development', 6)]);

    it('con Psi Development la scheda ha una riserva di 1 punto: è quella che il modale deve mostrare', () => {
        const c = base();
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        expect(getFocusPoints(c)).toEqual({ current: 1, max: 1 });
    });
    it('spesi con un amp (riserva condivisa) il modale mostra 0/1, non 1/1', () => {
        const spent = spend(base());
        expect(spent.spellcasting!.focusPool!.current).toBe(0);
        expect(getFocusPoints(spent)).toEqual({ current: 0, max: 1 });
        expect(getArchetypeSummary(spent).focusPool).toEqual({ current: 0, max: 1 });
    });
    it('senza Psi Development nessuna riserva: 0/0, sia nella scheda sia nel modale', () => {
        const c = fighter(8, [feat('Psychic Dedication', 2), feat('Basic Psychic Spellcasting', 4)]);
        expect(c.spellcasting?.focusPool?.max ?? 0).toBe(0);
        expect(getFocusPoints(c)).toEqual({ current: 0, max: 0 });
    });
});
