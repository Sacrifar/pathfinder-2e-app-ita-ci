import { describe, it, expect } from 'vitest';
import * as translations from '../data/translations';
import { loadNamesByCategory } from './glossarioLib';

/**
 * QA n245: nei nomi italiani le preposizioni articolate a metà nome vanno in minuscolo
 * («Furia alle Strette», «Più della Somma», «Capriola dei Rattoidi»), come nel resto del glossario.
 * Il caso trovato era «Furia Alle Strette» (Cornered Fury).
 *
 * Fonti scansionate: le mappe di nomi di `translations.ts` (che vincono sui file bulk) e le sezioni
 * `names` di tutti i `*.it.json`. Le descrizioni restano fuori: lì una maiuscola dopo un'etichetta
 * («Effetto Dalla superficie…») è l'inizio di una frase, non un nome.
 *
 * «Dei» non è nell'elenco: può essere il plurale di dio («Antichi Dei»). La preposizione in testa
 * al nome («Nel Fulmine, la Vita», «Sui Carboni Ardenti») è maiuscola per regola e non è controllata.
 */
const PREPOSIZIONE_MAIUSCOLA_A_META =
    /\s(?:(?:Al|Allo|Alla|Alle|Agli|Ai|Dal|Dallo|Dalla|Dalle|Dai|Dagli|Del|Dello|Della|Delle|Degli|Nel|Nello|Nella|Nelle|Nei|Negli|Sul|Sullo|Sulla|Sulle|Sui|Sugli)\s|(?:All|Dall|Dell|Nell|Sull)['’])/;

function hasCapitalArticulatedPreposition(name: string): boolean {
    return PREPOSIZIONE_MAIUSCOLA_A_META.test(name);
}

function collectTranslationNames(): Array<[string, string]> {
    const out: Array<[string, string]> = [];
    for (const [exportName, value] of Object.entries(translations)) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        for (const [en, entry] of Object.entries(value as Record<string, unknown>)) {
            if (typeof entry === 'string') out.push([`translations.ts ${exportName} | ${en}`, entry]);
            else if (entry && typeof entry === 'object' && typeof (entry as { nameIt?: unknown }).nameIt === 'string') {
                out.push([`translations.ts ${exportName} | ${en}`, (entry as { nameIt: string }).nameIt]);
            }
        }
    }
    return out;
}

function collectJsonNames(): Array<[string, string]> {
    const out: Array<[string, string]> = [];
    for (const [category, names] of Object.entries(loadNamesByCategory())) {
        for (const [en, it] of Object.entries(names)) if (typeof it === 'string') out.push([`${category}.it.json | ${en}`, it]);
    }
    return out;
}

describe('preposizioni articolate nei nomi italiani (QA n245)', () => {
    it('la regola riconosce le forme sbagliate e lascia stare quelle giuste', () => {
        expect(hasCapitalArticulatedPreposition('Furia Alle Strette')).toBe(true);
        expect(hasCapitalArticulatedPreposition('Rifugio Nelle Nuvole')).toBe(true);
        expect(hasCapitalArticulatedPreposition('Capriola Alle Spalle (Spadaccino)')).toBe(true);
        expect(hasCapitalArticulatedPreposition("Rifugio Dell'Ombra")).toBe(true);
        expect(hasCapitalArticulatedPreposition('Furia alle Strette')).toBe(false);
        expect(hasCapitalArticulatedPreposition('Capriola dei Rattoidi')).toBe(false);
        expect(hasCapitalArticulatedPreposition('Nel Fulmine, la Vita')).toBe(false);
        expect(hasCapitalArticulatedPreposition('Sui Carboni Ardenti')).toBe(false);
        expect(hasCapitalArticulatedPreposition('Antichi Dei')).toBe(false);
    });

    it('nessun nome italiano ha una preposizione articolata maiuscola a metà nome', () => {
        const offenders = [...collectTranslationNames(), ...collectJsonNames()]
            .filter(([, it]) => hasCapitalArticulatedPreposition(it))
            .map(([where, it]) => `${where} -> ${it}`);
        expect(offenders).toEqual([]);
    });
});
