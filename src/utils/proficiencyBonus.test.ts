import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { createAnimalCompanion, createEidolon, createFamiliar } from '../data/pets';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { getAssuredKnowledgeResult } from './assuredKnowledge';
import { calculateClassDC } from './classProficiency';
import { calculatePoisonDC } from './alchemistPoisons';
import { recalculateCharacter } from './characterRecalculator';
import { defenseDCValue, statContext } from './defenseDCs';
import { evaluateFormulaWithCharacter } from './formulaEvaluator';
import { getInitiativeCheck } from './initiativeSkill';
import { calculateConstructStats } from './inventorConstruct';
import { getLightMortarStats } from './inventorLightMortar';
import { getMagusSpellDC } from './magusSpellstrikeStrike';
import { calculateCompanionStats, calculateEidolonStats, calculateFamiliarStats, isAnimalCompanionPet, isEidolonPet, isFamiliarPet } from './petStats';
import { getPrintCompanions } from './printCompanions';
import { buildPrintPage1 } from './printSheet';
import { getSpellPrintData } from './printSpells';
import { calculateSkills } from './sheetStats';
import { getSpellcastingStats } from './spellStats';
import { getTrickCastStats } from './trickMagicItem';

// Gradi fissati per riprodurre la tabella del difetto 3.1 anche senza un piano completo.
function example(withoutLevel = true): Character {
    const c = createEmptyCharacter();
    return {
        ...c, level: 10, variantRules: { ...c.variantRules, proficiencyWithoutLevel: withoutLevel },
        classId: getClassIdByName('Magus')!, classKeyAbility: 'int', classDCProficiency: 'trained',
        abilityScores: { ...c.abilityScores, int: 18 },
        spellcasting: { tradition: 'arcane', keyAbility: 'int', spellcastingType: 'prepared', proficiency: 'expert', spellSlots: {}, knownSpells: [] },
        skills: [{ name: 'Arcana', ability: 'int', proficiency: 'expert', assuranceRanks: 1 }, { name: 'Athletics', ability: 'str', proficiency: 'trained' }],
    };
}
const classDC = '@actor.system.attributes.classDC';

it('Magus: attacco, CD e Colpo Magico', () => {
    expect(getSpellcastingStats(example(false))).toMatchObject({ spellAttack: 18, spellDC: 28 });
    expect.soft(getSpellcastingStats(example())).toMatchObject({ spellAttack: 8, spellDC: 18 });
    expect(getMagusSpellDC(example())).toBe(18);
});

it('innati addestrati e mitici, Carisma 10', () => {
    const c = { ...example(), spellcasting: undefined };
    expect.soft(getSpellcastingStats(c, { kind: 'innate' })).toMatchObject({ spellAttack: 2, spellDC: 12 });
    expect(getSpellcastingStats(c, { kind: 'innate', mythicProficiency: true })).toMatchObject({ spellAttack: 10, spellDC: 20 });
});

it('CD nelle formule anche con una dedica superiore, livello del PG intatto', () => {
    const c = example();
    expect(calculateClassDC(c, ['int'])?.value).toBe(16);
    expect.soft(evaluateFormulaWithCharacter(classDC + '.value', c)).toBe(16);
    expect(evaluateFormulaWithCharacter('@actor.level', c)).toBe(10);
    c.classDCs = [{ classType: 'wizard', ability: 'int', proficiency: 'master', dedicated: true }];
    expect(evaluateFormulaWithCharacter(classDC + '.totalModifier', c)).toBe(10);
});

it('Arcana, Assicurazione, Assured Knowledge e non addestrato', () => {
    const c = example();
    c.feats = [{ featId: 'assured-knowledge', level: 6, source: 'class' }];
    const ctx = statContext(c);
    const skills = calculateSkills(c, ctx.penalties, ctx.armor);
    expect(skills.find(s => s.id === 'arcana')).toMatchObject({ modifier: 8, assurance: 14 });
    expect(skills.find(s => s.id === 'nature')?.breakdown?.proficiency).toBe(0);
    expect(getAssuredKnowledgeResult(c, 'Arcana')).toBe(14);
});

it.each([['trained', 4], ['expert', 4], ['master', 6], ['legendary', 8]] as const)('Trucchi con Oggetti Magici, Arcana %s', (rank, attack) => {
    const c = example();
    c.skills[0].proficiency = rank;
    expect(getTrickCastStats(c, 'arcane')).toMatchObject({ attack, dc: attack + 10 });
});

it('mortaio esperto e ripieghi senza classe', () => {
    const c = example();
    c.classId = getClassIdByName('Inventor')!;
    c.classDCProficiency = 'expert';
    expect.soft(getLightMortarStats(c)).toMatchObject({ ac: 18, launchDc: 18, fortitude: 8, reflex: 8, hp: 70, launchDice: 4 });
    c.classId = '';
    expect.soft(getLightMortarStats(c).ac).toBe(16);
    expect(calculatePoisonDC(c)).toBe(14);
});

it('costrutto prototipo: difese, abilità, attacchi, PF e danni', () => {
    const c = example();
    c.classId = getClassIdByName('Inventor')!;
    c.feats = [{ featId: 'prototype-companion', level: 1, source: 'class' }];
    const stats = calculateConstructStats(c)!;
    expect.soft(stats).toMatchObject({ ac: 15, hp: 90, perception: 3, saves: { fortitude: 4, reflex: 5, will: 3 } });
    expect.soft(stats.skills[0].bonus).toBe(5);
    expect(stats.attacks[0]).toMatchObject({ attackBonus: 5, damage: '1d8+3' });
});

