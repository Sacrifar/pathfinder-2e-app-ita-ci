import { afterEach, expect, it, vi } from 'vitest';
import { getFeatById } from '../data';
import { createEmptyCharacter, type CharacterFeat } from '../types';
import type { CustomFeat } from '../types/customPack';
import { getCustomPack, setCustomPack } from './customPack';
import { archetypesForPick } from './dedicationRequirements';

afterEach(() => vi.unstubAllGlobals());
it('L5.10 una lettura per la catena di 150 offerte sulla stessa scheda, nuova lettura dopo la modifica', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value) });
    const old = getCustomPack();
    const feats: CustomFeat[] = Array.from({ length: 150 }, (_, i) => ({
        id: 'custom:charge-' + i, name: 'After Charge ' + i, level: 14, actionType: 'passive',
        timesTakable: 1, traits: ['archetype'], effects: [], description: '',
        requirements: [{ type: 'feat', featName: i ? 'After Charge ' + (i - 1) : 'Trampling Charge' }],
    }));
    try {
        setCustomPack({ ...old, feats });
        const rows: CharacterFeat[] = [{ featId: 'mammoth-lord-dedication', source: 'class', level: 4 },
            { featId: 'trampling-charge', source: 'class', level: 12 }];
        const character = { ...createEmptyCharacter(), level: 20, feats: rows };
        const inPlay = vi.fn(() => character.feats);
        const view = { character, level: 20, inPlay, resolve: getFeatById };
        for (const f of feats) archetypesForPick(getFeatById(f.id)!, view);
        expect(archetypesForPick(getFeatById(feats[0].id)!, view).archetypes).toContain('mammoth lord');
        expect(inPlay).toHaveBeenCalledTimes(1);
        const changed = { ...character, feats: [] };
        expect(archetypesForPick(getFeatById(feats[0].id)!, { ...view, character: changed, inPlay: () => [] }).archetypes).not.toContain('mammoth lord');
    } finally { setCustomPack(old); }
});
