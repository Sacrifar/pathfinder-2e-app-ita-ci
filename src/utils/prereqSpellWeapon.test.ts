import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById, getSpells } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';
import { getClassIdByName } from '../data/classMetadata';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { characterAtLevel } from './characterAtLevel';
import { recalculateCharacter } from './characterRecalculator';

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

    it('checks named spells outside Spell Trickster, preserving unknown phrases and independent sources', () => {
        const shield = prereqOf('cautious-word', /cast shield/i);
        expect(check(shield, human())).toBe(false);
        expect(check(shield, caster({}, { focusSpells: ['shield'] }))).toBe(true);
        expect(check('ability to cast an unknown spell', human())).toBe(true);
        expect(check('ability to cast heal and harm', human())).toBe(true);
        expect(check('ability to cast summon undead', caster(slots(1), { knownSpells: ['animate-dead'] }))).toBe(true);
    });

    it('checks list and book spells at the available rank without using stale preparations', () => {
        const fireball = prereqOf('scattered-fire', /cast fireball/i);
        for (const name of ['Druid', 'Wizard']) {
            const high = initializeSpellcastingForClass({ ...human(), level: 5, classId: getClassIdByName(name)! });
            const sheet = { ...high, spellcasting: { ...high.spellcasting!, knownSpells: name === 'Wizard' ? ['fireball'] : [],
                preparedSlots: { 1: [{ spellId: 'summon-undead' }] } } };
            expect(check(fireball, characterAtLevel(sheet, 4)), name).toBe(false);
            expect(check(fireball, sheet), name).toBe(true);
            expect(check('ability to cast summon undead', sheet)).toBe(false);
        }
    });

    const trickster = { featId: 'spell-trickster-dedication', source: 'class' as const, level: 2 };
    const offered = (c: Character, slug: string) => checkPrerequisites(getFeatById(slug)!, c).met;
    const fire = 'steward-of-stone-and-fire';
    const hand = 'impostor-in-hidden-places';

    it('Animist qualifies through any available apparition, regardless of daily attunement', () => {
        const base = initializeSpellcastingForClass({ ...human(), classId: getClassIdByName('Animist')!, level: 12, feats: [trickster] });
        for (const boundApparitions of [[], [fire], [hand], ['vanguard-of-roaring-waters']]) {
            const c = recalculateCharacter({ ...base, animistApparitions: { boundApparitions } });
            for (const slug of ['scattered-fire', 'surrounding-flames', 'agile-hand', 'drenching-mist']) {
                expect(offered(c, slug), slug).toBe(true);
            }
            const fromSlot = 'ability to cast fireball with a spell slot';
            expect(check(fromSlot, characterAtLevel(c, 4))).toBe(false);
            expect(check(fromSlot, characterAtLevel(c, 5))).toBe(true);
            expect(check('ability to cast mage hand with a spell slot', c)).toBe(false);
            expect(check('ability to cast wall of fire', characterAtLevel(c, 6))).toBe(false);
            expect(check('ability to cast wall of fire', characterAtLevel(c, 7))).toBe(true);
        }
    });

    it('Animist Dedication includes only the bond, starting with its cantrip, in either entry', () => {
        for (const name of ['Fighter', 'Wizard']) {
            const build = (apparition: string) => recalculateCharacter(initializeSpellcastingForClass({
                ...human(), classId: getClassIdByName(name)!, level: 12, feats: [trickster,
                    { ...trickster, featId: getFeatById('animist-dedication')!.rawId!, level: 4, choiceMap: { apparition } },
                    { ...trickster, featId: 'basic-animist-spellcasting', level: 6 },
                ],
            }));
            const impostor = build(hand);
            expect(offered(characterAtLevel(impostor, 4), 'agile-hand'), name).toBe(true);
            expect(offered(impostor, 'scattered-fire')).toBe(false);
            const steward = build(fire);
            expect(offered(steward, 'agile-hand')).toBe(false);
            expect(check('ability to cast fireball', characterAtLevel(steward, 7))).toBe(false);
            expect(check('ability to cast fireball with a spell slot', characterAtLevel(steward, 8))).toBe(true);
            expect(check('ability to cast wall of fire', steward)).toBe(false);
        }
    });

    it('changing a bond leaves old picks saved but no longer qualifies through them', () => {
        const c = recalculateCharacter({ ...human(), classId: getClassIdByName('Fighter')!, level: 8, feats: [
            { ...trickster, featId: 'animist-dedication', choiceMap: { apparition: fire } },
            { ...trickster, featId: 'basic-animist-spellcasting', level: 4 },
        ] });
        const saved = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['fireball'] } };
        const changed = recalculateCharacter({ ...saved, feats: [{ ...saved.feats[0], choiceMap: { apparition: hand } }, saved.feats[1]] });
        expect(check('ability to cast fireball', changed)).toBe(false);
        expect(changed.spellcasting?.knownSpells).toContain('fireball');
        expect(check('ability to cast mage hand', changed)).toBe(true);
        expect(check('ability to cast mage hand with a spell slot', changed)).toBe(false);
        expect(check('ability to cast fireball', saved)).toBe(true);
    });

    it('Basic Red Mantis Magic opens the common divine list only at available ranks', () => {
        const c = recalculateCharacter({ ...human(), classId: getClassIdByName('Fighter')!, level: 8, feats: [
            { ...trickster, featId: 'red-mantis-assassin-dedication' },
            { ...trickster, featId: getFeatById('basic-red-mantis-magic')!.rawId!, level: 4 },
            { ...trickster, level: 6 },
        ] });
        expect(offered(c, 'shining-arms')).toBe(true);
        expect(offered(c, 'barrier-shield')).toBe(true);
        expect(check('ability to cast harm with a spell slot', c)).toBe(true);
        expect(check('ability to cast light', characterAtLevel(c, 3))).toBe(false);
        expect(check('ability to cast fly', c)).toBe(false);
        expect(check('ability to cast fireball', c)).toBe(false);
    });

    it('Red Mantis counts the curriculum as divine only at its own available ranks', () => {
        const c = recalculateCharacter({ ...human(), classId: getClassIdByName('Fighter')!, level: 8, feats: [
            { ...trickster, featId: 'red-mantis-assassin-dedication' },
            { ...trickster, featId: 'basic-red-mantis-magic', level: 4 },
        ] });
        const mist = prereqOf('drenching-mist', /cast obscuring mist/i);
        const disguise = prereqOf('unyielding-disguise', /cast humanoid form or illusory disguise/i);
        expect(check(mist, c)).toBe(true);
        expect(check(disguise, c)).toBe(true);
        expect(check('ability to cast divine spells', c)).toBe(true);
        expect(check('ability to cast arcane or occult spells', c)).toBe(false);
        expect(check('ability to cast translocate', c)).toBe(false);
        expect(check('ability to cast debilitating terror', c)).toBe(false);
        const dedication = characterAtLevel(c, 3);
        expect(check(disguise, dedication)).toBe(false);
        expect(check('ability to cast figment', dedication)).toBe(false);
        const basic = characterAtLevel(c, 4);
        expect(check('ability to cast figment', basic)).toBe(true);
        expect(check('ability to cast figment with a spell slot', basic)).toBe(false);
        expect(check(disguise, basic)).toBe(true);
        expect(check(mist, basic)).toBe(false);
        expect(check('ability to cast mist with a spell slot', characterAtLevel(c, 6))).toBe(true);
        const withTrickster = { ...c, feats: [...c.feats, { ...trickster, level: 6 }] };
        expect(offered(withTrickster, 'drenching-mist')).toBe(true);
        expect(offered(withTrickster, 'obscured-terrain')).toBe(true);
        expect(offered(c, 'unyielding-disguise')).toBe(false); // level 9
        expect(offered(characterAtLevel(c, 9), 'unyielding-disguise')).toBe(true);

        // The Bard has higher slots, but only the separate Red Mantis entry grants the curriculum.
        const bard = recalculateCharacter(initializeSpellcastingForClass({
            ...human(), classId: getClassIdByName('Bard')!, level: 14, feats: [
                { ...trickster, featId: getFeatById('red-mantis-assassin-dedication')!.rawId! },
                { ...trickster, featId: getFeatById('basic-red-mantis-magic')!.rawId!, level: 4 },
                { ...trickster, featId: 'expert-red-mantis-magic', level: 12 },
            ],
        }));
        expect(check('ability to cast hallucination', bard)).toBe(true);
        expect(check('ability to cast mislead', bard)).toBe(false);
        expect(check('ability to cast hallucination', characterAtLevel(bard, 13))).toBe(false);
        expect(check(mist, characterAtLevel(bard, 6))).toBe(true);
    });

    it('prepared archetypes with a collection still need a learned spell', () => {
        for (const archetype of ['Hedge Mage', 'Infernal Pactbreaker', 'Spellshot']) {
            const c = caster(slots(1), { archetypeCasting: `${archetype} Archetype`, tradition: 'divine' });
            expect(check('ability to cast light', c), archetype).toBe(false);
            expect(check('ability to cast light', { ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['light'] } })).toBe(true);
        }
    });

    it('Toppling Tentacles accepts Slither and still accepts saved Black Tentacles', () => {
        for (const name of ['Slither', 'Black Tentacles', 'Fireball']) {
            const spell = getSpells().find(s => s.name === name)!;
            for (const id of [spell.id, name.toLowerCase().replace(' ', '-')]) {
                const c = caster(slots(5), { knownSpells: [id] });
                expect(offered({ ...c, feats: [trickster] }, 'toppling-tentacles'), id).toBe(name !== 'Fireball');
            }
        }
    });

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
