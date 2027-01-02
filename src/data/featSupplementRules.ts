/**
 * Hand-written Foundry-style rule elements for passive feats whose Foundry JSON has no `system.rules`
 * (the effect is only in the description). They are merged into `LoadedFeat.rules` by the loader, so
 * every generic reader (Sense, languages ActiveEffectLike, FlatModifier buffs, optional roll modifiers,
 * situational toggles) picks them up like a real Foundry rule. Keyed by the feat slug (`LoadedFeat.id`).
 *
 * Always-on effects carry no predicate. Conditional ones carry a predicate: a `self:effect:*` atom
 * becomes a toggle in the Situational effects panel; an `action:*` atom becomes an optional roll modifier.
 * Level gating is automatic (recalculation ignores feats above the character level).
 */

import { SPOKEN_LANGUAGE_SLUGS } from './languages';
import { HELLKNIGHT_ORDER_WEAPONS } from './hellknightOrders';

type Rule = Record<string, unknown>;

const additionalLore = (lore: string): Rule => ({
    key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Additional Lore', preselectChoices: { lore },
});

export const FEAT_SUPPLEMENT_RULES: Record<string, Rule[]> = {
    // PC2 p. 139: Wanderer applies only to the next Stride, Fly, Climb or Burrow.
    'meddling-futures': [{
        key: 'FlatModifier', selector: ['land-speed', 'fly-speed', 'climb-speed', 'burrow-speed'], type: 'status',
        value: 'ternary(gte(@actor.conditions.cursebound.value,3),20,10)', predicate: ['self:effect:meddling-futures-wanderer'],
    }],
    // Divine Mysteries p. 274. As for Jalmeri Heavenseeker, test ownership before this grant.
    'battle-harbinger-dedication': [
        { key: 'ChoiceSet', flag: 'generalFeat', prompt: 'PF2E.SpecificRule.GeneralTraining.Prompt',
            predicate: ['feat:toughness'], choices: { itemType: 'feat', filter: ['item:trait:general'] } },
        { key: 'GrantItem', predicate: ['feat:toughness'], uuid: '{item|flags.system.rulesSelections.generalFeat}' },
    ],
    'greater-spell-runes': [{
        key: 'ChoiceSet', flag: 'spell4', prompt: 'Choose 4th-rank arcane spell',
        choices: { itemType: 'spell', filter: ['item:level:4', 'item:tradition:arcane'] },
    }],
    'runescarred-dedication': [{
        key: 'ChoiceSet', flag: 'cantrip1', prompt: 'Choose an arcane cantrip',
        choices: { itemType: 'spell', filter: ['item:level:1', 'item:tradition:arcane', 'item:trait:cantrip'] },
    }],
    // Ghost Hunter uses the same legacy schools as Spirit Spells (Foundry maps enchantment to mental).
    'ghost-hunter-dedication': ['first', 'second'].map((ordinal, i) => ({
        key: 'ChoiceSet', flag: 'cantrip' + (i + 1), distinctFromFlags: ['cantrip' + (2 - i)],
        prompt: `Choose ${ordinal} occult cantrip (divination/enchantment/necromancy)`,
        choices: { itemType: 'spell', filter: ['item:level:1', 'item:tradition:occult', 'item:trait:cantrip',
            { or: ['item:trait:divination', 'item:trait:enchantment', 'item:trait:mental', 'item:trait:necromancy'] }] },
    })),
    'automaton-lore': [additionalLore('Automaton')],
    'gladiator-dedication': [additionalLore('Gladiatorial')],
    'viking-dedication': [additionalLore('Sailing'), additionalLore('Warfare')],
    // --- Bloodrager (Barbarian class archetype) ---
    // Harvest Blood (action of the Dedication): +1 circumstance to saving throws against the spells of the creature whose blood you drank, 1 minute or until you Harvest Blood again (the action button turns the toggle on)
    'bloodrager-dedication': [{ key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', value: 1, slug: 'harvest-blood', predicate: ['self:effect:harvest-blood'] }],
    // --- Wizard ---
    // Spell Protection Array: while you stand in the circle, +1 status to saving throws against magic (toggle manuale; il cerchio dura fino a 1 minuto)
    'spell-protection-array': [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: ['self:effect:spell-protection-array'] }],
    // --- Fighter ---
    // Dueling Parry (2, 1 action): +2 circumstance to AC until the start of your next turn while wielding a single one-handed melee weapon with the other hand free (toggle manuale)
    // Reanimator: "When acting as primary caster, you can perform all create undead rituals in 4 hours instead of 1 day and you gain a +2 circumstance
    // bonus to your primary check" (optional modifier on the Arcana / Occultism / Religion rolls)
    'macabre-virtuoso': [{ key: 'FlatModifier', selector: ['skill-arcana', 'skill-occultism', 'skill-religion'], type: 'circumstance', value: 2, predicate: ['action:create-undead'] }],
    'dueling-parry': [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 2, slug: 'dueling-parry', predicate: ['self:effect:dueling-parry', { gte: ['hands-free', 1] }] }],
    // --- Animist (the player turns each toggle on at the table when the situation holds) ---
    // Channeled Protection: +1 status to AC and Reflex (+2 when the spell was 7th rank or higher: second toggle)
    'channeled-protection': [
        { key: 'FlatModifier', selector: ['ac', 'reflex'], type: 'status', value: 1, predicate: ['self:effect:channeled-protection'] },
        { key: 'FlatModifier', selector: ['ac', 'reflex'], type: 'status', value: 2, predicate: ['self:effect:channeled-protection-7th'] },
    ],
    // Cardinal Guardians: +2 status to spell attacks with spells of the other apparitions (until the end of your next turn)
    'cardinal-guardians': [{ key: 'FlatModifier', selector: 'spell-attack', type: 'status', value: 2, predicate: ['self:effect:cardinal-guardians'] }],
    // Spirit Walk: +2 status to Recall Knowledge about spirits, haunts and undead; exploration AC/saves; half-level resistance on the first turn
    'spirit-walk': [
        { key: 'FlatModifier', selector: 'skill-check', type: 'status', value: 2, predicate: ['action:recall-knowledge'] },
        { key: 'FlatModifier', selector: ['ac', 'saving-throw'], type: 'status', value: 2, predicate: ['self:effect:spirit-walk-exploration'] },
        { key: 'Resistance', type: 'custom', label: 'haunts / spirits', value: 'max(1,floor(@actor.level/2))', predicate: ['self:effect:spirit-walk-first-turn'] },
    ],
    // Wind Seeker: +1 status to Acrobatics while the aerial form grants a specific Acrobatics modifier
    'wind-seeker': [{ key: 'FlatModifier', selector: 'skill-acrobatics', type: 'status', value: 1, predicate: ['self:effect:wind-seeker-form'] }],
    // Fly on Shadowed Wings: for 10 minutes a fly Speed equal to your land Speed and resistance to precision damage equal to your level (toggle manuale)
    'fly-on-shadowed-wings': [
        { key: 'Resistance', type: 'precision', value: '@actor.level', predicate: ['self:effect:fly-on-shadowed-wings'] },
        { key: 'BaseSpeed', selector: 'fly', value: '@actor.system.movement.speeds.land.value', predicate: ['self:effect:fly-on-shadowed-wings'] },
    ],
    // Rise Up! (Rose Warden archetype, 12): you and two allies gain a fly Speed equal to your Speed or 20 feet, whichever is greater, for 1 minute (toggle manuale; the allies' part is not on your sheet)
    'rise-up!': [{ key: 'BaseSpeed', selector: 'fly', value: 'max(20,@actor.system.movement.speeds.land.value)', predicate: ['self:effect:rise-up'] }],
    // Klingegeist: while you possess a blade you gain a fly Speed of 30 feet (10 minutes; you can only Strike and Fly) (toggle manuale)
    'klingegeist': [{ key: 'BaseSpeed', selector: 'fly', value: 30, predicate: ['self:effect:klingegeist'] }],
    // Sanguine Evasion (Rogue 18): Vapor Form, except the fly Speed is equal to your land Speed, for up to 1 minute (toggle manuale; the rest of Vapor Form is not modelled)
    'sanguine-evasion': [{ key: 'BaseSpeed', selector: 'fly', value: '@actor.system.movement.speeds.land.value', predicate: ['self:effect:sanguine-evasion'] }],
    // Unlimited Ghost Flight (Ghost Dedication 14): using Ghost Flight, you instead gain a +10-foot status bonus to your fly Speed for 10 minutes (toggle manuale; the fly Speed itself comes from Ghost Dedication).
    // Ghost Flight (8) only lifts the height restriction of that fly Speed: no Speed to model.
    'unlimited-ghost-flight': [{ key: 'FlatModifier', selector: 'fly-speed', type: 'status', value: 10, predicate: ['self:effect:unlimited-ghost-flight'] }],
    // Jester's Gambol (stance): resistance half level against animals, beasts, fey, fungi and plants
    "jester's-gambol": [{ key: 'Resistance', type: 'custom', label: 'animals / beasts / fey / fungi / plants', value: 'max(1,floor(@actor.level/2))', predicate: ['self:effect:jesters-gambol'] }],
    // Relinquish Control: +4 status to saves against control / influence, +2 circumstance to Lore Recall Knowledge (your apparitions' Lores)
    'relinquish-control': [
        { key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 4, predicate: ['self:effect:relinquish-control-save'] },
        { key: 'FlatModifier', selector: 'lore-skill-check', type: 'circumstance', value: 2, predicate: ['self:effect:relinquish-control', 'action:recall-knowledge'] },
    ],
    // Advanced Muse's Whispers (eTqWgfojpvuigdvx): one Bard feat per selection, at half character level.
    "advanced-muse's-whispers": [
        {
            key: 'ChoiceSet',
            flag: 'advancedMusesWhispers',
            prompt: 'Bard feat (up to half your character level)',
            choices: {
                itemType: 'feat',
                filter: ['item:category:class', 'item:trait:bard', { lte: ['item:level', 'half-character-level'] }],
            },
        },
        { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.advancedMusesWhispers}' },
    ],
    // Crowned in Tempest's Fury (Kineticist 18): +10-foot status bonus to all Speeds while the stance lasts (toggle manuale).
    // «If you don't have a fly Speed, you gain a 20-foot fly Speed. If you have the Cyclonic Ascent impulse, you instead gain
    // that fly Speed [max(30, land)] and the extra benefits»: due BaseSpeed fly, il secondo con Cyclonic Ascent (il piu alto vince)
    "crowned-in-tempest's-fury": [
        { key: 'FlatModifier', selector: 'all-speeds', type: 'status', value: 10, predicate: ['self:effect:crowned-in-tempests-fury'] },
        { key: 'BaseSpeed', selector: 'fly', value: 20, predicate: ['self:effect:crowned-in-tempests-fury'] },
        { key: 'BaseSpeed', selector: 'fly', value: 'max(30,@actor.system.movement.speeds.land.value)', predicate: ['self:effect:crowned-in-tempests-fury', 'feat:cyclonic-ascent'] },
    ],
    // Liberating Dive (Kineticist 14): «Until the end of your turn, you gain a fly Speed equal to your land Speed or 40 feet, whichever is greater» (toggle manuale)
    'liberating-dive': [
        { key: 'BaseSpeed', selector: 'fly', value: 'max(40,@actor.system.movement.speeds.land.value)', predicate: ['self:effect:liberating-dive'] },
    ],
    // Furnace Form (Kineticist 12): benefits of the Fiery Body spell (fly Speed 40 feet) while the impulse lasts (toggle manuale)
    'furnace-form': [
        { key: 'BaseSpeed', selector: 'fly', value: 40, predicate: ['self:effect:furnace-form'] },
    ],
    // --- Monk stances (the stance toggle `stance:<slug>` is on while the stance lasts; the stance Strike and the AC bonus are in STANCE_STRIKES) ---
    // Gorilla Stance: +2 circumstance to Athletics checks to Climb (optional modifier on the Climb roll); success -> critical success on Climb is a reminder
    'gorilla-stance': [{ key: 'FlatModifier', selector: 'skill-athletics', type: 'circumstance', value: 2, predicate: ['stance:gorilla-stance', 'action:climb'] }],
    // Rain of Embers Stance: fire resistance equal to half the level (minimum 1)
    'rain-of-embers-stance': [{ key: 'Resistance', type: 'fire', value: 'max(1,floor(@actor.level/2))', predicate: ['stance:rain-of-embers-stance'] }],
    // Cobra Stance: +1 circumstance to Fortitude saves (and Fortitude DC, not modelled) and poison resistance equal to half the level
    'cobra-stance': [
        { key: 'FlatModifier', selector: 'fortitude', type: 'circumstance', value: 1, predicate: ['stance:cobra-stance'] },
        { key: 'Resistance', type: 'poison', value: 'max(1,floor(@actor.level/2))', predicate: ['stance:cobra-stance'] },
    ],
    // Ironblood Stance: resistance 2 to all damage, 3 at 12th, 4 at 16th, 5 at 20th
    'ironblood-stance': [{ key: 'Resistance', type: 'all-damage', value: 'ternary(gte(@actor.level,20),5,ternary(gte(@actor.level,16),4,ternary(gte(@actor.level,12),3,2)))', predicate: ['stance:ironblood-stance'] }],
    // Jellyfish Stance: +2 circumstance to Reflex saves and to Escape / Squeeze checks
    'jellyfish-stance': [
        { key: 'FlatModifier', selector: 'reflex', type: 'circumstance', value: 2, predicate: ['stance:jellyfish-stance'] },
        { key: 'FlatModifier', selector: 'skill-check', type: 'circumstance', value: 2, predicate: ['stance:jellyfish-stance', 'action:escape'] },
        { key: 'FlatModifier', selector: 'skill-check', type: 'circumstance', value: 2, predicate: ['stance:jellyfish-stance', 'action:squeeze'] },
    ],
    // Stoked Flame Stance: +5 ft status to Speed; with Incredible Movement (3rd) the status bonus is the Incredible Movement bonus + 5 ft (they share the status type, so the stance supplies the total)
    'stoked-flame-stance': [
        { key: 'FlatModifier', selector: 'land-speed', type: 'status', value: 5, predicate: ['stance:stoked-flame-stance', { lt: ['self:level', 3] }] },
        { key: 'FlatModifier', selector: 'land-speed', type: 'status', value: 'floor((@actor.level + 5) / 4) * 5 + 5', predicate: ['stance:stoked-flame-stance', { gte: ['self:level', 3] }] },
    ],
    // Asp Stance: poison resistance equal to half the level (the Strikes deal piercing, Sickened on a Flurry crit: not modelled)
    'asp-stance': [{ key: 'Resistance', type: 'poison', value: 'max(1,floor(@actor.level/2))', predicate: ['stance:asp-stance'] }],
    // Reflective Ripple Stance: +1 circumstance to Athletics to Disarm, Swim or Trip (optional modifiers; the Reflex DC bonus is not modelled)
    'reflective-ripple-stance': ['disarm', 'swim', 'trip'].map(a => ({ key: 'FlatModifier', selector: 'skill-athletics', type: 'circumstance', value: 1, predicate: ['stance:reflective-ripple-stance', `action:${a}`] })),
    // Twisting Petal Stance: +1 circumstance to Athletics to Shove and to Deception to Feint (the DC bonuses are not modelled)
    'twisting-petal-stance': [
        { key: 'FlatModifier', selector: 'skill-athletics', type: 'circumstance', value: 1, predicate: ['stance:twisting-petal-stance', 'action:shove'] },
        { key: 'FlatModifier', selector: 'skill-deception', type: 'circumstance', value: 1, predicate: ['stance:twisting-petal-stance', 'action:feint'] },
    ],
    // Sense Ki (12): imprecise lifesense, 30 feet
    'sense-ki': [{ key: 'Sense', selector: 'lifesense', acuity: 'imprecise', range: 30 }],
    // Cobra Envenom: Cobra Stance's circumstance bonus to Fortitude saves goes from +1 to +2 (same type, so the stance gives +2 in total)
    'cobra-envenom': [{ key: 'FlatModifier', selector: 'fortitude', type: 'circumstance', value: 2, predicate: ['stance:cobra-stance'] }],
    // Kaiju Stance: Large while in the stance (Clumsy 1 is applied by hand from the conditions bar)
    'kaiju-stance': [{ key: 'CreatureSize', value: 'large', predicate: ['stance:kaiju-stance'] }],
    // Enlightened Presence (16): +2 status to Will saves against mental effects for you (allies in the aura are not tracked)
    'enlightened-presence': [{ key: 'FlatModifier', selector: 'will', type: 'status', value: 2, predicate: ['mental'] }],
    // Palatine Detective Dedication (LlTIbv1py77nACkI): the charm gives +1 status to saving throws against mental effects (Mystic Aegis is an action: see featGrantedActions)
    'palatine-detective-dedication': [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, slug: 'palatine-mystic-charm', predicate: ['item:trait:mental'] }],
    // Visual Fidelity (Inventor, lkl5QaDb1mlSD7SC): darkvision and low-light vision (darkvision supersedes)
    'visual-fidelity': [{ key: 'Sense', selector: 'darkvision' }],
    // Sense Holiness / Unholiness (UfgocXl8mpbgyotE / s0xOawuTRJ5A3cpL): vague sense, 120 feet
    'sense-holiness': [{ key: 'Sense', selector: 'holiness', acuity: 'vague', range: 120 }],
    'sense-unholiness': [{ key: 'Sense', selector: 'unholiness', acuity: 'vague', range: 120 }],
    // Tongue of Sun and Moon (ct4dJHBn1Dj4cx4B): speak and understand all spoken languages
    'tongue-of-sun-and-moon': SPOKEN_LANGUAGE_SLUGS.map(slug => ({
        key: 'ActiveEffectLike', mode: 'add', path: 'system.build.languages.granted', value: { slug },
    })),
    // Armored Regiment Training (sebJQz7jABxL0pQS): heavy armor counts as 1 Bulk lighter (read by getHeavyArmorBulkReduction)
    'armored-regiment-training': [{ key: 'ActiveEffectLike', mode: 'add', path: 'inventory.bulk.heavyArmorReduction', value: 1 }],
    // Raise a Tome (JoxEspM0kbCop7og): +2 circumstance bonus to AC while a book is raised
    'raise-a-tome': [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 2, predicate: ['self:effect:raise-a-tome'] },
        // +1 to Recall Knowledge to identify creatures with the skill of the book's subject (the player confirms the skill/creature)
        { key: 'FlatModifier', selector: 'skill-check', type: 'circumstance', value: 1, predicate: ['self:effect:raise-a-tome', 'action:recall-knowledge'] },
    ],
    // Spell Parry (magus, level 2): +1 circumstance to AC, and to saves against spells that target you, until the start of your next turn
    'spell-parry': [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1, predicate: ['self:effect:spell-parry'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'circumstance', value: 1, predicate: ['self:effect:spell-parry', 'origin:action:cast-a-spell'] },
    ],
    // Spirit Sheath (2AeGnjk4EAqFDvK8): +2 circumstance to Stealth to Conceal an Item inside the sheath
    'spirit-sheath': [{ key: 'FlatModifier', selector: 'skill-stealth', type: 'circumstance', value: 2, predicate: ['action:conceal-an-object'] }],
    // Knowledge is Power (ZOr1FUlpJj1q6q3H): +1 circumstance to the next attack, AC against its next attack and next save (1 minute)
    'knowledge-is-power': [
        { key: 'FlatModifier', selector: 'attack', type: 'circumstance', value: 1, predicate: ['self:effect:knowledge-is-power'] },
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1, predicate: ['self:effect:knowledge-is-power'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'circumstance', value: 1, predicate: ['self:effect:knowledge-is-power'] },
    ],
    // Defensive Stratagem (l4CIXeffWhHbIFWU): +1 circumstance to all defenses against the target's effects
    'defensive-stratagem': [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1, predicate: ['self:effect:defensive-stratagem'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'circumstance', value: 1, predicate: ['self:effect:defensive-stratagem'] },
    ],
    // Detective's Readiness: the Pursue a Lead investigation bonus (+1, +2 from level 9) also applies to saving throws
    // against creatures or effects tied to an open investigation; ticked with the On the Case toggle.
    "detective's-readiness": [
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'circumstance', value: 'ternary(gte(@actor.level,9),2,1)', predicate: ['self:effect:pursue-a-lead'] },
    ],
    // Esoteric Warden (P6cTyDMTXcC8HBDr): +1 status to AC and the next save against the creature, +2 on a critical success
    // (second toggle: the status bonuses do not stack, so the critical +2 replaces the +1)
    'esoteric-warden': [
        { key: 'FlatModifier', selector: 'ac', type: 'status', value: 1, predicate: ['self:effect:esoteric-warden', { not: 'self:effect:esoteric-warden-critical-success' }] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'status', value: 1, predicate: ['self:effect:esoteric-warden', { not: 'self:effect:esoteric-warden-critical-success' }] },
        { key: 'FlatModifier', selector: 'ac', type: 'status', value: 2, predicate: ['self:effect:esoteric-warden-critical-success'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'status', value: 2, predicate: ['self:effect:esoteric-warden-critical-success'] },
    ],
    // Smite (champion, level 6): status bonus to Strike damage against the designated enemy. Manual toggles chosen at the table:
    // +3 (+4 with master proficiency in the weapon); +4 (+6 master) when the target has the trait opposed to yours. Status bonuses don't stack: the highest applies.
    smite: [
        { key: 'FlatModifier', selector: 'damage', type: 'status', value: 3, predicate: ['self:effect:smite'] },
        { key: 'FlatModifier', selector: 'damage', type: 'status', value: 4, predicate: ['self:effect:smite-master'] },
        { key: 'FlatModifier', selector: 'damage', type: 'status', value: 4, predicate: ['self:effect:smite-opposed'] },
        { key: 'FlatModifier', selector: 'damage', type: 'status', value: 6, predicate: ['self:effect:smite-opposed-master'] },
    ],
    // Enforce Oath (champion, level 12): +1 status to AC, saves and attack rolls against the sworn enemy; -1 status to the same against every other creature
    'enforce-oath': [
        { key: 'FlatModifier', selector: 'ac', type: 'status', value: 1, predicate: ['self:effect:enforce-oath'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'status', value: 1, predicate: ['self:effect:enforce-oath'] },
        { key: 'FlatModifier', selector: 'attack', type: 'status', value: 1, predicate: ['self:effect:enforce-oath'] },
        { key: 'FlatModifier', selector: 'ac', type: 'status', value: -1, predicate: ['self:effect:enforce-oath-others'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'status', value: -1, predicate: ['self:effect:enforce-oath-others'] },
        { key: 'FlatModifier', selector: 'attack', type: 'status', value: -1, predicate: ['self:effect:enforce-oath-others'] },
    ],
    // Champion: Oath of the Slayer doubles its spirit damage until the end of your next turn when a creature of the chosen trait triggered
    // your champion's reaction (the Foundry AdjustModifier is not read: second toggle adding the same amount again). 1 / 2 from level 7 / 3 from level 14.
    'oath-of-the-slayer': [
        { key: 'FlatModifier', selector: ['strike-damage', 'spell-damage'], damageType: 'spirit', slug: 'oath-of-the-slayer-double', value: 'ternary(gte(@actor.level,14),3,ternary(gte(@actor.level,7),2,1))', predicate: ['self:effect:oath-of-the-slayer-double', { or: ['action:strike', { and: ['item:type:spell', 'item:trait:champion', 'item:trait:focus'] }] }] },
    ],
    // Champion: Celestial / Fiendish Form grant darkvision (the fly Speed is in the Foundry rules; the celestial / fiend trait is a table reminder)
    'celestial-form': [{ key: 'Sense', selector: 'darkvision' }],
    'fiendish-form': [{ key: 'Sense', selector: 'darkvision' }],
    // Champion: Sacred Defender (20): resistance 5 to bludgeoning / piercing / slashing; 10 against creatures of the opposite sanctification
    // (toggle manuale). The Foundry rules use a text-only "custom" resistance: dropped (SUPPLEMENT_REPLACES_FOUNDRY_RULES).
    // The natural 20 against you doesn't improve its degree of success: reminder in the feat text (no roll to adjust).
    'sacred-defender': [
        { key: 'Resistance', type: ['bludgeoning', 'piercing', 'slashing'], value: 5 },
        { key: 'Resistance', type: ['bludgeoning', 'piercing', 'slashing'], value: 10, predicate: ['self:effect:sacred-defender-opposed'] },
    ],
    // Champion: Exalted Greatness, Desecration cause: +2 status to saves against effects created by enemies in the champion's aura (toggle while the exalted reaction benefit lasts)
    'exalted-greatness': [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 2, slug: 'exalted-greatness-desecration', predicate: ['self:effect:exalted-reaction-desecrator'] }],
    // Glorious Banner (Commander 20): while the banner toggle is on, you and affected allies get +1 status to AC, Fortitude and
    // Reflex. Only allies get +2 vs fear (allyBuffCatalog). The commander's own +1 stays on the class feature.
    // The -2 status to enemies' Will saves affects other creatures and is not modelled.
    'glorious-banner': [
        { key: 'FlatModifier', selector: 'ac', type: 'status', value: 1, predicate: ['commanders-banner'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex'], type: 'status', value: 1, predicate: ['commanders-banner'] },
    ],
    // Pennant of Victory (Commander 20, once per 10 minutes): +4 status to attack and damage rolls and +10 ft status to Speeds
    // until the start of your next turn (the 40 temporary Hit Points are not tracked here).
    'pennant-of-victory': [
        { key: 'FlatModifier', selector: 'attack', type: 'status', value: 4, predicate: ['self:effect:pennant-of-victory'] },
        { key: 'FlatModifier', selector: 'strike-damage', type: 'status', value: 4, predicate: ['self:effect:pennant-of-victory'] },
        { key: 'FlatModifier', selector: 'land-speed', type: 'status', value: 10, predicate: ['self:effect:pennant-of-victory'] },
    ],
    // Return Unto Runes (Runesmith, reaction 1/10 min): +4 circumstance to AC against the triggering magical attack (manual toggle)
    'return-unto-runes': [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 4, predicate: ['self:effect:return-unto-runes'] },
    ],
    // Song of Glorious Invocation (Runesmith 4, once per 10 minutes): rune-bearers get +1 status to skill checks and saves
    // against fear for 1 minute (toggle while the song lasts; optional on the roll, item:trait:fear)
    'song-of-glorious-invocation': [
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will', 'skill-check'], type: 'status', value: 1, slug: 'song-of-glorious-invocation', predicate: ['self:effect:song-of-glorious-invocation', 'item:trait:fear'] },
    ],
    // --- Cleric (toggles ticked at the table when the situation holds) ---
    // Warpriest's Armor (2): the worn armor of 2 Bulk or more counts as 1 Bulk lighter, minimum 1 (read by getWornArmorBulkReduction)
    "warpriest's-armor": [{ key: 'ActiveEffectLike', mode: 'add', path: 'inventory.bulk.wornArmorReduction', value: 1 }],
    // Shield of Faith (10): +1 status to AC after spending a Focus Point on a domain spell, until the start of your next turn
    'shield-of-faith': [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1, predicate: ['self:effect:shield-of-faith'] }],
    // Deity's Protection (14): resistance to all damage equal to the rank of the domain spell just cast (focus spells: half level rounded up)
    "deity's-protection": [{ key: 'Resistance', type: 'all-damage', value: 'floor((@actor.level+1)/2)', predicate: ['self:effect:deitys-protection'] }],
    // Raise Symbol (4, 1 action): +2 circumstance to saves until the start of your next turn; success -> critical vs vitality / void is a roll reminder
    'raise-symbol': [{ key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', value: 2, predicate: ['self:effect:raise-symbol'] }],
    // Divine Weapon (6, once per turn after casting a divine spell on your turn): +1d4 spirit on the wielded weapon until the end of the turn
    // The second toggle (opposed holy / unholy target: 2d4 instead of 1d4) adds the other 1d4 on top of the first
    'divine-weapon': [
        { key: 'DamageDice', selector: 'strike-damage', diceNumber: 1, dieSize: 'd4', damageType: 'spirit', predicate: ['self:effect:divine-weapon'] },
        { key: 'DamageDice', selector: 'strike-damage', diceNumber: 1, dieSize: 'd4', damageType: 'spirit', predicate: ['self:effect:divine-weapon', 'self:effect:divine-weapon-opposed'] },
    ],
    // Sanctify Armament (8, 1 action, 1 round): +2d6 spirit damage against creatures of the opposed trait
    'sanctify-armament': [{ key: 'DamageDice', selector: 'strike-damage', diceNumber: 2, dieSize: 'd6', damageType: 'spirit', predicate: ['self:effect:sanctify-armament'] }],
    // Emblazon Energy (8) has no rule of the feat: it is the library effect, on the emblazoned weapon or shield (errataSystem.ts, utils/emblazonShield.ts)
    // Inviolable (18): creatures that hit you take 3d6 spirit damage (applied to the attacker: nothing to add to your own rolls)
    // --- Barbarian (toggles ticked at the table; the Rage toggle itself is on the sheet) ---
    // Desperate Wrath (16, free action when your turn begins at half HP or less): +2 circumstance to attack rolls, -1 to AC and saves until the Rage ends or you are above half HP
    'desperate-wrath': [
        { key: 'FlatModifier', selector: 'attack', type: 'circumstance', value: 2, predicate: ['self:effect:desperate-wrath'] },
        { key: 'FlatModifier', selector: 'ac', type: 'untyped', value: -1, predicate: ['self:effect:desperate-wrath'] },
        { key: 'FlatModifier', selector: ['fortitude', 'reflex', 'will'], type: 'untyped', value: -1, predicate: ['self:effect:desperate-wrath'] },
    ],
    // Come and Get Me (10): you are off-guard until the Rage ends (-2 circumstance to AC); damage rolls against you +2 and the temp HP on a hit back are at the table
    'come-and-get-me': [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: -2, slug: 'off-guard', predicate: ['self:effect:come-and-get-me'] }],
    // Giant's Stature (6, 1 action, you are Medium or smaller): Large and Clumsy 1 until the Rage ends.
    "giant's-stature": [
        { key: 'CreatureSize', value: 'large', predicate: ['self:effect:giants-stature'] },
        { key: 'GrantItem', uuid: 'Compendium.pf2e.conditionitems.Item.Clumsy', predicate: ['self:effect:giants-stature'] },
    ],
    // Titan's Stature (12): Huge instead (tick this one in addition to Giant's Stature)
    "titan's-stature": [{ key: 'CreatureSize', value: 'huge', predicate: ['self:effect:giants-stature', 'self:effect:titans-stature'] }],
    // Dragon's Rage Wings (12, 1 action): fly Speed equal to your land Speed while raging
    "dragon's-rage-wings": [{ key: 'BaseSpeed', selector: 'fly', value: '@actor.system.movement.speeds.land.value', predicate: ['self:effect:rage', 'self:effect:dragons-rage-wings'] }],
    // --- Ranger (toggles: the prey, its attacks and its resistances are not tracked) ---
    // Monster Warden: +2 circumstance to AC against the creature's next attack, or to the next save against its effect (whichever comes first)
    // Favored Terrain + Unimpeded Journey (Ranger 11): in a plains favored terrain +10 ft status to land Speed (toggle manuale; gli altri terreni sono promemoria nel RangerModal)
    'favored-terrain': [
        { key: 'FlatModifier', selector: 'land-speed', type: 'status', value: 10, slug: 'favored-terrain-plains', predicate: ['self:effect:favored-terrain-plains', { gte: ['self:level', 11] }] },
    ],
    'monster-warden': [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 2, slug: 'monster-warden-ac', predicate: ['self:effect:monster-warden-ac'] },
        { key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', value: 2, slug: 'monster-warden-save', predicate: ['self:effect:monster-warden-save'] },
    ],
    // Mimic Protections (20): with Hunt Prey on a foe within 100 ft, resistance 10 to the damage types the foe resists or is immune to
    'mimic-protections': [{ key: 'Resistance', type: 'custom', label: 'damage types the prey resists or is immune to', value: 10, predicate: ['self:effect:mimic-protections'] }],
    // --- Feybound (8.7.0) ---
    // Faun Lore: the Foundry rules use the bare paths "acrobatics" / "performance" (no skill rank is applied): trained in both,
    // plus the Additional Lore grant and the Faun Lore override (rank 1, expert 3rd, master 7th, legendary 15th) of the original rules.
    // ("If already trained, pick another skill" is a table choice: not modelled.)
    'faun-lore': [
        { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.acrobatics.rank', value: 1 },
        { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.performance.rank', value: 1 },
        additionalLore('Faun'),
        {
            key: 'ActiveEffectLike', mode: 'override', path: 'system.skills.faun-lore',
            value: {
                attribute: 'int',
                label: 'PF2E.SpecificLore.Faun',
                rank: 'match(when(gte(@actor.level, 15), 4), when(gte(@actor.level, 7), 3),when(gte(@actor.level, 3), 2),1)',
            },
        },
    ],
    // Wild Hunter Dedication (3urmaBBJ1obyU90b, 8.7.0): the Foundry rules are empty although the text grants Fey, darkvision and
    // the Additional Lore feat for Hunting Lore (the Lore is fixed in featSkillGrants: nothing to ask). The hunting partner aura stays text.
    'wild-hunter-dedication': [
        { key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Additional Lore' },
        { key: 'Sense', selector: 'darkvision' },
        { key: 'ActiveEffectLike', mode: 'add', path: 'system.build.languages.granted', value: { slug: 'fey' } },
    ],
    // Swift Waters: the Foundry data has the typo `heritage:naid-nymph`, so the naiad never got her 15 ft swim Speed
    'swift-waters': [
        { key: 'BaseSpeed', selector: 'swim', value: 'max(25,@actor.system.movement.speeds.land.value)', predicate: ['heritage:oceanid-nymph'] },
        { key: 'BaseSpeed', selector: 'swim', value: 15, predicate: ['heritage:naiad-nymph'] },
    ],
};

/**
 * Multiclass "Advanced <X>" feats ("You gain one <class> feat. For the purpose of meeting its prerequisites, your <class> level
 * is equal to half your character level"; repeatable). The Foundry JSON of most of them has no ChoiceSet/GrantItem (only
 * Advanced Trickery and, via the supplement above, Advanced Muse's Whispers have one), so no feat slot was offered.
 * The generated rules mirror Advanced Muse's Whispers: a class feat of the class up to half the character level, granted as a bonus feat.
 * Keyed by the feat slug (name lower-cased, spaces -> hyphens); value = the class trait. Animist's Power also forbids
 * the wandering trait (ADVANCED_MULTICLASS_EXCLUDED_TRAITS).
 */
const ADVANCED_MULTICLASS_FEATS: Array<[featName: string, classTrait: string]> = [
    ['Advanced Concoction', 'alchemist'],
    ["Animist's Power", 'animist'],
    ['Advanced Fury', 'barbarian'],
    ['Advanced Devotion', 'champion'],
    ['Advanced Dogma', 'cleric'],
    ['Advanced Field Training', 'commander'],
    ['Advanced Wilding', 'druid'],
    ['Advanced Glory', 'exemplar'],
    ['Advanced Maneuver', 'fighter'],
    ['Advanced Defender', 'guardian'],
    ['Advanced Shooting', 'gunslinger'],
    ['Advanced Breakthrough', 'inventor'],
    ['Advanced Deduction', 'investigator'],
    ['Advanced Element Control', 'kineticist'],
    ['Advanced Martial Magic', 'magus'],
    ['Advanced Kata', 'monk'],
    ['Advanced Death Dealing', 'necromancer'],
    ['Advanced Mysteries', 'oracle'],
    ['Advanced Thoughtform', 'psychic'],
    ["Advanced Hunter's Trick", 'ranger'],
    ['Advanced Rune Magic', 'runesmith'],
    ['Advanced Blood Potency', 'sorcerer'],
    ['Advanced Synergy', 'summoner'],
    ['Advanced Flair', 'swashbuckler'],
    ['Advanced Thaumaturgy', 'thaumaturge'],
    ['Advanced Witchcraft', 'witch'],
    ['Advanced Arcana', 'wizard'],
    // Advanced Trickery has a Foundry ChoiceSet, but without the half-level limit: replaced (same flag, saved picks keep working)
    ['Advanced Trickery', 'rogue'],
];

/** Feats that cannot be taken through these feats, by feat name (the text of the feat excludes them). */
// Advanced Synergy: Summoner Dedication says «you can't gain or use tandem actions»
const ADVANCED_MULTICLASS_EXCLUDED_TRAITS: Record<string, string> = { "Animist's Power": 'wandering', 'Advanced Synergy': 'tandem' };

function advancedFlag(featName: string): string {
    return featName.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean)
        .map((p, i) => (i === 0 ? p : p[0].toUpperCase() + p.slice(1))).join('');
}

function advancedMulticlassRules(featName: string, classTrait: string): Rule[] {
    const flag = advancedFlag(featName);
    const excluded = ADVANCED_MULTICLASS_EXCLUDED_TRAITS[featName];
    return [
        {
            key: 'ChoiceSet',
            flag,
            prompt: `${classTrait[0].toUpperCase()}${classTrait.slice(1)} feat (up to half your character level)`,
            choices: {
                itemType: 'feat',
                filter: [
                    'item:category:class', `item:trait:${classTrait}`, { lte: ['item:level', 'half-character-level'] },
                    ...(excluded ? [{ not: `item:trait:${excluded}` }] : []),
                    // Advanced Element Control: «Your options include impulse feats for your kinetic element»
                    ...(classTrait === 'kineticist' ? ['item:own-impulse'] : []),
                ],
            },
        },
        { key: 'GrantItem', uuid: `{item|flags.system.rulesSelections.${flag}}` },
    ];
}

for (const [name, trait] of ADVANCED_MULTICLASS_FEATS) {
    FEAT_SUPPLEMENT_RULES[name.toLowerCase().replace(/\s+/g, '-')] = advancedMulticlassRules(name, trait);
}

// Signature Synergy (Summoner archetype, L14): "You gain one evolution feat from the following list: Airborne Form, Burrowing Form,
// Ever-Vigilant Senses, Hulking Size." The Foundry rules are empty, so the fixed list is a ChoiceSet of feat uuids (as Molten Wit) + GrantItem.
FEAT_SUPPLEMENT_RULES['signature-synergy'] = [
    {
        key: 'ChoiceSet',
        flag: 'signatureSynergy',
        featLevelOffset: -4,
        prompt: 'Evolution feat',
        choices: ['Airborne Form', 'Burrowing Form', 'Ever-Vigilant Senses', 'Hulking Size']
            .map(name => ({ value: `Compendium.pf2e.feats-srd.Item.${name}` })),
    },
    { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.signatureSynergy}' },
];

// Elemental Overlap (Kineticist, L8, repeatable): "Gain a composite impulse feat that includes your kinetic element. You can use that
// impulse even though you can't channel all its elements. The feat's level must be lower than the level at which you selected
// Elemental Overlap." The Foundry rules are empty. `{ lt: ['item:level', 'slot-level'] }` is the level of the slot that took the feat,
// `{actor|kineticist.elements}` the Kineticist's element; distinctAcrossCopies: "a different impulse feat each time".
FEAT_SUPPLEMENT_RULES['elemental-overlap'] = [
    {
        key: 'ChoiceSet',
        flag: 'elementalOverlap',
        prompt: 'Composite impulse feat',
        distinctAcrossCopies: true,
        choices: {
            itemType: 'feat',
            filter: ['item:category:class', 'item:trait:kineticist', 'item:trait:impulse', 'item:trait:composite',
                'item:trait:{actor|kineticist.elements}', { lt: ['item:level', 'slot-level'] }],
        },
    },
    { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.elementalOverlap}' },
];

// Spell Trickster Dedication: "Choose up to two 4th-level spell trickster archetype feats for which you meet the spell-casting
// prerequisite. You gain those feats, ignoring their level prerequisite." Either box can be answered first.
const tricksterFlags = ['spellTricksterFeatA', 'spellTricksterFeatB'];
FEAT_SUPPLEMENT_RULES['spell-trickster-dedication'] = tricksterFlags.map(flag => [
    {
        key: 'ChoiceSet',
        flag,
        prompt: 'Spell Trickster feat (4th level)',
        optional: true,
        distinctFromFlags: tricksterFlags.filter(other => other !== flag),
        ignoreFeatLevel: true,
        choices: { itemType: 'feat', filter: ['item:archetype:spell trickster', 'item:level:4'] },
    },
    { key: 'GrantItem', uuid: `{item|flags.system.rulesSelections.${flag}}` },
]).flat();

// Skill picked when the feat is taken (Foundry rules empty, the pick is only in the description). The skill must already be master:
// the feat's prerequisite says so, it is not re-checked here. The pick is recorded in the feat's choices; it grants no proficiency.
const skillOptions = (names: string[]) => names.map(n => ({ value: n.toLowerCase(), label: `PF2E.Skill.${n}` }));
const RECALL_KNOWLEDGE_SKILLS = ['Arcana', 'Crafting', 'Medicine', 'Nature', 'Occultism', 'Religion', 'Society'];
// Bestiary Scholar: "choose one of the following skills in which you have attained master proficiency: Arcana, Crafting, Nature, Occultism, or Religion."
FEAT_SUPPLEMENT_RULES['bestiary-scholar'] = [
    { key: 'ChoiceSet', flag: 'bestiaryScholarSkill', prompt: 'Choose', choices: skillOptions(['Arcana', 'Crafting', 'Nature', 'Occultism', 'Religion']) },
];
// Masterful Obfuscation: "choose one skill with the Recall Knowledge action in which you have attained master proficiency."
FEAT_SUPPLEMENT_RULES['masterful-obfuscation'] = [
    { key: 'ChoiceSet', flag: 'masterfulObfuscationSkill', prompt: 'Choose', choices: skillOptions(RECALL_KNOWLEDGE_SKILLS) },
];
// Consult the Spirits: "Choose Nature, Occultism, or Religion when you select this feat." Special: "You can select this feat multiple times,
// each time picking a different skill in which you have the master proficiency rank" (distinctAcrossCopies: a copy never offers a skill another copy took).
FEAT_SUPPLEMENT_RULES['consult-the-spirits'] = [
    { key: 'ChoiceSet', flag: 'consultTheSpiritsSkill', prompt: 'Choose', distinctAcrossCopies: true, choices: skillOptions(['Nature', 'Occultism', 'Religion']) },
];

// Vishkanya venom debilitations (Lost Omens Impossible Lands). Debilitating Venom: "When you gain this feat, select one of the following
// debilitations ... You can select this feat a second time to gain the other debilitation." Stronger Debilitating Venom: "Add one of the
// following to the debilitations from which you can choose when you Envenom ... You can select this feat multiple times, choosing a
// different debilitation each time." The Foundry rules are empty: the pick is a ChoiceSet (distinctAcrossCopies); the Envenom card reads it
// (utils/vishkanyaVenom.ts). Labels are Foundry-style keys so the Italian name is one entry in foundryOptionLabelTranslationsIt.
const venomDebilitationOptions = (names: string[]) => names.map(n => ({ value: n.toLowerCase(), label: `PF2E.SpecificRule.VishkanyaVenom.${n}` }));
FEAT_SUPPLEMENT_RULES['debilitating-venom'] = [
    { key: 'ChoiceSet', flag: 'debilitatingVenom', prompt: 'Choose', distinctAcrossCopies: true, choices: venomDebilitationOptions(['Hampering', 'Stumbling']) },
];
FEAT_SUPPLEMENT_RULES['stronger-debilitating-venom'] = [
    { key: 'ChoiceSet', flag: 'strongerDebilitatingVenom', prompt: 'Choose', distinctAcrossCopies: true, choices: venomDebilitationOptions(['Bungling', 'Devitalizing', 'Nauseating', 'Weakening']) },
];

// Mind Smith Dedication: "You gain a single melee weapon of your choosing, called a mind weapon ... it has one of the following four basic
// statistics" (1d4 agile finesse, 1d6 finesse, 1d8, 1d10 two-handed reach) and "Each day ... you can decide if you want your weapon to deal
// bludgeoning damage and be in the club weapon group, piercing damage and be in the spear weapon group, or slashing damage and be in the sword
// weapon group." The Foundry rules are empty: one ChoiceSet (the shape), read by utils/mindSmithWeapon.ts, which builds the virtual weapon.
// The daily damage type (SR18) is a daily pick of the situational panel (featDailyPicks.ts, flag `mindWeaponDamage`; characters saved
// with the old second ChoiceSet keep it as `choices[1]`). Labels are Foundry-style keys (Italian in foundryOptionLabelTranslationsIt).
// Animal Shape (Beastkin): «When you gain this feat, choose either aerial form, animal form, dinosaur form, or insect form; after you
// choose a form, you can't change the form». Foundry has no ChoiceSet: the pick is the family the Form tab offers (data/featBattleForms.ts, `pick`).
FEAT_SUPPLEMENT_RULES['animal-shape'] = [
    {
        key: 'ChoiceSet', flag: 'animalShapeForm', prompt: 'Animal Shape: form spell (permanent choice)',
        choices: [
            { value: 'aerial-form', label: 'PF2E.SpecificRule.AnimalShape.AerialForm' },
            { value: 'animal-form', label: 'PF2E.SpecificRule.AnimalShape.AnimalForm' },
            { value: 'dinosaur-form', label: 'PF2E.SpecificRule.AnimalShape.DinosaurForm' },
            { value: 'insect-form', label: 'PF2E.SpecificRule.AnimalShape.InsectForm' },
        ],
    },
];

FEAT_SUPPLEMENT_RULES['mind-smith-dedication'] = [
    {
        key: 'ChoiceSet', flag: 'mindWeaponShape', prompt: 'Mind weapon shape',
        choices: [
            { value: 'd4', label: 'PF2E.SpecificRule.MindWeapon.D4AgileFinesse' },
            { value: 'd6', label: 'PF2E.SpecificRule.MindWeapon.D6Finesse' },
            { value: 'd8', label: 'PF2E.SpecificRule.MindWeapon.D8' },
            { value: 'd10', label: 'PF2E.SpecificRule.MindWeapon.D10TwoHandedReach' },
        ],
    },
];
// Mental Forge: "Choose two of the following weapon traits to give your mind weapon: grapple, modular (B, P, or S), nonlethal, shove, or trip."
// Two ChoiceSets with the same 5 options (the second cannot repeat the first); `modular` is one trait (B, P and S are the damage types the
// Interact action switches between, not variants of the trait). Malleable Mental Forge replaces them day by day with daily picks
// (featDailyPicks.ts). Read by utils/mindSmithWeapon.ts.
const MIND_FORGE_TRAIT_CHOICES = ['Grapple', 'Modular', 'Nonlethal', 'Shove', 'Trip']
    .map(n => ({ value: n.toLowerCase(), label: `PF2E.SpecificRule.MentalForge.${n}` }));
FEAT_SUPPLEMENT_RULES['mental-forge'] = [
    { key: 'ChoiceSet', flag: 'mentalForgeTrait1', prompt: 'Mental Forge: first weapon trait', choices: MIND_FORGE_TRAIT_CHOICES },
    { key: 'ChoiceSet', flag: 'mentalForgeTrait2', prompt: 'Mental Forge: second weapon trait', distinctFromFlags: ['mentalForgeTrait1'], choices: MIND_FORGE_TRAIT_CHOICES },
];

// Metallic Envisionment: "Choose between cold iron or silver; all your mind weapon Strikes are treated as the chosen type of metal." (utils/mindSmithWeapon.ts)
FEAT_SUPPLEMENT_RULES['metallic-envisionment'] = [
    {
        key: 'ChoiceSet', flag: 'metallicEnvisionmentMaterial', prompt: 'Metallic Envisionment: metal',
        choices: [
            { value: 'cold-iron', label: 'PF2E.SpecificRule.MetallicEnvisionment.ColdIron' },
            { value: 'silver', label: 'PF2E.SpecificRule.MetallicEnvisionment.Silver' },
        ],
    },
];

// Modular Dynamo (Sterling Dynamo archetype, no Foundry rules): "Your dynamo attack gains the modular trait, as well as one of the following configurations of
// your choice: power driver, percussive striker, rotating sickle, or entangling barbs. If you have a manually controlled dynamo ... you can also choose the
// extendable baton ... You can select this feat multiple times. Each time, you choose another configuration." One ChoiceSet per copy; the configuration that is ON
// at the table is sheet state (`dynamo-config:<id>`), read by utils/dinamoModular.ts (the baton only counts with a manual dynamo).
const MODULAR_DYNAMO_CONFIGS: Array<[string, string]> = [
    ['power-driver', 'PowerDriver'], ['percussive-striker', 'PercussiveStriker'], ['rotating-sickle', 'RotatingSickle'],
    ['entangling-barbs', 'EntanglingBarbs'], ['extendable-baton', 'ExtendableBaton'],
];
FEAT_SUPPLEMENT_RULES['modular-dynamo'] = [
    { key: 'ChoiceSet', flag: 'modularDynamoConfig', prompt: 'Dynamo configuration', choices: MODULAR_DYNAMO_CONFIGS.map(([value, tail]) => ({ value, label: `PF2E.SpecificRule.ModularDynamo.${tail}` })) },
];

// Magical Knowledge (Thaumaturge archetype): "Increase your proficiency rank in one of Arcana, Nature, Occultism, or Religion from expert to master
// and in another from trained to expert. You gain a skill feat associated with each of the skills you chose."
// Four ChoiceSets, in this order: the two skills (only those at the starting rank on the build without this feat: baselineRank; the rank rise is
// in featSkillGrants.ts, which reads these picks), then one skill feat per skill (associatedSkillFlag: a feat whose prerequisite asks for a rank in
// that skill, no higher than the level at which Magical Knowledge was taken). The same flags as Skill Mastery, which has the same shape.
const MAGICAL_KNOWLEDGE_SKILLS = skillOptions(['Arcana', 'Nature', 'Occultism', 'Religion']);
FEAT_SUPPLEMENT_RULES['magical-knowledge'] = [
    { key: 'ChoiceSet', flag: 'skillMaster', prompt: 'Choose', baselineRank: 2, choices: MAGICAL_KNOWLEDGE_SKILLS },
    { key: 'ChoiceSet', flag: 'skillExpert', prompt: 'Choose', baselineRank: 1, choices: MAGICAL_KNOWLEDGE_SKILLS },
    ...([['mkFeatMaster', 'skillMaster'], ['mkFeatExpert', 'skillExpert']] as const).flatMap(([flag, skillFlag]) => [
        {
            key: 'ChoiceSet',
            flag,
            prompt: 'Skill feat of the chosen skill',
            associatedSkillFlag: skillFlag,
            ...(flag === 'mkFeatExpert' ? { distinctFromFlags: ['mkFeatMaster'] } : {}),
            choices: { itemType: 'feat', filter: ['item:category:skill', { lte: ['item:level', 'slot-level'] }] },
        },
        { key: 'GrantItem', uuid: `{item|flags.system.rulesSelections.${flag}}` },
    ]),
];
// Adept Storyteller (Magaambyan archetype): "You gain two Performance skill feats of 7th level or lower that you meet the prerequisites for."
// (the plan keeps only the feats whose prerequisites the character meets, ranks included; the Recall Knowledge skills counting for Performance
// rank requirements is not modelled)
FEAT_SUPPLEMENT_RULES['adept-storyteller'] = ['adeptStorytellerFeatA', 'adeptStorytellerFeatB'].flatMap(flag => [
    {
        key: 'ChoiceSet',
        flag,
        prompt: 'Performance skill feat (7th level or lower)',
        ...(flag === 'adeptStorytellerFeatB' ? { distinctFromFlags: ['adeptStorytellerFeatA'] } : {}),
        choices: { itemType: 'feat', filter: ['item:category:skill', 'item:skillprereq:performance', { lte: ['item:level', 7] }] },
    },
    { key: 'GrantItem', uuid: `{item|flags.system.rulesSelections.${flag}}` },
]);

// Hellknight Dedication (Lost Omens: Hellfire Dispatches): the archetype's orders each have their feats and favored weapons, read by
// the prerequisites and by the order benefits (hellknightOrderBenefits). The Foundry rules have no choice. Optional: armigers without
// an order pick nothing; a member of a lesser order picks the order whose benefits it uses (p. 29).
const HELLKNIGHT_ORDER_CHOICES = Object.keys(HELLKNIGHT_ORDER_WEAPONS).map(order => ({ value: order, label: `PF2E.SpecificRule.HellknightOrder.${order[0].toUpperCase()}${order.slice(1)}` }));
FEAT_SUPPLEMENT_RULES['hellknight-dedication'] = [
    { key: 'ChoiceSet', flag: 'hellknightOrder', prompt: 'Hellknight order', optional: true, choices: HELLKNIGHT_ORDER_CHOICES },
];
// Order Cross-Training: «the lesser order benefit of a Hellknight order other than the one to which you belong»
FEAT_SUPPLEMENT_RULES['order-cross-training'] = [
    { key: 'ChoiceSet', flag: 'hellknightCrossOrder', prompt: 'Cross-Training order', choices: HELLKNIGHT_ORDER_CHOICES },
];
// Trailblazing Stride: «you gain a +10-foot circumstance bonus to your Speeds for the rest of your turn» (the effect item is not in the data)
FEAT_SUPPLEMENT_RULES['trailblazing-stride'] = [
    { key: 'RollOption', option: 'trailblazing-stride', toggleable: true },
    { key: 'FlatModifier', selector: 'speed', type: 'circumstance', value: 10, predicate: ['trailblazing-stride'] },
];
// Righteous Resistance: «If you grant yourself resistance to fire damage, the resistance is equal to either the spell's normal value
// (5 at 2nd rank) or to your level, whichever is higher» (the switch is on while that innate Resist Energy lasts)
FEAT_SUPPLEMENT_RULES['righteous-resistance'] = [
    { key: 'RollOption', option: 'righteous-resistance', toggleable: true },
    { key: 'Resistance', type: 'fire', value: 'max(5,@actor.level)', predicate: ['righteous-resistance'] },
];

/** Feats whose Foundry rules are wrong or text-only for the sheet: the supplement replaces them entirely. */
const SUPPLEMENT_REPLACES_FOUNDRY_RULES = new Set(['sacred-defender', 'faun-lore', 'swift-waters', 'advanced-trickery']);
// (Animist's Power and Advanced Death Dealing have no Foundry rules: the supplement is simply added)

/** The feat's Foundry rules plus the hand-written supplement for its slug. */
export function withSupplementRules<T>(slug: string, rules: T[] | undefined): T[] | undefined {
    // Assurance follows another pick. A fixed value here would reinsert "lore" or a template
    // whenever a second copy triggers grant reconciliation, after featChoiceMigration has run.
    if (slug === 'gnome-obsession' || slug === 'weight-of-experience') {
        return rules?.map(rule => (rule as { uuid?: string }).uuid === 'Compendium.pf2e.feats-srd.Item.Assurance'
            ? { ...rule, preselectChoices: undefined } : rule);
    }
    const extra = FEAT_SUPPLEMENT_RULES[slug];
    if (!extra) return rules;
    if (SUPPLEMENT_REPLACES_FOUNDRY_RULES.has(slug)) return extra as unknown as T[];
    return [...(rules || []), ...(extra as unknown as T[])];
}

/**
 * Prerequisites the Foundry data leaves empty although the book lists one. The Palatine Detective Dedication requires the
 * Esoterica methodology (Lost Omens: Divine Mysteries); every other class archetype Dedication already names its class option.
 * Class archetype Dedications (D3) and Nimble Strike's missing Nimble Roll are warnings in prereqValidator.
 */
export const FEAT_SUPPLEMENT_PREREQUISITES: Record<string, string[]> = {
    'eldritch-calm': ['Fey Influence'], // Impossible Lands p. 128, AoN feat 4051
    'nimble-strike': ['Nimble Roll'], // Player Core p. 175, missing in Foundry
    'palatine-detective-dedication': ['Esoterica Methodology'],
};

/** Extra tags for consumers of the raw ChoiceSet filters. */
export function withSupplementFeatTags(slug: string, tags: string[]): string[] {
    const tag = 'spellcasting-multiclass-archetype';
    return slug === 'necromancer-dedication' && !tags.includes(tag) ? [...tags, tag] : tags;
}

export function withSupplementPrerequisites(slug: string, prerequisites: string[]): string[] {
    const extra = FEAT_SUPPLEMENT_PREREQUISITES[slug];
    return extra && prerequisites.length === 0 ? [...extra] : prerequisites;
}
