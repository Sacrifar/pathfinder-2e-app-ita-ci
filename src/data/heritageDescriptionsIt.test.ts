import { describe, expect, it } from 'vitest';
import { getHeritages } from './pf2e-loader';
import { isCustomId } from '../utils/customPack';
import { heritages } from './index';
import { heritageDescriptionSources, heritageDescriptionsIt } from './heritageDescriptionsIt';

/** Eredità di gioco volutamente senza descrizione italiana: nome inglese -> motivo. Idealmente vuota. */
const EXCEPTIONS: Record<string, string> = {};

const gameHeritages = () => getHeritages().filter(h => !isCustomId(h.id));

describe('descrizioni italiane delle eredità', () => {
    it('ogni eredità del gioco ha una descrizione italiana', () => {
        const names = gameHeritages().map(h => h.name);
        expect(names.length).toBeGreaterThan(300);
        expect(names.filter(n => !heritageDescriptionsIt[n]?.trim() && !(n in EXCEPTIONS))).toEqual([]);
    });

    it('nessuna voce senza la sua eredità e nessuna eccezione superflua', () => {
        const names = new Set(gameHeritages().map(h => h.name));
        expect(Object.keys(heritageDescriptionsIt).filter(n => !names.has(n))).toEqual([]);
        expect(Object.keys(EXCEPTIONS).filter(n => !names.has(n) || heritageDescriptionsIt[n])).toEqual([]);
        for (const reason of Object.values(EXCEPTIONS)) expect(reason.length).toBeGreaterThan(10);
    });

    it('nessun nome sta in due delle tabelle che compongono l’elenco', () => {
        const names = heritageDescriptionSources.flatMap(table => Object.keys(table));
        expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
        expect(names.length).toBe(Object.keys(heritageDescriptionsIt).length);
    });

    // La descrizione si mostra dentro un solo <p>: testo semplice su una riga, senza markup né annotazioni Foundry
    it('è testo semplice su una riga', () => {
        const bad = Object.entries(heritageDescriptionsIt)
            .filter(([, text]) => /[\r\n\t]|<[a-z/]|@[A-Z][a-z]+\[|\[\[|⟦|⟧| {2}|^\s|\s$/.test(text))
            .map(([name]) => name);
        expect(bad).toEqual([]);
    });

    it('nell’app le distanze sono in metri', () => {
        // `heritages` si riempie al caricamento dei dati: vuoto, il controllo passerebbe a vuoto
        expect(heritages.length).toBeGreaterThan(300);
        const bad = heritages.filter(h => /\d[-\s]*(?:ft|feet|foot|piedi)\b/i.test(h.descriptionIt ?? '')).map(h => h.name);
        expect(bad).toEqual([]);
    });
});
