import { describe, it, expect, beforeAll } from 'vitest';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { applyFeatSelection } from './featSelection';
import {
    ARCHETYPE_ENTRY_FEATS, getArchetypeNameFromDedication, isArchetypeDedication, isArchetypeEntryFeat, isFeatOfArchetype,
    recalculateDedicationTracking, removeDedicationAndArchetypeFeats,
} from './archetypeDedication';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const MYTHIC = ['Apocalypse Rider', 'Archfiend', 'Ascended Celestial', 'Avenging Runelord', 'Beast Lord', 'Broken Chain', 'Eternal Legend',
    'Godling', 'Heroic Scion', 'Prophesied Monarch', 'Timewracked', 'Warshard Warrior', 'Wildspell'];

describe('Dedication recognition (dedications without the `archetype` trait)', () => {
    it.each([...MYTHIC, 'Sanguimancer'])('%s Dedication is an archetype Dedication', name => {
        const f = feat(`${name} Dedication`);
        expect(f).toBeDefined();
        expect(isArchetypeDedication(f)).toBe(true);
        expect(getArchetypeNameFromDedication(f.name)).toBe(name.toLowerCase());
    });

    it('does not treat unrelated "dedication" feats as archetype Dedications', () => {
        expect(isArchetypeDedication(feat('Unassuming Dedication'))).toBe(false);
        expect(isArchetypeDedication(feat('Dedication to the Five'))).toBe(false);
        expect(isArchetypeDedication(feat('Wizard Dedication'))).toBe(true);
    });

    it('mythic archetype feats count as members of their archetype', () => {
        expect(isFeatOfArchetype(feat('Lord of the Fiends'), 'archfiend')).toBe(true);
        expect(isFeatOfArchetype(feat('Echoing Fury'), 'timewracked')).toBe(true); // prerequisite chain: Temporal Fury -> Dedication
        expect(isFeatOfArchetype(feat('Transfusion'), 'sanguimancer')).toBe(true);
    });

    it('Avenging Runelord feats do not belong to the Runelord archetype (prerequisite "Avenging Runelord Dedication")', () => {
        expect(isFeatOfArchetype(feat('Shining Runes'), 'avenging runelord')).toBe(true);
        expect(isFeatOfArchetype(feat('Shining Runes'), 'runelord')).toBe(false);
        expect(isFeatOfArchetype(feat('Reliable Magic'), 'runelord')).toBe(false);
        const ch = {
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 14,
            feats: [
                { featId: feat('Runelord Dedication').id, level: 2, source: 'class' },
                { featId: feat('Shining Runes').id, level: 14, source: 'class' },
            ],
        } as unknown as Character;
        const out = removeDedicationAndArchetypeFeats(ch, feat('Runelord Dedication').id);
        expect(out.character.feats.map(f => f.featId)).toEqual([feat('Shining Runes').id]);
    });

    it('tracks the two-feat rule and removes the feats of a mythic archetype with its Dedication', () => {
        const ch = {
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 14,
            feats: [
                { featId: feat('Archfiend Dedication').id, level: 12, source: 'class' },
                { featId: feat('Lord of the Fiends').id, level: 14, source: 'class' },
                { featId: feat('Toughness').id, level: 1, source: 'general' },
            ],
        } as unknown as Character;
        expect(recalculateDedicationTracking(ch).archetypeDedications?.archfiend?.featsCount).toBe(2);
        const out = removeDedicationAndArchetypeFeats(ch, feat('Archfiend Dedication').id);
        expect(out.character.feats.map(f => f.featId)).toEqual([feat('Toughness').id]);
        expect(out.character.archetypeDedications?.archfiend).toBeUndefined();
    });

    it('removes a Sanguimancer Dedication with its feats and keeps the rest', () => {
        const ch = {
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 6,
            feats: [
                { featId: feat('Sanguimancer Dedication').id, level: 2, source: 'class' },
                { featId: feat('Blood Shield').id, level: 4, source: 'class' },
                { featId: feat('Reach Spell').id, level: 2, source: 'class' },
            ],
        } as unknown as Character;
        const out = removeDedicationAndArchetypeFeats(ch, feat('Sanguimancer Dedication').id);
        expect(out.character.feats.map(f => f.featId)).toEqual([feat('Reach Spell').id]);
    });
});

