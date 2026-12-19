import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getWizardArcaneSchools } from './wizardArcaneSchool';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

const idOf = (n: string) => getSpells().find(s => s.name === n)!.id;
const cid = (n: string) => getClassIdByName(n) ?? '';
/** Same pipeline the sheet runs when the class is changed */
const changeClass = (c: Character, name: string) =>
    recalculateCharacter(initializeSpellcastingForClass({ ...c, classId: cid(name), classSpecializationId: undefined } as Character));

function base(name: string): Character {
    const c = {
        classId: cid(name), level: 3, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
    } as unknown as Character;
    return recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
}

describe('class change leftovers', () => {
    const wizard = () => ({
        ...recalculateCharacter({ ...base('Wizard'), wizardArcaneSchool: Object.values(getWizardArcaneSchools()).find(x => x.schoolSpells.initial)!.id } as Character),
        wizardSpellbook: { spells: [{ spellId: idOf('Fireball'), rank: 3, source: 'learned' as const }] },
    } as Character);

    it('Wizard -> Fighter drops the class block, focus spells and wizard data', () => {
        const w = wizard();
        expect(w.spellcasting?.focusSpells?.length).toBeGreaterThan(0);
        expect(w.wizardArcaneSchool).toBeDefined();
        const f = changeClass(w, 'Fighter');
        expect(f.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(f.spellcasting?.tradition === 'arcane' && f.spellcasting?.keyAbility === 'int').toBe(false);
        expect(f.wizardSpellbook).toBeUndefined();
        expect(f.wizardArcaneSchool).toBeUndefined();
    });

    it('Wizard -> Cleric clears stale focus spells and wizard data', () => {
        const c = changeClass(wizard(), 'Cleric');
        expect(c.spellcasting?.tradition).toBe('divine');
        for (const id of wizard().spellcasting!.focusSpells!) expect(c.spellcasting?.focusSpells ?? []).not.toContain(id);
        expect(c.wizardSpellbook).toBeUndefined();
    });

    it('Wizard -> Fighter -> Cleric ends up divine', () => {
        const f = changeClass(wizard(), 'Fighter');
        const c = changeClass(f, 'Cleric');
        expect(c.spellcasting?.tradition).toBe('divine');
    });

    it('Sorcerer -> Cleric drops the bloodline focus spell', () => {
        const s = initializeSpellcastingForClass(recalculateCharacter({ ...base('Sorcerer'), classSpecializationId: 'bloodline_fey' } as Character));
        const faerie = idOf('Faerie Dust');
        expect(s.spellcasting?.focusSpells).toContain(faerie);
        const c = changeClass(s, 'Cleric');
        expect(c.spellcasting?.focusSpells ?? []).not.toContain(faerie);
        expect(c.spellcasting?.tradition).toBe('divine');
    });
});

describe('round 4 safety', () => {
    it('normalises bloodline ids (prefix variants, bare slug, array) for the tradition', () => {
        for (const v of ['bloodline_draconic', 'bloodline-draconic', 'draconic', ['bloodline_draconic']]) {
            const c = initializeSpellcastingForClass({
                classId: cid('Sorcerer'), level: 1, feats: [], classSpecializationId: v, sorcererExemplar: 'primal',
                abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 },
            } as unknown as Character);
            expect(c.spellcasting?.tradition).toBe('primal');
        }
    });

    it('legacy marker-less Wizard save with empty spellSlots keeps its spellbook', () => {
        const spellbook = { spells: [{ spellId: idOf('Fireball'), rank: 3, source: 'learned' as const }] };
        const legacy = {
            classId: cid('Wizard'), level: 3, feats: [], wizardSpellbook: spellbook, wizardArcaneSchool: 'x',
            abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 },
            spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [] },
        } as unknown as Character;
        const c = recalculateCharacter(initializeSpellcastingForClass(legacy));
        expect(c.wizardSpellbook).toEqual(spellbook);
        expect(c.wizardArcaneSchool).toBe('x');
        expect(c.spellcasting?.builtForClassId).toBe(cid('Wizard'));
    });
});

describe('preparedSlots across initialization', () => {
    it('keeps preparedSlots for the same class and drops them on class change', () => {
        const w = base('Wizard');
        const withSlots = { ...w, spellcasting: { ...w.spellcasting!, preparedSlots: { 1: [{ spellId: idOf('Force Barrage') }] } } } as Character;
        expect(initializeSpellcastingForClass(withSlots).spellcasting?.preparedSlots?.[1]?.[0]?.spellId).toBe(idOf('Force Barrage'));
        expect(changeClass(withSlots, 'Cleric').spellcasting?.preparedSlots?.[1]?.[0]?.spellId).toBeUndefined();
    });
});

describe('spent slots across initialization', () => {
    it('keeps used slots for the same class (capped at the max) and refills them on class change', () => {
        const w = base('Wizard');
        const slots = w.spellcasting!.spellSlots;
        const spent = { ...w, spellcasting: { ...w.spellcasting!, spellSlots: { ...slots, 1: { ...slots[1], used: 2 }, 2: { ...slots[2], used: 99 } } } } as Character;
        const again = initializeSpellcastingForClass(spent).spellcasting!.spellSlots;
        expect(again[1].used).toBe(2);
        expect(again[2].used).toBe(Math.max(slots[2].max, 0));
        expect(Object.values(changeClass(spent, 'Cleric').spellcasting!.spellSlots).every(s => s.used === 0)).toBe(true);
    });
});
