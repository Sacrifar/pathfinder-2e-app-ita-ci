import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { DEDICATION_RULE_EXCEPTIONS } from '../data/dedicationRuleExceptions';
import {
    canSelectFeatWithDedicationConstraint,
    findIrregularDedications,
    getActiveDedicationConstraint,
    getOpenDedicationConstraints,
    recalculateDedicationTracking,
    isFeatOfArchetype,
    isArchetypeDedication,
} from './archetypeDedication';
import { isFeatAvailableForCharacter, hasDedicationFor } from './featAvailability';
import { ARCHETYPE_ADDITIONAL_FEATS, getAdditionalFeatOffer } from '../data/archetypeAdditionalFeats';
import { getClassIdByName } from '../data/classMetadata';
import { ensureClassArchetypeDedication } from './classArchetypeDedication';
import { removeDedicationAndArchetypeFeats, getArchetypeNameFromDedication } from './archetypeDedication';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return f;
};
const withTracking = (tracking: NonNullable<Character['archetypeDedications']>, extra: Partial<Character> = {}) =>
    ({ ...createEmptyCharacter(), level: 12, archetypeDedications: tracking, ...extra }) as Character;
const withFeats = (feats: Array<[string, number, Partial<Character['feats'][number]>?]>, extra: Partial<Character> = {}) =>
    ({
        ...createEmptyCharacter(), level: 12,
        feats: feats.map(([name, level, over]) => ({ featId: feat(name).id, level, source: 'class' as const, ...over })),
        ...extra,
    }) as Character;
const irregular = (c: Character, name: string, options?: Parameters<typeof canSelectFeatWithDedicationConstraint>[3]) =>
    canSelectFeatWithDedicationConstraint(c, feat(name), 6, options);

describe('rule of two feats: warning, never a block', () => {
    it('reports a Dedication taken before the previous archetype has two other feats, but allows it', () => {
        const c = withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 } });
        const res = irregular(c, 'Rogue Dedication');
        expect(res.allowed).toBe(true);
        expect(res.irregular).toBe(true);
        expect(res.constraints).toEqual([expect.objectContaining({ archetypeName: 'wizard', remainingFeatsNeeded: 2 })]);
        expect(isFeatAvailableForCharacter(c, feat('Rogue Dedication'), 4)).toEqual({ available: true, warning: 'dedication-constraint' });
    });

    it('is regular once the Dedication plus two other feats are taken, and for the same archetype', () => {
        expect(irregular(withTracking({ wizard: { dedicationLevel: 2, featsCount: 3 } }), 'Rogue Dedication').irregular).toBe(false);
        expect(irregular(withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 } }), 'Wizard Dedication').irregular).toBe(false);
    });

    it('does not apply to feats of other archetypes or to non-archetype feats', () => {
        const c = withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 }, rogue: { dedicationLevel: 4, featsCount: 1 } });
        expect(irregular(c, 'Basic Dogma').irregular).toBe(false);
        expect(irregular(c, 'Sudden Charge').irregular).toBe(false);
    });

    it('freeArchetypeIgnoreDedicationRestriction keeps working: nothing is reported', () => {
        const c = withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 } }, {
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true, freeArchetypeIgnoreDedicationRestriction: true },
        });
        expect(irregular(c, 'Rogue Dedication')).toEqual({ allowed: true, irregular: false });
        const feats = withFeats([['Wizard Dedication', 2], ['Rogue Dedication', 4]], { variantRules: c.variantRules });
        expect(findIrregularDedications(feats)).toEqual([]);
    });
});

