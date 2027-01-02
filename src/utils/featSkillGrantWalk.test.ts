import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getBackgrounds, getFeats, getHeritages } from '../data/pf2e-loader';
import { getFeatSkillGrantByName, getFeatSkillGrantNames, getHeritageSkillGrantByName } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import { getCuratedGrantChoices } from './dedicationAnalyzer';
import { walkSkillGrant, canonicalSkillName } from './featSkillGrantWalk';
import { getFeatPlanChoices } from './featPlanChoices';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getOracleMysteryFeatures } from './archetypeChoiceOptions';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';

function make(level: number, cls: string, feats: Character['feats'], over: Partial<Character> = {}): Character {
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    return { ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classId(cls), level, feats, ...over } as Character;
}
const dedication = (name: string, choices?: string[], level = 2) =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: 'class', slotType: 'archetype', choices }) as never;
const withRank = (c: Character, name: string, proficiency: 'trained' | 'expert'): Character => ({
    ...c,
    skills: c.skills.some(s => s.name === name)
        ? c.skills.map(s => (s.name === name ? { ...s, proficiency } : s))
        : [...c.skills, { name, ability: 'int', proficiency }],
}) as Character;

describe('curated skill grant table', () => {
    it('every entry resolves to a real feat or heritage', () => {
        const names = new Set(getFeats().map(f => f.name.toLowerCase()));
        const heritageNames = new Set(getHeritages().map(h => h.name.toLowerCase()));
        expect(getFeatSkillGrantNames().filter(n => !names.has(n))).toEqual([]);
        for (const h of ['lorekeeper shisk', 'born of item', 'tsukumogami poppet', 'old-blood vishkanya']) {
            expect(heritageNames.has(h), h).toBe(true);
            expect(getHeritageSkillGrantByName(h)).toBeDefined();
        }
    });

    it('canonicalSkillName handles ids, names and Lore', () => {
        expect(canonicalSkillName('acrobatics')).toBe('Acrobatics');
        expect(canonicalSkillName('warfare', 'lore')).toBe('Warfare Lore');
        expect(canonicalSkillName('Spirit Lore')).toBe('Spirit Lore');
    });

    it('lookup is case-insensitive and unknown names have no grant', () => {
        expect(getFeatSkillGrantByName('BUTTERFLY BLADE DEDICATION')).toBeDefined();
        expect(getFeatSkillGrantByName('Power Attack')).toBeUndefined();
        expect(getFeatSkillGrantByName(undefined)).toBeUndefined();
    });
});

