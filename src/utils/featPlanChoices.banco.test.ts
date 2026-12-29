import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getArmor, getFeatById, getHeritages, getWeapons, getSpells } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { FOURBERIE_STANCE, setStrikeStance } from './grantedUnarmedStrikes';
import { activateStance } from './monkStances';
import { getCantripsKnownLimit, setDirgeCantrip } from './spellListData';
import { getSpellPrintData } from './printSpells';
import { addBrowserSpellTo } from './spellsPanelState';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAlchemicalCraftingFormulaChoices } from './alchemicalCraftingFormulas';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection, clearFeatSlotType } from './featSelection';
import { getDeities } from '../data/deities';
import { applyAncestrySelection, applyClassSelection } from './characterSelections';
import { removeFeat } from './featActions';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getEldritchArchetypeOptions } from './rogueChoices';
import { checkPrerequisites } from './prereqValidator';
import { recalculateCharacter } from './characterRecalculator';
import { getSkillTrainingOffer, isSkillAlreadyTrained } from './skillActions';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions } from './alchemicalCraftingFormulas';
import { getEffectiveFeats, occupiesFeatSlot } from './featSlotUsage';
import { getRecoveryCheckDC } from './generalFeatEffects';
import { processDedicationSpellcasting } from './recalcSpells';
import { getInnateSpellProficiency } from './innateSpellStats';
import { getAncestryById } from '../data';
import { makePrintTranslator } from './printSheet';

it('i modificatori rispettano livello e casella anche a parità di livello', () => {
    const feats: Character['feats'] = [
        { featId: 'incredible-initiative', level: 3, source: 'skill', slotType: 'skill' },
        { featId: 'fleet', level: 3, source: 'general', slotType: 'general' },
    ];
    const normal = rogue({ feats });
    const again = rogue({ feats: [...feats].reverse() });
    expect(normal.buffs?.filter(b => b.source?.startsWith('feat:')).map(b => b.source))
        .toEqual(['feat:Incredible Initiative', 'feat:Fleet']);
    expect(again.buffs).toEqual(normal.buffs);
});
function rogue(extra: Partial<Character> = {}) {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 20, ...extra });
}
const labels = { language: 'en' as const, t: makePrintTranslator('en'), getName: (e: { name: string }) => e.name };
const plan = (c: Character) => getFeatPlanChoices(c, labels);
const trick = { classSpecializationId: 'racket_eldritch_trickster', abilityBaseScores: { int: 14 } };

it('una sostituzione non apre una seconda casella alla stessa Dedizione, anche in Classe Doppia', () => {
    const deityId = getDeities().find(d => d.name === 'Nethys')!.id;
    for (const [slug, choice, first, second] of [
        ['druid', 'leaf-order', 'Nature', 'Diplomacy'],
        ['sorcerer', 'imperial', 'Arcana', 'Society'],
        ['summoner', 'angel', 'Diplomacy', 'Religion'],
        ['cleric', '', 'Religion', 'Arcana'],
        ['champion', '', 'Religion', 'Arcana'],
        ['oracle', 'flames', 'Religion', 'Acrobatics'],
        ['campfire-chronicler', '', 'Religion', 'Survival'],
    ]) {
        const feat = getFeatById(slug + '-dedication')!;
        const own = parseFeatChoices(feat).map((_, i) => i ? '' : choice);
        for (const featId of [feat.id, feat.rawId!]) {
            const high = rogue({ level: 2, deityId, feats: [{ featId, level: 2, source: 'class', choices: [...own, second, 'Thievery'] }],
                ...(slug === 'druid' ? { secondaryClassId: getClassIdByName('Ranger')!, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }
                    : { manualSkillTraining: [first] }) });
            const low = recalculateCharacter({ ...high, level: 1 });
            const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
            expect.soft(rank(low, first), slug).toBe('trained');
            expect.soft(rank(low, second), slug).toBe('untrained');
            for (const c of [high, recalculateCharacter({ ...low, level: 2 })]) {
                expect.soft(plan(c).filter(b => b.id.includes('-grantPick_')).map(b => b.id.split('-').pop()), slug).toEqual(['grantPick_0']);
                const replacement = plan(c).find(b => b.id.endsWith('-grantPick_0'))!;
                expect.soft(replacement.value, slug).toBe('');
                expect.soft(replacement.options.map(o => o.value), slug).not.toContain(second);
                expect.soft(rank(c, second), slug).toBe('trained');
                expect.soft(rank(c, 'Thievery'), slug).toBe('untrained');
            }
        }
    }
});

it('la sostituzione sospesa da Leaf torna valida con l’ordine precedente', () => {
    const feat = getFeatById('druid-dedication')!;
    const c = rogue({ manualSkillTraining: ['Nature'], feats: [{ featId: feat.rawId!, level: 2, source: 'class' }] });
    const order = (pg: Character) => plan(pg).find(b => b.id.endsWith('-' + parseFeatChoices(feat)[0].flag))!;
    const pick = (pg: Character) => plan(pg).find(b => b.id.endsWith('-grantPick_0'))!;
    const animal = order(c).select(c, 'animal-order');
    const selected = pick(animal).select(animal, 'Diplomacy');
    expect(pick(selected).value).toBe('Diplomacy');
    const leaf = prepareStoredCharacter(order(selected).select(selected, 'leaf-order'));
    expect.soft(pick(leaf).value).toBe('');
    expect(pick(order(leaf).select(leaf, 'animal-order')).value).toBe('Diplomacy');
    expect(pick(pick(leaf).select(leaf, 'Thievery')).value).toBe('Thievery');
});

