import { describe, expect, it } from 'vitest';
import { collectBestiaryTexts } from './bestiaryTextsExtract';
import { normalizeSummonText, type SummonTextBatch } from './summonTexts';
import { creatureTextFiles } from './creatureTextSources';

// Carica tutte le ~6100 creature del bestiario (~1 min): gira nella suite isolata (`npm run test:isolated`), non nei fork della suite principale.
// I lotti si leggono per cartella (`creatures-*-texts/`): un file nuovo (mc, extra, …) entra senza toccare questo test.
const summonBatches: SummonTextBatch[] = creatureTextFiles('summon').map(file => file.batch);
const bestiaryBatches: SummonTextBatch[] = creatureTextFiles('all').filter(file => !/creatures-summon-texts\//.test(file.path)).map(file => file.batch);
const bestiaryEntries = bestiaryBatches.flatMap(batch => batch.entries);

describe('testi delle capacità del bestiario: chiavi dei lotti', () => {
    it('le chiavi dei lotti con traduzione sono ancora prodotte dai dati (nessuna chiave orfana) e i nomi esistono nel bestiario', async () => {
        const { allKeys, names } = await collectBestiaryTexts();
        const orphans = bestiaryEntries.filter(entry => entry.it.trim() && !allKeys.has(normalizeSummonText(entry.en)));
        expect(orphans.map(entry => `${entry.name}: ${entry.en.slice(0, 70)}`)).toEqual([]);
        const orphanNames = bestiaryBatches.flatMap(batch => Object.entries(batch.names ?? {}))
            .filter(([name, it]) => it.trim() && !names.has(name)).map(([name]) => name);
        expect(orphanNames).toEqual([]);
    }, 300_000);

    it('nessun testo dei lotti del bestiario è anche nei lotti degli evocati o in due lotti', () => {
        const summonKeys = new Set(summonBatches.flatMap(batch => batch.entries.map(entry => normalizeSummonText(entry.en))));
        const seen = new Set<string>();
        const repeated: string[] = [];
        for (const entry of bestiaryEntries) {
            const key = normalizeSummonText(entry.en);
            if (summonKeys.has(key) || seen.has(key)) repeated.push(key.slice(0, 70));
            seen.add(key);
        }
        expect(repeated).toEqual([]);
    });
});
