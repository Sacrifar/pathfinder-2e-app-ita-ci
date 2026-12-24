import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Glossario IT: Necromancer = "Necromante" ovunque (decisione utente 2026-11-12), mai "Negromante". */
describe('necromante terminology', () => {
    const dataDir = __dirname;
    const jsonDir = join(dataDir, 'i18n');
    const files = [
        join(dataDir, 'translations.ts'),
        join(dataDir, '..', 'i18n', 'it.ts'),
        ...readdirSync(jsonDir).filter(f => f.endsWith('.it.json')).map(f => join(jsonDir, f)),
    ];
    it.each(files)('nessun "negromant" in %s', file => {
        expect(readFileSync(file, 'utf8')).not.toMatch(/negromant/i);
    });
});