it('Natural Skill cancella solo la Sapienza della casella cambiata, comprese le vecchie chiavi', () => {
    const feat = getFeatById('natural-skill')!;
    for (const featId of [feat.id, feat.rawId!]) for (const i of [0, 1]) {
        const names = ['Absalom Lore', 'Warfare Lore'];
        const c = rogue({ ancestryId: getAncestryById('Human')!.id, feats: [{ featId, source: 'ancestry', level: 1,
            choices: ['Lore', 'Lore', ...names], choiceMap: { naturalLoreOne: names[0], 'natural-skill_naturalLoreTwo_3': names[1] } }] });
        const parent = (pg: Character) => plan(pg).find(b => b.id.endsWith(i ? '-skillTwo' : '-skillOne'))!;
        const changed = parent(c).select(c, 'Arcana');
        const entry = changed.feats.find(f => getFeatById(f.featId)?.id === feat.id)!;
        for (const answers of [entry.choices, Object.values(entry.choiceMap!)]) {
            expect.soft(answers).not.toContain(names[i]);
            expect(answers).toContain(names[1 - i]);
        }
        const back = parent(changed).select(changed, 'Lore');
        expect.soft(plan(back).find(b => b.id.endsWith(i ? '-naturalLoreTwo' : '-naturalLoreOne'))!.value).toBe('');
    }
});

it('Natural Skill riaperta con una risposta già nascosta ricomincia da una Sapienza vuota', () => {
    const saved = prepareStoredCharacter(rogue({ ancestryId: getAncestryById('Human')!.id,
        feats: [{ featId: 'natural-skill', source: 'ancestry', level: 1, choices: ['Arcana', 'Nature', 'Warfare Lore'] }] }));
    const back = plan(saved).find(b => b.id.endsWith('-skillOne'))!.select(saved, 'Lore');
    expect(plan(back).find(b => b.id.endsWith('-naturalLoreOne'))!.value).toBe('');
    expect(back.skills.some(s => s.name === 'Warfare Lore' && s.proficiency !== 'untrained')).toBe(false);
});

it('la Dedizione del racket lascia la scheda al cambio di classe senza modificare la mente di classe', () => {
    const c = rogue({ ...trick, eldritchTricksterArchetype: 'psychic' });
    const picked = plan(c).find(b => b.id.endsWith('-consciousMind'))!.select(c, 'the-distant-grasp');
    expect(picked.psychicArchetype?.selectedConsciousMind).toBe('the-distant-grasp');
    expect(applyClassSelection(picked, getClassIdByName('Fighter')!).psychicArchetype).toBeUndefined();
    for (const second of [false, true]) {
        const psychic = getClassIdByName('Psychic')!;
        const sheet = rogue({ psychicConsciousMind: 'the-oscillating-wave', psychicArchetype: picked.psychicArchetype,
            ...(second ? { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: psychic } : { classId: psychic }) });
        expect(sheet.psychicConsciousMind).toBe('the-oscillating-wave');
        expect(sheet.psychicArchetype).toBeUndefined();
    }
});

it('Classe Doppia sospende la Dedizione del racket con le sue risposte fino al cambio della fonte', () => {
    for (const [id, answer, skill] of [
        ['psychic', 'the-distant-grasp', 'Occultism'], ['druid', 'leaf-order', 'Nature'],
        ['sorcerer', 'imperial', 'Arcana'], ['witch', 'choir-politic', 'Religion'],
    ]) {
        const feat = getFeatById(id + '-dedication')!;
        for (const featId of [feat.id, feat.rawId!]) {
            const start = rogue({ level: 10, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
                secondaryClassSpecializationId: trick.classSpecializationId, eldritchTricksterArchetype: id,
                variantRules: { ...createEmptyCharacter().variantRules, dualClass: true, freeArchetype: true } });
            const box = (c: Character, flag: string) => plan(c).find(b => b.id.endsWith('-' + flag))!;
            const flag = parseFeatChoices(feat)[0].flag;
            let picked = box(start, flag).select(start, answer);
            if (id === 'psychic') {
                const psi = box(picked, 'psiCantrip');
                picked = psi.select(picked, psi.options[0].value);
            }
            const off = recalculateCharacter({ ...picked, variantRules: { ...picked.variantRules, dualClass: false },
                feats: picked.feats.map(f => f.featId === feat.id ? { ...f, featId } : f) });
            const copy = (c: Character) => c.feats.find(f => getFeatById(f.featId)?.id === feat.id);
            expect.soft(copy(off), id).toBeDefined();
            if (copy(off)) expect(occupiesFeatSlot(copy(off)!)).toBe(false);
            expect(getEffectiveFeats(off)).not.toContain(copy(off));
            expect(off.archetypeDedications).not.toHaveProperty(id);
            expect(off.skills.find(s => s.name === skill)?.proficiency, id).toBe('untrained');
            expect(off.spellcasting?.archetypeCasting).toBeFalsy();
            const saved = prepareStoredCharacter(off);
            const on = recalculateCharacter({ ...saved, variantRules: picked.variantRules });
            expect.soft(box(on, flag).value, id).toBe(answer);
            if (id === 'psychic') expect.soft(box(on, 'psiCantrip').value).toBe(box(picked, 'psiCantrip').value);
            for (const change of [{ secondaryClassId: getClassIdByName('Monk')! },
                { secondaryClassSpecializationId: 'racket_thief' }, { eldritchTricksterArchetype: 'wizard' }]) {
                const changed = recalculateCharacter({ ...saved, ...change });
                expect(copy(changed)).toBeUndefined();
                expect(changed.psychicArchetype).toBeUndefined();
            }
        }
    }
});

