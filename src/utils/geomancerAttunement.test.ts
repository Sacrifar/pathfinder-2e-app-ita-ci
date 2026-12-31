import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { activateEffect, effectTempHp } from './effectActivation';
import { createActiveEffect } from './effectInstances';
import { TERRAIN_ATTUNEMENT, TERRAIN_IDS, getTerrainAttunement, getTerrainEffectDef } from './geomancerAttunement';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (feats: CharacterFeat[], level = 6): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);
const pick = (ch: Character, featName: string, value: string): Character => {
    const p = listFeatDailyPicks(ch).find(x => x.featName === featName)!;
    return recalculateCharacter(setFeatDailyPick(ch, p.featId, p.flag, value));
};
const both = () => build([feat('Geomancer Dedication', 2), feat('Attunement Shift', 4)]);

describe('Geomancer: terrain attunement pick (Geomancer Dedication + Attunement Shift)', () => {
    it('both feats offer the nine terrains as a pick of the moment', () => {
        const picks = listFeatDailyPicks(both());
        for (const name of ['Geomancer Dedication', 'Attunement Shift']) {
            const p = picks.find(x => x.featName === name)!;
            expect(p, name).toMatchObject({ kind: 'option' });
            expect([...p.options].sort()).toEqual([...TERRAIN_IDS].sort());
        }
    });

    it('the Dedication pick is the terrain of the attunement', () => {
        const ch = pick(both(), 'Geomancer Dedication', 'mountain');
        expect(getTerrainAttunement(ch)).toMatchObject({ terrain: 'mountain', source: 'dedication' });
    });

    it('Attunement Shift overrides the Dedication pick; clearing it goes back to the terrain you are in', () => {
        const ch = pick(pick(both(), 'Geomancer Dedication', 'mountain'), 'Attunement Shift', 'forest');
        expect(getTerrainAttunement(ch)).toMatchObject({ terrain: 'forest', source: 'shift' });
        expect(getTerrainAttunement(pick(ch, 'Attunement Shift', ''))).toMatchObject({ terrain: 'mountain', source: 'dedication' });
    });

    it('no pick or no feat: no attunement', () => {
        expect(getTerrainAttunement(both())).toBeUndefined();
        expect(getTerrainAttunement(build([]))).toBeUndefined();
    });

    it('a pick on a feat above the character level is kept but not read (builder mode)', () => {
        const ch = pick(both(), 'Attunement Shift', 'sky');
        expect(getTerrainAttunement(ch)).toMatchObject({ terrain: 'sky', source: 'shift' });
        expect(getTerrainAttunement({ ...ch, level: 3 } as Character)).toBeUndefined();
        expect(getTerrainAttunement({ ...ch, level: 6 } as Character)).toMatchObject({ terrain: 'sky' });
    });

    it('every terrain has its spell trait and a text in both languages (distances in metres, never ft)', () => {
        expect(TERRAIN_ATTUNEMENT.mountain.trait).toBe('earth');
        expect(TERRAIN_ATTUNEMENT.forest.trait).toBe('plant');
        for (const id of TERRAIN_IDS) {
            const t = TERRAIN_ATTUNEMENT[id];
            expect(t.en.length, id).toBeGreaterThan(10);
            expect(t.it.length, id).toBeGreaterThan(10);
            expect(t.it, id).not.toMatch(/\bft\b|piedi/i);
        }
    });
});

describe('Terrain Attunement effects on yourself: switched on from the effect library, never always on', () => {
    const on = (name: string, rank: number, level = 6): Character => {
        const def = getEffectByName(name)!;
        const e: ActiveEffect = createActiveEffect(def, 'inst-1', { rank });
        return recalculateCharacter(activateEffect(build([feat('Geomancer Dedication', 2)], level), e));
    };

    it('the terrain effects with a self benefit are in the library; the ones on enemies are not', () => {
        for (const id of TERRAIN_IDS) {
            const t = TERRAIN_ATTUNEMENT[id];
            expect(!!getTerrainEffectDef(id), id).toBe(t.target === 'self' && !!t.effectName);
        }
        expect(getTerrainEffectDef('arctic')).toBeUndefined();
    });

    it('Mountain: resistance to physical damage equal to the spell rank (rank 1 gives 1, not 2)', () => {
        const res = (ch: Character) => (ch.resistances ?? []).filter(r => r.source?.kind === 'effect');
        expect(res(on('Terrain Attunement (Mountain)', 1)).map(r => [r.type, r.value])).toEqual([['physical', 1]]);
        expect(res(on('Terrain Attunement (Mountain)', 3)).map(r => r.value)).toEqual([3]);
        expect(res(build([feat('Geomancer Dedication', 2)]))).toEqual([]);
    });

    it('Plains: temporary Hit Points equal to the spell rank, set once on activation', () => {
        const def = getEffectByName('Terrain Attunement (Plains)')!;
        const ch = activateEffect(build([feat('Geomancer Dedication', 2)]), createActiveEffect(def, 'p', { rank: 4 }));
        expect(effectTempHp(ch, ch.activeEffects![0])).toBe(4);
        expect(ch.hitPoints.temporary).toBe(4);
    });

    it('Aquatic: swim Speed equal to the land Speed; Underground: darkvision and imprecise tremorsense 15 ft', () => {
        const base = build([feat('Geomancer Dedication', 2)]);
        expect(on('Terrain Attunement (Aquatic)', 1).speed).not.toEqual(base.speed);
        const u = on('Terrain Attunement (Underground)', 1);
        expect(JSON.stringify([u.senses, u.senseDetails])).toMatch(/tremorsense/i);
    });
});
