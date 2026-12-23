import { localizeTrait, traitNameIt } from './traitLabel';
import { defenseTypeKey } from './defenseTypeLabel';
import { conditionNameTranslations } from '../data/translations';

const titleCase = (slug: string) => slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

/** One resistance / weakness / immunity type: a damage type ("slashing"), a tradition or other trait ("arcane"), else prettified. */
function singleTypeText(type: string, t: (key: string) => string, language: string): string {
    const slug = type.toLowerCase();
    const key = `damage.${slug}`;
    const v = t(key);
    if (v !== key) return v;
    // Multi-word slug ("all-damage" -> damage.allDamage): same key convention as the defense types
    const camelKey = `damage.${defenseTypeKey(slug)}`;
    const camel = t(camelKey);
    if (camel !== camelKey) return camel;
    // Same texts as the defense blocks of the sheet ("Crystal hazards", "Haunts / spirits")
    const defenseKey = `defense.custom.${defenseTypeKey(slug)}`;
    const defense = t(defenseKey);
    if (defense !== defenseKey) return defense;
    // Immunity to a condition ("immobilized", "unconscious")
    const condition = language === 'it' ? conditionNameTranslations[slug] : undefined;
    if (condition) return condition;
    // Custom resistance text from the rule label ("spell damage", Arcane Cascade)
    const customKey = `situational.customType.${slug.replace(/\s+/g, '-')}`;
    const custom = t(customKey);
    if (custom !== customKey) return custom;
    return language === 'it' && traitNameIt(slug) ? localizeTrait(slug, language, t, true) : titleCase(type);
}

/**
 * Type text of a situational resistance / weakness / immunity. A rule with several types arrives joined
 * by ", " ("air, electricity": Kinetic aura junction of the air gate): each one is translated on its own.
 */
export function situationalTypeText(type: string, t: (key: string) => string, language: string): string {
    return type.split(',').map(part => part.trim()).filter(Boolean).map(part => singleTypeText(part, t, language)).join(', ');
}