describe('dedications that grant skills only in text (9.1)', () => {
    it('Butterfly Blade: trained in Deception and Stealth, expert where already trained', () => {
        const out = recalculateCharacter(make(2, 'Wizard', [dedication('Butterfly Blade Dedication')]));
        expect(rank(out, 'Deception')).toBe('trained');
        expect(rank(out, 'Stealth')).toBe('trained');
        const rogue = recalculateCharacter(make(2, 'Rogue', [dedication('Butterfly Blade Dedication')]));
        expect(rank(rogue, 'Stealth')).toBe('expert');
    });

    it('Kitharodian Actor: Society and Theater Lore', () => {
        const out = recalculateCharacter(make(2, 'Fighter', [dedication('Kitharodian Actor Dedication')]));
        expect(rank(out, 'Society')).toBe('trained');
        expect(rank(out, 'Theater Lore')).toBe('trained');
    });

    it('builder invariant: ignored above the current level, kept on the character', () => {
        const feats = [dedication('Butterfly Blade Dedication', undefined, 4)];
        const low = recalculateCharacter(make(3, 'Wizard', feats));
        expect(rank(low, 'Deception')).toBe('untrained');
        expect(low.feats).toHaveLength(1);
        expect(rank(recalculateCharacter(make(4, 'Wizard', feats)), 'Deception')).toBe('trained');
    });

    it('Edgewatch Detective offers Society/Thievery while one is untrained, any skill once both are trained', () => {
        const wizard = recalculateCharacter(make(2, 'Wizard', []));
        const edgewatch = feat('Edgewatch Detective Dedication');
        const choices = getCuratedGrantChoices(edgewatch, wizard)!;
        expect(choices).toHaveLength(1);
        expect(choices[0].options?.map(o => o.value)).toEqual(expect.arrayContaining(['Society']));

        const oneTrained = withRank(wizard, 'Thievery', 'trained');
        expect(getCuratedGrantChoices(edgewatch, oneTrained)![0].options?.map(o => o.value)).toEqual(['Society']);

        const picked = recalculateCharacter(make(2, 'Wizard', [dedication('Edgewatch Detective Dedication', ['Thievery'])]));
        expect(rank(picked, 'Thievery')).toBe('trained');

        const both = withRank(withRank(wizard, 'Society', 'trained'), 'Thievery', 'trained');
        // any skill the character is not already trained in (a pick of a trained skill would raise nothing)
        const any = getCuratedGrantChoices(edgewatch, both)![0].options!.map(o => o.value);
        expect(any).toContain('Survival');
        expect(any).not.toContain('Society');
        expect(any).not.toContain('Thievery');
    });

    it('Gladiator: Lore trained; the extra Lore pick exists only when already trained', () => {
        const fighter = recalculateCharacter(make(2, 'Fighter', []));
        expect(getCuratedGrantChoices(feat('Gladiator Dedication'), fighter)).toHaveLength(0);
        const out = recalculateCharacter(make(2, 'Fighter', [dedication('Gladiator Dedication')]));
        expect(rank(out, 'Gladiatorial Lore')).toBe('trained');

        const picks = getCuratedGrantChoices(feat('Gladiator Dedication'), withRank(fighter, 'Gladiatorial Lore', 'trained'))!;
        expect(picks).toHaveLength(1);
        expect(picks[0].type).toBe('text');
    });

    it('Undead Slayer: two Lore picks; Golden League Xun: expert in two listed skills', () => {
        const out = recalculateCharacter(make(2, 'Wizard', [dedication('Undead Slayer Dedication', ['Vampire', 'Ghost Lore'])]));
        expect(rank(out, 'Vampire Lore')).toBe('trained');
        expect(rank(out, 'Ghost Lore')).toBe('trained');

        const xun = recalculateCharacter(make(8, 'Wizard', [dedication('Golden League Xun Dedication', ['Athletics', 'Stealth'], 8)]));
        expect(rank(xun, 'Athletics')).toBe('expert');
        expect(rank(xun, 'Stealth')).toBe('expert');
    });

    it('Rose Warden: the expert pick (Deception or Stealth) exists only when Deception is already trained', () => {
        const wizard = recalculateCharacter(make(2, 'Wizard', []));
        expect(getCuratedGrantChoices(feat('Rose Warden Dedication'), wizard)).toHaveLength(0);
        const trainedDeception = withRank(wizard, 'Deception', 'trained');
        const slots = getCuratedGrantChoices(feat('Rose Warden Dedication'), trainedDeception)!;
        expect(slots[0].options?.map(o => o.value)).toEqual(['Deception', 'Stealth']);
        const grant = getFeatSkillGrantByName('Rose Warden Dedication')!;
        const ctx = { level: 2, rankOf: (n: string) => (n === 'Deception' ? 1 : 0), trainedSkills: () => ['Deception'], picks: ['Stealth'] };
        expect(walkSkillGrant(grant, ctx).ops).toContainEqual({ skill: 'Stealth', rank: 2 });
        // untrained Deception: just trained, no pick
        expect(walkSkillGrant(grant, { ...ctx, rankOf: () => 0 })).toEqual({ slots: [], ops: [{ skill: 'Deception', rank: 1 }] });
    });

    it('Hedge Mage: the chosen skill is trained, expert when already trained', () => {
        const w = recalculateCharacter(make(2, 'Wizard', [dedication('Hedge Mage Dedication', ['Arcana'])]));
        expect(rank(w, 'Arcana')).toBe('expert');
        const f = recalculateCharacter(make(2, 'Fighter', [dedication('Hedge Mage Dedication', ['Arcana'])]));
        expect(rank(f, 'Arcana')).toBe('trained');
    });

    it('both slug and Foundry _id of the stored featId resolve the grant', () => {
        const f = feat('Butterfly Blade Dedication');
        for (const featId of [f.id, f.rawId!]) {
            const out = recalculateCharacter(make(2, 'Wizard', [{ featId, level: 2, source: 'class' } as never]));
            expect(rank(out, 'Deception')).toBe('trained');
        }
    });
});

