import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getFistWeapon } from './fistStrike';
import { applyMonkStrikeAlterations, getMonkStrikeMaterials, hasAutoCriticalSpecialization, getMonkActionStrikeModifiers, getAttackMinD20 } from './monkStrikeAlterations';
import { getStanceAcEffects, setStrikeStance } from './grantedUnarmedStrikes';

function monk(level: number, featNames: string[] = []): Character {
    const feats = featNames.map(n => {
        const f = getFeats().find(x => x.name === n);
        if (!f) throw new Error(`feat ${n} not found`);
        return { featId: f.rawId || f.id, level: 1, slotType: 'class' };
    });
    return { classId: getClassIdByName('Monk'), level, feats, activeToggles: [] } as unknown as Character;
}
const fist = (c: Character) => getFistWeapon(c);

describe('Monk Strike alterations', () => {
    it('Mystic Strikes: the fist is magical from level 3, not before', () => {
        expect(applyMonkStrikeAlterations(fist(monk(2)), monk(2)).traits).not.toContain('magical');
        expect(applyMonkStrikeAlterations(fist(monk(3)), monk(3)).traits).toContain('magical');
    });
    it('non-monks get nothing', () => {
        const c = { classId: 'x', level: 20, feats: [] } as unknown as Character;
        const f = getFistWeapon(c);
        expect(applyMonkStrikeAlterations(f, c)).toBe(f);
    });
    it('Metal Strikes (9) and Adamantine Strikes (17) materials', () => {
        expect(getMonkStrikeMaterials(monk(8), fist(monk(8)))).toEqual([]);
        expect(getMonkStrikeMaterials(monk(9), fist(monk(9)))).toEqual(['cold-iron', 'silver']);
        expect(getMonkStrikeMaterials(monk(17), fist(monk(17)))).toEqual(['cold-iron', 'silver', 'adamantine']);
    });
    it('Effortless Reach, Deadly Strikes, Golden Body', () => {
        const c = monk(20, ['Effortless Reach', 'Deadly Strikes']);
        const w = applyMonkStrikeAlterations(fist(c), c);
        expect(w.traits).toContain('reach');
        expect(w.traits).toContain('deadly-d10');
        const g = monk(20, ['Deadly Strikes', 'Golden Body']);
        const wg = applyMonkStrikeAlterations(fist(g), g);
        expect(wg.traits).toContain('deadly-d12');
        expect(wg.traits).not.toContain('deadly-d10');
    });
    it('Diamond Fists: forceful + deadly d10; a Strike that already had them goes up a die step', () => {
        const c = monk(18, ['Diamond Fists']);
        const w = applyMonkStrikeAlterations(fist(c), c);
        expect(w.traits).toEqual(expect.arrayContaining(['forceful', 'deadly-d10']));
        expect(w.damage).toBe('1d6');
        const forceful = { ...fist(c), traits: [...fist(c).traits, 'forceful'] };
        expect(applyMonkStrikeAlterations(forceful, c).damage).toBe('1d8');
    });
    it('automatic critical specialization: Expert Strikes (5) and Brawling Focus', () => {
        expect(hasAutoCriticalSpecialization(monk(4), fist(monk(4)))).toBe(false);
        expect(hasAutoCriticalSpecialization(monk(5), fist(monk(5)))).toBe(true);
        const bf = monk(2, ['Brawling Focus']);
        expect(hasAutoCriticalSpecialization(bf, fist(bf))).toBe(true);
    });
    it('Mountain Stronghold / Quake raise the Mountain Stance Dexterity cap', () => {
        const on = (c: Character) => setStrikeStance(c, 'stance:mountain-stance', true);
        expect(getStanceAcEffects(on(monk(6, ['Mountain Stance']))).dexCap).toBe(0);
        expect(getStanceAcEffects(on(monk(6, ['Mountain Stance', 'Mountain Stronghold']))).dexCap).toBe(1);
        expect(getStanceAcEffects(on(monk(14, ['Mountain Stance', 'Mountain Stronghold', 'Mountain Quake']))).dexCap).toBe(2);
    });
});

describe('Monk action modifiers and Perfected Form', () => {
    it('One-Inch Punch dice scale with level; Tiger Slash only in Tiger Stance', () => {
        const c = monk(10, ['One-Inch Punch']);
        const w = getFistWeapon(c);
        expect(getMonkActionStrikeModifiers(c, w).map(m => m.dice)).toEqual(['2d6', '4d6']);
        expect(getMonkActionStrikeModifiers(monk(18, ['One-Inch Punch']), w).map(m => m.dice)).toEqual(['3d6', '6d6']);
        const t = monk(14, ['Tiger Stance', 'Tiger Slash']);
        const claw = { ...w, id: 'stance-tiger-claw', damage: '1d8' };
        expect(getMonkActionStrikeModifiers(t, claw)).toEqual([]);
        const on = setStrikeStance(t, 'stance:tiger-stance', true);
        // the extra weapon dice of Tiger Slash; the persistent bleed of a critical hit is a roll of its own, never `dice`
        expect(getMonkActionStrikeModifiers(on, claw).flatMap(m => m.dice ?? [])).toEqual(['3d8']);
        expect(getMonkActionStrikeModifiers(on, claw).flatMap(m => m.persistentRoll?.base ?? [])).toContain('1d4');
    });
    it('Perfected Form: min d20 10 only at 19+ and when ticked', () => {
        const c = { ...monk(19), activeToggles: ['perfected-form'] } as Character;
        expect(getAttackMinD20(c)).toBe(10);
        expect(getAttackMinD20({ ...c, activeToggles: [] })).toBeUndefined();
        expect(getAttackMinD20({ ...monk(18), activeToggles: ['perfected-form'] } as Character)).toBeUndefined();
    });
});
