import { getFeatById } from '../data/pf2e-loader';
import { foundryChoiceLabel } from './featChoiceLabels';
import { inShownOrder } from './planOptionOrder';
import { englishOptionText } from './englishOptionText';
import type { OriginChoiceOption } from './originGrants';

/** The options of an origin choice as the window lists them: in Italian, by the shown name when the English list is alphabetical */
export function originOptionList(
    choice: { options: OriginChoiceOption[]; prompt?: string },
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
): Array<{ value: string; label: string }> {
    const shown = choice.options.map(o => ({ value: o.value, label: originOptionLabel(o, language, t, getName, choice.prompt) }));
    const english = language !== 'it' ? [] : choice.options.map(o => originOptionLabel(o, 'en', englishOptionText, entity => entity.name, choice.prompt));
    return inShownOrder(shown, english, language);
}

/**
 * Option text for a heritage/background ChoiceSet option: its label, plus the granted feat's name («Artigianato (Riparazione
 * Veloce)»). Shared by the choice window and, for the { feat, skill } options, by the build plan.
 */
export function originOptionLabel(
    option: OriginChoiceOption,
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
    prompt?: string,
): string {
    const feat = option.featId ? getFeatById(option.featId) : undefined;
    const featName = feat ? getName(feat) : '';
    const isFeatName = feat && option.label === feat.name;
    const base = isFeatName ? '' : foundryChoiceLabel(option.label, language, t, getName, prompt);
    if (base && featName) return `${base} (${featName})`;
    return base || featName || option.value;
}
