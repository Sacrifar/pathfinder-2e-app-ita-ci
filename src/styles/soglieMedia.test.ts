/**
 * Guardia sulle soglie di larghezza (QA: zoom di sistema non intero, viewport di 1023,2 px con DPR 1,25).
 * Con `max-width: 1023px` accanto a `min-width: 1024px` una larghezza frazionaria non prende nessuna delle due regole:
 * la pagina resta a metà fra i due layout. Con `max-width: 768px` accanto a `min-width: 768px` a 768 px valgono tutte e due.
 * Sotto una soglia N si scrive sempre `max-width: (N − 0,02)px` (come Bootstrap: 767.98, 1023.98) e da N in su
 * `min-width: Npx`. Vale per `@media`/`@container` nei CSS e per le query scritte nel codice.
 */
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stripComments } from '../utils/stripComments.testhelper';

interface Soglia { bound: 'max' | 'min'; px: number; file: string; selettori: string[] }

/** Le soglie del layout dell'app (telefono/desktop e colonna stretta): qui una sovrapposizione vale anche fra file diversi. */
const SOGLIE_LAYOUT = [768, 1024];

/** `src/data` è fatto di dati e codice Foundry importati: lì non ci sono soglie dell'app. */
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return path === 'src/data' ? [] : files(path);
    return /\.(css|tsx?)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
});

/** I selettori dentro il blocco che si apre dopo `from` (graffe bilanciate); vuoto per una query scritta nel codice. */
const selettoriDelBlocco = (source: string, from: number): string[] => {
    const open = source.indexOf('{', from);
    let end = open + 1;
    for (let depth = 1; end < source.length && depth > 0; end++) depth += source[end] === '{' ? 1 : source[end] === '}' ? -1 : 0;
    return [...source.slice(open + 1, end - 1).matchAll(/([^{}]+)\{/g)]
        .flatMap(m => m[1].split(/,(?![^(]*\))/).map(s => s.trim()));
};

/** Solo le condizioni fra parentesi: `max-width: 320px;` è una proprietà, non una soglia. */
const soglie = (source: string, file: string): Soglia[] => {
    const bare = file.endsWith('.css') ? source.replace(/\/\*[\s\S]*?\*\//g, '') : stripComments(source);
    return [...bare.matchAll(/\(\s*(max|min)-width\s*:\s*([\d.]+)px\s*\)/g)].map(m => ({
        bound: m[1] as Soglia['bound'], px: Number(m[2]), file,
        selettori: file.endsWith('.css') ? selettoriDelBlocco(bare, m.index) : [],
    }));
};

/** Le max-width che lasciano scoperte le larghezze frazionarie subito sotto una min-width. */
const buchi = (all: Soglia[]): string[] => {
    const mins = new Set(all.filter(s => s.bound === 'min').map(s => s.px));
    return all.filter(s => s.bound === 'max').flatMap(max => [...mins]
        // 0,02 px è lo scarto ammesso (il margine di 1e-6 copre l'arrotondamento dei decimali)
        .filter(min => max.px < min && min - max.px <= 1 && min - max.px > 0.02 + 1e-6)
        .map(min => `${max.file}: max-width ${max.px}px accanto a min-width ${min}px, scrivi max-width: ${(min - 0.02).toFixed(2)}px`));
};

/** `max-width: N` e `min-width: N` che a N px valgono insieme: sulle soglie del layout, nello stesso file o sugli stessi selettori. */
const sovrapposizioni = (all: Soglia[]): string[] => [...new Set(all.filter(s => s.bound === 'max').flatMap(max => all
    .filter(min => min.bound === 'min' && min.px === max.px
        && (SOGLIE_LAYOUT.includes(max.px) || min.file === max.file || min.selettori.some(s => max.selettori.includes(s))))
    .map(() => `${max.file}: max-width ${max.px}px si sovrappone a min-width ${max.px}px, scrivi max-width: ${(max.px - 0.02).toFixed(2)}px`)))];

const tutte = files('src').flatMap(file => soglie(readFileSync(file, 'utf8'), file));
const diProva = (fogli: Record<string, string>) => Object.entries(fogli).flatMap(([file, css]) => soglie(css, file));

describe('soglie di larghezza', () => {
    it('riconosce il buco e non lo scambia con una proprietà', () => {
        const prova = (css: string) => buchi(diProva({ 'x.css': css }));
        expect(prova('@media (max-width: 1023px) {} @media (min-width: 1024px) {}')).toHaveLength(1);
        expect(prova('@media (max-width: 767.5px) {} @media (min-width: 768px) {}')).toHaveLength(1);
        expect(prova('@media (max-width: 1023.98px) {} @media (min-width: 1024px) {}')).toHaveLength(0);
        expect(prova('.a { max-width: 1023px; } @media (min-width: 1024px) {}')).toHaveLength(0);
        // nel codice «/*» in un commento di riga non apre un commento: la query dopo si vede
        expect(soglie("// src/data/**\nmatchMedia('(max-width: 1023px)');\n/* (min-width: 9px) */", 'x.ts').map(s => s.px)).toEqual([1023]);
        // la scansione vede davvero l'app, CSS e query nel codice
        expect(tutte.length).toBeGreaterThan(150);
        expect(tutte.some(s => s.file.endsWith('.tsx'))).toBe(true);
        expect(tutte.some(s => s.selettori.includes('.desktop-layout'))).toBe(true);
    });

    it('riconosce la sovrapposizione: soglie del layout, stesso file o stesso selettore', () => {
        const max = (px: number, sel: string) => `@media (max-width: ${px}px) { ${sel} { x: 1; } }`;
        const min = (px: number, sel: string) => `@media (min-width: ${px}px) { ${sel} { x: 2; } }`;
        expect(sovrapposizioni(diProva({ 'a.css': max(768, '.a'), 'b.css': min(768, '.b') }))).toHaveLength(1);
        expect(sovrapposizioni(diProva({ 'a.css': max(1100, '.a') + min(1100, '.b') }))).toHaveLength(1);
        expect(sovrapposizioni(diProva({ 'a.css': max(1100, '.x, .a'), 'b.css': min(1100, '.a') }))).toHaveLength(1);
        expect(sovrapposizioni(diProva({ 'a.css': max(1100, '.a'), 'b.css': min(1100, '.b') }))).toHaveLength(0);
        expect(sovrapposizioni(diProva({ 'a.css': max(767.98, '.a') + min(768, '.a') }))).toHaveLength(0);
    });

    it('nessuna larghezza frazionaria resta fra una max-width e una min-width', () => {
        expect(buchi(tutte)).toEqual([]);
    });

    it('nessuna larghezza prende insieme la regola sotto e quella sopra la soglia', () => {
        expect(sovrapposizioni(tutte)).toEqual([]);
    });
});