describe('Dedication removal: orphans and cascades', () => {
    const fighter = (level = 20) => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level }) as Character;
    const has = (c: Character, name: string) => c.feats.some(f => f.featId === feat(name).id || f.featId === feat(name).rawId);

    it('feats filed in the archetype folder go with the Dedication even when their prerequisite is a general feat or a long chain', () => {
        for (const [dedication, orphan] of [
            ['War Mage Dedication', 'Battlefield Arcana'],
            ['Student of Perfection Dedication', 'Perfect Ki Grandmaster'],
            ['Vigilante Dedication', 'Frightening Appearance'],
            ['Beast Gunner Dedication', 'Expert Beast Gunner Spellcasting'],
            ['Beast Gunner Dedication', 'Master Beast Gunner Spellcasting'],
            ['Ghoul Dedication', 'Grave Sight'],
            ['Celebrity Dedication', "You're an Embarrassment!"],
        ] as const) {
            const ch = { ...fighter(), feats: [
                { featId: feat(dedication).id, level: 2, source: 'class' },
                { featId: feat(orphan).id, level: 4, source: 'class' },
                { featId: feat('Toughness').id, level: 1, source: 'general' },
            ] } as unknown as Character;
            const out = removeDedicationAndArchetypeFeats(ch, feat(dedication).id).character;
            expect(has(out, orphan), `${orphan} stays after removing ${dedication}`).toBe(false);
            expect(has(out, 'Toughness')).toBe(true);
        }
    });

    it('does not remove class feats that sit in an archetype folder without the archetype trait', () => {
        const ch = { ...fighter(), feats: [
            { featId: feat('Warrior of Legend Dedication').id, level: 2, source: 'class' },
            { featId: feat("Needle in the Gods' Eyes").id, level: 4, source: 'class' },
        ] } as unknown as Character;
        const out = removeDedicationAndArchetypeFeats(ch, feat('Warrior of Legend Dedication').id).character;
        expect(has(out, "Needle in the Gods' Eyes")).toBe(true);
    });

    it('feats granted by other feats of the archetype are removed too (Vigilante: Social Purview grants Acrobat Dedication)', () => {
        const acrobat = feat('Acrobat Dedication');
        const social = feat('Social Purview');
        const ch = recalculateCharacter({ ...fighter(8), feats: [
            { featId: feat('Vigilante Dedication').id, level: 2, source: 'class', slotType: 'class' },
            { featId: social.id, level: 4, source: 'class', slotType: 'class' },
            { featId: acrobat.id, level: 4, source: 'bonus', slotType: 'class', grantedBy: social.id },
        ] } as unknown as Character);
        expect(ch.skills.find(s => s.name === 'Acrobatics')?.proficiency).not.toBe('untrained');
        const out = removeDedicationAndArchetypeFeats(ch, feat('Vigilante Dedication').id).character;
        expect(has(out, 'Acrobat Dedication')).toBe(false);
        expect(has(out, 'Social Purview')).toBe(false);
        expect(out.archetypeDedications?.acrobat).toBeUndefined();
        expect(recalculateCharacter(out).skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('untrained');
    });
});

describe('Dedication removal: spellcasting block returns to the baseline', () => {
    it('rebuilds the baseline without parking an empty entry below the dedication level', () => {
        const ded = feat('Cleric Dedication');
        for (const featId of [ded.id, ded.rawId!]) {
            const high = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
                feats: [{ featId, level: 2, source: 'class' }] });
            const low = recalculateCharacter({ ...high, level: 1 });
            expect(low.spellcasting?.archetypeCasting).toBeUndefined();
            expect(low.spellcasting?.dormantArchetypeEntries).toBeUndefined();
            expect(low.feats.some(f => f.featId === featId)).toBe(true);
            const again = recalculateCharacter({ ...low, level: 2 });
            expect(again.spellcasting?.archetypeBaseline).toEqual(high.spellcasting?.archetypeBaseline);
            expect(again.spellcasting?.dormantArchetypeEntries).toBeUndefined();
        }
    });

    it.each(['Cleric Dedication', 'Druid Dedication', 'Bard Dedication', 'Animist Dedication'])('%s leaves no tradition/type/key override on a Fighter', name => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4 });
        const ded = feat(name);
        const withDed = applyFeatSelection(base, { feat: ded, source: 'class', slotType: 'class', level: 2, grantedItems: undefined }, 99)!;
        const removed = recalculateCharacter(removeDedicationAndArchetypeFeats(withDed, ded.id).character);
        expect(removed.spellcasting?.tradition).toBe(base.spellcasting?.tradition);
        expect(removed.spellcasting?.spellcastingType).toBe(base.spellcasting?.spellcastingType);
        expect(removed.spellcasting?.keyAbility).toBe(base.spellcasting?.keyAbility);
        expect(removed.spellcasting?.proficiency).toBe(base.spellcasting?.proficiency);
        expect(removed.spellcasting?.archetypeCasting).toBeUndefined();
        expect(removed.spellcasting?.archetypeBaseline).toBeUndefined();
        expect(removed.spellcasting?.dormantArchetypeEntries).toEqual(base.spellcasting?.dormantArchetypeEntries);
    });
});

describe('Item archetypes without a Dedication (Gelid Shard, Splinter of Finality, Ursine Avenger Hood)', () => {
    it.each(Object.entries(ARCHETYPE_ENTRY_FEATS))('%s is the entry feat of the %s archetype, not a Dedication', (name, archetype) => {
        const f = feat(name);
        expect(isArchetypeEntryFeat(f)).toBe(true);
        expect(isArchetypeDedication(f)).toBe(false);
        expect(isFeatOfArchetype(f, archetype)).toBe(true);
    });
    it('the other feats of the archetype belong to it, those of other archetypes do not', () => {
        expect(isFeatOfArchetype(feat('Expert Snowcasting'), 'gelid shard')).toBe(true);
        expect(isFeatOfArchetype(feat('Icy Apotheosis'), 'gelid shard')).toBe(true);
        expect(isFeatOfArchetype(feat('Expert Snowcasting'), 'wizard')).toBe(false);
        expect(isArchetypeEntryFeat(feat('Toughness'))).toBe(false);
    });
});

describe('Italian names of archetype feats (unofficial translations)', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('Klingegeist (Klinge + Geist: "spirito della lama") and Primadonna have an Italian name', () => {
        expect(getContentNameIt('feat', 'Klingegeist')).toBe('Spettro della Lama');
        expect(getContentNameIt('feat', 'Primadonna')).toBe('Primadonna');
    });
});
