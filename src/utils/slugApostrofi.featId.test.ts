/**
 * Rilevatori di talento che per anni erano scritti con uno slug che il loader non ha (apostrofi, `!`/`?` finali): con lo slug
 * VERO (come lo tiene il loader, es. «hunter's-aim», «clang!») e con il Foundry `_id` (letto dai dati, mai a memoria) la voce salvata
 * viene riconosciuta. Audit di riferimento: src/audit/featSlugUnknown.audit.test.ts (docs/report/sf2-slug-apostrofi.md).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import * as ranger from './rangerSimpleFeats';
import * as commander from './commanderSimpleFeats';
import * as guardian from './guardianSimpleFeats';
import * as gunslinger from './gunslingerSimpleFeats';
import * as inventor from './inventorSimpleFeats';
import * as psychic from './psychicSimpleFeats';
import { hasEnigmasKnowledge } from './bardFeatEffects';
import { getMagusFeatCount } from './magusSimpleFeats';

const entry = (featId: string, level = 1): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class' });
const hero = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), level: 20, feats });

type Detector = (c: Character) => boolean;
const CASES: Array<[string, Detector, string]> = [
    ['ranger hasHuntersAim', ranger.hasHuntersAim, 'hunter\'s-aim'],
    ['ranger hasCompanionsCry', ranger.hasCompanionsCry, 'companion\'s-cry'],
    ['ranger hasRangersBramble', ranger.hasRangersBramble, 'ranger\'s-bramble'],
    ['ranger hasWardensBoon', ranger.hasWardensBoon, 'warden\'s-boon'],
    ['ranger hasWardensFocus', ranger.hasWardensFocus, 'warden\'s-focus'],
    ['ranger hasWardensGuidance', ranger.hasWardensGuidance, 'warden\'s-guidance'],
    ['ranger hasWardensReload', ranger.hasWardensReload, 'warden\'s-reload'],
    ['ranger hasWardensStep', ranger.hasWardensStep, 'warden\'s-step'],
    ['ranger hasWolfInSheepsClothing', ranger.hasWolfInSheepsClothing, 'wolf-in-sheep\'s-clothing'],
    ['commander hasBannersInspiration', commander.hasBannersInspiration, 'banner\'s-inspiration'],
    ['commander hasCommandersCompanion', commander.hasCommandersCompanion, 'commander\'s-companion'],
    ['commander hasOfficersEducation', commander.hasOfficersEducation, 'officer\'s-education'],
    ['commander hasOfficersMedicalTraining', commander.hasOfficersMedicalTraining, 'officer\'s-medical-training'],
    ['commander hasStandardBearersSacrifice', commander.hasStandardBearersSacrifice, 'standard-bearer\'s-sacrifice'],
    ['bard hasEnigmasKnowledge', hasEnigmasKnowledge, 'enigma\'s-knowledge'],
    ['guardian hasClang', guardian.hasClang, 'clang!'],
    ['guardian hasGetBehindMe', guardian.hasGetBehindMe, 'get-behind-me!'],
    ['guardian hasNotSoFast', guardian.hasNotSoFast, 'not-so-fast!'],
    ['gunslinger hasComeAtMe', gunslinger.hasComeAtMe, 'come-at-me!'],
    ['gunslinger hasHitTheDirt', gunslinger.hasHitTheDirt, 'hit-the-dirt!'],
    ['inventor hasJustTheThing', inventor.hasJustTheThing, 'just-the-thing!'],
    ['inventor hasNoNoICreatedYou', inventor.hasNoNoICreatedYou, 'no!-no!-i-created-you!'],
    ['inventor hasYouFailedToAccountForThis', inventor.hasYouFailedToAccountForThis, 'you-failed-to-account-for...-this!'],
    ['psychic hasNo', psychic.hasNo, 'no!!!'],
];

/** `_id` Foundry del talento, letto dai dati; gli slug scritti nei test devono esistere nel loader. */
const rawIdOf = (slug: string): string => {
    const feat = getFeatById(slug);
    if (!feat?.rawId) throw new Error(`slug ${slug} non presente nel loader (o senza _id)`);
    return feat.rawId;
};

describe('slug veri del loader (apostrofi, ! e ?): lo slug e il Foundry _id vengono riconosciuti', () => {
    it.each(CASES)('%s', (_name, detect, slug) => {
        const rawId = rawIdOf(slug);
        expect(rawId).toBeTruthy();
        expect(rawId).not.toBe(slug);
        expect(detect(hero([entry(slug)]))).toBe(true);
        expect(detect(hero([entry(rawId)]))).toBe(true);
        expect(detect(hero([]))).toBe(false);
    });
});

describe('Magus: contatore dei talenti di classe con slug con apostrofo', () => {
    it.each(['magus\'s-analysis', 'distant-waterbird\'s-poise', 'striker\'s-scroll', 'conjurer\'s-countermeasure', 'whirlpool\'s-pull'])('%s', slug => {
        expect(getMagusFeatCount(hero([entry(slug)]))).toBe(1);
        expect(getMagusFeatCount(hero([entry(rawIdOf(slug))]))).toBe(1);
        expect(getMagusFeatCount(hero([]))).toBe(0);
    });
});

describe('effetti sulle regole che prima non scattavano con lo slug vero', () => {
    const commanderClassId = classes.find(c => c.name === 'Commander')?.id;

    it('Officer\'s Medical Training salvato per slug: Medicina usa Intelligenza (se piu\' alta della Saggezza) dopo il ricalcolo', () => {
        const base = { ...createEmptyCharacter(), level: 3, abilityBaseScores: { int: 16, wis: 10 } } as Character;
        const slugged = recalculateCharacter({ ...base, feats: [entry('officer\'s-medical-training')] });
        const byId = recalculateCharacter({ ...base, feats: [entry(rawIdOf('officer\'s-medical-training'))] });
        const without = recalculateCharacter(base);
        const medicineAbility = (c: Character) => c.skills.find(s => s.name.toLowerCase() === 'medicine')?.ability;
        expect(medicineAbility(slugged)).toBe('int');
        expect(medicineAbility(byId)).toBe('int');
        expect(medicineAbility(without)).not.toBe('int');
    });

    it('Officer\'s Medical Training salvato per slug a livello 5: Battle Medicine concesso, al livello del talento', () => {
        expect(commanderClassId).toBeTruthy();
        const c = commander.ensureCommanderShieldBlock({
            ...createEmptyCharacter(), classId: commanderClassId!, level: 8,
            feats: [entry('officer\'s-medical-training', 5)],
        } as Character);
        const granted = c.feats.find(f => f.grantedBy === 'feat:officers-medical-training:battle-medicine');
        expect(granted).toMatchObject({ featId: 'battle-medicine', level: 5 });
    });
});
