/**
 * Lotti dei testi delle creature (docs/report/lotti-testi-creature.md): conteggio, elenco di lavoro e chiusura dei lotti. Scandisce tutto il
 * bestiario (~45 s): gira nella suite isolata (`npm run test:isolated`) e in `npm run test:guardie`. La parte leggera (tabella, nomi dei file) è
 * in `creatureTextLots.table.test.ts`.
 *
 * Elenco di lavoro (scrive `audit-out/testi-creature-lotto-<chiave>.txt` con i testi ANCORA da tradurre, in ordine di lavoro):
 *   $env:TESTI_LOTTO='3'  → tutto il lotto 3 (sotto-lotti 3a, 3b, 3c);   $env:TESTI_LOTTO='3b' → solo il sotto-lotto 3b.
 *   $env:TESTI_LOTTO='3b'; npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts --poolOptions.forks.maxForks=2
 * Senza la variabile il test stampa solo i conteggi.
 *
 * Chiusura: `src/data/i18n/creature-text-lots/lotto-N.json` (`chiusi`: sotto-lotti finiti, es. ["a"]). Un sotto-lotto chiuso deve avere 0 testi e
 * 0 descrizioni ancora in inglese: lo scrive chi finisce il sotto-lotto, solo nel file del proprio lotto.
 */
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import lot1 from '../data/i18n/creature-text-lots/lotto-1.json';
import lot2 from '../data/i18n/creature-text-lots/lotto-2.json';
import lot3 from '../data/i18n/creature-text-lots/lotto-3.json';
import lot4 from '../data/i18n/creature-text-lots/lotto-4.json';
import lot5 from '../data/i18n/creature-text-lots/lotto-5.json';
import lot6 from '../data/i18n/creature-text-lots/lotto-6.json';
import { CREATURE_TEXT_LOTS, CREATURE_TEXT_LOT_FILE_RE, CREATURE_TEXT_SUBLOT_LETTERS, parseCreatureTextLotKey } from './creatureTextLots';
import { collectCreatureTextLots, type CreatureTextLotCollection } from './creatureTextLotsExtract';
import { normalizeSummonText } from './creatureTextKey';
import { creatureDescriptionFiles, creatureTextFiles } from './creatureTextSources';
import { loadSummonTexts } from './summonTexts';

/** `chiusi` di ogni lotto: indice 0 = lotto 1. */
const CLOSED: ReadonlyArray<{ chiusi: string[] }> = [lot1, lot2, lot3, lot4, lot5, lot6];

let collection: CreatureTextLotCollection;
beforeAll(async () => {
    await loadContentTranslations();
    await loadSummonTexts();
    collection = await collectCreatureTextLots();
}, 300_000);

const fileName = (file: string) => file.split('/').pop() ?? file;

