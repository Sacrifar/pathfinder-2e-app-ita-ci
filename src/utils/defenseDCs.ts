// Defensive DCs published to the GM (Player Core: "Fortitude DC" = 10 + Fortitude modifier, the same for Reflex, Will, Perception and the skill DCs
// such as Athletics or Deception). The player's sheet shows none of this (user decision 2026-11-22: the GM sees the DCs). The bonuses of the rules with
// the `*-dc` selectors (Mantis Plate, Observant Halfling...) are in the number only when always on; conditional ones (Root Boots against Shove,
// Golden Greaves against forced movement...) are published as descriptive notes and NEVER change the number.
//
// Skill DCs: Player Core, "Armor and Skills": the armor's check penalty is applied to Strength- and Dexterity-based skill checks AND skill DCs
// (unless the action has the attack trait), so the Athletics DC is 10 + the modifier the sheet shows, penalty included.

import type { BonusType, Character } from '../types/character';
import { getArmor } from '../data/pf2e-loader';
import { getContentNameIt, heritageTranslations } from '../data/translations';
import { calculateConditionPenalties, getEffectiveConditions, type ConditionPenalties } from './conditionModifiers';
import { calculateSavingThrow } from './pf2e-math';
import { armorRuneNameIt } from './sourceNameLabel';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { collectSituationalEffects, type SituationalEffect } from './situationalEffects';
import { getArmorPenalties, type ArmorPenaltyResult } from './armorPenalties';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { getEquippedArmorEntry } from './equippedDefense';

export type DefenseDCKey = 'fortitude' | 'reflex' | 'will' | 'perception' | 'athletics' | 'deception';
export const DEFENSE_DC_KEYS: DefenseDCKey[] = ['fortitude', 'reflex', 'will', 'perception', 'athletics', 'deception'];
type SkillDCKey = 'athletics' | 'deception';
const SKILL_DC_KEYS: SkillDCKey[] = ['athletics', 'deception'];

/** Selector of the roll each DC is built on (the `*-dc` bonuses compete with that statistic's own bonuses: one typed cumulus) */
const BASE_SELECTOR: Record<DefenseDCKey, 'fortitude' | 'reflex' | 'will' | 'perception' | 'skill-athletics' | 'skill-deception'> = {
    fortitude: 'fortitude', reflex: 'reflex', will: 'will', perception: 'perception', athletics: 'skill-athletics', deception: 'skill-deception',
};

/** Situations a conditional `*-dc` bonus can name, as published (the GM's client translates them: `gm.dcWhen.<atom>`); anything else is left out */
export const DC_NOTE_ATOMS = [
    'action:disarm', 'action:grapple', 'action:shove', 'action:trip', 'action:reposition', 'action:pull', 'action:swallow-whole', 'action:tumble-through',
    'action:hide', 'action:sneak', 'action:lie', 'action:make-an-impression', 'action:feint', 'action:steal', 'action:demoralize', 'action:sense-motive',
    'forced-movement', 'inflicts:prone', 'inflicts:grabbed', 'item:trait:fear', 'item:trait:emotion', 'target:trait:devil', 'check:statistic:intimidation',
] as const;

/** Tetti dei campi pubblicati (stringhe e voci), come per le offerte; i tetti di lista sono ripetuti in firestore.rules */
export const MAX_DC_NOTES = 12;
const MAX_WHEN = 8;
const MAX_TEXT_LENGTH = 80;

/** A conditional bonus (or penalty) of one DC: descriptive only, never part of the number */
export interface DCNote {
    dc: DefenseDCKey;
    /** What the rule really adds on top of the number already shown: the bonus minus the bonus of the same type already in it (0 = no note) */
    bonus: number;
    /** Situations (`DC_NOTE_ATOMS`) it applies to; empty when the rule's condition has no label */
    when: string[];
    source: string;
    /** Italian name of the source when the data has one (the GM's client picks by language) */
    sourceIt?: string;
    /** Activation of the item the bonus waits for (Root Boots: `grip-ground`); the GM's client names it (`gm.dcActivation.<slug>`) */
    activation?: string;
}

