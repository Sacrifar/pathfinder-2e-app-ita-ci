import { expect, it } from 'vitest';
import { ancestries, backgrounds, heritages, getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { planLabels } from '../audit/backgroundHeritageLib';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { getSkillTrainingPicks, getSkillTrainingSlots } from './skillTrainingSlots';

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
        const trained = take(name, [skill, skills.includes('Stealth') ? 'Arcana' : 'Stealth']);
        const choices = picks(trained);
        expect(choices.map(b => !!b.text), skill).toEqual([false]);
        expect(choices[0].options.map(o => o.value)).toContain('Lore');
        for (const { value } of choices[0].options) {
            if (value !== 'Lore') expect(rank(trained, value), value).toEqual(['untrained']);
        }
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
    expect(original.options).toEqual([choice]);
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

const restricted = (c: Character) => boxes(c).find(b => b.id.endsWith('-skill'))!;

it.each(['Diplomacy', 'Intimidation'])('Nephilim Lore, Chierico con Religione, %s in entrambi gli ordini', skill => {
    const start = reopen({ ...take('Nephilim Lore'), classId: getClassIdByName('Cleric')! });
    const first = restricted(start);
    const second = picks(start)[0];
    const value = skill.toLowerCase();
    const a = reopen(first.select(start, value));
    expect.soft(picks(a)[0].options.map(o => o.value)).not.toContain(skill);
    expect.soft(picks(a)[0].select(a, skill)).toBe(a);
    expect.soft(second.select(a, skill)).toBe(a);
    const b = reopen(second.select(start, skill));
    expect.soft(restricted(b).options.map(o => o.value)).not.toContain(value);
    expect.soft(restricted(b).select(b, value)).toBe(b);
    expect.soft(first.select(b, value)).toBe(b);
    const c = reopen(picks(a)[0].select(a, 'Stealth'), 7);
    for (const name of [skill, 'Religion', 'Stealth']) expect(rank(c, name)).toEqual(['trained']);
    const other = skill === 'Diplomacy' ? 'Intimidation' : 'Diplomacy';
    const changed = reopen({ ...b, manualSkillTraining: [other] });
    expect(restricted(changed).options.map(o => o.value)).toEqual([value]);
    expect(picks(changed)[0].value).toBe('');
    expect(picks(reopen({ ...changed, manualSkillTraining: [] }))[0].value).toBe(skill);
    const last = reopen({ ...start, manualSkillTraining: [skill] });
    expect(restricted(last).options).toHaveLength(1);
    expect(picks(last)[0].options.map(o => o.value)).not.toContain(other);
});

it('Learn by Watching non spreca Artigianato di Artisan e conserva la risposta sospesa', () => {
    const start = take('Learn by Watching');
    const saved = restricted(start).select(start, 'crafting');
    for (const extra of [{ backgroundId: backgrounds.find(b => b.name === 'Artisan')!.id }, { manualSkillTraining: ['Crafting'] }]) {
        const c = reopen({ ...saved, ...extra });
        const box = restricted(c);
        expect(box.options.map(o => o.value).sort()).toEqual(['medicine', 'performance']);
        expect(box.value).toBe('');
        expect(box.stalePick).toBeDefined();
        expect(box.select(c, 'crafting')).toBe(c);
        expect(restricted(reopen({ ...c, backgroundId: '', manualSkillTraining: [] })).value).toBe('crafting');
        expect(rank(reopen(box.select(c, 'medicine')), 'Medicine')).toEqual(['trained']);
    }
});

it.each(['Rogue', 'Wizard'])('Elven Lore, %s con Arcano può sempre scegliere Sapienza', cls => {
    const rogue = cls === 'Rogue';
    const c = reopen({ ...take('Elven Lore'), classId: getClassIdByName(cls)!,
        ...(rogue ? { classSpecializationId: 'racket_mastermind', mastermindSkill: 'arcana' as const,
            abilityBaseScores: { int: 18 }, backgroundId: backgrounds.find(b => b.name === 'Artisan')!.id,
            manualSkillTraining: ['Acrobatics', 'Athletics', 'Deception', 'Diplomacy', 'Intimidation', 'Medicine',
                'Occultism', 'Performance', 'Religion', 'Survival', 'Thievery'] } : {}) });
    if (rogue) {
        expect(getSkillTrainingSlots(c)).toMatchObject({ classSkillSlots: 7, intMod: 4, totalSlots: 11 });
        expect(getSkillTrainingPicks(c)).toHaveLength(11);
    }
    const box = picks(c)[0];
    expect(box).toBeDefined();
    expect(box.options.map(o => o.value)).toContain('Lore');
    if (rogue) expect(box.options).toHaveLength(1);
    expect(getFeatPlanChoices(c, planLabels('it')).find(b => b.id === box.id)!.options.find(o => o.value === 'Lore')?.label).toBe('Sapienza a tua scelta');
    const waiting = reopen(box.select(c, 'Lore'));
    const subject = boxes(waiting).find(b => b.parentId === box.parentId && b.text)!;
    expect(subject.value).toBe('');
    expect(subject.select(waiting, 'Elf Lore')).toBe(waiting);
    let pg = subject.select(waiting, 'Mining');
    for (const level of [1, 7, 1]) {
        pg = reopen(pg, level);
        expect(picks(pg)[0].value).toBe('Lore');
        expect(boxes(pg).find(b => b.id === subject.id)?.value).toBe('Mining Lore');
        expect(rank(pg, 'Mining Lore')).toEqual(['trained']);
        expect(rank(pg, 'Elf Lore')).toEqual([level === 7 ? 'master' : 'trained']);
    }
    if (!rogue) expect(rank(reopen(picks(pg)[0].select(pg, 'Stealth')), 'Mining Lore')).toEqual([]);
});

it('una vecchia coppia duplicata conserva il menu originale e chiede una nuova sostitutiva', () => {
    const c = reopen({ ...take('Nephilim Lore', ['Religion']), feats: [
        { featId: 'nephilim-lore', level: 1, source: 'ancestry', choices: ['diplomacy', 'Diplomacy'] },
    ] });
    expect(restricted(c).value).toBe('diplomacy');
    expect(picks(c)[0]).toMatchObject({ value: '', stalePick: { reason: 'unavailable' } });
    expect(c.feats.find(f => f.featId === 'nephilim-lore')?.choices).toEqual(['diplomacy', 'Diplomacy']);
});

const subjects = (pg: Character) => boxes(pg).filter(b => b.text);
const openLore = (pg: Character, level = 1) => reopen(picks(pg).find(b => !b.text && !b.value)!.select(pg, 'Lore'), level);

it.each([0, 1])('materie distinte, Nephilim Lore e Additional Lore, prima la casella %i', first => {
    const start = reopen({ ...take('Nephilim Lore'), classId: getClassIdByName('Cleric')! });
    const waiting = openLore(reopen(restricted(start).select(start, 'diplomacy')));
    const names = ['Mining Lore', 'Hell Lore'];
    const old = subjects(waiting);
    expect(old).toHaveLength(2);
    const answered = reopen(old[first].select(waiting, 'Hell Lore'));
    const next = subjects(answered)[1 - first];
    expect.soft(next.options.map(o => o.value)).not.toContain('Hell Lore');
    expect.soft(next.select(answered, 'Hell') === answered).toBe(true);
    expect.soft(old[1 - first].select(answered, 'Hell Lore') === answered).toBe(true);
    const child = old.find(b => !b.id.endsWith('-subject'))!;
    let pg = waiting;
    for (const i of [first, 1 - first]) pg = reopen(subjects(pg)[i].select(pg, old[i].id === child.id ? names[1] : names[0]));
    for (const level of [1, 7, 1]) {
        pg = reopen(pg, level);
        expect(subjects(pg).map(b => b.value).sort()).toEqual([...names].sort());
        expect(rank(pg, 'Hell Lore')).toEqual([level === 7 ? 'master' : 'trained']);
        expect(rank(pg, 'Mining Lore')).toEqual(['trained']);
    }
});

it('materie distinte, una vecchia risposta doppia sul figlio non dà la progressione finché occupata', () => {
    const start = reopen({ ...take('Nephilim Lore'), classId: getClassIdByName('Cleric')! });
    const waiting = openLore(reopen(restricted(start).select(start, 'diplomacy')));
    const [parent, child] = subjects(waiting);
    const a = parent.select(waiting, 'Hell Lore');
    const b = child.select(waiting, 'Hell');
    let pg = { ...a, feats: a.feats.map((f, i) => f.grantedBy && getFeatById(f.featId)?.id === 'additional-lore' ? b.feats[i] : f) };
    for (const level of [1, 7, 1]) {
        pg = reopen(pg, level);
        expect.soft(subjects(pg).map(s => s.value)).toEqual(['Hell Lore', '']);
        expect.soft(rank(pg, 'Hell Lore')).toEqual(['trained']);
    }
    const restored = reopen(subjects(pg)[0].select(pg, 'Mining'), 7);
    expect(subjects(restored).map(s => s.value)).toEqual(['Mining Lore', 'Hell']);
    expect(rank(restored, 'Hell Lore')).toEqual(['master']);
});

it.each([0, 1])('materie distinte, Android Lore al 5°, Mining e Mining Lore, prima la casella %i', first => {
    const base = take('Android Lore', ['Crafting']);
    const waiting = openLore(reopen({ ...base, feats: [
        { featId: 'additional-lore', source: 'skill', level: 2, choices: ['Android'] },
        { ...base.feats.find(f => f.source === 'ancestry')!, level: 5 },
    ] }, 5), 5);
    const old = subjects(waiting).filter(b => b.id.includes('grantPick_'));
    expect(old).toHaveLength(2);
    const answered = reopen(old[first].select(waiting, first ? 'Mining' : 'Mining Lore'), 5);
    const other = subjects(answered).find(b => b.id === old[1 - first].id)!;
    expect.soft(other.options.map(o => o.value)).not.toContain('Mining Lore');
    expect.soft(other.select(answered, first ? 'Mining Lore' : 'Mining') === answered).toBe(true);
    expect.soft(old[1 - first].select(answered, 'Mining') === answered).toBe(true);
    let valid = reopen(other.select(answered, 'Sailing'), 5);
    const saved = subjects(valid).map(b => b.value);
    for (const level of [1, 7, 1]) {
        valid = reopen(valid, level);
        expect(subjects(valid).map(b => b.value)).toEqual(saved);
        for (const name of ['Mining Lore', 'Sailing Lore']) expect(rank(valid, name)).toEqual(level === 7 ? ['trained'] : []);
    }
});

it('materie distinte, una fonte esterna prevale e la risposta ritorna quando si libera', () => {
    const waiting = openLore(reopen(take('Elven Lore', ['Arcana'])));
    const saved = subjects(waiting)[0].select(waiting, 'Mining');
    const blocked = reopen({ ...saved, backgroundId: backgrounds.find(b => b.name === 'Emissary')!.id, backgroundLoreChoice: 'Mining' }, 7);
    const [box] = subjects(blocked);
    expect(box.value).toBe('');
    expect(box.options.map(o => o.value)).not.toContain('Mining Lore');
    expect(box.select(blocked, 'Mining Lore') === blocked).toBe(true);
    expect(subjects(reopen({ ...blocked, backgroundLoreChoice: 'Sailing' }))[0].value).toBe('Mining Lore');
});

it.each([0, 1])('materie distinte, Elven Lore, ritorno della casella %i e risposte conservate', first => {
    const skills = ['Arcana', 'Nature'];
    const both = openLore(openLore(reopen(take('Elven Lore', skills))));
    const old = subjects(both);
    expect(old).toHaveLength(2);
    const answered = reopen(old[first].select(both, 'Mining'));
    expect.soft(old[1 - first].select(answered, 'Mining Lore') === answered).toBe(true);
    const hidden = reopen({ ...answered, manualSkillTraining: [skills[1 - first]] });
    const second = subjects(hidden)[0].select(hidden, 'Mining');
    let pg: Character = { ...second, manualSkillTraining: skills };
    for (const level of [1, 7, 1]) {
        pg = reopen(pg, level);
        expect(pg.feats.find(f => f.source === 'ancestry')?.choices?.filter(v => v === 'Mining Lore')).toHaveLength(2);
        expect.soft(subjects(pg).map(b => b.value)).toEqual(['Mining Lore', '']);
        expect(rank(pg, 'Mining Lore')).toEqual(['trained']);
    }
    const changed = reopen(subjects(pg)[0].select(pg, 'Sailing'));
    expect(subjects(changed).map(b => b.value)).toEqual(['Sailing Lore', 'Mining Lore']);
});

it('Bouncy Goblin mantiene la risposta online, poi usa il medesimo posto per la Sapienza', () => {
    const c = reopen({ ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Goblin')!.id,
        classId: getClassIdByName('Fighter')!, manualSkillTraining: ['Acrobatics'],
        feats: [{ featId: 'bouncy-goblin', source: 'ancestry', level: 1, choices: ['Thievery'] }] });
    expect(picks(c)[0].value).toBe('Thievery');
    const pending = reopen(picks(c)[0].select(c, 'Lore'));
    const prompt = boxes(pending).find(b => b.id.endsWith('-subject'))!;
    const saved = reopen(prompt.select(pending, 'Mining Lore'));
    expect(rank(saved, 'Mining Lore')).toEqual(['trained']);
    expect(rank(saved, 'Thievery')).toEqual(['untrained']);
});

it('Old-Blood Vishkanya offre la materia di Sapienza nel piano del retaggio', () => {
    const c = reopen({ ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Vishkanya')!.id,
        classId: getClassIdByName('Fighter')!, manualSkillTraining: ['Society'],
        heritageId: heritages.find(h => h.name === 'Old-Blood Vishkanya')!.id });
    const menu = (pg: Character) => getFeaturePlanChoices(pg, planLabels('en')).filter(b => b.id.startsWith('heritage-grant-'));
    const pending = reopen(menu(c)[0].select(c, 'Lore'));
    expect(menu(pending)[0].value).toBe('Lore');
    const saved = reopen(menu(pending)[1].select(pending, 'Mining'));
    expect(menu(saved).map(b => b.value)).toEqual(['Lore', 'Mining Lore']);
    expect(rank(saved, 'Mining Lore')).toEqual(['trained']);
});
