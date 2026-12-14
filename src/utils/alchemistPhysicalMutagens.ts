/**
 * Alchemist physical mutagens (Bestial, Juggernaut, Quicksilver): manual toggles, one per mutagen (several can be on:
 * mutagenist greater field discovery), plus a quality (tier) pick. Values come from the pf2e data (equipment and
 * equipment-effects) and Player Core 2 (mutagens p.288-289, Mutant Physique feat 8).
 *
 * Mutagen effects (always, whoever uses the mutagen):
 *  - Bestial:     item bonus to Athletics and unarmed attack rolls, -2 to Reflex saves/Acrobatics/Stealth, claw + jaws strikes.
 *  - Juggernaut:  item bonus to Fortitude saves, -2 to Will saves/Perception/initiative.
 *  - Quicksilver: item bonus to Acrobatics/Stealth/Thievery/Reflex, -2 to Fortitude, status bonus to Speed.
 * Mutant Physique (feat) adds: Bestial -> item bonus to Intimidation and claws/jaws one die step up with deadly d10;
 * Juggernaut -> physical resistance (see alchemistMutagens.ts); Quicksilver -> 10 ft Step and squeezing (text only).
 * One-time effects on activation (setPhysicalMutagen): Juggernaut temporary HP, Quicksilver HP loss (twice the level).
 * Juggernaut greater/major also upgrade Fortitude degrees (saveDegreeUpgrades.ts); Quicksilver adds an item bonus to
 * Dexterity-based attack rolls ('dex-attack').
 * Not modelled (text reminders in the modal): regaining the temporary HP at full HP, the non-recoverable HP of
 * Quicksilver, the duration bookkeeping.
 */
import type { Buff, BonusSelector, BonusType, Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getEffectById } from '../data/effectLibrary';
import { hasMutantPhysiqueAvailable, isMutagenPerfect, JUGGERNAUT_PHYSIQUE_TOGGLE } from './alchemistMutagens';

export type PhysicalMutagen = 'bestial' | 'juggernaut' | 'quicksilver';
export type MutagenTier = 'lesser' | 'moderate' | 'greater' | 'major';

export const BESTIAL_PHYSIQUE_TOGGLE = 'alchemist:bestial-physique';
export const QUICKSILVER_PHYSIQUE_TOGGLE = 'alchemist:quicksilver-physique';
export const PHYSICAL_MUTAGEN_TOGGLES: Record<PhysicalMutagen, string> = {
    bestial: BESTIAL_PHYSIQUE_TOGGLE,
    juggernaut: JUGGERNAUT_PHYSIQUE_TOGGLE,
    quicksilver: QUICKSILVER_PHYSIQUE_TOGGLE,
};
const TIER_TOGGLE_PREFIX = 'alchemist:mutagen-tier:';
const BUFF_SOURCE = 'alchemist:physical-mutagen';

interface TierData { tier: MutagenTier; minLevel: number; bonus: number; speed: number; tempHp: number; claw: [number, number]; jaws: [number, number] } // [dice, die]
export const MUTAGEN_TIERS: TierData[] = [
    { tier: 'lesser', minLevel: 1, bonus: 1, speed: 5, tempHp: 5, claw: [1, 4], jaws: [1, 6] },
    { tier: 'moderate', minLevel: 3, bonus: 2, speed: 10, tempHp: 10, claw: [2, 6], jaws: [2, 8] },
    { tier: 'greater', minLevel: 11, bonus: 3, speed: 15, tempHp: 30, claw: [3, 8], jaws: [3, 10] },
    { tier: 'major', minLevel: 17, bonus: 4, speed: 20, tempHp: 45, claw: [4, 8], jaws: [4, 10] },
];
const STEP_UP: Record<number, number> = { 4: 6, 6: 8, 8: 10, 10: 12 };

export function getAvailableMutagenTiers(character: Character): MutagenTier[] {
    return MUTAGEN_TIERS.filter(t => character.level >= t.minLevel).map(t => t.tier);
}

