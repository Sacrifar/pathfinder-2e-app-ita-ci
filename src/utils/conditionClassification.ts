// Presentation only: these conditions grant protection, actions, or a favorable attitude.
// Observed and Indifferent are neutral; Fortunate is not a condition in the dataset.
const BENEFICIAL_CONDITIONS: ReadonlySet<string> = new Set([
    'concealed',
    'friendly',
    'helpful',
    'hidden',
    'invisible',
    'quickened',
    'undetected',
    'unnoticed',
]);

/** Classify a canonical condition slug, independently of IDs and translations. */
export function isBeneficialCondition(slug: string): boolean {
    return BENEFICIAL_CONDITIONS.has(slug);
}
