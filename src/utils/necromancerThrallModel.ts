/**
 * Modello dei thrall del Necromancer (Impossible Magic, "Thralls" p. 31).
 *
 * Regole di base (manuale): un thrall e' una creatura di livello -1, senza mente e non morta, 1 PF, immune a
 * sanguinamento, effetti di morte, malattia, mentali e veleno; fallisce automaticamente le prove e ogni prova
 * contro di lui riesce. Piccolo o Medio a scelta, Velocita' 15 ft, dura 1 minuto. Contribuisce ai fiancheggiamenti.
 * Il suo spazio e' terreno difficile e chi vi entra puo' spingerlo. Il Colpo (Comanda un Thrall) usa il modificatore
 * di attacco con incantesimo e infligge 1d6 contundente/perforante/tagliente, +1d6 al 5 e ogni 4 livelli.
 *
 * Gli incantesimi grave e i talenti cambiano questi numeri (Conglomerate of Limbs, Perfected Thrall, Amalgamate...):
 * ogni variante e' un `ThrallKind` con il suo modello. Funzioni pure, nessun effetto sul personaggio.
 */

import type { Character } from '../types/character';
import { getGraveSpellRank, getThrallChargeDice, getThrallStrikeDice, getThrallSpeedBonus } from './necromancerThralls';
import { hasMobileThralls, hasTheHallowedDead, hasTheUnholyDead } from './necromancerSimpleFeats';
import { getInnateSpellStats } from './innateSpellStats';

export type ThrallSize = 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';

export type ThrallKind =
    | 'standard'
    | 'amalgamation'
    | 'conglomerate-of-limbs'
    | 'living-graveyard'
    | 'perfected'
    | 'bloody-tendril'
    | 'skeletal-lancer'
    | 'recurring-nightmare';

export interface ThrallTemplate {
    kind: ThrallKind;
    /** Taglie ammesse; la prima e' quella predefinita */
    sizes: ThrallSize[];
    /** PF di base (a rango base dell'incantesimo per le varianti che salgono con il rango) */
    hitPoints: number;
    /** PF in piu' per ogni rango oltre il rango base dell'incantesimo (0 se non sale) */
    hitPointsPerRank: number;
    /** Rango base dell'incantesimo che crea la variante (null per i thrall senza incantesimo proprio) */
    baseRank: number | null;
    speed: number;
    flySpeed?: number;
    /** Portata del Colpo in piedi (5 se non indicato) */
    reach: number;
    /** Il thrall non si muove */
    immobile?: boolean;
    /** Condivide lo spazio con altre creature (Recurring Nightmare) */
    sharesSpace?: boolean;
    /** Danni extra del Colpo con Thrall Charge, in d6, per rango minimo: [rango, d6] in ordine crescente. Null = usa la tabella di Thrall Charge */
    chargeBonusDice?: Array<[number, number]>;
    /** Tipo del Colpo se fissato dalla variante */
    strikeDamageType?: string;
    /** Colpi per Thrall Charge */
    strikesPerCharge?: number;
    /** Quante volte compare per incantesimo (default 1) */
    countPerCast?: (rank: number) => number;
    /** PF persi al posto della distruzione (Perfected Thrall) */
    hitPointLossInsteadOfDestruction?: number;
    /** Immune ai danni fisici (Bloody Tendrils) */
    immuneToPhysical?: boolean;
}

const D6_FLAT = (n: number): Array<[number, number]> => [[0, n]];

