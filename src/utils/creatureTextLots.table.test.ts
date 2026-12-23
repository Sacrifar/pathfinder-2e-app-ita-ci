/**
 * Lotti dei testi delle creature (docs/report/lotti-testi-creature.md): tabella dei lotti e disciplina dei file, parte LEGGERA (solo indice
 * delle creature, nessun caricamento di statblock). Il conteggio dei testi mancanti e l'elenco di lavoro stanno in `creatureTextLots.test.ts`
 * (suite isolata: scandisce tutto il bestiario).
 */
import { describe, expect, it } from 'vitest';
import { getCreatureIndex } from '../data/creatureIndex';
import {
    CREATURE_TEXT_LOTS, CREATURE_TEXT_LOT_FILE_RE, CREATURE_TEXT_LOT_PACKS, CREATURE_TEXT_SUBLOT_STARTS, compareCreatureTextOrder,
    creatureTextLotOfPack, creatureTextPackOrder, creatureTextSublotKey, creatureTextSublotOf, parseCreatureTextLotKey,
} from './creatureTextLots';
import { creatureDescriptionFiles, creatureTextFiles } from './creatureTextSources';

const fileName = (path: string) => path.split('/').pop() ?? path;

describe('lotti dei testi delle creature: tabella', () => {
    it('ogni pack sta in un lotto solo e i sei lotti non sono vuoti', () => {
        const seen = new Map<string, number>();
        const twice: string[] = [];
        for (const lot of CREATURE_TEXT_LOTS) {
            expect(CREATURE_TEXT_LOT_PACKS[lot].length, `lotto ${lot}`).toBeGreaterThan(0);
            for (const pack of CREATURE_TEXT_LOT_PACKS[lot]) {
                if (seen.has(pack)) twice.push(`${pack}: lotti ${seen.get(pack)} e ${lot}`);
                seen.set(pack, lot);
            }
        }
        expect(twice).toEqual([]);
    });

    it('ogni pack dell\'archivio ha un lotto (un pack nuovo nei dati va aggiunto a CREATURE_TEXT_LOT_PACKS)', async () => {
        const packs = [...new Set((await getCreatureIndex()).map(entry => entry.pack))];
        expect(packs.filter(pack => creatureTextLotOfPack(pack) === undefined).sort()).toEqual([]);
    });

    it('i pack in tabella esistono ancora nell\'archivio (niente pack scritti male)', async () => {
        const packs = new Set((await getCreatureIndex()).map(entry => entry.pack));
        expect(Object.values(CREATURE_TEXT_LOT_PACKS).flat().filter(pack => !packs.has(pack))).toEqual([]);
    });

    it('i sotto-lotti b e c partono da un pack del proprio lotto, in ordine crescente', () => {
        for (const lot of CREATURE_TEXT_LOTS) {
            const [b, c] = CREATURE_TEXT_SUBLOT_STARTS[lot];
            for (const [pack] of [b, c]) expect(creatureTextLotOfPack(pack), `lotto ${lot}: ${pack}`).toBe(lot);
            const rank = ([pack, level]: readonly [string, number]) => creatureTextPackOrder(pack) * 100 + level;
            expect(rank(b), `lotto ${lot}: b prima di c`).toBeLessThan(rank(c));
        }
    });

    it('il sotto-lotto cambia alle soglie: Monster Core livello 3 = 1a, 4 = 1b, 9 = 1c; un livello sopra la soglia dell\'ultimo pack resta c', () => {
        const mc = (level: number) => ({ id: 'x', name: 'X', level, pack: 'pathfinder-monster-core' });
        expect([-1, 3, 4, 8, 9, 21].map(level => creatureTextSublotOf(mc(level)))).toEqual(['a', 'a', 'b', 'b', 'c', 'c']);
        expect(creatureTextSublotKey({ id: 'x', name: 'X', level: 4, pack: 'pathfinder-monster-core' })).toBe('1b');
        // un pack del lotto dopo la soglia è del sotto-lotto della soglia (Monster Core 1 è tutto prima di «npc-gallery»)
        expect(creatureTextSublotKey({ id: 'x', name: 'X', level: 1, pack: 'npc-gallery' })).toBe('1c');
        expect(creatureTextSublotKey({ id: 'x', name: 'X', level: 1, pack: 'pack-che-non-esiste' })).toBeUndefined();
        expect(parseCreatureTextLotKey('3b')).toEqual({ lot: 3, sub: 'b' });
        expect(parseCreatureTextLotKey('6')).toEqual({ lot: 6, sub: undefined });
        expect(parseCreatureTextLotKey('7')).toBeNull();
    });

    it('l\'ordine di lavoro è lotto, pack della tabella, livello, nome', () => {
        const a = { id: 'a', name: 'Zed', level: 1, pack: 'pathfinder-monster-core' };
        const b = { id: 'b', name: 'Abe', level: 2, pack: 'pathfinder-monster-core' };
        const c = { id: 'c', name: 'Abe', level: 1, pack: 'pathfinder-monster-core-2' };
        expect([c, b, a].sort(compareCreatureTextOrder).map(entry => entry.id)).toEqual(['a', 'b', 'c']);
    });
});

