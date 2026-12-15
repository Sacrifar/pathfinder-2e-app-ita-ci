import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';
const labels = { language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name } as never;

function make(level: number, cls: string, feats: Character['feats']): Character {
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    return { ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classId(cls), level, feats } as Character;
}
const entry = (name: string, choices?: string[], level = 1, source = 'ancestry') =>
    ({ featId: feat(name).rawId || feat(name).id, level, source, slotType: source, choices }) as never;

/** Pick slots of the feat entry at `entryIndex` */
const slotsOf = (character: Character, entryIndex: number) =>
    getFeatPlanChoices(character, labels).filter(p => p.parentId === `feat-${entryIndex}`);

describe('Lotto C punto 1: trained in X, or another skill if already trained', () => {
    const cases: Array<[string, string]> = [
        ['Bouncy Goblin', 'Acrobatics'],
        ['Adroit Manipulation', 'Thievery'],
        ['Innocuous', 'Deception'],
        ['Harmless Doll', 'Deception'],
        ['Round Ears', 'Deception'],
        ['Childlike Plant', 'Deception'],
    ];
    // "Already trained in X" is produced by a first copy of the same feat (it trains X), then the second copy carries the pick
    it.each(cases)('%s: not trained in %s -> trained, no pick; already trained -> a free pick that gets trained', (name, skill) => {
        const fresh = make(5, 'Fighter', [entry(name)]);
        expect(rank(recalculateCharacter({ ...fresh, feats: [] }), skill)).toBe('untrained');
        expect(rank(recalculateCharacter(fresh), skill)).toBe('trained');
        expect(slotsOf(fresh, 0)).toHaveLength(0);

        const twice = make(5, 'Fighter', [entry(name), entry(name, ['Survival'])]);
        const slots = slotsOf(twice, 1);
        expect(slots).toHaveLength(1);
        // (the free pick lists every skill, including the already trained one: picking it again is harmless, same as the other grantPick feats)
        expect(slots[0].options.map(o => o.value)).toContain('Survival');
        expect(rank(recalculateCharacter(twice), 'Survival')).toBe('trained');
        expect(rank(recalculateCharacter(make(5, 'Fighter', [entry(name, ['Survival'])])), 'Survival')).toBe('untrained'); // no pick when not already trained
    });

    it('the "another skill" list never offers a skill the pick would not raise', () => {
        const twice = make(5, 'Fighter', [entry('Bouncy Goblin'), entry('Bouncy Goblin')]);
        const trainedNow = recalculateCharacter(twice).skills.filter(s => s.proficiency !== 'untrained').map(s => s.name);
        expect(trainedNow).toContain('Acrobatics');
        const options = slotsOf(twice, 1)[0].options.map(o => o.value);
        expect(options).not.toContain('Acrobatics');
        for (const t of trainedNow.filter(n => !/lore/i.test(n))) expect(options).not.toContain(t);
        expect(options).toContain('Survival');

        // Hellknight Preferment (already expert in Intimidation): only trained, not yet expert skills
        const feats = [entry('Hellknight Preferment', undefined, 8, 'archetype'), entry('Hellknight Preferment', undefined, 8, 'archetype')];
        const hk = recalculateCharacter(make(8, 'Ranger', feats));
        const hkOptions = slotsOf(hk, 1)[0].options.map(o => o.value);
        const expertOrBetter = hk.skills.filter(s => s.proficiency !== 'untrained' && s.proficiency !== 'trained').map(s => s.name);
        expect(hkOptions).toContain('Survival');
        expect(hkOptions).not.toContain('Intimidation');
        for (const e of expertOrBetter) expect(hkOptions).not.toContain(e);
        for (const o of hkOptions) expect(hk.skills.find(s => s.name === o)?.proficiency).toBe('trained');
    });

    it('Hellknight Preferment: expert in Intimidation; already expert -> expert in another trained skill; builder invariant on level', () => {
        // Ranger is trained in Survival; the first copy makes Intimidation expert, the second copy's pick (Survival) becomes expert
        const feats = [entry('Hellknight Preferment', undefined, 8, 'archetype'), entry('Hellknight Preferment', ['Survival'], 8, 'archetype')];
        const high = recalculateCharacter(make(8, 'Ranger', feats));
        expect(rank(high, 'Intimidation')).toBe('expert');
        expect(rank(high, 'Survival')).toBe('expert');
        const low = recalculateCharacter(make(7, 'Ranger', feats));
        expect(rank(low, 'Survival')).toBe('trained');
        expect(rank(low, 'Intimidation')).toBe('untrained');
        expect(low.feats).toHaveLength(2);
        expect(low.feats[1].choices).toEqual(['Survival']);
    });
});

describe('Lotto C punto 2: skill picks', () => {
    const values = (character: Character, entryIndex: number) => slotsOf(character, entryIndex).flatMap(p => p.options.map(o => o.value));

    it('Bestiary Scholar offers exactly Arcana, Crafting, Nature, Occultism, Religion', () => {
        const c = recalculateCharacter(make(7, 'Wizard', [entry('Bestiary Scholar', undefined, 7, 'archetype')]));
        expect(values(c, 0).sort()).toEqual(['arcana', 'crafting', 'nature', 'occultism', 'religion']);
    });

    it('Masterful Obfuscation offers the skills with Recall Knowledge', () => {
        const c = recalculateCharacter(make(7, 'Wizard', [entry('Masterful Obfuscation', undefined, 7, 'archetype')]));
        expect(values(c, 0)).toEqual(expect.arrayContaining(['arcana', 'society', 'medicine']));
        expect(values(c, 0)).not.toContain('athletics');
    });

    it('Consult the Spirits: Nature/Occultism/Religion; the second copy does not offer the skill of the first', () => {
        const alone = recalculateCharacter(make(7, 'Wizard', [entry('Consult the Spirits', undefined, 7, 'skill')]));
        expect(values(alone, 0).sort()).toEqual(['nature', 'occultism', 'religion']);
        const c = recalculateCharacter(make(9, 'Wizard', [entry('Consult the Spirits', ['occultism'], 7, 'skill'), entry('Consult the Spirits', undefined, 9, 'skill')]));
        expect(values(c, 0)).toContain('occultism'); // own saved pick stays visible
        expect(values(c, 1).sort()).toEqual(['nature', 'religion']);
    });

    it('distinctAcrossCopies reads the pick of the ChoiceSet by flag (choiceMap), not choices[0]', () => {
        const flag = parseFeatChoices(feat('Consult the Spirits')).find(p => p.distinctOwnerFeatId)!.flag;
        const first = { ...(entry('Consult the Spirits', undefined, 7, 'skill') as object), choiceMap: { [flag]: 'occultism' } } as never;
        const c = recalculateCharacter(make(9, 'Wizard', [first, entry('Consult the Spirits', undefined, 9, 'skill')]));
        expect(values(c, 1).sort()).toEqual(['nature', 'religion']);
    });
});
