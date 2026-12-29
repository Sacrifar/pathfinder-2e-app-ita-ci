import { describe, it, expect } from 'vitest';
import type { Character, Proficiency } from '../types/character';
import { getSkillOverlapSlots, getSkillPicksOverLimit, getSkillTrainingPicks, getSkillTrainingSlotPicks, getSkillTrainingSlots } from './skillTrainingSlots';
import { applySkillTraining, buildSkillTraining, getInitialSkillTrainingPicks, getSkillTrainingOffer, isSkillAlreadyTrained } from './skillActions';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { prepareCharacterUpdate } from './characterUpdate';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { createEmptyCharacter } from '../types';
import { getSkillIncreaseLevels } from './levelingSchedule';
import { getClassIdByName } from '../data/classMetadata';
import { backgrounds, heritages } from '../data';

const sk = (name: string, proficiency: Proficiency = 'trained') => ({ name, ability: 'str' as const, proficiency });

describe('Guerriero Leggendario: addestramento al 1° livello (War of Immortals, p. 66)', () => {
    const fighter = (extra: Partial<Character> = {}) => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1,
        fighterWarriorOfLegend: 'slashing', ...extra,
    });
    const plan = (c: Character) => getFeaturePlanChoices(c, { language: 'it', t: k => k, getName: e => e.name });
    const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

    it('Atletica di classe e Acrobazia manuale lasciano tutti e tre i posti liberi, senza doppioni', () => {
        const c = fighter({ classSkillChoice: 'athletics', manualSkillTraining: ['Acrobatics'] });
        const offer = getSkillTrainingOffer(c);
        expect(offer).toMatchObject({ initialPicks: [], classChoiceOptions: [], overlapSlots: 0, totalSlots: 3 });
        expect(offer.autoTrainedSkills).toEqual(['Acrobatics', 'Athletics']);
        expect(getSkillTrainingPicks(c)).toEqual([]);
        expect(getSkillTrainingPicks({ ...c, manualSkillTraining: undefined })).toEqual([]);
        const rows = plan(c);
        expect(rows.some(s => s.id === 'class-skill')).toBe(false);
        const boxes = rows.filter(s => s.parentId === 'class-skill-training');
        expect(boxes.map(s => s.value)).toEqual(['', '', '']);
        for (const name of ['Acrobatics', 'Athletics']) {
            expect(rank(c, name)).toBe('trained');
            expect(isSkillAlreadyTrained(offer, name, true)).toBe(true);
            expect(boxes.some(s => s.options.some(o => o.value === name))).toBe(false);
        }
        const built = buildSkillTraining(offer, offer.initialPicks);
        const saved = applySkillTraining(c, built.skills, built.manualSkillTraining, built.classSkillChoice);
        const back = recalculateCharacter({ ...saved, fighterWarriorOfLegend: undefined });
        expect(back.manualSkillTraining).toEqual(['Acrobatics']);
        expect(plan(back).find(s => s.id === 'class-skill')?.value).toBe('athletics');
        expect(getSkillTrainingOffer(back)).toMatchObject({ initialPicks: ['Acrobatics'], totalSlots: 3 });
    });

    it('senza scelta di classe, la sovrapposizione col background libera un solo posto fino alla sostituzione nel piano', () => {
        const c = fighter({ backgroundId: backgrounds.find(b => b.name === 'Acrobat')!.id });
        expect(getSkillTrainingSlots(c)).toMatchObject({ overlapSlots: 1, totalSlots: 4 });
        const bonus = plan(c).find(s => s.id === 'background-overlap')!;
        const picked = bonus.select(c, 'Medicine');
        expect(getSkillTrainingOffer(picked)).toMatchObject({ totalSlots: 3, overlapSlots: 0, bonusSkill: 'medicine' });
        expect(rank(picked, 'Medicine')).toBe('trained');
        const back = recalculateCharacter({ ...picked, fighterWarriorOfLegend: undefined });
        expect(rank(back, 'Medicine')).toBe('untrained');
        expect(rank(back, 'Athletics')).toBe('untrained');
        expect(back.skillIncreases?.[0]).toBe('Medicine');
        expect(rank(recalculateCharacter({ ...back, fighterWarriorOfLegend: 'piercing' }), 'Medicine')).toBe('trained');
    });

    it('il piano conserva le posizioni manuali quando una scelta diventa gratuita e si cambia un’altra casella', () => {
        const c = fighter({ classSkillChoice: 'Acrobatics', manualSkillTraining: ['athletics', 'Nature', 'Arcana', 'Stealth'] });
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        expect(getSkillTrainingSlotPicks(c)).toEqual(['Stealth', 'Nature', 'Arcana']);
        const updated = plan(c).find(s => s.id === 'class-training-1')!.select(c, 'Medicine');
        expect(getSkillTrainingSlotPicks(updated)).toEqual(['Stealth', 'Medicine', 'Arcana']);
        const back = recalculateCharacter({ ...updated, fighterWarriorOfLegend: undefined });
        expect(getSkillTrainingPicks(back)).toEqual(['Athletics', 'Medicine', 'Arcana', 'Stealth']);
    });

    it('riempire il primo posto liberato e riaprire la finestra non sposta la nuova scelta', () => {
        const c = fighter({ classSkillChoice: 'athletics', manualSkillTraining: ['Acrobatics'] });
        const built = buildSkillTraining(getSkillTrainingOffer(c), ['Medicine']);
        const saved = applySkillTraining(c, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(getInitialSkillTrainingPicks(saved)).toEqual(['Medicine']);
        const next = plan(saved).find(s => s.id === 'class-training-1')!.select(saved, 'Nature');
        expect(getInitialSkillTrainingPicks(next)).toEqual(['Medicine', 'Nature']);
        expect(getSkillTrainingPicks(next)).toEqual(['Medicine', 'Nature']);
        const back = recalculateCharacter({ ...saved, fighterWarriorOfLegend: undefined });
        expect(getSkillTrainingPicks(back).sort()).toEqual(['Acrobatics', 'Medicine']);
    });

    it('confermare più volte la finestra senza cambiare nulla non allunga l’elenco salvato', () => {
        const confirm = (sheet: Character) => {
            const offer = getSkillTrainingOffer(sheet);
            const built = buildSkillTraining(offer, offer.initialPicks);
            return applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        };
        const once = confirm(fighter({ manualSkillTraining: ['Stealth', 'Acrobatics', '', 'Arcana', '', 'Athletics'] }));
        expect(once.manualSkillTraining).toEqual(['Stealth', 'Acrobatics', '', 'Arcana', 'Athletics']);
        expect(getSkillTrainingPicks(once)).toEqual(['Stealth', 'Arcana']);
        expect(confirm(confirm(once)).manualSkillTraining).toEqual(once.manualSkillTraining);
        const back = recalculateCharacter({ ...once, fighterWarriorOfLegend: undefined });
        expect(getSkillTrainingPicks(back)).toEqual(['Stealth', 'Acrobatics', 'Arcana', 'Athletics']);
    });

    it('in seconda classe sostituisce solo la scelta del Guerriero, senza un posto extra per la scelta salvata', () => {
        const c = fighter({ classId: getClassIdByName('Animist')!, classSkillChoice: 'nature',
            secondaryClassId: getClassIdByName('Fighter'), secondaryClassSkillChoice: 'acrobatics',
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } });
        expect(getSkillTrainingSlots(c).overlapSlots).toBe(0);
        expect(plan(c).some(s => s.id === 'second-class-skill')).toBe(false);
        expect(plan(c).find(s => s.id === 'class-skill')?.value).toBe('nature');
        expect(rank(c, 'Athletics')).toBe('trained');
        const back = recalculateCharacter({ ...c, fighterWarriorOfLegend: undefined });
        expect(plan(back).find(s => s.id === 'second-class-skill')?.value).toBe('acrobatics');
        expect(rank(back, 'Athletics')).toBe('untrained');
    });
});

