import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { migrateCharacter } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { withFocusPoints } from './focusRecovery';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const cf = (name: string, level: number, choiceMap?: Record<string, string>) => ({
    featId: feat(name).id, level, source: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const mk = (level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
}) as unknown as Character;
const pool = (c: Character) => c.spellcasting?.focusPool;
const withCurrent = (c: Character, current: number): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current } },
});

describe('la riserva focus e` stato di gioco: il ricalcolo la conserva', () => {
    // Blessing of the Sun Gods (talento di livello 4): riserva 1 dal livello 4, nessuna prima
    const feats = [cf('Bright Lion Dedication', 2), cf('Blessing of the Sun Gods', 4, { sunGodsDomain: 'moon' })];

    it('stesso livello: un punto speso resta speso', () => {
        const full = recalculateCharacter(mk(4, feats));
        expect(pool(full)).toEqual({ current: 1, max: 1 });
        const spent = recalculateCharacter(withCurrent(full, 0));
        expect(pool(spent)?.current).toBe(0);
    });

    it('scende sotto il talento (massimo 0) e risale: il punto speso resta speso', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        expect(pool(down)?.max).toBe(0);
        const up = recalculateCharacter({ ...down, level: 4 });
        expect(pool(up)).toEqual({ current: 0, max: 1 });
    });

    it('scende sotto il talento e risale con la riserva piena: resta piena', () => {
        const full = recalculateCharacter(mk(4, feats));
        const up = recalculateCharacter({ ...recalculateCharacter({ ...full, level: 3 }), level: 4 });
        expect(pool(up)).toEqual({ current: 1, max: 1 });
    });

    it('dopo un riposo/refocus (current = max, come fa RestModal) la riserva resta piena e il ricordo del livello basso sparisce', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        expect(pool(down)?.dormantCurrent).toBe(0);
        const up = recalculateCharacter({ ...down, level: 4 });
        expect(pool(up)?.dormantCurrent).toBeUndefined();
        // il pulsante Riposo/Refocus riempie: current = max (RestModal.tsx, handleRest)
        const rested = recalculateCharacter(withCurrent(up, pool(up)!.max));
        expect(pool(rested)).toEqual({ current: 1, max: 1 });
    });

    it('ricarica/import (migrateCharacter, via JSON) conserva il ricordo: risalendo resta 0/1', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        expect(pool(down)?.dormantCurrent).toBe(0);
        const reloaded = migrateCharacter(JSON.parse(JSON.stringify(down)));
        expect(pool(reloaded)?.dormantCurrent).toBe(0);
        const up = recalculateCharacter({ ...reloaded, level: 4 });
        expect(pool(up)).toEqual({ current: 0, max: 1 });
    });

    it('riposo a livello basso poi risalita: 1/1 (withFocusPoints toglie il ricordo)', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        const rested: Character = {
            ...down, spellcasting: withFocusPoints(down.spellcasting!, down.spellcasting!.focusPool!.max),
        };
        expect(pool(rested)?.dormantCurrent).toBeUndefined();
        const up = recalculateCharacter({ ...rested, level: 4 });
        expect(pool(up)).toEqual({ current: 1, max: 1 });
    });

    it('withFocusPoints (ogni recupero) imposta current fra 0 e il massimo, toglie i ricordi e le fonti della spesa, tiene il resto', () => {
        const blocco = { ...createEmptyCharacter().spellcasting!, focusSpells: ['x'], focusSpentSources: { feats: [], other: 1 } };
        const dopo = (focusPool: NonNullable<typeof blocco.focusPool>, current: number) => withFocusPoints({ ...blocco, focusPool }, current);
        const { focusSpentSources: _fonti, ...resto } = blocco;
        expect(dopo({ current: 0, max: 0, dormantCurrent: 0 }, 0)).toEqual({ ...resto, focusPool: { current: 0, max: 0 } });
        expect(dopo({ current: 1, max: 3, dormantCurrent: 0, dormantMax: 2, dormantNew: 1, spentBeyondMax: 1 }, 2)).toEqual({ ...resto, focusPool: { current: 2, max: 3 } });
        expect(dopo({ current: 1, max: 2 }, 5).focusPool).toEqual({ current: 2, max: 2 });
        expect(dopo({ current: 1, max: 2 }, -1).focusPool).toEqual({ current: 0, max: 2 });
        // Recupero parziale senza altri ricordi: è la spesa di prima che continua. Pieno, o con un altro massimo, no
        expect(dopo({ current: 0, max: 3 }, 1)).toEqual({ ...blocco, focusPool: { current: 1, max: 3 } });
        expect(dopo({ current: 0, max: 3 }, 3)).toEqual({ ...resto, focusPool: { current: 3, max: 3 } });
        expect(withFocusPoints({ ...blocco, focusPool: { current: 0, max: 2 } }, 1, 3)).toEqual({ ...resto, focusPool: { current: 1, max: 3 } });
    });

    it('una riserva appena nata parte piena', () => {
        expect(pool(recalculateCharacter(mk(4, feats)))).toEqual({ current: 1, max: 1 });
    });
});

