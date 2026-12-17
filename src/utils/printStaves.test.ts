/**
 * QA ondata 3 giro 2, gruppo C, FA5: la stampa (pagina 4, incantesimi) elenca bastoni, bacchette e pergamene come il pannello
 * «Incantesimi innati»: nome dell'oggetto, incantesimi per rango, cariche del bastone o uso del giorno / copie della pergamena.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadContentTranslations } from '../data/i18n';
import { migrateCharacter, type Character } from '../types';
import { getSpellPrintData } from './printSpells';
import { buildPrintPage4, buildSpellPageLines, type SpellPageLine } from './printSpellPage';

await loadContentTranslations();

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));
type SpellLine = Extract<SpellPageLine, { kind: 'spell' }>;
const spells = (lines: SpellPageLine[]) => lines.filter((l): l is SpellLine => l.kind === 'spell');
const itemNames = (lines: SpellPageLine[]) => lines.filter((l): l is Extract<SpellPageLine, { kind: 'item-name' }> => l.kind === 'item-name').map(l => l.item);

describe('stampa: bastoni, bacchette e pergamene (FA5)', () => {
    it('BP3 (Ladro, non incanta): la pagina esiste; bacchetta e pergamena con l\'uso, bastone con le cariche di un altro e una riga per incantesimo e rango', () => {
        const c = fixture('BP3-ladro-ingannare-oggetti-L5');
        expect(buildPrintPage4(c, 'it')).not.toBeNull();
        const lines = buildSpellPageLines(getSpellPrintData(c), 'it', c.level);
        const all = spells(lines);
        const wand = all.find(l => l.name === 'Sbarramento di Forza')!;
        expect(wand.usage).toEqual({ mode: 'counted', left: 1, max: 1 });
        const scroll = all.find(l => l.name === 'Soffiare Fuoco' && l.usage)!;
        expect(scroll.usage).toEqual({ mode: 'counted', left: 1, max: 1 });
        expect(itemNames(lines)).toEqual([
            'Bacchetta Magica (Incantesimo di 1° Rango)', // nome lungo: riga sua sopra l'incantesimo (FL-8), nessuna nota accanto
            'Pergamena di Incantesimo di 1° rango',
            'Bastone del Fuoco (Superiore) · Cariche 3/3',
        ]);
        expect(wand.note).toBeUndefined();
        const staffRows = all.filter(l => /^\d+ caric|^gratis$/.test(l.note ?? ''));
        expect(staffRows.map(l => `${l.name}|${l.rank ?? 0}|${l.note}`)).toEqual([
            'Accensione|0|gratis',
            'Soffiare Fuoco|1|1 carica',
            'Soffiare Fuoco|2|2 cariche',
            'Fiamma Fluttuante|2|2 cariche',
            'Fiamma Fluttuante|3|3 cariche',
            'Palla di Fuoco|3|3 cariche',
        ]);
    });

    it('Q21 (Mago): bastone non preparato, poi preparato e speso', () => {
        const c = fixture('Q21-mago-bastone-del-fuoco-L5');
        expect(itemNames(buildSpellPageLines(getSpellPrintData(c), 'it', c.level))).toContain('Bastone del Fuoco (Superiore) · Cariche non preparato');
        const staff = c.equipment.find(i => i.name === 'Staff of Fire (Greater)')!;
        const used = { ...c, equipment: c.equipment.map(i => i === staff ? { ...i, staff: { prepared: true, spent: 1 } } : i) };
        expect(itemNames(buildSpellPageLines(getSpellPrintData(used), 'en', c.level))).toContain('Staff of Fire (Greater) · Charges 2/3');
    });

    it('senza oggetti con incantesimi la stampa non ha la sezione', () => {
        const c = fixture('BP3-ladro-ingannare-oggetti-L5');
        expect(buildPrintPage4({ ...c, equipment: [] }, 'it')).toBeNull();
    });
});
