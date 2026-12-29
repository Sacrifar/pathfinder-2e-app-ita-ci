import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const cf = (name: string, level: number, choiceMap?: Record<string, string>, useRawId = false) => ({
    featId: useRawId ? feat(name).rawId : feat(name).id, level, source: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const mk = (level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
}) as unknown as Character;
const pool = (c: Character) => c.spellcasting?.focusPool;
const withCurrent = (c: Character, current: number): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current } },
});

/** Ricarica della scheda: salvataggio in localStorage (JSON) + prepareStoredCharacter, lo stesso della pagina. */
const loadLikeSheet = (stored: Character): Character => prepareStoredCharacter(JSON.parse(JSON.stringify(stored)));

describe('Champion 4: riserva 0/1 salvata, caricata al primo caricamento', () => {
    const champ = (extra: Partial<Character>): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Champion'), level: 4, feats: [], ...extra,
    }) as unknown as Character;
    const healDeity = () => getDeities().find(d => d.font === 'heal')!;

    it('con divinita` e incantesimo di devozione: 0/1 resta 0/1', () => {
        const base = champ({ deityId: healDeity().id });
        const first = recalculateCharacter(base);
        expect(first.spellcasting?.focusSpells?.length).toBeGreaterThan(0);
        expect(pool(first)).toEqual({ current: 1, max: 1 });
        expect(pool(loadLikeSheet(withCurrent(first, 0)))).toEqual({ current: 0, max: 1 });
        // ricarica ripetuta: sempre 0/1
        expect(pool(loadLikeSheet(loadLikeSheet(withCurrent(first, 0))))).toEqual({ current: 0, max: 1 });
    });

    it('senza divinita` con Scudi dello Spirito scelto: 0/1 resta 0/1 anche ricaricando due volte', () => {
        const first = recalculateCharacter(champ({ championDevotionChoice: 'shields' }));
        expect(first.spellcasting?.focusSpells ?? []).toHaveLength(1);
        expect(pool(first)).toEqual({ current: 1, max: 1 });
        const spent = withCurrent(first, 0);
        expect(pool(loadLikeSheet(spent))).toEqual({ current: 0, max: 1 });
        expect(pool(loadLikeSheet(loadLikeSheet(spent)))).toEqual({ current: 0, max: 1 });
    });

    it('senza divinita` e senza incantesimo scelto: nessuna riserva (i punti sono quanti gli incantesimi)', () => {
        expect(pool(recalculateCharacter(champ({})))?.max ?? 0).toBe(0);
    });

    it('senza divinita` con Scudi dello Spirito e la riserva piena: nessun cambiamento (1/1)', () => {
        const first = recalculateCharacter(champ({ championDevotionChoice: 'shields' }));
        expect(pool(loadLikeSheet(first))).toEqual({ current: 1, max: 1 });
    });
});

describe('ricarica della scheda: la riserva focus ricordata sopravvive', () => {
    const run = (useRawId: boolean) => {
        const feats = [
            cf('Bright Lion Dedication', 2, undefined, useRawId),
            cf('Blessing of the Sun Gods', 4, { sunGodsDomain: 'fire' }, useRawId),
        ];
        const full = loadLikeSheet(mk(4, feats));
        expect(pool(full)).toEqual({ current: 1, max: 1 });
        const spent = recalculateCharacter(withCurrent(full, 0));
        const down = recalculateCharacter({ ...spent, level: 3 });
        expect(pool(down)).toEqual({ current: 0, max: 0, dormantCurrent: 0, dormantMax: 1 });
        const reloaded = loadLikeSheet(down);
        // dormantMax (il massimo di prima) sopravvive alla ricarica come dormantCurrent
        expect(pool(reloaded)).toEqual({ current: 0, max: 0, dormantCurrent: 0, dormantMax: 1 });
        const up = recalculateCharacter({ ...reloaded, level: 4 });
        expect(pool(up)).toEqual({ current: 0, max: 1 });
        return { down, feats };
    };

    it('Guerriero 4 con Blessing of the Sun Gods: spendi, scendi a 3, ricarica, risali = 0/1', () => {
        run(false);
    });

    it('stesso giro con featId = Foundry _id (rawId)', () => {
        run(true);
    });

    it('fonte tolta a 3 dopo la spesa e ricarica: nessun residuo, come un PG che non l\'ha mai avuta', () => {
        const { down } = run(false);
        const removed = recalculateCharacter({ ...down, feats: [] } as Character);
        const reloaded = loadLikeSheet(removed);
        expect(pool(reloaded)?.dormantCurrent).toBeUndefined();
        expect(pool(reloaded)?.dormantMax).toBeUndefined();
        expect(reloaded.spellcasting).toEqual(loadLikeSheet(mk(3, [])).spellcasting);
    });
});
