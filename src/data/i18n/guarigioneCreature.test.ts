/**
 * Testi italiani delle creature: dopo i Punti Ferita «di guarigione» è un calco ridondante («recupera 10 Punti Ferita», docs/GLOSSARIO-IT.md,
 * come la guarigione nei tiri dei testi). Resta dove serve: «un effetto di guarigione», «10d6 di guarigione» senza i Punti Ferita dopo.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const REDUNDANT = /(?<!\p{L})(?:Punt[io] Ferita|PF)(?:\s+temporanei)?\s+(?:di\s+)?guarigione(?!\p{L})/giu;

/** Ogni stringa dei file delle creature tranne le chiavi inglesi («en») e le note per chi traduce («_nota»). */
function italianStrings(node: unknown, path: string, out: Array<[string, string]>): void {
    if (typeof node === 'string') out.push([path, node]);
    else if (node && typeof node === 'object') {
        for (const [key, value] of Object.entries(node)) {
            if (key !== 'en' && key !== '_nota') italianStrings(value, `${path}.${key}`, out);
        }
    }
}

function creatureFiles(): string[] {
    return readdirSync(__dirname, { withFileTypes: true })
        .filter(entry => entry.name.startsWith('creatures-'))
        .flatMap(entry => entry.isDirectory()
            ? readdirSync(resolve(__dirname, entry.name)).map(name => `${entry.name}/${name}`)
            : [entry.name])
        .filter(file => file.endsWith('.json'));
}

describe('guarigione nei testi italiani delle creature', () => {
    it('mai «Punti Ferita di guarigione» (né «PF di guarigione»)', () => {
        const files = creatureFiles();
        expect(files.length).toBeGreaterThan(100);
        const found: string[] = [];
        for (const file of files) {
            const strings: Array<[string, string]> = [];
            italianStrings(JSON.parse(readFileSync(resolve(__dirname, file), 'utf8')), file, strings);
            for (const [path, text] of strings) {
                for (const match of text.matchAll(REDUNDANT)) found.push(`${path}: …${text.slice(Math.max(0, match.index - 40), match.index + 40)}…`);
            }
        }
        expect(found, 'scrivi solo «recupera X Punti Ferita»').toEqual([]);
    });
});
