import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById, getHeritages } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';
import { recalculateSenses } from './recalcMovementSenses';

const human = (): Character => ({
    ...createEmptyCharacter(),
    level: 1,
    ancestryId: ancestries.find(ancestry => ancestry.name === 'Human')!.id,
});

const nephilimEyes = getFeatById('nephilim-eyes')!;

describe('Bard Dedication muse prerequisite', () => {
    const bardicLore = getFeatById('bardic-lore')!;
    const dedicationIds = ['bard-dedication', 'dIH771mt4PcVTyAs'];
    const withMuse = (featId: string, muse: string): Character => ({
        ...human(),
        level: 2,
        feats: [{ featId, level: 2, source: 'class', choices: [muse] }],
    });

    it.each(dedicationIds)('accepts enigma muse from Bard Dedication (%s)', featId => {
        expect(bardicLore.prerequisites).toEqual(['enigma muse']);
        expect(checkPrerequisites(bardicLore, withMuse(featId, 'enigma'))).toEqual({ met: true, reasons: [] });
    });

    it.each(dedicationIds)('rejects maestro muse for an enigma prerequisite (%s)', featId => {
        expect(checkPrerequisites(bardicLore, withMuse(featId, 'maestro')).met).toBe(false);
    });

    it('rejects enigma muse without Bard Dedication', () => {
        expect(checkPrerequisites(bardicLore, { ...human(), level: 2 }).met).toBe(false);
    });

    it('reads the dedicationMuse flag case-insensitively before checking the base class muse', () => {
        const character: Character = {
            ...withMuse('bard-dedication', 'maestro'),
            classSpecializationId: 'muse_maestro',
            feats: [{
                featId: 'bard-dedication', level: 2, source: 'class',
                choiceMap: { dedicationMuse: 'Enigma' },
            }],
        };

        expect(checkPrerequisites(bardicLore, character)).toEqual({ met: true, reasons: [] });
    });

    it('does not treat a choice on another feat as a dedication muse', () => {
        expect(checkPrerequisites(bardicLore, withMuse('bardic-lore', 'enigma')).met).toBe(false);
    });
});

describe('low-light vision prerequisite', () => {
    it('makes Nephilim Eyes available to a level 1 Human with Nephilim heritage', () => {
        const character = recalculateSenses({
            ...human(),
            heritageId: getHeritages().find(heritage => heritage.name === 'Nephilim')!.id,
        });

        expect(nephilimEyes.level).toBe(1);
        expect(nephilimEyes.traits).toContain('nephilim');
        expect(nephilimEyes.prerequisites).toEqual(['low-light vision']);
        expect(character.senses).toContain('low-light-vision');
        expect(character.senseDetails).toContainEqual({ type: 'low-light-vision', source: 'Nephilim' });
        expect(checkPrerequisites(nephilimEyes, character)).toEqual({ met: true, reasons: [] });
    });

    it('keeps Nephilim Eyes unavailable to a Human without low-light vision', () => {
        const character = recalculateSenses(human());

        expect(character.senses).not.toContain('low-light-vision');
        expect(checkPrerequisites(nephilimEyes, character).met).toBe(false);
    });

    it.each(['low-light-vision', 'low-light vision'])('accepts an existing sense (%s) independently of its source', sense => {
        expect(checkPrerequisites(nephilimEyes, { ...human(), senses: [sense] }).met).toBe(true);
    });

    it('does not count a conditional sense that is absent from the active senses', () => {
        const character: Character = {
            ...human(),
            senses: [],
            senseDetails: [{ type: 'low-light-vision', source: 'Situational sense', conditional: true }],
        };

        expect(checkPrerequisites(nephilimEyes, character).met).toBe(false);
    });

    it('still enforces level and other prerequisites when low-light vision is present', () => {
        const character = { ...human(), senses: ['low-light-vision'] };
        const feat = { level: 2, prerequisites: ['low-light vision', 'trained in Athletics', 'unknown prerequisite'] };

        // Lotto 3: the unrecognized text is now a non-blocking warning; level and skill still block
        expect(checkPrerequisites(feat, character)).toEqual({
            met: false,
            reasons: ['Requires level 2', 'Requires trained in athletics'],
            levelRequired: 2,
            unmet: ['trained in Athletics'],
            warnings: ['unknown prerequisite'],
        });
    });
});

