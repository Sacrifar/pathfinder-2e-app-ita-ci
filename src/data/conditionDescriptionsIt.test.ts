import { describe, expect, it } from 'vitest';
import conditionsIt from './i18n/conditions.it.json';
import { cleanDescriptionForDisplay } from './pf2e-loader';

/** The description as the conditions browser shows it, without tags. */
const shown = (html: string): string => cleanDescriptionForDisplay(html, 'it').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** A name printed twice in a row: an unlabelled @UUID link already shows the name of the condition it points to. */
const DOUBLED = /(?<!\p{L})((?:Non )?\p{Lu}\p{L}+) \1(?!\p{L})/u;

const descriptions = Object.entries(conditionsIt.descriptions as Record<string, string>);

describe('descrizioni italiane delle condizioni: nessun nome ripetuto', () => {
    it.each([
        ['Prone', 'j91X7x0XSomq8d60', 'Sei Impreparato e subisci'],
        ['Confused', 'yblD8fOR1J8rDwEQ', 'Sei Impreparato, non consideri'],
        ['Invisible', 'zJxUflt9np0q4yML', 'diventare Osservato mentre'],
    ])('%s: il nome della condizione collegata compare una volta', (_name, id, expected) => {
        const text = shown((conditionsIt.descriptions as Record<string, string>)[id]);
        expect(text).toContain(expected);
        expect(text).not.toMatch(DOUBLED);
    });

    it('nessuna delle descrizioni ripete un nome', () => {
        expect(descriptions.length).toBeGreaterThan(30);
        const doubled = descriptions.flatMap(([id, html]) => {
            const found = shown(html).match(DOUBLED);
            return found ? [`${id}: ${found[0]}`] : [];
        });
        expect(doubled).toEqual([]);
    });
});