describe('ancestry feats and heritages (9.2)', () => {
    const human = () => ancestries.find(a => a.name === 'Human')!.id;

    it('Old Soul: two skills of choice', () => {
        const out = recalculateCharacter(make(1, 'Wizard', [
            { featId: feat('Old Soul').rawId!, level: 1, source: 'ancestry', choices: ['Medicine', 'Crafting'] } as never,
        ]));
        expect(rank(out, 'Medicine')).toBe('trained');
        expect(rank(out, 'Crafting')).toBe('trained');
    });

    it('Shisk Lore: Shisk Lore plus three Lore picks', () => {
        const out = recalculateCharacter(make(1, 'Wizard', [
            { featId: feat('Shisk Lore').rawId!, level: 1, source: 'ancestry', choices: ['Library', 'Dragon', 'Law'] } as never,
        ]));
        for (const lore of ['Shisk Lore', 'Library Lore', 'Dragon Lore', 'Law Lore']) expect(rank(out, lore), lore).toBe('trained');
    });

    it('Avowed Insight and Natural Performer', () => {
        const out = recalculateCharacter(make(1, 'Fighter', [
            { featId: feat('Avowed Insight').rawId!, level: 1, source: 'ancestry', choices: ['Fey'] } as never,
            { featId: feat('Natural Performer').rawId!, level: 1, source: 'ancestry' } as never,
        ]));
        expect(rank(out, 'Fey Lore')).toBe('trained');
        expect(rank(out, 'Performance')).toBe('trained');
    });

    it('Lorekeeper Shisk heritage: Lore + Int/Wis skill, both expert from level 5', () => {
        const heritage = getHeritages().find(h => h.name === 'Lorekeeper Shisk')!;
        const base = { heritageId: heritage.id, heritageGrantPicks: ['Archives', 'Society'], ancestryId: human() };
        const l1 = recalculateCharacter(make(1, 'Fighter', [], base));
        expect(rank(l1, 'Archives Lore')).toBe('trained');
        expect(rank(l1, 'Society')).toBe('trained');
        const l5 = recalculateCharacter(make(5, 'Fighter', [], base));
        expect(rank(l5, 'Archives Lore')).toBe('expert');
        expect(rank(l5, 'Society')).toBe('expert');
        expect(rank(recalculateCharacter(make(1, 'Fighter', [], { heritageId: heritage.id })), 'Society')).toBe('untrained');
    });

    it('Old-Blood Vishkanya: Society, or a free skill when already trained', () => {
        const grant = getHeritageSkillGrantByName('Old-Blood Vishkanya')!;
        const untrained = walkSkillGrant(grant, { level: 1, rankOf: () => 0, trainedSkills: () => [] });
        expect(untrained.slots).toHaveLength(0);
        expect(untrained.ops).toEqual([{ skill: 'Society', rank: 1 }]);
        const trained = walkSkillGrant(grant, { level: 1, rankOf: n => (n === 'Society' ? 1 : 0), trainedSkills: () => ['Society'], picks: ['Stealth'] });
        expect(trained.slots).toHaveLength(1);
        expect(trained.ops.map(o => o.skill)).toContain('Stealth');
    });
});