describe('getSkillTrainingPicks', () => {
    it('uses the stored pick list', () => {
        expect(getSkillTrainingPicks({ manualSkillTraining: ['Arcana'], skills: [sk('Arcana'), sk('Occultism')] } as Character)).toEqual(['Arcana']);
    });
    it('does not charge class-granted Nature or other free grants in a stored pick list', () => {
        const ch = {
            ...createEmptyCharacter(), classId: getClassIdByName('Kineticist'),
            manualSkillTraining: ['nature', 'Athletics', 'athletics', 'Medicine', 'Stealth'],
            skills: [sk('Nature'), sk('Athletics'), sk('Medicine'), sk('Stealth')],
        } as Character;
        expect(getSkillTrainingPicks(ch)).toEqual(['Athletics', 'Medicine', 'Stealth']);
        expect(ch.manualSkillTraining).toHaveLength(5);
        // (rilievo R1 della #824: il bonus della sovrapposizione è gratuito solo se la sovrapposizione c'è. Friend of Greensteeples
        // non addestra abilità del Cinetista: Survival salvato come bonus è dormiente, il ricalcolo non lo applica e la scelta a mano conta)
        expect(getSkillTrainingPicks({ ...ch, manualSkillTraining: ['Nature', 'Society', 'Crafting', 'Survival'],
            backgroundId: backgrounds.find(b => b.name === 'Friend of Greensteeples')!.id,
            backgroundSkillChoice: 'Society', heritageSkillChoice: 'Crafting', skillIncreases: { 0: 'Survival' },
        })).toEqual(['Survival']);
    });
    it('respects an explicitly empty pick list instead of counting calculated grants', () => {
        expect(getSkillTrainingPicks({ ...createEmptyCharacter(), manualSkillTraining: [], skills: [sk('Nature'), sk('Arcana')] })).toEqual([]);
    });
    it('keeps level-1 slot totals separate from later Intelligence boosts and includes starting scores', () => {
        const empty = createEmptyCharacter();
        const ch: Character = { ...empty, classId: getClassIdByName('Kineticist')!, level: 5,
            abilityBoosts: { ...empty.abilityBoosts, free: ['int'], levelUp: { 5: ['int'] } },
        };
        expect(getSkillTrainingSlots(ch)).toEqual({ classSkillSlots: 3, intMod: 1, overlapSlots: 0, totalSlots: 4 });
        expect(getSkillTrainingSlots({ ...ch, abilityBoosts: empty.abilityBoosts, abilityBaseScores: { int: 8 } })).toEqual({ classSkillSlots: 3, intMod: -1, overlapSlots: 0, totalSlots: 2 });
    });
    it('legacy fallback ignores class, choices, background and heritage skills', () => {
        const picks = getSkillTrainingPicks({
            skills: [sk('Athletics'), sk('Acrobatics'), sk('Crafting'), sk('Stealth'), sk('Diplomacy'), sk('Arcana'), sk('Nature', 'untrained')],
            classId: getClassIdByName('Fighter'),
            classSkillChoice: 'Athletics',
            backgroundId: backgrounds.find(b => b.name === 'Martial Disciple')!.id,
            backgroundSkillChoice: 'Acrobatics',
            heritageSkillChoice: 'Diplomacy',
        } as Character, { classSkills: ['Crafting'], backgroundSkills: ['Stealth'] });
        expect(picks).toEqual(['Arcana']);
    });
});

