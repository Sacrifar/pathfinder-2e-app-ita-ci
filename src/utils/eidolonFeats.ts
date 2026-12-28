/**
 * Effects of the summoner's evolution feats, link cantrips (boost / reinforce eidolon) and toggles on the
 * eidolon's statistics (Impossible Magic). Pure: petStats feeds the result to computeEidolonCombat.
 * Feat choices (damage types, traits) live in the eidolon's `evolution` data; reminders are i18n keys.
 */

import type { Character, EidolonData } from '../types/character';
import type { EidolonFeatEffects } from '../data/pets';
import { getFeatById } from '../data';
import { getEffectiveFeats } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';
import { getDedicationEidolon } from './summonerDedication';

const featSlug = (id: string) => getFeatById(id)?.id ?? id;

/** The character has the feat (by slug or Foundry id) at or below the current level */
export function hasEvolutionFeat(character: Character, slug: string): boolean {
    return getEffectiveFeats(character).some(f => featSlug(f.featId) === slug);
}

const ENERGY_TYPES = ['acid', 'cold', 'electricity', 'fire'];
const DEFAULT_SECOND_ENERGY: Record<string, string> = { acid: 'cold', cold: 'fire', electricity: 'acid', fire: 'cold' };

/** Level-based half level, minimum 1 (Energy Heart and Dual Energy Heart resistance) */
const halfLevel = (level: number) => Math.max(1, Math.floor(level / 2));

export function getEnergyHeartTypes(data: EidolonData): [string, string] {
    const [first, second] = data.evolution?.energyTypes ?? [];
    const one = ENERGY_TYPES.includes(first) ? first : 'fire';
    const two = ENERGY_TYPES.includes(second) && second !== one ? second : DEFAULT_SECOND_ENERGY[one];
    return [one, two];
}

/**
 * Link cantrip rank = half the level rounded up; reinforce eidolon gives resistance to all damage equal to
 * half the spell's rank (minimum 1).
 */
export function reinforceEidolonResistance(level: number): number {
    return Math.max(1, Math.floor(getAutoHeightenRank(level) / 2));
}

