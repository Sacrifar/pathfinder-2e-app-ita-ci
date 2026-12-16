import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById, getSpells } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';

const human = (): Character => ({
    ...createEmptyCharacter(),
    level: 20,
    ancestryId: ancestries.find(ancestry => ancestry.name === 'Human')!.id,
});

type Casting = NonNullable<Character['spellcasting']>;

describe('spellcasting and weapon-group prerequisites (real feats)', () => {
    const prereqOf = (slug: string, pattern: RegExp): string => {
        const feat = getFeatById(slug);
        const found = feat?.prerequisites.find(p => pattern.test(p));
        if (!found) throw new Error(`${slug}: prerequisite ${pattern} not found in ${JSON.stringify(feat?.prerequisites)}`);
        return found;
    };
    const check = (prereq: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, c).met;
    const slots = (...ranks: number[]) => Object.fromEntries(ranks.map(r => [r, { max: 1, used: 0 }]));
    const archetypeEntry = (proficiency: Casting['proficiency'], ranks: number[]) => ({
        archetype: 'Cleric', archetypeSlug: 'cleric', tradition: 'divine' as const, spellcastingType: 'prepared' as const,
        keyAbility: 'wis' as const, proficiency, spellSlots: slots(...ranks), knownSpells: [], cantrips: 5,
    });
    const caster = (spellSlots: Record<number, { max: number; used: number }>, extra: Partial<Casting> = {}): Character => ({
        ...human(),
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots, knownSpells: [], ...extra,
        } as unknown as Character['spellcasting'],
    });
    const withWeapons = (weaponProficiencies: Character['weaponProficiencies'], extra: Partial<Character> = {}): Character =>
        ({ ...human(), weaponProficiencies, ...extra });

    it('Adaptive Adept: needs a 3rd-rank slot, any spellcasting entry counts', () => {
        const p = prereqOf('adaptive-adept', /3rd rank/i);
        expect(check(p, caster(slots(1, 2)))).toBe(false);
        expect(check(p, caster(slots(1, 2, 3)))).toBe(true);
        expect(check(p, human())).toBe(false);
        expect(check(p, caster(slots(1, 2), { archetypeEntry: archetypeEntry('trained', [1, 2, 3]) }))).toBe(true);
    });

    it('Lich Dedication: 6th-rank or higher spells from slots', () => {
        const p = prereqOf('lich-dedication', /6th-rank/i);
        expect(check(p, caster(slots(1, 2, 3, 4, 5)))).toBe(false);
        expect(check(p, caster(slots(1, 6)))).toBe(true);
        expect(check(p, caster({ 6: { max: 0, used: 0 } }))).toBe(false);
    });

    it('Mythic Counterspell: ability to cast spells from spell slots', () => {
        const p = prereqOf('mythic-counterspell', /spell slots/i);
        expect(check(p, human())).toBe(false);
        expect(check(p, caster(slots(1)))).toBe(true);
    });

    it('Reclaimant Plea needs divine casting; Crimson Oath Devotion needs focus spells', () => {
        const divine = prereqOf('reclaimant-plea', /divine spells/i);
        expect(check(divine, caster(slots(1), { tradition: 'arcane' }))).toBe(false);
        expect(check(divine, caster(slots(1), { tradition: 'divine' }))).toBe(true);
        const focus = prereqOf('crimson-oath-devotion', /focus spells/i);
        expect(check(focus, caster(slots(1)))).toBe(false);
        expect(check(focus, caster(slots(1), { focusPool: { current: 1, max: 1 } }))).toBe(true);
    });

    it("Master's Counterspell: spell rank is the best across entries", () => {
        const p = 'master in spell attack rolls and spell DCs';
        const dual = caster(slots(1), { proficiency: 'trained', archetypeEntry: archetypeEntry('master', [1]) });
        expect(check(p, dual)).toBe(true);
        expect(check(p, caster(slots(1), { proficiency: 'expert' }))).toBe(false);
    });

    it('Eldritch Archer Dedication: expert in a bow or crossbow weapon', () => {
        const p = prereqOf('eldritch-archer-dedication', /bow or crossbow/i);
        expect(check(p, withWeapons([{ category: 'simple', proficiency: 'trained' }]))).toBe(false);
        expect(check(p, withWeapons([{ category: 'simple', proficiency: 'expert' }]))).toBe(true);
        expect(check(p, withWeapons([{ category: 'martial', proficiency: 'expert' }]))).toBe(true);
        expect(check(p, withWeapons([{ category: 'unarmed', proficiency: 'expert' }]))).toBe(false);
        expect(check(p, withWeapons([{ category: 'simple', proficiency: 'trained' }, { category: 'group:bow', proficiency: 'expert' }]))).toBe(true);
    });

    it('Whirlwind Stance: expert in your staff follows the simple rank', () => {
        const p = prereqOf('whirlwind-stance', /proficiency in your staff/i);
        expect(check(p, withWeapons([{ category: 'martial', proficiency: 'expert' }, { category: 'simple', proficiency: 'trained' }]))).toBe(false);
        expect(check(p, withWeapons([{ category: 'simple', proficiency: 'expert' }]))).toBe(true);
    });

    it('Autonomous Arms: expert in spear or polearm weapons, not in unrelated categories', () => {
        const p = prereqOf('autonomous-arms', /spear or polearm/i);
        expect(check(p, withWeapons([{ category: 'unarmed', proficiency: 'master' }, { category: 'simple', proficiency: 'trained' }, { category: 'martial', proficiency: 'trained' }]))).toBe(false);
        expect(check(p, withWeapons([{ category: 'martial', proficiency: 'expert' }]))).toBe(true);
    });

    it('Replenishment of War / Deadly Simplicity: the deity favored weapon rank', () => {
        const expertFav = prereqOf('replenishment-of-war', /favou?red weapon/i);
        const gorum = { deityId: 'deity-gorum' } as Partial<Character>; // greatsword (martial)
        expect(check(expertFav, withWeapons([{ category: 'martial', proficiency: 'expert' }], gorum))).toBe(true);
        expect(check(expertFav, withWeapons([{ category: 'simple', proficiency: 'expert' }, { category: 'martial', proficiency: 'trained' }], gorum))).toBe(false);
        expect(check(expertFav, withWeapons([{ category: 'martial', proficiency: 'expert' }]))).toBe(false);
        const trainedFav = prereqOf('deadly-simplicity', /trained with your deity/i);
        expect(check(trainedFav, withWeapons([{ category: 'martial', proficiency: 'trained' }], gorum))).toBe(true);
        const simple = prereqOf('deadly-simplicity', /simple or unarmed/i);
        expect(check(simple, withWeapons([], gorum))).toBe(false);
        expect(check(simple, withWeapons([], { deityId: 'deity-abadar' }))).toBe(true); // crossbow is simple
    });

    it('keeps "any weapon" phrases on the highest weapon rank', () => {
        const p = prereqOf('reaper-of-repose', /master proficiency in a weapon/i);
        expect(check(p, withWeapons([{ category: 'unarmed', proficiency: 'master' }]))).toBe(true);
        expect(check(p, withWeapons([{ category: 'martial', proficiency: 'expert' }]))).toBe(false);
    });

    it('Jalmeri Heavenseeker Dedication: the narrative branch does not block, but it is shown as "to verify" (B205)', () => {
        const p = prereqOf('jalmeri-heavenseeker-dedication', /student of perfection/i);
        expect(check(p, human())).toBe(true);
        const result = checkPrerequisites({ level: 1, prerequisites: [p] }, human());
        expect(result.warnings).toEqual([p]);
        expect(result.unmet).toBeUndefined();
    });

    it('Jalmeri Heavenseeker Dedication: no warning once the checkable branch (Student of Perfection Dedication) is owned', () => {
        const p = prereqOf('jalmeri-heavenseeker-dedication', /student of perfection/i);
        const owner = { ...human(), feats: [{ featId: 'student-of-perfection-dedication', level: 2, source: 'class' as const }] } as Character;
        const result = checkPrerequisites({ level: 1, prerequisites: [p] }, owner);
        expect(result.met).toBe(true);
        expect(result.warnings).toBeUndefined();
    });

    it('"expert in martial weapons" reads the martial category, not the best weapon rank (B205)', () => {
        const martialExpert = checkPrerequisites({ level: 1, prerequisites: ['expert in martial weapons'] }, withWeapons([{ category: 'simple', proficiency: 'expert' }, { category: 'martial', proficiency: 'trained' }]));
        expect(martialExpert.met).toBe(false);
        expect(checkPrerequisites({ level: 1, prerequisites: ['expert in martial weapons'] }, withWeapons([{ category: 'simple', proficiency: 'master' }])).met).toBe(false);
        expect(checkPrerequisites({ level: 1, prerequisites: ['expert in martial weapons'] }, withWeapons([{ category: 'martial', proficiency: 'expert' }])).met).toBe(true);
    });

    it('"ability to cast 3rd-rank spells" needs a slot of that rank, not just spellcasting (B205)', () => {
        expect(check('ability to cast 3rd-rank spells', caster(slots(1, 2)))).toBe(false);
        expect(check('ability to cast 3rd-rank spells', caster(slots(1, 2, 3)))).toBe(true);
    });
});

