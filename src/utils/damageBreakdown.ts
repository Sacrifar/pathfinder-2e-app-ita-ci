/**
 * Damage Breakdown Utility
 * Calculates and displays detailed damage information including base damage, runes, buffs, and conditional damage
 */

import { Character, EquippedItem, WeaponRunes, WeaponCustomization } from '../types';
import { LoadedWeapon } from '../data/pf2e-loader';
import { buffsWithWeaponEffects, formatWeaponDamage, withoutBombRunes } from './pf2e-math';
import { calculateActiveModifiers, getEffectiveConditions, withStrikeDamageBuffs } from './conditionModifiers';
import { isRangedWeapon } from './weaponIsRanged';
import { damageRunes } from './conditionalDamage';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { getRageDamageType } from './barbarianRage';
import { getStrikeTraits } from './championSanctification';
import { getStrikeDamageSources } from './strikeDamageSources';
import { minimumFlatDamage } from './diceFormula';
import { localizeSourceName } from './sourceNameLabel';
import { exemplarFlatNameIt } from './exemplarImmanence';
import { traitNameIt } from './traitLabel';

export interface DamageComponent {
    label: string;
    labelIt?: string;
    value: string;  // e.g., "1d8", "+3", "2d6 fire"
    type: 'base' | 'rune-striking' | 'rune-property' | 'ability' | 'buff' | 'conditional';
    damageType?: string;  // physical, fire, cold, etc.
    conditionalId?: string;  // ID for conditional damage (for toggle state)
    isActive?: boolean;  // For conditional damage
    source?: string;  // Source of the damage (e.g., "Rage", "Flaming Rune")
    bonusType?: string;  // 'precision' keeps the flat apart from the plain modifier in the inline string
}

export interface DamageBreakdown {
    base: DamageComponent[];  // Base weapon damage
    runes: DamageComponent[];  // Extra damage from runes (striking, property)
    modifier: DamageComponent[];  // Static modifiers (STR, custom bonuses)
    buffs: DamageComponent[];  // Active buffs (rage, etc.)
    conditional: DamageComponent[];  // Conditional damage (vs specific creatures)
    total: string;  // Total damage formula
    /** Original fixed damage when the displayed total was raised to the minimum. */
    beforeMinimum?: number;
}

/**
 * Parse damage dice formula (e.g., "2d6+3" -> {count: 2, size: 6, modifier: 3})
 */
export function parseDamageFormula(formula: string): { count: number; size: number; modifier: number } | null {
    // Match patterns like "2d6+3", "1d8", "3d10-2"
    const match = formula.match(/^(\d+)d(\d+)([+-]\d+)?$/);
    if (!match) return null;

    return {
        count: parseInt(match[1]),
        size: parseInt(match[2]),
        modifier: match[3] ? parseInt(match[3]) : 0,
    };
}

/**
 * Calculate detailed damage breakdown for a weapon
 */