export const THRALL_TEMPLATES: Record<ThrallKind, ThrallTemplate> = {
    standard: { kind: 'standard', sizes: ['medium', 'small'], hitPoints: 1, hitPointsPerRank: 0, baseRank: null, speed: 15, reach: 5 },
    // Amalgamate (talento 14): due thrall adiacenti fusi, Grande, portata 10, Velocita' 25; bonus di stato ai danni = livello
    amalgamation: { kind: 'amalgamation', sizes: ['large'], hitPoints: 1, hitPointsPerRank: 0, baseRank: null, speed: 25, reach: 10 },
    'conglomerate-of-limbs': {
        kind: 'conglomerate-of-limbs', sizes: ['huge'], hitPoints: 40, hitPointsPerRank: 10, baseRank: 4, speed: 25, reach: 10, strikesPerCharge: 2,
    },
    'living-graveyard': {
        kind: 'living-graveyard', sizes: ['gargantuan'], hitPoints: 400, hitPointsPerRank: 0, baseRank: null, speed: 60, reach: 15,
        chargeBonusDice: D6_FLAT(3), strikeDamageType: 'bludgeoning',
    },
    perfected: {
        kind: 'perfected', sizes: ['medium', 'small'], hitPoints: 200, hitPointsPerRank: 0, baseRank: null, speed: 40, reach: 5,
        chargeBonusDice: D6_FLAT(6), hitPointLossInsteadOfDestruction: 20,
    },
    'bloody-tendril': {
        kind: 'bloody-tendril', sizes: ['medium'], hitPoints: 1, hitPointsPerRank: 0, baseRank: 3, speed: 0, reach: 10,
        immobile: true, immuneToPhysical: true, strikeDamageType: 'bludgeoning', countPerCast: rank => 3 + Math.floor((rank - 3) / 3),
    },
    'skeletal-lancer': {
        kind: 'skeletal-lancer', sizes: ['medium', 'small'], hitPoints: 1, hitPointsPerRank: 0, baseRank: 7, speed: 30, reach: 10,
        chargeBonusDice: [[7, 2], [8, 3]], strikeDamageType: 'piercing', countPerCast: () => 5,
    },
    'recurring-nightmare': {
        kind: 'recurring-nightmare', sizes: ['medium', 'small'], hitPoints: 1, hitPointsPerRank: 0, baseRank: 7, speed: 15, flySpeed: 60, reach: 5,
        sharesSpace: true, chargeBonusDice: [[7, 2], [8, 3]], strikeDamageType: 'void',
    },
};

export interface ThrallStats {
    kind: ThrallKind;
    size: ThrallSize;
    level: -1;
    maxHitPoints: number;
    hitPoints: number;
    /** Velocita' a terra, comprese Ossa (+5 ft) */
    speed: number;
    flySpeed?: number;
    /** Velocita' di scalata/nuoto concessa da Mobile Thralls (pari alla Velocita' a terra), scelta dal giocatore */
    mobileSpeedOptions: Array<'climb' | 'swim' | 'fly'>;
    reach: number;
    immobile: boolean;
    sharesSpace: boolean;
    /** Modificatore di attacco del Colpo del thrall = modificatore di attacco con incantesimo */
    attackModifier: number;
    /** Dadi d6 del Colpo base */
    strikeDice: number;
    /** d6 extra quando si usa Thrall Charge (cantrip o bonus della variante) */
    chargeExtraDice: number;
    /** Bonus di stato ai danni se il thrall viene distrutto con il Colpo di Thrall Charge (= rango dell'incantesimo) */
    chargeDestroyBonus: number;
    /** Bonus di stato ai danni dell'Amalgamate (= livello) */
    flatDamageBonus: number;
    /** Danni spirituali extra dei Colpi (The Hallowed Dead / The Unholy Dead: 1, 2 dal 10) */
    spiritBonusDamage: number;
    strikesPerCharge: number;
    damageType: string;
    holy: boolean;
    unholy: boolean;
    immunities: string[];
    hitPointLossInsteadOfDestruction?: number;
}

export const THRALL_IMMUNITIES = ['bleed', 'death effects', 'disease', 'mental', 'poison'] as const;

const SIZES_TO_STRING: Record<string, ThrallSize> = {
    tiny: 'tiny', small: 'small', medium: 'medium', large: 'large', huge: 'huge', gargantuan: 'gargantuan',
};

