/**
 * Lotto 4c, gruppo incantatori (Mago, Stregone, Strega, Oracolo, Magus, conoscenze magiche): con Archetipo Gratuito spento un
 * talento in slot 'archetype' e' INATTIVO (nessun effetto, ma resta in character.feats) e un talento preso a un livello sopra
 * quello del PG non ha effetto (rilevatori fuori dal ricalcolo: getEffectiveFeats). Un talento REALE per file migrato.
 */
import { describe, expect, it } from 'vitest';
import type { Character, SkillProficiency } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getAdvancedSchoolSpell, getWizardArcaneSchools } from './wizardArcaneSchool';
import { hasBondedFocusActive } from './wizardBond';
import { hasReclaimSpell, hasSpellMastery } from './wizardSpellbook';
import { hasSpellbookProdigy } from './wizardSimpleFeats';
import { hasIrresistibleMagic, hasWizardSpellshape } from './wizardSpellshape';
import { getSorcererBloodlineFocusSpells } from './sorcererBloodlineSpells';
import { getCrossbloodFeatIndex, getSecondaryBloodline } from './sorcererCrossblood';
import { getBlessedBloodEntryIndex, getEvolutionPick, getSorcererExtraTenthSlots } from './sorcererEvolutions';
import { getCharacterWitchLessons as lessonsFromWitchLessons, hasWitchLesson } from './witchLessons';
import { getCharacterWitchLessons as lessonsFromWitchSpells, getWitchSpells } from './witchSpells';
import { hasDiverseMystery } from './oracleChoices';
import { hasOracleRevelationsFocus } from './oracleExtras';
import { canUseForestallCurse } from './oracleCurse';
import { getConfluxSpellNames } from './magusSpellcasting';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { applyMagicalKnowledgeRanks } from './magicalKnowledge';

const FA = { variantRules: { freeArchetype: true } } as Partial<Character>;
const archFeat = (featId: string, level: number, extra: Record<string, unknown> = {}) => ({ featId, level, slotType: 'archetype', ...extra });
const classFeat = (featId: string, level: number, extra: Record<string, unknown> = {}) => ({ featId, level, slotType: 'class', ...extra });

function make(className: string, level: number, feats: unknown[], extra: Partial<Character> = {}): Character {
    return { classId: getClassIdByName(className) ?? '', level, feats, customResources: [], ...extra } as unknown as Character;
}
const rawIdOf = (slug: string) => { const f = getFeats().find(x => x.id === slug)!; return f.rawId || f.id; };

describe('incantatori: Mago', () => {
    const BATTLE_MAGIC = 'E4GZDMn4DYk6qSEV';
    it('Advanced School Spell: inattivo senza Archetipo Gratuito, attivo con; sopra il livello del PG nessun effetto', () => {
        const advanced = getWizardArcaneSchools()[BATTLE_MAGIC].schoolSpells.advanced;
        expect(advanced).toBeTruthy();
        const feats = [archFeat('advanced-school-spell', 8)];
        const base = make('Wizard', 8, feats, { classSpecializationId: BATTLE_MAGIC });
        expect(getAdvancedSchoolSpell(base)).toBeNull();
        expect(getAdvancedSchoolSpell({ ...base, ...FA } as Character)).toBe(advanced);
        const tooHigh = make('Wizard', 8, [archFeat('advanced-school-spell', 10)], { classSpecializationId: BATTLE_MAGIC, ...FA });
        expect(getAdvancedSchoolSpell(tooHigh)).toBeNull();
        expect(tooHigh.feats).toHaveLength(1);
    });

    it('Bonded Focus (Mago): inattivo senza Archetipo Gratuito', () => {
        const c = make('Wizard', 8, [archFeat('bonded-focus', 8)]);
        expect(hasBondedFocusActive(c)).toBe(false);
        expect(hasBondedFocusActive({ ...c, ...FA } as Character)).toBe(true);
    });

    it('Spellbook Prodigy: inattivo, attivo con la variante, nessun effetto sopra il livello del PG', () => {
        const c = make('Wizard', 4, [archFeat('spellbook-prodigy', 4)]);
        expect(hasSpellbookProdigy(c)).toBe(false);
        expect(hasSpellbookProdigy({ ...c, ...FA } as Character)).toBe(true);
        const future = make('Wizard', 4, [archFeat('spellbook-prodigy', 6)], FA);
        expect(hasSpellbookProdigy(future)).toBe(false);
        expect(future.feats).toHaveLength(1);
    });

    it('Spell Mastery e Reclaim Spell (liv 20): inattivi senza Archetipo Gratuito, nessun effetto sopra il livello', () => {
        const mastery = make('Wizard', 20, [archFeat('spell-mastery', 20)]);
        expect(hasSpellMastery(mastery)).toBe(false);
        expect(hasSpellMastery({ ...mastery, ...FA } as Character)).toBe(true);
        expect(hasSpellMastery(make('Wizard', 20, [archFeat('spell-mastery', 22)], FA))).toBe(false);
        const reclaim = make('Wizard', 20, [archFeat('reclaim-spell', 20)]);
        expect(hasReclaimSpell(reclaim)).toBe(false);
        expect(hasReclaimSpell({ ...reclaim, ...FA } as Character)).toBe(true);
        expect(hasReclaimSpell(make('Wizard', 20, [archFeat('reclaim-spell', 22)], FA))).toBe(false);
    });

    it('plasmaggi (Elemental Defense, Irresistible Magic): inattivi senza Archetipo Gratuito', () => {
        const ed = make('Wizard', 8, [archFeat('elemental-defense', 4)]);
        expect(hasWizardSpellshape(ed, 'elemental-defense')).toBe(false);
        expect(hasWizardSpellshape({ ...ed, ...FA } as Character, 'elemental-defense')).toBe(true);
        const im = make('Wizard', 14, [archFeat('irresistible-magic', 12)]);
        expect(hasIrresistibleMagic(im)).toBe(false);
        expect(hasIrresistibleMagic({ ...im, ...FA } as Character)).toBe(true);
    });
});