export function calculateDamageBreakdown(
    character: Character,
    weapon: LoadedWeapon,
    isTwoHanded: boolean = false,
    equippedItem?: EquippedItem,
    activeConditionalDamage: string[] = []
): DamageBreakdown {
    const strikeTraits = getStrikeTraits(weapon.traits, character, weapon, { hands: isTwoHanded ? 2 : 1, improvised: (equippedItem?.customization as { improvised?: boolean } | undefined)?.improvised });

    // A bomb has no runes (Player Core / GM Core): the options preview and every other caller read none of what is saved on it
    const weaponRunes = withoutBombRunes(weapon, equippedItem?.runes as WeaponRunes | undefined);
    const weaponCustomization = equippedItem?.customization as WeaponCustomization | undefined;

    // THE parts of the Strike's damage, shared with the roll window (strikeDamageSources.ts, MAPPA D1): the roll's own numbers (getWeaponDamageParts: the
    // dice, the die of the grip with every step the roll applies, the striking dice, the fixed bonus), the rules' and class features' always-on dice and the
    // custom extra damage. The summary reads them from here and only lists them one by one.
    const sources = getStrikeDamageSources(character, { ...weapon, traits: strikeTraits }, isTwoHanded, {
        // the inventory entry: the weapon specialization reads the rank of THIS weapon (a designated weapon's familiarity: weaponFamiliarity.ts)
        ...(equippedItem?.instanceId ? { instanceId: equippedItem.instanceId } : {}),
        runes: weaponRunes,
        customization: weaponCustomization,
        ruleExtraDamage: equippedItem?.ruleExtraDamage,
    });
    const { parts, customExtra, effectiveType: weaponDamageType } = sources;
    const customExtraFlat = sources.extraFlat.same.reduce((n, f) => n + f.value, 0);

    /** Always-on dice of the rules and the class features, and the custom extra damage: the same for a die-based weapon and a flat one (bomb) */
    const listExtras = (runes: DamageComponent[], buffs: DamageComponent[]) => {
        // The dice the roll window adds (Envenom Strike switched on, Offensive Boost…): the card, the print and the options preview show the dice the player rolls.
        // Always-on 'rune-property' components without conditionalId, like the custom extra dice below.
        for (const d of sources.ruleDiceList) {
            runes.push({
                label: d.name,
                labelIt: localizeSourceName(d.name, 'it'),
                value: d.dice,
                type: 'rune-property',
                damageType: d.damageType ?? weaponDamageType,
                source: d.name,
            });
        }
        // Custom extra damage: dice are always-on 'rune-property' components without conditionalId (so the inline text shows them);
        // flat amounts are typed 'buff' components that formatDamageInline keeps apart when the type differs
        for (const extra of customExtra.dice) {
            runes.push({
                label: 'Extra damage',
                labelIt: 'Danno extra',
                value: extra.dice,
                type: 'rune-property',
                damageType: extra.damageType,
                source: 'Custom',
            });
        }
        // The flat extras of the Strike's own type (and precision) are part of its total; those of another type are listed here too but stay apart from the total (partitionExtraFlat)
        for (const extra of customExtra.flat) {
            buffs.push({
                label: 'Extra damage',
                labelIt: 'Danno extra',
                value: extra.value > 0 ? `+${extra.value}` : `${extra.value}`,
                type: 'buff',
                damageType: extra.damageType,
                // Precision damage stays apart from the plain modifier in the inline string ("+3 precision")
                ...(extra.damageType === 'precision' ? { bonusType: 'precision' } : {}),
                source: 'Custom',
            });
        }
    };

    if (!parts) return { base: [], runes: [], modifier: [], buffs: [], conditional: [], total: sources.baseDamage };
    const actualDieSize = parts.die;

    const base: DamageComponent[] = [];
    const runes: DamageComponent[] = [];
    const modifier: DamageComponent[] = [];
    const buffs: DamageComponent[] = [];
    const conditional: DamageComponent[] = [];

    // ===== BASE DAMAGE =====
    if (!parts.baseSuppressed) base.push(parts.customBase ? {
        label: 'Extra damage', labelIt: 'Danno extra', type: 'base', source: 'Custom', damageType: weaponDamageType,
        value: 'dice' in parts.customBase ? parts.customBase.dice : String(parts.customBase.value),
    } : {
        label: 'Base Weapon',
        labelIt: 'Danno Base',
        value: actualDieSize ? `${parts.ownDice}d${actualDieSize}` : String(parts.baseFixed),
        type: 'base',
        damageType: weaponDamageType,
    });

    // ===== STRIKING RUNE =====
    // Extra dice from the roll's own profile (the rune, or the automatic bonus progression table of GM Core: two dice from level 4, three from 12, four from 19)
    // (a weapon with more than one own die, e.g. the roots of Forest's Heart, gets none: getStrikingDice)
    const strikingBonus = parts.strikingDice;

    if (strikingBonus > 0) {
        runes.push({
            label: 'Striking Rune',
            labelIt: 'Runa Poderosa',
            value: `+${strikingBonus}d${actualDieSize}`,
            type: 'rune-striking',
            damageType: weaponDamageType,
            source: strikingBonus === 1 ? 'Striking' : strikingBonus === 2 ? 'Greater Striking' : strikingBonus === 3 ? 'Major Striking' : 'Mythic Striking',
        });
    }

    // ===== PROPERTY RUNES (elemental damage) =====
    const propertyRuneIds = damageRunes(character, weaponRunes)?.propertyRunes || [];
    for (const runeId of propertyRuneIds) {
        const runeData = PROPERTY_RUNES[runeId];
        if (runeData?.damage) {
            const isActive = activeConditionalDamage.includes(runeId);
            runes.push({
                label: runeData.name,
                labelIt: runeData.nameIt,
                value: runeData.damage.dice,
                type: 'rune-property',
                damageType: runeData.damage.type,
                conditionalId: runeId,
                isActive,
                source: runeData.name,
            });
        }
    }

    // ===== ABILITY MODIFIER =====
    // The value and the decision (Strength, the Thief's Dexterity, propulsive, none) come from the roll's parts: the label follows the same decision.
    const abilityMod = parts.ability;
    if (abilityMod !== 0 && parts.abilityKind !== 'none') {
        const propulsive = parts.abilityKind === 'propulsive';
        const dexterity = parts.abilityKind === 'dexterity';
        modifier.push({
            label: propulsive ? (abilityMod > 0 ? 'Propulsive (Half STR)' : 'Propulsive (STR penalty)') : dexterity ? 'Dexterity (Thief)' : 'Strength',
            labelIt: propulsive ? (abilityMod > 0 ? 'Propulsivo (Mezza FOR)' : 'Propulsivo (penalità FOR)') : dexterity ? 'Destrezza (Ladro)' : 'Forza',
            value: abilityMod > 0 ? `+${abilityMod}` : `${abilityMod}`,
            type: 'ability',
            damageType: weaponDamageType,
        });
    }

    // ===== WEAPON SPECIALIZATION =====
    const weaponSpecBonus = parts.specialization;
    if (weaponSpecBonus > 0) {
        modifier.push({
            label: 'Weapon Specialization',
            labelIt: 'Specializzazione con le Armi',
            value: `+${weaponSpecBonus}`,
            type: 'ability',
            damageType: weaponDamageType,
        });
    }

    // ===== CUSTOM DAMAGE BONUS =====
    const customDamageBonus = parts.custom;
    if (customDamageBonus !== 0) {
        modifier.push({
            label: 'Custom Bonus',
            labelIt: 'Bonus Personalizzato',
            value: customDamageBonus > 0 ? `+${customDamageBonus}` : `${customDamageBonus}`,
            type: 'buff',
            damageType: weaponDamageType,
        });
    }

    // ===== RULES' AND CLASS FEATURES' ALWAYS-ON DICE (lotto G0, B1) and CUSTOM EXTRA DAMAGE =====
    listExtras(runes, buffs);

    // ===== BUFFS (e.g., Rage) =====
    const strikeBuffs = withStrikeDamageBuffs(buffsWithWeaponEffects(character, weapon), !isRangedWeapon(weapon), parts.abilityKind);
    // The effective conditions (the derived ones too: Enfeebled of the Axe of the Dwarven Lords), like the total of the parts (D5)
    const activeModifiers = calculateActiveModifiers(
        getEffectiveConditions(character),
        strikeBuffs,
        character.skills || [],
        strikeTraits.map(t => String(t))
    );

    const rageDamage = parts.rage;
    if (rageDamage > 0) {
        buffs.push({
            label: 'Rage',
            labelIt: 'Furia',
            value: `+${rageDamage}`,
            type: 'buff',
            damageType: getRageDamageType(character, weaponDamageType),
            source: 'Rage',
        });
    }

    // Class features with Strike damage rules (Precise Strike, Arcane Cascade, Overdrive...)
    for (const f of parts.classFeatures) {
        if (f.value === 0) continue;
        const trait = f.name === 'Kickback' ? traitNameIt(f.name) : undefined;
        buffs.push({
            label: f.name,
            labelIt: trait ?? exemplarFlatNameIt(f.name) ?? localizeSourceName(f.name, 'it'),
            value: f.value > 0 ? `+${f.value}` : `${f.value}`,
            type: 'buff',
            damageType: f.damageType ?? weaponDamageType,
            source: f.name,
            ...(f.bonusType === 'precision' ? { bonusType: 'precision' } : {}),
        });
    }

    // The net damage of the buffs + the condition penalties comes from the roll's parts (Enfeebled is a status penalty to Strength-based damage only; the
    // worst status penalty counts, never the sum of the condition and a status buff); the split by bonus type below is only how it is listed.
    const damageBuffs = { ...activeModifiers.damage, total: parts.buffs };
    if (damageBuffs.total !== 0) {
        // Break down by type
        if (damageBuffs.status !== 0) {
            buffs.push({
                label: 'Status Bonus',
                labelIt: 'Bonus di Status',
                value: damageBuffs.status > 0 ? `+${damageBuffs.status}` : `${damageBuffs.status}`,
                type: 'buff',
                damageType: weaponDamageType,
            });
        }
        if (damageBuffs.circumstance !== 0) {
            buffs.push({
                label: 'Circumstance Bonus',
                labelIt: 'Bonus di Circostanza',
                value: damageBuffs.circumstance > 0 ? `+${damageBuffs.circumstance}` : `${damageBuffs.circumstance}`,
                type: 'buff',
                damageType: weaponDamageType,
            });
        }
        if (damageBuffs.item !== 0) {
            buffs.push({
                label: 'Item Bonus',
                labelIt: 'Bonus di Oggetto',
                value: damageBuffs.item > 0 ? `+${damageBuffs.item}` : `${damageBuffs.item}`,
                type: 'buff',
                damageType: weaponDamageType,
            });
        }
        // Whatever the bonuses above do not explain: penalties (condition and buffs, already stacked) and untyped bonuses
        const remainder = damageBuffs.total - (damageBuffs.status + damageBuffs.circumstance + damageBuffs.item);
        if (remainder !== 0) {
            buffs.push({
                label: remainder < 0 ? 'Penalties' : 'Untyped Bonus',
                labelIt: remainder < 0 ? 'Penalità' : 'Bonus senza tipo',
                value: remainder > 0 ? `+${remainder}` : `${remainder}`,
                type: 'buff',
                damageType: weaponDamageType,
            });
        }
    }

    // ===== CONDITIONAL DAMAGE (vs specific creatures) =====
    // Add property runes that are conditional (holy vs unholy, etc.)
    for (const runeId of propertyRuneIds) {
        const runeData = PROPERTY_RUNES[runeId];
        if (runeData?.damage && isConditionalDamage(runeData.damage.type)) {
            const isActive = activeConditionalDamage.includes(runeId);
            conditional.push({
                label: `${runeData.name} (${getConditionLabel(runeData.damage.type)})`,
                labelIt: `${runeData.nameIt || runeData.name} (${getConditionLabelIt(runeData.damage.type)})`,
                value: runeData.damage.dice,
                type: 'conditional',
                damageType: runeData.damage.type,
                conditionalId: runeId,
                isActive,
                source: runeData.name,
            });
        }
    }

    // The total: the roll's fixed bonus (the parts) PLUS the custom extra flat damage: the dice window adds it to the roll's damage (WeaponsPanel
    // `fullDamage`), so this total is the flat the player really rolls, and what the lines above show (the line of the card sums the extra flat of the
    // weapon's type into the modifier). Written as the roll writes it (formatWeaponDamage).
    if (parts.baseSuppressed) {
        const breakdown = { base, runes, modifier, buffs, conditional, total: '' };
        return { ...breakdown, total: formatDamageInline(breakdown, activeConditionalDamage) };
    }
    const total = actualDieSize
        ? formatWeaponDamage(`${parts.diceCount}d${actualDieSize}`, parts.fixed + customExtraFlat)
        : minimumFlatDamage(formatWeaponDamage(sources.baseDamage + runes.filter(r => r.isActive !== false).map(r => `+${r.value}`).join(''), customExtraFlat).replace(/ /g, ''));

    return {
        base,
        runes,
        modifier,
        buffs,
        conditional,
        total,
        ...(!actualDieSize && !total.includes('d') && parts.fixed + customExtraFlat < 1
            ? { beforeMinimum: parts.fixed + customExtraFlat } : {}),
    };
}

