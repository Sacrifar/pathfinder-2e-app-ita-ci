import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** B603: i testi italiani di incantesimi e talenti non lasciano «piede cubo»/«piedi cubi» (si dice «cubo di 30 cm di lato»). */
const PIEDE_CUBO = /piedi?\s+cubic?[io]|piedi?\s+cubo/i;

function carica(nome: 'spells' | 'feats'): unknown {
    return JSON.parse(readFileSync(`src/data/i18n/${nome}.it.json`, 'utf8'));
}

function trovaPiediCubi(o: unknown, percorso: string, trovati: string[]): string[] {
    if (typeof o === 'string') {
        if (PIEDE_CUBO.test(o)) trovati.push(percorso);
    } else if (o && typeof o === 'object') {
        for (const [k, v] of Object.entries(o)) trovaPiediCubi(v, `${percorso}/${k}`, trovati);
    }
    return trovati;
}

describe('testi IT: nessun piede cubo', () => {
    it.each(['spells', 'feats'] as const)('%s.it.json non dice piede cubo / piedi cubi / piede cubico', (nome) => {
        expect(trovaPiediCubi(carica(nome), nome, [])).toEqual([]);
    });

    it('Approximate (Area), Cleanse Cuisine (Intensificato), Putrefy Food and Drink e Purificare l\'Elemento usano il cubo di 30 cm', () => {
        const spells = carica('spells') as { descriptions: Record<string, string> };
        expect(spells.descriptions['EqdSKqr8Qj5TUhMR']).toContain('<strong>Area</strong> 1 cubo di 30 cm per lato');
        expect(spells.descriptions['qXTB7Ec9yYh5JPPV']).toContain('Aggiungi un altro cubo di 30 cm di lato all\'area');
        expect(spells.descriptions['CxpFy4HJHf4ACbxF']).toContain('Un cubo di liquido di 30 cm di lato corrisponde a circa 28 L');
        const feats = JSON.stringify(carica('feats'));
        // decisione 2026-12-06 (unità metriche): il volume di un cubo di 30 cm di lato è 27-28 litri (non «8 galloni» né 8 × 4 L)
        expect(feats).toContain('(Un cubo di liquido di 30 cm di lato equivale a circa 28 L.)');
    });
});
