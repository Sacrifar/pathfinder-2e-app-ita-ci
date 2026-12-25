/**
 * Geomancer terrain attunement (Secrets of Magic archetype). Geomancer Dedication: "When you expend a spell slot to cast a
 * spell with a trait that corresponds to the type of terrain you are currently in, you gain the terrain attunement effect
 * for that type of terrain." Attunement Shift: "You alter your terrain attunement to a terrain that matches a trait of the
 * spell you just cast ... instead of using the terrain you're actually in ... reverts 1 minute after".
 *
 * Both feats carry the terrain as a toggleable `RollOption` with nine suboptions; the player picks it in the situational
 * panel (a choice of the moment). The pick of Attunement Shift wins over the one of the Dedication while it is set.
 * The effects on yourself that last 1 round (Aquatic, Mountain, Plains, Underground) are library effects the player
 * switches on with the spell rank (effect-library.json); the ones on enemies and the flight of the Sky are texts
 * (a reminder on the spells bar): they depend on targets and saving throws, which the sheet does not track.
 */
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectByName, type EffectDef } from '../data/effectLibrary';
import { rollOptionPickValues } from './featDailyPicks';
import { getEffectiveFeats } from './featSlotUsage';

export const TERRAIN_IDS = ['aquatic', 'arctic', 'desert', 'forest', 'mountain', 'plains', 'sky', 'swamp', 'underground'] as const;
export type TerrainId = typeof TERRAIN_IDS[number];

export interface TerrainAttunementInfo {
    /** Trait a spell needs for the attunement to apply */
    trait: string;
    /** On yourself (a benefit you gain) or on the enemies near you (they get a saving throw) */
    target: 'self' | 'enemies';
    /** The library effect (without prefix) that applies the benefit on the sheet */
    effectName?: string;
    en: string;
    it: string;
}

export const TERRAIN_ATTUNEMENT: Record<TerrainId, TerrainAttunementInfo> = {
    aquatic: { trait: 'water', target: 'self', effectName: 'Terrain Attunement (Aquatic)',
        en: 'In water you gain a swim Speed equal to your land Speed; on a surface you can use your swim Speed, if you have one, as your land Speed. Lasts 1 round.',
        it: 'In acqua ottieni una Velocità di nuoto pari alla tua Velocità sul terreno; su una superficie puoi usare la tua Velocità di nuoto, se ne hai una, come Velocità sul terreno. Dura 1 round.' },
    arctic: { trait: 'cold', target: 'enemies',
        en: 'Enemies make a Fortitude save: -5 ft status penalty to their Speeds for 2 rounds (-10 ft on a critical failure).',
        it: 'I nemici tentano un tiro salvezza su Tempra: penalità di status di -1,5 m alle loro Velocità per 2 round (-3 m con un fallimento critico).' },
    desert: { trait: 'fire', target: 'enemies',
        en: 'Enemies make a Fortitude save: on a failure they are fatigued until they drink water or another potable liquid.',
        it: 'I nemici tentano un tiro salvezza su Tempra: con un fallimento sono Affaticati finché non bevono acqua o un altro liquido potabile.' },
    forest: { trait: 'plant', target: 'enemies',
        en: 'Enemies make a Reflex save: on a failure they are clumsy 1 for 1 round (clumsy 2 on a critical failure).',
        it: 'I nemici tentano un tiro salvezza su Riflessi: con un fallimento sono Maldestri 1 per 1 round (Maldestri 2 con un fallimento critico).' },
    mountain: { trait: 'earth', target: 'self', effectName: 'Terrain Attunement (Mountain)',
        en: 'You gain resistance to physical damage (except adamantine) equal to the spell rank for 1 round.',
        it: 'Ottieni resistenza ai danni fisici (tranne adamantio) pari al grado dell\'incantesimo per 1 round.' },
    plains: { trait: 'plant', target: 'self', effectName: 'Terrain Attunement (Plains)',
        en: 'You gain temporary Hit Points equal to the spell rank for 1 round.',
        it: 'Ottieni PF temporanei pari al grado dell\'incantesimo per 1 round.' },
    sky: { trait: 'air', target: 'self',
        en: 'You can Fly up to 10 feet. If you are in the air at the end of the turn and have no fly Speed, you fall.',
        it: 'Puoi Volare fino a 3 m. Se alla fine del turno sei in aria e non hai una Velocità di volo, cadi.' },
    swamp: { trait: 'plant', target: 'enemies',
        en: 'Enemies make a basic Fortitude save: persistent poison damage equal to half the spell rank (minimum 1).',
        it: 'I nemici tentano un tiro salvezza base su Tempra: subiscono danni persistenti da veleno pari a metà del grado dell\'incantesimo (minimo 1).' },
    underground: { trait: 'earth', target: 'self', effectName: 'Terrain Attunement (Underground)',
        en: 'For 1 round you gain darkvision and imprecise tremorsense out to 15 feet.',
        it: 'Per 1 round ottieni scurovisione e percezione tellurica imprecisa fino a 4,5 m.' },
};

/** Names of the traits that match a terrain (as in the Italian descriptions of the feats) */
export const TERRAIN_TRAIT_LABEL: Record<string, { en: string; it: string }> = {
    air: { en: 'air', it: 'aria' }, cold: { en: 'cold', it: 'freddo' }, earth: { en: 'earth', it: 'terra' },
    fire: { en: 'fire', it: 'fuoco' }, plant: { en: 'plant', it: 'vegetale' }, water: { en: 'water', it: 'acqua' },
};

export interface TerrainAttunement {
    terrain: TerrainId;
    /** Where the terrain comes from: the Dedication (the terrain you are in) or Attunement Shift (overrides it for 1 minute) */
    source: 'dedication' | 'shift';
    featId: string;
}

const isTerrain = (v: string | undefined): v is TerrainId => !!v && (TERRAIN_IDS as readonly string[]).includes(v);

/** The terrain attunement the character has picked: Attunement Shift first, else Geomancer Dedication. */
export function getTerrainAttunement(character: Character): TerrainAttunement | undefined {
    let found: TerrainAttunement | undefined;
    for (const cf of getEffectiveFeats(character)) {
        const feat = getFeatById(cf.featId);
        if (!feat || !Array.isArray(feat.rules)) continue;
        const picked = rollOptionPickValues(feat.rules, cf.choiceMap, character.level);
        const shift = picked['attunement-shift'];
        if (isTerrain(shift)) return { terrain: shift, source: 'shift', featId: cf.featId };
        const own = picked['terrain-attunement'];
        if (!found && isTerrain(own)) found = { terrain: own, source: 'dedication', featId: cf.featId };
    }
    return found;
}

/** The library effect that applies the benefit of a terrain on the sheet (undefined: it only has a text). */
export function getTerrainEffectDef(terrain: TerrainId): EffectDef | undefined {
    const name = TERRAIN_ATTUNEMENT[terrain].effectName;
    return name ? getEffectByName(name.replace(/^Effect: /, '')) : undefined;
}
