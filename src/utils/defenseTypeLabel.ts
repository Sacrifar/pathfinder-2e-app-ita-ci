/**
 * Localized text for the "type" of a resistance/weakness/immunity entry.
 *
 * Derived entries store an English slug or phrase ("fire", "physical", "inhaled poisons",
 * "spirit/void damage from haunt/spirit/undead", "damage from fire effects"). The phrases come from custom rules
 * (Foundry `type: custom` + label/definition) and are built in recalcDefenses.ts; the language is applied at display.
 */
import { localizeTrait, traitNameIt } from './traitLabel';
import type { DefenseEntrySource } from '../types';
import { getContentNameIt } from '../data/translations';

export function defenseSourceName(source: DefenseEntrySource, language: string): string {
    const { name, nameIt, kind } = source;
    if (language !== 'it') return name;
    if (nameIt) return nameIt;
    if (kind === 'feat' || kind === 'background' || kind === 'item') {
        return getContentNameIt(kind === 'item' ? 'equipment' : kind, name) ?? name;
    }
    return name;
}

type Translate = (key: string) => string;

/** i18n key suffix of a damage/immunity type ('all-damage' -> allDamage, 'Fire' -> fire, 'inhaled poisons' -> inhaledPoisons) */
export const defenseTypeKey = (type: string): string => type.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, c: string) => c.toUpperCase()).replace(/[^a-z0-9]+$/, '');

const lookup = (t: Translate, key: string): string | undefined => {
    const v = t(key);
    return v && v !== key ? v : undefined;
};

/** One token of a phrase ("fire", "undead", "bludgeoning"): damage type name, else trait name. */
function tokenLabel(token: string, t: Translate, language: string): string {
    const slug = token.trim().replace(/\s+/g, '-');
    return lookup(t, `damage.${defenseTypeKey(slug)}`) ?? localizeTrait(slug, language, t, true);
}

/** Token inside a phrase: lowercase ("Danni da effetti fuoco"), or the language's adjective form after "Danni" ("fisici"). */
const phraseToken = (tok: string, t: Translate, language: string, adjective: boolean): string => {
    if (adjective) {
        const adj = lookup(t, `defense.adj.${defenseTypeKey(tok.trim().replace(/\s+/g, '-'))}`);
        if (adj) return adj;
    }
    const label = tokenLabel(tok, t, language);
    // Untranslated multi-word text ("the creature whose blood you last harvested") would come back as a raw slug: keep it readable
    if (label.toLowerCase() === tok.trim().replace(/\s+/g, '-').toLowerCase() && /\s/.test(tok.trim())) return tok.trim();
    return label.toLocaleLowerCase(language);
};

const list = (text: string, t: Translate, language: string, adjective = false): string =>
    text.split('/').map(tok => phraseToken(tok, t, language, adjective)).join(adjective ? ` ${lookup(t, 'defense.adj.and') ?? 'e'} ` : ' / ');

/** The origins of the damage are creature or effect traits (`origin:trait:*`): in Italian the trait name wins over the damage name («spirito», not «spirituale») */
const originList = (text: string, t: Translate, language: string): string =>
    text.split('/').map(tok => {
        const trait = language === 'it' ? traitNameIt(tok.trim()) : undefined;
        return trait ? trait.toLocaleLowerCase(language) : phraseToken(tok, t, language, false);
    }).join(' / ');

const capFirst = (text: string, language: string): string => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);

const fill = (tpl: string, values: Record<string, string>): string =>
    tpl.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? '');

export function defenseExceptionsText(exceptions: string[] | undefined, t: Translate, language: string): string {
    if (!exceptions?.length) return '';
    return `(${t('defense.except')} ${exceptions.map(type => localizeDefenseType(type, t, language)).join(', ')})`;
}

/** Display text of a defense entry type; unknown phrases fall back to the stored text without dashes. */
export function localizeDefenseType(type: string, t: Translate, language: string, sourceName?: string): string {
    const key = defenseTypeKey(type);
    // Spellhearts share the short elemental type. Only Raging Resistance has the broader wording.
    if (sourceName === 'Raging Resistance') {
        const label = lookup(t, `defense.raging.${key}`);
        if (label) return label;
    }
    const direct = lookup(t, `damage.${key}`) ?? lookup(t, `defense.custom.${key}`);
    if (direct) return direct;

    const pattern = (name: string): string | undefined => lookup(t, `defense.pattern.${name}`);
    let m = /^damage from (.+) effects$/.exec(type);
    if (m && pattern('damageFromEffects')) return capFirst(fill(pattern('damageFromEffects')!, { x: list(m[1], t, language) }), language);
    m = /^weapon damage other than (.+)$/.exec(type);
    if (m && pattern('weaponOther')) return capFirst(fill(pattern('weaponOther')!, { x: list(m[1], t, language) }), language);
    m = /^all damage from (.+)$/.exec(type);
    if (m && pattern('damageFrom')) return capFirst(fill(pattern('damageFrom')!, { origins: originList(m[1], t, language) }), language);
    m = /^(.+?) damage from (.+)$/.exec(type);
    if (m && pattern('typedDamageFrom')) return capFirst(fill(pattern('typedDamageFrom')!, { types: list(m[1], t, language, true), origins: originList(m[2], t, language) }), language);
    m = /^damage from (.+)$/.exec(type);
    if (m && pattern('damageFrom')) return capFirst(fill(pattern('damageFrom')!, { origins: originList(m[1], t, language) }), language);
    m = /^(.+?) damage$/.exec(type);
    if (m && m[1] !== 'all' && pattern('typedDamage')) return capFirst(fill(pattern('typedDamage')!, { types: list(m[1], t, language, true) }), language);

    // A trait used as a type (the element "water" of an impulse junction): its Italian name, else the stored text
    if (language === 'it' && traitNameIt(type.trim())) return capFirst(localizeTrait(type.trim(), language, t, true), language);
    return type.replace(/-/g, ' ');
}

/**
 * «(double against non-magical: 4)» / «(doppia contro non magico: 4)»: the number of a resistance against the damage it is doubled for
 * (Foundry `doubleVs`). It depends on the damage taken, so the sheet writes it and never applies it. Empty without `doubleVs`.
 */
export function doubleVsText(entry: { value: number; doubleVs?: string[] }, t: Translate, language: string): string {
    if (!entry.doubleVs?.length) return '';
    const names = entry.doubleVs.map(type => localizeDefenseType(type, t, language).toLocaleLowerCase(language));
    return `(${lookup(t, 'defense.doubleVs') ?? 'double against'} ${names.join(', ')}: ${entry.value * 2})`;
}

/** «(deactivated by acid, fire)» / «(disattivata da acido, fuoco)»; empty when no type is given. */
export function regenerationDeactivatedText(deactivatedBy: string[] | undefined, t: Translate, language: string): string {
    if (!deactivatedBy?.length) return '';
    const names = deactivatedBy.map(type => localizeDefenseType(type, t, language).toLocaleLowerCase(language));
    return `(${lookup(t, 'defense.deactivatedBy') ?? 'deactivated by'} ${names.join(', ')})`;
}
