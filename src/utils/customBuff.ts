import type { BonusSelector, BonusType, Buff, Character } from '../types';

/** Record the starting duration only on creation, never on a countdown or resume. */
export function addBuffToCharacter(character: Character, buff: Buff): Character {
    const added = buff.duration === undefined ? buff : { ...buff, initialDuration: buff.duration };
    // A class action renews the same id, even if its previous card was paused on mobile.
    const other = (b: Buff) => b.id !== buff.id;
    return {
        ...character,
        buffs: [...(character.buffs || []).filter(other), added],
        ...(character.pausedBuffs && { pausedBuffs: character.pausedBuffs.filter(other) }),
    };
}

/**
 * Damage types offered by the custom buff form when the buff grants a resistance. Same lowercase/slug form the
 * resistance modal stores ('all' = all damage except mental), so buff-derived entries read like manual ones.
 */
export const BUFF_RESISTANCE_TYPES = [
    'fire', 'cold', 'electricity', 'acid', 'poison', 'mental', 'physical',
    'slashing', 'piercing', 'bludgeoning', 'bleed', 'sonic', 'force', 'vitality', 'void', 'spirit', 'all',
] as const;

/** Localized damage type of a resistance buff ('all' = all damage except mental); unknown types are shown as stored */
export function getResistanceDamageLabel(resistanceType: string, t: (key: string) => string): string {
    if (resistanceType === 'all') return t('damage.allExceptMental');
    const key = `damage.${resistanceType}`;
    const label = t(key);
    return label === key ? resistanceType : label;
}

/**
 * Detail line of an active buff: for a resistance buff "Resistenza: Acido · <source>" (a bare "+5" would not say
 * which damage type), otherwise just the source text. Shared by the desktop and mobile buff lists.
 */
export function formatBuffDetail(
    buff: { selector: BonusSelector; resistanceType?: string },
    t: (key: string) => string,
    sourceText?: string,
): string | undefined {
    if (buff.selector !== 'resistance' || !buff.resistanceType) return sourceText;
    return [`${t('buff.resistanceLabel')}: ${getResistanceDamageLabel(buff.resistanceType, t)}`, sourceText].filter(Boolean).join(' · ');
}

/**
 * Targets of the "Applies to" selector of the custom buff form (BuffBrowser). `strike-attack` is the Strike attack roll
 * of a weapon only (not spell attacks or impulses); `spell-dc` is the spell DC. Labels are i18n keys.
 */
export const CUSTOM_BUFF_SELECTORS: { value: BonusSelector; labelKey: string }[] = [
    { value: 'ac', labelKey: 'buff.selector.ac' },
    { value: 'fortitude', labelKey: 'buff.selector.fortitude' },
    { value: 'reflex', labelKey: 'buff.selector.reflex' },
    { value: 'will', labelKey: 'buff.selector.will' },
    { value: 'all-saves', labelKey: 'buff.selector.allSaves' },
    { value: 'perception', labelKey: 'buff.selector.perception' },
    { value: 'attack', labelKey: 'buff.selector.attack' },
    { value: 'strike-attack', labelKey: 'situational.selector.strike-attack' },
    { value: 'spell-dc', labelKey: 'situational.selector.spell-dc' },
    { value: 'damage', labelKey: 'buff.selector.damage' },
    { value: 'speed', labelKey: 'buff.selector.speed' },
    { value: 'skill-*', labelKey: 'buff.selector.allSkills' },
    { value: 'resistance', labelKey: 'buff.selector.resistance' },
];

/**
 * Bonus type of the form. «penalty» is a penalty (always negative: +2 typed lowers the roll by 2); «untyped» («Senza tipo») keeps the sign typed and stacks.
 * Both are stored as the Buff type 'penalty', the internal stacking (untyped) kind (conditionModifiers.ts): nothing stored changes meaning.
 */
export type CustomBuffFormType = BonusType | 'untyped';

export interface CustomBuffForm {
    name: string;
    bonus: number;
    type: CustomBuffFormType;
    selector: BonusSelector;
    duration: string;
    source: string;
    condition: string;
    resistanceType: string;
}

/**
 * Builds the Buff saved by the custom form. A 'resistance' buff stores the resisted damage type in `resistanceType`
 * (the buff's `bonus` is the resistance value); recalcDefenses derives the sheet resistance from it only while the
 * buff exists, so removing the buff removes the resistance. Returns null if the form isn't valid.
 */
export function buildCustomBuff(form: CustomBuffForm, id: string): Buff | null {
    const name = form.name.trim();
    if (!name) return null;
    const isResistance = form.selector === 'resistance';
    if (isResistance && (!(BUFF_RESISTANCE_TYPES as readonly string[]).includes(form.resistanceType) || !(form.bonus > 0))) return null;
    const duration = form.duration ? parseInt(form.duration) : undefined;
    return {
        id,
        name,
        // A «Penalty» is always a penalty: +2 and -2 typed in the form both lower the roll by 2 (D3: a positive penalty used to raise it)
        bonus: !isResistance && form.type === 'penalty' ? -Math.abs(form.bonus) : form.bonus,
        // The bonus type is meaningless for a resistance: it isn't a bonus/penalty to a check
        type: isResistance ? 'status' : form.type === 'untyped' ? 'penalty' : form.type,
        selector: form.selector,
        duration: duration !== undefined && !Number.isNaN(duration) ? duration : undefined,
        source: form.source.trim() || undefined,
        condition: isResistance ? undefined : (form.condition.trim() || undefined),
        ...(isResistance ? { resistanceType: form.resistanceType } : {}),
    };
}