/** The chosen quality if the character can make it, otherwise the best one by level. */
export function getMutagenTier(character: Character): TierData {
    const available = MUTAGEN_TIERS.filter(t => character.level >= t.minLevel);
    const picked = (character.activeToggles || []).find(t => t.startsWith(TIER_TOGGLE_PREFIX))?.slice(TIER_TOGGLE_PREFIX.length);
    return available.find(t => t.tier === picked) ?? available[available.length - 1] ?? MUTAGEN_TIERS[0];
}

/** Pick the quality (null = best available). */
export function setMutagenTier(character: Character, tier: MutagenTier | null): Character {
    const rest = (character.activeToggles || []).filter(t => !t.startsWith(TIER_TOGGLE_PREFIX));
    return { ...character, activeToggles: tier ? [...rest, TIER_TOGGLE_PREFIX + tier] : rest };
}

/** Damage taken by drinking (Quicksilver): temporary HP go first. The same sheet when there are no Hit Points to track */
export function takeMutagenDamage(character: Character, amount: number): Character {
    if (!character.hitPoints || amount <= 0) return character;
    const temporary = character.hitPoints.temporary || 0;
    const fromTemp = Math.min(temporary, amount);
    const current = Math.max(0, character.hitPoints.current - (amount - fromTemp));
    return { ...character, hitPoints: { ...character.hitPoints, current, temporary: temporary - fromTemp } };
}

/**
 * Turn a mutagen on/off. Turning it on from off also applies the one-time effects of the activation:
 *  - Juggernaut: temporary HP of the quality (they do not stack: the higher value is kept);
 *  - Quicksilver: damage equal to twice your level (the HP lost this way cannot be recovered while it lasts: manual).
 * Neither when the same mutagen is already on as a library card: it is one drink.
 */
export function setPhysicalMutagen(character: Character, mutagen: PhysicalMutagen, on: boolean): Character {
    const id = PHYSICAL_MUTAGEN_TOGGLES[mutagen];
    const wasOn = !!character.activeToggles?.includes(id);
    const rest = (character.activeToggles || []).filter(t => t !== id);
    let next: Character = { ...character, activeToggles: on ? [...rest, id] : rest };
    if (on && !wasOn && next.hitPoints && !hasMutagenCard(next, mutagen)) {
        if (mutagen === 'juggernaut') {
            const temporary = Math.max(next.hitPoints.temporary || 0, getMutagenTier(next).tempHp);
            next = { ...next, hitPoints: { ...next.hitPoints, temporary } };
        } else if (mutagen === 'quicksilver' && !isMutagenPerfect(next)) {
            // The HP loss is the drawback: none with Perfect Mutagen
            next = takeMutagenDamage(next, 2 * (next.level || 1));
        }
    }
    return next;
}

export function isPhysicalMutagenActive(character: Character, mutagen: PhysicalMutagen): boolean {
    return !!character.activeToggles?.includes(PHYSICAL_MUTAGEN_TOGGLES[mutagen]);
}

/** Bestial mutagen on AND the Mutant Physique feat. */
export function isBestialPhysiqueActive(character: Character): boolean {
    return hasMutantPhysiqueAvailable(character) && isPhysicalMutagenActive(character, 'bestial');
}

/** Item bonus to Intimidation from Mutant Physique + Bestial Mutagen (0 otherwise). */
export function getMutantPhysiqueIntimidationBonus(character: Character): number {
    return isBestialPhysiqueActive(character) ? getMutagenTier(character).bonus : 0;
}

/** The best quality among the Bestial Mutagen cards of the effect library; undefined without one */
function bestialCardTier(character: Character): TierData | undefined {
    const names = (character.activeEffects ?? []).map(e => getEffectById(e.effectId)?.name ?? '').filter(n => n.startsWith(LIBRARY_NAMES.bestial));
    return [...MUTAGEN_TIERS].reverse().find(t => names.some(n => n.toLowerCase().includes(`(${t.tier})`)));
}

/**
 * Claw and jaws of the Bestial Mutagen (empty when neither the modal toggle nor a card is on: one drink, so one pair, with the card's
 * quality); Mutant Physique steps the dice up and adds deadly d10.
 */
