/**
 * QA n242 FL5: le pergamene dicono «Pergamena di Incantesimo di N° rango», tutte con «rango» minuscolo (prima 2°-9° avevano
 * «Rango» e 1° e 10° no, nello stesso elenco di Sfoglia).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const names = (JSON.parse(readFileSync(resolve(__dirname, 'equipment.it.json'), 'utf8')) as { names: Record<string, string> }).names;

describe('nomi italiani delle pergamene', () => {
    it('«di N° rango» minuscolo per tutti i ranghi', () => {
        const scrolls = Object.entries(names).filter(([en]) => /^Scroll of \d+(?:st|nd|rd|th)-rank Spell$/.test(en));
        expect(scrolls).toHaveLength(10);
        for (const [en, it] of scrolls) expect(it, en).toMatch(/^Pergamena di Incantesimo di \d+° rango$/);
    });
});
