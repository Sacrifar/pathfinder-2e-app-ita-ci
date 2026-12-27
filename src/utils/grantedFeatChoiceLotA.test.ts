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
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { checkSlotFeatPrerequisites } from './featOffers';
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

    describe('Advanced Element Control: impulses only of the kinetic element the character has', () => {
        const elements = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];
        const withGate = (element: string, level = 8) => {
            const gate: Record<string, string> = element ? { elementOne: getClassFeatureByName(element + ' Gate')!.id } : {};
            return take(take(fighter(level), 'Kineticist Dedication', 2, gate), 'Through the Gate', 4);
        };
        const box = (ch: Character) => getFeatPlanChoices(ch, labels).find(s => s.id.endsWith('-advancedElementControl'))!;
        const offered = (ch: Character) => box(ch).options.map(o => getFeatById(o.value)!);

        it.each(['', 'Fire', 'Water', 'Earth', 'Air', 'Metal', 'Wood'])('gate «%s»', element => {
            const feats = offered(take(withGate(element), 'Advanced Element Control', 8));
            const own = element.toLowerCase();
            const impulses = feats.filter(f => f.traits.includes('impulse'));
            for (const f of impulses) expect.soft(f.traits.filter(t => elements.includes(t)).every(t => t === own), f.name).toBe(true);
            expect(feats.every(f => f.level <= 4 && f.category === 'class' && f.traits.includes('kineticist'))).toBe(true);
            // Every impulse of that element alone, up to half level, is still there
            const all = getFeats().filter(f => f.category === 'class' && f.traits.includes('kineticist') && f.traits.includes('impulse') && f.level <= 4
                && own && f.traits.includes(own) && !f.traits.includes('composite'));
            expect(impulses.map(f => f.id)).toEqual(expect.arrayContaining(all.map(f => f.id)));
            expect(all.length > 0).toBe(!!element);
            // The feats that are not impulses stay (Voice of Elements, no prerequisite), and so does the impulse without an element
            expect(feats.map(f => f.id)).toEqual(expect.arrayContaining(['voice-of-elements', 'command-elemental']));
            // Lava Leap (earth and fire) needs both elements, and the feat gives no second one
            expect(feats.map(f => f.id)).not.toContain('lava-leap');
        });

        it('the whole list of a Fire kineticist at 8th', () => {
            expect(offered(take(withGate('Fire'), 'Advanced Element Control', 8)).map(f => f.id).sort()).toEqual([
                'blazing-wave', 'burning-jet', 'command-elemental', 'elemental-familiar-kineticist', 'eternal-torch', 'flying-flame', 'kinetic-activation',
                'safe-elements', 'scorching-column', 'thermal-nimbus', 'versatile-blasts', 'voice-of-elements', 'weapon-infusion',
            ]);
        });

        it('slug or Foundry id, saved and opened again, down to 1st and back: the pick stays', () => {
            for (const featId of ['advanced-element-control', 'ztRfsRDE7hdGbgG0']) {
                const taken = take(withGate('Fire'), 'Advanced Element Control', 8);
                const ch = { ...taken, feats: taken.feats.map(f => getFeatById(f.featId)?.id === 'advanced-element-control' ? { ...f, featId } : f) };
                expect(offered(ch).map(f => f.id)).toEqual(expect.arrayContaining(['blazing-wave']));
                const picked = box(ch).select(ch, 'blazing-wave');
                for (const sheet of [picked, prepareStoredCharacter(picked), recalculateCharacter({ ...recalculateCharacter({ ...picked, level: 1 }), level: 8 })]) {
                    expect(box(sheet).value).toBe('blazing-wave');
                    expect(sheet.feats.filter(f => getFeatById(f.featId)?.id === 'blazing-wave')).toHaveLength(1);
                    expect(offered(sheet).map(f => f.id)).not.toContain('winter-sleet');
                }
            }
        });

        it('a saved impulse of another element is never deleted', () => {
            const ch = take(withGate('Fire'), 'Advanced Element Control', 8, { advancedElementControl: 'winter-sleet' });
            const opened = prepareStoredCharacter(ch);
            expect(box(opened).value).toBe('winter-sleet');
            expect(opened.feats.some(f => getFeatById(f.featId)?.id === 'winter-sleet')).toBe(true);
        });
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

    const dedication = 'Spell Trickster Dedication';
    const caster = (name: string, level = 4) => take(initializeSpellcastingForClass({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === name)!.id, level,
    }), dedication, 2);

    it('checks one named spell in the class slot as in both Spell Trickster boxes', () => {
        const ch = caster('Wizard');
        for (const name of ['Shining Arms', 'Barrier Shield', 'Agile Hand', 'Wild Lights']) {
            const feat = byName(name);
            expect(checkSlotFeatPrerequisites(feat, ch, ch).met, name).toBe(false);
            for (const box of boxes(ch)) expect(box.options.map(o => o.value)).not.toContain(feat.id);
        }
        const book = { ...ch, wizardSpellbook: { spells: [{ spellId: 'light', rank: 0, source: 'learned' as const }] } };
        expect(boxes(book)[0].options.map(o => o.value).sort()).toEqual(['shining-arms', 'wild-lights']);
        expect(checkSlotFeatPrerequisites(byName('Wild Lights'), book, book).met).toBe(true);
    });

    it('offers the class list without daily preparations and respects the rank of the slot', () => {
        for (const name of ['Cleric', 'Druid', 'Animist']) {
            const ch = caster(name);
            const prepared = { ...ch, spellcasting: { ...ch.spellcasting!, knownSpells: [getSpellBySlug('light')!.id] } };
            for (const sheet of [ch, prepared, ch]) {
                for (const box of boxes(sheet)) {
                    const ids = box.options.map(o => o.value);
                    expect(ids, name).toEqual(expect.arrayContaining(['shining-arms', 'wild-lights', 'tracing-sigil']));
                    expect(ids.includes('barrier-shield')).toBe(name !== 'Druid');
                    // The Impostor in Hidden Places grants Telekinetic Hand even at the dedication's level.
                    for (const id of ['agile-hand', 'forceful-push']) {
                        expect(ids.includes(id), name).toBe(name === 'Animist');
                    }
                    for (const feat of getFeats().filter(f => f.level === 4 && f.prerequisites.includes(dedication))) {
                        expect(checkSlotFeatPrerequisites(feat, sheet, sheet).met, feat.name).toBe(ids.includes(feat.id));
                    }
                }
            }
        }
    });
    const checkSingle = (ch: Character, expected: string[]) => {
        expect(ch).not.toBeNull();
        expect(boxes(ch).map(b => b.value)).toEqual(expected);
        expect(ch.feats.filter(f => f.grantedBy === 'spell-trickster-dedication').map(f => getFeatById(f.featId)?.id)).toEqual(['agile-hand']);
    };

    it('keeps the first Spell Trickster answer when both slots submit the same feat by slug and ID', () => {
        const ch = take(fighter(2), dedication, 2, { spellTricksterFeatA: 'agile-hand', spellTricksterFeatB: byName('Agile Hand').rawId! });
        checkSingle(ch, ['agile-hand', '']);
        expect(boxes(boxes(ch)[1].select(ch, 'tracing-sigil')).map(b => b.value)).toEqual(['agile-hand', 'tracing-sigil']);
    });

    it('keeps the previously answered box when a single Spell Trickster answer repeats it', () => {
        const ch = take(fighter(2), dedication, 2, { spellTricksterFeatB: 'agile-hand' });
        checkSingle(take(ch, dedication, 2, { spellTricksterFeatA: byName('Agile Hand').rawId! }), ['', 'agile-hand']);
    });

    it('clears only the edited box if a stale plan menu replaces a distinct answer with a duplicate', () => {
        const ch = take(fighter(2), dedication, 2, { spellTricksterFeatA: 'tracing-sigil', spellTricksterFeatB: 'agile-hand' });
        const changed = boxes(ch)[0].select(ch, byName('Agile Hand').rawId!);
        checkSingle(changed, ['', 'agile-hand']);
        expect(boxes(ch).map(b => b.value)).toEqual(['tracing-sigil', 'agile-hand']);
    });

    it('repairs duplicate Spell Trickster answers and grants when opening a save', () => {
        const ch = take(fighter(2), dedication, 2, { spellTricksterFeatA: 'agile-hand' });
        const child = ch.feats.find(f => f.grantedBy === 'spell-trickster-dedication')!;
        for (const choiceMap of [undefined, { spellTricksterFeatA: 'agile-hand', 'spell-trickster-dedication_spellTricksterFeatB_1': byName('Agile Hand').rawId! }]) {
            const feats = ch.feats.map(f => f === child ? f : { ...f, choiceMap, choices: ['agile-hand', byName('Agile Hand').rawId!] });
            const saved = { ...ch, feats: [...feats, { ...child }] };
            const opened = prepareStoredCharacter(saved);
            checkSingle(opened, ['agile-hand', '']);
            checkSingle(prepareStoredCharacter(opened), ['agile-hand', '']);
            checkSingle(recalculateCharacter(saved), ['agile-hand', '']);
        }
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
