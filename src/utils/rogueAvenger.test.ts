import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { isAvenger, isAvengerFavoredWeapon } from './rogueAvenger';
import { getSneakAttackStrikeModifiers, getRogueCriticalSpecializationModifiers } from './rogueSneakAttack';
import { getInitiativeSkills } from './initiativeSkill';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { setSituationToggle } from './situationalToggles';

const rogue = classes.find(c => c.name === 'Rogue')!;
const build = (racket: string, level: number, deityId?: string): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level, classSpecializationId: racket, deityId } as Character);
const rank = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill)?.proficiency;
const scimitar = { name: 'Scimitar', traits: ['forceful', 'sweep'], range: null, damage: '1d6', category: 'martial' };

describe('Rogue Avenger racket', () => {
    it('is detected only with racket_avenger', () => {
        expect(isAvenger(build('racket_avenger', 1))).toBe(true);
        expect(isAvenger(build('racket_thief', 1))).toBe(false);
    });

    it('trains Intimidation, Religion and the deity divine skill', () => {
        const a = build('racket_avenger', 1, 'deity-sarenrae');
        expect(rank(a, 'intimidation')).toBe('trained');
        expect(rank(a, 'religion')).toBe('trained');
        expect(rank(a, 'medicine')).toBe('trained');
        expect(rank(build('racket_thief', 1, 'deity-sarenrae'), 'medicine')).toBe('untrained');
    });

    it('grants Avenger Dedication as bonus feat, removed when the racket changes', () => {
        const a = build('racket_avenger', 2, 'deity-sarenrae');
        expect(a.feats.filter(f => f.featId === 'avenger-dedication').length).toBe(1);
        const b = recalculateCharacter({ ...a, classSpecializationId: 'racket_thief' } as Character);
        expect(b.feats.some(f => f.featId === 'avenger-dedication')).toBe(false);
    });

    it('Avenger Dedication occupies the locked 2nd-level class feat slot, replacing a pick there', () => {
        const base = build('racket_avenger', 2, 'deity-sarenrae');
        const ded = base.feats.find(f => f.featId === 'avenger-dedication')!;
        expect(ded.slotType).toBe('class');
        expect(ded.level).toBe(2);
        const picked = recalculateCharacter({ ...base, feats: [{ featId: 'nimble-dodge', level: 2, source: 'class', slotType: 'class' }] } as Character);
        const at2 = picked.feats.filter(f => f.level === 2 && f.slotType === 'class');
        expect(at2.map(f => f.featId)).toEqual(['avenger-dedication']);
    });

    it('favored weapon: sneak attack tick and critical specialization, not for other martial weapons', () => {
        const a = build('racket_avenger', 5, 'deity-sarenrae');
        expect(isAvengerFavoredWeapon(a, scimitar)).toBe(true);
        expect(getSneakAttackStrikeModifiers(a, scimitar).length).toBe(1);
        // The scimitar is neither agile nor finesse: only the Avenger's favored weapon gives it the tick
        expect(getRogueCriticalSpecializationModifiers(a, scimitar)).toMatchObject([{ source: 'Critical Specialization', critical: true }]);
        const longsword = { name: 'Longsword', traits: ['versatile-p'], range: null, damage: '1d8', category: 'martial' };
        expect(getRogueCriticalSpecializationModifiers(a, longsword)).toEqual([]);
        expect(getSneakAttackStrikeModifiers(a, longsword)).toEqual([]);
        expect(getSneakAttackStrikeModifiers(build('racket_thief', 5, 'deity-sarenrae'), scimitar)).toEqual([]);
    });

    it('favored weapon is trained and follows the simple rank', () => {
        const low = build('racket_avenger', 1, 'deity-sarenrae');
        const high = build('racket_avenger', 5, 'deity-sarenrae');
        expect(getWeaponProficiencyIndexForWeapon(low, { name: 'Scimitar', category: 'martial' } as never)).toBeGreaterThanOrEqual(1);
        expect(getWeaponProficiencyIndexForWeapon(high, { name: 'Scimitar', category: 'martial' } as never)).toBeGreaterThanOrEqual(2);
    });

    it('has no Surprise Attack initiative option', () => {
        expect(getInitiativeSkills(build('racket_avenger', 1)).some(o => o.source === 'initiative.source.surpriseAttack')).toBe(false);
        expect(getInitiativeSkills(build('racket_thief', 1)).some(o => o.source === 'initiative.source.surpriseAttack')).toBe(true);
    });
});

describe('Rogue Avenger: skills and Hunt Prey', () => {
    it('3 + Int starting skill slots (Rogue: 7 + Int); a divine skill already granted gives an extra slot', async () => {
        const { getSkillTrainingSlots } = await import('./skillTrainingSlots');
        const thief = getSkillTrainingSlots(build('racket_thief', 1, 'deity-sarenrae'));
        const av = getSkillTrainingSlots(build('racket_avenger', 1, 'deity-sarenrae'));
        expect(thief.classSkillSlots).toBe(7);
        expect(av.classSkillSlots).toBe(3);
        expect(av.overlapSlots).toBe(0);
        // Religion deity skill duplicates the racket's own Religion: another skill of your choice
        const dup = getSkillTrainingSlots({ ...build('racket_avenger', 1, 'deity-sarenrae'), deityId: 'deity-turvu' } as Character);
        expect(dup.overlapSlots).toBe(1);
    });

    it('Hunt Prey: +2 Seek/Track rules for the Avenger only, and the range reminder', async () => {
        const { getClassFeatureRules } = await import('./activeRules');
        const { getRangePenaltyReminders } = await import('./weaponRange');
        const slugs = (c: Character) => getClassFeatureRules(c).map(r => (r.rule as { slug?: string }).slug);
        expect(slugs(build('racket_avenger', 1, 'deity-sarenrae'))).toEqual(expect.arrayContaining(['hunt-prey-seek', 'hunt-prey-track']));
        expect(slugs(build('racket_thief', 1))).not.toContain('hunt-prey-seek');
        const hunting = recalculateCharacter(setSituationToggle(build('racket_avenger', 1, 'deity-sarenrae'), 'self:effect:hunt-prey', true));
        expect(getRangePenaltyReminders(hunting, { name: 'Dagger', category: 'simple' } as never).some(r => r.id === 'hunt-prey')).toBe(true);
    });
});