it('riaprire la vecchia scheda senza voce del racket conserva mente e trucchetto a Classe Doppia spenta', () => {
    const feat = getFeatById('psychic-dedication')!;
    const box = (c: Character, flag: string) => plan(c).find(b => b.id.endsWith('-' + flag))!;
    for (const featId of [feat.id, feat.rawId!]) {
        const start = rogue({ level: 10, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
            secondaryClassSpecializationId: trick.classSpecializationId, eldritchTricksterArchetype: 'psychic',
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            feats: [{ featId, level: 1, source: 'bonus', slotType: 'archetype', grantedBy: 'eldritch-trickster' }] });
        const mind = box(start, 'consciousMind').select(start, 'the-distant-grasp');
        const psi = box(mind, 'psiCantrip');
        const cantrip = psi.options[0].value;
        const picked = psi.select(mind, cantrip);
        // Prima del correttivo spegnere la variante eliminava la voce, lasciando solo il vecchio modale.
        const saved = prepareStoredCharacter({ ...picked, variantRules: { ...picked.variantRules, dualClass: false },
            feats: picked.feats.filter(f => f.grantedBy !== 'eldritch-trickster') });
        expect.soft(saved.psychicArchetype, featId).toEqual(picked.psychicArchetype);
        expect(saved.archetypeDedications).not.toHaveProperty('psychic');
        expect(saved.skills.find(s => s.name === 'Occultism')?.proficiency).toBe('untrained');
        const back = recalculateCharacter({ ...prepareStoredCharacter(saved), variantRules: picked.variantRules });
        expect.soft(box(back, 'consciousMind').value, featId).toBe('the-distant-grasp');
        expect.soft(box(back, 'psiCantrip').value, featId).toBe(cantrip);
        for (const change of [{ secondaryClassId: getClassIdByName('Monk')! },
            { secondaryClassSpecializationId: 'racket_thief' }, { eldritchTricksterArchetype: 'wizard' }]) {
            expect(recalculateCharacter({ ...saved, ...change }).psychicArchetype).toBeUndefined();
        }
    }
});

it('cambiare stirpe elimina la risposta della Dedizione dell’Elfo Antico', () => {
    const heritageId = getHeritages().find(h => h.name === 'Ancient Elf')!.id;
    const c = rogue({ ancestryId: getAncestryById('Elf')!.id, heritageId, feats: [
        { featId: 'gunslinger-dedication', source: 'heritage', level: 1, grantedBy: heritageId, slotType: 'ancestry' },
    ] });
    const picked = plan(c).find(b => b.id.endsWith('-way'))!.select(c, 'drifter');
    expect(picked.gunslingerArchetype?.selectedWay).toBe('drifter');
    const human = applyAncestrySelection(picked, getAncestryById('Human')!.id);
    expect(human.gunslingerArchetype).toBeUndefined();
    expect(human.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('untrained');
});

it('le risposte esterne restano fino all’ultima copia della Dedizione, anche sopra il livello', () => {
    for (const [slug, flag, value, field] of [
        ['psychic', 'consciousMind', 'the-distant-grasp', 'psychicArchetype'],
        ['gunslinger', 'way', 'drifter', 'gunslingerArchetype'],
        ['swashbuckler', 'swashbucklersStyle', 'fencer', 'swashbucklerArchetype'],
        ['thaumaturge', 'implement', 'mirror', 'thaumaturgeArchetype'],
    ] as const) {
        const feat = getFeatById(slug + '-dedication')!;
        for (const featId of [feat.id, feat.rawId!]) {
            const item = { featId, level: 2, source: 'class', slotType: 'class' } as const;
            const initial = rogue({ feats: [item] });
            const box = (c: Character) => plan(c).find(b => b.id.endsWith('-' + flag))!;
            const picked = box(initial).select(initial, value);
            expect(picked[field], slug).toBeDefined();
            const copy = { ...item, level: 4, slotType: 'general' as const };
            const low = clearFeatSlotType(recalculateCharacter({ ...picked, level: 1, feats: [...picked.feats, copy] }), 'class')!;
            expect(low[field], slug).toEqual(picked[field]);
            expect(box(recalculateCharacter({ ...low, level: 4 })).value, slug).toBe(value);
            const cleared = clearFeatSlotType(picked, 'class')!;
            const replaced = applyFeatSelection(picked, { feat: getFeatById('mobility')!, level: 2, source: 'class', slotType: 'class' }, 0)!;
            const removed = removeFeat(picked, { selectionType: 'classFeat', selectionLevel: 2, selectionSlotIndex: 0, entryIndex: null }, featId)!;
            for (const lost of [cleared, replaced, removed, prepareStoredCharacter({ ...picked, feats: [] })]) {
                expect.soft(lost[field], slug).toBeUndefined();
                expect.soft(box(recalculateCharacter({ ...lost, feats: [item] })).value, slug).toBe('');
            }
        }
    }
});

it('Minor Magic rimossa lascia la stessa base di una scheda senza innati', () => {
    const feat = getFeatById('minor-magic')!;
    const ded = { featId: 'druid-dedication', level: 4, source: 'class' } as const;
    for (const featId of [feat.id, feat.rawId!]) {
        const magic = rogue({ level: 4, feats: [{ featId, level: 2, source: 'class',
            choiceMap: { tradition: 'primal', cantrip1: getSpells().find(s => s.name === 'Guidance')!.id } }] });
        const both = recalculateCharacter({ ...magic, feats: [...magic.feats, ded] });
        expect(both.spellcasting?.archetypeBaseline?.tradition).toBe('primal');
        const removed = recalculateCharacter({ ...both, feats: [ded] });
        expect.soft(removed.spellcasting?.archetypeBaseline?.tradition).toBe('arcane');
        expect.soft(removed.spellcasting?.archetypeBaseline).toEqual(prepareStoredCharacter(removed).spellcasting?.archetypeBaseline);
        const changed = recalculateCharacter({ ...both, feats: both.feats.map(f => f.featId === featId
            ? { ...f, choiceMap: { ...f.choiceMap, tradition: 'divine' } } : f) });
        expect(changed.spellcasting?.innateSpells?.[0]?.tradition).toBe('divine');
        expect.soft(changed.spellcasting?.archetypeBaseline?.tradition).toBe('divine');
    }
});

it('Campione prima o seconda classe, Minor Magic rimossa lascia la base della riapertura', () => {
    const champion = getClassIdByName('Champion')!;
    const feat = getFeatById('minor-magic')!;
    for (const second of [false, true]) for (const devotion of [false, true]) for (const featId of [feat.id, feat.rawId!]) {
        const cause = devotion ? 'cause_justice' : undefined;
        const magic = rogue({ level: 12, deityId: devotion ? getDeities().find(d => d.name === 'Nethys')!.id : undefined,
            ...(second ? { secondaryClassId: champion, secondaryClassSpecializationId: cause,
                variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }
                : { classId: champion, classSpecializationId: cause }),
            feats: [{ featId, level: 2, source: 'class', choiceMap: { tradition: 'primal', cantrip1: getSpells().find(s => s.name === 'Guidance')!.id } }] });
        const ded = { featId: 'druid-dedication', level: 12, source: 'class' } as const;
        expect(magic.spellcasting?.innateSpells?.[0]?.tradition).toBe('primal');
        expect(magic.spellcasting?.tradition).toBe('divine');
        const both = recalculateCharacter({ ...magic, feats: [...magic.feats, ded] });
        const removed = recalculateCharacter({ ...both, feats: [ded] });
        const baseline = removed.spellcasting?.archetypeBaseline;
        // Without Minor Magic even the empty block uses the Champion's neutral class tradition.
        const clean = recalculateCharacter({ ...removed, spellcasting: undefined, feats: [] }).spellcasting!;
        expect(clean.tradition).toBe('divine');
        expect.soft(baseline).toEqual({ tradition: clean.tradition, keyAbility: clean.keyAbility,
            spellcastingType: clean.spellcastingType, proficiency: clean.proficiency });
        expect.soft(baseline).toEqual(prepareStoredCharacter(removed).spellcasting?.archetypeBaseline);
        expect(removed.spellcasting?.proficiency).toBe(both.spellcasting?.proficiency);
    }
});

it('due riferimenti alla stessa voce conservano un solo effetto e i due posti salvati', () => {
    const pick: Character['feats'][number] = { featId: 'bouncy-goblin', level: 1, source: 'ancestry' };
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, feats: [pick, pick] });
    expect(c.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('trained');
    expect(c.feats.filter(f => f.featId === pick.featId)).toHaveLength(2);
    expect(getEffectiveFeats(c).filter(f => f.featId === pick.featId)).toHaveLength(1);
});