export function getBestialPhysiqueStrikes(character: Character): LoadedWeapon[] {
    const card = bestialCardTier(character);
    if (!card && !isPhysicalMutagenActive(character, 'bestial')) return [];
    const tier = card ?? getMutagenTier(character);
    const physique = hasMutantPhysiqueAvailable(character);
    const make = (id: string, name: string, nameIt: string, [dice, die]: [number, number], damageType: string, traits: string[]): LoadedWeapon => ({
        id, name, nameIt, category: 'unarmed', group: 'brawling', damage: `${dice}d${physique ? STEP_UP[die] ?? die : die}`, damageType,
        traits: physique ? [...traits, 'deadly-d10'] : traits, rarity: 'common', hands: 0, bulk: 0, priceGp: 0, range: null, reload: '', level: 0, description: '',
        // Major: «You gain weapon specialization with the claw and jaws, or greater weapon specialization if you already have» it
        ...(tier.tier === 'major' ? { grantsWeaponSpecialization: true } : {}),
    } as LoadedWeapon);
    return [
        make('bestial-mutagen-claw', 'Claw (Bestial Mutagen)', 'Artiglio (Mutageno Bestiale)', tier.claw, 'slashing', ['agile', 'unarmed']),
        make('bestial-mutagen-jaws', 'Jaws (Bestial Mutagen)', 'Fauci (Mutageno Bestiale)', tier.jaws, 'piercing', ['unarmed']),
    ];
}

const LIBRARY_NAMES: Record<PhysicalMutagen, string> = { bestial: 'Bestial Mutagen', juggernaut: 'Juggernaut Mutagen', quicksilver: 'Quicksilver Mutagen' };

/** The same mutagen is also on as a library effect card: it is one mutagen, the card applies its drawback */
export function hasMutagenCard(character: Character, mutagen: PhysicalMutagen): boolean {
    return (character.activeEffects ?? []).some(e => getEffectById(e.effectId)?.name.startsWith(LIBRARY_NAMES[mutagen]));
}

/** Recalculation step: rebuild the mutagen buffs from scratch (before the Speed step, which reads the Speed buff). */
export function applyPhysicalMutagenBuffs(character: Character): Character {
    const before = character.buffs || [];
    const rest = before.filter(b => b.source !== BUFF_SOURCE);
    const tier = getMutagenTier(character);
    const out: Buff[] = [];
    const perfect = isMutagenPerfect(character);
    const add = (mutagen: PhysicalMutagen, selector: BonusSelector, bonus: number, type: BonusType) => {
        // Perfect Mutagen: no drawback («type: penalty» are all the drawbacks here); with the card of the same mutagen the drawback is the card's
        if (type === 'penalty' && (perfect || hasMutagenCard(character, mutagen) || !!character.mutagenVials?.[`physical:${mutagen}`])) return;
        out.push({ id: `${BUFF_SOURCE}:${mutagen}:${selector}`, name: `${mutagen} (${tier.tier})`, bonus, type, selector, source: BUFF_SOURCE });
    };
    if (isPhysicalMutagenActive(character, 'bestial')) {
        add('bestial', 'skill-athletics', tier.bonus, 'item');
        add('bestial', 'unarmed-attack', tier.bonus, 'item');
        for (const s of ['reflex', 'skill-acrobatics', 'skill-stealth'] as const) add('bestial', s, -2, 'penalty');
        if (hasMutantPhysiqueAvailable(character)) add('bestial', 'skill-intimidation', tier.bonus, 'item');
    }
    if (isPhysicalMutagenActive(character, 'juggernaut')) {
        add('juggernaut', 'fortitude', tier.bonus, 'item');
        for (const s of ['initiative', 'perception', 'will'] as const) add('juggernaut', s, -2, 'penalty');
    }
    if (isPhysicalMutagenActive(character, 'quicksilver')) {
        for (const s of ['skill-acrobatics', 'skill-stealth', 'skill-thievery', 'reflex'] as const) add('quicksilver', s, tier.bonus, 'item');
        add('quicksilver', 'dex-attack', tier.bonus, 'item');
        add('quicksilver', 'fortitude', -2, 'penalty');
        add('quicksilver', 'speed', tier.speed, 'status');
    }
    if (out.length === 0 && rest.length === before.length) return character;
    return { ...character, buffs: [...rest, ...out] };
}
