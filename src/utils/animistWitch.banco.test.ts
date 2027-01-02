import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName, getSpecializationsForClass } from '../data/classSpecializations';
import { getFeatById, getSpellById } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getFamiliarAbilityLimit } from './runesmithFamiliar';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { planLabels } from '../audit/backgroundHeritageLib';
import { getCharacterWitchPatron } from './witchPatron';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import medium from '../../scripts/qa/fixtures/animist-witch/medium.json';
import seneschal from '../../scripts/qa/fixtures/animist-witch/siniscalco.json';
import { getPrintActions } from './printActions';
import { getCharacterActions } from './characterActions';
import translations from '../data/i18n/feats.it.json';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { getSpellcastingStats } from './spellStats';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { getSpellByStoredId } from './spellSlug';
import { getFeatRepertoireSpells } from './animistApparitionCasting';

const box = (c: Character, id: string) => getFeaturePlanChoices(c, planLabels('it')).find(b => b.id === id)!;
const arms = (choice: string) => ({ ...feat("witch's-armaments"), choices: [choice], choiceMap: { 'witchs-armaments': choice } });
const fist = (c: Character) => getStrikeLine(c, getEquippedStrikeItems(c, []).find(s => s.name === 'Fist')!, { language: 'en', t: k => k });
const boundApparitions = ['crafter-in-the-vault', 'impostor-in-hidden-places', 'witness-to-ancient-battles'];
function sheet(name: string, level: number, patch: Partial<Character> = {}) {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level, ...patch });
}
function animist(level: number, practice: 'liturgist' | 'medium' | 'seer', patch: Partial<Character> = {}) {
    const spec = getSpecializationsForClass(getClassIdByName('Animist')!).flatMap(s => s.options).find(o => o.name.toLowerCase() === practice)!;
    return sheet('Animist', level, {
        classSpecializationId: spec.id,
        animistApparitions: { boundApparitions, primaryApparition: boundApparitions[0], animisticPractice: practice },
        ...patch,
    });
}
const feat = (featId: string, level = 1) => ({ featId, level, source: 'class' as const });
const names = (ids?: string[]) => ids?.map(id => getSpellById(id)?.name);

it('A12 requisito di Protezione Incanalata', () => {
    expect(translations.descriptions.vgR68JyGFRCcTSew).toContain("Posizione dell'Incanalatore");
});

it('fixture, scelte persistenti a 20, 1, 20 e dopo riapertura', () => {
    const pg = prepareStoredCharacter(JSON.parse(JSON.stringify(seneschal)));
    const chosen = box(pg, 'seneschal-patron').select(pg, 'wilding-steward');
    const withSpell = box(chosen, 'witch-spell-seneschal').select(chosen, getSpellByStoredId('heal')!.id);
    const anim = prepareStoredCharacter(JSON.parse(JSON.stringify(medium)));
    for (const c of [withSpell, { ...anim, animistApparitions: { ...anim.animistApparitions!, secondPrimaryApparition: 'crafter-in-the-vault' } }]) {
        const original = recalculateCharacter(c);
        const low = prepareStoredCharacter({ ...original, level: 1 });
        const high = prepareStoredCharacter({ ...low, level: 20 });
        expect(high.spellcasting?.knownSpells).toEqual(original.spellcasting?.knownSpells);
        expect(high.spellcasting?.focusSpells).toEqual(original.spellcasting?.focusSpells);
        expect(high.spellcasting?.preparedSlots).toEqual(original.spellcasting?.preparedSlots);
        expect(high.pets).toEqual(original.pets);
        expect(high.animistApparitions).toEqual(original.animistApparitions);
        expect(high.witchFamiliarSpells).toEqual(original.witchFamiliarSpells);
    }
});

it.each(['it','en'] as const)('X1 azioni del famiglio al 20° %s', lang => {
    const c = sheet('Witch', 20, { feats: [feat('stitched-familiar', 8), feat('FCivW0HZhm7PoxrC', 10)] });
    for (const name of ['Shed Spirit', 'Stitching Strike']) {
        const action = getCharacterActions(c, lang).find(a => a.name === name);
        expect(action, name).toBeDefined();
        expect.soft(getPrintActions(c, lang, 2000).find(a => a.id === action?.id)?.descriptionPlain, name).toContain('18d6');
    }
});

