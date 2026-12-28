import { describe, expect, it } from 'vitest';
import { collectSummonTexts } from './summonTextsExtract';
import { normalizeSummonText } from './summonTexts';
import { creatureTextFiles } from './creatureTextSources';

// Estratto da summonTexts.test.ts: carica tutte le 388 creature evocabili (~15 s). Gira nella suite isolata (`npm run test:isolated`),
// che in CI parte in un passo a parte, non nei fork della suite principale.
const allEntries = creatureTextFiles('summon').flatMap(file => file.batch.entries);

describe('testi delle capacità degli animali evocabili: chiavi dei lotti', () => {
    it('le chiavi dei lotti con traduzione sono ancora prodotte dai dati (nessuna chiave orfana)', async () => {
        const { found, allKeys } = await collectSummonTexts();
        const orphans = allEntries.filter(entry => entry.it.trim() && !allKeys.has(normalizeSummonText(entry.en)));
        expect(orphans.map(entry => `${entry.name}: ${entry.en.slice(0, 70)}`)).toEqual([]);
        // ogni testo estratto ha la sua voce in un lotto (nessun testo perso dalla divisione)
        const keys = new Set(allEntries.map(entry => normalizeSummonText(entry.en)));
        expect([...found.keys()].filter(key => !keys.has(key)).map(key => key.slice(0, 70))).toEqual([]);
    }, 300_000);
});
