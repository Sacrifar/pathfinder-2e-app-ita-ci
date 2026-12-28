import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getMagusStudyDamageDie, getMagusStudyStrikeTraits } from './magusStudyStrikes';
import { getStrikeTraits } from './championSanctification';
import { calculateWeaponDamage } from './pf2e-math';

function magus(study: string, cascade = false, level = 5): Character {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level, classSpecializationId: `study_${study}` } as Character);
    return cascade ? { ...c, activeToggles: ['self:effect:arcane-cascade'] } : c;
}
const staff = () => getWeapons().find(w => w.name === 'Staff')!;
const scarf = () => getWeapons().find(w => w.name === 'Bladed Scarf')!;

describe('Magus hybrid study weapon effects', () => {
    it('Twisting Tree: staff agile + d6 in one hand, parry/reach/trip + d8 in two', () => {
        const c = magus('twisting-tree');
        expect(getMagusStudyStrikeTraits(staff().traits, c, staff(), { hands: 1 })).toContain('agile');
        const two = getMagusStudyStrikeTraits(staff().traits, c, staff(), { hands: 2 });
        expect(two).toEqual(expect.arrayContaining(['parry', 'reach', 'trip']));
        expect(two).not.toContain('agile');
        expect(calculateWeaponDamage(c, staff(), false)).toMatch(/^1d6/);
        expect(calculateWeaponDamage(c, staff(), true)).toMatch(/^1d8/);
        // other study / other weapon: unchanged
        expect(calculateWeaponDamage(magus('starlit-span'), staff(), false)).toMatch(/^1d4/);
        expect(getMagusStudyStrikeTraits(scarf().traits, c, scarf(), { hands: 1 })).toEqual(scarf().traits);
    });

    it('Unfurling Brocade: bladed scarf d4 in one hand, grapple only in the stance', () => {
        expect(calculateWeaponDamage(magus('unfurling-brocade'), scarf(), false)).toMatch(/^1d4/);
        expect(getStrikeTraits(scarf().traits, magus('unfurling-brocade'), scarf(), { hands: 1 })).not.toContain('grapple');
        expect(getStrikeTraits(scarf().traits, magus('unfurling-brocade', true), scarf(), { hands: 1 })).toContain('grapple');
    });

    it('Resurgent Maelstrom: improvised weapon min die, water, backstabber/forceful, versatile in the stance', () => {
        const c = magus('resurgent-maelstrom');
        const w = { name: 'Chair', traits: [] as string[], damageType: 'bludgeoning' };
        expect(getMagusStudyDamageDie(c, w, 4, { improvised: true })).toBe(6);
        expect(getMagusStudyDamageDie(c, { ...w, traits: ['agile'] }, 4, { improvised: true })).toBe(4);
        expect(getMagusStudyDamageDie(c, w, 4, {})).toBe(4);
        expect(getMagusStudyStrikeTraits([], c, w, { hands: 1, improvised: true })).toEqual(['water', 'backstabber']);
        expect(getMagusStudyStrikeTraits([], c, w, { hands: 2, improvised: true })).toEqual(['water', 'forceful']);
        expect(getMagusStudyStrikeTraits([], magus('resurgent-maelstrom', true), w, { hands: 1, improvised: true }))
            .toEqual(expect.arrayContaining(['versatile-p', 'versatile-s']));
    });

    it('Arcane Cascade gives melee Strikes the arcane trait', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(getMagusStudyStrikeTraits(sword.traits, magus('inexorable-iron', true), sword)).toEqual(expect.arrayContaining(['arcane', 'magical']));
        expect(getMagusStudyStrikeTraits(sword.traits, magus('inexorable-iron'), sword)).toEqual(sword.traits);
    });
});

import { getDevastatingDamage, getShatteringSpellstrikeModifiers, getSpellstrikeFeatEffects, getSurfaceTensionModifiers } from './magusFeatEffects';
import { getSpells } from '../data/pf2e-loader';
import { setSelectedSpellstrike, spellstrikeOptionKey } from './magusSpellstrikeStrike';

