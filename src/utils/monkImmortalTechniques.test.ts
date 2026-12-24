import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import {
    applyImmortalTechniques,
    resetImmortalTechniquesRound,
    clearTemporaryHitPoints,
} from './monkImmortalTechniques';

const make = (temporary: number): Character =>
    ({ hitPoints: { current: 50, max: 80, temporary } }) as unknown as Character;

describe('Immortal Techniques', () => {
    it('imposta 20 PF temporanei e segna come usato', () => {
        const c = make(0);
        const r = applyImmortalTechniques(c);
        expect(r.hitPoints.temporary).toBe(20);
        expect(r.immortalTechniquesUsed).toBe(true);
        expect(c.hitPoints.temporary).toBe(0);
        expect(r.hitPoints.current).toBe(50);
    });

    it('non si sommano ai PF temporanei esistenti', () => {
        expect(applyImmortalTechniques(make(12)).hitPoints.temporary).toBe(20);
        expect(applyImmortalTechniques(make(30)).hitPoints.temporary).toBe(30);
    });

    it('azzera il flag a mano', () => {
        const r = resetImmortalTechniquesRound(applyImmortalTechniques(make(0)));
        expect(r.immortalTechniquesUsed).toBe(false);
        expect(r.hitPoints.temporary).toBe(20);
    });

    it('toglie i PF temporanei', () => {
        expect(clearTemporaryHitPoints(make(20)).hitPoints.temporary).toBe(0);
    });
});
