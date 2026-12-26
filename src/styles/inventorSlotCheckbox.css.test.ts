/**
 * QA n264: a 375 in italiano le caselle «Forma a torretta» e «Forma a muro» della finestra dell'Inventore stavano su una riga sopra il loro testo. La riga va a capo
 * (`flex-wrap`, per i menu sotto l'etichetta) e il testo di una casella, lungo quanto la frase intera, non ci stava accanto. Il layout non si misura in happy-dom:
 * qui le dichiarazioni, che non dipendono dalla lunghezza del testo.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/inventor-modal.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const declarations = (selector: string): string => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(m => m[1].split(',').some(s => s.trim() === selector)).map(m => m[2]).join(';');

describe('Inventore: casella e testo sulla stessa riga', () => {
    it('il testo dopo una casella prende lo spazio che resta e va a capo accanto a lei', () => {
        const body = declarations(':where(.inventor-modal-content) .inventor-mod-slot > input[type="checkbox"] + .inventor-mod-slot-label');
        expect(body).toMatch(/(^|;)\s*flex\s*:\s*1\s*(;|$)/);
        expect(body).toMatch(/(^|;)\s*min-width\s*:\s*0\s*(;|$)/);
    });
});