describe('fonte tolta: nessun residuo nella riserva', () => {
    const feats = [cf('Bright Lion Dedication', 2), cf('Blessing of the Sun Gods', 4, { sunGodsDomain: 'moon' })];

    it('talento tolto dopo la spesa: focusPool uguale a quello del PG base', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const removed = recalculateCharacter({ ...spent, feats: [] } as Character);
        const base = recalculateCharacter(mk(4, []));
        expect(pool(removed)?.dormantCurrent).toBeUndefined();
        expect(pool(removed)).toEqual(pool(base));
    });

    it('scende a 3 (dormantCurrent 0), poi il talento viene tolto: nessun dormantCurrent', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        expect(pool(down)?.dormantCurrent).toBe(0);
        const removed = recalculateCharacter({ ...down, feats: [] } as Character);
        expect(pool(removed)?.dormantCurrent).toBeUndefined();
        expect(pool(removed)).toEqual(pool(recalculateCharacter(mk(3, []))));
    });

    it('talento tolto dopo la spesa e riaggiunto al 4: riserva piena 1/1', () => {
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, feats)), 0));
        const removed = recalculateCharacter({ ...spent, feats: [] } as Character);
        const readded = recalculateCharacter({ ...removed, feats } as unknown as Character);
        expect(pool(readded)).toEqual({ current: 1, max: 1 });
    });

    it('stesse sequenze con featId = Foundry _id (rawId) invece dello slug', () => {
        const rawFeats = feats.map(f => ({ ...f, featId: getFeats().find(d => d.id === f.featId)!.rawId }));
        const spent = recalculateCharacter(withCurrent(recalculateCharacter(mk(4, rawFeats)), 0));
        expect(pool(spent)).toEqual({ current: 0, max: 1 });
        const down = recalculateCharacter({ ...spent, level: 3 });
        // B1-ter: il ricordo porta anche il massimo di prima (dormantMax)
        expect(pool(down)).toEqual({ current: 0, max: 0, dormantCurrent: 0, dormantMax: 1 });
        const removed = recalculateCharacter({ ...down, feats: [] } as Character);
        expect(pool(removed)?.dormantCurrent).toBeUndefined();
        expect(pool(removed)?.dormantMax).toBeUndefined();
        const readded = recalculateCharacter({ ...removed, level: 4, feats: rawFeats } as unknown as Character);
        expect(pool(readded)).toEqual({ current: 1, max: 1 });
    });

    it('dedizione con focus (Bard + talento focus) aggiunta e rimossa: nessun residuo', () => {
        const withBard = [
            { featId: feat('Bard Dedication').id, level: 2, source: 'class' },
            { featId: feat('Lingering Composition').id, level: 4, source: 'class' },
        ];
        const added = recalculateCharacter(mk(4, withBard));
        expect(pool(added)?.max).toBeGreaterThan(0);
        const spent = recalculateCharacter(withCurrent(added, 0));
        const removed = recalculateCharacter({ ...spent, feats: [] } as Character);
        const base = recalculateCharacter(mk(4, []));
        expect(pool(removed)?.dormantCurrent).toBeUndefined();
        expect(pool(removed)).toEqual(pool(base));
    });
});

