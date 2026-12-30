/**
 * QA n257: nessuna parentesi inglese nel nome italiano di una creatura («(Martial)», «(Level 14)»).
 * Ogni pezzo tra parentesi dell'indice ha una voce in `qualifiers` (creatures-summon.json), è una sigla/numero di fonte,
 * oppure è un nome proprio dichiarato qui sotto.
 */
import { describe, expect, it } from 'vitest';
import creaturesIt from '../data/i18n/creatures-summon.json';
import { getCreatureIndex } from '../data/creatureIndex';
import { creatureNameIt } from './creatureNames';

const qualifiers: Readonly<Record<string, string>> = creaturesIt.qualifiers;
/** Sigle di fonte, di area della mappa e numeri: BB, PFS 3-98, 1-2, B5, Q11, TL2, «28+ CP». */
const SOURCE_TAG = /^((BB|PFS|SFS)?[\s\d\-–#]*|[A-Z]{1,2}\d+|PFS Q\d+|PFS Intro \d+|\d+\+ CP|SoT|One-Shot #\d+)$/;
const NUMBERED = /^(Level|Tier|Quest) \d+(-\d+)?$/;
/** Nomi propri (PNG, soprannomi, armi col nome originale) che restano uguali. */
const PROPER = new Set<string>([
    'AoE', 'Ashgrip', 'Firecutter', 'Jezail', 'Brartork', 'Han', 'Jun', 'Mingyu', 'Krankkiss', 'Numoriz', 'Paunnima', 'Rajna',
    'Cimurlian', 'Igroon', 'Kujiba', 'Mogaru', 'Yorak', 'Jivati Rovat', 'Pravan Majinapti', 'Ranya Shibhatesh', 'Usvani',
]);

describe('parentesi nei nomi italiani delle creature', () => {
    it('ogni pezzo tra parentesi ha una resa italiana', async () => {
        const index = await getCreatureIndex();
        const missing = new Map<string, string[]>();
        for (const { name } of index) {
            for (const group of name.match(/\(([^()]*)\)/g) ?? []) {
                for (const raw of group.slice(1, -1).split(',')) {
                    const piece = raw.trim();
                    if (piece in qualifiers || SOURCE_TAG.test(piece) || NUMBERED.test(piece) || PROPER.has(piece)) continue;
                    missing.set(piece, [...(missing.get(piece) ?? []), name]);
                }
            }
        }
        const list = [...missing].map(([piece, names]) => `${piece} | ${names.length} | ${names.slice(0, 3).join(' ; ')}`).sort();
        expect(list).toEqual([]);
    });

    it('«(Level N)» diventa «(Livello N)»', () => {
        expect(creatureNameIt('Orc Hunter (Level 14)')).toBe('Cacciatore Orco (Livello 14)');
        expect(creatureNameIt('Living Rune (Arcane)')).toBe('Runa Vivente (Arcana)');
        expect(creatureNameIt('Noppera-Bo Impersonator (Arcane)')).toBe('Impersonatore Noppera-bo (Arcano)');
        expect(creatureNameIt('Living Rune (Primal)')).toBe('Runa Vivente (Primordiale)');
        expect(creatureNameIt('Noppera-Bo Impersonator (Primal)')).toBe('Impersonatore Noppera-bo (Primordiale)');
    });
});
