import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { DOMAINS } from './clericDomainSystem';
import { recalculateCharacter } from './characterRecalculator';
import { getArchetypeFeatFocusSpellIds } from './archetypeSpellFeats';
import { getArchetypeDomainOptions } from './archetypeDomainFeats';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const cf = (name: string, level: number, choiceMap?: Record<string, string>) => ({
    featId: feat(name).id, level, source: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const fighter = (level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats: [...feats, cf('Rose Warden Dedication', 2)],
}) as unknown as Character;

describe('Holy Bloom / Holy Flower (Rose Warden): freedom or zeal domain', () => {
    it('Holy Bloom offers freedom and zeal; a second copy offers only the other one', () => {
        expect(parseFeatChoices(feat('Holy Bloom')).find(c => c.flag === 'holyBloomDomain')?.optionsSource).toBe('archetypeDomains');
        expect(getArchetypeDomainOptions(undefined, 'holyBloomDomain')).toEqual(['freedom', 'zeal']);
        const one = fighter(8, [cf('Holy Bloom', 4, { holyBloomDomain: 'zeal' })]);
        expect(getArchetypeDomainOptions(one, 'holyBloomDomain')).toEqual(['freedom']);
    });

    it('Holy Bloom with the domain chosen: initial domain spell among the focus spells and a pool of 1', () => {
        const ch = recalculateCharacter(fighter(4, [cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]));
        expect(ch.spellcasting?.focusSpells).toContain(DOMAINS.freedom.initialSpellId);
        expect(ch.spellcasting?.focusSpells).not.toContain(DOMAINS.zeal.initialSpellId);
        expect(ch.spellcasting?.focusPool?.max).toBe(1);
    });

    it('a second Holy Bloom adds the other initial spell and its point (Player Core p. 298: one point per focus spell)', () => {
        const ch = recalculateCharacter(fighter(8, [
            cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' }), cf('Holy Bloom', 6, { holyBloomDomain: 'zeal' }),
        ]));
        expect(ch.spellcasting?.focusSpells).toEqual(expect.arrayContaining([DOMAINS.freedom.initialSpellId, DOMAINS.zeal.initialSpellId]));
        expect(ch.spellcasting?.focusPool?.max).toBe(2);
    });

    it('without a choice nothing is granted; below the feat level the effect goes and the choice stays', () => {
        const none = recalculateCharacter(fighter(4, [cf('Holy Bloom', 4)]));
        expect(none.spellcasting?.focusSpells ?? []).toEqual([]);
        const picked = fighter(4, [cf('Holy Bloom', 4, { holyBloomDomain: 'zeal' })]);
        const lowered = recalculateCharacter({ ...picked, level: 2 });
        expect(lowered.spellcasting?.focusSpells ?? []).not.toContain(DOMAINS.zeal.initialSpellId);
        expect(lowered.feats[0].choiceMap?.holyBloomDomain).toBe('zeal');
        expect(recalculateCharacter({ ...lowered, level: 4 }).spellcasting?.focusSpells).toContain(DOMAINS.zeal.initialSpellId);
    });

    it('Holy Flower: only the domains picked with Holy Bloom, and the advanced spell of the chosen one with its point', () => {
        const base = fighter(10, [cf('Holy Bloom', 4, { holyBloomDomain: 'zeal' })]);
        expect(getArchetypeDomainOptions(base, 'holyFlowerDomain')).toEqual(['zeal']);
        expect(getArchetypeDomainOptions(fighter(10, [cf('Holy Flower', 10)]), 'holyFlowerDomain')).toEqual([]);
        const ch = fighter(10, [cf('Holy Bloom', 4, { holyBloomDomain: 'zeal' }), cf('Holy Flower', 10, { holyFlowerDomain: 'zeal' })]);
        expect(getArchetypeFeatFocusSpellIds(ch)).toEqual([DOMAINS.zeal.initialSpellId, DOMAINS.zeal.advancedSpellId]);
        expect(recalculateCharacter(ch).spellcasting?.focusPool?.max).toBe(2);
        // second Holy Flower: the domain taken by the first copy is not offered again
        const two = fighter(12, [
            cf('Holy Bloom', 4, { holyBloomDomain: 'zeal' }), cf('Holy Bloom', 6, { holyBloomDomain: 'freedom' }),
            cf('Holy Flower', 10, { holyFlowerDomain: 'zeal' }),
        ]);
        expect(getArchetypeDomainOptions(two, 'holyFlowerDomain')).toEqual(['freedom']);
    });
});

describe('Elemental Overlap (Kineticist): a composite impulse that includes your element, of a lower level', () => {
    const labels: PlanChoiceLabels = { t: key => en[key] || key, language: 'en', getName: o => o.name };
    const gate = (element: string) => getSpecializationsForClass(getClassIdByName('Kineticist')!)[0].options
        .find(g => getKineticistElementFromGateId(g.id) === element)!.id;
    const kineticist = (level: number, element: string, feats: unknown[]) => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, level,
        kineticistGateMode: 'single', classSpecializationId: gate(element), feats,
    }) as unknown as Character;
    const overlap = (level: number, choiceMap?: Record<string, string>) => ({
        featId: feat('Elemental Overlap').id, level, source: 'class', slotType: 'class', ...(choiceMap ? { choiceMap } : {}),
    });
    const options = (ch: Character, entryIndex: number) => {
        const slot = getFeatPlanChoices(ch, labels, entryIndex).find(s => s.parentId === `feat-${entryIndex}`)!;
        return slot.options.map(o => feat(o.label)).filter(Boolean);
    };

    it('the feat declares a feat choice with the slot-level and element filters', () => {
        const [choice] = parseFeatChoices(feat('Elemental Overlap'));
        expect(choice.type).toBe('feat');
        expect(choice.flag).toBe('elementalOverlap');
        expect(choice.filter?.belowSlotLevel).toBe(true);
    });

    it('offers only composite impulses with the Kineticist element and a level below the slot level', () => {
        const ch = kineticist(12, 'fire', [overlap(8)]);
        const offered = options(ch, 0);
        expect(offered.length).toBeGreaterThan(0);
        for (const f of offered) {
            expect(f.traits, f.name).toEqual(expect.arrayContaining(['kineticist', 'impulse', 'composite', 'fire']));
            expect(f.level, f.name).toBeLessThan(8);
        }
        // a composite impulse of another element, or of level >= 8, is not there
        const composites = getFeats().filter(f => f.traits.includes('composite') && f.traits.includes('impulse'));
        const other = composites.find(f => !f.traits.includes('fire'))!;
        const high = composites.find(f => f.traits.includes('fire') && f.level >= 8);
        expect(offered.map(f => f.id)).not.toContain(other.id);
        if (high) expect(offered.map(f => f.id)).not.toContain(high.id);
        // the slot level, not the character level, is what counts: the same feat taken at 20 offers the high ones too
        const late = options(kineticist(20, 'fire', [overlap(20)]), 0);
        expect(late.length).toBeGreaterThanOrEqual(offered.length);
    });

    it('another element changes the options', () => {
        const water = options(kineticist(12, 'water', [overlap(8)]), 0);
        expect(water.length).toBeGreaterThan(0);
        for (const f of water) expect(f.traits).toContain('water');
    });

    it('a second copy never offers the impulse picked by the first', () => {
        const first = options(kineticist(16, 'fire', [overlap(8)]), 0)[0];
        const ch = kineticist(16, 'fire', [overlap(8, { elementalOverlap: first.id }), overlap(16)]);
        const second = options(ch, 1).map(f => f.id);
        expect(second.length).toBeGreaterThan(0);
        expect(second).not.toContain(first.id);
    });

    it('the chosen impulse is granted as a feat; lowering the level keeps the choice', () => {
        const first = options(kineticist(12, 'fire', [overlap(8)]), 0)[0];
        const overlapFeat = feat('Elemental Overlap');
        const taken = applyFeatSelection(recalculateCharacter(kineticist(12, 'fire', [])), {
            feat: overlapFeat, source: 'class', slotType: 'class', level: 8,
            choices: { elementalOverlap: first.id }, grantedItems: parseGrantedItems(overlapFeat),
        }, 0);
        expect(taken).not.toBeNull();
        const ch = taken!;
        const grants = ch.feats.filter(f => f.source === 'bonus' && f.grantedBy === overlapFeat.id);
        expect(grants.map(f => f.featId)).toEqual([first.id]);
        const lowered = recalculateCharacter({ ...ch, level: 5 });
        expect(lowered.feats.filter(f => f.source === 'bonus' && f.grantedBy === overlapFeat.id)).toHaveLength(1);
        expect(lowered.feats.some(f => f.featId === overlapFeat.id || f.featId === overlapFeat.rawId)).toBe(true);
    });

    it('the choice is labelled in Italian', () => {
        const itLabels: PlanChoiceLabels = { t: key => italian[key] || key, language: 'it', getName: o => o.name };
        const slot = getFeatPlanChoices(kineticist(12, 'fire', [overlap(8)]), itLabels, 0).find(s => s.parentId === 'feat-0')!;
        expect(slot.prompt).toMatch(/impulso composito/);
    });
});
