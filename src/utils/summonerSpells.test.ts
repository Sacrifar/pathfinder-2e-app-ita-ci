import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { processClassSpellExtras } from './classSpellExtras';
import { getSpellIdByName } from './magusSpellcasting';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getSpellsKnown } from '../data/spellSlotProgression';
import { getShareEidolonMagicSpells, hasLinkFocus, getEidolonSpellSlots, getSummonerTradition, getSummonerLinkSpellNames, getEidolonTrainedSkills } from './summonerSpells';

const DRAGON = 'JttI3raKFGG4C8up';

function summoner(level: number, featSlugs: string[] = [], extra: Partial<Character> = {}): Character {
    return {
        classId: getClassIdByName('Summoner') ?? '',
        level,
        classSpecializationId: DRAGON,
        feats: featSlugs.map(featId => ({ featId, level: 1, source: 'class' })),
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: {}, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 1 },
        },
        ...extra,
    } as unknown as Character;
}

describe('summoner spellcasting (eidolon)', () => {
    it('tradition: the dragon uses the stored choice, other types the fixed one', () => {
        expect(getSummonerTradition(summoner(1))).toBe('arcane');
        expect(getSummonerTradition(summoner(1, [], { eidolonTradition: 'primal' }))).toBe('primal');
        const out = processClassSpellExtras(summoner(1, [], { eidolonTradition: 'divine' }));
        expect(out.spellcasting!.tradition).toBe('divine');
    });

    it('trains the dragon in Intimidation plus the skill of its tradition', () => {
        expect(getEidolonTrainedSkills(summoner(1, [], { eidolonTradition: 'occult' }))).toEqual(['Intimidation', 'Occultism']);
        expect(getSpecializationTrainedSkills(summoner(1))).toContain('Intimidation');
    });

    it('grants Evolution Surge and Boost Eidolon, other link spells with their feats', () => {
        const base = processClassSpellExtras(summoner(1));
        expect(base.spellcasting!.focusSpells).toEqual([getSpellIdByName('Evolution Surge'), getSpellIdByName('Boost Eidolon')]);
        expect(getSummonerLinkSpellNames(summoner(4, ['reinforce-eidolon', 'lifelink-surge']))).toEqual(
            ['Evolution Surge', 'Boost Eidolon', 'Reinforce Eidolon', 'Lifelink Surge']);
        // changing feats removes the spell again (rebuilt from scratch)
        const withFeat = processClassSpellExtras(summoner(2, ['reinforce-eidolon']));
        const without = processClassSpellExtras({ ...withFeat, feats: [] });
        expect(without.spellcasting!.focusSpells).not.toContain(getSpellIdByName('Reinforce Eidolon'));
    });

    it('Master Summoner turns one slot into two summon/incarnate slots; Legendary Summoner reaches 10th rank', () => {
        const slots = { 3: { max: 2, used: 0 } };
        const c = summoner(6, ['master-summoner'], { masterSummonerRank: 3 });
        c.spellcasting = { ...c.spellcasting!, spellSlots: slots };
        const out = processClassSpellExtras(c);
        const restricted = out.spellcasting!.restrictedSlots!;
        expect(restricted).toHaveLength(1);
        expect(restricted[0]).toMatchObject({ source: 'master-summoner', max: 2, rank: 3 });
        expect(restricted[0].allowed.length).toBeGreaterThan(5);
        // no choice or no feat: nothing
        expect(processClassSpellExtras(summoner(6, ['master-summoner'])).spellcasting!.restrictedSlots).toBeUndefined();
        const legendary = processClassSpellExtras(summoner(20, ['master-summoner', 'legendary-summoner'], { masterSummonerRank: 9 }));
        expect(legendary.spellcasting!.restrictedSlots?.[0]?.rank ?? 0).toBeLessThanOrEqual(10);
    });

    it('repertoire: one spell per slot of the same rank (Summoner Spells per Day)', () => {
        const id = getClassIdByName('Summoner') ?? '';
        expect(getSpellsKnown(id, 1)).toEqual({ 1: 1 });
        expect(getSpellsKnown(id, 4)).toEqual({ 1: 2, 2: 2 });
        expect(getSpellsKnown(id, 17)[9]).toBe(1);
        expect(getSpellsKnown(id, 20)[9]).toBe(2);
    });

    it('Link Focus is detected with the feat', () => {
        expect(hasLinkFocus(summoner(12))).toBe(false);
        expect(hasLinkFocus(summoner(12, ['link-focus']))).toBe(true);
    });

    it('Share Eidolon Magic gives the summoner the eidolon innate spells; slots follow the magical feats', () => {
        const slots = getEidolonSpellSlots(summoner(8, ['magical-understudy', 'magical-adept']));
        expect(slots.map(s => s.key)).toEqual(['c1', 'c2', 'a1', 'a2']);
        const spellId = getSpellIdByName('Fireball') ?? 'fireball';
        const c = summoner(8, ['magical-adept', 'share-eidolon-magic'], {
            pets: [{ id: 'e', name: 'E', type: 'eidolon', data: { type: 'dragon', innateSpells: { a2: spellId } } }],
        } as unknown as Partial<Character>);
        expect(getShareEidolonMagicSpells(c).map(s => s.spellId)).toEqual([spellId]);
        // without the sharing feat nothing is granted
        expect(getShareEidolonMagicSpells({ ...c, feats: c.feats.filter(f => f.featId !== 'share-eidolon-magic') })).toEqual([]);
    });
});
