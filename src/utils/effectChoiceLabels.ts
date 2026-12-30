import type { EffectChoice, EffectChoiceOption } from '../data/effectLibrary';
import { formatDistance } from './formatDistance';
import { localizeTrait, traitNameIt } from './traitLabel';
import { getContentNameIt } from '../data/translations';
import { skills } from '../data/skills';
import type { ContentCategory } from '../data/i18n';
import { inShownOrder } from './planOptionOrder';
import { englishOptionText } from './englishOptionText';

type T = (key: string) => string;

/** Choice flags whose numeric options are bonuses/penalties (shown signed) */
const SIGNED_CHOICE_FLAGS = new Set(['aidBonus', 'bonus', 'spellEffectDancingShield']);

/** Choice flags whose numeric options are a Speed penalty in feet (shown with the unit: "-5 ft" / "-1,5 m") */
const SPEED_CHOICE_FLAGS = new Set(['speedPenalty', 'clingingIce', 'penalty']);

/** Foundry option labels that name a degree of success (the options of a ChoiceSet whose prompt is "degree of success") */
const DEGREE_LABELS: Record<string, string> = {
    'PF2E.Check.Result.Degree.Check.criticalSuccess': 'criticalSuccess',
    'PF2E.Check.Result.Degree.Check.success': 'success',
    'PF2E.Check.Result.Degree.Check.failure': 'failure',
    'PF2E.Check.Result.Degree.Check.criticalFailure': 'criticalFailure',
};

/** Label of the select of a choice. Flags made from a roll option are kebab-case ('actions-used'): the dictionary keys are camelCase. */
export function effectChoiceTitle(c: EffectChoice, t: T): string {
    if (c.weapon) return t(c.weapon.shields ? 'effects.choiceLabel.weaponOrShield' : c.weapon.strikesOnly ? 'effects.choiceLabel.strikePick' : 'effects.choiceLabel.weaponPick');
    const key = `effects.choiceLabel.${c.flag.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())}`;
    const v = t(key);
    if (v !== key) return v;
    // The versions of one item (a spellheart's grades), offered by name
    if (c.options.length > 0 && c.options.every(o => o.value.startsWith('Compendium.pf2e.equipment-srd.'))) return t('effects.choiceLabel.itemVersion');
    return t('effects.choose');
}

function degreeOf(option: EffectChoiceOption, t: T): string | undefined {
    const slug = option.label ? DEGREE_LABELS[option.label] : undefined;
    return slug ? t(`situational.degree.${slug}`) : undefined;
}

/** Foundry compendium pack of a `Compendium.pf2e.<pack>.Item.<Name>` reference → content category of the translation files */
const PACK_CATEGORY: Record<string, ContentCategory> = {
    'equipment-srd': 'equipment',
    'spells-srd': 'spell',
    'feats-srd': 'feat',
    'actionspf2e': 'action',
    'conditionitems': 'condition',
};

/** `Compendium.pf2e.equipment-srd.Item.Weapon Potency (+1)` → the item name, in Italian when the language is Italian and a translation exists */
function compendiumName(value: string, language: string): string | undefined {
    const m = /^Compendium\.pf2e\.([\w-]+)\.Item\.(.+)$/.exec(value);
    if (!m) return undefined;
    const name = m[2];
    const category = PACK_CATEGORY[m[1]];
    return (language === 'it' && category ? getContentNameIt(category, name) : undefined) ?? name;
}

/** The option's value as text, without the degree of success */
function valueText(c: EffectChoice, value: string, t: T, language: string): string {
    const referenced = compendiumName(value, language);
    if (referenced) return referenced;
    if (/^-?\d+$/.test(value)) {
        if (SPEED_CHOICE_FLAGS.has(c.flag)) return formatDistance(Number(value), language);
        if (SIGNED_CHOICE_FLAGS.has(c.flag)) return Number(value) > 0 ? `+${value}` : value;
    }
    for (const key of [`effects.choiceValue.${value}`, `damage.${value}`, `saves.${value}`]) {
        const v = t(key);
        if (v !== key) return v;
    }
    // L'abilità in cui il Mutageno Cognitivo ti addestra (errataSystem): i nomi delle abilità della scheda
    if (c.flag === 'mutagen-skill') {
        // `mutagen-lore`: la riga «Sapienza» che dà il mutageno
        const skill = skills.find(s => s.id === (value === 'mutagen-lore' ? 'lore' : value));
        if (skill) return language === 'it' ? skill.nameIt || skill.name : skill.name;
    }
    // Valore che è un tratto (Giuramento del Difensore, Aura di Fede): etichetta dei tratti; in inglese il nome con l'iniziale maiuscola
    if (c.flag === 'trait' || (language === 'it' && traitNameIt(value))) return localizeTrait(value, language, t, true);
    return value;
}

/**
 * Options of the select, labelled for the sheet's language. An option that stands for a degree of success says which one
 * ("Failure: -1", "Critical failure: -2"), so the player is not left with a bare number. Options with the same value
 * (Tempest Touch: -10 on a failure and on a critical failure) are one entry, since the pick stores only the value.
 */
export function effectChoiceOptions(c: EffectChoice, t: T, language: string): Array<{ value: string; label: string }> {
    const shown = listedEffectChoiceOptions(c, t, language);
    if (language !== 'it') return shown;
    const english = new Map(listedEffectChoiceOptions(c, englishOptionText, 'en').map(o => [o.value, o.label]));
    return inShownOrder(shown, shown.map(o => english.get(o.value) ?? o.value), language);
}

/** The options in the order of the data */
function listedEffectChoiceOptions(c: EffectChoice, t: T, language: string): Array<{ value: string; label: string }> {
    // A weapon pick: the options carry the name of the inventory object (weaponChoiceEffects.ts `withWeaponOptions`)
    if (c.weapon) return c.options.map(o => ({ value: o.value, label: o.label ?? o.value }));
    const out: Array<{ value: string; degrees: string[]; text: string }> = [];
    for (const o of c.options) {
        const degree = degreeOf(o, t);
        const text = c.flag === 'followTheExpertSkill' && o.value.startsWith('skill-') && o.label
            ? o.label : valueText(c, o.value, t, language);
        const same = out.find(e => e.value === o.value);
        if (same) { if (degree) same.degrees.push(degree); } else out.push({ value: o.value, degrees: degree ? [degree] : [], text });
    }
    return out.map(e => {
        const degree = e.degrees.join(' / ');
        // A degree that is the value itself (Wish-Twisted Form: failure / critical failure) is shown once
        const valueIsDegree = /^(?:critical-)?(?:success|failure)$/.test(e.value);
        const label = !degree ? e.text : valueIsDegree ? degree : `${degree}: ${e.text}`;
        return { value: e.value, label };
    });
}
