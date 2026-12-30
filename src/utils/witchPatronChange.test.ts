import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getFeats } from '../data/pf2e-loader';
import { parseFeatChoices, getChoiceOptions } from './featChoices';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getDedicationSpellcasting } from './dedicationSpellcasting';

const nameOf = (id: string) => getSpells().find(s => s.id === id)?.name;
function witch(patron: string): Character {
    return {
        classId: getClassIdByName('Witch') ?? '',
        classSpecializationId: patron,
        level: 1,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
    } as unknown as Character;
}

describe('witch patron change through the full recalculation', () => {
    it('drops old patron grants but keeps manual spells', () => {
        const command = getSpells().find(s => s.name === 'Command')!.id;
        let c = recalculateCharacter(witch('baba-yaga'));
        c = recalculateCharacter({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [...c.spellcasting!.knownSpells, command] } });
        expect(c.spellcasting!.knownSpells.map(nameOf)).toContain('Spirit Object');
        for (const patron of ['spinner-of-threads', 'starless-shadow', 'baba-yaga']) {
            c = recalculateCharacter({ ...c, classSpecializationId: patron });
            c = recalculateCharacter(c);
            // sheet load path: recalculate, then initializeSpellcastingForClass (used to wipe grantedSpells)
            c = initializeSpellcastingForClass(recalculateCharacter(c));
            const known = c.spellcasting!.knownSpells;
            expect(known).toContain(command);
            expect(new Set(known).size).toBe(known.length);
            const names = known.map(nameOf);
            if (patron === 'spinner-of-threads') { expect(names).toContain('Nudge Fate'); expect(names).not.toContain('Spirit Object'); }
            if (patron === 'starless-shadow') { expect(names).not.toContain('Nudge Fate'); expect(names).not.toContain('Spirit Object'); }
            if (patron === 'baba-yaga') { expect(names).toContain('Spirit Object'); expect(names).not.toContain('Nudge Fate'); }
        }
    });
});

describe('sorcerer bloodline change (V3.2) and Sorcerer Dedication list (V3.3)', () => {
    const sorc = (spec: string, exemplar?: string): Character => ({
        classId: getClassIdByName('Sorcerer') ?? '', classSpecializationId: spec, sorcererExemplar: exemplar, level: 9, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
        spellcasting: { tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 } },
    } as unknown as Character);

    it('ignores a stale exemplar on non-Draconic/Genie bloodlines and leaves no leftover gifts', () => {
        expect(getSorcererGiftSpells(sorc('bloodline_fey', 'divine'))).toEqual(getSorcererGiftSpells(sorc('bloodline_fey')));
        let c = initializeSpellcastingForClass(recalculateCharacter(sorc('bloodline_draconic', 'divine')));
        const dragonGifts = getSorcererGiftSpells(c).map(g => g.spellId);
        expect(dragonGifts.length).toBeGreaterThan(3);
        c = initializeSpellcastingForClass(recalculateCharacter({ ...c, classSpecializationId: 'bloodline_fey' }));
        const fey = getSorcererGiftSpells(c).map(g => g.spellId);
        const known = c.spellcasting!.knownSpells;
        expect(c.spellcasting!.grantedSpells!.sort()).toEqual([...fey].sort());
        for (const id of dragonGifts.filter(d => !fey.includes(d))) expect(known).not.toContain(id);
    });
    it('Sorcerer Dedication offers the 18 Remaster bloodlines, no legacy Celestial', () => {
        const [choice] = parseFeatChoices(getFeats().find(f => f.id === 'sorcerer-dedication')!);
        const values = getChoiceOptions(choice);
        expect(values).toHaveLength(18);
        expect(values).toContain('angelic');
        expect(values).not.toContain('celestial');
        const ded = getFeats().find(f => f.id === 'sorcerer-dedication')!;
        const c = { classId: getClassIdByName('Wizard'), level: 2, feats: [{ featId: ded.id, level: 2, source: 'class', choices: ['celestial'] }] } as unknown as Character;
        expect(getBloodlineTrainedSkills(c).sort()).toEqual(['diplomacy', 'religion']);
    });
});

