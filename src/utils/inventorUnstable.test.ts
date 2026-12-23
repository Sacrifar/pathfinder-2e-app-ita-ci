import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import {
    getUnstableFlatDC, getUnstableFailureDamage, isInnovationMalfunctioning, canUseUnstable, setInnovationMalfunctioning,
} from './inventorUnstable';

const base = (level: number, crafting = 'trained') =>
    ({ level, skills: [{ name: 'Crafting', proficiency: crafting }], activeToggles: [] } as unknown as Character);

describe('inventorUnstable', () => {
    it('DC 15, 13 se legendario in Artigianato', () => {
        expect(getUnstableFlatDC(base(5))).toBe(15);
        expect(getUnstableFlatDC(base(20, 'legendary'))).toBe(13);
    });
    it('danno da fallimento critico = metà livello', () => {
        expect(getUnstableFailureDamage(base(9))).toBe(4);
        expect(getUnstableFailureDamage(base(20))).toBe(10);
        expect(getUnstableFailureDamage(base(1))).toBe(1);
    });
    it('toggle malfunzionamento immutabile', () => {
        const c = base(5);
        const on = setInnovationMalfunctioning(c, true);
        expect(isInnovationMalfunctioning(on)).toBe(true);
        expect(canUseUnstable(on)).toBe(false);
        expect(c.activeToggles).toEqual([]);
        expect(isInnovationMalfunctioning(setInnovationMalfunctioning(on, false))).toBe(false);
    });
});