export interface PublishedDefenseDCs {
    fortitudeDC: number;
    reflexDC: number;
    willDC: number;
    /** Only when an always-on `perception-dc` rule changes it (otherwise the GM uses 10 + perception) */
    perceptionDC?: number;
    /** Only the skills an always-on `*-dc` rule touches: `{ athletics: 31 }` */
    skillDCs?: Partial<Record<SkillDCKey, number>>;
    /**
     * Player Core ("Armor and Skills"): the armor's check penalty applies to Strength/Dexterity skill DCs "unless the action has the attack trait"
     * (Escape against the Athletics DC has it). `skillDCs` keeps the penalty; this is the same DC without it, only for the skills where it differs.
     */
    skillDCsNoArmor?: Partial<Record<SkillDCKey, number>>;
    /** Only when a conditional `*-dc` rule gives something on top of the number */
    dcNotes?: DCNote[];
}

interface StatContext { penalties: ConditionPenalties; armor: ArmorPenaltyResult }

/** The same condition and armor penalties the sheet works its skills out with (DesktopCharacterLayout) */
export function statContext(character: Character): StatContext {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    let armor: ArmorPenaltyResult;
    try {
        const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : null;
        const custom = getEquippedArmorEntry(character)?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
        armor = getEffectiveArmorPenalties(character, armorData ?? undefined, custom);
    } catch {
        armor = getArmorPenalties(0, null);
    }
    return { penalties, armor };
}

function statisticModifier(character: Character, key: DefenseDCKey, ctx: StatContext): number {
    if (key === 'fortitude' || key === 'reflex' || key === 'will') return calculateSavingThrow(character, key);
    if (key === 'perception') return getPerceptionMod(character, ctx.penalties);
    return calculateSkills(character, ctx.penalties, ctx.armor).find(s => s.id === key)?.modifier ?? 0;
}

const alwaysBuffs = (character: Character, key: DefenseDCKey) => (character.buffs ?? []).filter(b => b.selector === `${key}-dc` && !b.condition);

/**
 * The character with the always-on `*-dc` buffs of one DC moved onto the statistic's own selector: the DC is then 10 + the statistic worked out
 * ONCE, so bonuses of one type never add up across the roll and the DC (a +1 item bonus of a `fortitude-dc` rule on top of a +1 resilient rune is
 * still +1) and penalties follow the same typed stacking.
 */
export function withDefenseDCBonuses(character: Character, key: DefenseDCKey): Character {
    const selector = BASE_SELECTOR[key];
    const always = alwaysBuffs(character, key).map(b => ({ ...b, selector }));
    return { ...character, buffs: [...(character.buffs ?? []), ...always] } as Character;
}

/** 10 + the statistic with the always-on `*-dc` bonuses */
export function defenseDCValue(character: Character, key: DefenseDCKey, ctx: StatContext = statContext(character)): number {
    return 10 + statisticModifier(withDefenseDCBonuses(character, key), key, ctx);
}

const TYPED: Record<string, BonusType> = { status: 'status', circumstance: 'circumstance', item: 'item' };

/** What a conditional bonus adds to the DC already worked out (a typed bonus competes with the one of the same type that is already in the number) */
function netGain(character: Character, key: DefenseDCKey, bonus: number, bonusType: string | undefined, ctx: StatContext): number {
    const type = TYPED[bonusType ?? ''];
    if (!type) return bonus; // untyped: it just adds
    const withAlways = withDefenseDCBonuses(character, key);
    const before = statisticModifier(withAlways, key, ctx);
    const extra = { id: `dc-note:${key}`, name: 'dc-note', bonus, type, selector: BASE_SELECTOR[key] };
    return statisticModifier({ ...withAlways, buffs: [...(withAlways.buffs ?? []), extra] } as Character, key, ctx) - before;
}