describe('Dedication rule exceptions', () => {
    // [archetype with the requirement open, Dedication that may be taken meanwhile, class archetype opens the requirement too]
    const CERTAIN: Array<[string, string]> = [
        ['pathfinder agent', 'Scrollmaster Dedication'],
        ['pathfinder agent', 'Spellmaster Dedication'],
        ['pathfinder agent', 'Swordmaster Dedication'],
        ['lastwall sentry', 'Knight Reclaimant Dedication'],
        ['lastwall sentry', 'Knight Vigilant Dedication'],
        ['familiar sage', 'Familiar Master Dedication'],
        ['familiar master', 'Familiar Sage Dedication'],
        ['familiar master', 'Scion of Domora Dedication'],
        ['scion of domora', 'Familiar Master Dedication'],
        ['magaambyan attendant', 'Halcyon Speaker Dedication'],
        ['spellshot', 'Beast Gunner Dedication'],
        ['snarecrafter', 'Trapsmith Dedication'],
        ['cavalier', 'Nidalese Horselord Dedication'],
        ['razmiran priest', 'Cleric Dedication'],
        ['student of perfection', 'Jalmeri Heavenseeker Dedication'],
        ['eagle knight', 'Golden Legionnaire Dedication'],
        ['eagle knight', 'Steel Falcon Dedication'],
        ['eagle knight', 'Twilight Talon Dedication'],
    ];

    it.each(CERTAIN)('%s open: %s is regular, an unrelated Dedication is not', (open, dedication) => {
        const c = withTracking({ [open]: { dedicationLevel: 2, featsCount: 1 } });
        // Spellshot is a class archetype: its Dedication only opens the requirement when class archetypes count
        const options = { countClassArchetypeDedications: true };
        expect(irregular(c, dedication, options)).toEqual({ allowed: true, irregular: false });
        expect(irregular(c, 'Rogue Dedication', options).irregular).toBe(true);
    });

    it('every exempt Dedication in the table is a real Dedication feat', () => {
        for (const [, rule] of Object.entries(DEDICATION_RULE_EXCEPTIONS)) {
            for (const name of rule.exemptDedications ?? []) {
                const dedication = getFeats().find(f => isArchetypeDedication(f) && f.name.toLowerCase() === `${name} dedication`);
                expect(dedication, name).toBeDefined();
            }
        }
    });

    it('Pathfinder Agent: all three PFS Dedications are exempt, and every feat of those archetypes counts as an Agent feat', () => {
        // Agent Dedication + one Agent feat + the Scrollmaster Dedication = 3 feats: Agent (and the pooled Scrollmaster) is complete
        const c = withTracking({
            'pathfinder agent': { dedicationLevel: 2, featsCount: 2 },
            scrollmaster: { dedicationLevel: 6, featsCount: 1 },
        });
        expect(getOpenDedicationConstraints(c)).toEqual([]);
        expect(irregular(c, 'Rogue Dedication').irregular).toBe(false);
        // Without the Scrollmaster feat the Agent requirement is still open
        const open = getOpenDedicationConstraints(withTracking({ 'pathfinder agent': { dedicationLevel: 2, featsCount: 2 } }));
        expect(open).toEqual([expect.objectContaining({ archetypeName: 'pathfinder agent', remainingFeatsNeeded: 1 })]);
        for (const ded of ['Scrollmaster Dedication', 'Spellmaster Dedication', 'Swordmaster Dedication']) {
            expect(irregular(withTracking({ 'pathfinder agent': { dedicationLevel: 2, featsCount: 1 } }), ded).irregular).toBe(false);
        }
    });

    it('Juggler needs one other feat instead of two', () => {
        expect(getActiveDedicationConstraint(withTracking({ juggler: { dedicationLevel: 2, featsCount: 1 } }))?.remainingFeatsNeeded).toBe(1);
        expect(getOpenDedicationConstraints(withTracking({ juggler: { dedicationLevel: 2, featsCount: 2 } }))).toEqual([]);
        expect(getOpenDedicationConstraints(withTracking({ wizard: { dedicationLevel: 2, featsCount: 2 } }))).toHaveLength(1);
    });

    it('feats of a pooled archetype count: Familiar Sage with Familiar Master feats', () => {
        const c = withTracking({ 'familiar sage': { dedicationLevel: 4, featsCount: 1 }, 'familiar master': { dedicationLevel: 2, featsCount: 2 } });
        expect(getOpenDedicationConstraints(c)).toEqual([]);
    });

    it('several requirements can be open at once and a Dedication must respect all of them', () => {
        const c = withTracking({
            wizard: { dedicationLevel: 2, featsCount: 1 },
            'familiar master': { dedicationLevel: 4, featsCount: 1 },
        });
        expect(getOpenDedicationConstraints(c).map(x => x.archetypeName)).toEqual(['wizard', 'familiar master']);
        expect(getActiveDedicationConstraint(c)?.archetypeName).toBe('wizard');
        // Familiar Sage is exempt from Familiar Master's requirement but not from Wizard's
        const res = irregular(c, 'Familiar Sage Dedication');
        expect(res.irregular).toBe(true);
        expect(res.constraints?.map(x => x.archetypeName)).toEqual(['wizard']);
    });

    describe('class archetype Dedications (provisional flag)', () => {
        it('do not open the requirement by default, so Palatine Detective + Pathfinder Agent at level 2 is regular', () => {
            const c = withTracking({ 'palatine detective': { dedicationLevel: 2, featsCount: 1 } });
            expect(getOpenDedicationConstraints(c)).toEqual([]);
            expect(irregular(c, 'Pathfinder Agent Dedication').irregular).toBe(false);
        });
        it('open it when the flag is turned on, with the same exceptions as any archetype', () => {
            const c = withTracking({ 'palatine detective': { dedicationLevel: 2, featsCount: 1 } });
            const options = { countClassArchetypeDedications: true };
            expect(getOpenDedicationConstraints(c, options).map(x => x.archetypeName)).toEqual(['palatine detective']);
            expect(irregular(c, 'Pathfinder Agent Dedication', options).irregular).toBe(true);
        });
        it('a class archetype Dedication picked while another requirement is open is not reported by default', () => {
            const c = withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 } });
            expect(irregular(c, 'Palatine Detective Dedication').irregular).toBe(false);
            expect(irregular(c, 'Palatine Detective Dedication', { countClassArchetypeDedications: true }).irregular).toBe(true);
        });
    });

    describe('nonCountingFeats', () => {
        afterEach(() => { delete DEDICATION_RULE_EXCEPTIONS['cleric']; });
        it('a listed feat does not increase the archetype count', () => {
            const dogma = getFeats().find(f => f.name === 'Basic Dogma')!;
            expect(isFeatOfArchetype(dogma, 'cleric')).toBe(true);
            const ch = withFeats([['Cleric Dedication', 2], ['Basic Dogma', 4]]);
            expect(recalculateDedicationTracking(ch).archetypeDedications?.cleric?.featsCount).toBe(2);
            DEDICATION_RULE_EXCEPTIONS['cleric'] = { nonCountingFeats: [dogma.id] };
            expect(recalculateDedicationTracking(ch).archetypeDedications?.cleric?.featsCount).toBe(1);
        });
    });
});

