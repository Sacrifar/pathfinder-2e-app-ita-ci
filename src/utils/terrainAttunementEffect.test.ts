import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { TERRAIN_IDS, getTerrainAttunement, getTerrainEffectDef } from './geomancerAttunement';
import { activateTerrainAttunementEffect, clearTerrainEffects, getActiveTerrainEffect } from './terrainAttunementEffect';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 6, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        feats: [feat('Geomancer Dedication', 2), feat('Attunement Shift', 4)] } as Character);
const pick = (ch: Character, featName: string, value: string): Character => {
    const p = listFeatDailyPicks(ch).find(x => x.featName === featName)!;
    return recalculateCharacter(setFeatDailyPick(ch, p.featId, p.flag, value));
};
const ids = (ch: Character) => (ch.activeEffects ?? []).map(e => e.effectId);

describe('Terrain attunement effects are exclusive (one terrain attunement at a time)', () => {
    it('with Mountain active, switching on Plains leaves only Plains active (with its own rank)', () => {
        const mountain = activateTerrainAttunementEffect(build(), 'mountain', 3, 'm');
        expect(getActiveTerrainEffect(mountain)?.terrain).toBe('mountain');
        const plains = activateTerrainAttunementEffect(mountain, 'plains', 2, 'p');
        expect(ids(plains)).toEqual([getTerrainEffectDef('plains')!.id]);
        expect(getActiveTerrainEffect(plains)).toMatchObject({ terrain: 'plains', effect: { id: 'p', rank: 2 } });
    });

    it('the bar finds the active effect whatever terrain is picked now (changing the Shift terrain leaves the old effect visible)', () => {
        let ch = pick(build(), 'Attunement Shift', 'mountain');
        ch = activateTerrainAttunementEffect(ch, getTerrainAttunement(ch)!.terrain, 3, 'm');
        const changed = pick(ch, 'Attunement Shift', 'plains');
        expect(getTerrainAttunement(changed)?.terrain).toBe('plains');
        expect(getActiveTerrainEffect(changed)).toMatchObject({ terrain: 'mountain' });
        // switching on the new terrain replaces it: never two at once
        const next = activateTerrainAttunementEffect(changed, 'plains', 3, 'p');
        expect(ids(next)).toEqual([getTerrainEffectDef('plains')!.id]);
    });

    it('never accumulates, even when two were stored or the same terrain is switched on again', () => {
        const dirty = { ...build(), activeEffects: [
            { id: 'a', effectId: getTerrainEffectDef('mountain')!.id, rank: 1 },
            { id: 'b', effectId: getTerrainEffectDef('aquatic')!.id },
        ] } as Character;
        const again = activateTerrainAttunementEffect(dirty, 'mountain', 4, 'c');
        expect(ids(again)).toEqual([getTerrainEffectDef('mountain')!.id]);
        expect(again.activeEffects![0]).toMatchObject({ id: 'c', rank: 4 });
        expect(clearTerrainEffects(again).activeEffects).toEqual([]);
    });

    it('other active effects are not touched; a terrain without a library effect changes nothing', () => {
        const other = { id: 'x', effectId: 'not-a-terrain-effect' };
        const ch = { ...build(), activeEffects: [other] } as Character;
        const withMountain = activateTerrainAttunementEffect(ch, 'mountain', 2, 'm');
        expect(withMountain.activeEffects).toHaveLength(2);
        expect(withMountain.activeEffects![0]).toBe(other);
        expect(activateTerrainAttunementEffect(withMountain, 'arctic', 2, 'z')).toBe(withMountain);
        expect(getActiveTerrainEffect(ch)).toBeUndefined();
    });

    it('every terrain with a library effect can replace every other one', () => {
        const withEffect = TERRAIN_IDS.filter(t => getTerrainEffectDef(t));
        expect(withEffect.length).toBeGreaterThan(1);
        for (const a of withEffect) for (const b of withEffect) {
            const ch = activateTerrainAttunementEffect(activateTerrainAttunementEffect(build(), a, 2, 'a'), b, 2, 'b');
            expect(ids(ch)).toEqual([getTerrainEffectDef(b)!.id]);
        }
    });
});
