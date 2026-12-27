import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { applyFeatSelection } from './featSelection';
import {
    getHeritagePickFeat, removeHeritagePickFeats, isHeritagePickFeat, getOwnedFeatIds,
    isInnateFeatSource, getHeritageFeatChoices, getHeritageFeatOptions,
} from './heritageFeatChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { ensureOriginGrantedFeats } from './originGrants';

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const human = (): Character => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    heritageId: getHeritages().find(h => h.name === 'Versatile Human')!.id,
}) as Character;

describe('heritage-picked feat (Versatile Human / Ancient Elf)', () => {
    it('is stored with the heritage tag and its choices, and gives the Lore skill', () => {
        const base = human();
        const lore = byName('Additional Lore');
        const choiceFlag = parseFeatChoices(lore)[0]?.flag;
        expect(choiceFlag).toBeTruthy();
        const key = `${lore.id}_${choiceFlag}_0`;
        const out = applyFeatSelection(base, {
            feat: lore, source: 'heritage', slotType: 'ancestry', level: 1, choices: { [key]: 'Sailing' }, grantedBy: base.heritageId,
        }, 0)!;
        const pick = getHeritagePickFeat(out);
        expect(pick?.grantedBy).toBe(base.heritageId);
        expect(pick?.choices).toEqual(['Sailing']);
        expect(out.skills.some(s => /sailing/i.test(s.name))).toBe(true);
        // the origin-grant pass keeps the pick of the current heritage
        expect(getHeritagePickFeat(ensureOriginGrantedFeats(recalculateCharacter(out)))).toBeDefined();
    });

    it('does not merge into an Additional Lore the character already took elsewhere', () => {
        const base = human();
        const lore = byName('Additional Lore');
        const withOwn: Character = { ...base, feats: [{ featId: lore.rawId || lore.id, level: 1, source: 'skill', slotType: 'skill', choices: ['Cooking'] }] };
        const out = applyFeatSelection(withOwn, {
            feat: lore, source: 'heritage', slotType: 'ancestry', level: 1, choices: { x: 'Sailing' }, grantedBy: base.heritageId,
        }, 0)!;
        expect(out.feats.filter(f => f.featId === lore.rawId || f.featId === lore.id)).toHaveLength(2);
        expect(out.feats.find(f => f.source === 'skill')?.choices).toEqual(['Cooking']);
    });

    it('removeHeritagePickFeats drops the pick and the feats it granted, keeping the rest', () => {
        const ch: Character = {
            ...human(),
            feats: [
                { featId: 'additional-lore', level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: 'H1' },
                { featId: 'x-granted', level: 1, source: 'bonus', grantedBy: 'additional-lore' },
                { featId: 'fleet', level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: 'heritage-grant:H1' },
                { featId: 'keep', level: 1, source: 'ancestry', slotType: 'ancestry' },
            ],
        };
        expect(isHeritagePickFeat(ch.feats[0])).toBe(true);
        expect(isHeritagePickFeat(ch.feats[2])).toBe(false);
        const out = removeHeritagePickFeats(ch);
        expect(out.feats.map(f => f.featId)).toEqual(['fleet', 'keep']);
        expect(removeHeritagePickFeats(out)).toBe(out);
    });
});

describe('Elfo Antico (Ancient Elf): Dedizione multiclasse al livello 1', () => {
    const elf = (): Character => ({
        ...human(),
        ancestryId: ancestries.find(a => a.name === 'Elf')!.id,
        heritageId: getHeritages().find(h => h.name === 'Ancient Elf')!.id,
    });

    it('il retaggio ha lo slot della scelta e il picker offre le Dedizioni (anche di livello 2) tranne quella della propria classe', () => {
        const ch = elf();
        expect(isInnateFeatSource(ch.heritageId!)).toBe(true);
        const options = getHeritageFeatOptions(getHeritageFeatChoices(ch.heritageId!)[0], ch);
        expect(options.length).toBeGreaterThan(20);
        expect(options.every(f => f.traits.includes('dedication') && f.traits.includes('multiclass'))).toBe(true);
        expect(options.some(f => f.level === 2)).toBe(true);
        expect(options.some(f => f.name === 'Fighter Dedication')).toBe(false);
        expect(options.some(f => f.name === 'Wizard Dedication')).toBe(true);
    });

    it('la scelta finisce in feats con source heritage e grantedBy = retaggio, e resiste a ricalcolo e concessioni di origine', () => {
        const base = elf();
        const dedication = byName('Wizard Dedication');
        const out = applyFeatSelection(base, {
            feat: dedication, source: 'heritage', slotType: 'ancestry', level: 1, grantedBy: base.heritageId,
        }, 0)!;
        const pick = getHeritagePickFeat(out);
        expect(pick?.featId === dedication.id || pick?.featId === dedication.rawId).toBe(true);
        expect(pick?.source).toBe('heritage');
        expect(pick?.grantedBy).toBe(base.heritageId);
        const settled = ensureOriginGrantedFeats(recalculateCharacter(out));
        expect(getHeritagePickFeat(settled)?.grantedBy).toBe(base.heritageId);
        expect(settled.archetypeDedications && Object.keys(settled.archetypeDedications).length).toBeGreaterThan(0);
    });

    it('Versatile Human resta sul talento generico (nessuna Dedizione)', () => {
        const ch = human();
        const options = getHeritageFeatOptions(getHeritageFeatChoices(ch.heritageId!)[0], ch);
        expect(options.length).toBeGreaterThan(0);
        expect(options.every(f => f.level === 1 && f.traits.includes('general'))).toBe(true);
        expect(options.some(f => f.traits.includes('dedication'))).toBe(false);
    });
});

describe('re-picking the heritage feat', () => {
    it('does not count the pick being replaced as already owned', () => {
        const lore = byName('Additional Lore');
        const c = createEmptyCharacter();
        c.feats = [{ featId: lore.rawId || lore.id, level: 1, source: 'heritage' }];
        expect(getOwnedFeatIds(c).has(lore.id)).toBe(true);
        expect(getOwnedFeatIds(c, lore.rawId || lore.id).has(lore.id)).toBe(false);
    });
});
