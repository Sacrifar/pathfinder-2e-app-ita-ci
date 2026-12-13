/**
 * The English text behind a UI key, only to order a choice menu the way its English list is ordered. The English dictionary is not
 * imported here: it would go back into the startup chunk (i18n/dictionaries.ts). For almost every option the last part of the key is
 * the word (`traditions.arcane`, `damage.cold`, `situational.degree.criticalFailure`); the few whose English differs are listed.
 */
const DIFFERENT: Record<string, string> = {
    'featChoice.noneOption': 'None',
    'designated.none': 'No weapon designated',
    'runesmith.tattooNone': 'None',
    'ability.str': 'Strength',
    'ability.dex': 'Dexterity',
    'ability.con': 'Constitution',
    'ability.int': 'Intelligence',
    'ability.wis': 'Wisdom',
    'ability.cha': 'Charisma',
};

export function englishOptionText(key: string): string {
    return DIFFERENT[key] ?? key.slice(key.lastIndexOf('.') + 1).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ');
}