/** PF massimi della variante all'incantesimo di rango `rank` (il rango dei grave spell e' meta' livello, arrotondato in alto). */
export function getThrallMaxHitPoints(kind: ThrallKind, rank: number): number {
    const tpl = THRALL_TEMPLATES[kind];
    if (tpl.baseRank === null || tpl.hitPointsPerRank === 0) return tpl.hitPoints;
    return tpl.hitPoints + tpl.hitPointsPerRank * Math.max(0, rank - tpl.baseRank);
}

/** d6 extra del Colpo con Thrall Charge: quelli del cantrip piu' quelli della variante ("an additional 2d6 damage"). */
export function getThrallChargeExtraDice(kind: ThrallKind, rank: number): number {
    const base = getThrallChargeDice(rank);
    const table = THRALL_TEMPLATES[kind].chargeBonusDice;
    if (!table) return base;
    let variant = 0;
    for (const [minRank, dice] of table) if (rank >= minRank) variant = dice;
    return base + variant;
}

/** Statistiche di un thrall di tipo `kind` per il personaggio, al rango di grave spell corrente. */
export function getThrallStats(
    character: Character,
    kind: ThrallKind = 'standard',
    options: { size?: ThrallSize; hitPoints?: number } = {},
): ThrallStats {
    const tpl = THRALL_TEMPLATES[kind];
    const level = character.level || 1;
    const rank = getGraveSpellRank(level);
    const size = options.size && tpl.sizes.includes(SIZES_TO_STRING[options.size]) ? options.size : tpl.sizes[0];
    const maxHitPoints = getThrallMaxHitPoints(kind, rank);
    const speedBonus = tpl.immobile ? 0 : getThrallSpeedBonus(character);
    const fly = tpl.flySpeed !== undefined ? tpl.flySpeed + speedBonus : undefined;
    const spiritBonus = (hasTheHallowedDead(character) || hasTheUnholyDead(character)) ? (level >= 10 ? 2 : 1) : 0;
    const mobile: Array<'climb' | 'swim' | 'fly'> = hasMobileThralls(character) && !tpl.immobile
        ? (level >= 8 ? ['climb', 'swim', 'fly'] : ['climb', 'swim'])
        : [];
    const { spellAttack } = getInnateSpellStats(character, 'occult', 'int');
    return {
        kind,
        size,
        level: -1,
        maxHitPoints,
        hitPoints: Math.min(maxHitPoints, options.hitPoints ?? maxHitPoints),
        speed: tpl.immobile ? 0 : tpl.speed + speedBonus,
        ...(fly !== undefined ? { flySpeed: fly } : {}),
        mobileSpeedOptions: mobile,
        reach: tpl.reach,
        immobile: !!tpl.immobile,
        sharesSpace: !!tpl.sharesSpace,
        attackModifier: spellAttack,
        strikeDice: getThrallStrikeDice(level),
        chargeExtraDice: getThrallChargeExtraDice(kind, rank),
        chargeDestroyBonus: rank,
        flatDamageBonus: kind === 'amalgamation' ? level : 0,
        spiritBonusDamage: spiritBonus,
        strikesPerCharge: tpl.strikesPerCharge ?? 1,
        damageType: tpl.strikeDamageType ?? 'bludgeoning',
        holy: hasTheHallowedDead(character),
        unholy: hasTheUnholyDead(character),
        immunities: [...THRALL_IMMUNITIES],
        ...(tpl.hitPointLossInsteadOfDestruction ? { hitPointLossInsteadOfDestruction: tpl.hitPointLossInsteadOfDestruction } : {}),
    };
}

/** Danno medio del Colpo di un thrall comandato con Thrall Charge (d6 base + d6 extra, + bonus di stato se distrutto). */
export function getThrallChargeAverageDamage(stats: ThrallStats, destroyed: boolean): number {
    const dice = stats.strikeDice + stats.chargeExtraDice;
    const flat = stats.flatDamageBonus + stats.spiritBonusDamage + (destroyed ? stats.chargeDestroyBonus : 0);
    return (dice * 3.5 + flat) * stats.strikesPerCharge;
}