describe('findIrregularDedications (whole build, level by level)', () => {
    it('Horatio-like build: Agent L2, Agent feat L4, Scrollmaster + Eldritch Archer at L6 is regular in any pick order', () => {
        const base: Array<[string, number]> = [['Pathfinder Agent Dedication', 2], ['Careful Explorer', 4]];
        expect(findIrregularDedications(withFeats([...base, ['Eldritch Archer Dedication', 6], ['Scrollmaster Dedication', 6]]))).toEqual([]);
        expect(findIrregularDedications(withFeats([...base, ['Scrollmaster Dedication', 6], ['Eldritch Archer Dedication', 6]]))).toEqual([]);
    });

    it('without the Scrollmaster Dedication the Eldritch Archer Dedication is reported', () => {
        const res = findIrregularDedications(withFeats([['Pathfinder Agent Dedication', 2], ['Careful Explorer', 4], ['Eldritch Archer Dedication', 6]]));
        expect(res).toEqual([expect.objectContaining({
            featName: 'Eldritch Archer Dedication', level: 6, archetypeName: 'eldritch archer',
            constraints: [expect.objectContaining({ archetypeName: 'pathfinder agent', remainingFeatsNeeded: 1 })],
        })]);
    });

    it('a plain second Dedication right after the first is reported; with two other feats it is not', () => {
        expect(findIrregularDedications(withFeats([['Wizard Dedication', 2], ['Rogue Dedication', 4]])).map(x => x.featName)).toEqual(['Rogue Dedication']);
        expect(findIrregularDedications(withFeats([['Wizard Dedication', 2], ['Basic Wizard Spellcasting', 4], ['Arcane Breadth', 8], ['Rogue Dedication', 10]]))).toEqual([]);
    });

    it('a Dedication granted by another feat or heritage (Multitalented, Ancient Elf...) is regular', () => {
        const ch = withFeats([['Wizard Dedication', 2], ['Rogue Dedication', 4, { source: 'bonus', grantedBy: 'multitalented' }]]);
        expect(findIrregularDedications(ch)).toEqual([]);
    });

    it('class archetype Dedication at level 2 never makes a later Dedication irregular by default', () => {
        const ch = withFeats([['Palatine Detective Dedication', 2], ['Pathfinder Agent Dedication', 2]]);
        expect(findIrregularDedications(ch)).toEqual([]);
        // counted again: one of the two level-2 Dedications is irregular whichever order they are picked in
        expect(findIrregularDedications(ch, { countClassArchetypeDedications: true })).toHaveLength(1);
    });

    it('reports Pathfinder Agent at level 4 only when the automatic Palatine Detective Dedication counts', () => {
        const ch = ensureClassArchetypeDedication(withFeats([['Pathfinder Agent Dedication', 4, { slotType: 'class' }]], {
            classId: getClassIdByName('Investigator')!, classSpecializationId: 'method_esoterica', level: 4,
        }));
        expect(ch.feats).toContainEqual(expect.objectContaining({
            featId: 'palatine-detective-dedication', level: 2, grantedBy: 'class-archetype:palatine-detective:dedication',
        }));
        expect(findIrregularDedications(ch)).toEqual([]);
        expect(findIrregularDedications(ch, { countClassArchetypeDedications: true })).toEqual([expect.objectContaining({
            featName: 'Pathfinder Agent Dedication', level: 4,
            constraints: [expect.objectContaining({ archetypeName: 'palatine detective', remainingFeatsNeeded: 2 })],
        })]);
    });

    it('accepts Pathfinder Agent at level 8 after two feats of the automatic Palatine Detective Dedication', () => {
        const ch = ensureClassArchetypeDedication(withFeats([
            ['Esoteric Spellcasting', 4, { slotType: 'class' }],
            ['Palatine Enchantment', 6, { slotType: 'class' }],
            ['Pathfinder Agent Dedication', 8, { slotType: 'class' }],
        ], { classId: getClassIdByName('Investigator')!, classSpecializationId: 'method_esoterica', level: 8 }));
        expect(findIrregularDedications(ch, { countClassArchetypeDedications: false })).toEqual([]);
        expect(findIrregularDedications(ch, { countClassArchetypeDedications: true })).toEqual([]);
    });
});

