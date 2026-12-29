/**
 * B534: localized duration of a library effect ("5 rounds" / "5 round"). `EffectDef.duration` keeps the raw
 * Foundry text `"<n> <unit>"` (units in the data: rounds, minutes, hours, days, encounter); the picker detail and
 * the active-effect card show it through this helper. Unknown text comes back unchanged (never an empty or wrong label).
 */

type Translate = (key: string) => string;

const UNIT_KEYS: Record<string, [one: string, other: string]> = {
    rounds: ['effects.duration.round', 'effects.duration.rounds'],
    minutes: ['effects.duration.minute', 'effects.duration.minutes'],
    hours: ['effects.duration.hour', 'effects.duration.hours'],
    days: ['effects.duration.day', 'effects.duration.days'],
};

export function formatEffectDuration(duration: string | undefined, t: Translate): string | undefined {
    if (!duration) return undefined;
    const match = /^(-?\d+)\s+([a-z-]+)$/i.exec(duration.trim());
    if (!match) return duration;
    const n = Number(match[1]);
    const unit = match[2].toLowerCase();
    // `0 turn-start`: 0 rounds with expiry turn-start (Bottle the Storm) = fino all'inizio del prossimo turno
    if (unit === 'turn-start') return t('effects.duration.nextTurnStart');
    if (unit === 'encounter') return t('effects.duration.encounter');
    if (unit === 'sustained') return t('effects.duration.sustained');
    const keys = UNIT_KEYS[unit] ?? UNIT_KEYS[`${unit}s`];
    if (!keys) return duration;
    // Foundry: value 0 in rounds = fino alla fine del turno (Agile Feet, Enduring Might…); -1 = nessun limite numerico (encounter)
    if (n === 0 && (unit === 'rounds' || unit === 'round')) return t('effects.duration.endOfTurn');
    if (n < 0) return t('effects.duration.encounter');
    return t(n === 1 ? keys[0] : keys[1]).replace('{n}', String(n));
}
