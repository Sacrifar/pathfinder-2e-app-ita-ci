import { pluralForm } from './gmEnclibLabels';

/** 10 round = 1 minuto (regola base): dai 10 round in su la durata si mostra in minuti, sotto resta in round */
export const ROUNDS_PER_MINUTE = 10;

/**
 * Etichetta di durata di un'offerta agli alleati (F7 N3). `baseKey` e' `situational.offerDuration` o `situational.offerRoundsLeft`:
 * servono le chiavi `baseKey.one/.other` (round) e `baseKeyMinutes.one/.other` (minuti), con `{count}`.
 * Un numero di round non multiplo di 10 si mostra in minuti con un decimale (63 round = 6,3 minuti; separatore secondo la lingua).
 */
export function allyDurationLabel(t: (key: string) => string, baseKey: string, rounds: number, language: string = 'en'): string {
    if (rounds < ROUNDS_PER_MINUTE) return t(`${baseKey}.${pluralForm(rounds)}`).replace('{count}', String(rounds));
    const minutes = Math.floor((rounds * 10) / ROUNDS_PER_MINUTE) / 10;
    const text = String(minutes).replace('.', language === 'it' ? ',' : '.');
    return t(`${baseKey}Minutes.${pluralForm(minutes)}`).replace('{count}', text);
}
