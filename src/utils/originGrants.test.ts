import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getBackgrounds, getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getOriginChoices, visibleOriginChoices, HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX } from './originGrants';
import { chosenFeats } from './__fixtures__/chosenFeats';

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;
const background = (name: string) => getBackgrounds().find(b => b.name === name)!.id;
const featId = (name: string) => getFeats().find(f => f.name === name)!.id;
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1, ancestryId: ancestry('Human'), ...extra } as Character);

describe('heritage GrantItem feats', () => {
    it('Ambitious Human gets Fleet (+5 Speed) and loses it when the heritage changes', () => {
        const ch = build({ heritageId: heritage('Ambitious Human') });
        expect(ch.feats).toContainEqual(expect.objectContaining({ featId: featId('Fleet'), source: 'heritage', grantedBy: HERITAGE_GRANT_PREFIX + heritage('Ambitious Human') }));
        const plain = build({});
        expect(ch.speed.land).toBe(plain.speed.land + 5);

        const changed = recalculateCharacter({ ...ch, heritageId: heritage('Skilled Human') });
        expect(changed.feats.some(f => f.featId === featId('Fleet'))).toBe(false);
        expect(changed.speed.land).toBe(plain.speed.land);
    });

    it('stays granted at every level (builder mode) and is not duplicated by repeated recalculation', () => {
        const ch = build({ heritageId: heritage('Ambitious Human'), level: 10 });
        const again = recalculateCharacter(recalculateCharacter({ ...ch, level: 1 }));
        expect(again.feats.filter(f => f.featId === featId('Fleet'))).toHaveLength(1);
    });

    it('Defensive Automaton gets Toughness', () => {
        const ch = build({ ancestryId: ancestry('Automaton'), heritageId: heritage('Defensive Automaton') });
        expect(ch.feats.some(f => f.featId === featId('Toughness') && f.source === 'heritage')).toBe(true);
    });

    it('drops a ChoiceSet heritage feat of a previous heritage (Ancient Elf dedication)', () => {
        const ch = build({
            ancestryId: ancestry('Elf'), heritageId: heritage('Cavern Elf'),
            feats: [{ featId: 'fighter-dedication', level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: heritage('Ancient Elf') }],
        });
        expect(ch.feats.some(f => f.featId === 'fighter-dedication')).toBe(false);
    });
});

describe('heritage ChoiceSets', () => {
    it.each(['Elemental Heart Dwarf', 'Elementheart Kobold', 'Deep Fetchling', 'Kijimuna Gnome', 'Mottle-Coat Centaur', 'Warden Human (BB)', 'Old-Blood Vishkanya', 'Steadfast Tanuki'])(
        '%s offers its choice', name => {
            expect(getOriginChoices('heritage', heritage(name)).length).toBeGreaterThan(0);
        });

    it('Elementheart Kobold: the chosen element gives the resistance', () => {
        const [choice] = getOriginChoices('heritage', heritage('Elementheart Kobold'));
        expect(choice.options.length).toBeGreaterThan(1);
        const pick = choice.options[0].value;
        const ch = build({ ancestryId: ancestry('Kobold'), heritageId: heritage('Elementheart Kobold'), heritageChoices: { [choice.flag]: pick }, level: 4 });
        const none = build({ ancestryId: ancestry('Kobold'), heritageId: heritage('Elementheart Kobold'), level: 4 });
        expect(ch.resistances.length).toBeGreaterThan(none.resistances.length);
    });

    it('Old-Blood Vishkanya: the feat choice is granted', () => {
        const choices = getOriginChoices('heritage', heritage('Old-Blood Vishkanya'));
        const featChoice = choices.find(c => c.options.some(o => o.featId))!;
        const option = featChoice.options.find(o => o.featId)!;
        const ch = build({ ancestryId: ancestry('Vishkanya'), heritageId: heritage('Old-Blood Vishkanya'), heritageChoices: { [featChoice.flag]: option.value } });
        expect(ch.feats.some(f => f.featId === option.featId && f.source === 'heritage')).toBe(true);
    });
});

