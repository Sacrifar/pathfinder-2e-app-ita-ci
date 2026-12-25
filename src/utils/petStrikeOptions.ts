/**
 * Abilities of a companion that change the roll of one of its Strikes and that the card only wrote as text: the ticks of the companion's roll
 * (PetAttackRolls), off by default, and the few numbers a rule always adds. Read from the abilities the companion's stats already return, so the
 * stage (advanced maneuvers from nimble or savage) and the level (eidolon abilities) come with them.
 * Sources: Player Core (cat, badger, boar, crocodile, shark), Pathfinder #177 (rhinoceros, as the card's text), Impossible Magic (eidolons),
 * Foundry descriptions of Nimble Form and of the elemental eidolon.
 * Left out, with the reason, in docs/report/fix-danni-compagni.md («Spunte delle capacità»).
 */

import { FEROCIOUS_CHARGE_STRIKE } from './ferociousCharge';

export interface PetStrikeSource {
    /** The companion's abilities as its stats return them (`PetAbility`: id and the bilingual name) */
    abilities: ReadonlyArray<{ id: string; name: string; nameIt?: string }>;
    /** The eidolon's notes (`eidolon.note.nimbleForm`) */
    notes?: readonly string[];
    /** The companion's level (the character's) */
    level: number;
    /** An animal companion's stage (`PetCombatStats.stage`): some maneuvers roll less for an indomitable one */
    stage?: string;
}

export interface BilingualName { en: string; it: string }

export interface PetStrikeTick {
    /** The ability's id (a second tick of the same ability gets a suffix) */
    id: string;
    name: BilingualName;
    /** i18n key of the case it is for, when one ability has two ticks (Spirit Touch: living / undead) */
    qualifier?: string;
    /** Spent by the roll that uses it: the attack roll (a charge) or the damage roll (a die of one Strike); none = on until switched off */
    spentBy?: 'attack' | 'damage';
    /** Circumstance bonus to the attack roll */
    attackBonus?: number;
    /** Extra dice of the Strike's damage (doubled by a critical hit) */
    dice?: string;
    /** Their type when the label names it (precision, piercing); none = the weapon die of the Strike */
    diceType?: string;
    /** Flat damage of the Strike's own type */
    flat?: number;
    /** Flat damage of another type, outside the total (DiceRoll.typedExtras), multiplied by a critical hit */
    typed?: { damageType: string; value: number };
    /** Ticks of the same group are alternatives: switching one on switches the others off */
    exclusiveGroup?: string;
}

/** Damage of its own after the Strike (Shred): a button apart, not doubled by the Strike's critical */
export interface PetStrikeSeparateRoll { id: string; name: BilingualName; dice: string; damageType: string }

/** A flat damage of another type that a rule always adds (fire elemental eidolon: +1 fire) */
export interface PetStrikeAlwaysTyped { id: string; name: BilingualName; damageType: string; value: number }

export interface PetStrikeExtras {
    ticks: PetStrikeTick[];
    separate: PetStrikeSeparateRoll[];
    always: PetStrikeAlwaysTyped[];
    /** Multiple attack penalty of the second and third attack for this agile Strike (Nimble Form: 3 and 6), when it is not the usual 4 and 8 */
    agileMap?: [number, number];
}

interface StrikeInput { name: string; damage?: string; traits?: readonly string[] }

/** «Advanced Maneuver: Badger Rage» → «Badger Rage»; «Speciale: Predatore da Imboscata» → «Predatore da Imboscata» */
const shortName = (name: string): string => name.replace(/^[^:]+:\s*/, '');
const nameOf = (ability: { name: string; nameIt?: string }): BilingualName => ({ en: shortName(ability.name), it: shortName(ability.nameIt || ability.name) });

const isRanged = (traits: readonly string[] | undefined): boolean => (traits ?? []).some(trait => trait.startsWith('range'));

/** The weapon die of the Strike («2d8+4» → «d8») */
const weaponDie = (damage: string | undefined): string | undefined => /^\s*\d+(d\d+)/.exec(damage ?? '')?.[1];