describe('getSkillIncreaseLevels', () => {
    it('rogue gets a skill increase at every level from 2', () => {
        const levels = getSkillIncreaseLevels(getClassIdByName('Rogue'));
        expect(levels).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
    });
    it('fighter uses odd levels from 3', () => {
        expect(getSkillIncreaseLevels(getClassIdByName('Fighter'))).toEqual([3, 5, 7, 9, 11, 13, 15, 17, 19]);
    });
});

describe('skill overlap slots', () => {
    const bgId = (name: string) => backgrounds.find(b => b.name === name)!.id;
    const swash = (style: string, background: string): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, backgroundId: bgId(background),
        classSpecializationId: style,
    });

    it('Ulfen Raider + Braggart (both Intimidation) gives +1 slot and no slot when styles differ', () => {
        const base = getSkillTrainingSlots({ ...swash('style_wit', 'Ulfen Raider') });
        const overlap = getSkillTrainingSlots(swash('style_braggart', 'Ulfen Raider'));
        expect(base.overlapSlots).toBe(0);
        expect(overlap.overlapSlots).toBe(1);
        expect(overlap.totalSlots).toBe(base.totalSlots + 1);
    });
    it('counts one extra slot per redundant source (a skill from three sources gives two)', () => {
        const ch = swash('style_braggart', 'Ulfen Raider');
        expect(getSkillOverlapSlots(ch)).toBe(1);
        // class + background + heritage choice all pointing at Intimidation: 3 grants, 1 distinct -> 2 extra
        expect(getSkillOverlapSlots({ ...ch, heritageSkillChoice: 'Intimidation' })).toBe(2);
    });
    it('does not duplicate free skills in manualSkillTraining picks', () => {
        const ch = { ...swash('style_braggart', 'Ulfen Raider'), manualSkillTraining: ['Intimidation', 'Arcana'] };
        expect(getSkillTrainingPicks(ch)).toEqual(['Arcana']);
    });
});