it('Major Lesson mantiene le tre scelte distinte ai livelli consentiti', () => {
    const feat = getFeatById('major-lesson')!;
    const feats: Character['feats'] = [
        { featId: feat.id, level: 10, source: 'class', choices: ['lesson-of-death'] },
        { featId: feat.rawId!, level: 14, source: 'class', choices: ['lesson-of-snow'] },
        { featId: feat.id, level: 18, source: 'class', choices: ['lesson-of-life'] },
    ];
    for (const [level, count] of [[18, 3], [14, 2], [10, 1], [18, 3]]) {
        expect(getEffectiveFeats({ level, feats })).toEqual(feats.slice(0, count));
    }
});

it('Necromante nel Truffatore con Int +2', () => {
    const options = (int: number) => getEldritchArchetypeOptions(rogue({ ...trick, level: 1, abilityBaseScores: { int } })).map(o => o.id);
    expect(options(12)).not.toContain('necromancer');
    expect(options(14)).toContain('necromancer');
});

it('il dirge del Truffatore ha quattro trucchetti e ne prepara due intercambiabili', () => {
    const c = rogue({ ...trick, level: 2, eldritchTricksterArchetype: 'necromancer' });
    const spells = getSpells().filter(s => !s.rank && !s.isRitual && s.traditions.includes('occult') && s.rarity === 'common').slice(0, 5);
    const book = spells.reduce((pg, spell) => addBrowserSpellTo(pg, spell, {
        activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
        browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
    }), c);
    expect(getCantripsKnownLimit(book)).toBe(4);
    expect(book.spellcasting!.knownSpells).toEqual(spells.slice(0, 4).map(s => s.id));
    const prepared = (pg: Character) => getSpellPrintData(pg).entries[0].cantrips.spells.map(s => s.spell.id);
    expect(prepared(book)).toEqual([]);
    const printed = getSpellPrintData(book).entries[0].cantrips;
    expect(printed.limit).toBe(2);
    expect(printed.book?.limit).toBe(4);
    expect(printed.book?.spells.map(s => s.spell.id)).toEqual(book.spellcasting!.knownSpells);
    const pair = setDirgeCantrip(setDirgeCantrip(book, 0, spells[0].id), 1, spells[1].id);
    expect(setDirgeCantrip(pair, 2, spells[2].id)).toBe(pair);
    expect(setDirgeCantrip(pair, 0, spells[4].id)).toBe(pair);
    expect(prepared(pair)).toEqual([spells[0].id, spells[1].id]);
    const changed = prepareStoredCharacter(setDirgeCantrip(pair, 0, spells[3].id));
    expect(prepared(changed)).toEqual([spells[3].id, spells[1].id]);
    expect(changed.spellcasting!.knownSpells).toEqual(book.spellcasting!.knownSpells);
});

it('R4 le armature al 3° seguono la progressione nel piano e nella CA in entrambi gli ordini', () => {
    const feats: Character['feats'] = [
        { featId: 'armor-proficiency', source: 'general', level: 3, choices: ['medium'] },
        { featId: 'BStw1cANwx5baL6d', source: 'general', level: 3, choices: ['heavy'] },
    ];
    const equippedArmor = getArmor().find(a => a.name === 'Full Plate')!.id;
    const ac = (ch: Character) => getAC(ch, calculateConditionPenalties([]));
    const untrained = ac(rogue({ level: 3, equippedArmor }));
    for (const saved of [feats, [...feats].reverse()]) {
        const c = rogue({ level: 3, feats: saved, equippedArmor });
        expect(plan(c).filter(b => b.id.endsWith('-armorProficiency')).map(b => b.options.map(o => o.value)))
            .toEqual(saved.map(f => f.choices));
        expect(ac(c) - untrained).toBe(5);
    }
});