it.each(['it','en'] as const)('X2 innesco separato %s', lang => {
    for (const id of ['relinquish-control', 'cycle-of-souls', "spirit's-sacrifice", 'whispers-of-warning']) {
        const c = sheet('Animist', 20, { feats: [feat(id, getFeatById(id)!.level)] });
        const row = getPrintActions(c, lang, 2000).find(a => a.id === 'feat-' + id);
        expect.soft(row?.trigger, id).toBeTruthy();
        expect.soft(row?.descriptionPlain.length, id).toBeGreaterThan(45);
    }
});

it('W1 scelta separata dal patrono e ritorno alla sua lezione', () => {
    const c = sheet('Witch', 6, { classSpecializationId: 'wilding-steward' });
    expect(box(c, 'classSpecialization').options.some(o => o.value === 'seneschal')).toBe(false);
    const chosen = box(c, 'witch-archetype').select(c, 'seneschal');
    expect(chosen.spellcasting?.tradition).toBe('primal');
    expect(names(chosen.spellcasting?.knownSpells)).toContain('Manifest Will');
    const regular = box(chosen, 'witch-archetype').select(chosen, 'none');
    expect(names(regular.spellcasting?.knownSpells)).toContain('Wilding Word');
    expect(names(regular.spellcasting?.knownSpells)).not.toContain('Manifest Will');
    expect(regular.classSpecializationId).toBe('wilding-steward');
});

it('W2 la domanda sta al livello dello slot scelto', () => {
    const c = prepareStoredCharacter(JSON.parse(JSON.stringify(seneschal)));
    expect(box(c, 'witch-spell-lesson-of-elements').level).toBe(4);
});

