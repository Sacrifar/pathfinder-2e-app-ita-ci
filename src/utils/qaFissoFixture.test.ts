/**
 * Guardia della fixture del QA fisso (docs/QA-FISSO.md): le ricette scrivono i numeri di `qf/QF-guerriero-L5.json`, che non sta
 * alla radice delle fixture e quindi nessun altro test la legge. Se un numero cambia qui, vanno aggiornate anche le ricette.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getArmor, getWeapons } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { calculateSavingThrow } from './pf2e-math';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { calculateSkills, getAC, getPerceptionMod } from './sheetStats';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const FILE = path.resolve(__dirname, '../../scripts/qa/fixtures/qf/QF-guerriero-L5.json');
const load = (): Character => prepareStoredCharacter(JSON.parse(fs.readFileSync(FILE, 'utf8')));

function numbers(character: Character) {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const armor = getArmor().find(a => a.id === character.equippedArmor);
    const skills = calculateSkills(character, penalties, getEffectiveArmorPenalties(character, armor, undefined));
    const skill = (name: string) => skills.find(s => s.name === name)?.modifier;
    const strikes = getEquippedStrikeItems(character, getWeapons()).map(item => getStrikeLine(character, item, { language: 'en', t: k => k }));
    const strike = (name: string) => {
        const line = strikes.find(s => s.weapon.name === name);
        return line && { attack: line.attackWithMAP, damage: line.damageText };
    };
    return {
        hp: character.hitPoints.max,
        ac: getAC(character, penalties),
        fortitude: calculateSavingThrow(character, 'fortitude'),
        reflex: calculateSavingThrow(character, 'reflex'),
        will: calculateSavingThrow(character, 'will'),
        perception: getPerceptionMod(character, penalties),
        athletics: skill('Athletics'),
        intimidation: skill('Intimidation'),
        warfare: skill('Warfare Lore'),
        longsword: strike('Longsword'),
        fist: strike('Fist'),
    };
}

describe('fixture del QA fisso: Guerriero 5', () => {
    it('numeri di G5 a riposo, come in QA-FISSO.md', () => {
        const got = numbers(recalculateCharacter(load()));
        expect(got).toMatchObject({ hp: 78, ac: 22, fortitude: 13, reflex: 11, will: 10, perception: 10, athletics: 11, intimidation: 8, warfare: 8 });
        expect(got.longsword?.attack).toBe('+13/+8/+3');
        expect(got.longsword?.damage).toContain('1d8+4');
        expect(got.fist?.attack).toBe('+13/+9/+5'); // agile
        expect(got.fist?.damage).toContain('1d4+4');
    });

    it('QF-09: al 4° livello', () => {
        const got = numbers(recalculateCharacter({ ...load(), level: 4 }));
        expect(got).toMatchObject({ hp: 60, ac: 21, fortitude: 11, reflex: 9, will: 8 });
    });
});
