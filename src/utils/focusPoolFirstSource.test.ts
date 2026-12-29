import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';

/** B078: «icona focus used appena creata la riserva». La prima volta che un PG ottiene una fonte di punti focus la riserva parte piena. */
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const sunGods = () => [
    { featId: feat('Bright Lion Dedication').id, level: 2, source: 'class' },
    { featId: feat('Blessing of the Sun Gods').id, level: 4, source: 'class', choiceMap: { sunGodsDomain: 'moon' } },
];
const fighter = (level: number, feats: unknown[] = []) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
}) as unknown as Character;
const pool = (c: Character) => c.spellcasting?.focusPool;

describe('B078: la riserva focus appena ottenuta parte piena', () => {
    it('PG senza riserva, poi si aggiunge la fonte: current === max === 1', () => {
        const before = recalculateCharacter(fighter(4));
        expect(pool(before)?.max ?? 0).toBe(0);
        const after = recalculateCharacter({ ...before, feats: sunGods() } as unknown as Character);
        expect(pool(after)).toEqual({ current: 1, max: 1 });
    });

    it('PG che sale di livello e ottiene la fonte per la prima volta: 1/1', () => {
        const low = recalculateCharacter(fighter(3, sunGods()));
        expect(pool(low)?.max ?? 0).toBe(0);
        expect(pool(recalculateCharacter({ ...low, level: 4 }))).toEqual({ current: 1, max: 1 });
    });

    it('PG con riserva {0, 0} salvata che ottiene la fonte: 1/1 (non 0/1)', () => {
        const base = recalculateCharacter(fighter(4));
        const stored = { ...base, spellcasting: { ...base.spellcasting!, focusPool: { current: 0, max: 0 } } } as Character;
        const after = recalculateCharacter({ ...stored, feats: sunGods() } as unknown as Character);
        expect(pool(after)).toEqual({ current: 1, max: 1 });
    });

    it('Campione al livello 1 senza riserva salvata (Scudi dello Spirito scelto): parte piena', () => {
        const champ = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Champion'), level: 1, feats: [], championDevotionChoice: 'shields',
        } as unknown as Character);
        expect(pool(champ)?.max).toBe(1);
        expect(pool(champ)?.current).toBe(pool(champ)?.max);
    });

    it('chi ha speso il punto non viene ripristinato dal ricalcolo (0/1 resta 0/1)', () => {
        const full = recalculateCharacter(fighter(4, sunGods()));
        const spent = { ...full, spellcasting: { ...full.spellcasting!, focusPool: { ...pool(full)!, current: 0 } } } as Character;
        expect(pool(recalculateCharacter(spent))).toEqual({ current: 0, max: 1 });
    });
});