it('R8 anticipare Battle Harbinger conserva la chiave e i PF di Robustezza alla riapertura', () => {
    const grant = 'battle-harbinger-dedication';
    const planChoiceId = grant + ':class:4:1';
    const old = { ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed',
        level: 2, feats: [
            { featId: 'healing-hands', level: 2, source: 'class' },
            { featId: grant, level: 4, source: 'class', planChoiceId, choices: ['acrobatics'], choiceMap: { skill: 'acrobatics' } },
            { featId: 'toughness', level: 4, source: 'bonus', grantedBy: grant, choiceParentId: planChoiceId },
        ] } as Character;
    let c = prepareStoredCharacter(old);
    for (const level of [2, 3, 4, 2]) {
        c = prepareStoredCharacter({ ...c, level });
        const base = recalculateCharacter({ ...old, level, feats: [], classSpecializationId: undefined });
        expect(c.hitPoints.max - base.hitPoints.max).toBe(level);
        expect(c.feats.find(f => f.featId === grant)).toMatchObject({ level: 2, planChoiceId });
        expect(c.feats.filter(f => f.featId === 'toughness')).toMatchObject([{ level: 2, choiceParentId: planChoiceId }]);
    }
});

it.each(['occupato', 'libero', 'già migrato'])('R8 Archetipo Gratuito, posto al 2° %s: Robustezza segue la Dedizione efficace', posto => {
    const grant = 'battle-harbinger-dedication';
    const key = grant + ':class:4:1';
    const base = createEmptyCharacter();
    const feats: Character['feats'] = [
        { featId: posto === 'libero' ? getFeatById(grant)!.rawId! : grant, level: 4, source: 'class', slotType: 'archetype',
            planChoiceId: key, choices: ['acrobatics'], choiceMap: { skill: 'acrobatics' } },
        { featId: 'toughness', level: 4, source: 'bonus', slotType: 'archetype', grantedBy: grant, choiceParentId: key },
    ];
    if (posto === 'occupato') feats.unshift({ featId: 'healing-hands', level: 2, source: 'class' });
    if (posto === 'già migrato') feats.push({ featId: grant, level: 2, source: 'class', slotType: 'class',
        grantedBy: 'class-archetype:battle-creed:dedication', choices: ['acrobatics'], choiceMap: { skill: 'acrobatics' } });
    const saved = { ...base, classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed',
        level: 4, variantRules: { ...base.variantRules, freeArchetype: true }, feats };
    let c = prepareStoredCharacter(saved);
    const check = (pg: Character, active: boolean) => {
        const plain = recalculateCharacter({ ...pg, feats: [], classSpecializationId: undefined });
        expect.soft(pg.hitPoints.max - plain.hitPoints.max).toBe(active ? pg.level : 0);
        expect.soft(getRecoveryCheckDC(pg, 2)).toBe(active ? 11 : 12);
    };
    for (const level of [4, 2, 1, 3, 4]) {
        c = prepareStoredCharacter({ ...c, level });
        check(c, level >= 2);
    }
    const parent = c.feats.find(f => f.featId === grant && f.grantedBy)!;
    expect(parent.planChoiceId).toBeTruthy();
    expect(parent.planChoiceId).not.toBe(key);
    expect(c.feats.filter(f => f.featId === 'toughness').sort((a, b) => a.level - b.level)).toMatchObject([
        { level: 2, slotType: 'class', choiceParentId: parent.planChoiceId },
        { level: 4, slotType: 'archetype', choiceParentId: key },
    ]);
    expect(getEffectiveFeats(c).filter(f => f.featId === 'toughness')).toMatchObject([{ level: 2, choiceParentId: parent.planChoiceId }]);
    const entryIndex = c.feats.findIndex(f => f.planChoiceId === key);
    expect(c.feats[entryIndex]).toMatchObject({ level: 4, slotType: 'archetype', choices: ['acrobatics'] });
    const removed = removeFeat(c, { entryIndex, selectionType: 'classFeat', selectionLevel: 4, selectionSlotIndex: 0 }, grant)!;
    expect(removed.feats.filter(f => f.featId === grant)).toHaveLength(1);
    check(prepareStoredCharacter({ ...removed, level: 2 }), true);
    check(recalculateCharacter({ ...removed, classSpecializationId: 'doctrine_warpriest' }), false);
    const manualOnly = recalculateCharacter({ ...c, classSpecializationId: 'doctrine_warpriest' });
    check(manualOnly, true);
    check(recalculateCharacter({ ...manualOnly, level: 3 }), false);
});

it('Competenza nelle Armature avanza di un solo passo per copia', () => {
    const c = rogue({ feats: [{ featId: 'armor-proficiency', source: 'general', level: 3, choices: ['medium'] },
        { featId: 'BStw1cANwx5baL6d', source: 'general', level: 7 }] });
    expect(plan(c).filter(b => b.id.endsWith('-armorProficiency')).map(b => b.options.map(o => o.value))).toEqual([['medium'], ['heavy']]);
});

it('la risposta pesante resta salvata ma perde il bonus alla CA senza le medie', () => {
    const feats: Character['feats'] = [
        { featId: 'armor-proficiency', source: 'general', level: 3, choices: ['medium'] },
        { featId: 'BStw1cANwx5baL6d', source: 'general', level: 7, choices: ['heavy'] },
    ];
    const equippedArmor = getArmor().find(a => a.name === 'Full Plate')!.id;
    const c = rogue({ level: 7, feats, equippedArmor });
    const removed = recalculateCharacter({ ...c, feats: c.feats.slice(1) });
    const ac = (ch: Character) => getAC(ch, calculateConditionPenalties([]));
    expect(removed.feats[0].choices).toEqual(['heavy']);
    expect(ac(c) - ac(removed)).toBe(9);
    expect(ac(recalculateCharacter({ ...removed, feats: [feats[0], ...removed.feats] }))).toBe(ac(c));
});

it('Colpo Agile verifica il livello della voce di Nimble Roll con entrambi gli identificativi', () => {
    const strike = getFeatById('nimble-strike')!;
    const roll = getFeatById('nimble-roll')!;
    for (const featId of [roll.id, roll.rawId!]) {
        const c = rogue({ level: 10, feats: [{ featId, source: 'class', level: 12 }] });
        for (const id of [strike.id, strike.rawId!]) {
            expect(checkPrerequisites({ ...strike, id }, c)).toMatchObject({
                met: true, warnings: ['Nimble Roll'], checkedWarnings: ['Nimble Roll'],
            });
            expect(checkPrerequisites({ ...strike, id }, { ...c, level: 12 }).warnings ?? []).toEqual([]);
        }
    }
});