it('W1 Siniscalco conserva il patrono, la Dedizione e il libro salvato', () => {
    const base = sheet('Witch', 6, { classSpecializationId: 'seneschal', witchHexSpell: 'phase-familiar' });
    const sc = base.spellcasting!;
    const knownSpells = [...sc.knownSpells, getSpellByStoredId('fear')!.id];
    const c = prepareStoredCharacter({ ...base, spellcasting: { ...sc, knownSpells } });
    const patron = box(c, 'seneschal-patron');
    expect(patron.options.map(o => o.value)).not.toContain('seneschal');
    const chosen = patron.select(c, 'wilding-steward');
    for (const level of [6, 1, 6]) {
        const pg = prepareStoredCharacter({ ...chosen, level });
        expect(pg.spellcasting?.tradition).toBe('primal');
        expect(pg.skills.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
        expect(getCharacterWitchPatron(pg)?.familiarAbility.name).toBe('Familiar of Keen Senses');
        expect(names(pg.spellcasting?.knownSpells)).toEqual(expect.arrayContaining(['Fear', 'Manifest Will']));
        expect(names(pg.spellcasting?.knownSpells)).not.toContain('Wilding Word');
        expect(pg.witchHexSpell).toBe('phase-familiar');
        if (level === 6) expect(pg.feats.filter(f => getFeatById(f.featId)?.id === 'seneschal-witch-dedication')).toHaveLength(1);
    }
});

it.each([
    ['wilding-steward', 'Summon Animal', 'Summon Plant or Fungus'],
    ['ripple-in-the-deep', 'Dizzying Colors', 'Grease'],
    ['seneschal', 'Fear', 'Sure Strike'],
])('W2 libro a scelta di %s', (patron, first, second) => {
    const c = sheet('Witch', 1, { classSpecializationId: patron });
    const id = 'witch-spell-' + patron;
    const pick = box(c, id);
    expect(pick.options.map(o => getSpellById(o.value)?.name)).toEqual(expect.arrayContaining([first, second]));
    const one = pick.select(c, pick.options.find(o => getSpellById(o.value)?.name === first)!.value);
    expect(names(one.spellcasting?.knownSpells)).toContain(first);
    const two = box(one, id).select(one, pick.options.find(o => getSpellById(o.value)?.name === second)!.value);
    expect(names(two.spellcasting?.knownSpells)).toContain(second);
    expect(names(two.spellcasting?.knownSpells)).not.toContain(first);
});

it('W2 Lezione degli Elementi fuori lista e livello reversibile', () => {
    const c = sheet('Witch', 2, { classSpecializationId: 'spinner-of-threads', feats: [{ ...feat('basic-lesson', 2), choices: ['lesson-of-elements'] }] });
    const pick = box(c, 'witch-spell-lesson-of-elements');
    expect(pick.options.map(o => getSpellById(o.value)?.name).sort()).toEqual(['Breathe Fire', 'Gust of Wind', 'Hydraulic Push', 'Pummeling Rubble']);
    const one = pick.select(c, getSpellByStoredId('breathe-fire')!.id);
    const low = recalculateCharacter({ ...one, level: 1 });
    expect(names(low.spellcasting?.knownSpells)).not.toContain('Breathe Fire');
    expect(names(recalculateCharacter({ ...low, level: 2 }).spellcasting?.knownSpells)).toContain('Breathe Fire');
});

it.each([["syu-tak-nwa's-hexed-locks", "demon's-hair"], ['3xD4LtEgpGZU0MNx', 'PDFbfCrV2z0wfMz0']])('W3 capelli, %s', (locks, demon) => {
    const hair = (level: number, both = true) => {
        const c = sheet('Witch', level, { feats: [arms('hair'), ...(both ? [feat(locks, 8)] : []), feat(demon, 20)] });
        return getStrikeLine(c, getEquippedStrikeItems(c, []).find(w => w.name === 'Hair')!, { language: 'en', t: k => k });
    };
    expect(hair(7).reachFt).toBe(5);
    expect(hair(8).reachFt).toBe(10);
    expect(hair(20).strikeTraits).toEqual(expect.arrayContaining(['reach', 'sweep', 'versatile-s']));
    expect(hair(20).damageText).toContain('1d6');
    expect(hair(20, false).strikeTraits).not.toContain('sweep');
});

it.each([[1, 1], [7, 2], [13, 3], [20, 3]])('A3 vascello al %i, Colpo e CD', (level, bonus) => {
    const atom = 'self:effect:embodiment-of-battle';
    const off = animist(level, 'seer', { animistApparitions: { boundApparitions: [boundApparitions[2]], primaryApparition: boundApparitions[2] } });
    const on = recalculateCharacter({ ...off, activeToggles: [atom] });
    expect(collectSituationalEffects(off).groups.filter(g => g.toggle === atom)).toHaveLength(1);
    const prof = (cat: string) => on.weaponProficiencies?.find(p => p.category === cat)?.proficiency;
    expect(prof('martial')).toBe(prof('simple'));
    expect(fist(on).baseAttackBonus - fist(off).baseAttackBonus).toBe(bonus);
    const flat = (c: Character) => Number(/d4\s*\+\s*(\d+)/.exec(fist(c).damageText)?.[1] ?? 0);
    expect(flat(on) - flat(off)).toBe(bonus);
    expect(getSpellcastingStats(on).spellDC - getSpellcastingStats(off).spellDC).toBe(-2);
    expect(getSpellcastingStats(on).spellAttack - getSpellcastingStats(off).spellAttack).toBe(-2);
    expect(recalculateCharacter({ ...on, activeToggles: [] }).weaponProficiencies).toEqual(off.weaponProficiencies);
});

it.each([17, 20])('A4 Sincronizzazione al %i solo con Cedere il Controllo', level => {
    const activeToggles = ['self:effect:relinquish-control'];
    const c = animist(level, 'medium', { activeToggles });
    expect(collectSituationalEffects(c).groups.filter(g => g.toggle === activeToggles[0])).toHaveLength(1);
    expect(fist(c).damageText).toMatch(/2.*spirit/);
    expect(c.resistances).toContainEqual(expect.objectContaining({ type: 'physical', value: Math.floor(level / 2) }));
    expect(c.weaknesses).toContainEqual(expect.objectContaining({ type: 'spirit', value: level }));
    for (const other of [animist(16, 'medium', { activeToggles }), animist(level, 'medium'), animist(level, 'seer', { activeToggles })]) {
        expect(fist(other).damageText).not.toContain('spirit');
    }
});

it('A5 spunte della posizione solo per danno da energia di apparizione e guarigione iniziale', () => {
    function ticks(slug: string, apparition: boolean, level = 7) {
        const character = animist(level, 'seer', { feats: [feat(level === 1 ? 'oLE64eHT9sB82lTP' : "channeler's-stance")] });
        const spell = getSpellByStoredId(slug)!;
        return buildSpellRollData({ character, spell, castSource: apparition ? 'archetype' : 'slot',
            variantSourceKey: apparition ? 'animist-apparitions' : undefined,
            heightenedLevel: Math.ceil(level / 2), variantActions: {}, focusSpellIdSet: new Set(character.spellcasting!.focusSpells),
            mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 11, spellDC: 21 },
            language: 'it', t: k => k, getName: s => s.name, spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
        }).spellData.optionalModifiers?.filter(m => m.id.startsWith('class:channelers-stance')).map(m => [m.bonus, m.bonusType, m.selectors]);
    }
    expect(ticks('fireball', true)).toEqual([[4, 'status', ['spell-damage']]]);
    expect(ticks('fireball', false)).toEqual([]);
    expect(ticks('telekinetic-projectile', true)).toEqual([]);
    expect(ticks('heal', false, 1)).toEqual([[1, 'status', ['spell-healing']]]);
    expect(ticks('heal', false, 20)).toEqual([[10, 'status', ['spell-healing']]]);
});