describe('armor and weapon proficiency prerequisites', () => {
    const duelistDedication = getFeatById('duelist-dedication')!;
    const withGear = (
        armor: Character['armorProficiencies'],
        weapons: Character['weaponProficiencies']
    ): Character => ({ ...human(), level: 2, armorProficiencies: armor, weaponProficiencies: weapons });
    const feat = (prerequisites: string[]) => ({ level: 1, prerequisites });

    it('reads Duelist Dedication as "trained in light armor and simple weapons"', () => {
        expect(duelistDedication.prerequisites).toEqual(['trained in light armor and simple weapons']);
    });

    it('accepts Duelist Dedication for a character trained in light armor and simple weapons', () => {
        const character = withGear([{ category: 'light', proficiency: 'trained' }], [{ category: 'simple', proficiency: 'trained' }]);
        expect(checkPrerequisites(duelistDedication, character)).toEqual({ met: true, reasons: [] });
    });

    it('rejects Duelist Dedication without light armor or without simple weapons', () => {
        expect(checkPrerequisites(duelistDedication, withGear([], [])).met).toBe(false);
        expect(checkPrerequisites(duelistDedication, withGear([{ category: 'light', proficiency: 'trained' }], [])).met).toBe(false);
        expect(checkPrerequisites(duelistDedication, withGear([], [{ category: 'simple', proficiency: 'trained' }])).met).toBe(false);
    });

    it('requires the stated rank, not just any training', () => {
        const trained = withGear([{ category: 'medium', proficiency: 'trained' }], []);
        const expert = withGear([{ category: 'medium', proficiency: 'expert' }], []);
        expect(checkPrerequisites(feat(['expert in medium armor']), trained).met).toBe(false);
        expect(checkPrerequisites(feat(['expert in medium armor']), expert).met).toBe(true);
    });

    it('treats "or" as alternatives and "and"/commas as all required', () => {
        const heavyOnly = withGear([{ category: 'heavy', proficiency: 'trained' }], []);
        expect(checkPrerequisites(feat(['trained in medium armor or heavy armor']), heavyOnly).met).toBe(true);
        expect(checkPrerequisites(feat(['trained in medium armor and heavy armor']), heavyOnly).met).toBe(false);
        expect(checkPrerequisites(feat(['trained in martial weapons, advanced weapons']),
            withGear([], [{ category: 'martial', proficiency: 'trained' }])).met).toBe(false);
    });

    it('supports unarmed attacks and the "all" weapon category', () => {
        const all = withGear([], [{ category: 'all', proficiency: 'trained' }]);
        expect(checkPrerequisites(feat(['trained in simple weapons']), all).met).toBe(true);
        expect(checkPrerequisites(feat(['trained in unarmed attacks']),
            withGear([], [{ category: 'unarmed', proficiency: 'trained' }])).met).toBe(true);
    });

    it('still treats skill prerequisites as before', () => {
        expect(checkPrerequisites(feat(['trained in Athletics']), human()).met).toBe(false);
    });
});

