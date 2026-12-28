import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter } from '../types';
import { backgrounds } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { ensureBackgroundSkillFeat, getBackgroundSkillFeatSlug } from './backgroundSkillFeat';
import { recalculateCharacter } from './characterRecalculator';
import {
    ensureCloisteredDomainInitiate, getDomainInitiateSlots, setDomainInitiateChoice, getSelectedDomains, getDeityDomainIds,
} from './clericDomainSystem';
import { processClassSpellExtras, getCharacterFontSpells } from './classSpellExtras';
import { getDivineFontType } from './clericDivineFont';
import { getWidespreadFascinations, getWidespreadFeatSlots, setWidespreadFascination } from './necromancerThralls';
import { NECROMANCER_FEAT_IDS } from '../data/necromancerData';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';

const mk = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 1, ...over });

describe('Martial Disciple skill-dependent feat', () => {
    const bg = backgrounds.find(b => b.name === 'Martial Disciple')!;
    it('loader maps each skill to its feat', () => {
        expect(bg.skillFeatGrants).toEqual({ acrobatics: 'cat-fall', athletics: 'quick-jump' });
        expect(getBackgroundSkillFeatSlug(bg, 'Athletics')).toBe('quick-jump');
        expect(getBackgroundSkillFeatSlug(bg, undefined)).toBeUndefined();
    });
    it('grants and swaps the feat with the skill choice, idempotently', () => {
        const c = ensureBackgroundSkillFeat(mk({ backgroundId: bg.id, backgroundSkillChoice: 'acrobatics' }), [bg]);
        expect(c.feats.map(f => f.featId)).toEqual(['cat-fall']);
        expect(ensureBackgroundSkillFeat(c, [bg])).toBe(c);
        const sw = ensureBackgroundSkillFeat({ ...c, backgroundSkillChoice: 'athletics' }, [bg]);
        expect(sw.feats.map(f => f.featId)).toEqual(['quick-jump']);
        const none = ensureBackgroundSkillFeat({ ...sw, backgroundId: '' }, [bg]);
        expect(none.feats).toHaveLength(0);
    });
    it('recalculateCharacter applies it', () => {
        const r = recalculateCharacter(mk({ backgroundId: bg.id, backgroundSkillChoice: 'athletics' }));
        expect(r.feats.some(f => f.featId === 'quick-jump')).toBe(true);
    });
});

describe('Cleric domain initiate choice and divine font choice', () => {
    const cleric = (extra: Partial<Character> = {}) => ensureCloisteredDomainInitiate(
        mk({ classId: getClassIdByName('Cleric') ?? '', deityId: 'deity-gorum', ...extra }), true);
    it('lets the free Domain Initiate pick a domain, which becomes a selected domain', () => {
        const c = cleric();
        const [slot] = getDomainInitiateSlots(c);
        expect(slot).toMatchObject({ granted: true, domain: undefined });
        const dom = getDeityDomainIds(c)[0];
        const d = setDomainInitiateChoice(c, slot.index, dom);
        expect(getSelectedDomains(d)).toEqual([dom]);
        expect(setDomainInitiateChoice(c, slot.index, 'not-a-domain')).toBe(c);
    });
    it('divine font choice drives the font spells and type when the deity allows both', () => {
        expect(getCharacterFontSpells(mk({ deityId: 'deity-gorum' }))).toEqual(['heal']);
        expect(getCharacterFontSpells(mk({ deityId: 'deity-gorum', divineFontChoice: 'harm' }))).toEqual(['harm']);
        expect(getDivineFontType(mk({ deityId: 'deity-gorum', divineFontChoice: 'harm' }))).toBe('harmful');
    });
    it('processClassSpellExtras keeps working with the free feat', () => {
        const c = cleric({ spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } } });
        const [slot] = getDomainInitiateSlots(c);
        const d = setDomainInitiateChoice(c, slot.index, getDeityDomainIds(c)[0]);
        expect(processClassSpellExtras(d).spellcasting!.focusSpells!.length).toBeGreaterThan(0);
    });
});

describe('Necromancer feats', () => {
    const wf = NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION;
    it('stores the Widespread Fascination pick where the reader finds it', () => {
        const c = mk({ level: 4, classSpecializationId: ['4Y2Bt7bvuOeptAqS'], feats: [{ featId: wf, level: 2, source: 'class' }] });
        expect(getWidespreadFeatSlots(c)[0].fascination).toBeUndefined();
        const d = setWidespreadFascination(c, 0, 'blood');
        expect(getWidespreadFascinations(d)).toEqual(['blood']);
        expect(setWidespreadFascination(c, 0, 'bone')).toBe(c); // own fascination rejected
    });
    it('Final Union is gated by level and heightened to 10th rank', () => {
        const feats = [{ featId: 'final-union', level: 20, source: 'class' as const }];
        expect(getAllInnateSpellsForCharacter({ level: 19, feats })).toHaveLength(0);
        const [sp] = getAllInnateSpellsForCharacter({ level: 20, feats });
        expect(sp.heightenedRank).toBe(10);
    });
});
