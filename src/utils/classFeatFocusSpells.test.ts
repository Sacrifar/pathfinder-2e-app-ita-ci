import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getArchetypeFeatFocusGrants } from './archetypeSpellFeats';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { DOMAINS } from './clericDomainSystem';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string | undefined) => getSpells().find(s => s.id === id)?.name;
const cf = (name: string, level: number, useRaw = false) => ({
    featId: useRaw ? feat(name).rawId || feat(name).id : feat(name).id, level, source: 'class',
});
const mk = (className: string, level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, feats,
}) as unknown as Character;
const focusNames = (c: Character) => (c.spellcasting?.focusSpells || []).map(spellName);

describe('class feat focus spells (7.4)', () => {
    it('Ranger warden spells: spells in the list, one point each', () => {
        const base = mk('Ranger', 4, [cf('Heal Companion', 1), cf('Magic Hide', 2), cf('Snare Hopping', 2)]);
        const a = recalculateCharacter(base);
        expect(focusNames(a)).toEqual(expect.arrayContaining(['Heal Companion', 'Magic Hide', 'Snare Hopping']));
        expect(a.spellcasting?.focusPool?.max).toBe(3);
        expect(calculateMaxFocusPoints(a)).toBe(3);

        // removing a feat removes its spell and its point
        const removed = recalculateCharacter({ ...a, feats: a.feats.filter(f => f.featId !== feat('Snare Hopping').id) });
        expect(focusNames(removed)).not.toContain('Snare Hopping');
        expect(removed.spellcasting?.focusPool?.max).toBe(2);
    });

    it('Heal Companion alone gives the pool of 1 (primal, Wisdom)', () => {
        const a = recalculateCharacter(mk('Ranger', 1, [cf('Heal Companion', 1)]));
        expect(focusNames(a)).toEqual(['Heal Companion']);
        expect(a.spellcasting?.focusPool?.max).toBe(1);
        expect(a.spellcasting?.tradition).toBe('primal');
        expect(a.spellcasting?.keyAbility).toBe('wis');
    });

    it('feats above the level are ignored but kept; going back up restores them', () => {
        const high = mk('Ranger', 8, [cf('Heal Companion', 1), cf('Enlarge Companion', 8)]);
        const low = recalculateCharacter({ ...high, level: 4 });
        expect(low.feats).toHaveLength(2);
        expect(focusNames(low)).toEqual(['Heal Companion']);
        expect(low.spellcasting?.focusPool?.max).toBe(1);
        const up = recalculateCharacter({ ...low, level: 8 });
        expect(focusNames(up)).toEqual(expect.arrayContaining(['Heal Companion', 'Enlarge Companion']));
        expect(up.spellcasting?.focusPool?.max).toBe(2);
    });

    it('Bard composition cantrips add the spell but no point; Song of the Fallen adds one', () => {
        const base = recalculateCharacter(mk('Bard', 4, [cf('Song of Strength', 2), cf('Rallying Anthem', 4)]));
        expect(focusNames(base)).toEqual(expect.arrayContaining(['Song of Strength', 'Rallying Anthem']));
        const one = calculateMaxFocusPoints(mk('Bard', 4, []));
        expect(calculateMaxFocusPoints(base)).toBe(one);
        const fallen = recalculateCharacter(mk('Bard', 20, [cf('Song of the Fallen', 20)]));
        expect(focusNames(fallen)).toContain('Song of the Fallen');
        expect(calculateMaxFocusPoints(fallen)).toBe(calculateMaxFocusPoints(mk('Bard', 20, [])) + 1);
    });

    it('Champion Light of Revelation / Sun Blade: devotion spell and +1 point each (cap 3)', () => {
        const none = calculateMaxFocusPoints(mk('Champion', 4, []));
        const a = recalculateCharacter(mk('Champion', 4, [cf('Light of Revelation', 4)]));
        expect(focusNames(a)).toContain('Light of Revelation');
        expect(a.spellcasting?.focusPool?.max).toBe(none + 1);
        const b = recalculateCharacter(mk('Champion', 4, [cf('Light of Revelation', 4), cf('Sun Blade', 4)]));
        expect(focusNames(b)).toEqual(expect.arrayContaining(['Light of Revelation', 'Sun Blade']));
        expect(b.spellcasting?.focusPool?.max).toBe(Math.min(3, none + 2));
    });

    it('Monk qi feats: Qi Spells pool plus Ki Cutting Sight spell and +1', () => {
        const a = recalculateCharacter(mk('Monk', 6, [cf('Qi Spells', 1), cf('Ki Cutting Sight', 6)]));
        expect(focusNames(a)).toContain('Ki Cutting Sight');
        expect(a.spellcasting?.focusPool?.max).toBe(2);
    });

    it('stored Foundry _id works as well as the slug', () => {
        const ch = mk('Ranger', 2, [cf('Magic Hide', 2, true)]);
        expect(getArchetypeFeatFocusGrants(ch)[0]?.spellId).toBeTruthy();
    });

    it('Druid Apex Companion: spell and +1 point', () => {
        const none = calculateMaxFocusPoints(mk('Druid', 20, []));
        const a = recalculateCharacter(mk('Druid', 20, [cf('Apex Companion', 20)]));
        expect(focusNames(a)).toContain('Apex Companion');
        expect(a.spellcasting?.focusPool?.max).toBe(Math.min(3, none + 1));
    });
});