it('Colpo Agile avvisa se manca Rotolata Agile senza bloccare', () => {
    const feat = getFeatById('nimble-strike')!;
    expect(checkPrerequisites(feat, rogue())).toMatchObject({ met: true, warnings: ['Nimble Roll'] });
    expect(checkPrerequisites(feat, rogue({ feats: [{ featId: 'nimble-roll', source: 'class', level: 8 }] })).warnings ?? []).toEqual([]);
});

it('Fourberie offre pugnali o dardi e permette di cambiare scelta', () => {
    const c = rogue({ feats: [{ featId: '80CEAB05TP5ki9iW', level: 2, source: 'class' }] });
    const [slot] = plan(c);
    expect(slot?.options.map(o => o.value)).toEqual(['dagger', 'dart']);
    const picked = slot.select(c, 'dagger');
    expect(plan(picked)[0].value).toBe('dagger');
    expect(plan(slot.select(picked, 'dart'))[0].value).toBe('dart');
});

it('R11 la Gru della finestra e le carte della barra si escludono in entrambi i versi', () => {
    const deck = { id: 'EsqFTJXcmzfngRgL', name: 'Playing Cards', bulk: 0 };
    const c = rogue({ equipment: [deck], feats: [
        { featId: "fane's-fourberie", source: 'class', level: 2, choiceMap: { cardWeapon: 'dart' }, choices: ['dart'] },
        { featId: 'crane-stance', source: 'class', level: 1 },
    ] });
    const strikes = (pg: Character) => getEquippedStrikeItems(pg, getWeapons()).map(s => s.id);
    const crane = activateStance(c, 'crane-stance');
    expect(strikes(crane)).toEqual(['stance-crane-wing']);
    const cards = setStrikeStance(crane, FOURBERIE_STANCE, true);
    expect.soft(strikes(cards)).toContain(deck.id);
    expect.soft(cards.activeMonkStance).toBeUndefined();
    const back = activateStance(cards, 'crane-stance');
    expect(back.activeToggles).not.toContain(FOURBERIE_STANCE);
    expect(strikes(back)).toEqual(strikes(crane));
});

it('Fourberie trasforma il mazzo solo nella posizione, con le stesse rune', () => {
    const deck = { id: 'EsqFTJXcmzfngRgL', name: 'Playing Cards', bulk: 0, runes: { potencyRune: 1, propertyRunes: ['flaming'] } };
    let pg = rogue({ feats: [{ featId: "fane's-fourberie", source: 'class', level: 2 }], equipment: [deck] });
    const card = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => i.id === deck.id);
    for (const [choice, group] of [['dagger', 'knife'], ['dart', 'dart']]) {
        expect(card(pg)).toBeUndefined();
        pg = setStrikeStance(plan(pg)[0].select(pg, choice), 'stance:fanes-fourberie', true);
        const item = card(pg)!;
        expect(item?.weaponData.group).toBe(group);
        expect(item.runes).toMatchObject(deck.runes);
        expect(getStrikeLine(pg, item, labels).displayName).toContain(choice === 'dart' ? 'Dart' : 'Dagger');
        expect(card({ ...pg, level: 1 })).toBeUndefined();
        pg = setStrikeStance(pg, 'stance:fanes-fourberie', false);
        expect(pg.equipment[0]).toEqual(deck);
    }
    expect(card(pg)).toBeUndefined();
});

it('Musa Molteplice filtra separatamente ogni concessione', () => {
    const c = rogue({ classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_maestro', feats: [
        { featId: 'multifarious-muse', level: 2, source: 'class', choices: ['enigma'] },
        { featId: 'a898miJnjgD93ZsX', level: 4, source: 'class', choices: ['warrior'] },
    ] });
    expect(plan(c).filter(b => b.id.endsWith('-feat')).map(b => b.options.map(o => getFeatById(o.value)?.id))).toEqual([['bardic-lore'], ['martial-performance']]);
});