describe('massimo che cambia con riserva > 0 (Listener\'s Boon due volte: massimo 2)', () => {
    const feats = [
        cf('Campfire Chronicler Dedication', 2),
        cf("Listener's Boon", 4, { listenersBoonDomain: 'travel' }),
        cf("Listener's Boon", 6, { listenersBoonDomain: 'fire' }),
    ];
    it('2/2 con current 0: stesso livello, giu` a max 1, su: sempre 0', () => {
        const base = recalculateCharacter(mk(8, feats));
        expect(pool(base)?.max).toBe(2);
        const spent = withCurrent(base, 0);
        expect(pool(recalculateCharacter(spent))?.current).toBe(0);
        const down = recalculateCharacter({ ...spent, level: 5 });
        // F-10: il punto speso che non entra più nel massimo è ricordato insieme al massimo, così risalendo resta speso
        expect(pool(down)).toEqual({ current: 0, max: 1, dormantCurrent: 0, dormantMax: 2 });
        const up = recalculateCharacter({ ...down, level: 8 });
        expect(pool(up)).toEqual({ current: 0, max: 2 });
    });
    it('current 2 e massimo che scende a 1: current 1', () => {
        const base = recalculateCharacter(mk(8, feats));
        expect(pool(base)?.current).toBe(2);
        const down = recalculateCharacter({ ...base, level: 5 });
        expect(pool(down)).toEqual({ current: 1, max: 1 });
        const up = recalculateCharacter({ ...down, level: 8 });
        // F-10: nessun punto era speso, quindi il punto che torna con il massimo è disponibile (prima restava 1/2)
        expect(pool(up)).toEqual({ current: 2, max: 2 });
    });
    it('B1 revisione #662: 1/2, giu` a max 1, giu` a 0, su a 2 (1/2) e una terza fonte: 2/3, non 1/3', () => {
        const half = withCurrent(recalculateCharacter(mk(8, feats)), 1);
        const d1 = recalculateCharacter({ ...half, level: 5 });
        expect(pool(d1)).toEqual({ current: 1, max: 1, dormantCurrent: 1, dormantMax: 2 });
        const d0 = recalculateCharacter({ ...d1, level: 3 });
        expect(pool(d0)?.max).toBe(0);
        const up = recalculateCharacter({ ...d0, level: 8 });
        // il punto speso e` gia` contato nel ricordo (dormantCurrent): niente spentBeyondMax residuo
        expect(pool(up)).toEqual({ current: 1, max: 2 });
        const third = [...feats, cf("Listener's Boon", 8, { listenersBoonDomain: 'water' })] as unknown as Character['feats'];
        const grown = recalculateCharacter({ ...up, feats: third });
        expect(pool(grown)).toEqual({ current: 2, max: 3, dormantCurrent: 1, dormantMax: 2 });
    });
    it('B1-bis revisione #662: 1/2, livelli 8 → 5 → 3 → 5 → 8: il punto speso non torna mai', () => {
        const half = withCurrent(recalculateCharacter(mk(8, feats)), 1);
        const l5 = recalculateCharacter({ ...half, level: 5 });
        expect(pool(l5)).toEqual({ current: 1, max: 1, dormantCurrent: 1, dormantMax: 2 });
        const l3 = recalculateCharacter({ ...l5, level: 3 });
        expect(pool(l3)?.max).toBe(0);
        // torno a un massimo piu` basso (1): il punto speso non entra ancora, resta ricordato
        const back5 = recalculateCharacter({ ...l3, level: 5 });
        expect(pool(back5)).toEqual({ current: 1, max: 1, dormantCurrent: 1, dormantMax: 2 });
        const back8 = recalculateCharacter({ ...back5, level: 8 });
        expect(pool(back8)).toEqual({ current: 1, max: 2 });
    });
    it('B1-ter revisione #662: 1/1 pieno al 5°, 3° (max 0), poi 8°: 2/2 come sul percorso diretto 5 → 8', () => {
        const full5 = recalculateCharacter(mk(5, feats));
        expect(pool(full5)).toEqual({ current: 1, max: 1 });
        const l3 = recalculateCharacter({ ...full5, level: 3 });
        expect(pool(l3)).toEqual({ current: 0, max: 0, dormantCurrent: 1, dormantMax: 1 });
        const l8 = recalculateCharacter({ ...l3, level: 8 });
        expect(pool(l8)).toEqual({ current: 2, max: 2 });
        expect(pool(recalculateCharacter({ ...full5, level: 8 }))).toEqual({ current: 2, max: 2 });
    });
    it('B1-ter: 1/2 al 8°, 3°, poi di nuovo 8° (1/2) o con una terza fonte (2/3)', () => {
        const half = withCurrent(recalculateCharacter(mk(8, feats)), 1);
        const l3 = recalculateCharacter({ ...half, level: 3 });
        expect(pool(l3)).toEqual({ current: 0, max: 0, dormantCurrent: 1, dormantMax: 2 });
        const back = recalculateCharacter({ ...l3, level: 8 });
        expect(pool(back)).toEqual({ current: 1, max: 2 });
        const third = [...feats, cf("Listener's Boon", 8, { listenersBoonDomain: 'water' })] as unknown as Character['feats'];
        expect(pool(recalculateCharacter({ ...l3, level: 8, feats: third }))).toEqual({ current: 2, max: 3, dormantCurrent: 1, dormantMax: 2 });
    });

    // Tabella: ogni percorso di 3-4 livelli tra le soglie 3 (massimo 0), 5 (massimo 1) e 8 (massimo 2), partendo da 5 o da 8,
    // pieno o con un punto speso: passare per lo 0 deve dare lo stesso risultato del percorso senza le tappe a 3
    describe('passare per lo 0 equivale al percorso diretto (tabella)', () => {
        const levels = [3, 5, 8];
        const paths: number[][] = [];
        const build = (acc: number[], len: number) => {
            if (acc.length === len) { paths.push(acc); return; }
            for (const l of levels) build([...acc, l], len);
        };
        build([], 3);
        build([], 4);
        const cases = paths.filter(p => p[0] !== 3 && p.includes(3) && p[p.length - 1] !== 3);
        const run = (start: number, spent: boolean, path: number[]) => {
            let c = recalculateCharacter(mk(start, feats));
            if (spent) c = withCurrent(c, Math.max(0, (pool(c)?.max ?? 0) - 1));
            for (const l of path) c = recalculateCharacter({ ...c, level: l });
            return pool(c);
        };
        for (const spent of [false, true]) {
            for (const path of cases) {
                it(`${spent ? 'un punto speso' : 'pieno'}: ${path.join(' → ')} = ${path.filter(l => l !== 3).join(' → ')}`, () => {
                    const start = path[0];
                    const direct = path.filter(l => l !== 3);
                    expect(run(start, spent, path.slice(1))).toEqual(run(start, spent, direct.slice(1)));
                });
            }
        }
    });
    it('F-10: 1/2 (un punto speso), giu` a max 1 e su: resta 1/2, non si riempie', () => {
        const base = recalculateCharacter(mk(8, feats));
        const half = withCurrent(base, 1);
        const down = recalculateCharacter({ ...half, level: 5 });
        expect(pool(down)).toEqual({ current: 1, max: 1, dormantCurrent: 1, dormantMax: 2 });
        const up = recalculateCharacter({ ...down, level: 8 });
        expect(pool(up)).toEqual({ current: 1, max: 2 });
    });
});
