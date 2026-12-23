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
import { getClassFeatureByName } from '../data/classFeatures';
import { getSpellModificationsFor } from './spellModifications';
import { getSpellBySlug } from './spellSlug';

beforeAll(async () => { await loadContentTranslations(); });
const byName = (name: string) => getFeats().find(f => f.name === name)!;
const fighter = (level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level } as Character);
const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const take = (ch: Character, name: string, level: number, choices: Record<string, string> = {}) => {
    const feat = byName(name);
    return applyFeatSelection(ch, { feat, source: 'class', slotType: 'class', level, choices, grantedItems: parseGrantedItems(feat) }, 0)!;
};
const trickster = (level: number, ...spells: string[]) => {
    const ch = fighter(level);
    return take({ ...ch, spellcasting: { ...ch.spellcasting!, tradition: 'arcane', spellcastingType: 'prepared',
        knownSpells: spells.map(s => getSpellBySlug(s)!.id) } }, 'Spell Trickster Dedication', level);
};
const boxes = (ch: Character) => getFeatPlanChoices(ch, labels).filter(s => s.id.includes('spellTricksterFeat'));

describe('Lotto A: talenti che concedono un talento a scelta', () => {
    it('Signature Synergy limits the four evolutions to the slot level minus four', () => {
        const feat = byName('Signature Synergy');
        const choices = parseFeatChoices(feat);
        expect(choices).toHaveLength(1);
        const names = (slot: number) => getFeatPlanChoices(take(fighter(20), feat.name, slot), labels)[0].options.map(o => o.label).sort();
        expect(names(14)).toEqual(['Burrowing Form', 'Hulking Size']);
        expect(names(16)).toEqual(['Airborne Form', 'Burrowing Form', 'Hulking Size']);
        expect(names(20)).toEqual(['Airborne Form', 'Burrowing Form', 'Ever-Vigilant Senses', 'Hulking Size']);
        expect(getChoiceOptions(choices[0], fighter(14))).toHaveLength(2);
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

    it('Through the Gate offers non-impulses and only the dedication element even when planning ahead', () => {
        const offered = (element: string) => {
            const gate: Record<string, string> = element ? { elementOne: getClassFeatureByName(element + ' Gate')!.id } : {};
            const base = take(fighter(4), 'Kineticist Dedication', 2, gate);
            // Extended Kinesis also requires the separate Base Kinesis archetype feat.
            const ch = take({ ...base, feats: [...base.feats, { featId: 'base-kinesis', level: 4, source: 'bonus' }] }, 'Through the Gate', 4);
            return getFeatPlanChoices({ ...ch, level: 1 }, labels).find(s => s.id.endsWith('-throughTheGate'))!.options.map(o => o.value).sort();
        };
        for (const element of ['', 'Fire', 'Water', 'Earth', 'Air', 'Metal', 'Wood']) {
            const expected = getFeats().filter(f => f.category === 'class' && f.traits.includes('kineticist') && f.level <= 2
                && (!f.traits.includes('impulse') || f.traits.includes(element.toLowerCase())));
            expect(offered(element), element).toEqual(expected.map(f => f.id).sort());
        }
    });

    it('Spell Trickster checks the spell in both boxes at every level, including Remaster names', () => {
        for (const level of [2, 3, 4, 20]) {
            const slots = boxes(trickster(level, 'telekinetic-hand', 'light'));
            expect(slots).toHaveLength(2);
            for (const s of slots) expect(s.options.map(o => o.value).sort()).toEqual(['agile-hand', 'forceful-push', 'shining-arms', 'wild-lights']);
        }
        expect(boxes(trickster(4)).map(s => s.options)).toEqual([[], []]);
    });

    it('Spell Trickster allows B first and grants both modifications at level 2, inactive only below it', () => {
        const empty = trickster(2, 'shield', 'sigil');
        const one = boxes(empty)[1].select(empty, 'barrier-shield');
        expect(boxes(one)[0].options.map(o => o.value)).toEqual(['tracing-sigil']);
        // A picker still open with the old options must not be able to save a duplicate.
        expect(boxes(empty)[0].select(one, 'barrier-shield')).toBe(one);
        const both = boxes(one)[0].select(one, 'tracing-sigil');
        const mods = (ch: Character) => ['shield', 'sigil'].flatMap(s => getSpellModificationsFor(ch, s).map(m => m.feat));
        expect(mods(both)).toEqual(['barrier-shield', 'tracing-sigil']);
        const down = recalculateCharacter({ ...both, level: 1 });
        expect(mods(down)).toEqual([]);
        expect(mods(recalculateCharacter({ ...down, level: 2 }))).toEqual(mods(both));
    });

    it('Spell Trickster grants do not unlock another dedication and B alone leaves A empty', () => {
        const ch = take(fighter(2), 'Spell Trickster Dedication', 2, { spellTricksterFeatB: 'barrier-shield' });
        expect.soft(boxes(ch).map(b => b.value)).toEqual(['', 'barrier-shield']);
        expect(ch.archetypeDedications?.['spell trickster']?.featsCount).toBe(1);
    });

    it('Spell Trickster can return to one and zero modifications even on saves with positional choices only', () => {
        const both = take(fighter(2), 'Spell Trickster Dedication', 2, { spellTricksterFeatA: 'tracing-sigil', spellTricksterFeatB: 'barrier-shield' });
        const legacy = { ...both, feats: both.feats.map(f => ({ ...f, choiceMap: undefined })) };
        const one = boxes(legacy)[0].select(legacy, '');
        expect(getSpellModificationsFor(one, 'sigil')).toEqual([]);
        expect(getSpellModificationsFor(one, 'shield').map(m => m.feat)).toEqual(['barrier-shield']);
        const empty = boxes(one)[1].select(one, '');
        expect(getSpellModificationsFor(empty, 'shield')).toEqual([]);
        expect(boxes(empty).map(b => b.value)).toEqual(['', '']);
    });

    it('rejects duplicate Spell Trickster picks submitted together by slug and Foundry ID', () => {
        const feat = byName('Spell Trickster Dedication');
        expect(applyFeatSelection(fighter(2), {
            feat, source: 'class', slotType: 'class', level: 2, grantedItems: parseGrantedItems(feat),
            choices: { spellTricksterFeatA: 'agile-hand', spellTricksterFeatB: byName('Agile Hand').rawId! },
        }, 0)).toBeNull();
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
        expect(a.optional).toBe(true);
        expect(b.optional).toBe(true);
        const agile = byName('Agile Hand');
        const ch = fighter(2);
        expect(getChoiceOptions(b, ch, { [a.flag]: agile.id })).not.toContain(agile.id);
        expect(getChoiceOptions(a, ch, { [b.flag]: agile.rawId! })).not.toContain(agile.id);
        expect(getChoiceOptions(b, ch, {})).toContain(agile.id);
        // only one pick made: valid, one feat granted, nothing unresolved
        const next = applyFeatSelection(ch, {
            feat, source: 'class', slotType: 'class', level: 2,
            choices: { [a.flag]: agile.id }, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const granted = next.feats.filter(f => f.source === 'bonus' && f.grantedBy === feat.id);
        expect(granted.map(f => getFeatById(f.featId)?.id)).toEqual([agile.id]);
    });

    it('Spell Trickster Dedication: neither slot counts as "choice required"', () => {
        const feat = byName('Spell Trickster Dedication');
        const ch = applyFeatSelection(fighter(2), {
            feat, source: 'class', slotType: 'class', level: 2, choices: {}, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const slots = boxes(ch);
        expect(slots.map(s => s.optional)).toEqual([true, true]);
        // a Fighter meets no spell-casting prerequisite, so give the slots an option to make them answerable
        const answerable = slots.map(s => ({ ...s, options: [{ value: 'x', label: 'X' }] }));
        expect(answerable.map(s => isPlanChoiceRequired(s, ch.level))).toEqual([false, false]);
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