describe('incantatori: Stregone', () => {
    const sorc = (level: number, feats: unknown[], extra: Partial<Character> = {}) =>
        make('Sorcerer', level, feats, { classSpecializationId: 'bloodline_draconic', sorcererExemplar: 'arcane', ...extra });

    it('Advanced Bloodline: il secondo incantesimo di focalizzazione compare solo con il talento attivo', () => {
        const adv = getFeats().find(f => f.name === 'Advanced Bloodline')!;
        const feats = [archFeat(adv.rawId || adv.id, 10)];
        const off = getSorcererBloodlineFocusSpells(sorc(10, feats));
        const on = getSorcererBloodlineFocusSpells(sorc(10, feats, FA));
        expect(off).toHaveLength(1);
        expect(on.length).toBe(2);
        expect(getSorcererBloodlineFocusSpells(sorc(10, [archFeat(adv.rawId || adv.id, 12)], FA))).toHaveLength(1);
    });

    it('Crossblooded Evolution: lignaggio secondario ignorato se il talento e\' inattivo; indice nella lista completa', () => {
        const cross = (slotType: string) => ({ featId: 'crossblooded-evolution', level: 8, slotType, choiceMap: { bloodline: 'undead' } });
        const only = sorc(8, [cross('archetype')]);
        expect(getSecondaryBloodline(only)).toBeUndefined();
        expect(getCrossbloodFeatIndex(only, 'crossblooded')).toBe(-1);
        expect(getSecondaryBloodline({ ...only, ...FA } as Character)).toBe('undead');
        // una copia inattiva davanti a quella attiva: l'indice e' quello di character.feats completo
        const both = sorc(8, [cross('archetype'), classFeat('x-altro', 4), cross('class')]);
        expect(getSecondaryBloodline(both)).toBe('undead');
        expect(getCrossbloodFeatIndex(both, 'crossblooded')).toBe(2);
        expect(getCrossbloodFeatIndex({ ...both, ...FA } as Character, 'crossblooded')).toBe(0);
        expect(getSecondaryBloodline(sorc(7, [cross('class')]))).toBeUndefined();
    });

    it('Bloodline Perfection (liv 20): lo slot di 10° rango extra serve il talento attivo', () => {
        const c = sorc(20, [archFeat('bloodline-perfection', 20)]);
        expect(getSorcererExtraTenthSlots(c)).toBe(0);
        expect(getSorcererExtraTenthSlots({ ...c, ...FA } as Character)).toBe(1);
    });

    it('Arcane Evolution / Blessed Blood: la copia inattiva e\' saltata e l\'indice resta quello della lista completa', () => {
        const arcane = (slotType: string, spell: string) => ({ featId: 'arcane-evolution', level: 4, slotType, choiceMap: { dailySpell: spell } });
        const c = sorc(4, [arcane('archetype', 'incantesimo-inattivo'), arcane('class', 'incantesimo-attivo')]);
        expect(getEvolutionPick(c, 'arcane')).toBe('incantesimo-attivo');
        expect(getEvolutionPick(sorc(4, [arcane('archetype', 'incantesimo-inattivo')]), 'arcane')).toBeUndefined();
        expect(getEvolutionPick(sorc(4, [arcane('archetype', 'incantesimo-inattivo')], FA), 'arcane')).toBe('incantesimo-inattivo');
        const blessed = (slotType: string) => ({ featId: 'blessed-blood-sorcerer', level: 1, slotType });
        expect(getBlessedBloodEntryIndex(sorc(2, [blessed('archetype')]))).toBe(-1);
        expect(getBlessedBloodEntryIndex(sorc(2, [blessed('archetype'), blessed('class')]))).toBe(1);
        expect(getBlessedBloodEntryIndex(sorc(2, [blessed('archetype')], FA))).toBe(0);
    });
});