describe('witch tradition survives the load path (R6.3)', () => {
    it('keeps the patron tradition after recalc + initializer, in either order', () => {
        const loaded = recalculateCharacter(initializeSpellcastingForClass(witch('ripple-in-the-deep')));
        expect(loaded.spellcasting!.tradition).toBe('primal');
        // second load of the already-saved character
        const again = recalculateCharacter(initializeSpellcastingForClass(loaded));
        expect(again.spellcasting!.tradition).toBe('primal');
        // legacy order (initializer after recalc) must not reset it either
        expect(initializeSpellcastingForClass(again).spellcasting!.tradition).toBe('primal');
    });
});

describe('class change rebuilds the spellcasting block (R6.1, R6.2)', () => {
    const base = (cls: string, extra: Partial<Character> = {}): Character => ({
        classId: getClassIdByName(cls) ?? '', level: 3, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
        ...extra,
    } as unknown as Character);
    const change = (c: Character, cls: string) =>
        recalculateCharacter(initializeSpellcastingForClass({ ...c, classId: getClassIdByName(cls) ?? '' }));

    it('Wizard -> Fighter leaves no class spellcasting block', () => {
        let c = initializeSpellcastingForClass(base('Wizard'));
        expect(Object.keys(c.spellcasting!.spellSlots).length).toBeGreaterThan(0);
        c = change(c, 'Fighter');
        expect(c.spellcasting?.builtForClassId).toBeUndefined();
        expect(Object.keys(c.spellcasting?.spellSlots ?? {})).toHaveLength(0);
        expect(c.spellcasting?.knownSpells ?? []).toHaveLength(0);
    });

    it('Sorcerer -> Cleric -> Sorcerer keeps no stale grants and does not delete manual spells', () => {
        const command = getSpells().find(s => s.name === 'Command')!.id;
        let c = initializeSpellcastingForClass(recalculateCharacter({ ...base('Sorcerer'), classSpecializationId: 'bloodline_fey' } as Character));
        c = recalculateCharacter({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [...c.spellcasting!.knownSpells, command] } });
        expect(c.spellcasting!.grantedSpells!.length).toBeGreaterThan(0);
        const gifts = [...c.spellcasting!.grantedSpells!];
        const cleric = change(c, 'Cleric');
        expect(cleric.spellcasting!.builtForClassId).toBe(getClassIdByName('Cleric'));
        expect(cleric.spellcasting!.grantedSpells ?? []).toEqual([]);
        expect(cleric.spellcasting!.knownSpells).not.toContain(command);
        for (const g of gifts) expect(cleric.spellcasting!.knownSpells).not.toContain(g);
        // back to Sorcerer, user adds a manual spell, switches nothing else: it must survive recalculation
        let back = change(cleric, 'Sorcerer');
        back = recalculateCharacter({ ...back, spellcasting: { ...back.spellcasting!, knownSpells: [...back.spellcasting!.knownSpells, command] } });
        back = initializeSpellcastingForClass(recalculateCharacter(back));
        expect(back.spellcasting!.knownSpells).toContain(command);
        expect(back.spellcasting!.grantedSpells).not.toContain(command);
    });

    it('level changes never remove spells of the same class', () => {
        let c = initializeSpellcastingForClass(base('Wizard', { level: 5 }));
        c = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['x-manual'] } };
        const down = recalculateCharacter(initializeSpellcastingForClass({ ...c, level: 1 }));
        const up = recalculateCharacter(initializeSpellcastingForClass({ ...down, level: 5 }));
        expect(up.spellcasting!.knownSpells).toContain('x-manual');
    });
});

describe('legacy celestial bloodline dedication (R6.4)', () => {
    it('counts as divine', () => {
        const ded = getFeats().find(f => f.id === 'sorcerer-dedication')!;
        const c = { classId: getClassIdByName('Fighter'), level: 2, feats: [{ featId: ded.id, level: 2, source: 'class', choices: ['celestial'] }] } as unknown as Character;
        expect(getDedicationSpellcasting(c)?.tradition).toBe('divine');
    });
});
