import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { collectSituationalEffects } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

// Enchanting Shot reached the sheet twice: the Foundry rule (toggle `enchanting-shot` + DamageDice conditioned on the weapon group)
// and the hand-written bow / crossbow tick (eldritchArcherFeats.ts). With the toggle on, a bow card showed both and every other card
// (Fist, dagger...) showed the group-conditioned copy. The weapon tick is the only source now.

const feat = (featId: string, level: number) => ({ featId, level, name: featId }) as unknown as Character['feats'][number];
const archer = (activeToggles: string[] = []): Character => ({
    ...createEmptyCharacter(), level: 8, activeToggles,
    feats: [feat('eldritch-archer-dedication', 6), feat('enchanting-shot', 8)],
} as Character);

const weapon = (name: string): LoadedWeapon => getWeapons().find(w => w.name === name)!;
const fist = (): LoadedWeapon => ({ ...weapon('Dagger'), name: 'Fist', group: 'brawling', damage: '1d4' });
const enchanting = (c: Character, w: LoadedWeapon) =>
    getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => /enchanting-shot/.test(m.id) || m.source === 'Enchanting Shot');

afterEach(() => clearArmedModifiers());

describe('Enchanting Shot: one source', () => {
    it.each([[[]], [['enchanting-shot']]])('situational panel has no Enchanting Shot toggle or effect (toggles %j)', (toggles: string[]) => {
        const { groups, rollModifiers, unresolved } = collectSituationalEffects(archer(toggles));
        expect(groups.some(g => g.toggle === 'enchanting-shot')).toBe(false);
        expect([...groups.flatMap(g => g.effects), ...rollModifiers, ...unresolved].some(e => e.source.name === 'Enchanting Shot')).toBe(false);
    });

    it.each([[[]], [['enchanting-shot']]])('bow card has exactly one Enchanting Shot tick, 2d6, with no group condition (toggles %j)', (toggles: string[]) => {
        const mods = enchanting(archer(toggles), weapon('Shortbow'));
        expect(mods).toHaveLength(1);
        expect(mods[0].dice).toBe('2d6');
        expect(mods[0].conditions).toEqual(['enchanting-shot']);
        expect(mods[0].conditions.some(c => c.startsWith('item:group'))).toBe(false);
    });

    it.each([[[]], [['enchanting-shot']]])('a weapon outside bow / crossbow (Fist, dagger) is not offered it (toggles %j)', (toggles: string[]) => {
        expect(enchanting(archer(toggles), fist())).toEqual([]);
        expect(enchanting(archer(toggles), weapon('Dagger'))).toEqual([]);
    });

    it('rolling with the tick armed adds the 2d6 once, even with a stale toggle in the character', () => {
        const c = archer(['enchanting-shot']);
        const mods = getWeaponOptionalModifiers(c, weapon('Shortbow'), undefined, undefined, 'bow1');
        for (const m of mods) setArmedModifier(m, true);
        const rolled = applyArmedToFormula('damage', '1d6', [], 'bow1');
        expect(rolled.formula.match(/2d6/g) ?? []).toHaveLength(1);
        expect(rolled.formula).toContain('1d6');
    });

    it('a greater striking rune raises the single tick to 3d6', () => {
        const mods = getWeaponOptionalModifiers(archer(), weapon('Shortbow'), { strikingRune: 'greaterStriking' } as never, undefined, 'k');
        expect(mods.filter(m => m.source === 'Enchanting Shot').map(m => m.dice)).toEqual(['3d6']);
    });
});
