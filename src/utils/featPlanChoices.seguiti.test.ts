import { afterEach, expect, it } from 'vitest';
import { ancestries, getFeatById, getHeritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { makePrintTranslator } from './printSheet';
import { resetPlanRecalcMemo } from './planRecalc';
import { getEffectiveFeats } from './featSlotUsage';

afterEach(() => resetPlanRecalcMemo());
const sheet = (name = 'Human', heritage?: string) => calc({ ...createEmptyCharacter(), level: 10,
    classId: getClassIdByName('Fighter')!, ancestryId: ancestries.find(a => a.name === name)!.id,
    heritageId: heritage && getHeritages().find(h => h.name === heritage)!.id });
const def = (id: string) => getFeatById(id)!;
const slug = (f: CharacterFeat) => def(f.featId)?.id;
const take = (c: Character, id: string, level = 1, slotType: CharacterFeat['slotType'] = 'ancestry') =>
    applyFeatSelection(c, { feat: def(id), level, slotType, source: slotType as CharacterFeat['source'], grantedItems: parseGrantedItems(def(id)) }, 0)!;
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const index = (c: Character, id: string) => c.feats.findIndex(f => slug(f) === id);
const plan = (c: Character, id: string, language: 'en' | 'it' = 'en') => getFeatPlanChoices(c, {
    language, t: makePrintTranslator(language), getName: e => language === 'it' && e.nameIt || e.name,
}, index(c, id));
const pick = (c: Character, id: string, flag: string, value: string) => setFeatPlanChoice(c, index(c, id), flag, value);
const assured = (c: Character) => c.skills.filter(s => s.assuranceRanks).map(s => s.name);

// Only the linked entries from L5-weight-prima.json and L5-gnome-prima.json.
const preset = '{item|flags.system.rulesSelections.skill}';
function beforeL5(gnome: boolean): Character {
    const level = gnome ? 1 : 5;
    const grantedBy = gnome ? 'gnome-obsession' : 'weight-of-experience';
    const answer = gnome ? 'lore' : preset;
    const bonus = { level, slotType: 'ancestry', source: 'bonus', grantedBy } as const;
    return { ...sheet(gnome ? 'Gnome' : 'Human'), feats: [
        { featId: def(grantedBy).rawId!, level, slotType: 'ancestry', source: 'ancestry' },
        ...(gnome ? [{ ...bonus, featId: 'additional-lore' }] : []),
        { ...bonus, featId: 'assurance', choices: [answer], choiceMap: { assurance: answer } },
    ] };
}

for (const gnome of [false, true]) {
    it('L5 prima del lotto, nessuna risposta apparente di Garanzia per ' + (gnome ? 'Gnomo' : 'Peso'), () => {
        const saved = beforeL5(gnome);
        const first = open(saved);
        const third = open(open(first));
        const down = open({ ...third, level: 4 });
        for (const c of [first, third, down, open({ ...down, level: 10 })]) {
            const pos = index(c, 'assurance');
            expect(assured(c)).toEqual([]);
            for (const language of ['it', 'en'] as const) {
                const slots = plan(c, 'assurance', language);
                expect.soft(slots.map(s => s.value)).toEqual([]);
                expect.soft(getFeatChoiceDisplayLabels(c, {
                    language, t: makePrintTranslator(language), getName: e => language === 'it' && e.nameIt || e.name,
                }, slots).get(pos)).toBeUndefined();
            }
            if (gnome) expect(c.feats[pos]).toMatchObject({ choices: ['lore'], choiceMap: { assurance: 'lore' } });
            else expect(JSON.stringify(c.feats[pos])).not.toContain('{item|');
        }
        expect(assured(open(gnome ? pick(third, 'additional-lore', 'lore', 'Sailing')
            : pick(third, 'weight-of-experience', 'skill', 'Arcana')))).toEqual([gnome ? 'Sailing Lore' : 'Arcana']);
    });
}

it('L5 Peso con Lore senza materia non offre il segnaposto neppure prima della migrazione', () => {
    const saved = beforeL5(false);
    saved.feats[0].choices = ['Lore'];
    for (const c of [saved, open(saved)]) {
        for (const language of ['it', 'en'] as const) {
            const slots = plan(c, 'assurance', language);
            expect.soft(slots.some(s => s.value || s.options.some(o => o.value.includes('{item|')))).toBe(false);
        }
        expect(plan(c, 'weight-of-experience').find(s => s.text)?.value).toBe('');
    }
});

it('L5 il modello in un solo campo non copre la risposta vera nell’altro', () => {
    for (const [positional, mapped] of [['Nature', preset], [preset, 'Nature']]) {
        const saved = beforeL5(false);
        const grant = saved.feats[1];
        grant.choices = [positional];
        grant.choiceMap = { assurance_assurance_0: mapped, extra: 'keep' };
        const c = open(open(open(saved)));
        expect.soft(assured(c)).toEqual(['Nature']);
        expect.soft(plan(c, 'assurance')[0]?.value).toBe('Nature');
        expect(c.feats[1].choiceMap?.extra).toBe('keep');
        expect.soft(JSON.stringify(c.feats)).not.toContain('{item|');
    }
});

it('L5 un modello al posto della materia non sostituisce la Garanzia salvata', () => {
    for (const gnome of [false, true]) {
        const saved = legacyAssurance(beforeL5(gnome), 'Nature');
        const parent = saved.feats[gnome ? 1 : 0];
        parent.choices = gnome ? [preset] : ['Lore', preset];
        parent.choiceMap = { lore: preset };
        const c = open(saved);
        expect.soft(assured(c)).toEqual(['Nature']);
        expect.soft(plan(c, 'assurance')[0]?.value).toBe('Nature');
        expect.soft(plan(c, gnome ? 'additional-lore' : 'weight-of-experience').find(s => s.text)?.value).toBe('');
    }
});

function legacyAssurance(c: Character, value: string): Character {
    return { ...c, feats: c.feats.map(f => slug(f) === 'assurance'
        ? { ...f, choiceMap: { assurance: value, extra: 'keep' }, choices: [value] } : f) };
}

for (const parent of ['gnome-obsession', 'weight-of-experience']) {
    it('L5 apertura senza risposta di ' + parent + ' conserva la Garanzia già compilata', () => {
        const gnome = parent === 'gnome-obsession';
        const start = take(sheet(gnome ? 'Gnome' : 'Human'), parent, gnome ? 1 : 5);
        const old = legacyAssurance(start, 'nature');
        const first = open(old);
        const second = open(first);
        for (const c of [first, second, open({ ...open({ ...second, level: 1 }), level: 10 })]) {
            expect(assured(c)).toEqual(['Nature']);
            expect(c.feats[index(c, 'assurance')].choiceMap).toMatchObject({ extra: 'keep' });
        }
        const chosen = gnome ? pick(second, 'additional-lore', 'lore', 'Sailing') : pick(second, parent, 'skill', 'Arcana');
        expect(assured(open(chosen))).toEqual([gnome ? 'Sailing Lore' : 'Arcana']);
    });
}

it('L5.1 Lore generica conserva la Sapienza salvata e la casella di Garanzia finché manca la materia', () => {
    const id = 'weight-of-experience';
    const base = pick(take(sheet(), 'additional-lore', 2, 'skill'), 'additional-lore', 'lore', 'Sailing');
    const old = legacyAssurance(pick(take(base, id, 5), id, 'skill', 'Lore'), 'Sailing Lore');
    const first = open(old);
    const second = open(first);
    const lower = open({ ...second, level: 4 });
    expect(assured(lower)).toEqual([]);
    for (const c of [first, second, open({ ...lower, level: 5 })]) {
        expect.soft(assured(c)).toEqual(['Sailing Lore']);
        expect.soft(plan(c, 'assurance')[0]?.value).toBe('Sailing Lore');
        expect.soft(plan(c, id).find(s => s.text)?.value).toBe('');
    }
    const editable = plan(second, 'assurance')[0];
    expect(editable.options.map(o => o.value)).toContain('Sailing Lore');
    const done = plan(second, id).find(s => s.text)!.select(second, 'Baking');
    expect(assured(open(done))).toEqual(['Baking Lore']);
    expect(plan(done, 'assurance')).toHaveLength(0);
    expect(editable.select(done, 'Sailing Lore')).toBe(done);
});

it('L5.1 Weight of Experience addestra soltanto la Sapienza specifica al livello del talento', () => {
    const id = 'weight-of-experience';
    const c = take(sheet(), id, 5);
    const lore = plan(c, id)[0].select(c, 'Lore');
    const subject = plan(lore, id).find(s => s.text);
    expect(subject).toMatchObject({ value: '', level: 5 });
    expect(subject!.optional).toBeFalsy();
    const chosen = subject!.select(lore, 'Sailing');
    const low = open({ ...chosen, level: 4 });
    const skills = (pg: Character) => pg.skills.filter(s => s.name === 'Sailing Lore');
    expect(skills(low)).toHaveLength(0);
    expect(assured(low)).toEqual([]);
    for (const pg of [chosen, open(open(chosen)), open({ ...low, level: 5 })]) {
        expect(skills(pg)).toMatchObject([{ proficiency: 'trained', assuranceRanks: 1 }]);
        expect(assured(pg)).toEqual(['Sailing Lore']);
    }
    const changed = pick(chosen, id, 'skill', 'Nature');
    expect(skills(changed)).toHaveLength(0);
    expect(assured(changed)).toEqual(['Nature']);
    expect(plan(changed, id).some(s => s.text)).toBe(false);
    expect(subject!.select(changed, 'Baking')).toBe(changed);
});

it('L5.1 Weight of Experience segue la scelta e non salva il modello', () => {
    const id = 'weight-of-experience';
    const c = take(sheet(), id, 5);
    expect.soft(c.feats[index(c, 'assurance')].choices?.[0] ?? '').toBe('');
    const started = pick(c, id, 'skill', 'arcana');
    const changed = pick(open(started), id, 'skill', 'nature');
    expect(assured(started)).toEqual(['Arcana']);
    expect(assured(changed)).toEqual(['Nature']);
    const low = open({ ...changed, level: 4 });
    expect(assured(low)).toEqual([]);
    expect(assured(calc({ ...low, level: 5 }))).toEqual(['Nature']);
    expect(plan(changed, 'assurance')).toHaveLength(0);
});

it('L5.2 Gnome Obsession applica Assurance alla Conoscenza scelta e poi cambiata', () => {
    const c = take(sheet('Gnome'), 'gnome-obsession');
    const chosen = pick(c, 'additional-lore', 'lore', 'Sailing');
    expect(assured(chosen)).toEqual(['Sailing Lore']);
    expect(assured(open(pick(chosen, 'additional-lore', 'lore', 'Baking Lore')))).toEqual(['Baking Lore']);
    expect(assured(pick(chosen, 'additional-lore', 'lore', ''))).toEqual([]);
    expect(plan(chosen, 'assurance')).toHaveLength(0);
});

it('L5.3 Gnome Obsession chiede una sola Conoscenza obbligatoria', () => {
    const c = open(take(sheet('Gnome'), 'gnome-obsession'));
    const slots = plan(c, 'additional-lore');
    expect(slots).toHaveLength(1);
    expect(slots[0]).toMatchObject({ text: true, value: '' });
    expect(slots[0].optional).toBeFalsy();
    expect(plan(c, 'assurance')).toHaveLength(0);
});

it('L5.2 una seconda Garanzia personale non ripristina «lore» su quella incompleta', () => {
    const c = take(sheet('Gnome'), 'gnome-obsession');
    const manual: CharacterFeat = { featId: 'assurance', source: 'skill', level: 2, choices: ['athletics'] };
    const reopened = open({ ...c, feats: [...c.feats, manual] });
    expect(reopened.feats.find(f => slug(f) === 'assurance' && f.grantedBy)?.choices?.[0] ?? '').toBe('');
    expect(assured(reopened)).toEqual(['Athletics']);
});

for (const [ancestry, parent, child, value] of [
    ['Merfolk', 'seasong', 'virtuosic-performer', 'singing'],
    ['Anadi', 'web-weaver', 'specialty-crafting', 'weaving'],
]) it('L5.11 ' + parent + ' ripristina solo la copia concessa vuota', () => {
    const c = take(sheet(ancestry), parent);
    const old = { ...c, feats: c.feats.map(f => slug(f) === child ? { ...f, choices: undefined, choiceMap: undefined } : f) };
    const flag = parent === 'seasong' ? 'performanceType' : 'specialtyCrafting';
    const blank = { ...old, feats: old.feats.map(f => slug(f) === child ? { ...f, choiceMap: { [child + '_' + flag + '_0']: '' } } : f) };
    for (const restored of [calc(old), open(old), open(open(old)), open(blank)]) {
        expect(restored.feats[index(restored, child)].choices?.[0]).toBe(value);
    }
    const saved = { ...old, feats: old.feats.map(f => slug(f) === child ? { ...f, choices: [parent === 'seasong' ? 'acting' : 'alchemy'] } : f) };
    expect(open(saved).feats[index(saved, child)].choices).toEqual(saved.feats[index(saved, child)].choices);
});

const box = (c: Character, flag: string) => plan(c, 'pet', 'it').find(p => p.id.endsWith('-' + flag))!;
for (const language of ['it', 'en'] as const) {
    it('L5.5 Capacità 3 in ordine alfabetico in ' + language, () => {
        const c = take(take(sheet(), 'pirate-dedication', 2, 'class'), "pirate's-pet", 4, 'class');
        const labels = plan(c, 'pet', language).find(s => s.id.endsWith('-petAbility3'))!.options.map(o => o.label);
        expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, language)));
    });
}
it('L5.4 Friend of the Sea conserva due scelte oltre a Scurovisione e Resistente', () => {
    const c = take(sheet('Elf'), 'friend-of-the-sea');
    expect(plan(c, 'pet').map(p => p.value)).toEqual(expect.arrayContaining(['aquatic', 'darkvision', 'tough']));
    for (const id of ['darkvision', 'tough']) {
        expect(box(c, 'petAbility1').options.map(o => o.value)).not.toContain(id);
        expect(box(c, 'petAbility2').select(c, id)).toBe(c);
    }
    const old = { ...c, feats: c.feats.map(f => slug(f) === 'pet' ? { ...f, choiceMap: { petAbility1: 'tough' } } : f) };
    expect(box(open(old), 'petAbility1')).toMatchObject({ duplicate: true, value: '' });
    expect(open(old).feats[index(old, 'pet')].choiceMap?.petAbility1).toBe('tough');
});

