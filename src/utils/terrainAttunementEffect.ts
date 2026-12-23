/**
 * Terrain attunement effects on yourself (Aquatic, Mountain, Plains, Underground: library effects "Terrain Attunement (...)").
 * Attunement Shift / Geomancer Dedication give ONE terrain attunement at a time ("you alter your terrain attunement ...
 * instead of using the terrain you're actually in"), so the effects are exclusive: switching one on (or changing the terrain)
 * switches off the one of another terrain, and the spells bar shows the active one whatever terrain is picked now.
 */
import type { ActiveEffect, Character } from '../types';
import { TERRAIN_IDS, getTerrainEffectDef, type TerrainId } from './geomancerAttunement';
import { activateEffect, deactivateEffect } from './effectActivation';
import { timedLibraryEffect } from './compositionDuration';
import { createActiveEffect } from './effectInstances';

export interface ActiveTerrainEffect {
    terrain: TerrainId;
    effect: ActiveEffect;
}

/** The terrain attunement effect switched on, whatever terrain is picked now (the first one, if more were stored). */
export function getActiveTerrainEffect(character: Character): ActiveTerrainEffect | undefined {
    const byEffectId = new Map<string, TerrainId>();
    for (const terrain of TERRAIN_IDS) {
        const def = getTerrainEffectDef(terrain);
        if (def) byEffectId.set(def.id, terrain);
    }
    for (const effect of character.activeEffects ?? []) {
        const terrain = byEffectId.get(effect.effectId);
        if (terrain) return { terrain, effect };
    }
    return undefined;
}

/** The character without any terrain attunement effect (their temporary Hit Points stay, as for any effect). */
export function clearTerrainEffects(character: Character): Character {
    let next = character;
    let active = getActiveTerrainEffect(next);
    while (active) {
        next = deactivateEffect(next, active.effect.id);
        active = getActiveTerrainEffect(next);
    }
    return next;
}

/**
 * Switch on the effect of a terrain at the spell's rank, after switching off every other terrain attunement effect
 * (also an older one of the same terrain). A terrain without a library effect (it only has a text) changes nothing.
 */
export function activateTerrainAttunementEffect(character: Character, terrain: TerrainId, rank: number, instanceId: string): Character {
    const def = getTerrainEffectDef(terrain);
    if (!def) return character;
    const cleared = clearTerrainEffects(character);
    return activateEffect(cleared, timedLibraryEffect(cleared, createActiveEffect(def, instanceId, { rank })));
}