describe('selector warning for same-level Dedications (Horatio: Agent + Eldritch Archer, then Scrollmaster)', () => {
    const build = (extra: Array<[string, number]> = []) => {
        const c = withFeats([['Pathfinder Agent Dedication', 2], ['Careful Explorer', 4], ['Eldritch Archer Dedication', 6], ...extra]);
        return recalculateDedicationTracking(c);
    };

    it('Scrollmaster / Spellmaster / Swordmaster Dedication at the level of the Eldritch Archer Dedication: no warning with Agent', () => {
        for (const ded of ['Scrollmaster Dedication', 'Spellmaster Dedication', 'Swordmaster Dedication']) {
            expect(irregular(build(), ded)).toEqual({ allowed: true, irregular: false });
            expect(isFeatAvailableForCharacter(build(), feat(ded), 6)).toEqual({ available: true });
        }
    });

    it('without a pathfinder-agent chain the same Dedication is still reported', () => {
        const c = recalculateDedicationTracking(withFeats([['Eldritch Archer Dedication', 6]]));
        const res = irregular(c, 'Scrollmaster Dedication');
        expect(res.irregular).toBe(true);
        expect(res.constraints).toEqual([expect.objectContaining({ archetypeName: 'eldritch archer' })]);
    });

    it('a different level for the Eldritch Archer Dedication keeps the warning (no reordering possible)', () => {
        const c = recalculateDedicationTracking(withFeats([['Pathfinder Agent Dedication', 2], ['Careful Explorer', 4], ['Eldritch Archer Dedication', 4]]));
        const res = irregular(c, 'Scrollmaster Dedication');
        expect(res.irregular).toBe(true);
        expect(res.constraints).toEqual([expect.objectContaining({ archetypeName: 'eldritch archer' })]);
    });

    it('an unrelated Dedication (Rogue) at that level is still reported', () => {
        const res = irregular(build(), 'Rogue Dedication');
        expect(res.irregular).toBe(true);
    });

    it('Agent with no other feat: a PFS Dedication is regular, a normal one is not (tracking only)', () => {
        const c = withTracking({ 'pathfinder agent': { dedicationLevel: 2, featsCount: 1 } });
        expect(irregular(c, 'Spellmaster Dedication').irregular).toBe(false);
        expect(irregular(c, 'Rogue Dedication').irregular).toBe(true);
    });
});