describe('class feats (9.3)', () => {
    it('Underworld Investigator trains Underworld Lore', () => {
        const out = recalculateCharacter(make(1, 'Investigator', [
            { featId: feat('Underworld Investigator').rawId!, level: 1, source: 'class' } as never,
        ]));
        expect(rank(out, 'Underworld Lore')).toBe('trained');
    });

    it('Viking Dedication grants Sailing Lore and Warfare Lore; Occult Evolution a free skill', () => {
        const out = recalculateCharacter(make(4, 'Fighter', [dedication('Viking Dedication')]));
        expect(rank(out, 'Sailing Lore')).toBe('expert');
        expect(rank(out, 'Warfare Lore')).toBe('expert');
        const evo = [{ featId: feat('Occult Evolution').rawId!, level: 4, source: 'class', choices: ['Nature'] } as never];
        expect(rank(recalculateCharacter(make(4, 'Sorcerer', evo)), 'Nature')).toBe('trained');
    });

    it('Dual Studies: your skill is trained, expert at 7; the eidolon pick is not applied', () => {
        const feats = [{ featId: feat('Dual Studies').rawId!, level: 1, source: 'class', choices: ['Nature', 'Medicine'] } as never];
        const l1 = recalculateCharacter(make(1, 'Summoner', feats));
        expect(rank(l1, 'Nature')).toBe('trained');
        expect(rank(l1, 'Medicine')).toBe('untrained');
        expect(rank(recalculateCharacter(make(7, 'Summoner', feats)), 'Nature')).toBe('expert');
    });

    it('Esoteric Lore: trained at 1, expert 3, master 7, legendary 15 (Charisma)', () => {
        const at = (lvl: number) => recalculateCharacter(make(lvl, 'Thaumaturge', []));
        expect(rank(at(1), 'Esoteric Lore')).toBe('trained');
        expect(rank(at(3), 'Esoteric Lore')).toBe('expert');
        expect(rank(at(7), 'Esoteric Lore')).toBe('master');
        expect(rank(at(15), 'Esoteric Lore')).toBe('legendary');
        expect(at(3).skills.find(s => s.name === 'Esoteric Lore')!.ability).toBe('cha');
    });

    it('Assurance marks the chosen skill; Additional Lore is trained, expert 3, master 7, legendary 15', () => {
        const feats = [
            { featId: feat('Assurance').rawId!, level: 1, source: 'general', choices: ['Athletics'] } as never,
            { featId: feat('Additional Lore').rawId!, level: 1, source: 'general', choices: ['Warfare'] } as never,
        ];
        const out = recalculateCharacter(make(3, 'Fighter', feats));
        expect(out.skills.find(s => s.name === 'Athletics')!.assuranceRanks).toBe(1);
        expect(rank(out, 'Warfare Lore')).toBe('expert');
        expect(rank(recalculateCharacter(make(1, 'Fighter', feats)), 'Warfare Lore')).toBe('trained');
        expect(rank(recalculateCharacter(make(7, 'Fighter', feats)), 'Warfare Lore')).toBe('master');
        expect(rank(recalculateCharacter(make(15, 'Fighter', feats)), 'Warfare Lore')).toBe('legendary');
    });
});

