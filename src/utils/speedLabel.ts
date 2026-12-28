import { formatDistance } from './formatDistance';
import { localizeTrait } from './traitLabel';

export function hinderingSpeedLabel(penalty: number | undefined, language: string): string {
    return penalty ? `${localizeTrait('hindering', language)} ${signedModifierValue(penalty, ['all-speeds'], language)}` : '';
}

/** Movement types shown after the land Speed (header of the sheet, mobile Profile). */
export const OTHER_SPEED_TYPES = ['swim', 'climb', 'fly', 'burrow'] as const;
export type OtherSpeedType = typeof OTHER_SPEED_TYPES[number];

/**
 * Noun label of a movement type ("Fly" / "Volo"), the same one the situational panel uses for a Speed row.
 * Not `pets.speed.*`: those are lowercase nouns written for the companions' "Speed: 9 m, volo 9 m" line.
 */
export function speedTypeLabel(type: string, t: (key: string) => string): string {
    const key = `situational.speedType.${type}`;
    const v = t(key);
    return v === key ? type : v;
}

/** "Volo 9 m" / "Fly 30 ft": type label + distance in the UI language. */
export function formatTypedSpeed(type: string, feet: number, t: (key: string) => string, language: string): string {
    return `${speedTypeLabel(type, t)} ${formatDistance(feet, language)}`;
}

/**
 * Riga di un effetto che dà una Velocità (pannello situazionale, card dell'effetto): «Volo 9 m» / «Fly 30 ft»,
 * con un prefisso opzionale («Velocità Volo 9 m»). Senza valore resta solo l'etichetta del tipo: niente unità inventata.
 */
export function describeSpeedEffect(type: string, feet: number | undefined, t: (key: string) => string, language: string, opts: { prefix?: string } = {}): string {
    const body = feet === undefined ? speedTypeLabel(type, t) : formatTypedSpeed(type, feet, t, language);
    return opts.prefix ? `${opts.prefix} ${body}` : body;
}

/** Selectors of a Speed modifier (`speed`, `land-speed`, `all-speeds`, `fly-speed`…): their number is a distance, not a plain bonus. */
export const isSpeedSelector = (selector: string): boolean => /^(speed|all-speeds|[a-z]+-speed)$/.test(selector);

/**
 * Signed bonus of a modifier row: «+10» for an attack roll; for Speed selectors a distance in the UI language («+3 m» in Italian, «+10 ft»
 * in English), so the row does not show a bare number of feet next to the header that is in metres (SF2-QA1-B, B10).
 */
export function signedModifierValue(value: number, selectors: readonly string[], language: string): string {
    const sign = value >= 0 ? '+' : '-';
    if (selectors.length > 0 && selectors.every(isSpeedSelector)) return `${sign}${formatDistance(Math.abs(value), language)}`;
    return `${sign}${Math.abs(value)}`;
}

const SPEED_VERBS_IT: Record<OtherSpeedType, string> = { swim: 'nuotare', climb: 'scalare', fly: 'volare', burrow: 'scavare' };

/** Land Speed then each other movement Speed the character has: "9 m, volare 9 m". */
export function formatSpeedLine(landFeet: number, others: Partial<Record<OtherSpeedType, number>> | undefined, t: (key: string) => string, language: string): string {
    return [
        formatDistance(landFeet, language),
        ...OTHER_SPEED_TYPES.filter(kind => others?.[kind]).map(kind =>
            `${language === 'it' ? SPEED_VERBS_IT[kind] : t(`pets.speed.${kind}`)} ${formatDistance(others![kind] as number, language)}`),
    ].join(', ');
}
