import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { planLabels } from '../audit/backgroundHeritageLib';
import { backgrounds, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaChoices, getAlchemicalCraftingFormulaOptions } from './alchemicalCraftingFormulas';
import { recalculateCharacter } from './characterRecalculator';
import { applyClassSpecializationSelection as change } from './characterSelections';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { addInvestigatorFormula, getInvestigatorFormulaAllowance, getInvestigatorFormulaOptions } from './investigatorVials';
import { getAlchemicalFormulasCount } from './investigatorMethodology';
import { bookCantrips } from './spellListData';

const base = (name: string, level = 1): Character => ({ ...createEmptyCharacter(), level, classId: getClassIdByName(name)! });
const reopen = (c: Character, level = c.level) => prepareStoredCharacter(JSON.parse(JSON.stringify({ ...c, level })));
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
const featRows = (c: Character) => getFeatPlanChoices(c, planLabels('it'));
const picks = (c: Character) => featRows(c).filter(r => r.id.includes('grantPick_'));
const row = (c: Character, id: string) => getFeaturePlanChoices(c, planLabels('it')).find(r => r.id === id)!;

it('le cinque schede QA ripartono dai dati del report', () => {
    const load = (name: string) => prepareStoredCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/difetti-quattro-2/${name}.json`, 'utf8')));
    const gun = load('spellshot');
    expect(bookCantrips(gun)).toMatchObject({ bookLimit: 4, limit: 2 });
    expect(bookCantrips(gun)?.prepared.map(s => s.name)).toEqual(['Shield', 'Light']);
    expect(picks(gun)).toHaveLength(1);
    const emp = load('empirismo');
    expect(picks(emp)[0].text).toBe(true);
    expect(row(emp, 'empiricism-skill').value).toBe('');
    const sc = load('scienze');
    expect(getAlchemicalFormulasCount(sc)).toBe(20);
    expect(getAlchemicalCraftingFormulaChoices(sc)).toEqual(sc.formulas);
    expect(row(load('pistolero'), 'pistolero-skill').value).toBe('deception');
    expect(row(load('rodomonte'), 'stylish-tricks-3').value).toBe('Intimidation');
});

it.each(['munitions-crafter', 'lFVqejlf52cdYrZy'])('%s conferma l’abilità dopo le quattro formule e la ritrova a 20 → 1 → 20', featId => {
    const feat = getFeatById(featId)!;
    const slots = (pg: Character) => featRows(pg).filter(r => r.id.includes('munitionsFormula'));
    let c = recalculateCharacter({ ...base('Gunslinger', 20), manualSkillTraining: ['Crafting'],
        feats: [{ featId, level: 2, source: 'class', slotType: 'class' }] });
    const ids = slots(c)[0].options.slice(0, 4).map(o => o.value);
    expect(new Set(ids).size).toBe(4);
    for (const [i, id] of ids.entries()) c = slots(c)[i].select(c, id);
    const choices = { 'munitions-crafter_grantPick_0_0': 'Nature' };
    const check = (pg: Character) => {
        expect(rank(pg, 'Nature')).toBe(pg.level === 1 ? 'untrained' : 'trained');
        expect(pg.skills.some(s => ids.some(id => id.toLowerCase() === s.name.toLowerCase()))).toBe(false);
        expect(slots(pg).map(s => s.value)).toEqual(ids);
        expect(pg.feats[0].choiceMap).toEqual({ ...c.feats[0].choiceMap, ...choices });
        expect(pg.feats[0].choices).toEqual(['Nature']);
    };
    const saved = { ...c, feats: [{ ...c.feats[0], choices: ['Nature'], choiceMap: { ...choices, ...c.feats[0].choiceMap } }] };
    check(reopen(saved));
    const answered = applyFeatSelection(c, { feat, choices, level: 2, source: 'class', slotType: 'class',
        grantedItems: parseGrantedItems(feat) }, 0)!;
    check(answered);
    const low = reopen(answered, 1);
    check(low);
    check(reopen(low, 20));
});

it.each(['munitions-crafter', 'lFVqejlf52cdYrZy'])('%s sostituisce Artigianato e conserva la formula', featId => {
    const first = recalculateCharacter({ ...base('Gunslinger', 2), feats: [{ featId, level: 2, source: 'class' }] });
    expect(rank(first, 'Crafting')).toBe('trained');
    expect(picks(first)).toHaveLength(0);
    const formula = featRows(first).find(r => r.id.includes('munitionsFormula'))!;
    const id = formula.options[0].value;
    const saved = reopen({ ...formula.select(first, id), manualSkillTraining: ['Crafting', 'Medicine'] });
    expect(picks(saved)).toHaveLength(1);
    const options = picks(saved)[0].options.map(o => o.value);
    expect(options).toContain('Lore');
    expect(options).not.toContain('Medicine');
    expect(options).not.toContain('Crafting');
    const picked = picks(saved)[0].select(saved, 'Nature');
    const low = reopen(picked, 1);
    expect(rank(low, 'Nature')).toBe('untrained');
    const high = reopen(low, 2);
    expect(rank(high, 'Nature')).toBe('trained');
    expect(high.manualSkillTraining).toEqual(saved.manualSkillTraining);
    expect(featRows(high).filter(r => r.id.includes('munitionsFormula')).map(r => r.value)).toContain(id);
    const alone = reopen({ ...high, manualSkillTraining: ['Medicine'] });
    expect(picks(alone)).toHaveLength(0);
    expect(rank(alone, 'Nature')).toBe('untrained');
    expect(rank(reopen({ ...alone, manualSkillTraining: saved.manualSkillTraining }), 'Nature')).toBe('trained');
});

it.each(['underworld-investigator', 'pgIrr8xrlCXbRAeo'])('%s sostituisce Malavita con una sola altra Sapienza', featId => {
    const first = recalculateCharacter({ ...base('Investigator', 2), feats: [{ featId, level: 2, source: 'class' }] });
    expect(rank(first, 'Underworld Lore')).toBe('trained');
    expect(picks(first)).toHaveLength(0);
    const saved = reopen({ ...first, backgroundId: backgrounds.find(b => b.name === 'Emissary')!.id, backgroundLoreChoice: 'Underworld Lore' });
    expect(picks(saved).map(p => p.text)).toEqual([true]);
    const box = picks(saved)[0];
    expect(box.options.map(o => o.value)).not.toContain('Underworld Lore');
    expect(box.select(saved, 'Underworld')).toBe(saved);
    const low = reopen(box.select(saved, 'Mining Lore'), 1);
    expect(rank(low, 'Mining Lore')).not.toBe('trained');
    const high = reopen(low, 2);
    expect(rank(high, 'Mining Lore')).toBe('trained');
    expect(rank(high, 'Underworld Lore')).toBe('trained');
    expect(picks(high)[0].value).toBe('Mining Lore');
});

function fill(c: Character) {
    const ids = getAlchemicalCraftingFormulaOptions(c).slice(0, 4).map(o => o.id);
    const saved = ids.reduce((pg, id, i) => confirmAlchemicalCraftingFormula(pg, i, id), c);
    expect(getAlchemicalCraftingFormulaChoices(saved)).toEqual(ids);
    return reopen(saved);
}

it('Scienze Alchemiche ritrova i quattro posti dopo cambio e riapertura', () => {
    const saved = fill(change(base('Investigator'), 'method_alchemy'));
    const away = reopen(change(saved, 'method_empiricism'));
    const back = reopen(change(away, 'method_alchemy'));
    expect(getAlchemicalCraftingFormulaChoices(back)).toEqual(saved.formulas);
    expect(back.formulas).toEqual(saved.formulas);
});

it.each([['Rogue', 'racket_thief'], ['Gunslinger', 'way_pistolero'], ['Investigator', 'method_alchemy']])(
    '%s conserva formule e addestramento manuali dopo cambio e 2 → 1 → 2', (name, spec) => {
        const saved = fill(recalculateCharacter({ ...base(name, 2), manualSkillTraining: ['Crafting', 'Medicine'],
            feats: [{ featId: 'is3Oz9wt11lNq62K', level: 2, source: 'skill', slotType: 'skill' }] }));
        const low = reopen(change(saved, spec), 1);
        const high = reopen(change(low, ''), 2);
        expect(getAlchemicalCraftingFormulaChoices(high)).toEqual(saved.formulas);
        expect(high.formulas).toEqual(saved.formulas);
        expect(high.manualSkillTraining).toEqual(saved.manualSkillTraining);
        expect(rank(high, 'Medicine')).toBe('trained');
    });

it.each([
    ['HCjPsXAYBqDhQSVW', 'per usare Tintura Rapida'],
    ['I10dkdvL6kAnqZWA', 'bonus di Seguire una Pista'],
    ['QSuwyX84U26OLzZI', 'Quando usi Pianificatore Preveggente'],
    ['RqccUKf8DCPnsYXJ', 'puoi usare Pianificatore Preveggente per estrarre'],
])('testo italiano del talento %s', (id, phrase) => {
    expect(getFeatById(id)?.descriptionIt).toContain(phrase);
});

it('Empirismo addestra la Sapienza indicata e la conserva al cambio di metodo', () => {
    const c = change(base('Investigator'), 'method_empiricism');
    const menu = row(c, 'empiricism-skill');
    expect(menu.options.map(o => o.value)).toContain('Lore');
    const pending = menu.select(c, 'Lore');
    expect(rank(pending, 'Lore')).toBeUndefined();
    const id = 'empiricism-skill-subject';
    const saved = reopen(row(pending, id).select(pending, 'Warfare'));
    expect(rank(saved, 'Warfare Lore')).toBe('trained');
    expect(row(saved, id).value).toBe('Warfare Lore');
    const away = change(saved, 'method_alchemy');
    expect(rank(away, 'Warfare Lore')).not.toBe('trained');
    const back = change(reopen(away), 'method_empiricism');
    expect(rank(back, 'Warfare Lore')).toBe('trained');
    const other = reopen(row(back, 'empiricism-skill').select(back, 'arcana'));
    expect(rank(other, 'Warfare Lore')).not.toBe('trained');
    expect(rank(other, 'Arcana')).toBe('trained');
});

it.each(['alchemical-discoveries', '0FNLI8APwj9NsBDa'])('%s parte dal livello di acquisizione', featId => {
    const saved = reopen({ ...base('Investigator', 8), classSpecializationId: 'method_alchemy',
        feats: [{ featId, level: 6, source: 'class' }] });
    expect.soft(getAlchemicalFormulasCount(saved)).toBe(12);
    expect(getInvestigatorFormulaAllowance(saved)).toBe(12);
    const low = reopen(saved, 5);
    expect(getInvestigatorFormulaAllowance(low)).toBe(6);
    expect(getInvestigatorFormulaAllowance(reopen(low, 6))).toBe(8);
    // An older version allowed 16 picks at level 8. Keep the extra formulas, including after a level change.
    const start = getInvestigatorFormulaOptions(saved).slice(0, 2).map(item => item.id);
    const formulas = [...start, ...getInvestigatorFormulaOptions({ ...saved, investigatorFormulas: start }).slice(0, 14).map(item => item.id)];
    expect(formulas).toHaveLength(16);
    const prior = reopen(reopen({ ...saved, investigatorFormulas: formulas, formulas }, 5), 8);
    expect(prior.formulas).toEqual(formulas);
    expect(prior.investigatorFormulas).toEqual(formulas);
    expect(addInvestigatorFormula(prior, getInvestigatorFormulaOptions(prior)[0].id)).toBe(prior);
});

it('Pistolero cambia la propria abilità anche dal piano', () => {
    const saved = reopen({ ...base('Gunslinger'), classSpecializationId: 'way_pistolero', pistoleroSkill: 'deception' });
    const menu = row(saved, 'pistolero-skill');
    expect(menu?.value).toBe('deception');
    const other = reopen(menu.select(saved, 'intimidation'));
    expect(rank(other, 'Intimidation')).toBe('trained');
    expect(rank(other, 'Deception')).toBe('untrained');
    expect(row(change(other, 'way_sniper'), 'pistolero-skill')).toBeUndefined();
});

it('Stylish Tricks nel piano condivide la scelta di classe a 3, 7 e 15', () => {
    const saved = reopen({ ...base('Swashbuckler', 15), classSpecializationId: 'braggart',
        swashbucklerStylishTricks: ['Intimidation', '', 'Acrobatics'] });
    const rows = getFeaturePlanChoices(saved, planLabels('it')).filter(r => r.id.startsWith('stylish-tricks-'));
    expect(rows.map(r => [r.level, r.value])).toEqual([[3, 'Intimidation'], [7, ''], [15, 'Acrobatics']]);
    expect(rows[1].options.map(o => o.value).sort()).toEqual(['Acrobatics', 'Intimidation']);
    const low = reopen(rows[1].select(saved, 'Intimidation'), 6);
    expect(rank(low, 'Intimidation')).toBe('expert');
    const high = reopen(low, 7);
    expect(rank(high, 'Intimidation')).toBe('master');
    expect(high.swashbucklerStylishTricks).toEqual(['Intimidation', 'Intimidation', 'Acrobatics']);
});

it.each(["shooter's-camouflage", 'rqUJULinzDCUgimM'])('%s registra il terreno nel piano', featId => {
    const saved = reopen({ ...base('Gunslinger', 12), feats: [{ featId, level: 12, source: 'class' }] });
    const menu = (c: Character) => featRows(c).find(r => r.id.endsWith('-camouflageTerrain'));
    expect(menu(saved)?.options.map(o => o.label).sort()).toEqual(['Naturale', 'Urbano']);
    const low = reopen(menu(saved)!.select(saved, 'urban'), 11);
    const high = reopen(low, 12);
    expect(menu(high)?.value).toBe('urban');
    expect(getFeatChoiceDisplayLabels(high, planLabels('it')).get(0)).toEqual(['Urbano']);
    expect(getFeatChoiceDisplayLabels(high, planLabels('en')).get(0)).toEqual(['Urban']);
});
