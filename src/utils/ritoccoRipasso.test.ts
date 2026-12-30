import { expect, it } from 'vitest';
import { ancestries, backgrounds, heritages, getFeatById, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { planLabels } from '../audit/backgroundHeritageLib';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyFeatSelection } from './featSelection';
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

it.each([0, undefined])('riconfermare Android Lore con la mappa conserva i posti riservati (replaceIndex %s)', replaceIndex => {
    const feat = getFeatById('android-lore')!;
    const c = fighter('Android', 'Artisan', [ancestry(feat.rawId!)], { manualSkillTraining: ['Thievery'] });
    const saved = reopen(picks(c)[1].select(c, 'Religion'), 1);
    const confirm = (pg: Character) => reopen(applyFeatSelection(pg, {
        feat, source: 'ancestry', slotType: 'ancestry', level: 1, replaceIndex, choices: pg.feats[0].choiceMap,
    }, 0)!, 1);
    const again = confirm(saved);
    expect.soft(again.feats[0].choices).toEqual(['', '', 'Religion']);
    expect.soft(ranks(again, 'Religion')).toEqual(['trained']);
    const both = confirm(picks(again)[0].select(again, 'Medicine'));
    expect(both.feats[0].choices).toEqual(['', 'Medicine', 'Religion']);
    for (const skill of ['Medicine', 'Religion']) expect(ranks(both, skill)).toEqual(['trained']);
});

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

const additional = (level = 2): CharacterFeat => ({ featId: 'additional-lore', level, source: 'skill', slotType: 'skill' });
const subject = (c: Character, name: string) => reopen(getFeatPlanChoices(c, planLabels('en'))
    .find(b => b.id.endsWith('-lore'))!.select(c, name), c.level);

it('Android Lore al 5° conserva Medicina quando si compila o cambia la Sapienza del 2°', () => {
    const start = fighter('Android', 'Artisan', [additional(), ancestry('android-lore', 5)], { level: 5 });
    const skill = picks(start)[0];
    const saved = reopen(skill.select(start, 'Medicine'), 5);
    expect(ranks(saved, 'Medicine')).toEqual(['trained']);
    const both = subject(saved, 'Android Lore');
    expect.soft(picks(both).find(b => !b.text)?.id).toBe(skill.id);
    expect.soft(picks(both).map(b => b.value)).toEqual(['', 'Medicine']);
    expect.soft(ranks(both, 'Medicine Lore')).toEqual([]);
    expect.soft(ranks(both, 'Medicine')).toEqual(['trained']);
    const answered = reopen(picks(both).find(b => b.text)!.select(both, 'Mining Lore'), 7);
    const changed = subject(answered, 'Sailing Lore');
    expect.soft(picks(changed).map(b => b.value)).toEqual(['Medicine']);
    expect.soft(ranks(changed, 'Mining Lore')).toEqual([]);
    expect.soft(ranks(changed, 'Medicine')).toEqual(['trained']);
    const low = reopen(changed, 1);
    expect(ranks(low, 'Medicine')).toEqual(['untrained']);
    const back = subject(reopen(low, 7), 'Android Lore');
    expect(picks(back).map(b => b.value)).toEqual(['Mining Lore', 'Medicine']);
    expect(ranks(back, 'Mining Lore')).toEqual(['trained']);
    expect(ranks(back, 'Medicine')).toEqual(['trained']);
});

it('due sostitutive ordinarie conservano il proprio passo quando sparisce la prima', () => {
    const c = fighter('Android', 'Artisan', [ancestry('android-lore')], { manualSkillTraining: ['Thievery'] });
    const second = reopen(picks(c)[1].select(c, 'Religion'), 1);
    const both = reopen(picks(second)[0].select(second, 'Medicine'), 1);
    const one = reopen({ ...both, backgroundId: '' }, 1);
    expect(picks(one).map(b => b.value)).toEqual(['Religion']);
    expect(ranks(one, 'Medicine')).toEqual(['untrained']);
    expect(ranks(one, 'Religion')).toEqual(['trained']);
    expect(picks(reopen({ ...one, backgroundId: c.backgroundId }, 1)).map(b => b.value)).toEqual(['Medicine', 'Religion']);
});

