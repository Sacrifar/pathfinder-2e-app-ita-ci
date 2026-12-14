/**
 * The numbers of a minion as the sheet shows them: a copy of what the calculator gives (or of the statblock of a summoned creature),
 * with the differences of `minionModifiers.ts`. The calculators and the saved statblock are never changed.
 */
import type { AbilityName } from '../types/character';
import type { GMMonster } from '../data/gmMonsters';
import type { PetCombatStats } from './petStats';
import type { ConstructStats } from './inventorConstruct';
import type { BakedBonus, MinionNumbers } from './minionModifiers';
import { mergeStatblockDefenses } from './minionDefenses';

/** The difference added to the flat modifier of the first damage term: «1d8+3 piercing», «4 fire», «2d8+5 + 1d6 fire» */
export function adjustDamage(damage: string, delta: number): string {
    const match = delta ? /^(\s*(?:\d+d\d+|\d+))(\s*[+-]\s*\d+)?(?![d\d])([\s\S]*)$/.exec(damage) : null;
    if (!match) return damage;
    const [, first, modifier, rest] = match;
    // A flat damage («4 fire») has no modifier to change: the number itself moves
    if (!first.includes('d') && !modifier) return `${Math.max(0, Number(first) + delta)}${rest}`;
    const total = Number((modifier ?? '0').replace(/\s/g, '')) + delta;
    return `${first}${total > 0 ? `+${total}` : total < 0 ? total : ''}${rest}`;
}

const isRanged = (traits: readonly string[]): boolean => traits.some(t => /^\s*(?:ranged$|range(?:[\s-]|$))/i.test(t));

function strikeAbility(traits: readonly string[], str: number, dex: number): AbilityName {
    return isRanged(traits) || (dex > str && traits.some(t => /^\s*finesse/i.test(t))) ? 'dex' : 'str';
}

const SKILL_ABILITY: Record<string, AbilityName> = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha', intimidation: 'cha', medicine: 'wis',
    nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis', society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
};
/** A Lore is Intelligence */
const skillAbility = (name: string): AbilityName => SKILL_ABILITY[name.trim().toLowerCase()] ?? 'int';

/** Animal companion (and the class companions) */
export function companionView<T extends PetCombatStats>(stats: T, n: MinionNumbers): T {
    if (n.none) return stats;
    const { str = 0, dex = 0 } = stats.attributes;
    const check = <T extends { modifier: number }>(value: T, delta: number): T => (delta ? { ...value, modifier: value.modifier + delta } : value);
    return {
        ...stats,
        armorClass: stats.armorClass + n.check('ac'),
        perception: check(stats.perception, n.check('perception')),
        saves: {
            fortitude: check(stats.saves.fortitude, n.check('fortitude')),
            reflex: check(stats.saves.reflex, n.check('reflex')),
            will: check(stats.saves.will, n.check('will')),
        },
        ...(stats.skills ? { skills: stats.skills.map(s => check(s, n.skill(s.name, skillAbility(s.id)))) } : {}),
        attacks: stats.attacks.map(attack => {
            const traits = attack.traits ?? [];
            const ranged = isRanged(traits);
            return {
                ...attack,
                attackBonus: attack.attackBonus + n.attack(strikeAbility(traits, str, dex), ranged),
                damage: adjustDamage(attack.damage, n.damage(ranged)),
            };
        }),
    };
}

interface FamiliarNumbers {
    ac: number;
    saves: { fortitude: number; reflex: number; will: number };
    perception: number;
    stealth: number;
    acrobatics: number;
    otherSkills: number;
}

export function familiarView<T extends FamiliarNumbers>(stats: T, n: MinionNumbers): T {
    if (n.none) return stats;
    return {
        ...stats,
        ac: stats.ac + n.check('ac'),
        saves: {
            fortitude: stats.saves.fortitude + n.check('fortitude'),
            reflex: stats.saves.reflex + n.check('reflex'),
            will: stats.saves.will + n.check('will'),
        },
        perception: stats.perception + n.check('perception'),
        stealth: stats.stealth + n.skill('Stealth', 'dex'),
        acrobatics: stats.acrobatics + n.skill('Acrobatics', 'dex'),
        otherSkills: stats.otherSkills + n.skill('', 'int'),
    };
}

