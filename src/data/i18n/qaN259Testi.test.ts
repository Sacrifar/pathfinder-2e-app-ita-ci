// QA n259: parole uniformate nei testi italiani (Brocchiere; Gli Ingabbiati dello Shade della Cripta dei Morti).
import { describe, expect, it } from 'vitest';
import equipment from './equipment.it.json';
import feats from './feats.it.json';
import descriptions from './creatures-descriptions/n2a-01.it.json';
import abilities from './creatures-mc-texts/t02.it.json';

/** Tutte le stringhe annidate di un JSON. */
const strings = (value: unknown): string[] =>
    typeof value === 'string' ? [value]
        : value && typeof value === 'object' ? Object.values(value).flatMap(strings)
            : [];

/** Testi italiani delle righe { name, it } di un file di creature. */
const itTexts = (file: unknown, name: RegExp): string[] => {
    const rows: { name?: string; id?: string; it?: string }[] = [];
    const visit = (value: unknown) => {
        if (!value || typeof value !== 'object') return;
        const row = value as { name?: string; it?: string };
        if (typeof row.it === 'string' && row.name && name.test(row.name)) rows.push(row);
        Object.values(value).forEach(visit);
    };
    visit(file);
    return rows.map(r => r.it!);
};

describe('QA n259: testi italiani', () => {
    it('il Buckler è «brocchiere», mai «bucclero»', () => {
        const all = strings(equipment);
        expect(all.filter(s => /buccler/i.test(s))).toEqual([]);
        expect(all.some(s => s.includes('con il tuo brocchiere'))).toBe(true);
    });

    it('il talento Buckler Dance è «Danza del Brocchiere»', () => {
        expect(strings(feats)).toContain('Danza del Brocchiere');
        expect(strings(feats).filter(s => /scudetto/i.test(s))).toEqual([]);
    });

    it('Shade (Cripta dei Morti): descrizione e capacità dicono «Gli Ingabbiati»', () => {
        const description = itTexts(descriptions, /^Shade \(Dead Vault\)$/);
        const ability = itTexts(abilities, /^Planar Incarnation - Dead Vault/);
        expect(description).toHaveLength(1);
        expect(ability).toHaveLength(1);
        expect(description[0].startsWith('Gli Ingabbiati vengono')).toBe(true);
        expect(ability[0]).toContain('(Gli Ingabbiati) Gli Ingabbiati vengono');
        expect([...description, ...ability].filter(s => /rinchius/i.test(s))).toEqual([]);
    });
});
