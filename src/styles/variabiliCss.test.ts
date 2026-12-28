/**
 * Un `var()` senza ripiego che punta a una variabile mai definita annulla l'intera dichiarazione (testo ereditato, sfondo
 * trasparente, bordo sparito) senza alcun errore. Qui ogni nome usato così in `src` (fogli di stile e stili in linea) deve
 * essere definito da qualche parte: dichiarazione CSS, `@property`, stile in linea o `setProperty`.
 * Non controlla l'ambito: una variabile definita su un selettore e usata fuori passa.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { stripComments } from '../utils/stripComments.testhelper';

const SRC = fileURLToPath(new URL('..', import.meta.url));
/** dati di gioco e codice Foundry non usati dall'interfaccia (tsconfig li esclude) */
const SALTA = new Set(['data/pf2e', 'data/generated', 'data/module', 'data/scripts', 'data/util']);

const senzaCommenti = (testo: string, file: string) => (/\.tsx?$/.test(file) ? stripComments(testo) : testo.replace(/\/\*[\s\S]*?\*\//g, ' '));

export const usiSenzaRipiego = (testo: string, file: string): string[] =>
    [...senzaCommenti(testo, file).matchAll(/var\(\s*(--[A-Za-z0-9_-]+)\s*\)/g)].map(m => m[1]);

export function definizioni(testo: string, file: string): string[] {
    const pulito = senzaCommenti(testo, file);
    const forme = /\.(css|html)$/.test(file)
        // dopo `{`, `;` o uno spazio: `.tasto--primario:hover` non è una dichiarazione
        ? [/(?<=^|[{;\s])(--[A-Za-z0-9_-]+)\s*:/gm, /@property\s+(--[A-Za-z0-9_-]+)/g]
        : [/['"`](--[A-Za-z0-9_-]+)['"`](?:\s+as\s+\w+)?\]?\s*:/g, /setProperty\(\s*['"`](--[A-Za-z0-9_-]+)/g];
    return forme.flatMap(forma => [...pulito.matchAll(forma)].map(m => m[1]));
}

function sorgenti(cartella = ''): string[] {
    return readdirSync(SRC + cartella, { withFileTypes: true }).flatMap(voce => {
        const percorso = cartella ? `${cartella}/${voce.name}` : voce.name;
        if (voce.isDirectory()) return SALTA.has(percorso) ? [] : sorgenti(percorso);
        return /\.(css|tsx?)$/.test(voce.name) && !/\.test\.tsx?$/.test(voce.name) ? [percorso] : [];
    });
}

describe('variabili CSS', () => {
    it('riconosce usi senza ripiego e definizioni', () => {
        expect(usiSenzaRipiego('a { color: var(--x); top: var(--y, 0); left: var(--z, var(--w)); /* var(--no) */ }', 'a.css'))
            .toEqual(['--x', '--w']);
        // nel codice «/*» in un commento di riga o in una stringa non apre un commento; nei CSS «//» non lo e'
        expect(usiSenzaRipiego("// src/data/** var(--no)\naccept('image/*'); color('var(--x)'); /* var(--no) */", 'a.tsx')).toEqual(['--x']);
        expect(usiSenzaRipiego('a { background: url(//x.it/a.png); color: var(--x); }', 'a.css')).toEqual(['--x']);
        expect(definizioni('.a--b:hover { --uno: 1px; } @property --due { syntax: "*"; }', 'a.css')).toEqual(['--uno', '--due']);
        expect(definizioni("style={{ '--tre': 1, ['--quattro' as string]: 2 }}; el.style.setProperty('--cinque', 'x')", 'a.tsx'))
            .toEqual(['--tre', '--quattro', '--cinque']);
    });

    it('ogni var() senza ripiego punta a una variabile definita', () => {
        const file = [...sorgenti(), '../index.html'];
        const testi = file.map(f => [f, readFileSync(SRC + f, 'utf8')] as const);
        const definite = new Set(testi.flatMap(([f, testo]) => definizioni(testo, f)));
        const usi = testi.flatMap(([f, testo]) => usiSenzaRipiego(testo, f).map(nome => [nome, f] as const));
        // la scansione vede davvero i file
        expect(definite.size).toBeGreaterThan(100);
        expect(usi.length).toBeGreaterThan(1000);
        const mancanti = [...new Set(usi.filter(([nome]) => !definite.has(nome)).map(([nome, f]) => `${nome} in ${f}`))].sort();
        expect(mancanti).toEqual([]);
    });
});
