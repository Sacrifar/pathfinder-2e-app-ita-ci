import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { heritageDescriptionsIt } from '../data/heritageDescriptionsIt';
import { GLUED } from './regoleTestoIt';

/* Revisione di #312: una sostituzione aveva mangiato lo spazio dopo la parola («sonoroda un incantesimo», «sonoro,vitalità»,
 * «(sonoro)<em>…»). La guardia legge i file grezzi: quella del glossario toglie i tag e non li vedrebbe. */
const glued = (text: string) => GLUED.flatMap(pattern => [...text.matchAll(pattern)].map(m => text.slice(Math.max(0, m.index - 30), m.index + 40)));

describe('tipi di danno: nessuna parola incollata a lettere o tag', () => {
    it('riconosce i quattro casi della revisione e lascia stare le parole che iniziano uguale', () => {
        for (const bad of ['veleno, sonoro,vitalità, vuoto', 'fuoco o sonoroda un incantesimo', '<strong>Arrivo</strong> (sonoro)<em>Distruzione</em>', 'Partenza (sonoro)<em>Esplosione</em>']) expect(glued(bad), bad).not.toEqual([]);
        for (const good of ['un morso velenoso', 'per forzare la porta', 'la spiritualità del luogo', 'mentalmente stanco', 'danni da fuoco</p>', 'danni da fuoco<br />', '(sonoro) <em>Canto</em>', 'veleno, sonoro, vitalità']) expect(glued(good), good).toEqual([]);
    });

    it('nei testi italiani non ce ne sono', () => {
        const json = import.meta.glob<string>('../data/i18n/**/*.it.json', { query: '?raw', import: 'default', eager: true });
        const texts = import.meta.glob<string>('../data/i18n/creatures-*.json', { query: '?raw', import: 'default', eager: true });
        const sources = ['it.ts', '../data/translations.ts'].map(file => [file, readFileSync(resolve(__dirname, file), 'utf8')] as const);
        const heritageTexts = [['heritageDescriptionsIt', Object.values(heritageDescriptionsIt).join('\n')] as const];
        const files = [...Object.entries({ ...json, ...texts }), ...sources, ...heritageTexts];
        expect(files.length).toBeGreaterThan(8);
        expect(files.flatMap(([file, text]) => glued(text).map(snippet => `${file}: …${snippet}…`))).toEqual([]);
    });
});
