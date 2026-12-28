// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { FILES_PER_CHUNK, IT_TRANSLATIONS_MAX_ENTRIES, creatureChunkName } from '../../vite-plugins/creature-texts-compact';

/* Creature L0b: i chunk dei testi delle creature. Il nome deve finire per `.it` (il service worker li riconosce da `.it-<hash>.js`: fuori dal
 * precache, nella cache `pf2e-it-translations`) e i file di una sessione non devono diventare un chunk per file (maxEntries della cache, vite.config.ts). */
const id = (kind: 'names' | 'compact', folder: string, file: string) => `\0creature-texts:${kind}:C:/repo/src/data/i18n/${folder}/${file}.it.json.js`;

describe('creatureChunkName', () => {
    it('gli altri moduli non sono toccati', () => {
        expect(creatureChunkName('C:/repo/src/data/i18n/creatures-summon-texts/lotto-1.it.json')).toBeUndefined();
        expect(creatureChunkName('C:/repo/node_modules/react/index.js')).toBeUndefined();
    });

    it('i nomi in un chunk solo; evocati e bestiario insieme', () => {
        expect(creatureChunkName(id('names', 'creatures-summon-texts', 'lotto-1'))).toBe('creature-names.it');
        expect(creatureChunkName(id('names', 'creatures-mc-texts', 't07'))).toBe('creature-names.it');
        expect(creatureChunkName(id('compact', 'creatures-summon-texts', 'lotto-3'))).toBe('creature-texts-base.it');
        expect(creatureChunkName(id('compact', 'creatures-bestiary-texts', 'lotto-2'))).toBe('creature-texts-base.it');
    });

    it('mc, extra e descrizioni a gruppi di 5 file: i 15 lotti T e i 23 D stanno in pochi chunk', () => {
        const mc = new Set(Array.from({ length: 15 }, (_, i) => creatureChunkName(id('compact', 'creatures-mc-texts', `t${String(i + 1).padStart(2, '0')}`))));
        expect([...mc].sort()).toEqual(['creature-mc-0.it', 'creature-mc-1.it', 'creature-mc-2.it']);
        const desc = new Set(Array.from({ length: 23 }, (_, i) => creatureChunkName(id('compact', 'creatures-descriptions', `d${String(i + 1).padStart(2, '0')}`))));
        expect(desc.size).toBe(5);
        expect(creatureChunkName(id('compact', 'creatures-extra-texts', 'x01'))).toBe('creature-extra-0.it');
        // N5: i 10 lotti E delle altre evocazioni (`creatures-evoc-texts/e01…e10`) in 2 chunk
        const evoc = new Set(Array.from({ length: 10 }, (_, i) => creatureChunkName(id('compact', 'creatures-evoc-texts', `e${String(i + 1).padStart(2, '0')}`))));
        expect([...evoc].sort()).toEqual(['creature-evoc-0.it', 'creature-evoc-1.it']);
        // tutti finiscono per `.it`, come vuole l'espressione del service worker
        for (const name of [...mc, ...desc, ...evoc]) expect(name).toMatch(/\.it$/);
    });

    it('i chunk di tutte le cartelle di oggi, più i futuri, restano sotto il limite della cache del service worker', () => {
        // 1 nomi + 1 base + 3 mc + 1 extra + 5 descrizioni + 2 evoc = 13 chunk, più gli 8 altri `.it` (import dinamici, build del 2026-12-05): sotto IT_TRANSLATIONS_MAX_ENTRIES (guardia più sotto)
        const names = new Set<string | undefined>([creatureChunkName(id('names', 'creatures-summon-texts', 'lotto-1')), creatureChunkName(id('compact', 'creatures-summon-texts', 'lotto-1'))]);
        for (let i = 1; i <= 15; i++) names.add(creatureChunkName(id('compact', 'creatures-mc-texts', `t${i}`)));
        for (let i = 1; i <= 23; i++) names.add(creatureChunkName(id('compact', 'creatures-descriptions', `d${i}`)));
        names.add(creatureChunkName(id('compact', 'creatures-extra-texts', 'x01')));
        for (let i = 1; i <= 10; i++) names.add(creatureChunkName(id('compact', 'creatures-evoc-texts', `e${i}`)));
        expect(names.size).toBeLessThanOrEqual(13);
    });

    it('la tranche 2 a gruppi di 10 file: i 76 lotti l01…l76 in 8 chunk', () => {
        const tranche = new Set(Array.from({ length: 76 }, (_, i) => creatureChunkName(id('compact', 'creatures-tranche-texts', `l${String(i + 1).padStart(2, '0')}`))));
        expect(tranche.size).toBe(8);
        expect(creatureChunkName(id('compact', 'creatures-tranche-texts', 'l10'))).toBe('creature-tranche-0.it');
        expect(creatureChunkName(id('compact', 'creatures-tranche-texts', 'l11'))).toBe('creature-tranche-1.it');
        expect(FILES_PER_CHUNK.tranche).toBe(10);
    });

    it('T22: i file n<lotto><sotto-lotto>-NN (testi a lotti paralleli) un chunk per lotto, non uno solo per il numero finale', () => {
        expect(creatureChunkName(id('compact', 'creatures-descriptions', 'n1a-01'))).toBe('creature-descriptions-n1.it');
        expect(creatureChunkName(id('compact', 'creatures-descriptions', 'n1c-04'))).toBe('creature-descriptions-n1.it');
        expect(creatureChunkName(id('compact', 'creatures-descriptions', 'n6c-04'))).toBe('creature-descriptions-n6.it');
        // i testi di capacità sono pochi: un chunk per tutti i lotti (con uno per lotto il totale supera il limite della cache)
        expect(creatureChunkName(id('compact', 'creatures-tranche-texts', 'n1a-01'))).toBe('creature-tranche-n.it');
        expect(creatureChunkName(id('compact', 'creatures-tranche-texts', 'n6c-04'))).toBe('creature-tranche-n.it');
        // i file d01…d23 e l01…l76 restano a gruppi come prima
        expect(creatureChunkName(id('compact', 'creatures-descriptions', 'd01'))).toBe('creature-descriptions-0.it');
        const desc = new Set(PLANNED_N_FILES.map(f => creatureChunkName(id('compact', 'creatures-descriptions', f))));
        expect(desc.size).toBe(6);
    });

    it('tutti i chunk `.it` previsti stanno nella cache del service worker con un margine: cartelle di oggi più i file in arrivo', () => {
        // ogni cartella con i file di oggi, e quelle previste fino al numero di file del piano (anche se oggi non esistono)
        // lo stesso schema dei glob di creatureTextLoaders.ts (`creatures-*-texts`, `creatures-descriptions`): anche nomi con trattini o cifre
        const folders = readdirSync(I18N, { withFileTypes: true }).filter(e => e.isDirectory() && /^creatures-(?:.+-texts|descriptions)$/.test(e.name)).map(e => e.name);
        const creature = new Set<string | undefined>();
        for (const folder of new Set([...folders, ...Object.keys(PLANNED_FILES)])) {
            const today = existsSync(path.join(I18N, folder)) ? readdirSync(path.join(I18N, folder)).filter(f => f.endsWith('.it.json')).map(f => f.slice(0, -'.it.json'.length)) : [];
            const planned = Array.from({ length: PLANNED_FILES[folder] ?? 0 }, (_, i) => `f${String(i + 1).padStart(2, '0')}`);
            // T22: i file dei lotti paralleli (n1a-01…n6c-04) previsti in descrizioni e tranche, anche se oggi non ci sono tutti
            const plannedN = folder === 'creatures-descriptions' || folder === 'creatures-tranche-texts' ? PLANNED_N_FILES : [];
            for (const file of [...today, ...planned, ...plannedN]) {
                creature.add(creatureChunkName(id('names', folder, file)));
                creature.add(creatureChunkName(id('compact', folder, file)));
            }
        }
        expect(creature.has(undefined)).toBe(false);
        // gli altri chunk `.it`: un import dinamico di un `*.it.json` = un chunk `<nome>.it-<hash>.js` (verificato sulla build, docs/report/chunk-tranche.md)
        const others = new Set(sourceFiles(path.resolve(__dirname, '..')).flatMap(file => [...readFileSync(file, 'utf8').matchAll(/import\(\s*['"]([^'"]+\.it\.json)['"]\s*\)/g)].map(m => path.basename(m[1]))));
        expect(others.size).toBeGreaterThan(0);
        const total = creature.size + others.size;
        expect(total + MARGIN, `${creature.size} chunk delle creature + ${others.size} altri + margine ${MARGIN}`).toBeLessThanOrEqual(IT_TRANSLATIONS_MAX_ENTRIES);
    });
});

const I18N = path.resolve(__dirname, '..', 'data', 'i18n');
/** File previsti per cartella, oltre a quelli di oggi: la tranche 2 fino a 76 lotti (docs/report/piano-tranche-2.md), le descrizioni fino a 23 */
const PLANNED_FILES: Record<string, number> = { 'creatures-tranche-texts': 76, 'creatures-descriptions': 23 };
/** I file dei testi a lotti paralleli (docs/report/lotti-testi-creature.md): 6 lotti x 3 sotto-lotti, un nome per sotto-lotto basta (il chunk è per lotto) */
const PLANNED_N_FILES = [1, 2, 3, 4, 5, 6].flatMap(lot => ['a', 'b', 'c'].map(sub => `n${lot}${sub}-01`));
/** Posti liberi da lasciare nella cache: nuovi file di traduzione o nuove cartelle senza toccare il limite */
const MARGIN = 8;
/** I file .ts/.tsx dell'app, senza test, audit e fixture */
function sourceFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) return e.name === 'audit' || e.name === '__fixtures__' || e.name === 'node_modules' ? [] : sourceFiles(full);
        return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [full] : [];
    });
}