/** `root-boots-grip-ground` of an item whose slug is `root-boots` -> `grip-ground` */
function activationOf(toggle: string | undefined, sourceSlug: string | undefined): string | undefined {
    if (!toggle || !sourceSlug) return undefined;
    return toggle.startsWith(`${sourceSlug}-`) ? toggle.slice(sourceSlug.length + 1) : undefined;
}

function sourceNameIt(name: string): string | undefined {
    const bare = name.replace(/^(Effect|Stance):\s*/, '');
    // Equipment, feats, then heritages (Stoutheart Centaur): the content lookup has no heritage category, the hand-written map does
    return getContentNameIt('equipment', bare) ?? getContentNameIt('feat', bare) ?? heritageTranslations[bare]?.nameIt ?? armorRuneNameIt(bare);
}

/**
 * The conditional `*-dc` rules of the equipment and feats in use, as notes. They are descriptive: read from every such rule whatever the switches
 * of the situational panel say (`activeToggles` never matters here), and each shows only what it adds on top of the number.
 */
export function getDefenseDCNotes(character: Character, ctx: StatContext = statContext(character)): DCNote[] {
    const known = new Set<string>(DC_NOTE_ATOMS);
    const { groups, rollModifiers, unresolved } = collectSituationalEffects(character);
    const found: { e: SituationalEffect; toggle?: string }[] = [
        ...groups.flatMap(g => g.effects.map(e => ({ e, toggle: g.linked ? undefined : g.toggle }))),
        ...rollModifiers.map(e => ({ e })),
        ...unresolved.map(e => ({ e })),
    ];
    const notes: DCNote[] = [];
    const seen = new Set<string>();
    for (const { e, toggle } of found) {
        if (e.kind !== 'modifier' || !e.value || e.dice || seen.has(e.id)) continue;
        seen.add(e.id);
        for (const dc of DEFENSE_DC_KEYS) {
            if (!(e.selectors ?? []).includes(`${dc}-dc`)) continue;
            const bonus = netGain(character, dc, e.value, e.bonusType, ctx);
            if (!bonus) continue;
            const when = [...new Set(e.rollAtoms.filter(a => known.has(a)))].slice(0, MAX_WHEN);
            const activation = activationOf(toggle, e.source.slug);
            const sourceIt = sourceNameIt(e.source.name);
            notes.push({
                dc, bonus, when, source: e.source.name.slice(0, MAX_TEXT_LENGTH),
                ...(sourceIt ? { sourceIt: sourceIt.slice(0, MAX_TEXT_LENGTH) } : {}),
                ...(activation ? { activation } : {}),
            });
        }
    }
    return notes.slice(0, MAX_DC_NOTES);
}

/** What the GM receives: the three save DCs always, the others only when a `*-dc` rule touches them */
export function getPublishedDefenseDCs(character: Character): PublishedDefenseDCs {
    const ctx = statContext(character);
    const out: PublishedDefenseDCs = {
        fortitudeDC: defenseDCValue(character, 'fortitude', ctx),
        reflexDC: defenseDCValue(character, 'reflex', ctx),
        willDC: defenseDCValue(character, 'will', ctx),
    };
    if (alwaysBuffs(character, 'perception').length > 0) out.perceptionDC = defenseDCValue(character, 'perception', ctx);
    const skills: Partial<Record<SkillDCKey, number>> = {};
    for (const k of SKILL_DC_KEYS) if (alwaysBuffs(character, k).length > 0) skills[k] = defenseDCValue(character, k, ctx);
    if (Object.keys(skills).length > 0) {
        out.skillDCs = skills;
        const noPenalty: StatContext = { ...ctx, armor: getArmorPenalties(0, null) };
        const noArmor: Partial<Record<SkillDCKey, number>> = {};
        for (const k of SKILL_DC_KEYS) {
            if (skills[k] === undefined) continue;
            const value = defenseDCValue(character, k, noPenalty);
            if (value !== skills[k]) noArmor[k] = value;
        }
        if (Object.keys(noArmor).length > 0) out.skillDCsNoArmor = noArmor;
    }
    const notes = getDefenseDCNotes(character, ctx);
    if (notes.length > 0) out.dcNotes = notes;
    return out;
}