/** The skills the familiar's abilities add to its card (Skilled) */
export function familiarSkillsView<T extends { skill: string; modifier: number }>(skills: T[], n: MinionNumbers | undefined): T[] {
    if (!n || n.none) return skills;
    return skills.map(s => ({ ...s, modifier: s.modifier + n.skill(s.skill, skillAbility(s.skill)) }));
}

export function constructView(stats: ConstructStats, n: MinionNumbers): ConstructStats {
    if (n.none) return stats;
    const { str, dex } = stats.modifiers;
    return {
        ...stats,
        ac: stats.ac + n.check('ac'),
        saves: {
            fortitude: stats.saves.fortitude + n.check('fortitude'),
            reflex: stats.saves.reflex + n.check('reflex'),
            will: stats.saves.will + n.check('will'),
        },
        perception: stats.perception + n.check('perception'),
        skills: stats.skills.map(s => ({ ...s, bonus: s.bonus + n.skill(s.name, skillAbility(s.name)) })),
        attacks: stats.attacks.map(attack => {
            const ranged = attack.key === 'launcher';
            const ability = ranged ? 'dex' : strikeAbility(attack.traits, str, dex);
            return { ...attack, attackBonus: attack.attackBonus + n.attack(ability, ranged), damage: adjustDamage(attack.damage, n.damage(ranged)) };
        }),
        ...(stats.turret ? { turret: { ...stats.turret, damage: adjustDamage(stats.turret.damage, n.damage(true)) } } : {}),
    };
}

/**
 * Statblock of a summoned creature. `remains`: its numbers already hold the +1 status of the Reanimator's intact remains
 * (summonModifiers.applyIntactRemains: attacks, AC, saves and skills), which does not add up with another status bonus.
 */
export function statblockView(statblock: GMMonster, n: MinionNumbers, remains = false): GMMonster {
    if (n.none) return statblock;
    const baked: BakedBonus[] = remains ? [{ type: 'status', bonus: 1 }] : [];
    const signed = (value: number) => (value < 0 ? `${value}` : `+${value}`);
    // «Athletics +7 (+9 to Climb), Stealth +5»: the commas inside the parentheses do not start a new skill
    const skills = statblock.skills.split(/,(?![^()]*\))/).map(part => {
        const name = /^\s*([^+\-(]+)/.exec(part)?.[1]?.trim() ?? '';
        const delta = n.skill(name, skillAbility(name), baked);
        return delta ? part.replace(/(?<![\w])[+-]\d+/g, value => signed(Number(value) + delta)) : part;
    }).join(',');
    return {
        ...statblock,
        ac: statblock.ac + n.check('ac', baked),
        fortitude: statblock.fortitude + n.check('fortitude', baked),
        reflex: statblock.reflex + n.check('reflex', baked),
        will: statblock.will + n.check('will', baked),
        perception: statblock.perception + n.check('perception'),
        skills,
        ...(n.defenses.resistances.length ? { resistances: mergeStatblockDefenses(statblock.resistances, n.defenses.resistances) } : {}),
        ...(n.defenses.weaknesses.length ? { weaknesses: mergeStatblockDefenses(statblock.weaknesses, n.defenses.weaknesses) } : {}),
        ...(n.defenses.immunities.length ? { immunities: mergeStatblockDefenses(statblock.immunities, n.defenses.immunities) } : {}),
        attacks: statblock.attacks.map(attack => {
            const traits = attack.traits.split(',');
            const ranged = isRanged(traits);
            return {
                ...attack,
                bonus: attack.bonus + n.attack(strikeAbility(traits, statblock.str, statblock.dex), ranged, baked),
                damage: adjustDamage(attack.damage, n.damage(ranged)),
            };
        }),
        ...(statblock.spellcasting ? {
            spellcasting: statblock.spellcasting.map(entry => ({
                ...entry,
                ...(entry.attack === undefined ? {} : { attack: entry.attack + n.spellAttack(baked) }),
                ...(entry.dc === undefined ? {} : { dc: entry.dc + n.spellDc() }),
            })),
        } : {}),
    };
}
