import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getOwnedImbueFeats } from './exemplarSpark';
import { getDruidFeatReminders } from './druidGaps';

/**
 * Costanti di talenti (audit featSlugConstants): ogni voce di una costante di id riconosce il talento salvato per slug e per _id Foundry LETTO DAI
 * DATI. Qui i tre casi corretti dal primo giro dell'audit, tutti «morti → vivi» (lo slug o l'_id sbagliato non scattava mai).
 */
const rawIdOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`talento «${slug}» assente dai dati`);
    return raw;
};
const entry = (featId: string, level: number, slotType: 'class' | 'archetype' = 'class') => ({ featId, level, source: 'class', slotType }) as Character['feats'][number];

describe('Witch Dedication: Patron\'s Breadth (ARCHETYPE_BREADTH_FEATS aveva lo slug senza apostrofo)', () => {
    const witch = (breadth?: string): Character => ({
        ...createEmptyCharacter(), level: 8,
        feats: [entry('witch-dedication', 2), entry('basic-witch-spellcasting', 4), ...(breadth ? [entry(breadth, 8)] : [])],
    }) as unknown as Character;
    const slotsOf = (c: Character) => getDedicationSpellcastingList(c).find(e => e.archetypeSlug === 'witch')?.slots;

    it('il talento esiste con lo slug «patron\'s-breadth»; «patrons-breadth» no', () => {
        expect(getFeatById('patron\'s-breadth')).toBeDefined();
        expect(getFeatById('patrons-breadth')).toBeUndefined();
    });
    it('livello 8: +1 slot di rango 1 (tutti i ranghi tranne i due piu\' alti), con il talento salvato per slug e per _id; senza il talento no', () => {
        const base = slotsOf(witch())!;
        expect(base[1]).toBe(1);
        for (const featId of ['patron\'s-breadth', rawIdOf('patron\'s-breadth')]) {
            const withBreadth = slotsOf(witch(featId))!;
            expect(withBreadth[1], featId).toBe(2);
            expect(withBreadth[2], featId).toBe(base[2]);
            expect(withBreadth[3], featId).toBe(base[3]);
        }
    });
});

describe('Exemplar: Through the Needle\'s Eye (IMBUE_FEATS aveva lo slug senza apostrofo)', () => {
    const exemplar = (featId: string): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Exemplar')!, level: 8, feats: [entry(featId, 4)] }) as unknown as Character;
    it('il talento esiste con lo slug «through-the-needle\'s-eye»; la forma senza apostrofo no', () => {
        expect(getFeatById('through-the-needle\'s-eye')).toBeDefined();
        expect(getFeatById('through-the-needles-eye')).toBeUndefined();
    });
    it('riconosciuto per slug e per _id dai dati', () => {
        for (const featId of ['through-the-needle\'s-eye', rawIdOf('through-the-needle\'s-eye')]) {
            expect(getOwnedImbueFeats(exemplar(featId)).map(d => d.rawId), featId).toEqual([rawIdOf('through-the-needle\'s-eye')]);
        }
    });
});

describe('Druid: promemoria di Shore Step (DRUID_FEAT_REMINDERS aveva un _id inventato)', () => {
    const druid = (featId: string): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 2, feats: [entry(featId, 1)] }) as unknown as Character;
    const names = (c: Character) => getDruidFeatReminders(c).map(r => r.name);
    it('slug e _id dai dati mostrano il promemoria; l\'_id inventato no', () => {
        expect(getFeatById('ZdCoR3CmDKkDsHXF')).toBeUndefined();
        for (const featId of ['shore-step', rawIdOf('shore-step')]) expect(names(druid(featId)), featId).toContain('Shore Step');
        expect(names(druid('ZdCoR3CmDKkDsHXF'))).not.toContain('Shore Step');
    });
});