describe('abilità divina di classe (B828)', () => {
    const devotee = (cls: string, background = 'Ulfen Raider'): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, deityId: 'deity-iomedae',
        backgroundId: backgrounds.find(b => b.name === background)!.id,
    });

    it.each(['Cleric', 'Champion'])('%s riceve un posto solo col background che addestra Intimidazione', cls => {
        const other = getSkillTrainingSlots(devotee(cls, 'Artisan'));
        expect(other.overlapSlots).toBe(0);
        expect(getSkillTrainingSlots(devotee(cls))).toMatchObject({ overlapSlots: 1, totalSlots: other.totalSlots + 1 });
    });

    it('Shelyn conta solo Artigianato se scelto con Artisan', () => {
        const c = { ...devotee('Cleric', 'Artisan'), deityId: 'deity-shelyn' };
        expect(getSkillOverlapSlots(c)).toBe(0);
        expect(getSkillOverlapSlots({ ...c, deitySkillChoice: 'performance' })).toBe(0);
        expect(getSkillOverlapSlots({ ...c, deitySkillChoice: 'medicine' })).toBe(0);
        expect(getSkillOverlapSlots({ ...c, deitySkillChoice: 'crafting' })).toBe(1);
    });

    it('il Guerriero ottiene il posto solo con la seconda classe divina attiva, mai con la sola Dedizione', () => {
        const fighter = devotee('Fighter');
        expect(getSkillOverlapSlots(fighter)).toBe(0);
        const dedicated: Character = { ...fighter, level: 2, feats: [{ featId: 'cleric-dedication', level: 2, source: 'class', slotType: 'class' }] };
        expect(getSkillOverlapSlots(dedicated)).toBe(0);
        const dual = { ...fighter, secondaryClassId: getClassIdByName('Champion') };
        expect(getSkillOverlapSlots(dual)).toBe(0);
        expect(getSkillOverlapSlots({ ...dual, variantRules: { ...fighter.variantRules, dualClass: true } })).toBe(1);
    });

    it('Artigianato è gratuito per l’Androide Artigiano e libera un posto se lo concede anche Shelyn', () => {
        const c = { ...devotee('Cleric'), deityId: 'deity-shelyn', deitySkillChoice: 'performance',
            heritageId: heritages.find(h => h.name === 'Artisan Android')!.id, manualSkillTraining: ['Crafting', 'Arcana'] };
        expect(getInitialSkillTrainingPicks(c)).toEqual(['', 'Arcana']);
        expect(getSkillOverlapSlots(c)).toBe(0);
        expect(getSkillOverlapSlots({ ...c, deitySkillChoice: 'crafting' })).toBe(1);
    });

    it('la scelta del retaggio conta una volta e la sostituzione dedicata resta nel retaggio', () => {
        const c = devotee('Champion', 'Artisan');
        const skilled = { ...c, heritageId: heritages.find(h => h.name === 'Skilled Human')!.id, heritageSkillChoice: 'intimidation' };
        expect(getSkillOverlapSlots(skilled)).toBe(1);
        const vishkanya = { ...c, heritageId: heritages.find(h => h.name === 'Old-Blood Vishkanya')!.id };
        expect(getSkillOverlapSlots(vishkanya, { backgroundSkills: ['Society'] })).toBe(0);
    });

    it('Artisan ignora la scelta residua di Intimidazione anche se coincide con Iomedae', () => {
        const c = prepareStoredCharacter({ ...devotee('Cleric', 'Artisan'), backgroundSkillChoice: 'intimidation' });
        expect(getSkillTrainingSlots(c)).toMatchObject({ overlapSlots: 0, totalSlots: 2 });
        expect(getSkillTrainingSlotPicks(c)).toEqual(['', '']);
        expect(c.backgroundSkillChoice).toBe('intimidation');
    });

    it('senza la concessione divina la scelta residua del background non rende gratuita una scelta manuale', () => {
        const c = { ...devotee('Cleric', 'Artisan'), deityId: undefined, backgroundSkillChoice: 'intimidation',
            manualSkillTraining: ['Intimidation'] };
        expect(getInitialSkillTrainingPicks(c)).toEqual(['Intimidation']);
    });

    it('il piano e la finestra lasciano libera la casella dell’abilità divina salvata', () => {
        const c = prepareStoredCharacter({ ...devotee('Champion', 'Artisan'), manualSkillTraining: ['intimidation', 'Arcana'] });
        expect(getSkillTrainingSlotPicks(c)).toEqual(['', 'Arcana']);
        expect(getInitialSkillTrainingPicks(c)).toEqual(['', 'Arcana']);
    });

    it('senza elenco salvato il piano e la finestra non ricostruiscono le scelte dai gradi della vecchia scheda', () => {
        const old = { ...devotee('Champion', 'Artisan'), manualSkillTraining: undefined,
            skills: [sk('Intimidation'), sk('Arcana')] };
        const c = prepareStoredCharacter(old);
        for (const sheet of [old, c]) {
            expect(getSkillTrainingSlotPicks(sheet)).toEqual(['', '']);
            expect(getInitialSkillTrainingPicks(sheet)).toEqual([]);
        }
        expect(c.skills.find(s => s.name === 'Intimidation')?.proficiency).toBe('trained');
    });

    it('rimuovere e ripristinare la divinità sposta la scelta oltre il limite e la recupera', () => {
        const picks = ['Arcana', 'Medicine', 'Stealth'];
        const c = recalculateCharacter({ ...devotee('Cleric'), manualSkillTraining: [...picks] });
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        const without = prepareCharacterUpdate({ ...c, deityId: undefined });
        expect(getSkillPicksOverLimit(without)).toEqual(['Stealth']);
        expect(without.manualSkillTraining).toEqual(picks);
        const restored = prepareCharacterUpdate({ ...without, deityId: c.deityId });
        expect(getSkillPicksOverLimit(restored)).toEqual([]);
        expect(restored.manualSkillTraining).toEqual(picks);
        const plan = getFeaturePlanChoices(restored, { t: k => k, getName: e => e.name, language: 'en' });
        expect(plan.find(row => row.id === 'class-training-2')?.value).toBe('Stealth');
        expect(restored.skills.find(s => s.name === 'Stealth')?.proficiency).toBe('trained');
    });

    it('in Classe Doppia conserva almeno i posti disponibili prima di B828', () => {
        const c = devotee('Cleric');
        const dual = { ...c, variantRules: { ...c.variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Champion') };
        expect(getSkillOverlapSlots(dual)).toBeGreaterThanOrEqual(1);
        const avenger = { ...dual, secondaryClassId: getClassIdByName('Rogue'), secondaryClassSpecializationId: 'racket_avenger' };
        expect(getSkillOverlapSlots(avenger)).toBeGreaterThanOrEqual(3);
    });
});

