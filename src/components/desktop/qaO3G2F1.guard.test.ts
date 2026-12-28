/**
 * QA ondata 3 giro 2 (fix F1): testi del GM rimasti in inglese.
 * FL-A1: «Tu» scritto fisso nel riquadro dell'iniziativa della scheda; FL-A4: «GM Panel» nelle stringhe italiane.
 */
import { describe, expect, it } from 'vitest';
import { it as it_ } from '../../i18n/it';
import panelSource from './SheetInitiativePanel.tsx?raw';

describe('testi del GM in italiano', () => {
    it('nessuna stringa italiana dice «GM Panel»', () => {
        const values = Object.values(it_ as Record<string, string>).filter(v => typeof v === 'string' && v.includes('GM Panel'));
        expect(values).toEqual([]);
        expect((it_ as Record<string, string>)['gm.openFullGMPanel']).toBe('Apri il Pannello GM completo');
    });
    it('il segno del proprio personaggio nel riquadro dell\'iniziativa passa da t()', () => {
        expect(panelSource).not.toMatch(/>\s*Tu\s*</);
        expect(panelSource).toContain("t('mobileSheet.you')");
    });
});