describe('Magus Spellstrike feat numbers', () => {
    const withFeats = (c: Character, ...ids: string[]) => ({ ...c, feats: [...(c.feats ?? []), ...ids.map(featId => ({ featId }))] }) as unknown as Character;
    it('Devastating Spellstrike scales 2/3/4/5', () => {
        expect([1, 9, 14, 19].map(getDevastatingDamage)).toEqual([2, 3, 4, 5]);
    });
    it('computes emanation/line/ray/reach numbers from the selected spell', () => {
        const base = magus('inexorable-iron', true, 10);
        const fear = getSpells().find(s => s.name === 'Fireball')!;
        let c = withFeats(base, 'devastating-spellstrike', 'meteoric-spellstrike', 'cascading-ray', 'lunging-spellstrike', 'unsheathing-the-sword-light', 'distracting-spellstrike');
        c = { ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 3: [{ spellId: fear.id }] } } } as Character;
        c = setSelectedSpellstrike(c, spellstrikeOptionKey(fear.id, 3));
        const byId = Object.fromEntries(getSpellstrikeFeatEffects(c).map(e => [e.id, e.text]));
        expect(byId['devastating-spellstrike']).toContain('3');
        expect(byId['meteoric-spellstrike']).toContain('6');
        expect(byId['unsheathing-the-sword-light']).toContain('6');
        expect(byId['cascading-ray']).toContain('3d4');
        expect(byId['lunging-spellstrike']).toContain('+15 ft');
        expect(byId['distracting-spellstrike']).toContain('+');
        expect(getSpellstrikeFeatEffects(base)).toEqual([]);
    });
    it('le righe italiane dei talenti del Colpo Magico usano il nome del talento e i metri (QA giro L)', () => {
        const base = magus('inexorable-iron', true, 10);
        const fireball = getSpells().find(s => s.name === 'Fireball')!;
        let c = withFeats(base, 'devastating-spellstrike', 'meteoric-spellstrike', 'lunging-spellstrike', 'unsheathing-the-sword-light', 'distracting-spellstrike');
        c = { ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 3: [{ spellId: fireball.id }] } } } as Character;
        c = setSelectedSpellstrike(c, spellstrikeOptionKey(fireball.id, 3));
        const effects = getSpellstrikeFeatEffects(c);
        const byId = Object.fromEntries(effects.map(e => [e.id, e]));
        expect(byId['devastating-spellstrike'].nameIt).toBe('Colpo Magico Devastante');
        expect(byId['devastating-spellstrike'].textIt).toContain('Emanazione di 1,5 m');
        expect(byId['lunging-spellstrike'].nameIt).toBe('Colpo Magico in Affondo');
        for (const e of effects) {
            expect(`${e.nameIt} ${e.textIt}`, e.id).not.toMatch(/Spellstrike|\bft\b/);
        }
    });
    it('Shattering Spellstrike needs the stance and a charged Spellstrike; Surface Tension doubles weapon dice', () => {
        const c = withFeats(magus('inexorable-iron', true, 10), 'shattering-spellstrike', 'surface-tension');
        const m = getShatteringSpellstrikeModifiers(c);
        expect(m).toHaveLength(1);
        expect(m[0].dice).toBe('2d6');
        expect(getShatteringSpellstrikeModifiers(withFeats(magus('inexorable-iron', false, 10), 'shattering-spellstrike'))).toEqual([]);
        expect(getSurfaceTensionModifiers(c, 2)[0].bonus).toBe(4);
        expect(getSurfaceTensionModifiers(magus('inexorable-iron'), 2)).toEqual([]);
    });
});

import { applyTurnStartEffects, startedTurnKey } from './turnEffects';

describe('turn start (initiative)', () => {
    it('startedTurnKey fires only when the owner turn begins', () => {
        expect(startedTurnKey({ currentTurn: 'b', round: 1 }, { currentTurn: 'a', round: 1 }, 'a')).toBe('1:a');
        expect(startedTurnKey({ currentTurn: 'a', round: 1 }, { currentTurn: 'a', round: 1 }, 'a')).toBeNull();
        expect(startedTurnKey({ currentTurn: 'a', round: 2 }, { currentTurn: 'b', round: 2 }, 'a')).toBeNull();
        expect(startedTurnKey({ currentTurn: 'b', round: 2 }, { currentTurn: 'a', round: 1 }, 'a')).toBeNull();
    });
    it('Inexorable Iron grants temp HP at turn start only in the stance', () => {
        const base = magus('inexorable-iron', true, 9);
        const sword = getWeapons().find(w => w.name === 'Greatsword')!;
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const hold = (hands: 1 | 2): Character => ({ ...base, equipment: [{ id: sword.id, name: sword.name, bulk: 2, wielded: { hands } }] } as Character);
        // arma da mischia a una mano impugnata a una mano: niente PF temporanei
        const oneHanded = { ...base, equipment: [{ id: longsword.id, name: longsword.name, bulk: 1, wielded: { hands: 1 } }] } as Character;
        expect(applyTurnStartEffects(oneHanded)).toEqual(oneHanded);
        // D9: un'arma a due mani per uso senza tratto giostra conta sempre a due mani, anche se salvata a 1H
        expect(applyTurnStartEffects(hold(1)).hitPoints.temporary).toBe(4);
        const on = hold(2);
        expect(applyTurnStartEffects(on).hitPoints.temporary).toBe(4);
        const off = { ...magus('inexorable-iron', false, 9), equipment: on.equipment } as Character;
        expect(applyTurnStartEffects(off)).toBe(off);
        const other = { ...magus('twisting-tree', true, 9), equipment: on.equipment } as Character;
        expect(applyTurnStartEffects(other)).toBe(other);
        // temp HP do not stack
        const high = { ...on, hitPoints: { ...on.hitPoints, temporary: 10 } };
        expect(applyTurnStartEffects(high)).toBe(high);
    });
});
