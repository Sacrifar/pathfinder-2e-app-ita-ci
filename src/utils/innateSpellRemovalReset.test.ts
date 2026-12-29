/**
 * E3: dopo la rimozione di una Dedizione che concede incantesimi innati (Archaeologist: Magical Scholastics) la voce di
 * lancio non deve restare occulta / esperta su un personaggio che non lancia incantesimi.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { recalculateDedicationTracking, removeDedicationAndArchetypeFeats } from './archetypeDedication';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, choiceMap?: Record<string, string>): CharacterFeat => ({ featId: feat(name).rawId || feat(name).id, level, source: 'class', slotType: 'class', ...(choiceMap ? { choiceMap } : {}) } as CharacterFeat);
const fighter = (feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 20, feats } as Character);

describe('rimozione della Dedizione con incantesimi innati', () => {
    it('Magical Scholastics: la voce di lancio torna come quella di un Guerriero senza archetipo', () => {
        const base = fighter([]);
        const withDed = fighter([entry('Archaeologist Dedication', 2), entry('Magical Scholastics', 4)]);
        expect(withDed.spellcasting?.tradition).toBe('occult');
        const out = removeDedicationAndArchetypeFeats(withDed, feat('Archaeologist Dedication').id).character;
        const after = recalculateCharacter(recalculateDedicationTracking(out));
        expect(after.spellcasting?.innateSpells ?? []).toEqual([]);
        expect(after.spellcasting?.tradition).toBe(base.spellcasting?.tradition);
        expect(after.spellcasting?.proficiency).toBe(base.spellcasting?.proficiency);
        expect(after.spellcasting?.keyAbility).toBe(base.spellcasting?.keyAbility);
    });

    // Ogni caso: aggiunta -> la scheda ha l'effetto; rimozione della Dedizione -> la voce di lancio torna come quella del Guerriero.
    const cases: Array<{ dedication: string; member: string; memberLevel: number; choiceMap?: Record<string, string>; tradition?: string }> = [
        { dedication: 'Cultivator Dedication', member: 'Three Clear Breaths', memberLevel: 4 },
        { dedication: 'Shadowcaster Dedication', member: 'Shadow Spells', memberLevel: 4 },
        { dedication: 'Time Mage Dedication', member: 'Chronocognizance', memberLevel: 4 },
        { dedication: 'Wylderheart Dedication', member: 'Wyldsinger', memberLevel: 4, choiceMap: { [`${feat('Wyldsinger').id}_archetypeSpell_0`]: 'Menacing Lament' }, tradition: 'primal' },
        { dedication: 'Shadowdancer Dedication', member: 'Shadow Magic', memberLevel: 4, choiceMap: { shadowMagicSpell: 'Shadow Jump' }, tradition: 'occult' },
    ];
    for (const c of cases) {
        it(`${c.dedication}: rimossa la Dedizione non restano incantesimi di focalizzazione ne' tradizione`, () => {
            const base = fighter([]);
            const withDed = fighter([entry(c.dedication, 2), entry(c.member, c.memberLevel, c.choiceMap)]);
            if (c.tradition) expect(withDed.spellcasting?.tradition).toBe(c.tradition);
            const out = removeDedicationAndArchetypeFeats(withDed, feat(c.dedication).id).character;
            const after = recalculateCharacter(recalculateDedicationTracking(out));
            expect(after.feats.map(f => f.featId)).toEqual(base.feats.map(f => f.featId));
            expect(after.spellcasting?.focusSpells ?? []).toEqual(base.spellcasting?.focusSpells ?? []);
            expect(after.spellcasting?.devotionFocusSpells).toBeUndefined();
            expect(after.spellcasting?.archetypeFocusSpells ?? []).toEqual([]);
            expect(after.spellcasting?.tradition).toBe(base.spellcasting?.tradition);
            expect(after.spellcasting?.keyAbility).toBe(base.spellcasting?.keyAbility);
            expect(after.spellcasting?.proficiency).toBe(base.spellcasting?.proficiency);
            expect(after.spellcasting?.focusPool?.max ?? 0).toBe(base.spellcasting?.focusPool?.max ?? 0);
        });
    }

    it('Cultivator: la Dedizione concede Adapt Self come incantesimo di focalizzazione (prima della rimozione)', () => {
        const withDed = fighter([entry('Cultivator Dedication', 2)]);
        expect(withDed.spellcasting?.focusSpells).toContain('GUnw9YXaW3YyaCAU');
        // un secondo ricalcolo non lo duplica ne' lo perde
        const again = recalculateCharacter(withDed);
        expect(again.spellcasting?.focusSpells?.filter(id => id === 'GUnw9YXaW3YyaCAU')).toHaveLength(1);
    });
});
