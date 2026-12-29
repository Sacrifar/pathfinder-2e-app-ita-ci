import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import {
    applyPoisonWeapon, clearPoisonWeapon, getPoisonWeaponMax, getPoisonWeaponRemaining, getPoisonWeaponModifiers,
    setStratagemAllies, setStratagemUsed, getStratagemAllies, getStratagemUsed, resetRogueOnRest,
} from './rogueDailyResources';

const rogue = classes.find(c => c.name === 'Rogue')!;
const feat = (featId: string) => ({ featId, level: 4, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
const base = (level: number, feats: string[]): Character => ({ ...createEmptyCharacter(), classId: rogue.id, level, feats: feats.map(feat) } as Character);

describe('Poison Weapon counter', () => {
    it('prepares one poison per level; applying spends one and adds a 1d4 poison tick', () => {
        const c = base(5, ['poison-weapon']);
        expect(getPoisonWeaponMax(c)).toBe(5);
        expect(getPoisonWeaponModifiers(c)).toEqual([]);
        const a = applyPoisonWeapon(c);
        expect(getPoisonWeaponRemaining(a)).toBe(4);
        expect(getPoisonWeaponModifiers(a)[0]).toMatchObject({ dice: '1d4', damageType: 'poison', selectors: ['damage'] });
        expect(applyPoisonWeapon(a)).toBe(a);
        const cleared = clearPoisonWeapon(a);
        expect(getPoisonWeaponModifiers(cleared)).toEqual([]);
        expect(getPoisonWeaponRemaining(cleared)).toBe(4);
    });
    it('Improved Poison Weapon: 2d4; Deadly Poison Weapon: 4d4 (by slug or Foundry id), only from their level', () => {
        const tick = (level: number, feats: string[], entryLevel = 4) => {
            const c = { ...base(level, []), feats: feats.map(f => ({ ...feat(f), level: f === feats[0] ? 4 : entryLevel })) } as Character;
            return getPoisonWeaponModifiers(applyPoisonWeapon(c))[0];
        };
        expect(tick(8, ['poison-weapon', 'improved-poison-weapon'], 8)).toMatchObject({ dice: '2d4', nameIt: 'Avvelenare Arma (2d4 veleno)', name: 'Poison Weapon (2d4 poison)' });
        expect(tick(8, ['poison-weapon', '9Eufa07qvXG41QmG'], 8).dice).toBe('2d4');
        expect(tick(12, ['poison-weapon', 'improved-poison-weapon', 'deadly-poison-weapon'], 8).dice).toBe('4d4');
        expect(tick(12, ['poison-weapon', 'AYXherMu9gFTyXjp'], 12).dice).toBe('4d4');
        // A feat taken at a level above the character's gives nothing (the sheet is also the builder)
        expect(tick(7, ['poison-weapon', 'improved-poison-weapon'], 8).dice).toBe('1d4');
    });
    it('Poisoned Sticks and Stones: one poison per level, 1d4 only on slings and blowguns; with Poison Weapon on any weapon, no extra poisons', () => {
        const sling = { group: 'sling', baseItem: 'sling', id: 'sling' };
        const blowgun = getWeapons().find(w => w.name === 'Blowgun')!;
        const dagger = { group: 'knife', baseItem: 'dagger', id: 'dagger' };
        for (const id of ['poisoned-sticks-and-stones', 'U3YVN5oOd4mf18ry']) {
            const a = applyPoisonWeapon(base(6, ['guerrilla-dedication', id]));
            expect(getPoisonWeaponRemaining(a)).toBe(5);
            expect(getPoisonWeaponModifiers(a, sling)[0]).toMatchObject({ dice: '1d4', nameIt: 'Bastoni e Pietre Avvelenati (1d4 veleno)' });
            expect(getPoisonWeaponModifiers(a, blowgun)).toHaveLength(1);
            expect(getPoisonWeaponModifiers(a, dagger)).toEqual([]);
        }
        const both = applyPoisonWeapon(base(6, ['guerrilla-dedication', 'poisoned-sticks-and-stones', 'poison-weapon']));
        expect(getPoisonWeaponMax(both)).toBe(6);
        expect(getPoisonWeaponModifiers(both, dagger)[0]).toMatchObject({ nameIt: 'Avvelenare Arma (1d4 veleno)' });
    });
    it('does nothing without the feat or without poisons left; accepts the Foundry id', () => {
        const none = base(5, []);
        expect(applyPoisonWeapon(none)).toBe(none);
        const empty = { ...base(4, ['ALbosSUygdq4T1Yk']), roguePoisonWeaponUsed: 4 } as Character;
        expect(getPoisonWeaponRemaining(empty)).toBe(0);
        expect(applyPoisonWeapon(empty)).toBe(empty);
    });
});

describe('Inspired Stratagem counters and rest', () => {
    it('clamps to 0-5 and used never exceeds allies', () => {
        let c = base(8, ['inspired-stratagem']);
        c = setStratagemAllies(c, 9);
        expect(getStratagemAllies(c)).toBe(5);
        c = setStratagemUsed(c, 4);
        c = setStratagemAllies(c, 2);
        expect(getStratagemUsed(c)).toBe(2);
        expect(getStratagemAllies(setStratagemAllies(c, -3))).toBe(0);
    });
    it('a long rest clears everything', () => {
        const c = applyPoisonWeapon(setStratagemUsed(setStratagemAllies(base(8, ['poison-weapon', 'inspired-stratagem']), 3), 1));
        const r = resetRogueOnRest(c);
        expect(r).toMatchObject({ roguePoisonWeaponUsed: undefined, roguePoisonWeaponApplied: undefined, rogueStratagemAllies: undefined, rogueStratagemUsed: undefined });
        expect(getPoisonWeaponRemaining(r)).toBe(8);
        const fresh = base(8, []);
        expect(resetRogueOnRest(fresh)).toBe(fresh);
    });
});
