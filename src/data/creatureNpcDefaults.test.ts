import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCreatureIndex, loadCreature } from './creatureIndex';
import { NPC_DEFAULT_SLUGS, isNpcByDefault, withNpcDefault } from './creatureNpcDefaults';
import { foundryCreatureToGMMonster } from '../utils/foundryCreatureToGMMonster';
import { cleanGMMonster } from '../utils/gmMonsterStorage';

describe('creatureNpcDefaults: coerenza con l\'indice', () => {
    it('l\'elenco non è vuoto e ogni slug è unico', () => {
        expect(NPC_DEFAULT_SLUGS.length).toBeGreaterThan(0);
        const doppi = NPC_DEFAULT_SLUGS.filter((slug, i) => NPC_DEFAULT_SLUGS.indexOf(slug) !== i);
        expect(doppi).toEqual([]);
    });

    it('ogni slug esiste nell\'indice ed è una creatura unica', async () => {
        const byId = new Map((await getCreatureIndex()).map(entry => [entry.id, entry]));
        const mancanti = NPC_DEFAULT_SLUGS.filter(slug => !byId.has(slug));
        expect(mancanti).toEqual([]);
        const nonUniche = NPC_DEFAULT_SLUGS.filter(slug => byId.get(slug)?.rarity !== 'unique');
        expect(nonUniche).toEqual([]);
    });

    it('l\'elenco è in ordine alfabetico (diff leggibili)', () => {
        expect([...NPC_DEFAULT_SLUGS]).toEqual([...NPC_DEFAULT_SLUGS].sort());
    });

    it('coincide con le righe alleato/neutrale dei TSV (certezza non bassa; la seconda passata sostituisce il primo giro)', () => {
        const dir = join(process.cwd(), 'docs', 'report', 'png-unici-classificazione');
        const leggi = (d: string) => readdirSync(d).filter(f => f.endsWith('.tsv'))
            .flatMap(f => readFileSync(join(d, f), 'utf8').split(/\r?\n/).filter(l => l.trim()));
        const righe = new Map<string, string[]>();
        for (const riga of [...leggi(dir), ...leggi(join(dir, 'seconda-passata'))]) {
            const col = riga.split('\t');
            righe.set(col[0], col); // l'ultima vince: seconda passata dopo il primo giro
        }
        const daTsv = [...righe.values()]
            .filter(c => (c[3] === 'alleato' || c[3] === 'neutrale') && c[6] !== 'bassa')
            .map(c => c[0]).sort();
        expect(daTsv).toEqual([...NPC_DEFAULT_SLUGS].sort());
    });
});

describe('creatureNpcDefaults: default alla copia', () => {
    const inList = NPC_DEFAULT_SLUGS[0];

    it('isNpcByDefault: vero per lo slug dell\'elenco, falso per una creatura comune e per uno slug inventato', () => {
        expect(isNpcByDefault(inList)).toBe(true);
        expect(isNpcByDefault('goblin-warrior')).toBe(false);
        expect(isNpcByDefault('db:' + inList)).toBe(false);
    });

    it('withNpcDefault: mostro dell\'elenco → isNpc true, sopravvive a cleanGMMonster (salvataggio)', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature(inList))!, { id: `db:${inList}` });
        expect(monster.isNpc).toBeUndefined();
        const withDefault = withNpcDefault(monster, inList);
        expect(withDefault.isNpc).toBe(true);
        expect(withDefault.name).toBe(monster.name);
        expect(cleanGMMonster(withDefault).isNpc).toBe(true);
    });

    it('withNpcDefault: creatura fuori elenco → stesso oggetto, nessun campo isNpc (mai false)', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature('goblin-warrior'))!, { id: 'db:goblin-warrior' });
        const result = withNpcDefault(monster, 'goblin-warrior');
        expect(result).toBe(monster);
        expect('isNpc' in result).toBe(false);
    });
});