describe('rank + list prerequisites ("trained in A and B")', () => {
    type Setup = {
        skills?: Record<string, Character['skills'][number]['proficiency']>;
        armor?: Character['armorProficiencies'];
        weapons?: Character['weaponProficiencies'];
        spell?: Character['perception'];
        saves?: Partial<Character['saves']>;
        perception?: Character['perception'];
    };
    const build = (s: Setup): Character => {
        const base = human();
        return {
            ...base,
            level: 20,
            skills: Object.entries(s.skills ?? {}).map(([name, proficiency]) => ({ name, ability: 'int' as const, proficiency })),
            armorProficiencies: s.armor ?? [],
            weaponProficiencies: s.weapons ?? [],
            saves: { ...base.saves, ...s.saves },
            perception: s.perception ?? base.perception,
            spellcasting: s.spell
                ? { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: s.spell, spellSlots: {}, knownSpells: [] } as unknown as Character['spellcasting']
                : undefined,
        };
    };
    const skills = (rank: 'trained' | 'expert' | 'master' | 'legendary', ...names: string[]) =>
        Object.fromEntries(names.map(n => [n, rank]));
    const check = (prerequisites: string[], c: Character) => checkPrerequisites({ level: 1, prerequisites }, c).met;

    // [feat, prerequisites, satisfying setup, failing setup (one item missing)]
    const cases: Array<[string, string[], Setup, Setup]> = [
        ['Vicious Critique', ['trained in Crafting and Intimidation'], { skills: skills('trained', 'Crafting', 'Intimidation') }, { skills: skills('trained', 'Crafting') }],
        ['Alter Ego Dedication', ['trained in Deception and Stealth'], { skills: skills('trained', 'Deception', 'Stealth') }, { skills: skills('trained', 'Stealth') }],
        ['Archaeologist Dedication', ['trained in Society, and Thievery'], { skills: skills('trained', 'Society', 'Thievery') }, { skills: skills('trained', 'Society') }],
        ['Bellflower Tiller Dedication', ['trained in Stealth and Survival', 'member of the Bellflower Network'], { skills: skills('trained', 'Stealth', 'Survival') }, { skills: skills('trained', 'Stealth') }],
        ['Eagle Knight Dedication', ['trained in Diplomacy and Society'], { skills: skills('trained', 'Diplomacy', 'Society') }, { skills: skills('trained', 'Society') }],
        ['Field Propagandist Dedication', ['trained in Deception and Diplomacy'], { skills: skills('trained', 'Deception', 'Diplomacy') }, { skills: skills('trained', 'Deception') }],
        ['Guerrilla / Scout Dedication', ['trained in Stealth and Survival'], { skills: skills('trained', 'Stealth', 'Survival') }, { skills: skills('trained', 'Survival') }],
        ['Half-Truths', ['expert in Deception and Diplomacy'], { skills: skills('expert', 'Deception', 'Diplomacy') }, { skills: { Deception: 'expert', Diplomacy: 'trained' } }],
        ['Rivethun Emissary', ['trained in Diplomacy and Religion'], { skills: skills('trained', 'Diplomacy', 'Religion') }, { skills: skills('trained', 'Religion') }],
        ['Rivethun Invoker', ['trained in Athletics and Religion'], { skills: skills('trained', 'Athletics', 'Religion') }, { skills: skills('trained', 'Athletics') }],
        ['Rivethun Involutionist', ['trained in Nature and Religion'], { skills: skills('trained', 'Nature', 'Religion') }, { skills: skills('trained', 'Nature') }],
        ['Ulfen Guard Dedication', ['member of the Ulfen Guard, trained in Athletics and Intimidation'], { skills: skills('trained', 'Athletics', 'Intimidation') }, { skills: skills('trained', 'Athletics') }],
        ['Tumbling Theft', ['expert in Acrobatics and Thievery'], { skills: skills('expert', 'Acrobatics', 'Thievery') }, { skills: skills('expert', 'Acrobatics') }],
        ['Tumbling Diversion', ['expert in Acrobatics and Deception'], { skills: skills('expert', 'Acrobatics', 'Deception') }, { skills: skills('expert', 'Deception') }],
        ['Threatening Pursuit', ['expert in Intimidation and Stealth'], { skills: skills('expert', 'Intimidation', 'Stealth') }, { skills: skills('expert', 'Stealth') }],
        ['Terrain Ghost', ['master in Stealth and Survival'], { skills: skills('master', 'Stealth', 'Survival') }, { skills: { Stealth: 'master', Survival: 'expert' } }],
        ['Prophet of Kalistrade Dedication', ['trained in Mercantile Lore and Society'], { skills: skills('trained', 'Mercantile Lore', 'Society') }, { skills: skills('trained', 'Society') }],
        ['Farabellus Flip', ['trained in Acrobatics and medium armor'],
            { skills: skills('trained', 'Acrobatics'), armor: [{ category: 'medium', proficiency: 'trained' }] },
            { skills: skills('trained', 'Acrobatics'), armor: [{ category: 'light', proficiency: 'trained' }] }],
        ["Master's Counterspell", ['master in spell attack rolls and spell DCs'], { spell: 'master' }, { spell: 'expert' }],
        ['Doublespeak', ['master at Deception'], { skills: skills('master', 'Deception') }, { skills: skills('expert', 'Deception') }],
        ['Shadow Self', ['legendary Stealth'], { skills: skills('legendary', 'Stealth') }, { skills: skills('master', 'Stealth') }],
        ['One-Inch Punch', ['expert strikes'], { weapons: [{ category: 'unarmed', proficiency: 'expert' }] }, { weapons: [{ category: 'unarmed', proficiency: 'trained' }] }],
        ['Cut them Down', ['master proficiency in a weapon'], { weapons: [{ category: 'martial', proficiency: 'master' }] }, { weapons: [{ category: 'martial', proficiency: 'expert' }] }],
        ['Autonomous Arms', ['expert proficiency in a spear or polearm'], { weapons: [{ category: 'martial', proficiency: 'expert' }] }, { weapons: [{ category: 'martial', proficiency: 'trained' }] }],
        ['Whirlwind Stance', ['expert proficiency in your staff'], { weapons: [{ category: 'simple', proficiency: 'expert' }] }, { weapons: [{ category: 'simple', proficiency: 'trained' }] }],
    ];

    it.each(cases)('%s: satisfied', (_name, prereqs, ok) => {
        expect(check(prereqs, build(ok))).toBe(true);
    });

    it.each(cases)('%s: not satisfied when a term is missing', (_name, prereqs, _ok, bad) => {
        expect(check(prereqs, build(bad))).toBe(false);
    });

    it('Jalmeri Heavenseeker: the narrative "trained with a champion" branch does not block the feat', () => {
        const prereq = ["student of perfection dedication, or you've trained with a champion of the challenge of sky and heaven"];
        expect(check(prereq, build({}))).toBe(true);
    });

    it('Feeling Your Oats: dedication alternatives plus a rank clause after the comma', () => {
        const prereq = ['Celebrity Dedication or Dandy Dedication, trained in Deception'];
        const withSkill = build({ skills: skills('trained', 'Deception') });
        expect(check(prereq, withSkill)).toBe(false);
        const withBoth = { ...withSkill, feats: [{ featId: 'celebrity-dedication', level: 2, source: 'class' as const }] };
        expect(check(prereq, withBoth)).toBe(true);
    });

    it('treats "or" as alternatives across skill, Lore, Perception and save terms', () => {
        expect(check(['expert in Crafting or Cooking Lore'], build({ skills: skills('expert', 'Cooking Lore') }))).toBe(true);
        expect(check(['expert in Crafting or Cooking Lore'], build({ skills: skills('trained', 'Cooking Lore') }))).toBe(false);
        expect(check(['expert in Perception and Stealth'], build({ perception: 'expert', skills: skills('expert', 'Stealth') }))).toBe(true);
        expect(check(['expert in Perception and Stealth'], build({ skills: skills('expert', 'Stealth') }))).toBe(false);
        expect(check(['expert in Reflex saves'], build({ saves: { reflex: 'expert' } }))).toBe(true);
        expect(check(['expert in Reflex saves'], build({}))).toBe(false);
    });

    it('Scrollmaster Dedication: "expert in any Lore skill" accepts any named Lore at that rank', () => {
        const prereq = ['expert in any Lore skill'];
        expect(check(prereq, build({ skills: skills('expert', 'Cooking Lore') }))).toBe(true);
        expect(check(prereq, build({ skills: { 'Lore: Cooking': 'master' } }))).toBe(true);
        expect(check(prereq, build({ skills: skills('trained', 'Cooking Lore') }))).toBe(false);
        expect(check(prereq, build({ skills: skills('expert', 'Arcana') }))).toBe(false);
        expect(check(prereq, build({}))).toBe(false);
        expect(check(['trained in a Lore'], build({ skills: skills('trained', 'Warfare Lore') }))).toBe(true);
        expect(check(['expert in Crafting or any Lore'], build({ skills: skills('expert', 'Sailing Lore') }))).toBe(true);
    });

    it('Efficient Explorer / Ambush Tactics: "trained in Lore about a specific terrain" accepts any trained terrain Lore', () => {
        const prereq = ['trained in Lore about a specific terrain'];
        // Scout background (and Additional Lore, Terrain Expertise...) store the terrain Lore as "<Terrain> Lore"
        expect(check(prereq, build({ skills: skills('trained', 'Plains Lore') }))).toBe(true);
        expect(check(prereq, build({ skills: skills('expert', 'Plains Lore') }))).toBe(true);
        expect(check(prereq, build({ skills: { 'Lore: Forest': 'trained' } }))).toBe(true);
        expect(check(prereq, build({ skills: skills('trained', 'Underground Lore') }))).toBe(true);
        expect(check(prereq, build({ skills: skills('trained', 'One Terrain Lore') }))).toBe(true);
        expect(check(prereq, build({}))).toBe(false);
        expect(check(prereq, build({ skills: { 'Plains Lore': 'untrained' } }))).toBe(false);
        expect(check(prereq, build({ skills: skills('trained', 'Warfare Lore') }))).toBe(false);
        expect(check(prereq, build({ skills: skills('trained', 'Survival') }))).toBe(false);
        expect(check(['expert in Lore about a specific terrain'], build({ skills: skills('trained', 'Plains Lore') }))).toBe(false);
        expect(check(['trained in Lore skill associated with that terrain'], build({ skills: skills('trained', 'Swamp Lore') }))).toBe(true);
        for (const id of ['efficient-explorer', 'ambush-tactics']) {
            const feat = getFeatById(id)!;
            const result = checkPrerequisites(feat, build({}));
            expect(result.met, id).toBe(false);
            expect(result.unmet).toEqual(['trained in Lore about a specific terrain']);
            expect(checkPrerequisites(feat, build({ skills: skills('trained', 'Plains Lore') })).met, id).toBe(true);
            expect(checkPrerequisites(feat, build({ skills: skills('trained', 'Warfare Lore') })).met, id).toBe(false);
        }
    });

    it('keeps Versatile Performance working; unsupported phrases become non-blocking warnings (Lotto 3)', () => {
        const vp = { ...build({ skills: skills('trained', 'Performance') }), feats: [{ featId: 'versatile-performance', level: 1, source: 'class' as const }] };
        expect(check(['trained in Deception or Diplomacy'], vp)).toBe(true);
        expect(check(['trained in Deception and Diplomacy'], vp)).toBe(true);
        // Lotto 3 (user decision): unrecognized prerequisites no longer block, they warn
        expect(check(['expert with at least one type of firearm'], build({}))).toBe(true);
        expect(check(['trained by a Hellknight Order'], build({}))).toBe(true);
        expect(checkPrerequisites({ level: 1, prerequisites: ['trained by a Hellknight Order'] }, build({})).warnings).toEqual(['trained by a Hellknight Order']);
    });
});