it("L5.5 Pirate's Pet ha una terza scelta ampliata distinta, anche a menu aperto", () => {
    const c = take(take(sheet(), 'pirate-dedication', 2, 'class'), "pirate's-pet", 4, 'class');
    const third = box(c, 'petAbility3');
    expect(third?.options).toHaveLength(16);
    const first = box(c, 'petAbility1');
    expect(first.options).toHaveLength(10);
    expect(first.select(c, 'valet')).toBe(c);
    const changed = first.select(c, 'flier');
    expect(third.select(changed, 'flier')).toBe(changed);
    const done = third.select(changed, 'valet');
    const low = open({ ...done, level: 2 });
    expect(box(calc({ ...low, level: 4 }), 'petAbility3').value).toBe('valet');
});

it('L5.6 Movimento Rapido offre solo le Velocità da 7,5 m e ricorda la risposta', () => {
    const c = take(sheet(), 'pet', 3, 'general');
    const fast = pick(pick(pick(c, 'pet', 'petHabitat', 'aquatic'), 'pet', 'petAbility1', 'fast-movement'), 'pet', 'petAbility2', 'flier');
    const speed = box(fast, 'petSpeed');
    expect(speed?.options.map(o => o.value)).toEqual(['swim', 'fly']);
    const chosen = speed.select(fast, 'fly');
    const changed = pick(chosen, 'pet', 'petAbility2', 'burrower');
    expect(box(changed, 'petSpeed')).toMatchObject({ value: '' });
    expect(speed.select(changed, 'fly')).toBe(changed);
    expect(box(open(pick(changed, 'pet', 'petAbility2', 'flier')), 'petSpeed').value).toBe('fly');
    expect(box(pick(fast, 'pet', 'petAbility1', 'amphibious'), 'petSpeed')).toBeUndefined();
});

