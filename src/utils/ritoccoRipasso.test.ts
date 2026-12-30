import { expect, it } from 'vitest';
import { ancestries, backgrounds, heritages, getFeatById, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { planLabels } from '../audit/backgroundHeritageLib';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getStrikeRows } from './printStrikes';
import { getFistWeapon } from './fistStrike';
import { buildPrintPage1 } from './printSheet';
import { getEffectiveConditions } from './conditionModifiers';
import { setSituationToggle } from './situationalToggles';
import { AQUATIC_COMBAT_EFFECT_ID } from './rangeToggles';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

const ancestry = (featId: string, level = 1): CharacterFeat => ({ featId, level, source: 'ancestry', slotType: 'ancestry' });
const fighter = (name: string, background: string, feats: CharacterFeat[], extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), level: 1, feats, classId: getClassIdByName('Fighter')!,
        ancestryId: ancestries.find(a => a.name === name)!.id, backgroundId: backgrounds.find(b => b.name === background)?.id, ...extra } as Character);
const picks = (c: Character, lang: 'en' | 'it' = 'en') => getFeatPlanChoices(c, planLabels(lang)).filter(b => b.id.includes('grantPick_'));
const ranks = (c: Character, name: string) => c.skills.filter(s => s.name === name).map(s => s.proficiency);
const reopen = (c: Character, level: number) => prepareStoredCharacter(JSON.parse(JSON.stringify({ ...c, level })));

it('Hellspawn e Barrister danno Legge una volta e una seconda Sapienza a scelta', () => {
    const c = fighter('Human', 'Barrister', [ancestry(getFeatById('hellspawn')!.rawId!)], { heritageId: heritages.find(h => h.name === 'Nephilim')!.id });
    expect(picks(c)).toHaveLength(1);
    expect(picks(c)[0].text).toBe(true);
    const saved = picks(c)[0].select(c, 'Fishing Lore');
    for (const level of [1, 7, 1]) {
        const pg = reopen(saved, level);
        expect(picks(pg).map(b => b.value)).toEqual(['Fishing Lore']);
        for (const skill of ['Legal Lore', 'Fishing Lore', 'Deception']) expect(ranks(pg, skill)).toEqual(['trained']);
    }
});

it.each(['android-lore', 'nagaji-lore'])('%s e Artisan sostituiscono Artigianato senza perdere la Sapienza', id => {
    const naga = id === 'nagaji-lore';
    const c = fighter(naga ? 'Nagaji' : 'Android', 'Artisan', [{ ...ancestry(id), choices: naga ? ['Naga Lore'] : [] }]);
    const box = picks(c).find(b => b.options.some(o => o.value === 'Medicine'));
    expect(box).toBeDefined();
    expect(box!.options.map(o => o.value)).not.toContain(naga ? 'Occultism' : 'Thievery');
    const saved = reopen(box!.select(c, 'Medicine'), 1);
    for (const skill of ['Crafting', 'Medicine', naga ? 'Occultism' : 'Thievery', naga ? 'Naga Lore' : 'Android Lore'])
        expect(ranks(saved, skill), skill).toEqual(['trained']);
});

it.each([1, 2])('Sapienza Aggiuntiva al %i° e Android Lore danno una sola sostitutiva al livello corretto', level => {
    const c = fighter('Android', '', [ancestry('android-lore'),
        { featId: 'additional-lore', level, source: 'skill', slotType: 'skill', choices: ['Android Lore'] }], { level: 7 });
    const boxes = picks(c);
    expect(boxes.map(b => b.level)).toEqual([level]);
    let saved = boxes[0].select(c, 'Mining Lore');
    for (const at of [7, 1, 2, 15]) {
        saved = reopen(saved, at);
        expect(ranks(saved, 'Android Lore')).toEqual([at === 15 ? 'legendary' : at === 7 ? 'master' : 'trained']);
        expect(ranks(saved, 'Mining Lore')).toEqual(at < level ? [] : ['trained']);
        if (at >= level) expect(picks(saved).map(b => b.value)).toEqual(['Mining Lore']);
    }
});