describe('Multifarious Muse muse prerequisite', () => {
    const bardicLore = getFeatById('bardic-lore')!;
    const multifarious = (muse: string): Character => ({
        ...human(),
        level: 2,
        feats: [{ featId: 'multifarious-muse', level: 2, source: 'class', choices: [muse] }],
    });

    it('treats the chosen muse as a muse of the Bard', () => {
        expect(checkPrerequisites(bardicLore, multifarious('enigma'))).toEqual({ met: true, reasons: [] });
        expect(checkPrerequisites(bardicLore, multifarious('maestro')).met).toBe(false);
    });

    it('also resolves the Foundry _id and the muse choiceMap flag', () => {
        const character: Character = {
            ...human(), level: 2,
            feats: [{ featId: 'a898miJnjgD93ZsX', level: 2, source: 'class', choiceMap: { muse: 'Enigma' } }],
        };
        expect(checkPrerequisites(bardicLore, character).met).toBe(true);
    });
});

describe('alternatives between feats ("Courtly Graces or Streetwise")', () => {
    const feat = (featId: string) => ({ featId, level: 2, source: 'class' as const });
    const withFeats = (feats: string[], society: 'trained' | 'expert' = 'expert'): Character => ({
        ...createEmptyCharacter(), level: 2,
        skills: [{ name: 'Society', proficiency: society, ability: 'int' }] as Character['skills'],
        feats: feats.map(feat),
    });
    const leverage = getFeatById('leverage-connections')!;

    it('Leverage Connections has the two prerequisites we parse', () => {
        expect(leverage.prerequisites).toEqual(['expert in Society', 'Courtly Graces or Streetwise']);
    });

    it('is available (no verify warning) with both feats, or with only one of them', () => {
        for (const feats of [['courtly-graces', 'streetwise'], ['courtly-graces'], ['streetwise']]) {
            const result = checkPrerequisites(leverage, withFeats(feats));
            expect(result.met, feats.join()).toBe(true);
            expect(result.warnings, feats.join()).toBeUndefined();
        }
    });

    it('matches the Foundry _id too', () => {
        const rawId = getFeatById('streetwise')!.rawId!;
        const result = checkPrerequisites(leverage, withFeats([rawId]));
        expect(result.met).toBe(true);
        expect(result.warnings).toBeUndefined();
    });

    it('is not satisfied without either feat, with a clear reason and no verify warning', () => {
        const result = checkPrerequisites(leverage, withFeats([]));
        expect(result.met).toBe(false);
        expect(result.reasons.join(' ')).toContain('Courtly Graces or Streetwise');
        expect(result.unmet).toEqual(['Courtly Graces or Streetwise']);
        expect(result.warnings).toBeUndefined();
    });

    it('still needs expert in Society even with the feats', () => {
        const result = checkPrerequisites(leverage, withFeats(['courtly-graces', 'streetwise'], 'trained'));
        expect(result.met).toBe(false);
        expect(result.unmet).toEqual(['expert in Society']);
    });

    it('supports "A, B, or C" lists and a shared trailing "Dedication"', () => {
        const check = (prereq: string, feats: string[]) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, withFeats(feats));
        expect(check('Dueling Riposte, Mirror Shield, or Twin Riposte', ['twin-riposte']).met).toBe(true);
        expect(check('Dueling Riposte, Mirror Shield, or Twin Riposte', ['reach-spell']).met).toBe(false);
        expect(check('Acrobat or Dandy Dedication', ['dandy-dedication']).met).toBe(true);
        expect(check('Acrobat or Dandy Dedication', ['dandy-dedication']).warnings).toBeUndefined();
        expect(check('Acrobat or Dandy Dedication', []).met).toBe(false);
    });

    it('an owned feat satisfies the alternatives even if another option is not a feat; otherwise it stays a non-blocking warning', () => {
        const check = (prereq: string, feats: string[]) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, withFeats(feats));
        expect(check('Acute Scent or scent', ['acute-scent'])).toEqual({ met: true, reasons: [] });
        const unknown = check('Acute Scent or scent', []);
        expect(unknown.met).toBe(true);
        expect(unknown.warnings).toEqual(['Acute Scent or scent']);
    });
});

