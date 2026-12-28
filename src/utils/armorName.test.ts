import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getEnhancedArmorName } from './armorName';

// Il nome italiano composto di un'armatura è «nome base, rune, +N in fondo», come la wiki del Remaster; il grado perde la sua parentesi
// (docs/report/nomi-ricerca.md; supera la parentesi unica del commit 8f430def6).
describe('nome composto dell\'armatura in italiano', () => {
    const it_ = { language: 'it' } as const;

    it('+2 Resiliente (Superiore) su Armatura di Cuoio (il caso del flusso rune)', () => {
        expect(getEnhancedArmorName('Armatura di Cuoio', { potencyRune: 2, resilientRune: 2 }, undefined, it_))
            .toBe('Armatura di Cuoio Resiliente Superiore +2');
    });

    it('senza potenziamento restano le rune dopo il nome', () => {
        expect(getEnhancedArmorName('Armatura di Cuoio', { resilientRune: 1 }, undefined, it_)).toBe('Armatura di Cuoio Resiliente');
        expect(getEnhancedArmorName('Armatura di Cuoio', { potencyRune: 1 }, undefined, it_)).toBe('Armatura di Cuoio +1');
    });

    it('l\'inglese non cambia ordine', () => {
        expect(getEnhancedArmorName('Leather Armor', { potencyRune: 2, resilientRune: 2 })).toBe('+2 Greater Resilient Leather Armor');
    });

    it('il flusso QA delle rune (scripts/qa/flussi/rune.mjs) attende lo stesso nome che compone l\'app', () => {
        const sorgente = readFileSync(resolve(__dirname, '../../scripts/qa/flussi/rune.mjs'), 'utf8');
        const atteso = /const NOME_ARMATURA = '([^']+)'/.exec(sorgente)?.[1];
        expect(atteso).toBeDefined();
        expect(atteso).toBe(getEnhancedArmorName('Armatura di Cuoio', { potencyRune: 2, resilientRune: 2 }, undefined, it_));
    });
});
