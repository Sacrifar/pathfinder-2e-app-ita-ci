import { beforeAll, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getCharacterActions } from './characterActions';
import { getWeaponAttackBonus } from './pf2e-math';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getSkillProficienciesBeforeIncrease } from './recalcAbilitiesSkills';
import { getIncreasableSkills } from './skillActions';
import { buildPrintPage1, makePrintTranslator } from './printSheet';
import { getPrintActions } from './printActions';
import { grantedFlagLabel } from './grantedFlagLabel';
import { buildLevelSections, isChoicePending } from '../components/desktop/levelSections';

beforeAll(async () => { await loadContentTranslations(); }, 60000);

const sheet = (feats: Character['feats']) => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 15, feats,
});

it.each([
    ['azarketi-weapon-familiarity', '', 'Tridente', 'Trident'],
    ['viking-shieldbearer', 'longsword', 'Spada Lunga', 'Longsword'],
    ['BoqMvGy1jXpsaBbo', 'battle-axe', 'Ascia da Battaglia', 'Battle Axe'],
    ['alchemist-dedication', '', 'Bomba Alchemica', 'Alchemical Bomb'],
])('stampa la competenza di %s %s nelle due lingue', (featId, weapon, itName, enName) => {
    const c = sheet([{ level: 2, source: 'class', featId, choices: [weapon] }]);
    for (const language of ['it', 'en'] as const) {
        expect(buildPrintPage1(c, language).weaponProficiencies.map(p => p.category)).toContain(language === 'it' ? itName : enName);
    }
});

it.each(['auditory', 'emotion', 'fear', 'linguistic', 'mental'])('tratto di abilità %s localizzato', trait => {
    for (const language of ['it', 'en'] as const) {
        const key = 'traits.' + trait;
        expect(makePrintTranslator(language)(key)).not.toBe(key);
    }
});

it.each([['Familiar (Witch)', 'Famiglio (Strega)'], ['Oracular Curse', 'Maledizione Oracolare'], ['Tactics', 'Tattiche']])('privilegio concesso %s', (name, nameIt) => {
    const uuid = 'Compendium.pf2e.classfeatures.Item.' + name;
    expect(grantedFlagLabel(uuid, makePrintTranslator('it'), 'it')).toBe(nameIt);
    expect(grantedFlagLabel(uuid, makePrintTranslator('en'), 'en')).toBe(name);
});

it.each([['steel-your-resolve', 'D2PNfIw7U6Ks0VY4'], ['encouraging-words', 'e2ePMDa7ixbLRryj']])('una sola azione di Stamina %s', (slug, id) => {
    for (const featId of [slug, getFeatById(slug)!.rawId!]) {
        const c = sheet([{ featId, level: 3, source: 'general' }]);
        for (const l of ['it', 'en'] as const) {
            expect(getPrintActions(c, l).filter(a => a.id === id || a.id === 'feat-' + slug).map(a => a.id)).toEqual([id]);
        }
    }
});

it('Shake it Off del Barbaro resta un’azione del talento nelle due lingue', () => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, level: 2,
        feats: [{ featId: 'shake-it-off', source: 'class', level: 2 }] });
    for (const language of ['it', 'en'] as const) {
        const rows = getCharacterActions(c, language).filter(a => a.name.toLowerCase() === 'shake it off');
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ id: 'feat-shake-it-off', source: 'feat', cost: '1' });
        expect(rows[0].description).toMatch(language === 'it' ? /nauseat|spaventat/i : /frightened/i);
    }
});

it.each(["Alchemist's Fire (Lesser)", 'Acid Flask (Lesser)'])('la Dedizione aumenta il Colpo con %s', name => {
    const weapon = getWeapons().find(w => w.name === name)!;
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 2 });
    const trained = recalculateCharacter({ ...c, feats: [{ featId: 'alchemist-dedication', source: 'class', level: 2 }] });
    expect(getWeaponAttackBonus(trained, weapon) - getWeaponAttackBonus(c, weapon)).toBe(4);
});

it('Pietrificato in stampa mostra solo la variazione della condizione rispetto a 10', () => {
    const c = { ...sheet([]), conditions: [{ id: 'petrified', value: 0 }] };
    expect(buildPrintPage1(c, 'it').ac).toMatchObject({ total: 9, ability: 0, proficiency: 0, other: 0, condition: -1 });
});

