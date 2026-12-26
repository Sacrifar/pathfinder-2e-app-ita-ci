import type { Character, CharacterFeat } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Tipi di danno scelibili per l'Esplosione Elementale (Elemental Blast) per elemento.
 * Base: descrizione dell'azione; extra: talento Versatile Blasts (regole ActiveEffectLike su
 * flags.system.kineticist.elementalBlast.<elemento>.damageTypes).
 */
export const BLAST_BASE_DAMAGE_TYPES: Record<string, string[]> = {
    air: ['electricity', 'slashing'],
    earth: ['bludgeoning', 'piercing'],
    fire: ['fire'],
    metal: ['piercing', 'slashing'],
    water: ['bludgeoning', 'cold'],
    wood: ['bludgeoning', 'vitality'],
};

export const VERSATILE_BLASTS_DAMAGE_TYPES: Record<string, string> = {
    air: 'cold',
    earth: 'poison',
    fire: 'cold',
    metal: 'electricity',
    water: 'acid',
    wood: 'poison',
};

export function getBlastDamageTypes(element: string, hasVersatileBlasts: boolean): string[] {
    const key = element.toLowerCase();
    const base = BLAST_BASE_DAMAGE_TYPES[key] ?? [];
    const extra = hasVersatileBlasts ? VERSATILE_BLASTS_DAMAGE_TYPES[key] : undefined;
    return extra && !base.includes(extra) ? [...base, extra] : base;
}

/**
 * Talenti che abilitano opzioni dell'Esplosione Elementale (id Foundry + slug).
 * Un'opzione e' visibile/attiva solo se il talento e' nel personaggio con livello
 * di acquisizione <= livello corrente (builder-mode: i talenti non vengono mai cancellati).
 */
export const BLAST_FEAT_IDS = {
    weaponInfusion: { rawId: 'Gvx8Mdg5mxUtTD5g', slug: 'weapon-infusion' },
    versatileBlasts: { rawId: 'DSN8HoWGaf42eyxY', slug: 'versatile-blasts' },
    consumePower: { rawId: '2pJhI6FL9hvXhXUZ', slug: 'consume-power' },
    tempestFury: { rawId: '8iHpUB0bYaHh86Kk', slug: "crowned-in-tempest's-fury" },
    igniteTheSun: { rawId: 'uKeUPPqV1cNnIy0h', slug: 'ignite-the-sun' },
    furnaceForm: { rawId: '6vHkvQv0j56nZuR3', slug: 'furnace-form' },
    rebirthInStone: { rawId: 'mNiJvsbyxdLBnTRs', slug: 'rebirth-in-living-stone' },
    alloyFlesh: { rawId: 'AkUvfczLFJcsv3Sp', slug: 'alloy-flesh-and-steel' },
    livingBonfire: { rawId: 'nvahDuuKRE0T8Sh9', slug: 'living-bonfire' },
} as const;

export type BlastFeatKey = keyof typeof BLAST_FEAT_IDS;
export type BlastFeatAccess = Record<BlastFeatKey, boolean>;

interface BlastCharacterLike extends Partial<Pick<Character, 'variantRules' | 'level'>> {
    feats?: CharacterFeat[];
}

export function hasKineticistBlastFeat(character: BlastCharacterLike, key: BlastFeatKey): boolean {
    const { rawId, slug } = BLAST_FEAT_IDS[key];
    const level = character.level || 1;
    return getEffectiveFeats(character).some(
        f => (f.featId === rawId || f.featId === slug) && (f.level ?? 1) <= level
    );
}

/**
 * Safe Elements (talento di classe, passivo): concede l'azione Pacifying Infusion.
 * Conta solo se posseduto (slug o Foundry _id) con livello di acquisizione <= livello PG
 * (builder-mode: i talenti sopra il livello restano in feats[] ma vanno ignorati).
 */
export const SAFE_ELEMENTS_FEAT_IDS = { rawId: 'ZBPRABDXeLVwxFC7', slug: 'safe-elements' } as const;

export function hasSafeElementsFeat(character: BlastCharacterLike): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(
        f => (f.featId === SAFE_ELEMENTS_FEAT_IDS.rawId || f.featId === SAFE_ELEMENTS_FEAT_IDS.slug) && (f.level ?? 1) <= level
    );
}

export function getBlastFeatAccess(character: BlastCharacterLike): BlastFeatAccess {
    const out = {} as BlastFeatAccess;
    (Object.keys(BLAST_FEAT_IDS) as BlastFeatKey[]).forEach(k => { out[k] = hasKineticistBlastFeat(character, k); });
    return out;
}

// ---------------------------------------------------------------------------
// Weapon Infusion (talento di 1o livello): varianti dell'Esplosione Elementale
// ---------------------------------------------------------------------------

/** Gittata base (piedi) dell'Esplosione a distanza per elemento (descrizione di Elemental Blast). */
export const BLAST_BASE_RANGE_FEET: Record<string, number> = {
    air: 60,
    earth: 30,
    fire: 60,
    metal: 30,
    water: 30,
    wood: 30,
};

export const WEAPON_INFUSION_MELEE_TRAITS = ['agile', 'backswing', 'forceful', 'reach', 'sweep'] as const;
export type WeaponInfusionMeleeTrait = typeof WEAPON_INFUSION_MELEE_TRAITS[number];

/** Opzioni a distanza: [valore, gittata in piedi, tratti aggiunti]. */
export const WEAPON_INFUSION_RANGED_OPTIONS = {
    'volley-30': { range: 100, traits: ['volley-30'] },
    propulsive: { range: 50, traits: ['propulsive'] },
    thrown: { range: 20, traits: ['thrown'] },
} as const;
export type WeaponInfusionRangedOption = keyof typeof WEAPON_INFUSION_RANGED_OPTIONS;
export const WEAPON_INFUSION_RANGED_KEYS = Object.keys(WEAPON_INFUSION_RANGED_OPTIONS) as WeaponInfusionRangedOption[];

