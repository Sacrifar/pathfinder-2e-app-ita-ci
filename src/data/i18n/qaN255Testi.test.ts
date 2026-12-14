/** QA n255: le voci vere dei dati, rese in italiano */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parsePF2EAnnotations } from '../../utils/pf2eAnnotationParser';

const rendi = (file: string, id: string): string => {
    const data = JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n', file), 'utf8'));
    const trova = (v: unknown): string | undefined => {
        if (!v || typeof v !== 'object') return undefined;
        const o = v as Record<string, unknown>;
        if (typeof o[id] === 'string') return o[id] as string;
        return Object.values(o).map(trova).find(Boolean);
    };
    return parsePF2EAnnotations(trova(data) ?? '', 'it').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
};

describe('QA n255 sui dati veri', () => {
    it('Maschera dello Spirito Protettivo: reazione tradotta e nessun nome in coda', () => {
        const testo = rendi('feats.it.json', 'nn7DiYYWinsSYrZy');
        expect(testo).toContain('Interdizione del Protettore');
        expect(testo).not.toMatch(/\. Maschera dello Spirito Protettivo\s*$/);
    });

    // Le cinque «prova di @Check» degli oggetti: il tiro salvezza è detto una volta sola
    it.each(['LbdnZFlyLFdAE617', 'pDw2wi0znVb8Dysg', 'ugxI9kH7osJ3J5qG', 'vL6AtFbcxbipGvtf', 'w2AxS7q8bjh77pp2'])('oggetto %s', id => {
        const testo = rendi('equipment.it.json', id);
        expect(testo).toMatch(/[Tt]iro salvezza (base )?su (Tempra|Riflessi|Volontà) CD \d+/);
        expect(testo).not.toMatch(/prova (di )?tiro salvezza|salvezza[^.]{0,20}tiro salvezza/i);
    });
});
