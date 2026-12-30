import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomFeat, CustomSetProficiencyEffect } from '../types/customPack';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';
import { resetCustomPackCache, setCustomPack, emptyCustomPack } from './customPack';
import { getTraditionProficiency } from './spellSources';
import { SPELL_TRADITION_OPTIONS, isSpellProficiencyCategory, spellTraditionOf, withSpellTradition } from './customEffectTradition';

// SR19b: la select «Tradizione» dell'editor degli effetti custom scrive/legge il campo `name` che legge customSpellTradition.

const base: CustomSetProficiencyEffect = { kind: 'set-proficiency', category: 'spell-dc', rank: 'expert' };

describe('SR19b: tradizione di un effetto set-proficiency su attacco/CD degli incantesimi', () => {
    it('scegliendo «occulta» si ottiene name "occult"; «nessuna» toglie name', () => {
        expect(withSpellTradition(base, 'occult')).toMatchObject({ category: 'spell-dc', rank: 'expert', name: 'occult' });
        const none = withSpellTradition({ ...base, name: 'divine' }, 'none');
        expect(none).not.toHaveProperty('name');
        expect(none).toMatchObject({ category: 'spell-dc', rank: 'expert' });
    });

    it('un effetto con name "divine" si riapre con «divina»; senza name, o con un valore non tradizione, con «nessuna»', () => {
        expect(spellTraditionOf({ ...base, name: 'divine' })).toBe('divine');
        expect(spellTraditionOf({ ...base, name: 'Occult' })).toBe('occult');
        expect(spellTraditionOf(base)).toBe('none');
        expect(spellTraditionOf({ ...base, name: 'will' })).toBe('none');
    });

    it('ogni voce della select fa il giro scrittura → lettura; un valore sconosciuto equivale a «nessuna»', () => {
        for (const o of SPELL_TRADITION_OPTIONS) expect(spellTraditionOf(withSpellTradition(base, o))).toBe(o);
        expect(withSpellTradition(base, 'xyz')).not.toHaveProperty('name');
    });

    it('solo attacco e CD degli incantesimi hanno la tradizione', () => {
        expect(isSpellProficiencyCategory('spell-attack')).toBe(true);
        expect(isSpellProficiencyCategory('spell-dc')).toBe(true);
        expect(isSpellProficiencyCategory('save')).toBe(false);
        expect(isSpellProficiencyCategory('skill')).toBe(false);
    });
});

describe('SR19b: l\'effetto scritto dalla select è quello che il motore legge', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
        resetCustomPackCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

    it('Guerriero con Blessed One + effetto «divina esperto»: la fonte divina è esperta', () => {
        const f: CustomFeat = { id: 'custom:test-feat', name: 'Test Feat', description: '', traits: ['general'], effects: [withSpellTradition(base, 'divine')], actionType: 'passive', level: 1, timesTakable: 1, requirements: [] };
        setCustomPack({ ...emptyCustomPack(), feats: [f] });
        const blessed = getFeats().find(x => x.name === 'Blessed One Dedication')!;
        // Blessed One is hand-picked in an archetype slot: the helper adds it and turns Free Archetype on (inactive otherwise)
        const c = recalculateCharacter(withArchetypeFeats({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Fighter')!.id, level: 5,
            feats: [{ featId: 'custom:test-feat', level: 1, source: 'general' }],
        } as unknown as Character, [{ feat: blessed.id, level: 2, idForm: 'slug' }]));
        expect(getTraditionProficiency(c, 'divine')).toBe('expert');
    });
});
