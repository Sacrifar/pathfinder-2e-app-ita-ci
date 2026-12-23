/**
 * QA giro D (N7): le righe di riepilogo del selettore delle evocazioni dicevano «…e altre 1 creature» e «…and 1 more creatures».
 * Con una sola creatura il testo è al singolare, in italiano e in inglese.
 */
import { describe, expect, it } from 'vitest';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { lockedSummaryText } from './summonPickerLogic';

const tOf = (d: Record<string, string>) => (k: string) => d[k] ?? k;
const tIt = tOf(italian as Record<string, string>);
const tEn = tOf(en as Record<string, string>);

describe('N7: riepilogo delle creature non evocabili al singolare', () => {
    it('italiano: una creatura = «un\'altra creatura», più creature = «altre N creature»', () => {
        expect(lockedSummaryText(tIt, 'more', 1)).toBe('…e un\'altra creatura non ancora evocabile (serve un rango più alto dell\'incantesimo)');
        expect(lockedSummaryText(tIt, 'tooHigh', 1)).toBe('…e un\'altra creatura con livello troppo alto per questo incantesimo');
        expect(lockedSummaryText(tIt, 'more', 331)).toBe('…e altre 331 creature non ancora evocabili (serve un rango più alto dell\'incantesimo)');
        expect(lockedSummaryText(tIt, 'tooHigh', 4)).toBe('…e altre 4 creature con livello troppo alto per questo incantesimo');
    });
    it('inglese: «one more creature» (singolare, senza segnaposto come l\'italiano) e «N more creatures»', () => {
        expect(lockedSummaryText(tEn, 'more', 1)).toBe('…and one more creature you cannot summon yet (a higher spell rank is needed)');
        expect(lockedSummaryText(tEn, 'tooHigh', 1)).toBe('…and one more creature whose level is too high for this spell');
        expect(lockedSummaryText(tEn, 'more', 57)).toBe('…and 57 more creatures you cannot summon yet (a higher spell rank is needed)');
    });
});