describe('dedications with "X or Y; if already trained in both, a skill of your choice" (Monk, Fighter, Battle Harbinger, Captain)', () => {
    const labels = { language: 'en' as const, t: (k: string) => k, getName: (e: { name: string }) => e.name };
    const background = (name: string) => getBackgrounds().find(b => b.name === name)!.id;
    /** Slots of the feat entry at index 0 (the extra "skill of your choice" has the id feat-0-grantPick_0) */
    const planSlots = (c: Character) => getFeatPlanChoices(c, labels).filter(s => s.parentId === 'feat-0').map(s => s.id);
    const EXTRA = 'feat-0-grantPick_0';
    const trainedSet = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name);

    it('whenAll/atLeast mean "every listed skill is already at that rank": the extra pick needs BOTH skills trained', () => {
        const grant = getFeatSkillGrantByName('Monk Dedication')!;
        const at = (trained: string[]) => walkSkillGrant(grant, { level: 2, rankOf: n => (trained.includes(n) ? 1 : 0), trainedSkills: () => trained, picks: ['Stealth'] });
        expect(at([]).slots).toHaveLength(0);
        expect(at(['Acrobatics']).slots).toHaveLength(0);
        expect(at(['Athletics']).slots).toHaveLength(0);
        const both = at(['Acrobatics', 'Athletics']);
        expect(both.slots).toHaveLength(1);
        expect(both.ops).toEqual([{ skill: 'Stealth', rank: 1 }]);
        // Captain: Diplomacy / Intimidation
        const captain = getFeatSkillGrantByName('Captain Dedication')!;
        const cap = (trained: string[]) => walkSkillGrant(captain, { level: 2, rankOf: n => (trained.includes(n) ? 1 : 0), trainedSkills: () => trained, picks: ['Stealth'] });
        expect(cap(['Diplomacy']).slots).toHaveLength(0);
        expect(cap(['Diplomacy', 'Intimidation']).slots).toHaveLength(1);
    });

    for (const name of ['Monk Dedication', 'Fighter Dedication', 'Battle Harbinger Dedication']) {
        it(`${name}: la risposta sostitutiva riempie le posizioni vuote e sopravvive ai salvataggi precedenti`, () => {
            const cleric = name === 'Battle Harbinger Dedication';
            const base = recalculateCharacter(cleric
                ? make(2, 'Cleric', [], { classSpecializationId: 'doctrine_battle_creed', deityId: 'deity-pharasma',
                    manualSkillTraining: ['Acrobatics', 'Athletics'] })
                : make(4, 'Barbarian', [dedication(name, ['str'])], { backgroundId: background('Acrobat') }));
            const index = base.feats.findIndex(f => [feat(name).rawId, feat(name).id].includes(f.featId));
            const pick = (c: Character) => getFeatPlanChoices(c, labels, index).find(s => s.id.endsWith('-grantPick_0'))!;
            const slot = pick(base);
            expect(slot.options.map(o => o.value)).toContain('Stealth');
            const chosen = recalculateCharacter(slot.select(base, 'Stealth'));
            const expected = [cleric ? '' : 'str', '', 'Stealth'];
            const saved = JSON.parse(JSON.stringify(chosen));
            expect.soft(saved.feats[index].choices).toEqual(expected);
            expect(rank(chosen, 'Stealth')).toBe('trained');
            saved.feats[index].choices = [cleric ? null : 'str', null, 'Stealth'];
            const opened = prepareStoredCharacter(saved);
            for (const c of [opened, prepareStoredCharacter(JSON.parse(JSON.stringify(opened)))]) {
                expect(c.feats[index].choices).toEqual(expected);
                expect(pick(c).value).toBe('Stealth');
                expect(rank(c, 'Stealth')).toBe('trained');
                expect(c.feats[index].choiceMap).toEqual(chosen.feats[index].choiceMap);
            }
        });

        it(`${name}: extra skill slot only when Acrobatics and Athletics are both already trained`, () => {
            const entry = (choices: string[]) => [dedication(name, choices)] as Character['feats'];
            const choicesFor = (skill: string, extra?: string[]) => (name === 'Battle Harbinger Dedication' ? [skill, ...(extra ?? [])] : ['str', skill, ...(extra ?? [])]);
            // none trained
            const none = recalculateCharacter(make(4, 'Wizard', []));
            expect(planSlots({ ...none, feats: entry(choicesFor('acrobatics')) })).not.toContain(EXTRA);
            // only Acrobatics (Acrobat background): still the normal Acrobatics/Athletics pick, no extra, even after picking Athletics
            const one = recalculateCharacter(make(4, 'Wizard', [], { backgroundId: background('Acrobat') }));
            expect(trainedSet(one)).toContain('Acrobatics');
            expect(trainedSet(one)).not.toContain('Athletics');
            expect(planSlots({ ...one, feats: entry(choicesFor('athletics')) })).not.toContain(EXTRA);
            expect(rank(recalculateCharacter({ ...one, feats: entry(choicesFor('athletics')) }), 'Athletics')).toBe('trained');
            // both trained (Barbarian: Athletics; Acrobat background: Acrobatics)
            const both = recalculateCharacter(make(4, 'Barbarian', [], { backgroundId: background('Acrobat') }));
            expect(trainedSet(both)).toEqual(expect.arrayContaining(['Acrobatics', 'Athletics']));
            expect(planSlots({ ...both, feats: entry(choicesFor('acrobatics')) })).toContain(EXTRA);
            expect(rank(both, 'Stealth')).toBe('untrained');
            const picked = recalculateCharacter({ ...both, feats: entry(choicesFor('acrobatics', ['Stealth'])) });
            expect(rank(picked, 'Stealth')).toBe('trained');
        });
    }

    it('Monk Dedication: the Acrobatics/Athletics pick still applies through the generic reader', () => {
        const wizard = recalculateCharacter(make(4, 'Wizard', []));
        const out = recalculateCharacter({ ...wizard, feats: [dedication('Monk Dedication', ['str', 'athletics'])] });
        expect(rank(out, 'Athletics')).toBe('trained');
        expect(rank(out, 'Acrobatics')).toBe('untrained');
    });

    it('Captain Dedication: extra slot only with Diplomacy and Intimidation both trained (Rivethun Emissary + Blackjacket first)', () => {
        const prior = [dedication('Rivethun Emissary Dedication', undefined, 2), dedication('Blackjacket Dedication', undefined, 2)];
        const captain = (choices: string[]) => dedication('Captain Dedication', choices, 4);
        const cs = (skill: string, extra?: string) => [skill, 'Compendium.pf2e.feats-srd.Item.Group Coercion', ...(extra ? [extra] : [])];
        const plan = (feats: Character['feats']) => {
            const c = recalculateCharacter(make(4, 'Wizard', feats));
            return getFeatPlanChoices(c, labels).filter(s => s.parentId === `feat-${feats.length - 1}`).map(s => s.id);
        };
        const slot = (n: number) => `feat-${n}-grantPick_0`;
        // nothing trained in either
        expect(plan([captain(cs('diplomacy'))])).not.toContain(slot(0));
        // Diplomacy only (Rivethun Emissary): no extra
        expect(plan([prior[0], captain(cs('intimidation'))])).not.toContain(slot(1));
        // both trained
        expect(plan([...prior, captain(cs('diplomacy'))])).toContain(slot(2));
        const out = recalculateCharacter(make(4, 'Wizard', [...prior, captain(cs('diplomacy', 'Stealth'))]));
        expect(rank(out, 'Stealth')).toBe('trained');
        // one trained: the normal pick still trains the chosen skill
        const single = recalculateCharacter(make(4, 'Wizard', [prior[0], captain(cs('intimidation'))]));
        expect(rank(single, 'Intimidation')).toBe('trained');
    });
});

