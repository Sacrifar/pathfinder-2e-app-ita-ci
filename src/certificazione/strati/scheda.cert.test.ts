// @vitest-environment happy-dom
import { afterAll, expect, it } from 'vitest';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { loadSummonTexts } from '../../utils/summonTexts';
import { getFeatById } from '../../data';
import { buildPrintPage1 } from '../../utils/printSheet';
import { costruisci, esiti, parte, verificaScheda, Verifica } from './scheda';

const archivio = Object.entries(localStorage);
afterAll(() => {
    _resetCharacterStorageForTests();
    localStorage.clear();
    for (const [k, valore] of archivio) localStorage.setItem(k, valore);
});

it('divide dopo il piano intero e rifiuta indici fuori intervallo', () => {
    expect(parte([0, 1, 2, 3, 4], '1', '2')).toEqual([1, 3]);
    expect(() => parte([0], '1', '1')).toThrow();
    expect(() => parte([0], '-1', '2')).toThrow();
});

it('riconosce segnaposto, slug, inglese e nomi discordanti o ambigui', () => {
    const v = new Verifica('it');
    for (const testo of ['{count}', '@UUID', 'a-new-feat', 'Scelto double-slice', 'You gain a bonus', 'Sneak Attack', 'builder.chiaveMancante']) {
        const prima = v.errori.size;
        v.testo('prova', testo);
        expect(v.errori.size, testo).toBeGreaterThan(prima);
    }
    const prima = v.errori.size;
    v.nome('talento', 'a', 'Uno');
    v.nome('talento', 'b', 'Uno');
    v.nome('talento', 'a', 'Due');
    expect(v.errori.size).toBe(prima + 2);
    v.uguale('CA', 22, 23);
    expect(v.errori.size).toBe(prima + 3);
});

it('verifica la scelta di Viking Shieldbearer e il segnaposto nelle competenze stampate oltre a nomi e numeri di ogni livello', async () => {
    await loadSummonTexts();
    const risultati = [];
    for (const caso of costruisci()) {
        const inizio = performance.now();
        const voci = [];
        for (const { pg, azioni } of caso.livelli) {
            for (const lingua of ['it', 'en'] as const) {
                const v = new Verifica(lingua);
                verificaScheda(v, pg, azioni);
                if (caso.id === 'rogue-01') {
                    const voce = pg.feats.find(f => getFeatById(f.featId)?.id === 'viking-shieldbearer');
                    expect(!!voce).toBe(pg.level >= 9);
                    if (voce) expect(['longsword', 'battle-axe']).toContain(voce.choices?.[0]);
                    const categorie = buildPrintPage1(pg, lingua).weaponProficiencies.map(p => p.category);
                    expect(categorie.includes('weapon-base-{item|flags.system.rulesSelections.weapon}')).toBe(!!voce);
                }
                voci.push({ livello: pg.level, v });
            }
        }
        expect(voci).toHaveLength(40);
        risultati.push(esiti('scheda', caso, voci, inizio));
    }
    expect(risultati.flat()).toEqual([]);
});
