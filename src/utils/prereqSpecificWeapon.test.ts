import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { ancestries, getFeatById } from '../data';
import { getDeityById } from '../data/deities';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites, findWeaponByPrereqName } from './prereqValidator';
import { localizePrerequisite } from './spellText';

const human = (weaponProficiencies: Character['weaponProficiencies'] = []): Character => ({
    ...createEmptyCharacter(), level: 8,
    ancestryId: ancestries.find(ancestry => ancestry.name === 'Human')!.id,
    weaponProficiencies,
});
const prof = (category: string, proficiency: 'trained' | 'expert' | 'untrained') => ({ category, proficiency }) as Character['weaponProficiencies'][number];
const need = (text: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [text] }, c);

describe('"trained in <specific weapon>" prerequisites', () => {
    it('resolves plural and British spellings to the weapon', () => {
        expect(findWeaponByPrereqName('sawtooth sabres')?.name).toBe('Sawtooth Saber');
        expect(findWeaponByPrereqName('sawtooth sabers')?.name).toBe('Sawtooth Saber');
        expect(findWeaponByPrereqName('clan daggers')?.name).toBe('Clan Dagger');
        expect(findWeaponByPrereqName('butterfly swords')?.name).toBe('Butterfly Sword');
        expect(findWeaponByPrereqName('not a weapon')).toBeUndefined();
    });

    it('sawtooth saber (advanced weapon): met with advanced training, blocked with martial only', () => {
        expect(need('trained in sawtooth sabres', human([prof('martial', 'trained')])).met).toBe(false);
        expect(need('trained in sawtooth sabres', human([prof('martial', 'trained'), prof('advanced', 'trained')])).met).toBe(true);
        expect(need('trained in sawtooth sabers', human([prof('advanced', 'expert')])).met).toBe(true);
    });

    it('clan dagger (simple weapon) is met by simple training and never reports "Unknown prerequisite"', () => {
        const withSimple = need('trained in clan daggers', human([prof('simple', 'trained')]));
        expect(withSimple.met).toBe(true);
        const none = need('trained in clan daggers', human());
        expect(none.met).toBe(false);
        expect(none.reasons.join(' ')).not.toMatch(/Unknown prerequisite/);
    });

    it('Red Mantis Assassin Dedication: selectable with Achaekek and advanced weapon training', () => {
        const redMantis = getFeatById('red-mantis-assassin-dedication')!;
        const achaekek = getDeityById('deity-achaekek')!.id;
        const ok = checkPrerequisites(redMantis, { ...human([prof('martial', 'trained'), prof('advanced', 'trained')]), deityId: achaekek });
        expect(ok.reasons).toEqual([]);
        expect(ok.met).toBe(true);
    });

    beforeAll(async () => { await loadContentTranslations(); });

    it('translates the prerequisite to Italian with the weapon name', () => {
        expect(localizePrerequisite('trained in sawtooth sabres', 'it')).toBe('addestrato in sciabola a denti di sega');
        expect(localizePrerequisite('trained in butterfly swords', 'it')).toBe('addestrato in spada farfalla');
        expect(localizePrerequisite('trained in sawtooth sabres', 'en')).toBe('trained in sawtooth sabres');
    });
});

describe('class-archetype Dedications (Avenger / Vindicator)', () => {
    it('have distinct Italian names', async () => {
        await loadContentTranslations();
        const avenger = getFeatById('avenger-dedication')!;
        const vindicator = getFeatById('vindicator-dedication')!;
        const { getContentNameIt } = await import('../data/translations');
        const a = getContentNameIt('feat', avenger.name);
        const v = getContentNameIt('feat', vindicator.name);
        expect(a).toBe('Dedizione del Vendicatore');
        expect(v).toBe('Dedizione del Giustiziere');
        expect(a).not.toBe(v);
    });

    it('prerequisite is verified (no "Unknown prerequisite") and translated', () => {
        const avenger = getFeatById('avenger-dedication')!;
        const vindicator = getFeatById('vindicator-dedication')!;
        // D3 (2026-11-08): the prerequisite of a class archetype Dedication is shown as a warning, never blocking
        const res = (f: typeof avenger) => checkPrerequisites(f, { ...human(), level: 2 });
        expect(res(avenger).met).toBe(true);
        expect(res(avenger).warnings).toContain('Avenger');
        expect(res(vindicator).warnings).toContain('Vindicator');
        expect(res(avenger).reasons.join(' ')).not.toMatch(/Unknown prerequisite/);
        expect(localizePrerequisite('Avenger', 'it')).toBe('Vendicatore (Canaglia)');
        expect(localizePrerequisite('Vindicator', 'it')).toBe('Giustiziere (Cacciatore)');
    });
});