export function getEidolonFeatEffects(character: Character, data: EidolonData, templateId?: string): EidolonFeatEffects {
    const level = Math.max(1, character.level || 1);
    const has = (slug: string) => hasEvolutionFeat(character, slug);
    const effects: EidolonFeatEffects = {};
    const notes: string[] = [];
    const senses: string[] = [];
    const resistances: string[] = [];
    const attackChanges: NonNullable<EidolonFeatEffects['attackChanges']> = [];
    let speedBonus = 0;
    const archetype = !!getDedicationEidolon(character);

    if (has('alacritous-action')) speedBonus += 10;
    if (data.surgeSpeed && !archetype) speedBonus += 20; // Evolution Surge is a class link spell
    if (has('amphibious-form')) effects.swimSpeed = true;
    if (has('burrowing-form')) effects.burrowSpeed = true;
    if (has('airborne-form')) effects.flySpeed = true;

    if (has('expanded-senses')) senses.push('low-light vision', 'darkvision', 'scent (imprecise) 30 ft');
    if (has('vibration-sense')) senses.push('tremorsense (imprecise) 30 ft');

    if (has('hulking-size')) { effects.sizeOverride = 'large'; effects.reach = 10; }
    if (has('towering-size')) { effects.sizeOverride = 'huge'; effects.reach = 15; }

    // Shrink Down: the size chosen while in use (computeEidolonCombat ignores one that is not smaller)
    if (has('shrink-down')) {
        effects.shrinkMin = has('miniaturize') ? 'tiny' : 'small';
        effects.shrinkTo = data.shrunkTo;
    }

    // Phase Out: while in use, resistance to all damage but force, spirit and vitality equal to half the level
    if (has('phase-out') && data.phaseOut) {
        resistances.push(`all-phased ${halfLevel(level)}`);
        notes.push('eidolon.note.phaseOut');
    }

    if (has('weighty-impact')) {
        effects.weightyImpact = { attack: data.evolution?.weightyAttack };
        notes.push('eidolon.note.weightyImpact');
    }

    if (has('ever-vigilant-senses')) {
        effects.perceptionBonus = 2;
        senses.push('see invisibility');
    }
    if (has('spell-repelling-form') && data.saveVsMagic) effects.saveBonus = (effects.saveBonus ?? 0) + 1;

    if (has('resilient-shell')) resistances.push(`physical ${level >= 17 ? 6 : 5}`);

    // Energy Heart / Dual Energy Heart: one unarmed attack changes damage type; resistance half level (level with Energy Resistance)
    if (has('energy-heart')) {
        const [first, second] = getEnergyHeartTypes(data);
        const dual = has('dual-energy-heart');
        const amount = has('energy-resistance') ? level : halfLevel(level);
        attackChanges.push({
            index: data.evolution?.energyAttack === 1 ? 1 : 0,
            damageType: first,
            addTraits: dual ? [`versatile-${second}`] : undefined,
        });
        resistances.push(`${first} ${amount}`);
        if (dual) resistances.push(`${second} ${amount}`);
    }

    // Advanced Weaponry: one starting melee unarmed attack gains a trait
    if (has('advanced-weaponry') && data.evolution?.advancedTrait) {
        attackChanges.push({ index: data.evolution.advancedAttack === 1 ? 1 : 0, addTraits: [data.evolution.advancedTrait] });
    }

    if (has('ranged-combatant')) effects.rangedAttackType = data.evolution?.rangedDamageType || 'piercing';

    // Elemental core: element benefits that change numbers
    if (templateId === 'elemental' && data.evolution?.element) {
        const element = data.evolution.element;
        // «Your eidolon and all their unarmed attacks gain the trait of the chosen element»: Ranged Combatant's attack too
        effects.unarmedTraits = [element];
        if (element === 'fire') resistances.push(`fire ${halfLevel(level)}`);
        if (element === 'water') {
            speedBonus -= 10; // land Speed 15
            effects.swimValue = 25;
        }
    }

    // Ooze physiology: resistance half level (minimum 1)
    if (templateId === 'ooze') resistances.push(`acid ${halfLevel(level)}`, `critical hits ${halfLevel(level)}`, `precision ${halfLevel(level)}`);

    // Link cantrips: boost eidolon (+2 stato per damage die, one die) / reinforce eidolon (+1 status AC and saves, resistance)
    if (data.spellEffect === 'boost' && !archetype) effects.damagePerDie = 2;
    if (data.spellEffect === 'reinforce' && (!archetype || has('reinforce-eidolon'))) {
        effects.acBonus = 1;
        effects.saveBonus = (effects.saveBonus ?? 0) + 1;
        resistances.push(`all ${reinforceEidolonResistance(level)}`);
    }

    if (has('nimble-form')) notes.push('eidolon.note.nimbleForm');
    if (has('bloodletting-claws')) notes.push('eidolon.note.bloodlettingClaws');
    if (has('hobbling-criticals')) notes.push('eidolon.note.hobblingCriticals');
    if (has('magical-understudy') || has('magical-adept') || has('magical-master')) notes.push('eidolon.note.innateSpells');
    if (has('skilled-partner')) notes.push('eidolon.note.skilledPartner');
    // Class features (the last one is a symbiosis ability): not for the eidolon of a Summoner Dedication
    if (!archetype && level >= 11) notes.push('eidolon.note.twinJuggernauts');
    if (!archetype && level >= 15) notes.push('eidolon.note.sharedResolve');
    if (!archetype && templateId === 'devotion-phantom' && level >= 7) notes.push('eidolon.note.steadfastDevotion');

    if (speedBonus !== 0) effects.speedBonus = speedBonus;
    if (senses.length) effects.senses = senses;
    if (resistances.length) effects.resistances = resistances;
    if (attackChanges.length) effects.attackChanges = attackChanges;
    if (notes.length) effects.notes = notes;
    return effects;
}

// ============ Numbers of eidolon abilities ============

/**
 * Dice and DC of the eidolon abilities that depend on level and on your spell DC (shown on the eidolon sheet).
 * Returns the stat line ("6d6 · DC 24", the label is up to the caller) or null for abilities with nothing to compute.
 */
export function getEidolonAbilityStats(abilityId: string, level: number, spellDC: number | null, dcLabel = 'DC'): string | null {
    const dc = spellDC !== null ? ` · ${dcLabel} ${spellDC}` : '';
    const lvl = Math.max(1, level);
    switch (abilityId) {
        case 'eid-dragon-dragon-breath': return `${Math.ceil(lvl / 2)}d6${dc}`;
        case 'eid-elemental-burst': return `${Math.max(6, lvl - 1)}d6${dc}`;
        case 'eid-anger-phantom-furious-strike': {
            const extra = lvl >= 18 ? 3 : lvl >= 10 ? 2 : 1;
            return `+${extra}d, +${extra}`;
        }
        case 'eid-aberrant-unfathomable-mind': return `${4 + Math.max(0, Math.ceil((lvl - 8) / 2))}d6${dc}`;
        case 'eid-demon-visions-of-sin':
        case 'eid-plant-field-of-roots':
        case 'eid-ooze-flowing-engulf':
        case 'eid-undead-drain-life': return spellDC !== null ? `${dcLabel} ${spellDC}` : null;
        default: return null;
    }
}