export const WEAPON_INFUSION_DAMAGE_TYPES = ['bludgeoning', 'piercing', 'slashing'] as const;
export type WeaponInfusionDamageType = typeof WEAPON_INFUSION_DAMAGE_TYPES[number];

/**
 * Tipi di danno scelibili in un'unica lista: quelli dell'elemento (con Versatile Blasts) e,
 * con Weapon Infusion, i tipi fisici mancanti, ciascuno una sola volta e nell'ordine atteso.
 */
export function getBlastSelectableDamageTypes(
    element: string,
    hasVersatileBlasts: boolean,
    hasWeaponInfusion: boolean
): string[] {
    const own = getBlastDamageTypes(element, hasVersatileBlasts);
    if (!hasWeaponInfusion) return own;
    return [...own, ...WEAPON_INFUSION_DAMAGE_TYPES.filter(dt => !own.includes(dt))];
}

/** Scelte di Weapon Infusion per una card dell'Esplosione ('' = nessuna). */
export interface BlastInfusionState {
    meleeTrait: WeaponInfusionMeleeTrait | '';
    rangedOption: WeaponInfusionRangedOption | '';
    damageType: WeaponInfusionDamageType | '';
    /** Interruttore situazionale: backswing (dopo un mancato), sweep (altro bersaglio), volley (bersaglio entro 30 ft) */
    situational: boolean;
    /** Forceful: 0 = primo attacco, 1 = secondo attacco del turno, 2 = terzo o successivi */
    forcefulStep: 0 | 1 | 2;
}

export const DEFAULT_BLAST_INFUSION: BlastInfusionState = {
    meleeTrait: '',
    rangedOption: '',
    damageType: '',
    situational: false,
    forcefulStep: 0,
};

export interface BlastInfusionEffects {
    /** Tratti aggiunti dall'infusione (vuoto se nessuna opzione scelta) */
    traits: string[];
    /** Gittata in piedi: a distanza (base o infusa), in mischia solo con reach (10) altrimenti 5 */
    rangeFeet: number;
    isAgile: boolean;
    /** Contributo di Forza al danno (corpo a corpo, thrown: pieno; propulsive: meta' arrotondata per difetto se positiva) */
    strDamage: number;
    /** Bonus/malus al tiro per perforare un'azione situazionale attiva (+1 backswing/sweep, -2 volley) */
    attackModifier: number;
    /** Bonus di circostanza al danno da forceful (1x o 2x i dadi) */
    forcefulDamage: number;
    /** Tipo di danno imposto dall'infusione (altrimenti quello dell'elemento) */
    damageType: WeaponInfusionDamageType | undefined;
}

/** Modificatore piatto al danno: Costituzione (solo 2 azioni) + Forza + forceful. */
export function getBlastFlatDamage(isTwoActions: boolean, conMod: number, fx: BlastInfusionEffects): number {
    return (isTwoActions ? conMod : 0) + fx.strDamage + fx.forcefulDamage;
}

/** Danno da Forza di un'Esplosione: mischia e thrown pieno, propulsive meta' (piena se negativa), altrimenti 0. */
export function getBlastStrengthDamage(
    strMod: number,
    isMelee: boolean,
    rangedOption: WeaponInfusionRangedOption | ''
): number {
    if (isMelee || rangedOption === 'thrown') return strMod;
    if (rangedOption === 'propulsive') return strMod < 0 ? strMod : Math.floor(strMod / 2);
    return 0;
}

/**
 * Risolve gli effetti di Weapon Infusion per una card dell'Esplosione.
 * Senza il talento (hasWeaponInfusion false) nessuna scelta ha effetto.
 * Mischia: una sola opzione tra agile/backswing/forceful/reach/sweep. Distanza: una sola tra le tre.
 */
export function resolveBlastInfusion(
    state: BlastInfusionState,
    ctx: { hasWeaponInfusion: boolean; isMelee: boolean; element: string; strMod: number; diceCount: number }
): BlastInfusionEffects {
    const element = ctx.element.toLowerCase();
    const baseRange = BLAST_BASE_RANGE_FEET[element] ?? 30;
    const active = ctx.hasWeaponInfusion;
    const meleeTrait = active && ctx.isMelee ? state.meleeTrait : '';
    const rangedOption = active && !ctx.isMelee ? state.rangedOption : '';
    const rangedDef = rangedOption ? WEAPON_INFUSION_RANGED_OPTIONS[rangedOption] : undefined;

    const traits: string[] = meleeTrait ? [meleeTrait] : rangedDef ? [...rangedDef.traits] : [];
    const rangeFeet = ctx.isMelee ? (meleeTrait === 'reach' ? 10 : 5) : (rangedDef?.range ?? baseRange);

    let attackModifier = 0;
    if (state.situational) {
        if (meleeTrait === 'backswing' || meleeTrait === 'sweep') attackModifier = 1;
        else if (rangedOption === 'volley-30') attackModifier = -2;
    }

    return {
        traits,
        rangeFeet,
        isAgile: meleeTrait === 'agile',
        strDamage: getBlastStrengthDamage(ctx.strMod, ctx.isMelee, rangedOption),
        attackModifier,
        forcefulDamage: meleeTrait === 'forceful' ? state.forcefulStep * ctx.diceCount : 0,
        damageType: active && state.damageType ? state.damageType : undefined,
    };
}
