import { expect, it } from 'vitest';
import { ancestries, backgrounds, getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { planLabels } from '../audit/backgroundHeritageLib';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';

// Taken from the descriptions. The third column is the subject of the free Additional Lore.
const training: [string, string[], string?][] = [
    ['Angelkin', ['Society']],
    ['Arcane Dragonblood', ['Arcana']],
    ['Artisanal Crafter', ['Crafting']],
    ['Athamaru Lore', ['Athletics', 'Nature'], 'Athamaru Lore'],
    ['Automaton Lore', ['Arcana', 'Crafting'], 'Automaton Lore'],
    ['Awakened Animal Lore', ['Arcana', 'Nature'], 'Awakened Animal Lore'],
    ['Battleblooded', ['Intimidation']],
    ['Beast Trainer', ['Nature']],
    ['Beastbrood', ['Society']],
    ['Bugbear Lore', ['Intimidation', 'Stealth'], 'Bugbear Lore'],
    ["Caretaker's Intuition", ['Nature']],
    ['Catch the Details', ['Society']],
    ['Catfolk Lore', ['Acrobatics', 'Survival'], 'Catfolk Lore'],
    ['Centaur Lore', ['Medicine', 'Nature'], 'Centaur Lore'],
    ['Changeling Lore', ['Deception', 'Occultism'], 'Hag Lore'],
    ['Creative Prodigy', ['Performance']],
    ['Divine Dragonblood', ['Religion']],
    ['Dragon Lore', ['Diplomacy', 'Intimidation'], 'Dragon Lore'],
    ['Duskwalker Lore', ['Medicine', 'Religion'], 'Boneyard Lore'],
    ['Dustsoul', ['Survival']],
    ['Dwarven Lore', ['Crafting', 'Religion'], 'Dwarf Lore'],
    ['Earned Glory', ['Performance']],
    ['Elemental Embellish', ['Intimidation']],
    ['Elemental Trade', ['Crafting']],
    ['Elven Lore', ['Arcana', 'Nature'], 'Elf Lore'],
    ['Expressive Face', ['Diplomacy']],
    ['Extra Squishy', ['Acrobatics']],
    ['Eye for Treasure', ['Crafting']],
    ['Fascinated by Society', ['Society']],
    ['Faun Lore', ['Acrobatics', 'Performance'], 'Faun Lore'],
    ['Fetchling Lore', ['Occultism', 'Stealth'], 'Netherworld Lore'],
    ['Flexible Form', ['Acrobatics']],
    ['Folk Healer', ['Medicine', 'Occultism']],
    ['Gemsoul', ['Performance']],
    ['Goblin Lore', ['Nature', 'Stealth'], 'Goblin Lore'],
    ['Gremlin Lore', ['Stealth', 'Thievery'], 'Gremlin Lore'],
    ['Halfling Lore', ['Acrobatics', 'Stealth'], 'Halfling Lore'],
    ['Hobgoblin Lore', ['Athletics', 'Crafting'], 'Hobgoblin Lore'],
    ['Idyllkin', ['Nature']],
    ['Jotunborn Grappler', ['Athletics']],
    ['Jotunborn Lore', ['Occultism', 'Survival'], 'Jotunborn Lore'],
    ['Kholo Lore', ['Stealth', 'Survival'], 'Kholo Lore'],
    ['Kobold Lore', ['Stealth', 'Thievery'], 'Kobold Lore'],
    ['Leshy Lore', ['Nature', 'Stealth'], 'Leshy Lore'],
    ['Merfolk Lore', ['Arcana', 'Society'], 'Merfolk Lore'],
    ['Minotaur Lore', ['Society', 'Stealth'], 'Minotaur Lore'],
    ['Miresoul', ['Acrobatics']],
    ['Natural Performer', ['Performance']],
    ["Nosoi's Mask", ['Intimidation']],
    ['Nymph Lore', ['Nature', 'Survival'], 'Nymph Lore'],
    ['Occult Dragonblood', ['Occultism']],
    ['Orc Lore', ['Athletics', 'Survival'], 'Orc Lore'],
    ['Overlooked Mastermind', ['Deception']],
    ['Pelagic Aptitude', ['Survival']],
    ['Pitborn', ['Athletics']],
    ['Prairie Rider', ['Nature']],
    ['Primal Dragonblood', ['Nature']],
    ['Quicksoul', ['Acrobatics']],
    ['Ratfolk Lore', ['Acrobatics', 'Stealth'], 'Ratfolk Lore'],
    ['Riftmarked', ['Occultism']],
    ['Ru-shi', ['Society']],
    ['Sage of Scattered Leaves', ['Nature', 'Religion'], 'Yaksha Lore'],
    ['Samsaran Lore', ['Religion', 'Society'], 'Samsaran Lore'],
    ['Sarangay Lore', ['Nature', 'Survival'], 'Sarangay Lore'],
    ["Scholar's Inheritance", ['Crafting']],
    ['Seasong', ['Performance']],
    ["Shoki's Argument", ['Diplomacy']],
    ['Shrouded Mien', ['Deception']],
    ['Silent Stone', ['Stealth']],
    ['Sinister Appearance', ['Intimidation']],
    ['Skull Creeper', ['Intimidation']],
    ['Snare Setter', ['Crafting']],
    ['Sociable', ['Diplomacy']],
    ['Sprite Lore', ['Nature', 'Performance'], 'Sprite Lore'],
    ['Startling Appearance (Fleshwarp)', ['Intimidation']],
    ['Story Crooner', ['Performance']],
    ['Strix Lore', ['Acrobatics', 'Nature'], 'Strix Lore'],
    ['Suli-jann', ['Survival']],
    ['Surface Culture', ['Society']],
    ['Svetocher', ['Diplomacy']],
    ['Tangle of Limbs', ['Athletics']],
    ['Tanuki Lore', ['Deception', 'Performance'], 'Tanuki Lore'],
    ['Tengu Lore', ['Society', 'Survival'], 'Tengu Lore'],
    ['Tinkering Fingers', ['Crafting']],
    ['Transposable Compliance', ['Medicine']],
    ["Traveler's Counsel", ['Diplomacy']],
    ['Tripkee Lore', ['Nature', 'Stealth'], 'Tripkee Lore'],
    ['Vampire Lore', ['Religion', 'Society'], 'Vampire Lore'],
    ['Vandal', ['Thievery']],
    ['Warren Navigator', ['Survival']],
    ['Wayang Lore', ['Performance', 'Stealth'], 'Wayang Lore'],
    ['Well-Met Traveler', ['Diplomacy']],
    ['Woodworker', ['Crafting']],
    ['Yaoguai Historian', ['Occultism'], 'Yaoguai Lore'],
    ["You're So Cute!", ['Performance']],
];

function take(name: string, known: string[] = [], lore?: string) {
    const feat = getFeats().find(f => f.name === name && f.category === 'ancestry')!;
    const before = recalculateCharacter({
        ...createEmptyCharacter(), level: feat.level, classId: getClassIdByName('Fighter')!,
        ancestryId: ancestries.find(a => feat.traits.includes(a.name.toLowerCase().replace(/ /g, '-')))?.id ?? '',
        manualSkillTraining: known, backgroundId: lore ? backgrounds.find(b => b.name === 'Emissary')!.id : '',
        backgroundLoreChoice: lore,
    } as Character);
    for (const skill of lore ? [...known, lore] : known) expect(rank(before, skill), skill).toEqual(['trained']);
    return applyFeatSelection(before, { feat, level: feat.level, source: 'ancestry', slotType: 'ancestry',
        grantedItems: parseGrantedItems(feat) }, 0)!;
}
const boxes = (c: Character) => getFeatPlanChoices(c, planLabels('en'));
const picks = (c: Character) => boxes(c).filter(b => b.id.includes('grantPick_'));
const rank = (c: Character, name: string) => c.skills.filter(s => s.name === name).map(s => s.proficiency);
const reopen = (c: Character, level = 1) => prepareStoredCharacter(JSON.parse(JSON.stringify({ ...c, level })));

it.each(training)('%s sostituisce solo gli addestramenti già presi altrove', (name, skills, lore) => {
    const alone = take(name);
    expect(picks(alone).map(b => b.id)).toEqual([]);
    for (const skill of lore ? [...skills, lore] : skills) expect(rank(alone, skill), skill).toEqual(['trained']);
    for (const skill of skills) {
        const choices = picks(take(name, [skill]));
        expect(choices.map(b => !!b.text), skill).toEqual([false]);
        expect(choices[0].options.length).toBeGreaterThan(0);
        for (const own of skills) expect(choices[0].options.map(o => o.value)).not.toContain(own);
    }
    if (lore) expect(picks(take(name, [], lore)).filter(b => b.text)).toHaveLength(1);
});

const roundTrips = ['Angelkin', 'Folk Healer', 'Beast Trainer', 'Elven Lore', 'Changeling Lore', 'Automaton Lore', 'Jotunborn Lore'];
it.each(roundTrips)('%s mantiene le risposte in ordine inverso e la progressione della sola materia originaria', name => {
    const [, skills, lore] = training.find(([n]) => name === n)!;
    let c = take(name, skills, lore);
    const answers = new Map<string, string>();
    expect(picks(c)).toHaveLength(skills.length + Number(!!lore));
    for (const { id } of picks(c).reverse()) {
        const box = picks(c).find(b => b.id === id)!;
        const value = box.text ? 'Mining Lore' : box.options[0].value;
        answers.set(id, value);
        c = box.select(c, value);
    }
    if (name === 'Beast Trainer') {
        const original = boxes(c).find(b => b.id.endsWith('-feat'))!;
        c = original.select(c, original.options[0].value);
        answers.set(original.id, original.options[0].value);
    }
    for (const level of [1, 7, 1]) {
        c = reopen(c, level);
        const plan = boxes(c);
        for (const [id, value] of answers) {
            expect(plan.find(b => b.id === id)?.value, id).toBe(value);
            if (id.includes('grantPick_')) expect(rank(c, value), value).toEqual(['trained']);
        }
        for (const skill of skills) expect(rank(c, skill)).toEqual(['trained']);
        if (lore) expect(rank(c, lore)).toEqual([level === 7 ? 'master' : 'trained']);
    }
});

it.each([
    ['Learn by Watching', ['Crafting', 'Medicine', 'Performance'], []],
    ['Nephilim Lore', ['Diplomacy', 'Intimidation'], ['Religion']],
] as const)('%s apre la sostitutiva solo a menu esaurito', (name, options, fixed) => {
    expect(picks(take(name))).toHaveLength(0);
    const partial = take(name, options.slice(1));
    expect(picks(partial)).toHaveLength(0);
    const original = boxes(partial).find(b => b.id.endsWith('-skill'))!;
    const choice = original.options.find(o => o.value.toLowerCase() === options[0].toLowerCase())!;
    const prior = reopen(original.select(partial, choice.value));
    const answers = (pg: Character) => pg.feats.find(f => getFeatById(f.featId)?.name === name)!.choices;
    expect(answers(prior)?.[0]).toBe(choice.value);
    expect(rank(prior, options[0])).toEqual(['trained']);
    expect(picks(prior)).toHaveLength(0);
    const c = take(name, [...options, ...fixed]);
    expect(boxes(c).filter(b => b.id.endsWith('-skill'))).toHaveLength(0);
    expect(picks(c)).toHaveLength(1 + fixed.length);
    const saved = reopen(picks(c)[fixed.length].select(c, 'Athletics'));
    expect(answers(saved)?.[0]).toBe('');
    expect(rank(saved, 'Athletics')).toEqual(['trained']);
    expect(picks(saved)[fixed.length].value).toBe('Athletics');
});