describe('Archetype Additional Feats (Palatine Detective)', () => {
    it('Thaumaturgic Ritualist (thaumaturge feat, level 4) is a Palatine Detective feat offered at level 6', () => {
        const ritualist = feat('Thaumaturgic Ritualist');
        expect(ritualist.level).toBe(4);
        expect(isFeatOfArchetype(ritualist, 'palatine detective')).toBe(true);
        expect(isFeatOfArchetype(ritualist, 'wizard')).toBe(false);
        expect(getAdditionalFeatOffer('Thaumaturgic Ritualist', ['palatine detective'])).toEqual({ archetype: 'palatine detective', level: 6 });
        expect(getAdditionalFeatOffer('Thaumaturgic Ritualist', ['wizard'])).toBeUndefined();
        expect(getAdditionalFeatOffer('Cast Out', ['palatine detective'])?.level).toBe(6);
    });

    it('counts toward the Palatine Detective archetype (Horatio takes it at level 16 in a Free Archetype slot)', () => {
        const ch = withFeats([['Palatine Detective Dedication', 2], ['Thaumaturgic Ritualist', 16]]);
        expect(recalculateDedicationTracking(ch).archetypeDedications?.['palatine detective']?.featsCount).toBe(2);
    });
});

describe('Additional Feats taken through Archer in class slots', () => {
    const archer = () => withFeats([
        ['Archer Dedication', 2, { slotType: 'class' }],
        ['Assisting Shot', 4, { slotType: 'class', featId: feat('Assisting Shot').rawId! }],
        ['Running Reload', 6, { slotType: 'class' }],
    ], { classId: getClassIdByName('Rogue')! });

    it('counts both additional feats for the Rogue', () => {
        expect(recalculateDedicationTracking(archer()).archetypeDedications?.archer?.featsCount).toBe(3);
    });

    it('accepts Cavalier Dedication at level 8 in the plan and picker', () => {
        const c = archer();
        const cavalier = feat('Cavalier Dedication');
        expect(findIrregularDedications({ ...c, feats: [...c.feats, { featId: cavalier.id, level: 8, source: 'class', slotType: 'class' }] })).toEqual([]);
        expect(canSelectFeatWithDedicationConstraint(recalculateDedicationTracking(c), cavalier, 8).irregular).toBe(false);
    });

    it('removes both feats with the Dedication', () => {
        expect(removeDedicationAndArchetypeFeats(archer(), feat('Archer Dedication').rawId!).character.feats).toEqual([]);
    });

    it('keeps the Fighter’s own Assisting Shot and a bonus from another source', () => {
        const c = { ...archer(), classId: getClassIdByName('Fighter')! };
        const bonus = { ...c.feats[2], source: 'bonus' as const, grantedBy: 'other' };
        const sheet = { ...c, feats: [...c.feats.slice(0, 2), bonus] };
        expect(recalculateDedicationTracking(sheet).archetypeDedications?.archer?.featsCount).toBe(1);
        expect(removeDedicationAndArchetypeFeats(sheet, feat('Archer Dedication').id).character.feats).toEqual(sheet.feats.slice(1));
    });

    it('uses the class of the second slot to identify its native feats', () => {
        const c = archer();
        const sheet = {
            ...c, secondaryClassId: getClassIdByName('Fighter')!,
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            feats: c.feats.map(f => f.level === 2 ? f : { ...f, slotType: 'secondClass' as const }),
        };
        expect(recalculateDedicationTracking(sheet).archetypeDedications?.archer?.featsCount).toBe(2);
        expect(removeDedicationAndArchetypeFeats(sheet, feat('Archer Dedication').id).character.feats).toEqual([sheet.feats[1]]);
    });
});