describe('lotti dei testi delle creature: file nuovi (n<lotto><sotto-lotto>-NN.it.json)', () => {
    it('le cartelle hanno solo i nomi dei file previsti (dNN e lNN storici, n1a-01 dei lotti)', () => {
        const wrong = [
            ...creatureDescriptionFiles().map(file => fileName(file.path)).filter(name => !/^d\d{2}\.it\.json$/.test(name) && !CREATURE_TEXT_LOT_FILE_RE.test(name)),
            ...creatureTextFiles('tranche').map(file => fileName(file.path)).filter(name => !/^l\d{2}\.it\.json$/.test(name) && !CREATURE_TEXT_LOT_FILE_RE.test(name)),
        ];
        expect(wrong).toEqual([]);
    });

    it('ogni descrizione di un file di lotto sta nel file del suo sotto-lotto (l\'id è una creatura di quel sotto-lotto)', async () => {
        const index = new Map((await getCreatureIndex()).map(entry => [entry.id, entry]));
        const misplaced: string[] = [];
        for (const file of creatureDescriptionFiles()) {
            const match = CREATURE_TEXT_LOT_FILE_RE.exec(fileName(file.path));
            if (!match) continue;
            const key = `${match[1]}${match[2]}`;
            for (const entry of file.batch.entries) {
                const creature = index.get(entry.id);
                const where = creature ? creatureTextSublotKey(creature) : undefined;
                if (where !== key) misplaced.push(`${fileName(file.path)}: ${entry.id} → ${where ?? 'creatura sconosciuta'}`);
            }
        }
        expect(misplaced).toEqual([]);
    });

    it('lo stesso testo inglese non sta in due file di lotto diversi (due sessioni lo tradurrebbero due volte)', () => {
        const where = new Map<string, string[]>();
        const add = (kind: string, en: string, file: string) => {
            const key = `${kind}: ${en.replace(/\s+/g, ' ').trim()}`;
            where.set(key, [...(where.get(key) ?? []), file]);
        };
        for (const file of creatureDescriptionFiles()) for (const entry of file.batch.entries) add('descrizione', entry.en, fileName(file.path));
        for (const file of creatureTextFiles('tranche')) for (const entry of file.batch.entries) add('testo', entry.en, fileName(file.path));
        const twice = [...where].filter(([key, files]) => files.length > 1 && files.some(name => CREATURE_TEXT_LOT_FILE_RE.test(name)));
        expect(twice.map(([key, files]) => `${files.join(' / ')} ← ${key.slice(0, 80)}`)).toEqual([]);
    });
});
