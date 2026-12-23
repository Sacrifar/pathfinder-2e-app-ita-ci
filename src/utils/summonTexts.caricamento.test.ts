import { afterEach, describe, expect, it, vi } from 'vitest';
import { creatureTextKey } from './creatureTextKey';
import { abilityNameFiles, abilityTextFiles } from './creatureTextLoaders';
import { creatureTextFiles } from './creatureTextSources';

/* Creature L0b: i testi delle creature non sono nel gate di avvio. Si caricano in due tempi (nomi, poi testi e descrizioni), a richiesta; i file spediti
 * sono «impronta → italiano» (plugin di Vite) e il loader accetta anche il file sorgente intero. Il modulo si importa fresco (`vi.resetModules`):
 * con `isolate: false` lo stato di quello statico resterebbe agli altri file del worker. */
afterEach(() => {
    vi.doUnmock('./creatureTextLoaders');
    vi.resetModules();
});

const FIRST = 'creatures-summon-texts/lotto-1.it.json';
const pathOf = (files: Record<string, unknown>, part: string) => Object.keys(files).find(key => key.endsWith(part)) as string;

describe('summonTexts: file compressi', () => {
    it('il file dei testi spedito ha solo «impronta → italiano»: niente en, name, creatures, né voci non tradotte', async () => {
        const shipped = await abilityTextFiles[pathOf(abilityTextFiles, FIRST)]() as { texts?: Record<string, string>; entries?: unknown };
        expect(shipped.entries).toBeUndefined();
        const source = creatureTextFiles('summon').find(file => file.path.endsWith(FIRST))!.batch;
        const translated = source.entries.filter(entry => entry.it.trim());
        expect(Object.keys(shipped.texts ?? {})).toHaveLength(new Set(translated.map(entry => creatureTextKey(entry.en))).size);
        for (const entry of translated) expect(shipped.texts?.[creatureTextKey(entry.en)]).toBe(entry.it.trim());
        expect(JSON.stringify(shipped).length).toBeLessThan(JSON.stringify(source).length * 0.7);
    });

    it('il file dei nomi spedito ha solo i `names` tradotti', async () => {
        const shipped = await abilityNameFiles[pathOf(abilityNameFiles, FIRST)]() as Record<string, unknown>;
        const source = creatureTextFiles('summon').find(file => file.path.endsWith(FIRST))!.batch;
        expect(shipped).toEqual(Object.fromEntries(Object.entries(source.names ?? {}).filter(([, it]) => it.trim()).map(([en, it]) => [en, it.trim()])));
    });
});

describe('summonTexts: caricamento in due tempi', () => {
    it('i nomi subito, i testi solo a richiesta; la versione cambia e chi ascolta viene avvisato', async () => {
        const fresh = await import('./summonTexts');
        const first = creatureTextFiles('summon')[0].batch.entries.find(entry => entry.it.trim())!;
        expect(fresh.summonAbilityNameIt('Discharge')).toBeUndefined();
        await fresh.loadSummonNames();
        expect(fresh.summonAbilityNameIt('Discharge')).toBe('Scarica');
        expect(fresh.summonTextIt(first.en)).toBeUndefined(); // i testi NON sono nel gate

        const heard = vi.fn();
        const stop = fresh.subscribeCreatureTexts(heard);
        const before = fresh.getCreatureTextsVersion();
        await fresh.loadSummonTexts();
        await fresh.loadSummonTexts(); // idempotente
        expect(fresh.summonTextIt(first.en)).toBe(first.it.trim());
        expect(fresh.getCreatureTextsVersion()).toBeGreaterThan(before);
        expect(heard).toHaveBeenCalled();
        stop();
        const calls = heard.mock.calls.length;
        fresh.setSummonTextBatches([]);
        expect(heard).toHaveBeenCalledTimes(calls);
    });

    it('i testi del bestiario e le descrizioni arrivano con gli stessi file, in qualunque cartella', async () => {
        const fresh = await import('./summonTexts');
        const descriptions = await import('./creatureDescriptions');
        const bestiary = creatureTextFiles('bestiary')[0].batch.entries.find(entry => entry.it.trim())!;
        await fresh.loadSummonTexts();
        expect(fresh.summonTextIt(bestiary.en)).toBe(bestiary.it.trim());
        expect(descriptions.creatureDescriptionIt('Una descrizione che non esiste')).toBeUndefined();
    });

    it('accetta sia il file compresso sia il sorgente intero (senza plugin), e le descrizioni', async () => {
        vi.doMock('./creatureTextLoaders', () => ({
            abilityTextFiles: {
                a: async () => ({ lotto: 1, entries: [{ name: 'A', creatures: [], en: 'Alpha  text', it: 'Testo alfa' }, { name: 'B', creatures: [], en: 'Beta', it: '' }] }),
                b: async () => ({ texts: { [creatureTextKey('Gamma')]: 'Gamma it' } }),
            },
            abilityNameFiles: { a: async () => ({ lotto: 1, names: { Foo: 'Pippo', Vuoto: '' }, entries: [] }), b: async () => ({ Bar: 'Pluto' }) },
            descriptionFiles: { d: async () => ({ texts: { [creatureTextKey('A wolf.')]: 'Un lupo.' } }) },
        }));
        const fresh = await import('./summonTexts');
        const descriptions = await import('./creatureDescriptions');
        await fresh.loadSummonTexts();
        expect(fresh.summonTextIt('Alpha text')).toBe('Testo alfa');
        expect(fresh.summonTextIt('Beta')).toBeUndefined();
        expect(fresh.summonTextIt('Gamma')).toBe('Gamma it');
        expect(fresh.summonAbilityNameIt('Foo')).toBe('Pippo');
        expect(fresh.summonAbilityNameIt('Vuoto')).toBeUndefined();
        expect(fresh.summonAbilityNameIt('Bar')).toBe('Pluto');
        expect(descriptions.creatureDescriptionIt('A  wolf.')).toBe('Un lupo.');
    });

    it('un caricamento fallito (offline) si può ritentare', async () => {
        let attempts = 0;
        vi.doMock('./creatureTextLoaders', () => ({
            abilityTextFiles: { a: async () => { if (++attempts === 1) throw new Error('offline'); return { texts: { [creatureTextKey('Alpha')]: 'Alfa' } }; } },
            abilityNameFiles: {},
            descriptionFiles: {},
        }));
        const fresh = await import('./summonTexts');
        await expect(fresh.loadSummonTexts()).rejects.toThrow('offline');
        expect(fresh.summonTextIt('Alpha')).toBeUndefined();
        await fresh.loadSummonTexts();
        expect(fresh.summonTextIt('Alpha')).toBe('Alfa');
    });
});