describe('Archetype Additional Feats (whole table)', () => {
    it('every entry names exactly one feat of the data, at a valid level', () => {
        const feats = getFeats();
        for (const [archetype, list] of Object.entries(ARCHETYPE_ADDITIONAL_FEATS)) {
            for (const { featName, level } of list) {
                expect(feats.filter(f => f.name === featName).length, `${archetype}: ${featName}`).toBe(1);
                expect(level, `${archetype}: ${featName}`).toBeGreaterThanOrEqual(1);
                expect(level, `${archetype}: ${featName}`).toBeLessThanOrEqual(20);
            }
        }
    });

    it('every archetype key is the name of a Dedication in the data', () => {
        const dedications = new Set(getFeats().filter(isArchetypeDedication).map(f => getArchetypeNameFromDedication(f.name).toLowerCase()));
        const unknown = Object.keys(ARCHETYPE_ADDITIONAL_FEATS).filter(a => !dedications.has(a));
        expect(unknown).toEqual([]);
    });

    it('Wrestler offers its five Additional Feats (Crushing Grab, Combat Grab, Snagging Strike at 4th; Whirling Throw 8th; Godbreaker 20th)', () => {
        const expected: Array<[string, number]> = [['Combat Grab', 4], ['Crushing Grab', 4], ['Snagging Strike', 4], ['Whirling Throw', 8], ['Godbreaker', 20]];
        for (const [name, level] of expected) {
            expect(isFeatOfArchetype(feat(name), 'wrestler'), name).toBe(true);
            expect(getAdditionalFeatOffer(name, ['wrestler'])?.level, name).toBe(level);
        }
    });

    it('the same feat in the own class slot is not a Wrestler feat: it neither counts nor goes with the Dedication', () => {
        const monk = getClassIdByName('Monk')!;
        const freeArchetype = { ...createEmptyCharacter().variantRules, freeArchetype: true }; // slot archetipo a mano: serve la variante accesa
        const own = withFeats([['Wrestler Dedication', 2, { slotType: 'archetype' }], ['Crushing Grab', 2, { slotType: 'class' }], ['Suplex', 4, { slotType: 'archetype' }]], { classId: monk, variantRules: freeArchetype });
        expect(recalculateDedicationTracking(own).archetypeDedications?.wrestler?.featsCount).toBe(2);
        const removed = removeDedicationAndArchetypeFeats(own, feat('Wrestler Dedication').id);
        expect(removed.character.feats.map(f => f.featId)).toEqual([feat('Crushing Grab').id]);

        const taken = withFeats([['Wrestler Dedication', 2, { slotType: 'archetype' }], ['Crushing Grab', 4, { slotType: 'archetype' }], ['Suplex', 4, { slotType: 'archetype' }]], { classId: monk, variantRules: freeArchetype });
        expect(recalculateDedicationTracking(taken).archetypeDedications?.wrestler?.featsCount).toBe(3);
        expect(removeDedicationAndArchetypeFeats(taken, feat('Wrestler Dedication').id).character.feats).toEqual([]);
    });

    it('a slot-less feat of the own class (Pathbuilder import) does not count either', () => {
        const monk = getClassIdByName('Monk')!;
        const ch = withFeats([['Wrestler Dedication', 2, { slotType: 'archetype' }], ['Crushing Grab', 2]], { classId: monk, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } });
        expect(recalculateDedicationTracking(ch).archetypeDedications?.wrestler?.featsCount).toBe(1);
    });

    it('is tied to the Dedication in the archetype picker: only a Wrestler is offered it', () => {
        expect(hasDedicationFor(withTracking({ wrestler: { dedicationLevel: 2, featsCount: 1 } }), feat('Crushing Grab'))).toBe(true);
        expect(hasDedicationFor(withTracking({ wizard: { dedicationLevel: 2, featsCount: 1 } }), feat('Crushing Grab'))).toBe(false);
    });
});
