import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { clearPreviousClassState } from './classChange';

const cid = (n: string) => getClassIdByName(n) ?? '';

describe('clearPreviousClassState', () => {
    const wizard = () => recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter({
        classId: cid('Wizard'), level: 3, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
        classSpecializationId: 'school_of_ars_grammatica',
        wizardArcaneSchool: 'school_of_ars_grammatica',
        wizardSpellbook: { spells: [] },
    } as unknown as Character)));

    it('direct Wizard -> Cleric drops the school and the spellbook', () => {
        const w = wizard();
        const cleric = cid('Cleric');
        const c = recalculateCharacter(initializeSpellcastingForClass({ ...clearPreviousClassState(w, cleric), classId: cleric }));
        expect(c.classSpecializationId).toBeUndefined();
        expect(c.wizardSpellbook).toBeUndefined();
        expect(c.wizardArcaneSchool).toBeUndefined();
    });

    it('any old class: the generic spellshape chip and the Ostentatious Arrival reminder go together; the wizard\'s own reminder goes only with the Wizard class', () => {
        const arrival = { kind: 'ostentatious-arrival', en: 'x', it: 'y', damageType: 'fire' };
        const summoner = { ...createEmptyCharacter(), classId: cid('Summoner'), castSpellshape: 'ostentatious-arrival', arrivalReminder: arrival } as Character;
        const fromSummoner = clearPreviousClassState(summoner, cid('Cleric'));
        expect(fromSummoner.castSpellshape).toBeUndefined();
        expect(fromSummoner.arrivalReminder).toBeUndefined();
        const w = { ...wizard(), castSpellshape: 'widen-spell', arrivalReminder: arrival, wizardSpellshapeReminder: { kind: 'dizzying-spell', en: 'a', it: 'b' } } as Character;
        const fromWizard = clearPreviousClassState(w, cid('Cleric'));
        expect(fromWizard.castSpellshape).toBeUndefined();
        expect(fromWizard.arrivalReminder).toBeUndefined();
        expect(fromWizard.wizardSpellshapeReminder).toBeUndefined();
        const sorc = { ...createEmptyCharacter(), classId: cid('Sorcerer'), wizardSpellshapeReminder: { kind: 'dizzying-spell', en: 'a', it: 'b' } } as Character;
        expect(clearPreviousClassState(sorc, cid('Cleric')).wizardSpellshapeReminder).toBeDefined();
    });

    it('removes only the entries tagged by the old specialization: a copy taken by hand stays (Investigator Forensic -> Fighter)', () => {
        const investigator = cid('Investigator');
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: investigator, level: 5, classSpecializationId: 'method_forensic',
            feats: [{ featId: 'battle-medicine', level: 5, source: 'skill', slotType: 'skill' }],
        } as Character);
        const bm = (c: Character) => c.feats.filter(f => f.featId === 'battle-medicine').map(f => [f.level, f.grantedBy ?? null]);
        expect(bm(base)).toEqual([[5, null], [1, 'specialization:method_forensic']]); // manual at 5 + grant at 1
        const fighter = cid('Fighter');
        const c = clearPreviousClassState(base, fighter);
        expect(bm(c)).toEqual([[5, null]]); // grant gone, manual copy stays
        expect(c.feats.some(f => f.featId === 'forensic-acumen')).toBe(false); // the other grant is dropped too
        expect(c.classSpecializationId).toBeUndefined();
    });

    it('is a no-op when the class does not change', () => {
        const w = wizard();
        expect(clearPreviousClassState(w, w.classId)).toBe(w);
    });
});
