import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from './pf2e-loader';
import {
    DEVOTION_SPELL_SOURCES,
    getDevotionSpellsForCharacter,
    hasArchetypeSpellcasting,
} from './devotionSpellSources';
import { getDedicationSpellcastingList } from '../utils/dedicationSpellcasting';

const bySlug = (slug: string) => getFeats().find(f => f.id === slug)!;
const make = (level: number, ids: Array<[string, number]>): Character =>
    ({
        ...createEmptyCharacter(),
        level,
        feats: ids.map(([featId, lvl]) => ({ featId, level: lvl, source: 'class' })),
    }) as unknown as Character;

describe('indici per slug e _id (ottimizzazione ricalcolo)', () => {
    const devotionSlug = 'blessed-one-dedication';
    const devotionSpell = DEVOTION_SPELL_SOURCES[devotionSlug].devotionSpell!.spellId;

    it('il talento di devozione e il suo _id esistono nei dati', () => {
        const feat = bySlug(devotionSlug);
        expect(feat.rawId).toBeTruthy();
        expect(feat.rawId).not.toBe(feat.id);
    });

    it('getDevotionSpellsForCharacter: slug e _id danno lo stesso risultato', () => {
        const feat = bySlug(devotionSlug);
        expect(getDevotionSpellsForCharacter(make(4, [[feat.id, 2]]))).toEqual([devotionSpell]);
        expect(getDevotionSpellsForCharacter(make(4, [[feat.rawId!, 2]]))).toEqual([devotionSpell]);
    });

    it('getDevotionSpellsForCharacter: ignora i talenti sopra il livello e gli id sconosciuti', () => {
        const feat = bySlug(devotionSlug);
        expect(getDevotionSpellsForCharacter(make(1, [[feat.rawId!, 2]]))).toEqual([]);
        expect(getDevotionSpellsForCharacter(make(4, [['id-inesistente', 2]]))).toEqual([]);
    });

    it('hasArchetypeSpellcasting: slug e _id', () => {
        const feat = bySlug(devotionSlug);
        expect(hasArchetypeSpellcasting(make(4, [[feat.id, 2]]))).toBe(true);
        expect(hasArchetypeSpellcasting(make(4, [[feat.rawId!, 2]]))).toBe(true);
        expect(hasArchetypeSpellcasting(make(1, [[feat.rawId!, 2]]))).toBe(false);
        expect(hasArchetypeSpellcasting(make(4, [['id-inesistente', 2]]))).toBe(false);
        expect(hasArchetypeSpellcasting(make(4, [[bySlug('basic-wizard-spellcasting').rawId!, 2]]))).toBe(false);
    });

    it('dedica incantatrice: slug e _id danno la stessa lista di incantesimi', () => {
        const ded = bySlug('wizard-dedication');
        const basic = bySlug('basic-wizard-spellcasting');
        const viaSlug = getDedicationSpellcastingList(make(8, [[ded.id, 2], [basic.id, 4]]));
        const viaRaw = getDedicationSpellcastingList(make(8, [[ded.rawId!, 2], [basic.rawId!, 4]]));
        expect(viaSlug.map(e => e.archetypeSlug)).toEqual(['wizard']);
        expect(viaRaw).toEqual(viaSlug);
        expect(viaSlug[0].slots[1]).toBe(1);
    });
});
