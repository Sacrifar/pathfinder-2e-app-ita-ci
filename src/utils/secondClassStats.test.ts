/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class except Hit Points and starting skills: initial
 * proficiencies, class features [...] use the highest proficiency granted for a given statistic»; «Use only the higher Hit Points
 * per level from the two classes».
 * Oracolo: ogni grado del personaggio a due classi e' il massimo dei due personaggi a classe singola con gli stessi ingressi;
 * l'ordine delle classi non conta; con la variante spenta e' il personaggio della sola prima classe.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, Proficiency } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getHitPointsPerLevel } from '../data/classProgressions';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { higherRank } from './secondClassStats';

type Pick = { name: string; spec?: string };
const ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

function solo(cls: Pick, level: number): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `solo-${cls.name}`, level, classId: getClassIdByName(cls.name)!, classSpecializationId: cls.spec,
    }));
}

function dual(first: Pick, second: Pick, level: number, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `dual-${first.name}-${second.name}`, level, classId: getClassIdByName(first.name)!, classSpecializationId: first.spec,
        secondaryClassId: getClassIdByName(second.name)!, secondaryClassSpecializationId: second.spec,
        variantRules: { ...c.variantRules, dualClass: on },
    }));
}

/** Ogni grado di classe confrontabile: tiri salvezza, Percezione, categorie di armatura e di armi, grado della CA */
function ranks(c: Character): Record<string, Proficiency> {
    const out: Record<string, Proficiency> = {
        fortitude: c.saves.fortitude, reflex: c.saves.reflex, will: c.saves.will, perception: c.perception,
        ac: c.armorClass?.proficiency ?? 'untrained',
    };
    for (const p of c.armorProficiencies ?? []) out[`armor:${p.category}`] = p.proficiency;
    for (const p of c.weaponProficiencies ?? []) out[`weapon:${p.category}`] = p.proficiency;
    return out;
}

function maxOf(a: Record<string, Proficiency>, b: Record<string, Proficiency>): Record<string, Proficiency> {
    const out: Record<string, Proficiency> = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) out[key] = higherRank(a[key], b[key]);
    return out;
}

/** Senza le voci non addestrate (una lista puo' omettere una categoria che l'altra scrive come «untrained») */
const trainedOnly = (r: Record<string, Proficiency>) => Object.fromEntries(Object.entries(r).filter(([, p]) => p !== 'untrained'));

const PAIRS: Array<[Pick, Pick]> = [
    [{ name: 'Fighter' }, { name: 'Wizard' }],
    [{ name: 'Monk' }, { name: 'Champion', spec: 'cause_justice' }],
    [{ name: 'Rogue', spec: 'racket_thief' }, { name: 'Cleric', spec: 'doctrine_warpriest' }],
    [{ name: 'Barbarian', spec: 'instinct_fury' }, { name: 'Bard', spec: 'muse_maestro' }],
    [{ name: 'Ranger' }, { name: 'Sorcerer', spec: 'bloodline_angelic' }],
    [{ name: 'Gunslinger' }, { name: 'Alchemist' }],
];

describe('Dual Class: gradi della seconda classe (il piu\' alto per ogni statistica)', () => {
    for (const [a, b] of PAIRS) {
        for (const level of [1, 11, 20]) {
            it(`${a.name} + ${b.name}, livello ${level}: ogni grado e' il massimo delle due classi, in tutti e due gli ordini`, () => {
                const expected = trainedOnly(maxOf(ranks(solo(a, level)), ranks(solo(b, level))));
                expect(trainedOnly(ranks(dual(a, b, level)))).toEqual(expected);
                expect(trainedOnly(ranks(dual(b, a, level)))).toEqual(expected);
            });
        }
    }

    it('variante spenta: i gradi sono quelli della sola prima classe', () => {
        for (const [a, b] of PAIRS) {
            expect(trainedOnly(ranks(dual(a, b, 11, false)))).toEqual(trainedOnly(ranks(solo(a, 11))));
        }
    });

    it('un grado che sale solo con la seconda classe (Guerriero + Mago: Volonta\' dal Mago, armature pesanti dal Guerriero)', () => {
        const c = dual({ name: 'Fighter' }, { name: 'Wizard' }, 17);
        const wizard = solo({ name: 'Wizard' }, 17);
        const fighter = solo({ name: 'Fighter' }, 17);
        expect(ORDER.indexOf(wizard.saves.will)).toBeGreaterThan(ORDER.indexOf(fighter.saves.will));
        expect(c.saves.will).toBe(wizard.saves.will);
        expect(c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency).toBe(fighter.armorProficiencies.find(p => p.category === 'heavy')?.proficiency);
    });
});

describe('Dual Class: Punti Ferita (solo i piu\' alti per livello)', () => {
    it('Mago + Barbaro: i PF per livello del Barbaro, in tutti e due gli ordini; spenta, quelli della prima classe', () => {
        const wizard = getHitPointsPerLevel(getClassIdByName('Wizard')!);
        const barbarian = getHitPointsPerLevel(getClassIdByName('Barbarian')!);
        expect(barbarian).toBeGreaterThan(wizard);
        const level = 5;
        const soloWizard = solo({ name: 'Wizard' }, level).hitPoints.max;
        const soloBarbarian = solo({ name: 'Barbarian', spec: 'instinct_fury' }, level).hitPoints.max;
        expect(dual({ name: 'Wizard' }, { name: 'Barbarian', spec: 'instinct_fury' }, level).hitPoints.max).toBe(soloWizard + (barbarian - wizard) * level);
        expect(dual({ name: 'Barbarian', spec: 'instinct_fury' }, { name: 'Wizard' }, level).hitPoints.max).toBe(soloBarbarian);
        expect(dual({ name: 'Wizard' }, { name: 'Barbarian', spec: 'instinct_fury' }, level, false).hitPoints.max).toBe(soloWizard);
    });
});

describe('Dual Class: CD di classe della seconda classe', () => {
    it('Guerriero + Ladro: la CD del Ladro e\' una voce propria, col suo grado e la sua caratteristica; spenta non c\'e\'', () => {
        const c = dual({ name: 'Fighter' }, { name: 'Rogue', spec: 'racket_thief' }, 11);
        const rogue = solo({ name: 'Rogue', spec: 'racket_thief' }, 11);
        const entry = c.classDCs?.find(d => d.classType === 'Rogue');
        expect(entry).toMatchObject({ proficiency: rogue.classDCProficiency, ability: rogue.classKeyAbility, dedicated: true });
        // la CD della prima classe resta quella del Guerriero
        expect(c.classDCProficiency).toBe(solo({ name: 'Fighter' }, 11).classDCProficiency);
        expect(dual({ name: 'Fighter' }, { name: 'Rogue', spec: 'racket_thief' }, 11, false).classDCs?.some(d => d.classType === 'Rogue')).toBe(false);
    });

    it('Guerriero + Psichico: la CD dello Psichico prende la caratteristica dal suo blocco gia\' al primo ricalcolo (mai la Forza del Guerriero)', () => {
        const c = dual({ name: 'Fighter' }, { name: 'Psychic' }, 5);
        const entry = c.classDCs?.find(d => d.classType === 'Psychic');
        expect(entry?.ability).toBe(c.secondarySpellcasting?.keyAbility);
        expect(entry?.ability).not.toBe('str');
        expect(recalculateCharacter(c).classDCs).toEqual(c.classDCs);
    });
});
