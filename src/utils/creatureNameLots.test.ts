/**
 * Lotti dei nomi italiani delle creature (docs/report/lotti-nomi-creature.md).
 * - Disciplina dei file: ogni nome sta nel file del SUO lotto e una chiave inglese sta in un posto solo (tabella storica, lotti, «original»).
 * - Elenco di lavoro: `$env:NOMI_LOTTO=3; npx vitest --run src/utils/creatureNameLots.test.ts --poolOptions.forks.maxForks=2` scrive
 *   `audit-out/nomi-creature-lotto-3.txt` con i nomi base del lotto 3 ancora senza resa (nome, quante creature, pack, «unique»).
 *   Senza la variabile il test scrive solo i conteggi per lotto nella console.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import creaturesIt from '../data/i18n/creatures-summon.json';
import original from '../data/i18n/creatures-original.json';
import vietati from '../i18n/glossario-vietati.json';
import { getCreatureIndex } from '../data/creatureIndex';
import { CREATURE_NAME_LOT_FILES, creatureNameLot } from './creatureNameLots';
import { creatureBaseName, creatureNameIt, hasCreatureBaseNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { strikeNameIt } from './summonLocalization';

const lower = (text: string) => text.trim().toLowerCase();

describe('lotti dei nomi delle creature: disciplina dei file', () => {
    it('ogni file ha names, strikes e original; i Colpi solo nel lotto 1', () => {
        expect(CREATURE_NAME_LOT_FILES).toHaveLength(6);
        CREATURE_NAME_LOT_FILES.forEach((lot, i) => {
            expect(typeof lot.names, `lotto ${i + 1}`).toBe('object');
            expect(typeof lot.strikes, `lotto ${i + 1}`).toBe('object');
            expect(Array.isArray(lot.original.names) && Array.isArray(lot.original.strikes), `lotto ${i + 1}`).toBe(true);
            if (i > 0) {
                expect(Object.keys(lot.strikes), `lotto ${i + 1}: i Colpi sono del lotto 1`).toEqual([]);
                expect(lot.original.strikes, `lotto ${i + 1}: i Colpi sono del lotto 1`).toEqual([]);
            }
        });
    });

    it('ogni nome (tradotto o lasciato in originale) sta nel file del suo lotto', () => {
        const misplaced: string[] = [];
        CREATURE_NAME_LOT_FILES.forEach((lot, i) => {
            for (const en of [...Object.keys(lot.names), ...lot.original.names]) {
                if (creatureNameLot(en) !== i + 1) misplaced.push(`${en}: in lotto-${i + 1}.json, va in lotto-${creatureNameLot(en)}.json`);
            }
        });
        expect(misplaced).toEqual([]);
    });

    it('rese italiane non vuote e senza spazi ai bordi; le chiavi sono nomi base (senza parentesi in coda)', () => {
        const bad: string[] = [];
        for (const lot of CREATURE_NAME_LOT_FILES) {
            for (const [en, it] of [...Object.entries(lot.names), ...Object.entries(lot.strikes)]) {
                if (!it || it !== it.trim() || en !== en.trim()) bad.push(`${en} -> «${it}»`);
            }
            for (const en of Object.keys(lot.names)) if (creatureBaseName(en) !== en) bad.push(`${en}: chiave con parentesi`);
        }
        expect(bad).toEqual([]);
    });

    it('una chiave inglese sta in un posto solo (tabella storica, lotti, elenchi «original»)', () => {
        const where = new Map<string, string[]>();
        const add = (kind: string, en: string, place: string) => {
            const k = `${kind}: ${lower(en)}`;
            where.set(k, [...(where.get(k) ?? []), place]);
        };
        for (const en of Object.keys(creaturesIt.names)) add('nome', en, 'creatures-summon.json');
        for (const en of Object.keys(creaturesIt.strikes)) add('Colpo', en, 'creatures-summon.json');
        for (const en of original.names) add('nome', en, 'creatures-original.json');
        for (const en of original.strikes) add('Colpo', en, 'creatures-original.json');
        CREATURE_NAME_LOT_FILES.forEach((lot, i) => {
            for (const en of Object.keys(lot.names)) add('nome', en, `lotto-${i + 1} names`);
            for (const en of lot.original.names) add('nome', en, `lotto-${i + 1} original`);
            for (const en of Object.keys(lot.strikes)) add('Colpo', en, `lotto-${i + 1} strikes`);
            for (const en of lot.original.strikes) add('Colpo', en, `lotto-${i + 1} original`);
        });
        // solo le chiavi dei lotti: la tabella storica ha già qualche voce sia tradotta sia «original» (Bulette, Roc…), fuori da questo lavoro
        const twice = [...where].filter(([, places]) => places.length > 1 && places.some(place => place.startsWith('lotto-'))).map(([k, places]) => `${k} ← ${places.join(' / ')}`);
        expect(twice).toEqual([]);
    });

    it('i nomi e i Colpi lasciati in originale dai lotti risultano tali', () => {
        for (const lot of CREATURE_NAME_LOT_FILES) {
            for (const en of lot.original.names) expect(isLeftOriginal('names', en), en).toBe(true);
            for (const en of lot.original.strikes) expect(strikeTableNameIt(en) ?? en, en).toBe(en);
        }
    });

    it('la regola dei lotti guarda l\'iniziale dell\'ultima parola', () => {
        expect(creatureNameLot('Skeleton Guard')).toBe(3);
        expect(creatureNameLot('Bone Cultist')).toBe(2);
        expect(creatureNameLot('Fire Cultist')).toBe(2);
        expect(creatureNameLot('Austral, The South Wind')).toBe(6);
        expect(creatureNameLot('Sea Serpent')).toBe(1);
        expect(creatureNameLot('Hellwasp Swarm')).toBe(1);
        expect(creatureNameLot('Ogre Warrior')).toBe(6);
        expect(creatureNameLot('Mitflit')).toBe(4);
        expect(creatureNameLot('Rhu-Chalik')).toBe(2);
        expect(creatureNameLot('287')).toBe(1);
        expect(creatureNameLot('Zecui')).toBe(6);
        expect(creatureNameLot('Nosoi')).toBe(5);
    });

    it('lotto 1: nomi e Colpi a schermo in italiano (anche Weak/Elite e qualificatori), quelli in originale invariati', () => {
        expect(creatureNameIt('Elite Palace Skelm')).toBe('Skelm di Palazzo Élite');
        expect(creatureNameIt('Weak Sea Devil Scout')).toBe('Esploratore Diavolo Marino Debole');
        expect(creatureNameIt('Captain Salah')).toBe('Capitana Salah'); // «Female centaur» nella descrizione Foundry
        expect(creatureNameIt('Mu Spore')).toBe('Spora Mu'); // tipo comune: si traduce anche se i testi lo lasciano in inglese
        // revisione della #538: Sneak = Ladruncolo (come Drow / Mitflit Sneak), Scavenger = Rovistatore (Razziatore è Reaver), titolo tradotto e nome proprio no
        expect(creatureNameIt('Ruthless Fetchling Sneak')).toBe('Ladruncolo Fetchling Spietato');
        expect(creatureNameIt('Bhanyada Scavenger')).toBe('Rovistatore Bhanyada');
        expect(creatureNameIt('Kaneepo the Slim')).toBe('Kaneepo lo Snello');
        expect(creatureNameIt('Princess Sweetie')).toBe('Principessa Sweetie');
        expect(strikeNameIt('Keen Striking Arquebus')).toBe('Archibugio Affilato Poderoso');
        expect(creatureNameIt('Locust Swarm')).toBe('Sciame di Locuste');
        expect(creatureNameIt('Shurrizih')).toBe('Shurrizih');
        expect(strikeNameIt('Pewter Mug')).toBe('Boccale di Peltro');
        expect(strikeNameIt('Naval Pike')).toBe('Picca Navale');
        expect(strikeNameIt('Wrathful Toss (piercing)')).toBe('Lancio Furente (Perforante)');
        expect(strikeNameIt('TWANG!')).toBe('TWANG!');
    });

    it('il nome si trova anche con maiuscole diverse da quelle della tabella', () => {
        // tabella: «Terra-cotta Soldier»; i dati hanno anche «Terra-Cotta Soldier»
        expect(creatureNameIt('Terra-Cotta Soldier')).toBe(creatureNameIt('Terra-cotta Soldier'));
        expect(creatureNameIt('Terra-Cotta Soldier')).not.toBe('Terra-Cotta Soldier');
        // lotto 6: tabella «Hound of Tindalos» / «Melody on the Wind», dati «Hound Of Tindalos» / «Melody On The Wind»
        expect(creatureNameIt('Hound Of Tindalos')).toBe(creatureNameIt('Hound of Tindalos'));
        expect(creatureNameIt('Hound Of Tindalos')).not.toBe('Hound Of Tindalos');
        expect(creatureNameIt('Elite Hound Of Tindalos')).toBe(`${creatureNameIt('Hound of Tindalos')} Élite`);
        expect(creatureNameIt('Melody On The Wind')).toBe(creatureNameIt('Melody on the Wind'));
        expect(creatureNameIt('Melody On The Wind')).not.toBe('Melody On The Wind');
        // vale anche per il conteggio dei lotti
        for (const name of ['Hound Of Tindalos', 'Elite Hound Of Tindalos', 'Melody On The Wind', 'Terra-Cotta Soldier']) {
            expect(hasCreatureBaseNameIt(name), name).toBe(true);
        }
    });

    it('una chiave della tabella storica con resa uguale all\'inglese conta come decisa (Chuul, Chimera)', () => {
        for (const name of ['Chuul', 'Chimera', 'Shade', 'Jann']) expect(hasCreatureBaseNameIt(name), name).toBe(true);
    });
});

describe('lotti dei nomi delle creature: elenco di lavoro', () => {
    it('nomi base dell\'archivio ancora senza resa, per lotto', async () => {
        const index = await getCreatureIndex();
        const rows = new Map<string, { count: number; packs: Set<string>; unique: number }>();
        for (const entry of index) {
            const base = creatureBaseName(entry.name);
            // decisa = tradotta (anche con la stessa grafia, «Shade», «Jann»), Weak/Elite o drago risolti, oppure «resta in originale»
            if (hasCreatureBaseNameIt(base)) continue;
            const row = rows.get(base) ?? { count: 0, packs: new Set<string>(), unique: 0 };
            row.count++;
            row.packs.add(entry.pack);
            if (entry.rarity === 'unique') row.unique++;
            rows.set(base, row);
        }
        const perLot = [1, 2, 3, 4, 5, 6].map(lot => [...rows].filter(([base]) => creatureNameLot(base) === lot));
        console.info(`nomi base senza resa: ${rows.size}; per lotto: ${perLot.map((list, i) => `${i + 1}=${list.length}`).join(' ')}`);
        const wanted = Number(process.env.NOMI_LOTTO);
        if (wanted >= 1 && wanted <= 6) {
            const lines = perLot[wanted - 1]
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([base, row]) => `${base}\t${row.count}\t${[...row.packs].join(',')}\t${row.unique === row.count ? 'unique' : ''}`);
            const out = path.resolve(__dirname, '..', '..', 'audit-out', `nomi-creature-lotto-${wanted}.txt`);
            fs.mkdirSync(path.dirname(out), { recursive: true });
            fs.writeFileSync(out, `nome base\tcreature\tpack\trarità\n${lines.join('\n')}\n`, 'utf8');
            console.info(`scritto ${out} (${lines.length} nomi)`);
        }
        // ogni nome cade in un lotto solo
        expect(perLot.reduce((sum, list) => sum + list.length, 0)).toBe(rows.size);
    });
});

describe('lotti dei nomi delle creature: organizzazioni tradotte (docs/GLOSSARIO-IT.md, riga 12)', () => {
    // La guardia glossarioVietati legge solo i *.it.json: le tabelle dei nomi si controllano qui, con la stessa regola.
    const rule = (vietati as { terms: Array<{ id: string; pattern: string; flags?: string }> }).terms.find((t) => t.id === 'org-organizzazioni-in-inglese');
    it('nessuna resa italiana (lotti e creatures-summon.json) contiene un\'organizzazione in inglese', () => {
        expect(rule).toBeDefined();
        const re = new RegExp(rule!.pattern, rule!.flags ?? 'u');
        const found: string[] = [];
        const check = (en: string, it: string) => { if (re.test(it)) found.push(`${en} -> ${it}`); };
        for (const lot of CREATURE_NAME_LOT_FILES) for (const [en, it] of [...Object.entries(lot.names), ...Object.entries(lot.strikes)]) check(en, it);
        for (const [en, it] of Object.entries((creaturesIt as { names: Record<string, string> }).names)) check(en, it);
        expect(found).toEqual([]);
    });
});

describe('tabelle dei Colpi: armi con Striking', () => {
    // Nelle tabelle dei Colpi (nome dell'attacco) la runa segue il nome e si accorda con lui, come nella prosa: «Spada del Tempio +1 Poderosa»,
    // «Artigli Selvaggi +1 Poderosi» (lotto 5; prima «… di Colpo Potente»).
    it('ogni resa dice «Poderoso», mai «Colpo Potente»', () => {
        const found: string[] = [];
        const check = (en: string, it: string) => { if (/\bStriking\b/.test(en) && !/(?<!di )\bPoderos[oaie]\b/.test(it)) found.push(`${en} -> ${it}`); };
        for (const lot of CREATURE_NAME_LOT_FILES) for (const [en, it] of Object.entries(lot.strikes)) check(en, it);
        for (const [en, it] of Object.entries((creaturesIt as { strikes: Record<string, string> }).strikes)) check(en, it);
        expect(found).toEqual([]);
    });
});