describe('Dueling Dance (Swashbuckler): Extravagant Parry or Dueling Parry', () => {
    const dance = getFeatById('dueling-dance-swashbuckler')!;
    const withFeats = (feats: string[]): Character => ({
        ...createEmptyCharacter(), level: 10,
        feats: feats.map(featId => ({ featId, level: 2, source: 'class' as const })),
    });

    it('is met by Extravagant Parry', () => {
        expect(checkPrerequisites(dance, withFeats(['extravagant-parry'])).met).toBe(true);
    });

    it('is met by the Fighter feat Dueling Parry, by slug or Foundry _id', () => {
        expect(checkPrerequisites(dance, withFeats(['dueling-parry'])).met).toBe(true);
        expect(checkPrerequisites(dance, withFeats([getFeatById('dueling-parry')!.rawId!])).met).toBe(true);
    });

    it('is missing without either, and names both options', () => {
        const result = checkPrerequisites(dance, withFeats(['reach-spell']));
        expect(result.met).toBe(false);
        expect(result.unmet).toEqual(['Extravagant Parry or Dueling Parry']);
    });
});

describe('feat alternatives that name a derived state stay warnings', () => {
    it('"animal companion or familiar" is not decided by the feats of the same name', () => {
        const result = checkPrerequisites({ level: 1, prerequisites: ['animal companion or familiar'] }, { ...createEmptyCharacter(), level: 4 });
        expect(result.met).toBe(true);
        expect(result.warnings).toEqual(['animal companion or familiar']);
    });
});