describe('a replacement with nothing left to pick is no box', () => {
    const boxes = (name: string, level: number, known: string[], skillIncreases: Record<number, string>, lore?: string) => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Rogue')!.id, level,
            manualSkillTraining: known, skillIncreases,
            feats: [
                ...(lore ? [{ featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill', choices: [lore] }] : []),
                { featId: getFeats().find(f => f.name === name)!.rawId!, level, source: 'class', slotType: 'class' },
            ],
        } as unknown as Character);
        return getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }).filter(b => b.parentId === `feat-${lore ? 1 : 0}`);
    };

    it('Stellar Dancer: already expert in Performance, Nature and Fey Lore trained', () => {
        expect(boxes('Stellar Dancer Dedication', 4, ['Performance', 'Nature'], { 3: 'Performance' }, 'Fey Lore')).toEqual([]);
    });

    it('Rose Warden: no box when both are expert, a box while one is not', () => {
        expect(boxes('Rose Warden Dedication', 8, ['Deception', 'Stealth'], { 3: 'Deception', 5: 'Stealth' })).toEqual([]);
        expect(boxes('Rose Warden Dedication', 4, ['Deception', 'Stealth'], { 3: 'Deception' })).toHaveLength(1);
    });
});

// Legal only if the GM lifts the two-feats restriction (GM Core, free archetype). Psychic has no curated grant
describe('two Dedications of one level that name the same skill', () => {
    it.each([['Psychic Dedication', 'Harrower Dedication'], ['Harrower Dedication', 'Psychic Dedication']])('%s then %s: one replacement, not two', (first, second) => {
        const entry = (name: string, slotType: 'class' | 'archetype') => ({ featId: getFeats().find(f => f.name === name)!.rawId!, level: 2, source: slotType === 'class' ? 'class' : 'bonus', slotType });
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Fighter')!.id, level: 2,
            variantRules: { freeArchetype: true }, feats: [entry(first, 'class'), entry(second, 'archetype')],
        } as unknown as Character);
        const boxes = getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }).filter(b => /grantPick_|conditionalSkill_/.test(b.id));
        expect(boxes).toHaveLength(1);
        // On the sheet: Occultism and one replacement for the two feats
        const filled = recalculateCharacter(boxes[0].select(c, 'Arcana'));
        expect(filled.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name).sort()).toEqual(['Arcana', 'Fortune-Telling Lore', 'Occultism']);
    });
});

describe('Oracle Dedication: the mystery saved under the prefixed key alone', () => {
    it('is read', () => {
        const feat = getFeats().find(f => f.name === 'Oracle Dedication')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Fighter')!.id, level: 2,
            feats: [{
                featId: feat.rawId!, level: 2, source: 'class', slotType: 'class',
                choiceMap: { [`${feat.id}_mystery_0`]: getOracleMysteryFeatures().find(o => o.slug === 'battle')!.id },
            }],
        } as unknown as Character);
        expect(c.skills.find(s => s.name === 'Athletics')?.proficiency).toBe('trained');
    });
});

describe('two divine skills (Shelyn): «already trained» is judged before the feat', () => {
    it('a deity skill taken as the replacement for Religion does not turn the deity pick into a second free one', () => {
        const { ops } = walkSkillGrant(getFeatSkillGrantByName('cleric dedication')!, {
            level: 4, rankOf: n => (n === 'Religion' ? 2 : 0), trainedSkills: () => ['Religion'],
            deitySkills: ['Crafting', 'Performance'], resolveDynamic: () => undefined, picks: ['Crafting', 'Athletics'],
        });
        expect(ops.map(o => o.skill)).toContain('Crafting');
        expect(ops.map(o => o.skill)).not.toContain('Athletics');
    });
});