it('L5.14 Nano dell’Incudine, due specialità diverse anche a menu aperto', () => {
    const c = sheet('Dwarf', 'Anvil Dwarf');
    const slots = (pg: Character) => getFeatPlanChoices(pg, { language: 'en', t: makePrintTranslator('en'), getName: e => e.name })
        .filter(p => p.id.endsWith('-specialtyCrafting'));
    const [a, b] = slots(c);
    const first = a.select(c, 'alchemy');
    expect(slots(first)[1].options.map(o => o.value)).not.toContain('alchemy');
    expect(b.select(first, 'alchemy')).toBe(first);
    const both = open(b.select(first, 'weaving'));
    expect(slots(both).map(p => p.value)).toEqual(['alchemy', 'weaving']);
    expect(slots(both)[0].options.map(o => o.value)).not.toContain('weaving');
});

it('B2011 Aquatic Adaptation crea già la stessa voce della scheda riaperta', () => {
    const c = calc({ ...sheet('Lizardfolk', 'Wetlander Lizardfolk'), level: 1 });
    const row = (pg: Character) => pg.feats.find(f => f.grantedBy === 'ancestry-feature:aquatic-adaptation')!;
    const saved = open(c);
    expect(row(saved)).toEqual(row(c));
    expect(row(c)).toMatchObject({ featId: 'breath-control', slotType: 'bonus' });
    const old = open({ ...c, feats: [{ ...row(c), slotType: undefined }] });
    expect(row(calc({ ...calc({ ...old, level: 20 }), level: 1 }))).toEqual(row(c));
});

