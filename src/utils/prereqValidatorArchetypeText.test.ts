import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById } from '../data';
import { getDeityById } from '../data/deities';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';
import { localizePrerequisite } from './spellText';

const human = (): Character => ({
    ...createEmptyCharacter(), level: 8,
    ancestryId: ancestries.find(ancestry => ancestry.name === 'Human')!.id,
});

describe('textual dedication prerequisites that the sheet can verify', () => {
    const linguist = getFeatById('linguist-dedication')!;
    const captain = getFeatById('captain-dedication')!;
    const redMantis = getFeatById('red-mantis-assassin-dedication')!;

    it('Linguist: needs at least three known languages', () => {
        expect(linguist.prerequisites.join(' ')).toMatch(/at least three languages/i);
        expect(checkPrerequisites(linguist, { ...human(), languages: ['Common', 'Elven'] }).reasons.join(' ')).toContain('three languages');
        expect(checkPrerequisites(linguist, { ...human(), languages: ['Common', 'Elven', 'Dwarven'] }).met).toBe(true);
    });

    it('Captain: blocked only while the character has an animal / construct / similar companion', () => {
        const companionBlocked = (c: Character) => checkPrerequisites(captain, c).reasons.some(r => /compan|Unknown prerequisite/i.test(r));
        expect(companionBlocked(human())).toBe(false);
        const withPet = { ...human(), pets: [{ id: 'p', name: 'Rex', type: 'animal-companion' as const, data: { companionType: 'wolf' } as never }] };
        expect(companionBlocked(withPet)).toBe(true);
        // familiars are not companions
        const withFamiliar = { ...human(), pets: [{ id: 'f', name: 'Fido', type: 'familiar' as const, data: {} as never }] };
        expect(companionBlocked(withFamiliar)).toBe(false);
    });

    it('Red Mantis Assassin: needs Achaekek as deity', () => {
        const deity = getDeityById('deity-achaekek');
        expect(deity).toBeDefined();
        expect(checkPrerequisites(redMantis, { ...human(), deityId: undefined }).reasons.join(' ')).toContain('Requires deity achaekek');
        expect(checkPrerequisites(redMantis, { ...human(), deityId: deity!.id }).reasons.join(' ')).not.toMatch(/deity/i);
    });
});

describe('narrative prerequisites warn instead of blocking', () => {
    it('Ghost and Winged Warrior dedications are selectable and report the unverifiable text', () => {
        for (const slug of ['ghost-dedication', 'winged-warrior-dedication']) {
            const feat = getFeatById(slug)!;
            const result = checkPrerequisites(feat, human());
            expect(result.reasons.some(r => /Unknown prerequisite/.test(r)), slug).toBe(false);
            expect(result.warnings?.length, slug).toBeGreaterThan(0);
        }
    });

    it('unrecognized prerequisites warn instead of blocking (Lotto 3, user decision), recognized ones still block', () => {
        const result = checkPrerequisites({ level: 1, prerequisites: ['unknown prerequisite'] }, human());
        expect(result.met).toBe(true);
        expect(result.warnings).toEqual(['unknown prerequisite']);
        const real = checkPrerequisites({ level: 1, prerequisites: ['unknown prerequisite', 'trained in Arcana'] }, human());
        expect(real.met).toBe(false);
        expect(real.warnings).toEqual(['unknown prerequisite']);
    });

    it('Hellknight Dedication is selectable and reports "trained by a Hellknight Order" as a warning', () => {
        const result = checkPrerequisites(getFeatById('hellknight-dedication')!, { ...human(), level: 2 });
        expect(result.met).toBe(true);
        expect(result.reasons.join(' ')).not.toMatch(/Unknown prerequisite|hellknight order/i);
        expect(result.warnings?.join(' ')).toMatch(/hellknight order/i);
    });

    it('narrative texts of the audit (ethnicity, affiliation, order of the..., age, follower of) warn', () => {
        for (const text of ['Nidalese ethnicity', 'Emerald Boughs affiliation', 'order of the rack', 'passed the Hellknight test', 'at least 100 years old', 'follower of a specific religion']) {
            const r = checkPrerequisites({ level: 1, prerequisites: [text] }, human());
            expect(r.met, text).toBe(true);
            expect(r.warnings, text).toEqual([text]);
        }
    });

    it('an unowned feat-name prerequisite blocks with "Requires <feat>" (slug and Foundry _id ownership both count)', () => {
        const feat = { level: 1, prerequisites: ['werecreature dedication'] };
        const none = checkPrerequisites(feat, human());
        expect(none.met).toBe(false);
        expect(none.reasons).toEqual(['Requires Werecreature Dedication']);
        const ded = getFeatById('werecreature-dedication')!;
        for (const featId of [ded.id, ded.rawId!]) {
            expect(checkPrerequisites(feat, { ...human(), feats: [{ featId, level: 2, source: 'class' as const }] }).met, featId).toBe(true);
        }
    });

    it('translates the checked texts to Italian', () => {
        expect(localizePrerequisite('You speak at least three languages.', 'it')).toBe('Parli almeno tre lingue.');
        expect(localizePrerequisite('deity is Achaekek', 'it')).toBe('La tua divinità è Achaekek.');
    });
});
