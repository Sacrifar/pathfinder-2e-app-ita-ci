/**
 * Incantesimi del vaso dell'Animista (QA giro I-2): il nome italiano viene SEMPRE da spells.it.json / translations.ts
 * (fonte unica: lo stesso nome dell'incantesimo nell'elenco incantesimi), mai da un testo scritto a mano nel modulo delle apparizioni.
 * Prima: «Wish Market», «Gift of the Anemos», «Crown of Prophets» restavano in inglese, e 6 nomi a mano divergevano dal json.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ANIMIST_APPARITIONS, getVesselSpell, getVesselSpellNameIt } from './animistApparitions';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types/character';

const SPELLS_IT = (JSON.parse(readFileSync('src/data/i18n/spells.it.json', 'utf8')) as { names: Record<string, string> }).names;

beforeAll(async () => { await loadContentTranslations(); });

describe('Incantesimi del vaso: nome italiano da spells.it.json', () => {
    it('sono 14 e ognuno ha una traduzione italiana diversa dal nome inglese', () => {
        expect(ANIMIST_APPARITIONS).toHaveLength(14);
        const english = ANIMIST_APPARITIONS.filter(a => getVesselSpellNameIt(a) === a.vesselSpellName).map(a => a.vesselSpellName);
        expect(english, `Incantesimi del vaso ancora in inglese: ${english.join(', ')}`).toEqual([]);
    });

    it('il nome e\' quello dell\'incantesimo nell\'elenco (spells.it.json, o il nome curato in translations.ts)', () => {
        for (const a of ANIMIST_APPARITIONS) {
            const expected = getContentNameIt('spell', a.vesselSpellName) ?? SPELLS_IT[a.vesselSpellName];
            expect(expected, `${a.vesselSpellName} senza traduzione`).toBeTruthy();
            expect(getVesselSpellNameIt(a), a.vesselSpellName).toBe(expected);
        }
    });

    it('i tre nomi segnalati dal QA e i sei prima divergenti', () => {
        const byName = (n: string) => getVesselSpellNameIt({ vesselSpellName: n });
        expect(byName('Wish Market')).toBe('Mercato dei Desideri');
        expect(byName('Gift of the Anemos')).toBe('Dono di Anemos');
        expect(byName('Crown of Prophets')).toBe('Corona dei Profeti');
        expect(byName('Traveling Workshop')).toBe('Officina Itinerante');
        expect(byName('Trickster\'s Mirrors')).toBe('Specchi del Burlone');
    });

    it('getVesselSpell espone lo stesso nome italiano per ogni apparizione primaria', () => {
        for (const a of ANIMIST_APPARITIONS) {
            const c = createEmptyCharacter();
            c.animistApparitions = { boundApparitions: [a.id], primaryApparition: a.id } as typeof c.animistApparitions;
            expect(getVesselSpell(c)?.nameIt, a.id).toBe(getVesselSpellNameIt(a));
        }
    });
});
