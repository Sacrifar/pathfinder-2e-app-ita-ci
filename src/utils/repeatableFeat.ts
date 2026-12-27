/** Modulo senza dipendenze a runtime: lo leggono sia il selettore dei talenti sia le regole sulle copie. */
import type { LoadedFeat } from '../data/pf2e-loader';

/**
 * The text must speak of taking the feat AGAIN. «Special you can take this feat only at 1st level» (Orc Sight) and «you can take
 * this dedication even if…» do not. The data leaves maxTakable out of a few feats that say it (Arcane Shroud, Holy Bloom).
 */
const REPEATABLE_TEXT = /(?:select|take|choose) this feat (?:more than once|multiple times|a second time|up to (?:two|three|four) times)|can be selected more than once|(?:selezionare|prendere) questo talento più volte|può essere selezionato più volte/;

/** A feat can be taken several times if Foundry's maxTakable says so (null = unlimited, >1), or the text says so. */
export function isRepeatableFeat(feat: Pick<LoadedFeat, 'maxTakable' | 'description'>): boolean {
    if (feat.maxTakable === null) return true;
    if (typeof feat.maxTakable === 'number' && feat.maxTakable > 1) return true;
    return REPEATABLE_TEXT.test((feat.description || '').toLowerCase().replace(/\s+/g, ' '));
}