it('L5.8 Aquatic Adaptation del Lucertoloide dà Controllo del Respiro solo finché resta la stirpe', () => {
    const c = sheet('Lizardfolk');
    const count = (pg: Character) => getEffectiveFeats(pg).filter(f => slug(f) === 'breath-control').length;
    expect(count(c)).toBe(1);
    expect(count(open(c))).toBe(1);
    const human = calc({ ...c, ancestryId: sheet().ancestryId });
    expect(count(human)).toBe(0);
    const again = calc({ ...human, ancestryId: c.ancestryId });
    expect(count(again)).toBe(1);
    const manual = take(sheet(), 'breath-control', 3, 'general');
    expect(count(calc({ ...manual, ancestryId: c.ancestryId }))).toBe(1);
    expect(count(calc({ ...manual, ancestryId: c.ancestryId, level: 1 }))).toBe(1);
});

it('L5.9 tra copie manuali non ripetibili prevale quella compilata in gioco', () => {
    const c = sheet();
    c.feats = [{ featId: 'pet', level: 3, source: 'general' },
        { featId: def('pet').rawId!, level: 7, source: 'general', choiceMap: { petType: 'bird' } }];
    expect(getEffectiveFeats(c)[0].choiceMap?.petType).toBe('bird');
    expect(getEffectiveFeats({ ...c, level: 3 })).toEqual([c.feats[0]]);
});