it('A6 vista entro 9 m, precisa solo dal 17 del Veggente', () => {
    for (const [c, acuity] of [[animist(16, 'seer'), 'imprecise'], [animist(17, 'seer'), 'precise'],
        [animist(20, 'medium', { feats: [feat('0CjMvMLW6kL1TO6e')] }), 'imprecise']] as const) {
        expect(c.senseDetails).toContainEqual(expect.objectContaining({ type: 'apparition-sight', acuity, range: 30 }));
    }
});

it('A8 grado 8 solo con Foreste o Oceano', () => {
    const c = animist(16, 'medium', { feats: [feat('monstrous-inclinations', 16)] });
    expect(names(c.spellcasting?.apparitionEntry?.knownSpells)).not.toContain('Monstrosity Form');
    const withForest = recalculateCharacter({ ...c, animistApparitions: { boundApparitions: ['stalker-in-darkened-boughs'] } });
    expect(getFeatRepertoireSpells(withForest)).toContainEqual({ name: 'Monstrosity Form', rank: 8 });
    expect(names(withForest.spellcasting?.apparitionEntry?.knownSpells)?.filter(n => n === 'Monstrosity Form')).toHaveLength(1);
});

it('W4 una sola spunta sulle unghie', () => {
    const c = sheet('Witch', 20, { feats: [arms('nails'), feat('Pw2YVi2eJU0GapXN', 6)] });
    expect(collectSituationalEffects(c).groups.some(g => g.toggle === 'wild-witchs-armaments:nails')).toBe(false);
    expect(listOptionalRollModifiers(c).filter(m => m.id === 'witch:wild-nails').map(m => m.bonus)).toEqual([10]);
});

it('A1 Cerchio usa il massimo, anche con il talento scelto', () => {
    expect([1, 7, 9, 15].map(l => calculateMaxFocusPoints(animist(l, 'liturgist')))).toEqual([2, 3, 3, 3]);
    for (const id of ['circle-of-spirits', 'M8jbV0il124Ve5oV']) {
        expect(calculateMaxFocusPoints(animist(1, 'seer', { feats: [feat(id)] }))).toBe(2);
    }
});

it('A2 Medium salvato, due vasi distinti e ripristino dopo discesa', () => {
    const c = animist(9, 'medium');
    expect(names(c.spellcasting?.focusSpells)).toEqual(['Traveling Workshop', 'Discomfiting Whispers']);
    expect(calculateMaxFocusPoints(c)).toBe(3);
    const low = recalculateCharacter({ ...c, level: 8 });
    expect(names(low.spellcasting?.focusSpells)).toEqual(['Traveling Workshop']);
    expect(calculateMaxFocusPoints(low)).toBe(2);
    expect(recalculateCharacter({ ...low, level: 9 }).spellcasting?.focusSpells).toEqual(c.spellcasting?.focusSpells);
});

it.each(['Fighter', 'Wizard', 'Bard'])('confronto %s con Dedizione della Strega e dell’Animista', name => {
    const c = sheet(name, 12, { feats: [
        { ...feat('witch-dedication', 2), choices: ['arcane'] },
        { ...feat('animist-dedication', 6), choiceMap: { apparition: boundApparitions[0], apparitionAttunement: boundApparitions[0] } },
    ] });
    const sc = c.spellcasting!;
    const actual = [calculateMaxFocusPoints(c), sc.tradition, sc.knownSpells, getFamiliarAbilityLimit(c),
        getEquippedStrikeItems(c, []).map(s => s.name), sc.archetypeEntries?.map(e => e.tradition)];
    expect(actual).toEqual([name === 'Bard' ? 1 : 0, name === 'Fighter' ? 'divine' : 'arcane', [], 2, ['Fist'], ['arcane']]);
});
