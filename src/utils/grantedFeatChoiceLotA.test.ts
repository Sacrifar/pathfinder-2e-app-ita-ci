import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { classes } from '../data';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { applyFeatSelection } from './featSelection';
import { getFeatPlanChoices } from './featPlanChoices';
import { isPlanChoiceRequired } from './planChoiceRequired';

beforeAll(async () => { await loadContentTranslations(); });
const byName = (name: string) => getFeats().find(f => f.name === name)!;
const fighter = (level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level } as Character);

describe('Lotto A: talenti che concedono un talento a scelta', () => {
    it('Signature Synergy offers exactly the four evolution feats of its text', () => {
        const feat = byName('Signature Synergy');
        const choices = parseFeatChoices(feat);
        expect(choices).toHaveLength(1);
        const options = getChoiceOptions(choices[0], fighter(14));
        const names = options.map(o => getFeatById(o)?.name ?? o.split('.').pop()).sort();
        expect(names).toEqual(['Airborne Form', 'Burrowing Form', 'Ever-Vigilant Senses', 'Hulking Size']);
        expect(parseGrantedItems(feat)).toHaveLength(1);
    });

    it('Signature Synergy: the pick stays in feats[].choices when the level goes down and up', () => {
        const feat = byName('Signature Synergy');
        const [choice] = parseFeatChoices(feat);
        const pick = getChoiceOptions(choice, fighter(14))[0];
        const next = applyFeatSelection(fighter(14), {
            feat, source: 'class', slotType: 'class', level: 14,
            choices: { [choice.flag]: pick }, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        expect(next).not.toBeNull();
        const entry = (c: Character) => c.feats.find(f => f.featId === (feat.rawId || feat.id))!;
        expect(JSON.stringify(entry(next).choices)).toContain(pick);
        const down = recalculateCharacter({ ...next, level: 5 });
        const up = recalculateCharacter({ ...down, level: 14 });
        expect(JSON.stringify(entry(up).choices)).toContain(pick);
    });

    it('Spell Trickster Dedication offers two choices of 4th-level spell trickster feats, never the Dedication', () => {
        const feat = byName('Spell Trickster Dedication');
        const choices = parseFeatChoices(feat);
        expect(choices).toHaveLength(2);
        const names = getChoiceOptions(choices[0], fighter(2)).map(id => getFeats().find(f => f.id === id)!);
        expect(names.length).toBeGreaterThan(0);
        expect(names.every(f => f.level === 4 && !f.name.includes('Dedication'))).toBe(true);
        expect(names.map(f => f.name)).toEqual(expect.arrayContaining(['Agile Hand', 'Shining Arms']));
        expect(names.map(f => f.name)).not.toContain('Smoldering Explosion');
    });

    it('Spell Trickster Dedication: "up to two": the second pick is optional and never repeats the first', () => {
        const feat = byName('Spell Trickster Dedication');
        const [a, b] = parseFeatChoices(feat);
        expect(a.optional).toBeUndefined();
        expect(b.optional).toBe(true);
        const agile = byName('Agile Hand');
        const ch = fighter(2);
        expect(getChoiceOptions(b, ch, { [a.flag]: agile.id })).not.toContain(agile.id);
        expect(getChoiceOptions(b, ch, {})).toContain(agile.id);
        // only one pick made: valid, one feat granted, nothing unresolved
        const next = applyFeatSelection(ch, {
            feat, source: 'class', slotType: 'class', level: 2,
            choices: { [a.flag]: agile.id }, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const granted = next.feats.filter(f => f.source === 'bonus' && f.grantedBy === feat.id);
        expect(granted.map(f => getFeatById(f.featId)?.id)).toEqual([agile.id]);
    });

    it('Spell Trickster Dedication: only the first plan slot counts as "choice required"', () => {
        const feat = byName('Spell Trickster Dedication');
        const ch = applyFeatSelection(fighter(2), {
            feat, source: 'class', slotType: 'class', level: 2, choices: {}, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
        const slots = getFeatPlanChoices(ch, labels).filter(s => s.id.includes('spellTricksterFeat'));
        expect(slots.map(s => s.optional)).toEqual([undefined, true]);
        // a Fighter meets no spell-casting prerequisite, so give the slots an option to make them answerable
        const answerable = slots.map(s => ({ ...s, options: [{ value: 'x', label: 'X' }] }));
        expect(answerable.map(s => isPlanChoiceRequired(s, ch.level))).toEqual([true, false]);
    });

    it('Spell Trickster Dedication grants both chosen feats and keeps them across level changes', () => {
        const feat = byName('Spell Trickster Dedication');
        const [a, b] = parseFeatChoices(feat);
        const agile = byName('Agile Hand'), arms = byName('Shining Arms');
        const next = applyFeatSelection(fighter(2), {
            feat, source: 'class', slotType: 'class', level: 2,
            choices: { [a.flag]: agile.id, [b.flag]: arms.id }, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const granted = (c: Character) => c.feats.filter(f => f.source === 'bonus' && f.grantedBy === feat.id).map(f => getFeatById(f.featId)?.id);
        expect(granted(next).sort()).toEqual([agile.id, arms.id].sort());
        const cycled = recalculateCharacter({ ...recalculateCharacter({ ...next, level: 1 }), level: 2 });
        expect(granted(cycled).sort()).toEqual([agile.id, arms.id].sort());
    });
});
