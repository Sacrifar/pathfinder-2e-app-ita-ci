import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { effectExtraNote } from './errataSystem';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

// EFFECT_EXTRA_NOTES non è esportata: i nomi si ricavano dal sorgente (righe `'Nome': { key: ...`), così una nota nuova
// è controllata senza toccare il test; il valore si legge con effectExtraNote(name).
const SRC = readFileSync(resolve(__dirname, 'errataSystem.ts'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('const EFFECT_EXTRA_NOTES'), SRC.indexOf('export function effectExtraNote'));
const NAMES = [...BLOCK.matchAll(/^\s*'([^']+)':\s*\{\s*key:/gm)].map(m => m[1]);

// Discrepanze note fra testo di riserva e en[chiave]: nessuna oggi (le riserve sono allineate). Aggiungere qui solo con motivo.
const KNOWN_MISMATCHES: string[] = [];

const norm = (s: string) => s.trim().replace(/\.$/, '');

describe('EFFECT_EXTRA_NOTES vs i18n', () => {
    it('ogni nome estratto ha una nota (e ce ne sono)', () => {
        expect(NAMES.length).toBeGreaterThanOrEqual(9);
        for (const name of NAMES) expect(effectExtraNote(name), name).toBeDefined();
    });

    it('il testo di riserva coincide con en[chiave] (punto finale ignorato)', () => {
        const mismatches: string[] = [];
        for (const name of NAMES) {
            const note = effectExtraNote(name)!;
            if (note.text === undefined) continue;
            if (norm(note.text) !== norm(en[note.key] ?? '') && !KNOWN_MISMATCHES.includes(name)) mismatches.push(name);
        }
        expect(mismatches).toEqual([]);
    });

    it('la chiave esiste e non è vuota in en e it', () => {
        for (const name of NAMES) {
            const { key } = effectExtraNote(name)!;
            expect(en[key]?.trim(), `en ${key}`).toBeTruthy();
            expect(itDict[key]?.trim(), `it ${key}`).toBeTruthy();
        }
    });
});