describe('incantatori: Strega', () => {
    const witch = (level: number, feats: unknown[], extra: Partial<Character> = {}) =>
        make('Witch', level, feats, { classSpecializationId: 'baba-yaga', ...extra });
    const lesson = (slotType: string, level: number) => ({ featId: rawIdOf('basic-lesson'), level, slotType, choices: ['lesson-of-protection'] });

    it('Basic Lesson (witchLessons): la lezione di un talento inattivo non conta; sopra il livello nessun effetto', () => {
        const c = witch(2, [lesson('archetype', 2)]);
        expect(hasWitchLesson(c, 'lesson-of-protection')).toBe(false);
        expect(lessonsFromWitchLessons(c)).toEqual([]);
        const on = { ...c, ...FA } as Character;
        expect(hasWitchLesson(on, 'lesson-of-protection')).toBe(true);
        expect(lessonsFromWitchLessons(on).map(l => l.id)).toEqual(['lesson-of-protection']);
        const future = witch(2, [lesson('archetype', 4)], FA);
        expect(hasWitchLesson(future, 'lesson-of-protection')).toBe(false);
        expect(lessonsFromWitchLessons(future)).toEqual([]);
        expect(future.feats).toHaveLength(1);
    });

    it('Basic Lesson (witchSpells): lezione e Cackle di un talento inattivo non concedono incantesimi', () => {
        const c = witch(2, [lesson('archetype', 2)]);
        expect(lessonsFromWitchSpells(c)).toEqual([]);
        expect(lessonsFromWitchSpells({ ...c, ...FA } as Character).length).toBe(1);
        const cackle = witch(1, [archFeat(rawIdOf('cackle'), 1)]);
        const focusOff = getWitchSpells(cackle).focus;
        const focusOn = getWitchSpells({ ...cackle, ...FA } as Character).focus;
        expect(focusOn.length).toBe(focusOff.length + 1);
    });
});

describe('incantatori: Oracolo', () => {
    it('Diverse Mystery: inattivo senza Archetipo Gratuito', () => {
        const c = make('Oracle', 16, [archFeat('diverse-mystery', 16)]);
        expect(hasDiverseMystery(c)).toBe(false);
        expect(hasDiverseMystery({ ...c, ...FA } as Character)).toBe(true);
    });

    it('Revelation\'s Focus: inattivo senza Archetipo Gratuito', () => {
        const c = make('Oracle', 14, [archFeat('revelations-focus', 14)]);
        expect(hasOracleRevelationsFocus(c)).toBe(false);
        expect(hasOracleRevelationsFocus({ ...c, ...FA } as Character)).toBe(true);
    });

    it('Forestall Curse: inattivo senza Archetipo Gratuito, nessun effetto sopra il livello del PG', () => {
        const resources = [{ id: 'forestall-curse', name: 'Forestall Curse', max: 1, current: 1 }];
        const c = make('Oracle', 14, [archFeat('forestall-curse', 14)], { customResources: resources as unknown as Character['customResources'] });
        expect(canUseForestallCurse(c)).toBe(false);
        expect(canUseForestallCurse({ ...c, ...FA } as Character)).toBe(true);
        const future = make('Oracle', 14, [archFeat('forestall-curse', 16)], { ...FA, customResources: resources as unknown as Character['customResources'] });
        expect(canUseForestallCurse(future)).toBe(false);
        expect(future.feats).toHaveLength(1);
    });
});

describe('incantatori: Magus e conoscenze magiche', () => {
    it('Force Fang (conflux): lo spell di conflux serve il talento attivo', () => {
        const c = make('Magus', 4, [archFeat('force-fang', 4)]);
        expect(getConfluxSpellNames(c)).toEqual([]);
        expect(getConfluxSpellNames({ ...c, ...FA } as Character)).toEqual(['Force Fang']);
    });

    it('Sorcerer Dedication (bloodlineSkills): le abilita\' del lignaggio solo con il talento attivo', () => {
        const ded = archFeat(rawIdOf('sorcerer-dedication'), 2, { choices: ['fey'] });
        const c = make('Wizard', 2, [ded]);
        expect(getBloodlineTrainedSkills(c)).toEqual([]);
        expect(getBloodlineTrainedSkills({ ...c, ...FA } as Character).sort()).toEqual(['deception', 'nature']);
    });

    it('Magical Knowledge: il rialzo di grado serve il talento attivo', () => {
        const skills = () => [
            { name: 'Arcana', proficiency: 'expert' },
            { name: 'Religion', proficiency: 'trained' },
        ] as unknown as SkillProficiency[];
        const feats = [archFeat('yOybxBkebeeuHWuy', 8, { choices: ['arcana', 'religion', '', ''] })];
        const ranks = (c: Character) => applyMagicalKnowledgeRanks(c, skills()).map(s => s.proficiency);
        expect(ranks(make('Wizard', 8, feats))).toEqual(['expert', 'trained']);
        expect(ranks(make('Wizard', 8, feats, FA))).toEqual(['master', 'expert']);
    });
});