describe('background rules', () => {
    it('Corpse Stitcher offers its feat choice and grants the pick', () => {
        const [choice] = getOriginChoices('background', background('Corpse Stitcher'));
        expect(choice.flag).toBe('feat');
        expect(choice.options.map(o => o.featId)).toEqual([featId('Risky Surgery'), featId('Stitch Flesh')]);
        const none = build({ backgroundId: background('Corpse Stitcher') });
        expect(none.feats.some(f => f.grantedBy?.startsWith(BACKGROUND_GRANT_PREFIX))).toBe(false);
        const ch = build({ backgroundId: background('Corpse Stitcher'), backgroundChoices: { feat: choice.options[1].value } });
        expect(ch.feats).toContainEqual(expect.objectContaining({ featId: featId('Stitch Flesh'), grantedBy: BACKGROUND_GRANT_PREFIX + background('Corpse Stitcher') }));
        // Changing background drops it
        const other = recalculateCharacter({ ...ch, backgroundId: background('Acolyte'), backgroundChoices: undefined });
        expect(other.feats.some(f => f.featId === featId('Stitch Flesh'))).toBe(false);
    });

    it('object-valued options (Conservator: skill + feat) grant the feat', () => {
        const [choice] = getOriginChoices('background', background('Conservator'));
        const option = choice.options.find(o => o.featId === featId('Quick Repair'))!;
        const ch = build({ backgroundId: background('Conservator'), backgroundChoices: { [choice.flag]: option.value } });
        expect(ch.feats.some(f => f.featId === featId('Quick Repair'))).toBe(true);
    });

    it('Brevic Noble: the lineage choice is offered and its predicated feat granted', () => {
        const [choice] = getOriginChoices('background', background('Brevic Noble'));
        expect(choice.options.map(o => o.value)).toContain('garess');
        const ch = build({ backgroundId: background('Brevic Noble'), backgroundChoices: { [choice.flag]: 'garess' } });
        expect(ch.feats.some(f => f.featId === featId('Specialty Crafting'))).toBe(true);
    });

    it('Magical Experiment: the energy choice is shown only for resistant skin', () => {
        const choices = getOriginChoices('background', background('Magical Experiment'));
        const first = choices[0];
        expect(visibleOriginChoices(choices, {}).map(c => c.flag)).toEqual([first.flag]);
        expect(visibleOriginChoices(choices, { [first.flag]: 'resistant-skin' }).length).toBeGreaterThan(1);
    });

    it('granted languages: Osprey Spellcaster knows Thassilonian, Isgeri Reclaimer gets one more slot', () => {
        expect(build({ backgroundId: background('Osprey Spellcaster') }).languages).toContain('Thassilonian');
        const base = build({}).unassignedLanguageSlots ?? 0;
        expect(build({ backgroundId: background('Isgeri Reclaimer') }).unassignedLanguageSlots).toBe(base + 1);
    });
});

describe('junk granted entries from older versions', () => {
    it('migrateCharacter drops unresolved dynamic ids; recalculation drops non-feat grants', () => {
        const migrated = migrateCharacter({
            ...createEmptyCharacter(),
            feats: [
                { featId: 'feat}', level: 1, source: 'bonus', grantedBy: 'ancestral-paragon' },
                { featId: 'quickened', level: 20, source: 'bonus', grantedBy: 'weapon-supremacy' },
                { featId: 'toughness', level: 1, source: 'general' },
            ],
        });
        expect(migrated.feats.map(f => f.featId)).toEqual(['quickened', 'toughness']);
        const ch = recalculateCharacter({ ...migrated, classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestry('Human'), level: 20 });
        expect(chosenFeats(ch.feats).map(f => f.featId)).toEqual(['toughness']);
    });
});