export function petStrikeExtras(source: PetStrikeSource, attack: StrikeInput): PetStrikeExtras {
    const ticks: PetStrikeTick[] = [];
    const separate: PetStrikeSeparateRoll[] = [];
    const always: PetStrikeAlwaysTyped[] = [];
    const has = (id: string) => source.abilities.find(ability => ability.id === id);
    const traits = attack.traits ?? [];
    const specialized = !!has('ac-specialized');

    // Player Core, cat: «Your cat deals 1d4 extra precision damage against off-guard targets» (any Strike, as long as the target is off-guard)
    const cat = has('ac-cat-precision');
    if (cat) ticks.push({ id: cat.id, name: nameOf(cat), dice: '1d4', diceType: 'precision' });

    // Player Core, Badger Rage: «4 additional damage with its bite attacks and 2 additional damage with its claw attacks» for 1 minute (AC -1 is not a roll)
    const rage = has('ac-badger-badger-rage');
    const rageDamage = attack.name === 'Jaws' ? 4 : attack.name === 'Claw' ? 2 : 0;
    if (rage && rageDamage) ticks.push({ id: rage.id, name: nameOf(rage), flat: rageDamage });

    // Player Core, Boar Charge: tusk Strike after two Strides, +2 circumstance to the attack roll if it moved at least 20 feet
    const boar = has('ac-boar-boar-charge');
    if (boar && attack.name === 'Tusk') ticks.push({ id: boar.id, name: nameOf(boar), attackBonus: 2, spentBy: 'attack' });

    // Player Core, Death Roll: jaws Strike against the grabbed creature with a +2 circumstance bonus to the attack roll
    const roll = has('ac-crocodile-death-roll');
    if (roll && attack.name === 'Jaws') ticks.push({ id: roll.id, name: nameOf(roll), attackBonus: 2, spentBy: 'attack' });

    // Rhinoceros Charge (card text, Pathfinder #177): horn Strike after a Stride of at least 20 feet, «1d8 additional piercing damage, or 2d8 if
    // your rhino is nimble or savage». Indomitable is an advancement of its own (megafauna, Incredible Megafauna Companion), so it rolls 1d8
    const rhino = has('ac-rhinoceros-charge');
    const ferocious = FEROCIOUS_CHARGE_STRIKE.test(attack.name) ? has('ac-ferocious-charge') : undefined;
    // Rhinoceros Charge and Ferocious Charge are two activities: one at a time
    const chargeGroup = rhino && ferocious ? { exclusiveGroup: 'charge-activity' } : {};
    if (rhino && attack.name === 'Horn') {
        ticks.push({ id: rhino.id, name: nameOf(rhino), dice: source.stage === 'indomitable' ? '1d8' : '2d8', diceType: 'piercing', spentBy: 'damage', ...chargeGroup });
    }
    // Ferocious Charge (Beastmaster): +1d8 (2d8 specialized) on the antlers, head or horn Strike after at least 20 feet
    if (ferocious) ticks.push({ id: ferocious.id, name: nameOf(ferocious), qualifier: 'pets.tick.moved20', dice: specialized ? '2d8' : '1d8', spentBy: 'damage', ...chargeGroup });

    // Player Core, Shred: after a jaws hit, the target takes 1d8 slashing (2d8 for a mature shark, 3d8 for a specialized companion); a damage of its own
    const shred = has('ac-shark-shred');
    if (shred && attack.name === 'Jaws') separate.push({ id: shred.id, name: nameOf(shred), dice: specialized ? '3d8' : '2d8', damageType: 'slashing' });

    // Impossible Magic: the angel's and the demon's unarmed Strikes deal 1 extra spirit damage to some targets (unholy / holy creatures, weakness)
    for (const id of ['eid-angel-hallowed-strikes', 'eid-demon-demonic-strikes']) {
        const ability = has(id);
        if (ability) ticks.push({ id, name: nameOf(ability), typed: { damageType: 'spirit', value: 1 } });
    }

    // Impossible Magic, Spirit Touch: 1 extra void damage to living creatures and 1 extra vitality damage to undead: two alternatives
    const touch = has('eid-psychopomp-spirit-touch');
    if (touch) {
        ticks.push(
            { id: `${touch.id}-living`, name: nameOf(touch), qualifier: 'pets.tick.vsLiving', typed: { damageType: 'void', value: 1 }, exclusiveGroup: touch.id },
            { id: `${touch.id}-undead`, name: nameOf(touch), qualifier: 'pets.tick.vsUndead', typed: { damageType: 'vitality', value: 1 }, exclusiveGroup: touch.id },
        );
    }

    // Impossible Magic, Furious Strike: a melee Strike; on a hit an extra die of weapon damage and +1 circumstance to the damage roll, two dice and +2 from
    // 10th level, three and +3 from 18th. The extra dice don't count for boost eidolon. It counts as two attacks for the multiple attack penalty: the
    // player takes the next attack's button
    const furious = has('eid-anger-phantom-furious-strike');
    const die = weaponDie(attack.damage);
    if (furious && die && !isRanged(traits)) {
        const count = source.level >= 18 ? 3 : source.level >= 10 ? 2 : 1;
        ticks.push({ id: furious.id, name: nameOf(furious), dice: `${count}${die}`, flat: count, spentBy: 'damage' });
    }

    // Impossible Magic, Beast's Charge: two Strides and a Strike, +1 circumstance to the attack roll after 20 feet in a straight line
    const charge = has('eid-beast-beasts-charge');
    if (charge) ticks.push({ id: charge.id, name: nameOf(charge), attackBonus: 1, spentBy: 'attack' });

    // Elemental eidolon of fire: «Their unarmed attacks deal 1 additional fire damage» (always: a rule, not a tick). The fire trait on the attack is the element
    const core = has('eid-elemental-core');
    if (core && traits.includes('fire')) always.push({ id: core.id, name: nameOf(core), damageType: 'fire', value: 1 });

    // Nimble Form: «multiple attack penalty from your eidolon's agile unarmed attacks becomes –3 for a second attack and –6 for subsequent attacks»
    const agileMap: [number, number] | undefined = traits.includes('agile') && source.notes?.includes('eidolon.note.nimbleForm') ? [3, 6] : undefined;

    return { ticks, separate, always, ...(agileMap ? { agileMap } : {}) };
}

export interface PetTickSum { attackBonus: number; dice: string[]; flat: number; typed: Array<{ damageType: string; value: number }> }

/** What the ticks switched on add: the attack bonuses are all circumstance bonuses, so only the highest applies; dice, flat and typed damage add up */
export function sumPetTicks(on: readonly PetStrikeTick[]): PetTickSum {
    const typed: PetTickSum['typed'] = [];
    for (const tick of on) {
        if (!tick.typed) continue;
        const same = typed.find(entry => entry.damageType === tick.typed!.damageType);
        if (same) same.value += tick.typed.value;
        else typed.push({ ...tick.typed });
    }
    return {
        attackBonus: Math.max(0, ...on.map(tick => tick.attackBonus ?? 0)),
        dice: on.flatMap(tick => (tick.dice ? [tick.dice] : [])),
        flat: on.reduce((sum, tick) => sum + (tick.flat ?? 0), 0),
        typed,
    };
}