it('nuove carte: anche i dati iniziali di CA e attacco rispettano la variante', () => {
    const eidolon = createEidolon('E', 'aberrant', 10, 'str', true);
    const animal = createAnimalCompanion('A', 'bear', 10, true);
    expect.soft(eidolon.data).toMatchObject({ armorClass: 16 });
    expect.soft(animal.data).toMatchObject({ armorClass: 14, perception: 3 });
    if (!isAnimalCompanionPet(animal)) throw new Error('compagno');
    expect(animal.data.attacks[0].attackBonus).toBe(5);
});

it('eidolon aberrante: rilegge una carta salvata, Atletica perde il livello una sola volta', () => {
    const pet = createEidolon('E', 'aberrant', 10);
    if (!isEidolonPet(pet)) throw new Error('eidolon');
    for (const [without, ac, fort, athletics] of [[false, 26, 16, 16], [true, 16, 6, 6], [false, 26, 16, 16]] as const) {
        const c = { ...example(without), pets: [pet] };
        const s = calculateEidolonStats(pet, c)!;
        expect(s.skills!.find(skill => skill.id === 'athletics')?.modifier).toBe(athletics);
        expect.soft(s).toMatchObject({ armorClass: ac, saves: { fortitude: { modifier: fort } } });
        const printed = getPrintCompanions(c, 'it')[0].stats;
        expect(printed.find(row => row.id === 'ac')?.text).toBe(String(ac));
        expect(printed.find(row => row.id === 'fortitude')?.text).toBe('+' + fort);
    }
    const combat = (c: Character) => {
        const s = calculateEidolonStats(pet, c)!;
        return [s.perception.modifier, s.saves.reflex.modifier, s.saves.will.modifier, ...s.attacks.map(a => a.attackBonus)];
    };
    expect(combat(example())).toEqual(combat(example(false)).map(n => n - 10));
});

it('compagno animale: difese, attacco e abilità senza cambiare PF e danni', () => {
    const pet = createAnimalCompanion('A', 'bear', 10);
    if (!isAnimalCompanionPet(pet)) throw new Error('compagno');
    const before = calculateCompanionStats(pet, example(false))!;
    const after = calculateCompanionStats(pet, example())!;
    expect(after.hitPoints).toEqual(before.hitPoints);
    expect(after.attacks[0].damage).toEqual(before.attacks[0].damage);
    const numbers = (s: typeof before) => [s.armorClass, s.perception.modifier, ...Object.values(s.saves).map(v => v.modifier),
        ...s.attacks.map(a => a.attackBonus), ...s.skills!.filter(skill => skill.rank !== 'untrained').map(skill => skill.modifier)];
    expect(numbers(after)).toEqual(numbers(before).map(n => n - 10));
});

it('stesso Magus ricalcolato al 10°, al 20° e di nuovo al 10°: scheda, stampa, iniziativa, GM e famiglio', () => {
    const pet = createFamiliar('F');
    if (!isFamiliarPet(pet)) throw new Error('famiglio');
    let c = example();
    for (const level of [10, 20, 10]) {
        c = recalculateCharacter({ ...c, level, pets: [pet] });
        const page = buildPrintPage1(c, 'it');
        const standard = buildPrintPage1({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: false } }, 'it');
        const gm = getSessionCharacterStats(c);
        const ctx = statContext(c);
        const skills = calculateSkills(c, ctx.penalties, ctx.armor);
        const familiar = calculateFamiliarStats(pet, c);
        const ranks = new Map([['untrained', 0], ['trained', 2], ['expert', 4], ['master', 6], ['legendary', 8]]);
        for (const row of [page.ac, page.perception, ...page.saves, ...page.skills]) {
            expect(row.proficiency).toBe(ranks.get(row.rank));
        }
        expect(gm).toMatchObject({ ac: page.ac.total, perception: page.perception.total, fortitudeDC: page.saves[0].total + 10,
            reflexDC: page.saves[1].total + 10, willDC: page.saves[2].total + 10 });
        expect(gm.classDC[0].value).toBe(standard.classDCs[0].value - level);
        expect(page.ac.total).toBe(standard.ac.total - level);
        expect(page.perception.total).toBe(standard.perception.total - level);
        expect(page.saves.map(s => s.total)).toEqual(standard.saves.map(s => s.total - level));
        expect(getInitiativeCheck(c, gm.perception, skills).modifier).toBe(gm.perception);
        expect(defenseDCValue(c, 'athletics')).toBe(10 + skills.find(s => s.id === 'athletics')!.modifier);
        expect(familiar).toMatchObject({ ac: page.ac.total, otherSkills: 0, hp: 5 * level, saves: { fortitude: page.saves[0].total } });
        expect(page.strikes.melee[0].attackBonus).toBe(standard.strikes.melee[0].attackBonus - level);
        expect(page.strikes.melee[0].damage).toEqual(standard.strikes.melee[0].damage);
        const spells = getSpellcastingStats(c);
        expect.soft(spells.profBonus).toBe(ranks.get(spells.proficiency));
        expect.soft(getSpellPrintData(c).entries[0].stats.spellDC).toBe(10 + spells.keyMod + ranks.get(spells.proficiency)!);
        expect.soft(evaluateFormulaWithCharacter(classDC + '.value', c)).toBe(page.classDCs[0].value);
    }
});
