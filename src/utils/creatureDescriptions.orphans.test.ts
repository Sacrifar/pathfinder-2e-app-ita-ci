import { describe, expect, it } from 'vitest';
import { collectCreatureDescriptions } from './creatureDescriptionsExtract';
import { normalizeSummonText } from './creatureTextKey';
import { creatureDescriptionFiles } from './creatureTextSources';

// Carica tutte le ~6100 creature (~1 min): gira nella suite isolata (`npm run test:isolated`), non nei fork della suite principale.
const entries = creatureDescriptionFiles().flatMap(file => file.batch.entries.map(entry => ({ ...entry, file: file.path })));

describe('descrizioni delle creature: chiavi dei file', () => {
    it('ogni voce tradotta corrisponde a una descrizione ancora prodotta dai dati (nessuna chiave orfana)', async () => {
        if (entries.length === 0) return; // nessun file di descrizioni ancora (arrivano con D1): niente da scansionare
        const { allKeys } = await collectCreatureDescriptions({}, { allKeys: true });
        const orphans = entries.filter(entry => entry.it.trim() && !allKeys.has(normalizeSummonText(entry.en)));
        expect(orphans.map(entry => `${entry.file} · ${entry.id}: ${entry.en.slice(0, 70)}`)).toEqual([]);
    }, 300_000);

    it('l\'id e il nome di ogni voce esistono nell\'indice delle creature', async () => {
        const { getCreatureIndex } = await import('../data/creatureIndex');
        const index = new Map((await getCreatureIndex()).map(entry => [entry.id, entry.name]));
        const wrong = entries.filter(entry => index.get(entry.id) !== entry.name).map(entry => `${entry.file} · ${entry.id} / ${entry.name}`);
        expect(wrong).toEqual([]);
    }, 300_000);
});
