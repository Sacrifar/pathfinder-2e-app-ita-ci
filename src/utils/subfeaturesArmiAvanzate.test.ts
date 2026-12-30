import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';

/**
 * La chiave `advanced` di `subfeatures.proficiencies` è la competenza nelle ARMI AVANZATE (non una CD di classe):
 *  - Diverse Weapon Expert (Guerriero, 12°): semplici e marziali esperto, avanzate addestrato («your proficiency rank for advanced weapons increases to trained»);
 *  - Arcana of Iron (War Mage, 6°): addestrato nelle armi avanzate; se ottieni Weapon Expertise, marziali e avanzate diventano esperto (regola già gestita in featProficiencies).
 */
const sheet = (className: string, level: number, featId?: string, feat: Record<string, unknown> = {}, over: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
        feats: featId ? [{ featId, level: Math.min(level, 12), source: 'archetype' as const, ...feat }] : [],
        ...over,
    } as unknown as Character);

const prof = (c: Character, category: string): string => c.weaponProficiencies?.find(p => p.category === category)?.proficiency ?? 'untrained';
const dcTypes = (c: Character): string[] => (c.classDCs ?? []).map(d => d.classType);

describe('armi avanzate da subfeatures.proficiencies.advanced', () => {
    it('i due talenti hanno davvero la chiave advanced nei dati', () => {
        for (const slug of ['diverse-weapon-expert', 'arcana-of-iron']) {
            const f = getFeatById(slug);
            expect(f, slug).toBeDefined();
            expect((f!.subfeatures as { proficiencies?: Record<string, unknown> } | undefined)?.proficiencies, slug).toHaveProperty('advanced');
        }
    });

    it('Diverse Weapon Expert (Mago 12°, slug e _id): semplici e marziali esperto, avanzate addestrato, nessuna CD «advanced»', () => {
        const without = sheet('Wizard', 12);
        expect(prof(without, 'advanced')).toBe('untrained');
        for (const id of ['diverse-weapon-expert', getFeatById('diverse-weapon-expert')!.rawId!]) {
            const c = sheet('Wizard', 12, id);
            expect(prof(c, 'simple'), id).toBe('expert');
            expect(prof(c, 'martial'), id).toBe('expert');
            expect(prof(c, 'advanced'), id).toBe('trained');
            expect(dcTypes(c), id).not.toContain('advanced');
        }
    });

    it('Diverse Weapon Expert è un upgrade, mai un downgrade: un Guerriero 13° ha già marziali maestro e avanzate esperto, e li tiene', () => {
        const base = sheet('Fighter', 13);
        expect(prof(base, 'martial')).toBe('master');
        expect(prof(base, 'advanced')).toBe('expert');
        const c = sheet('Fighter', 13, 'diverse-weapon-expert');
        expect(prof(c, 'martial')).toBe('master');
        expect(prof(c, 'advanced')).toBe('expert');
    });

    it('Arcana of Iron (War Mage Dedication, 6°): avanzate addestrato, nessuna CD «advanced»', () => {
        const c = sheet('Wizard', 6, 'arcana-of-iron');
        expect(prof(c, 'advanced')).toBe('trained');
        expect(dcTypes(c)).not.toContain('advanced');
    });

    it('livello: sopra il livello del personaggio nessun effetto, tornando su torna (builder)', () => {
        const low = sheet('Wizard', 11, 'diverse-weapon-expert', { level: 12 }); // il talento è del 12° (livello alla scelta)
        expect(prof(low, 'advanced')).toBe('untrained');
        expect(low.feats).toHaveLength(1);
        expect(prof(recalculateCharacter({ ...low, level: 12 } as Character), 'advanced')).toBe('trained');
    });

    it('archetipo spento (slot archetipo senza Free Archetype): nessun effetto; con Free Archetype sì', () => {
        expect(prof(sheet('Wizard', 12, 'diverse-weapon-expert', { slotType: 'archetype' }), 'advanced')).toBe('untrained');
        const on = sheet('Wizard', 12, 'diverse-weapon-expert', { slotType: 'archetype' }, { variantRules: { freeArchetype: true } } as unknown as Partial<Character>);
        expect(prof(on, 'advanced')).toBe('trained');
    });
});