describe('spell-trait prerequisites (real feats)', () => {
    const prereqOf = (slug: string, pattern: RegExp): string => {
        const found = getFeatById(slug)?.prerequisites.find(p => pattern.test(p));
        if (!found) throw new Error(`${slug}: prerequisite ${pattern} not found`);
        return found;
    };
    const check = (prereq: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, c).met;
    const spellWithTrait = (trait: string, rank?: number) =>
        getSpells().find(s => s.traits.includes(trait) && (rank === undefined || s.rank === rank))!;
    const caster = (known: string[], extra: Record<string, unknown> = {}, withSlots = true): Character => ({
        ...createEmptyCharacter(),
        level: 20,
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: withSlots ? { 1: { max: 2, used: 0 } } : {}, knownSpells: known, ...extra,
        } as unknown as Character['spellcasting'],
    });

    it('Slip into Shadow (darkness), Malleable Form (polymorph), Hallowed Necromancer (necromancy), Speak for the Gravelands (vitality)', () => {
        const cases: Array<[string, RegExp, string]> = [
            ['slip-into-shadow', /darkness trait/i, 'darkness'],
            ['malleable-form', /polymorph spell/i, 'polymorph'],
            ['hallowed-necromancer-dedication', /necromancy spell/i, 'void'],
            ['speak-for-the-gravelands', /vitality trait/i, 'vitality'],
        ];
        for (const [slug, re, trait] of cases) {
            const p = prereqOf(slug, re);
            const spell = spellWithTrait(trait);
            expect(spell, trait).toBeTruthy();
            expect(check(p, createEmptyCharacter()), slug).toBe(false);
            expect(check(p, caster([spell.id])), slug).toBe(true);
            expect(check(p, caster(['fireball'])), slug).toBe(false);
            // innate and focus spells count, in any entry
            expect(check(p, caster([], { innateSpells: [{ spellId: spell.id, uses: 1, maxUses: 1, source: 'x', sourceType: 'feat' }] }, false)), slug).toBe(true);
            expect(check(p, caster([], { focusSpells: [spell.id] }, false)), slug).toBe(true);
            // caster archetype entry
            const arch = { archetype: 'Wizard', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 1, used: 0 } }, knownSpells: [spell.id], cantrips: 5 };
            expect(check(p, caster([], { archetypeEntry: arch })), slug).toBe(true);
        }
    });

    it('prepared slots and the wizard spellbook count', () => {
        const p = prereqOf('slip-into-shadow', /darkness trait/i);
        const spell = spellWithTrait('darkness');
        expect(check(p, caster([], { preparedSlots: { 1: [{ spellId: spell.id }] } }))).toBe(true);
        const wiz = { ...caster([]), wizardSpellbook: { spells: [{ spellId: spell.id, rank: 1, source: 'learned' as const }] } };
        expect(check(p, wiz)).toBe(true);
    });

    it('Reanimator Dedication: animate dead must be in an entry with spell slots', () => {
        const p = prereqOf('reanimator-dedication', /animate dead/i);
        expect(check(p, createEmptyCharacter())).toBe(false);
        expect(check(p, caster(['animate-dead']))).toBe(true);
        expect(check(p, caster([], { preparedSlots: { 3: [{ spellId: 'animate-dead' }] } }))).toBe(true);
        expect(check(p, caster(['animate-dead'], {}, false))).toBe(false); // no slots in the entry
        expect(check(p, caster([], { innateSpells: [{ spellId: 'animate-dead', uses: 1, maxUses: 1, source: 'x', sourceType: 'feat' }] }))).toBe(false);
        expect(check(p, caster([], { focusSpells: ['animate-dead'] }))).toBe(false);
        expect(check(p, caster(['fireball']))).toBe(false);
    });
});