it.each([
    ['Nagaji', 'Artisan', 'nagaji-lore', 'Naga Lore'],
    ['Nagaji', 'Artisan', 'nagaji-lore', 'Nagaji Lore'],
    ['Human', 'Barrister', 'hellspawn', 'Fishing Lore'],
    ['Dwarf', '', 'dongun-education', 'Firearm Lore'],
])('%s con %s, Additional Lore riconosce la materia di %s (%s)', (name, background, id, lore) => {
    let c = fighter(name, background, [ancestry(getFeatById(id)!.rawId!)]);
    if (id === 'nagaji-lore') c = picks(c).find(b => b.options.some(o => o.value === 'Medicine'))!.select(c, 'Medicine');
    if (id === 'dongun-education') c = picks(c)[0].select(c, 'Engineering Lore');
    c = reopen(picks(c).find(b => !b.value)!.select(c, lore), 1);
    c = subject(reopen({ ...c, feats: [...c.feats, additional()] }, 2), lore);
    const replacement = picks(c).find(b => b.level === 2);
    expect(replacement?.text).toBe(true);
    c = replacement!.select(c, 'Mining Lore');
    for (const level of [2, 3, 7, 1, 15]) {
        c = reopen(c, level);
        const rank = level === 15 ? 'legendary' : level >= 7 ? 'master' : level >= 3 || (level === 2 && id === 'dongun-education') ? 'expert' : 'trained';
        if (level !== 1 || id !== 'dongun-education') expect(ranks(c, lore)).toEqual([rank]);
        expect(ranks(c, 'Mining Lore')).toEqual(level === 1 ? [] : ['trained']);
        if (level >= 2) expect(picks(c).find(b => b.level === 2)?.value).toBe('Mining Lore');
        if (id === 'nagaji-lore') expect(ranks(c, 'Medicine')).toEqual(['trained']);
    }
    const change = (pg: Character, value: string) => reopen(picks(pg).find(b => b.value === lore || b.value === 'Sailing Lore')!.select(pg, value), 15);
    if (id === 'hellspawn') {
        const dormant = reopen({ ...c, backgroundId: '' }, 15);
        expect(picks(dormant)).toEqual([]);
        expect(ranks(dormant, 'Mining Lore')).toEqual([]);
        c = reopen({ ...dormant, backgroundId: c.backgroundId }, 15);
        expect(ranks(c, 'Mining Lore')).toEqual(['trained']);
        c = change(c, 'Sailing Lore');
        expect(picks(c).some(b => b.level === 2)).toBe(false);
        expect(ranks(c, 'Mining Lore')).toEqual([]);
        expect(ranks(change(c, lore), 'Mining Lore')).toEqual(['trained']);
    }
});

it('una risposta uguale alla Sapienza già posseduta lascia la casella da completare', () => {
    for (const [c, lore] of [
        [fighter('Human', 'Barrister', [ancestry('hellspawn')]), 'Legal Lore'],
        [fighter('Android', '', [ancestry('android-lore'), { ...additional(), choices: ['Android Lore'] }], { level: 2 }), 'Android Lore'],
    ] as const) {
        const saved = reopen(picks(c)[0].select(c, lore), c.level);
        expect.soft(picks(saved)[0].value).toBe('');
        expect.soft(ranks(saved, lore)).toEqual(['trained']);
    }
});

it('Campfire Chronicler online conserva grantPick_0 per il secondo passo se il primo è chiuso', () => {
    const saved = fighter('Human', '', [{ featId: 'campfire-chronicler-dedication', source: 'class', slotType: 'class', level: 2,
        choices: ['Medicine'], choiceMap: { 'campfire-chronicler-dedication_grantPick_0_0': 'Medicine' },
    }], { level: 2, manualSkillTraining: ['Survival'] });
    const c = reopen(saved, 2);
    expect(picks(c).map(b => [b.id, b.value])).toEqual([['feat-0-grantPick_0', 'Medicine']]);
    expect(ranks(c, 'Medicine')).toEqual(['trained']);
});

it('le chiavi online di Old Soul restano posizionali al salvataggio e alla modifica', () => {
    const c = reopen(fighter('Human', '', [{ ...ancestry('old-soul', 13), choices: ['Medicine', 'Religion'],
        choiceMap: { 'old-soul_grantPick_0_0': 'Medicine', 'old-soul_grantPick_1_1': 'Religion' },
    }], { level: 13 }), 13);
    expect(picks(c).map(b => b.value)).toEqual(['Medicine', 'Religion']);
    const saved = reopen(picks(c)[1].select(c, 'Nature'), 13);
    expect(picks(saved).map(b => b.value)).toEqual(['Medicine', 'Nature']);
    for (const name of ['Medicine', 'Nature']) expect(ranks(saved, name)).toEqual(['trained']);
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