describe('lotti dei testi delle creature: conteggio e elenco di lavoro', () => {
    it('ogni creatura ha un lotto (nessun pack fuori tabella) e i conteggi per sotto-lotto tornano', () => {
        expect(collection.unknownPacks).toEqual([]);
        expect(collection.creatureCount).toBeGreaterThan(6000);
        const rows: string[] = [];
        for (const lot of CREATURE_TEXT_LOTS) {
            for (const sub of CREATURE_TEXT_SUBLOT_LETTERS) {
                const descriptions = collection.descriptions.filter(d => d.lot === lot && d.sub === sub);
                const texts = collection.texts.filter(t => t.lot === lot && t.sub === sub);
                const open = descriptions.filter(d => !d.translated);
                const openTexts = texts.filter(t => !t.translated);
                const words = (list: Array<{ words: number }>) => list.reduce((sum, item) => sum + item.words, 0);
                const chars = (list: Array<{ chars: number }>) => list.reduce((sum, item) => sum + item.chars, 0);
                rows.push(`${lot}${sub}: descrizioni ${descriptions.length} (${words(descriptions)} parole), da tradurre ${open.length} (${words(open)} parole, ${chars(open)} caratteri); testi di capacità ${texts.length}, da tradurre ${openTexts.length} (${words(openTexts)} parole, ${chars(openTexts)} caratteri)`);
            }
        }
        console.info(`lotti dei testi delle creature (${collection.creatureCount} creature):\n${rows.join('\n')}`);
        expect(rows).toHaveLength(18);
    });

    it('elenco di lavoro del lotto indicato in TESTI_LOTTO', () => {
        const wanted = parseCreatureTextLotKey(process.env.TESTI_LOTTO ?? '');
        if (!wanted) return;
        const inScope = (item: { lot: number; sub: string }) => item.lot === wanted.lot && (!wanted.sub || item.sub === wanted.sub);
        const descriptions = collection.descriptions.filter(d => inScope(d) && !d.translated);
        const texts = collection.texts.filter(t => inScope(t) && !t.translated);
        const names = [...new Set(texts.filter(t => !t.nameIt).map(t => t.name))].sort();
        const parts = [
            `# Testi di creatura da tradurre, lotto ${process.env.TESTI_LOTTO}: ${descriptions.length} descrizioni (${descriptions.reduce((n, d) => n + d.words, 0)} parole), ${texts.length} testi di capacità (${texts.reduce((n, t) => n + t.words, 0)} parole)`,
            `# Nomi di capacità senza resa (vanno in «names» del file dei testi): ${names.join(' | ') || 'nessuno'}`,
            '',
            ...texts.map(t => `## T ${t.lot}${t.sub} | ${t.pack} | ${t.creatureNames.join(', ')} | ${t.name}${t.nameIt ? '' : ' (nome senza resa)'} | ${t.words} parole\n${t.en}\n`),
            ...descriptions.map(d => `## D ${d.lot}${d.sub} | ${d.pack} | liv ${d.level} | ${d.id} | ${d.name} | ${d.words} parole${d.creatures > 1 ? ` | ${d.creatures} creature` : ''}\n${d.en}\n`),
        ];
        const out = path.resolve(__dirname, '..', '..', 'audit-out', `testi-creature-lotto-${process.env.TESTI_LOTTO}.txt`);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, parts.join('\n'), 'utf8');
        console.info(`scritto ${out}`);
        expect(descriptions.length + texts.length).toBeGreaterThanOrEqual(0);
    });
});

describe('lotti dei testi delle creature: disciplina dei file e chiusura', () => {
    it('ogni testo di capacità dei file di lotto sta nel file del suo sotto-lotto', () => {
        const where = new Map(collection.texts.map(t => [normalizeSummonText(t.en), `${t.lot}${t.sub}`]));
        const misplaced: string[] = [];
        for (const file of creatureTextFiles('tranche')) {
            const match = CREATURE_TEXT_LOT_FILE_RE.exec(fileName(file.path));
            if (!match) continue;
            for (const entry of file.batch.entries) {
                const key = where.get(normalizeSummonText(entry.en));
                if (key !== `${match[1]}${match[2]}`) misplaced.push(`${fileName(file.path)}: «${entry.name}» è del sotto-lotto ${key ?? '(nessuno: testo non più nei dati)'}`);
            }
        }
        expect(misplaced).toEqual([]);
    });

    it('ogni descrizione dei file di lotto sta nel file del suo sotto-lotto (anche quando è condivisa da creature di lotti diversi)', () => {
        const where = new Map(collection.descriptions.map(d => [normalizeSummonText(d.en), `${d.lot}${d.sub}`]));
        const misplaced: string[] = [];
        for (const file of creatureDescriptionFiles()) {
            const match = CREATURE_TEXT_LOT_FILE_RE.exec(fileName(file.path));
            if (!match) continue;
            for (const entry of file.batch.entries) {
                const key = where.get(normalizeSummonText(entry.en));
                if (key !== `${match[1]}${match[2]}`) misplaced.push(`${fileName(file.path)}: ${entry.id} è del sotto-lotto ${key ?? '(nessuno: descrizione non più nei dati)'}`);
            }
        }
        expect(misplaced).toEqual([]);
    });

    it('i sotto-lotti chiusi (creature-text-lots/lotto-N.json) non hanno più testi né descrizioni in inglese', () => {
        const open: string[] = [];
        CLOSED.forEach((lot, i) => {
            for (const sub of lot.chiusi) {
                expect(CREATURE_TEXT_SUBLOT_LETTERS as readonly string[], `lotto-${i + 1}.json: «${sub}» non è un sotto-lotto`).toContain(sub);
                const key = `${i + 1}${sub}`;
                for (const d of collection.descriptions) if (`${d.lot}${d.sub}` === key && !d.translated) open.push(`${key}: descrizione ${d.id} (${d.name})`);
                for (const t of collection.texts) if (`${t.lot}${t.sub}` === key && !t.translated) open.push(`${key}: testo «${t.name}» (${t.creatureNames[0]})`);
            }
        });
        expect(open).toEqual([]);
    });
});