it('due abilità sovrapposte danno due scelte distinte, anche con ID Foundry', () => {
    const c = fighter('Android', 'Artisan', [ancestry('1r514EjD9YrZJ5rk')], { manualSkillTraining: ['Thievery'] });
    expect(picks(c)).toHaveLength(2);
    const first = picks(c)[0].select(c, 'Medicine');
    expect(picks(first)[1].options.map(o => o.value)).not.toContain('Medicine');
    const saved = reopen(picks(first)[1].select(first, 'Religion'), 1);
    expect(picks(saved).map(b => b.value)).toEqual(['Medicine', 'Religion']);
    for (const name of ['Medicine', 'Religion', 'Android Lore']) expect(ranks(saved, name)).toEqual(['trained']);
});

it('cambiare materia di Sapienza Aggiuntiva sospende la sostitutiva e ripristina la risposta al ritorno', () => {
    const c = fighter('Android', '', [ancestry('android-lore'), {
        featId: 'BocFD2KV0qgUC76x', level: 2, source: 'skill', slotType: 'skill', choices: ['Android Lore'],
    }], { level: 7 });
    const setLore = (pg: Character, name: string) => reopen(getFeatPlanChoices(pg, planLabels('en'))
        .find(b => b.id.endsWith('-lore'))!.select(pg, name), 7);
    const saved = picks(c)[0].select(c, 'Mining Lore');
    const other = setLore(saved, 'Sailing Lore');
    expect(picks(other)).toHaveLength(0);
    expect(ranks(other, 'Mining Lore')).toEqual([]);
    expect(ranks(setLore(other, 'Android Lore'), 'Mining Lore')).toEqual(['trained']);
});

it.each(['en', 'it'] as const)('le Sapienze a elenco chiuso non suggeriscono Guerra (%s)', language => {
    const bg = fighter('Human', 'Hammered by Fate', []);
    const prompt = getFeaturePlanChoices(bg, planLabels(language)).find(b => b.id === 'background-lore')!.prompt;
    expect(prompt).toBe(language === 'it' ? 'Scegli una Sapienza' : 'Choose a Lore');
    for (const [name, id, count] of [['Dwarf', 'dongun-education', 2], ['Nagaji', 'nagaji-lore', 1]] as const) {
        const boxes = picks(fighter(name, '', [ancestry(id)]), language);
        expect(boxes).toHaveLength(count);
        for (const b of boxes) expect.soft(b.prompt).toContain(language === 'it' ? 'Scegli una Sapienza' : 'Choose a Lore');
    }
});

it('Predone Subacqueo non esenta il Pugno del Monaco', () => {
    const c = fighter('Human', '', [{ featId: 'underwater-marauder', level: 2, source: 'skill', slotType: 'skill' }], {
        level: 3, classId: getClassIdByName('Monk')!, manualSkillTraining: ['Athletics'],
        activeEffects: [{ id: 'a', effectId: AQUATIC_COMBAT_EFFECT_ID }],
    });
    const fist = getStrikeRows(c, { language: 'en' }).find(r => r.id === 'fist')!;
    const penalty = getWeaponOptionalModifiers(c, getFistWeapon(c), undefined, undefined, 'fist')
        .find(m => m.name === 'Aquatic Combat');
    expect.soft(fist.attackBonus).toBe(6);
    expect.soft(buildPrintPage1(c, 'en').ac.total).toBe(17);
    expect.soft(fist.attackBonus + (penalty?.bonus ?? 0)).toBe(4);
});

it.each([13, 17])('Minotauro Bestiale già Grande al %i° senza effetti di Ingrandire', level => {
    const name = 'Light Hammer';
    const base = fighter('Minotaur', '', [ancestry('dire-form', 13)], {
        level, heritageId: heritages.find(h => h.name === 'Beastkin')!.id,
        equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, bulk: 1, quantity: 1, wielded: { hands: 1 } }],
    });
    const hybrid = recalculateCharacter(setSituationToggle(base, 'change-shape:natural-hybrid', true));
    const damage = (pg: Character) => getStrikeRows(pg, { language: 'en' }).find(r => r.name === name && r.kind === 'melee')!.damage;
    expect(damage(base)).toBe(level === 13 ? '1d6+5 bludgeoning' : '1d6+8 bludgeoning');
    expect(buildPrintPage1(base, 'en').ac.total).toBe(level === 13 ? 27 : 33);
    expect.soft(damage(hybrid)).toBe(damage(base));
    expect.soft(getEffectiveConditions(hybrid).some(x => x.id === 'clumsy')).toBe(false);
    expect.soft(buildPrintPage1(hybrid, 'en').ac.total).toBe(buildPrintPage1(base, 'en').ac.total);
});
