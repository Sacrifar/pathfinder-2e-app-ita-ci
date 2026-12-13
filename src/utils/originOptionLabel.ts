import { getFeatById } from '../data/pf2e-loader';
import { foundryChoiceLabel } from './featChoiceLabels';
import type { OriginChoiceOption } from './originGrants';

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