/**
 * Check if damage type is conditional (vs specific creatures)
 */
function isConditionalDamage(damageType: string): boolean {
    return ['holy', 'unholy', 'chaotic', 'lawful', 'good', 'evil', 'axiomatic', 'anarchic'].includes(
        damageType.toLowerCase()
    );
}

/**
 * Get condition label for conditional damage
 */
function getConditionLabel(damageType: string): string {
    const labels: Record<string, string> = {
        'holy': 'vs unholy',
        'unholy': 'vs holy',
        'chaotic': 'vs lawful',
        'lawful': 'vs chaotic',
        'axiomatic': 'vs chaotic',
        'anarchic': 'vs lawful',
    };
    return labels[damageType.toLowerCase()] || 'conditional';
}

/**
 * Get Italian condition label for conditional damage
 */
function getConditionLabelIt(damageType: string): string {
    const labels: Record<string, string> = {
        'holy': 'vs sacrilego',
        'unholy': 'vs sacro',
        'chaotic': 'vs legale',
        'lawful': 'vs caotico',
        'axiomatic': 'vs caotico',
        'anarchic': 'vs legale',
    };
    return labels[damageType.toLowerCase()] || 'condizionale';
}

/**
 * Calculate total damage including active conditional damage
 */
export function calculateTotalDamageWithConditional(
    breakdown: DamageBreakdown
): string {
    const parts: string[] = [];

    // Collect all active damage components
    const allComponents = [
        ...breakdown.base,
        ...breakdown.runes.filter(r => r.isActive !== false),
        ...breakdown.modifier,
        ...breakdown.buffs,
        ...breakdown.conditional.filter(c => c.isActive),
    ];

    // Group by damage type
    const byType: Record<string, { dice: string[]; modifier: number }> = {};

    for (const comp of allComponents) {
        const type = comp.damageType || 'physical';
        if (!byType[type]) {
            byType[type] = { dice: [], modifier: 0 };
        }

        const parsed = parseDamageFormula(comp.value);
        if (parsed) {
            byType[type].dice.push(`${parsed.count}d${parsed.size}`);
            byType[type].modifier += parsed.modifier;
        } else if (comp.value.startsWith('+') || comp.value.startsWith('-')) {
            byType[type].modifier += parseInt(comp.value);
        }
    }

    // Build formula strings
    for (const [type, data] of Object.entries(byType)) {
        if (data.dice.length > 0) {
            const totalDice = data.dice.join(' + ');
            const formula = data.modifier > 0
                ? `${totalDice} + ${data.modifier}`
                : data.modifier < 0
                    ? `${totalDice} - ${Math.abs(data.modifier)}`
                    : totalDice;
            parts.push(type !== 'physical' ? `${formula} ${type}` : formula);
        }
    }

    return parts.length > 0 ? parts.join(' + ') : breakdown.total;
}