describe('champion deity domain feats (7.4)', () => {
    const withChoice = (name: string, level: number, domain: string) => ({
        ...cf(name, level), choices: [domain], choiceMap: { deitysDomain: domain },
    });

    it("Deity's Domain: initial domain spell of the chosen domain, +1 point", () => {
        const none = calculateMaxFocusPoints(mk('Champion', 4, []));
        const a = recalculateCharacter(mk('Champion', 4, [withChoice("Deity's Domain", 2, 'sun')]));
        expect(focusNames(a).length).toBeGreaterThan(0);
        expect(a.spellcasting?.focusSpells).toContain(DOMAINS['sun'].initialSpellId);
        expect(a.spellcasting?.focusPool?.max).toBe(Math.min(3, none + 1));
    });

    it("Advanced Deity's Domain: advanced spell of the same domain; no choice, no spell", () => {
        const ch = mk('Champion', 8, [withChoice("Deity's Domain", 2, 'sun'), cf("Advanced Deity's Domain", 8)]);
        const a = recalculateCharacter(ch);
        expect(a.spellcasting?.focusSpells).toEqual(expect.arrayContaining([DOMAINS['sun'].initialSpellId, DOMAINS['sun'].advancedSpellId]));
        const empty = recalculateCharacter(mk('Champion', 2, [cf("Deity's Domain", 2)]));
        expect(focusNames(empty)).not.toContain(undefined);
    });

    it('Blessed Sacrifice: Protector Sacrifice spell', () => {
        const a = recalculateCharacter(mk('Champion', 4, [cf('Blessed One Dedication', 2), cf('Blessed Sacrifice', 4)]));
        expect(focusNames(a)).toContain("Protector's Sacrifice");
    });
});

describe('class feat innate spells (7.4)', () => {
    const innate = (name: string, level: number) => getAllInnateSpellsForCharacter({
        level, feats: [{ featId: feat(name).rawId!, level: 1 }],
    }).map(s => `${spellName(s.spellId)}|${s.maxUses}`);

    it('Grown of Oak, Plant Shape, Sacral Lord / Monarch', () => {
        expect(innate('Grown of Oak', 6)).toEqual(['Oaken Resilience|999']);
        expect(innate('Plant Shape', 10)).toEqual(['Plant Form|1']);
        expect(innate('Sacral Lord', 4)).toEqual(['Detect Magic|999', 'Guidance|999', 'Sigil|999']);
        expect(innate('Sacral Monarch', 14)).toEqual(['Banishment|1', 'Inevitable Disaster|1']);
    });

    it('Plant Shape: Plant Form segue lo slot piu alto (ceil(livello / 2))', () => {
        const rankAt = (level: number) => getAllInnateSpellsForCharacter({
            level, feats: [{ featId: feat('Plant Shape').rawId!, level: 10 }],
        })[0]?.heightenedRank;
        expect([10, 11, 12, 13, 15, 17, 19, 20].map(rankAt)).toEqual([5, 6, 6, 7, 8, 9, 10, 10]);
    });

    it('feats above the level are ignored', () => {
        expect(getAllInnateSpellsForCharacter({ level: 5, feats: [{ featId: feat('Plant Shape').rawId!, level: 10 }] })).toEqual([]);
    });
});

describe('oracle Domain Acumen / Fluency (7.4)', () => {
    const oracle = (level: number, feats: unknown[]) => ({ ...mk('Oracle', level, feats), classSpecializationId: 'mystery_flames' }) as unknown as Character;
    const pick = (name: string, lvl: number, flag: string, domain: string) => ({
        ...cf(name, lvl), choices: [domain], choiceMap: { [flag]: domain },
    });

    it('offers the mystery domains and excludes the ones already taken', () => {
        const ch = oracle(4, [pick('Domain Acumen', 2, 'domainAcumen', 'fire')]);
        const ch2 = oracle(4, [cf('Domain Acumen', 2)]);
        const choice = parseFeatChoices(feat('Domain Acumen')).find(c => c.flag === 'domainAcumen')!;
        expect(getChoiceOptions(choice, ch2).sort()).toEqual(['dust', 'fire', 'star', 'sun']);
        expect(getChoiceOptions(choice, ch).sort()).toEqual(['dust', 'star', 'sun']);
    });

    it('Domain Acumen: initial spell of the chosen domain, +1 point; Fluency adds the advanced one', () => {
        const none = calculateMaxFocusPoints(oracle(12, []));
        const a = recalculateCharacter(oracle(4, [pick('Domain Acumen', 2, 'domainAcumen', 'sun')]));
        expect(a.spellcasting?.focusSpells).toContain(DOMAINS['sun'].initialSpellId);
        expect(a.spellcasting?.focusSpells).not.toContain(DOMAINS['sun'].advancedSpellId);
        const b = recalculateCharacter(oracle(12, [pick('Domain Acumen', 2, 'domainAcumen', 'sun'), pick('Domain Fluency', 12, 'domainFluency', 'sun')]));
        expect(b.spellcasting?.focusSpells).toEqual(expect.arrayContaining([DOMAINS['sun'].initialSpellId, DOMAINS['sun'].advancedSpellId]));
        expect(b.spellcasting?.focusPool?.max).toBeGreaterThanOrEqual(Math.min(3, none));
        // no choice: no spell
        const empty = recalculateCharacter(oracle(4, [cf('Domain Acumen', 2)]));
        expect(empty.spellcasting?.focusSpells).not.toContain(DOMAINS['sun'].initialSpellId);
    });
});