describe('classSkillChoice counts only when it is one of the class options (B395)', () => {
    const withClass = (name: string, classSkillChoice: string): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName(name)!, classSkillChoice,
    });
    it('Thaumaturge with a stale classSkillChoice "Arcana" gets no free overlap slot and the field is kept', () => {
        const ch = withClass('Thaumaturge', 'Arcana');
        expect(getSkillOverlapSlots(ch)).toBe(0);
        expect(getSkillTrainingSlots(ch).overlapSlots).toBe(0);
        expect(ch.classSkillChoice).toBe('Arcana');
    });
    it('Fighter with a valid choice (Acrobatics) is unchanged: it overlaps with a heritage pick of the same skill', () => {
        expect(getSkillOverlapSlots(withClass('Fighter', 'Acrobatics'))).toBe(0);
        expect(getSkillOverlapSlots({ ...withClass('Fighter', 'Acrobatics'), heritageSkillChoice: 'Acrobatics' })).toBe(1);
    });
    it('Fighter with an option of another class (Nature) is ignored', () => {
        expect(getSkillOverlapSlots({ ...withClass('Fighter', 'Nature'), heritageSkillChoice: 'Nature' })).toBe(0);
    });
    it('Animist with Nature counts as a grant (overlaps with a heritage pick of Nature)', () => {
        expect(getSkillOverlapSlots(withClass('Animist', 'Nature'))).toBe(0);
        expect(getSkillOverlapSlots({ ...withClass('Animist', 'Nature'), heritageSkillChoice: 'Nature' })).toBe(1);
    });
    it('a stale choice is not treated as free in the picks: it stays a charged pick', () => {
        const ch = { ...withClass('Fighter', 'Nature'), manualSkillTraining: ['Nature'], skills: [sk('Nature')] };
        expect(getSkillTrainingPicks(ch)).toEqual(['Nature']);
    });
});