/**
 * Check if weapon has property runes with elemental damage
 */
export function hasElementalRunes(runes?: WeaponRunes): boolean {
    if (!runes?.propertyRunes) return false;
    return runes.propertyRunes.some(runeId => {
        const rune = PROPERTY_RUNES[runeId];
        return rune?.damage && ['fire', 'cold', 'acid', 'electricity', 'sonic', 'force', 'positive', 'negative'].includes(rune.damage.type);
    });
}

/**
 * Check if weapon has conditional damage (vs specific creatures)
 */
export function hasConditionalDamage(runes?: WeaponRunes): boolean {
    if (!runes?.propertyRunes) return false;
    return runes.propertyRunes.some(runeId => {
        const rune = PROPERTY_RUNES[runeId];
        return rune?.damage && isConditionalDamage(rune.damage.type);
    });
}

/**
 * Format damage breakdown as a readable inline string
 * Shows: base dice + runes + modifier + elemental damage
 * Example: "4d4+4 bludgeoning +3d6 fire +1d6 cold +1d6 acid"
 */
export function formatDamageInline(breakdown: DamageBreakdown, activeConditionalDamage: string[] = []): string {
    if (!breakdown.base.length) {
        // The entire base can be suppressed. No minimum or phantom fire die
        // belongs in front of the surviving typed components.
        const extras = [...breakdown.runes, ...breakdown.buffs]
            .filter(r => !r.conditionalId || activeConditionalDamage.includes(r.conditionalId))
            .map(r => `${r.value.replace(/^\+/, '')} ${r.damageType}`);
        return extras.join(' +') || breakdown.total;
    }
    const parts: string[] = [];

    // Get base damage type
    const baseDamageType = breakdown.base[0]?.damageType || 'physical';

    // Calculate total dice for base damage type (base + striking)
    let baseDiceCount = 0;
    let baseDieSize = 0;
    let physicalModifier = 0;

    // Parse base damage
    let flatBase = 0;
    for (const comp of breakdown.base) {
        const match = comp.value.match(/^(\d+)d(\d+)$/);
        if (match) {
            baseDiceCount += parseInt(match[1]);
            baseDieSize = parseInt(match[2]);  // All base dice have same size
        } else if (/^\d+$/.test(comp.value)) {
            flatBase += parseInt(comp.value);  // danno piatto senza dado (Ampolla d'Acido)
        }
    }

    // Add striking rune dice
    for (const rune of breakdown.runes) {
        if (rune.type === 'rune-striking') {
            const match = rune.value.match(/^\+?(\d+)d(\d+)$/);
            if (match) {
                baseDiceCount += parseInt(match[1]);
            }
        }
    }

    // Add modifiers; flat damage of another type (Arcane Cascade force) stays a separate part
    const otherTypeFlat = new Map<string, number>();
    let precisionFlat = 0;
    for (const mod of [...breakdown.modifier, ...breakdown.buffs]) {
        const val = parseInt(mod.value);
        if (!isNaN(val)) {
            if (mod.bonusType === 'precision') {
                precisionFlat += val;
            } else if (mod.damageType && mod.damageType !== baseDamageType) {
                otherTypeFlat.set(mod.damageType, (otherTypeFlat.get(mod.damageType) ?? 0) + val);
            } else if (!baseDieSize && mod.source !== 'Custom' && !(mod.type === 'buff' && breakdown.modifier.includes(mod))) {
                // Fold automatic bonuses into the flat base. Manual bonuses and extras stay visible.
                flatBase += val;
            } else {
                physicalModifier += val;
            }
        }
    }

    // Build base damage string
    if (!baseDieSize && flatBase + physicalModifier + precisionFlat < 1 && !breakdown.runes.some(r =>
        r.type === 'rune-property' && (!r.conditionalId || activeConditionalDamage.includes(r.conditionalId)))) {
        flatBase = 1;
        physicalModifier = 0;
        precisionFlat = 0;
    }
    const baseDice = baseDieSize ? `${baseDiceCount}d${baseDieSize}` : String(flatBase);
    const baseStr = physicalModifier > 0
        ? `${baseDice}+${physicalModifier}`
        : physicalModifier < 0
            ? `${baseDice}${physicalModifier}`
            : baseDice;
    // Precision flat (Panache's Precise Strike) stays apart from the plain modifier: "1d6+1 piercing +2 precision"
    const precisionStr = precisionFlat !== 0 ? ` ${precisionFlat > 0 ? '+' : ''}${precisionFlat} precision` : '';
    parts.push(`${baseStr} ${baseDamageType}${precisionStr}`);
    for (const [type, val] of otherTypeFlat) {
        if (val !== 0) parts.push(`${val > 0 ? '+' : ''}${val} ${type}`);
    }

    // Add elemental rune damage (property runes with damage)
    for (const rune of breakdown.runes) {
        if (rune.type === 'rune-property' && rune.damageType) {
            // Check if this rune is active
            const isActive = rune.conditionalId ? activeConditionalDamage.includes(rune.conditionalId) : true;
            if (isActive) {
                parts.push(`+${rune.value} ${rune.damageType}`);
            }
        }
    }

    return parts.join(' ');
}

/**
 * Get elemental runes as separate toggleable items
 */
export interface ElementalRuneDisplay {
    id: string;
    name: string;
    nameIt?: string;
    dice: string;
    damageType: string;
    isActive: boolean;
}

export function getElementalRuneDisplays(
    breakdown: DamageBreakdown,
    activeConditionalDamage: string[] = []
): ElementalRuneDisplay[] {
    const displays: ElementalRuneDisplay[] = [];

    for (const rune of breakdown.runes) {
        if (rune.type === 'rune-property' && rune.conditionalId && rune.damageType) {
            displays.push({
                id: rune.conditionalId,
                name: rune.source || rune.label,
                nameIt: rune.labelIt,
                dice: rune.value,
                damageType: rune.damageType,
                isActive: activeConditionalDamage.includes(rune.conditionalId),
            });
        }
    }

    return displays;
}