it.each([
    ['medic-dedication', 'Medicine', 'expert'],
    ['wizard-dedication', 'Arcana', 'trained'],
    ['barbarian-dedication', 'Athletics', 'trained'],
    ['necromancer-dedication', 'Occultism', 'trained'],
])('R20 %s precede l’aumento del Ladro al secondo livello', (slug, skill, preview) => {
    for (const featId of [slug, getFeatById(slug)!.rawId!]) {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
            feats: [{ featId, level: 2, source: 'class' }], skillIncreases: { 2: skill } });
        const before = getSkillProficienciesBeforeIncrease(c, 2);
        expect(before.find(s => s.name === skill)?.proficiency).toBe(preview);
        expect(getIncreasableSkills(before, 2).some(s => s.name === skill)).toBe(preview === 'trained');
        expect(c.skills.find(s => s.name === skill)?.proficiency).toBe('expert');
    }
});

it.each([
    ['medic-dedication', 'Medicine', 2, false, 'expert', false, 'expert'],
    ['medic-dedication', 'Medicine', 2, true, 'expert', false, 'expert'],
    ['medic-dedication', 'Medicine', 2, false, 'untrained', true, 'expert', 'battle-medicine'],
    ['medic-dedication', 'Medicine', 2, true, 'expert', false, 'expert', 'battle-medicine'],
    ['medic-dedication', 'Medicine', 2, true, 'expert', false, 'expert', 'battle-medicine', 1],
    ['wizard-dedication', 'Arcana', 2, false, 'trained', true, 'expert'],
    ['barbarian-dedication', 'Athletics', 2, false, 'trained', true, 'expert'],
    ['wrestler-dedication', 'Athletics', 2, false, 'untrained', true, 'expert'],
    ['wrestler-dedication', 'Athletics', 2, true, 'expert', false, 'expert'],
    ['physical-training', 'Athletics', 8, true, 'trained', true, 'master'],
    ['legendary-tattoo-artist', 'Crafting', 15, true, 'master', true, 'legendary'],
] as const)('R23/R20 %# %s %s al %i° con addestramento iniziale %s', (...row) => {
    const [slug, skill, level, trained, preview, offered, final, prerequisite, prerequisiteLevel = level] = row;
    for (const raw of [false, true]) {
        const id = (name: string) => raw ? getFeatById(name)!.rawId! : name;
        const feats: Character['feats'] = [{ featId: id(slug), level, source: 'class' }];
        if (prerequisite) feats.push({ featId: id(prerequisite), level: prerequisiteLevel, source: 'skill' });
        const earlier: Character['skillIncreases'] = skill === 'Crafting' ? { 3: skill, 7: skill } : {};
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level,
            manualSkillTraining: trained ? [skill] : [],
            feats, skillIncreases: { ...earlier, [level]: skill } });
        const without = recalculateCharacter({ ...c, skillIncreases: earlier });
        const initial = slug === 'wizard-dedication' || slug === 'barbarian-dedication' ? 'trained' : final;
        expect(without.skills.find(s => s.name === skill)?.proficiency).toBe(initial);
        const before = getSkillProficienciesBeforeIncrease(c, level);
        expect(before.find(s => s.name === skill)?.proficiency).toBe(preview);
        expect(getIncreasableSkills(before, level).some(s => s.name === skill)).toBe(offered);
        expect(c.skills.find(s => s.name === skill)?.proficiency).toBe(final);
    }
});

it('Physical Training non nasconde il grado precedente nello stesso livello', () => {
    const c = sheet([{ featId: 'physical-training', source: 'class', level: 8 }]);
    const rank = (level: number) => getSkillProficienciesBeforeIncrease(c, level).find(s => s.name === 'Athletics')?.proficiency;
    expect(rank(8)).toBe('untrained');
    expect(rank(9)).toBe('master');
});

it('macro di Temprare la Volontà con etichetta italiana', () => {
    expect(getFeatById('steel-your-resolve')!.rawDescriptionIt).toContain(']{Temprare la Volontà}');
});

it('Artigianato resta selezionabile al livello del Tatuatore Leggendario', () => {
    const c = sheet([{ featId: 'legendary-tattoo-artist', source: 'skill', level: 15 }]);
    const before = getSkillProficienciesBeforeIncrease({ ...c, skillIncreases: { 15: 'Crafting' } }, 15);
    expect(getIncreasableSkills(before, 15).map(s => s.name)).toContain('Crafting');
    expect(c.skills.find(s => s.name === 'Crafting')?.proficiency).toBe('legendary');
});

it.each(['shield-block', 'bardic-lore'])('copia illegale di %s blocca il completamento del piano', featId => {
    const c = sheet([{ featId, level: 1, source: 'bonus', grantedBy: 'viking-shieldbearer' },
        { featId: getFeatById(featId)!.rawId!, level: 3, source: 'general', slotType: 'general' }]);
    const pending = (character: Character) => buildLevelSections({
        character, t: makePrintTranslator('it'), language: 'it', getName: e => e.name, choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices).filter(r => r.featEntryIndex === 1 && r.staleNote && isChoicePending(r));
    expect(pending({ ...c, level: 2 })).toHaveLength(0);
    expect(pending(c)).toHaveLength(1);
});
