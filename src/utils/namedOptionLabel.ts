import { ancestryTranslations, getContentNameIt, heritageTranslations } from '../data/translations';
import type { FeatChoiceOption } from './featChoiceParsing';

/**
 * Text of an option whose label is the English name of a weapon, heritage or ancestry (`nameKind`): the Italian name of the data in the
 * Italian sheet. A weapon category written after the name («… (martial)») follows the sheet's words («… (marziale)»).
 */
export function namedOptionLabel(option: FeatChoiceOption, language: string, t: (key: string) => string): string {
    if (language !== 'it' || !option.nameKind) return option.label;
    const category = /^(.*) \((simple|martial|advanced)\)$/.exec(option.label);
    const name = category ? category[1] : option.label;
    const italian = option.nameKind === 'equipment' ? getContentNameIt('equipment', name)
        : (option.nameKind === 'heritage' ? heritageTranslations : ancestryTranslations)[name]?.nameIt;
    return `${italian ?? name}${category ? ` (${t(`weaponProficiency.${category[2]}`).toLowerCase()})` : ''}`;
}
