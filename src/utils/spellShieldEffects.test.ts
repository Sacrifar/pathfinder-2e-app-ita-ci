/**
 * The magic shields a caster raises on their own sheet, as library effects: Shield and Glass Shield (cantrips: casting them is Raise a Shield) and Fire Shield (rank 4:
 * cold resistance, raised like a normal shield). Numbers from the spell descriptions (heightened entries included); the shield itself is not an item of the inventory,
 * so what Shield Block does with it is written on the active effect.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getShields, getSpells } from '../data/pf2e-loader';
import { classes } from '../data';
import { effectNameIt, getEffectById, getEffectLibrary } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { activateEffect } from './effectActivation';
import { createActiveEffect } from './effectInstances';
import { initialEffectRank } from './effectPickerRank';
import { describeActiveEffect } from './effectDescribe';
import { getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getAC } from './sheetStats';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const t = (key: string) => itDict[key] ?? key;
const def = (name: string) => getEffectLibrary().find(e => e.name === name)!;
const sheet = (patch: Partial<Character> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 12, ...patch } as Character);
const cast = (c: Character, name: string, rank?: number) => recalculateCharacter(activateEffect(c, createActiveEffect(def(name), 'fx-spell', { rank })));
const noPenalties = { ac: 0 } as never;
const ac = (c: Character) => getAC(c, noPenalties);
const card = (c: Character) => describeActiveEffect(c, c.activeEffects![0], t, 'it').join(' · ');

const steelRaised = (): Partial<Character> => {
    const steel = getShields().find(s => s.name === 'Steel Shield')!;
    return {
        equipment: [{ id: steel.id, name: steel.name, bulk: 1, instanceId: 's1' }] as Character['equipment'],
        equippedShield: steel.id, equippedShieldInstanceId: 's1', shieldState: { currentHp: 20, raised: true },
    };
};

describe('Shield (cantrip)', () => {
    it('+1 circumstance to AC, which does not add to a raised shield', () => {
        expect(ac(cast(sheet(), 'Shield')) - ac(sheet())).toBe(1);
        expect(ac(cast(sheet(steelRaised()), 'Shield'))).toBe(ac(sheet(steelRaised())));
    });

    it('Shield Block with Hardness 5, +5 every two ranks', () => {
        for (const [rank, hardness] of [[1, 5], [2, 5], [3, 10], [5, 15], [9, 25]]) {
            expect(card(cast(sheet(), 'Shield', rank))).toContain(`Durezza ${hardness}`);
        }
        expect(card(cast(sheet(), 'Shield'))).not.toMatch(/@item|\{|ceil/);
    });

    it('for who knows the cantrip the picker starts at its rank (half the level rounded up)', () => {
        const shield = getSpells().find(s => s.name === 'Shield')!;
        const caster = sheet({ level: 9, spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [shield.id] } as unknown as Character['spellcasting'] });
        expect(initialEffectRank(def('Shield'), caster)).toBe(5);
        expect(initialEffectRank(def('Shield'), sheet({ level: 9 }))).toBe(1);
    });
});

describe('Glass Shield (cantrip)', () => {
    it('+1 to AC; Hardness 2/4/7/10/12 and shards 1/3/4/5/6 d4 at ranks 1/3/5/7/9', () => {
        expect(ac(cast(sheet(), 'Glass Shield')) - ac(sheet())).toBe(1);
        for (const [rank, hardness, dice] of [[1, 2, 1], [3, 4, 3], [5, 7, 4], [7, 10, 5], [9, 12, 6]]) {
            const text = card(cast(sheet(), 'Glass Shield', rank));
            expect(text).toContain(`Durezza ${hardness}`);
            expect(text).toContain(`${dice}d4`);
        }
    });
});

describe('Fire Shield (rank 4)', () => {
    const cold = (c: Character) => c.resistances.find(r => r.type === 'cold')?.value;

    it('cold resistance 5, +5 every two ranks', () => {
        expect(cold(cast(sheet(), 'Fire Shield', 4))).toBe(5);
        expect(cold(cast(sheet(), 'Fire Shield', 6))).toBe(10);
    });

    it('AC does not change until it is raised: a tick of the AC', () => {
        const c = cast(sheet(), 'Fire Shield', 4);
        expect(ac(c)).toBe(ac(sheet()));
        expect(getOptionalRollModifiers(c, 'ac')).toContainEqual(expect.objectContaining({ bonus: 1, bonusType: 'circumstance', conditions: ['fire-shield-raised'] }));
        expect(t('situational.situation.fire-shield-raised')).toBe('Scudo di Fuoco alzato');
        expect(enDict['situational.situation.fire-shield-raised']).toBe('Fire Shield raised');
    });

    it('Hardness 10, 40 HP (+10), 2d6 fire (+1d6) to a close attacker', () => {
        expect(card(cast(sheet(), 'Fire Shield', 4))).toMatch(/Durezza 10.*40 PF.*2d6/);
        expect(card(cast(sheet(), 'Fire Shield', 8))).toMatch(/Durezza 10.*60 PF.*4d6/);
    });
});

/** «These benefits apply whether you're using an actual shield, the shield spell, or something else that works like a shield» */
describe('Sparkling Targe with the shield spell', () => {
    const magus = (cascade: boolean, level = 7) => {
        const c = sheet({ level, classId: classes.find(x => x.name === 'Magus')!.id, classSpecializationId: 'study_sparkling_targe' });
        return cast(cascade ? recalculateCharacter(setSituationToggle(c, 'self:effect:arcane-cascade', true)) : c, 'Shield');
    };
    const againstMagic = (c: Character) => listOptionalRollModifiers(c).filter(m => m.conditions.includes('defend-against-magic'));

    it('in Arcane Cascade: +1 on the saves against magic and the Hardness against magic raised by the stance', () => {
        expect(againstMagic(magus(true))).toEqual([expect.objectContaining({ bonus: 1, bonusType: 'circumstance' })]);
        expect(card(magus(true))).toContain('Durezza 7');
        expect(againstMagic(magus(false))).toEqual([]);
        expect(card(magus(false))).not.toContain('Rinforziatore');
    });
});

describe('the three spell shields in the library', () => {
    it('have the Italian name of the spell and are rankable', () => {
        expect(['Shield', 'Glass Shield', 'Fire Shield'].map(n => effectNameIt(def(n)))).toEqual(['Scudo', 'Scudo di Vetro', 'Scudo di Fuoco']);
        for (const name of ['Shield', 'Glass Shield', 'Fire Shield']) expect(getEffectById(def(name).id)?.rankable).toBe(true);
    });
});