describe('overlap slot is counted once (plan pick vs modal slot)', () => {
    const herbalist = (): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!,
        backgroundId: backgrounds.find(b => b.name === 'Herbalist')!.id,
    });
    it('Kineticist + Herbalist without skillIncreases[0]: the extra slot stays in the modal', () => {
        const slots = getSkillTrainingSlots(herbalist());
        expect(slots.overlapSlots).toBe(1);
        expect(slots.totalSlots).toBe(slots.classSkillSlots + slots.intMod + 1);
    });
    it('with a valid skillIncreases[0] the overlap is already covered', () => {
        const slots = getSkillTrainingSlots({ ...herbalist(), skillIncreases: { 0: 'Medicine' } });
        expect(slots.overlapSlots).toBe(0);
        expect(slots.totalSlots).toBe(slots.classSkillSlots + slots.intMod);
    });
    it('an invalid skillIncreases[0] (already trained) does not cover the overlap', () => {
        expect(getSkillOverlapSlots({ ...herbalist(), skillIncreases: { 0: 'Nature' } })).toBe(1);
    });
    it('a second redundant source still gives a slot after the plan pick', () => {
        expect(getSkillOverlapSlots({ ...herbalist(), skillIncreases: { 0: 'Medicine' }, heritageSkillChoice: 'Nature' })).toBe(1);
    });
    it('does not cover an unrelated heritage overlap with a stale skillIncreases[0]', () => {
        const ch = { ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, heritageSkillChoice: 'Nature', skillIncreases: { 0: 'Medicine' } };
        expect(getSkillOverlapSlots(ch)).toBe(1);
    });
});
