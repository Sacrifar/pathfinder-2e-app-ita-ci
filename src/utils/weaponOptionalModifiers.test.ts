import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { applyArmedToFormula, applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const swash = (): Character => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Swashbuckler')!.id, level: 5 } as Character);
    return recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));
};

describe('getWeaponOptionalModifiers', () => {
    it('offers the Precise Strike finisher dice on an agile/finesse weapon with panache', () => {
        const mods = getWeaponOptionalModifiers(swash(), weapon('Rapier'), undefined, undefined, 'k1');
        expect(mods.some(m => m.dice === '3d6' && m.selectors.includes('damage'))).toBe(true);
    });
    it('offers no finisher on a weapon that is neither agile nor finesse', () => {
        const mods = getWeaponOptionalModifiers(swash(), weapon('Longsword'), undefined, undefined, 'k1');
        expect(mods.some(m => m.dice === '3d6')).toBe(false);
    });

    // B352: a bard with Discordant Voice gets the 1d6 sonic of the Courageous Anthem on weapon Strikes (armed on the weapon's own tick)
    it('Discordant Voice: the bard weapon Strike offers +1d6 sonic with the anthem; no dice without the feat', () => {
        const bard = (feats: Character['feats']): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Bard')!.id, level: 18, feats } as Character);
        const voice = bard([{ featId: 'discordant-voice', level: 18, source: 'class', slotType: 'class' }] as Character['feats']);
        const sonic = (c: Character) => getWeaponOptionalModifiers(c, weapon('Rapier'), undefined, undefined, 'k1').filter(m => m.dice === '1d6' && m.diceType === 'sonic');
        expect(sonic(voice)).toHaveLength(1);
        expect(sonic(voice)[0].conditions).toEqual(['courageous-anthem']);
        expect(sonic(bard([]))).toHaveLength(0);
        setArmedModifier(sonic(voice)[0], true);
        expect(applyArmedToFormula('damage', '1d6+2', [], 'k1').formula).toContain('+1d6');
        clearArmedModifiers();
    });

    it('excludeMap drops the MAP modifiers and nothing else', () => {
        const c = swash();
        const all = getWeaponOptionalModifiers(c, weapon('Rapier'), undefined, undefined, 'a');
        const noMap = getWeaponOptionalModifiers(c, weapon('Rapier'), undefined, undefined, 'a', { excludeMap: true });
        expect(noMap.some(m => m.mapPenalty !== undefined)).toBe(false);
        expect(noMap).toEqual(all.filter(m => m.mapPenalty === undefined));
        expect(noMap.some(m => m.dice)).toBe(true);
    });

    describe('per-weapon ticks', () => {
        afterEach(() => clearArmedModifiers());
        const fin = (c: Character, name: string, key: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, key).find(m => m.dice)!;

        it('scopes the ids to the weapon', () => {
            const c = swash();
            expect(fin(c, 'Rapier', 'a').id).not.toBe(fin(c, 'Dagger', 'b').id);
            expect(fin(c, 'Rapier', 'a').id).toBe(fin(c, 'Rapier', 'a').id);
        });

        it('a tick on one weapon is not armed on the other and its damage roll does not consume it', () => {
            const c = swash();
            const rapier = fin(c, 'Rapier', 'a');
            const dagger = fin(c, 'Dagger', 'b');
            setArmedModifier(rapier, true);
            expect(getArmedModifiers().some(m => m.id === dagger.id)).toBe(false);
            expect(applyArmedToFormula('damage', '1d6+2', [], 'b').labelSuffix).toBe('');
            expect(applyArmedModifiers('damage', 0, [], undefined).labelSuffix).toBe('');
            expect(getArmedModifiers()).toHaveLength(1);
            const own = applyArmedToFormula('damage', '1d6+2', [], 'a');
            expect(own.formula).toContain('+3d6');
            expect(getArmedModifiers()).toHaveLength(0);
        });
    });
});
