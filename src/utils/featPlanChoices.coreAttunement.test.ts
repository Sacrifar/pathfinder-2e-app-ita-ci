import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { prepareStoredCharacter } from './prepareStoredCharacter';
const feat = (featId: string): CharacterFeat => ({
    featId, level: getFeatById(featId)!.level, slotType: 'class', source: 'class', customSlot: true,
});
const sheet = (level: number, feats: CharacterFeat[]) => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter')!, feats,
});
const slots = (c: Character, index = 0) => getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.name }, index);
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
it('L3.8 le caselle di grado 5 e 6 richiedono il potenziamento attivo', () => {
    const core = { ...feat('core-attunement'), choices: ['fear', 'invisibility', 'fireball', 'wall-of-stone'] };
    const check = (pg: Character, count: number) => {
        expect.soft(slots(pg).map(s => getSpellById(s.value)?.name)).toEqual(['Fear', 'Invisibility', 'Fireball', 'Wall of Stone'].slice(0, count));
    };
    check(sheet(9,[core]),2);
    check(sheet(17,[core]),2);
    const c = sheet(17,[core, feat('5FHLom2tpC0X3nbf'), feat('automaton-lore')]);
    const change = (pg: Character, pick: string) => reopen(slots(pg,1).find(s => s.choiceIndex === 0)!.select(pg, pick));
    check(c,2);
    const enhanced = change(c,'core-attunement');
    check(enhanced,4);
    const low = reopen({...enhanced,level:16});
    check(low,2);
    const up = reopen({...low,level:17});
    check(up,4);
    const other = change(up,'automaton-lore');
    check(other,2);
    check(change(other,'core-attunement'),4);
});