it('L5.12 Choir Politic addestra in Religione con la Dedizione della Strega', () => {
    for (const featId of ['witch-dedication', def('witch-dedication').rawId!]) {
        const c = calc({ ...sheet(), feats: [{ featId, level: 2, source: 'class', choiceMap: { patron: 'choir-politic' } }] });
        const trained = (pg: Character) => pg.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name);
        expect(trained(c)).toContain('Religion');
        expect(trained(c)).not.toContain('Society');
        expect(trained(calc({ ...c, level: 1 }))).not.toContain('Religion');
    }
});

for (const [heritage, first, second] of [
    ['Breaker Surki', 'Cuneo da Scavo', 'Speroni di Ancoraggio'],
    ['Elytron Surki', 'Ali Luminose', 'Membrane Risonanti'],
    ['Hardshell Surki', 'Carapace Rinforzato', 'Campo Smorzante'],
    ['Lantern Surki', 'Raggio della Lanterna', 'Strobo della Lanterna'],
]) it('D10 Grand Metamorphosis mostra i nomi di ' + heritage, () => {
    const id = 'grand-metamorphosis';
    const c = take(sheet('Surki', heritage), id, 9);
    const slot = plan(c, id, 'it')[0];
    expect(slot.options.map(o => o.label)).toEqual(expect.arrayContaining([first, second]));
    const saved = open(slot.select(c, slot.options[0].value));
    expect(plan(saved, id, 'it')[0].value).toBe(slot.options[0].value);
    expect(plan(saved, id)[0].options.every(o => !o.label.includes('-'))).toBe(true);
});