const bard = (feats: Character['feats']) => rogue({ classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_maestro', level: 4, feats });

it('una concessione di musa incompatibile non lascia focus dopo la riapertura', () => {
    const c = prepareStoredCharacter(bard([
        { featId: 'multifarious-muse', level: 2, source: 'class', choices: ['enigma', 'hymn-of-healing'], planChoiceId: 'a' },
        { featId: 'hymn-of-healing', level: 2, source: 'bonus', grantedBy: 'multifarious-muse', choiceParentId: 'a' },
    ]));
    expect(c.feats[0].choices).toContain('hymn-of-healing');
    expect(c.spellcasting?.focusSpells ?? []).not.toContain('gSUQlTDYoLDGAsCP');
    expect(getEffectiveFeats(c).some(f => f.featId === 'hymn-of-healing')).toBe(false);
});

it('Bardic Lore al 4° non impedisce la concessione al 2°', () => {
    const c = bard([{ featId: 'multifarious-muse', level: 2, source: 'class', choices: ['enigma'] },
        { featId: 'bardic-lore', level: 4, source: 'class', slotType: 'class' }]);
    const box = plan(c).find(b => b.id.endsWith('-feat'))!;
    expect(box.options).toHaveLength(1);
    const chosen = box.select(c, box.options[0].value);
    for (const level of [2, 4]) {
        const pg = recalculateCharacter({ ...chosen, level });
        expect(getEffectiveFeats(pg).filter(f => getFeatById(f.featId)?.id === 'bardic-lore').map(f => f.level)).toEqual([2]);
        expect(pg.feats.some(f => f.level === 4 && f.featId === 'bardic-lore')).toBe(true);
    }
});

it.each(['feat', 'multifarious-muse_feat', 'a898miJnjgD93ZsX_feat_1'])('cambiare musa elimina anche %s', key => {
    const c = bard([{ featId: 'multifarious-muse', level: 2, source: 'class', choices: ['enigma', 'bardic-lore'],
        choiceMap: { muse: 'enigma', [key]: 'bardic-lore' } }]);
    const changed = plan(c).find(b => b.id.endsWith('-muse'))!.select(c, 'warrior');
    const again = prepareStoredCharacter(prepareStoredCharacter(changed));
    expect(Object.values(again.feats[0].choiceMap ?? {})).not.toContain('bardic-lore');
    expect(again.feats[0].choices).not.toContain('bardic-lore');
});

it('la copia futura non impedisce Parare con lo Scudo del Vichingo', () => {
    const before = rogue({ feats: [{ featId: 'jM72TjJ965jocBV8', source: 'general', level: 19, slotType: 'general' }] });
    const feat = getFeatById('viking-shieldbearer')!;
    const after = applyFeatSelection(before, { feat, source: 'ancestry', slotType: 'ancestry', level: 9, grantedItems: parseGrantedItems(feat) }, 0)!;
    expect(getEffectiveFeats({ ...after, level: 9 }).some(f => f.grantedBy === feat.id)).toBe(true);
    expect(getEffectiveFeats(after).filter(f => getFeatById(f.featId)?.id === 'shield-block')).toHaveLength(1);
    const manual = after.feats.findIndex(f => f.level === 19);
    expect(manual).toBeGreaterThanOrEqual(0);
    const removed = removeFeat(after, { entryIndex: manual, selectionType: 'generalFeat', selectionLevel: 19, selectionSlotIndex: 0 }, 'shield-block')!;
    expect(getEffectiveFeats(removed).some(f => f.grantedBy === feat.id)).toBe(true);
});

it('riaprire una scheda con concessione saltata recupera il Blocco prima della copia futura', () => {
    const saved = rogue({ feats: [
        { featId: 'viking-shieldbearer', source: 'ancestry', slotType: 'ancestry', level: 9, choices: ['longsword'] },
        { featId: 'shield-block', source: 'general', slotType: 'general', level: 19 },
    ] });
    const first = prepareStoredCharacter(saved);
    const second = prepareStoredCharacter(first);
    expect(getEffectiveFeats({ ...second, level: 9 }).some(f => f.grantedBy === 'viking-shieldbearer')).toBe(true);
    expect(second.feats).toEqual(first.feats);
    expect(second.feats.some(f => f.level === 19)).toBe(true);
});

it('la copia futura non impedisce la Dedizione imposta al Vendicatore', () => {
    const c = rogue({ level: 2, classSpecializationId: 'racket_avenger', feats: [{ featId: 'avenger-dedication', level: 20, source: 'class', slotType: 'class' }] });
    expect(c.feats.some(f => f.level === 2 && f.grantedBy === 'racket:avenger:dedication')).toBe(true);
    const high = recalculateCharacter({ ...c, level: 20 });
    const manual = high.feats.findIndex(f => f.level === 20);
    expect(manual).toBeGreaterThanOrEqual(0);
    const removed = removeFeat(high, { entryIndex: manual, selectionType: 'classFeat', selectionLevel: 20, selectionSlotIndex: 0 }, 'avenger-dedication')!;
    expect(removed.feats.some(f => f.grantedBy === 'racket:avenger:dedication')).toBe(true);
});

it('il Magus del racket non legge il proprio addestramento', () => {
    const c = rogue({ ...trick, eldritchTricksterArchetype: 'magus' });
    expect(plan(c).filter(b => b.id.includes('conditionalSkill'))).toHaveLength(0);
});

it('la sostituzione di Arcano con Acrobazia riserva la risposta nel menu iniziale', () => {
    const c = rogue({ ...trick, eldritchTricksterArchetype: 'wizard', manualSkillTraining: ['Arcana'] });
    const slot = plan(c).find(b => b.id.includes('conditionalSkill'))!;
    const picked = slot.select(c, 'Acrobatics');
    expect(isSkillAlreadyTrained(getSkillTrainingOffer(picked), 'Acrobatics', false)).toBe(true);
});

it('la Strega del racket riserva Acrobazia finché resta la sovrapposizione con Religione', () => {
    const c = rogue({ ...trick, level: 1, eldritchTricksterArchetype: 'witch', manualSkillTraining: ['Religion'] });
    const patron = plan(c).find(b => b.id.endsWith('-patron'))!.select(c, 'choir-politic');
    const pick = plan(patron).find(b => b.id.endsWith('-grantPick_0'))!;
    const picked = pick.select(patron, 'Acrobatics');
    const reserved = (pg: Character) => isSkillAlreadyTrained(getSkillTrainingOffer(pg), 'Acrobatics', false);
    expect(picked.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('trained');
    expect(reserved(picked)).toBe(true);
    const without = recalculateCharacter({ ...picked, manualSkillTraining: [] });
    expect(reserved(without)).toBe(false);
    expect(reserved(recalculateCharacter({ ...without, manualSkillTraining: ['Religion'] }))).toBe(true);
});

it('riserva la sostituzione di Arcano anche con la sola posizione legacy', () => {
    const c = rogue({ ...trick, eldritchTricksterArchetype: 'wizard', manualSkillTraining: ['Arcana'] });
    const saved = prepareStoredCharacter({ ...c, feats: c.feats.map(f => ({ ...f, choices: ['unified-magical-theory', 'Acrobatics'], choiceMap: undefined })) });
    expect(saved.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('trained');
    expect(isSkillAlreadyTrained(getSkillTrainingOffer(saved), 'Acrobatics', false)).toBe(true);
});

it('la base della magia del racket sopravvive alla riattivazione', () => {
    const start = rogue({ ...trick, eldritchTricksterArchetype: 'wizard' });
    const before = start.spellcasting!.archetypeBaseline;
    const without = processDedicationSpellcasting({ ...start, feats: [] });
    const again = processDedicationSpellcasting({ ...start, spellcasting: { ...without.spellcasting!, tradition: 'divine', proficiency: 'expert' } });
    expect(again.spellcasting?.archetypeBaseline).toEqual(before);
});

it('riprendere una Dedizione dopo il 12° non incorpora il grado degli innati nella base', () => {
    const tattoo: Character['feats'][number] = { featId: 'arcane-tattoos', level: 9, source: 'ancestry', choices: ['void-warp'] };
    for (const id of ['animist-dedication', 'druid-dedication']) {
        const ded = getFeatById(id)!;
        const first = rogue({ ancestryId: getAncestryById('Human')!.id, level: 11, feats: [
            tattoo, { featId: ded.rawId!, level: 9, source: 'class' },
        ] });
        const high = recalculateCharacter({ ...first, level: 20 });
        const removed = recalculateCharacter({ ...high, feats: [tattoo] });
        expect(removed.spellcasting?.proficiency).toBe('expert');
        expect(removed.spellcasting?.dormantArchetypeEntries).toBeUndefined();
        const restored = recalculateCharacter({ ...removed, feats: [tattoo, { featId: id, level: 9, source: 'class' }] });
        expect(getInnateSpellProficiency(restored)).toBe('expert');
        expect.soft(restored.spellcasting?.archetypeBaseline).toEqual(high.spellcasting?.archetypeBaseline);
        expect(recalculateCharacter({ ...removed, level: 11 }).spellcasting?.proficiency).toBe('trained');
    }
});

it('le quattro formule della presa precedente si riconfermano senza duplicare il libro', () => {
    const feat = getFeatById('alchemical-crafting')!;
    const pick = (c: Character) => applyFeatSelection(c, { feat, source: 'skill', level: 2, slotType: 'skill' }, 0)!;
    const ids = getAlchemicalCraftingFormulaOptions().slice(0, 4).map(i => i.id);
    const fill = (c: Character) => ids.reduce((pg, id, i) => confirmAlchemicalCraftingFormula(pg, i, id), c);
    const first = fill(pick(rogue()));
    const removed = removeFeat(first, { entryIndex: 0, selectionType: 'skillFeat', selectionLevel: 2, selectionSlotIndex: 0 }, feat.id)!;
    const again = fill(pick(removed));
    expect(again.feats[0].choiceMap).toEqual(first.feats[0].choiceMap);
    expect(again.formulas).toEqual(first.formulas);
});

it.each(['alchemical-crafting', 'alchemist-dedication'])('recupera le formule di %s anche dopo la sostituzione', slug => {
    const feat = getFeatById(slug)!;
    const pick = (c: Character) => applyFeatSelection(c, { feat, source: 'class', level: 2, slotType: 'class', grantedItems: parseGrantedItems(feat) }, 0)!;
    const ids = getAlchemicalCraftingFormulaOptions().slice(0, 4).map(i => i.id);
    const first = ids.reduce((pg, id, i) => confirmAlchemicalCraftingFormula(pg, i, id), pick(rogue()));
    expect(getAlchemicalCraftingFormulaChoices(first)).toEqual(ids);
    const removed = slug === 'alchemist-dedication'
        ? removeFeat(first, { entryIndex: 0, selectionType: 'classFeat', selectionLevel: 2, selectionSlotIndex: 0 }, feat.id)!
        : applyFeatSelection(first, { feat: getFeatById('mobility')!, source: 'class', level: 2, slotType: 'class', replaceIndex: 0 }, 0)!;
    expect(recalculateCharacter({ ...removed, level: 1 }).formulas).toEqual(first.formulas);
    const again = pick(removed);
    expect(getAlchemicalCraftingFormulaChoices(again)).toEqual(ids);
    expect(again.formulas).toEqual(first.formulas);
});

it('fonti e focus hanno lo stesso ordine dopo la ripresa', () => {
    const feats: Character['feats'] = ['wizard-dedication', 'cleric-dedication', 'song-of-marching', 'symphony-of-the-unfettered-heart']
        .map((featId, i) => ({ featId, source: 'class', level: [2, 4, 6, 10][i] }));
    const normal = rogue({ feats });
    const again = rogue({ feats: [...feats].reverse() });
    expect(normal.spellcastingFromFeats).toHaveLength(2);
    expect(again.spellcastingFromFeats).toEqual(normal.spellcastingFromFeats);
    expect(normal.spellcasting?.focusSpells?.length).toBeGreaterThanOrEqual(2);
    expect(again.spellcasting?.focusSpells).toEqual(normal.spellcasting?.focusSpells);
    expect(again.spellcasting?.archetypeFocusSpells).toEqual(normal.spellcasting?.archetypeFocusSpells);
});

it('focus di devozione ordinati anche quando si riprende la musa', () => {
    const feats: Character['feats'] = [
        { featId: 'lingering-composition', level: 4, source: 'bonus', grantedBy: 'multifarious-muse' },
        { featId: 'hymn-of-healing', level: 6, source: 'class' },
    ];
    const normal = rogue({ feats });
    const again = rogue({ feats: [...feats].reverse() });
    expect(normal.spellcasting?.devotionFocusSpells).toHaveLength(2);
    expect(again.spellcasting?.devotionFocusSpells).toEqual(normal.spellcasting?.devotionFocusSpells);
    expect(again.spellcasting?.focusSpells).toEqual(normal.spellcasting?.focusSpells);
});

it('gli innati seguono il livello e conservano la prima tradizione', () => {
    const feats: Character['feats'] = [
        { featId: 'first-world-magic', level: 1, source: 'ancestry', choiceMap: { cantrip: 'light' }, choices: ['light'] },
        { featId: 'Pat4H0VbmApblZxc', level: 5, source: 'ancestry', choiceMap: { cantrip: 'shield' }, choices: ['shield'] },
    ];
    const normal = rogue({ feats });
    const again = rogue({ feats: [...feats].reverse() });
    expect(normal.spellcasting?.innateSpells).toHaveLength(2);
    expect(again.spellcasting?.innateSpells).toEqual(normal.spellcasting?.innateSpells);
    expect(again.spellcasting?.tradition).toEqual(normal.spellcasting?.tradition);
});
