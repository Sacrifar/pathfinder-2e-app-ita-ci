import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { findIrregularDedications, recalculateDedicationTracking } from './archetypeDedication';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rogueClass = classes.find(c => c.name === 'Rogue')!.id;

/**
 * Una Dedizione presente DUE volte (concessa da un racket / un talento a livello 1 + copia manuale a livello piu' alto,
 * regola L-r) vale una sola Dedizione: conta dal livello piu' basso e la copia piu' alta non azzera i talenti dell'archetipo
 * gia' contati ne' viene segnalata come irregolare.
 */
describe('Dedizione presente due volte (concessa + copia manuale piu\' alta)', () => {
    const dedication = feat('Wizard Dedication').id;
    const spell = feat('Basic Wizard Spellcasting').id;
    const build = (level: number, extra: Array<{ featId: string; level: number; granted?: boolean }>) => ({
        ...createEmptyCharacter(), classId: rogueClass, level,
        // talenti messi a mano nello slot archetipo: servono con Archetipo Gratuito acceso (spento non contano)
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
        feats: extra.map(e => ({ featId: e.featId, level: e.level, source: e.granted ? 'bonus' : 'class', slotType: 'archetype', ...(e.granted ? { grantedBy: 'eldritch-trickster' } : {}) })),
    }) as unknown as Character;

    it('il tracking tiene il livello piu\' basso e non azzera i talenti gia\' contati', () => {
        const c = build(6, [
            { featId: dedication, level: 1, granted: true },
            { featId: spell, level: 2 },
            { featId: dedication, level: 4 }, // copia manuale piu' alta
        ]);
        const tracking = recalculateDedicationTracking(c).archetypeDedications?.wizard;
        expect(tracking).toEqual({ dedicationLevel: 1, featsCount: 2 });
    });

    it('PG al livello della copia manuale: una sola dedizione contata, nessuna irregolare', () => {
        const c = build(4, [{ featId: dedication, level: 1, granted: true }, { featId: dedication, level: 4 }]);
        expect(recalculateDedicationTracking(c).archetypeDedications?.wizard?.dedicationLevel).toBe(1);
        expect(findIrregularDedications(c)).toEqual([]);
    });

    it('i 2 talenti dell\'archetipo contati prima della copia bastano per una nuova Dedizione dopo di essa', () => {
        const regular = build(6, [
            { featId: dedication, level: 1, granted: true }, { featId: spell, level: 2 }, { featId: feat('Arcane School Spell').id, level: 2 },
            { featId: dedication, level: 3 }, { featId: feat('Bard Dedication').id, level: 4 },
        ]);
        expect(findIrregularDedications(regular)).toEqual([]);
    });

    it('con una sola dedizione contata, una nuova Dedizione resta soggetta alla regola dei 2 talenti (senza la copia non cambia nulla)', () => {
        const withCopy = build(6, [{ featId: dedication, level: 1, granted: true }, { featId: dedication, level: 2 }, { featId: feat('Bard Dedication').id, level: 4 }]);
        const without = build(6, [{ featId: dedication, level: 1, granted: true }, { featId: feat('Bard Dedication').id, level: 4 }]);
        expect(findIrregularDedications(withCopy).map(d => [d.featName, d.constraints.map(k => k.remainingFeatsNeeded)]))
            .toEqual(findIrregularDedications(without).map(d => [d.featName, d.constraints.map(k => k.remainingFeatsNeeded)]));
        expect(findIrregularDedications(without)).toHaveLength(1);
    });
});
