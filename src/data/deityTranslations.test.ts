import { describe, it, expect } from 'vitest';
import { getDeityData } from './deities';
import { DEITY_BLOCKS, DEITY_GROUP_IT, getDeityText, getDeityGroupLabel, type DeityTextField } from './deityTranslations';

// The generated records (deitiesData.json), from the game-data blob that the test setup loads
const DEITY_DATA = getDeityData();

const FIELDS: DeityTextField[] = ['title', 'areasOfConcern', 'edicts', 'anathema', 'symbol', 'sacredAnimal', 'sacredColors'];

describe('deityTranslations', () => {
    it('italiano se presente, inglese se assente o con lingua en', () => {
        const withIt = DEITY_BLOCKS.flatMap(b => Object.keys(b.data))[0];
        if (withIt) {
            const d = DEITY_DATA.find(x => x.id === withIt)!;
            const f = FIELDS.find(x => DEITY_BLOCKS.some(b => b.data[withIt]?.[x]))!;
            const it = DEITY_BLOCKS.find(b => b.data[withIt])!.data[withIt][f];
            expect(getDeityText(d, f, 'it')).toBe(it);
            expect(getDeityText(d, f, 'en')).toBe(d[f]);
        }
        const fake = { id: 'deity-inesistente', edicts: 'Do good' };
        expect(getDeityText(fake, 'edicts', 'it')).toBe('Do good');
        expect(getDeityText(fake, 'anathema', 'it')).toBeUndefined();
    });

    it('ogni chiave esiste in DEITY_DATA, sta nel file della sua fascia e usa solo campi noti', () => {
        for (const b of DEITY_BLOCKS) {
            for (const [id, tr] of Object.entries(b.data)) {
                const idx = DEITY_DATA.findIndex(d => d.id === id);
                expect(idx, `${b.file}: id orfano ${id}`).toBeGreaterThanOrEqual(0);
                expect(idx >= b.from && idx <= b.to, `${id} (indice ${idx}) nel file sbagliato ${b.file}`).toBe(true);
                for (const [k, v] of Object.entries(tr)) {
                    expect(FIELDS, `${id}: campo ${k}`).toContain(k);
                    expect(typeof v === 'string' && v.length > 0, `${id}.${k} vuoto`).toBe(true);
                    expect((DEITY_DATA[idx] as unknown as Record<string, unknown>)[k], `${id}.${k} assente nell'originale`).toBeTruthy();
                }
            }
        }
    });

    it('tutti i gruppi hanno la traduzione', () => {
        const groups = new Set(DEITY_DATA.map(d => d.group));
        for (const g of groups) expect(DEITY_GROUP_IT[g], g).toBeTruthy();
        expect(getDeityGroupLabel('Core Gods', 'it')).toBe('Divinità Principali');
        expect(getDeityGroupLabel('Core Gods', 'en')).toBe('Core Gods');
        expect(getDeityGroupLabel('Eldest', 'it')).toBe('Anziani');
    });

    it('copertura (informativo)', () => {
        const lines = DEITY_BLOCKS.map(b => {
            const inRange = DEITY_DATA.filter((_, i) => i >= b.from && i <= b.to);
            const complete = inRange.filter(d => FIELDS.every(f => !(d as unknown as Record<string, string>)[f] || b.data[d.id]?.[f])).length;
            return `${b.file}: ${complete}/${inRange.length} complete`;
        });
        console.info(lines.join(' | '));
        expect(lines.length).toBe(6);
    });
});
