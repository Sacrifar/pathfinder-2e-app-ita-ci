import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { animalCompanionTemplates, computeAnimalCompanionCombat, getAnimalCompanionById } from '../data/pets';
import { getFeats } from '../data/pf2e-loader';
import {
    COMPANION_FEAT_IDS,
    chooseCompanionType,
    chooseIncredibleAdvancement,
    getCompanionAdvancement,
    normalizeCompanionTypeId,
    resolveCompanion,
    healCompanion,
} from './animalCompanion';

const combat = (typeId: string, level: number, stage?: 'young' | 'mature' | 'nimble' | 'savage', specialized = false) =>
    computeAnimalCompanionCombat(getAnimalCompanionById(typeId)!, level, stage, undefined, { specialized });

const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });

// Fresh character per call: no shared module state (vitest runs with isolate: false)
function makeRanger(level: number, feats: CharacterFeat[], incredibleChoice?: 'nimble' | 'savage', typeId = 'wolf'): Character {
    return {
        ...createEmptyCharacter(),
        level,
        feats,
        rangerCompanion: { companionTypeId: typeId, incredibleChoice, hitPoints: { current: 1, max: 1 } },
    };
}

describe('animal companion engine (Player Core)', () => {
    it('has the 16 Player Core types (plus the Burning Tundra megafauna and the feat-granted unicorn), each with Cha, a type skill and Int -4 base', () => {
        const megafauna = ['elephant', 'rhinoceros', 'triceratops', 'tyrannosaurus'];
        const ids = animalCompanionTemplates.map(t => t.id).filter(id => !megafauna.includes(id) && id !== 'unicorn').sort();
        expect(ids).toEqual([
            'ape', 'arboreal-sapling', 'badger', 'bat', 'bear', 'bird', 'boar', 'cat', 'crocodile',
            'dromaeosaur', 'horse', 'riding-drake', 'scorpion', 'shark', 'snake', 'wolf',
        ]);
        expect(animalCompanionTemplates.filter(t => t.uncommon).map(t => t.id).sort())
            .toEqual(['arboreal-sapling', 'elephant', 'rhinoceros', 'riding-drake', 'triceratops', 'tyrannosaurus', 'unicorn']);
        expect(animalCompanionTemplates.find(t => t.id === 'riding-drake')!.attributes.cha).toBe(2);
        expect(combat('wolf', 1).attributes.int).toBe(-4);
    });

    it('young wolf at level 1', () => {
        const c = combat('wolf', 1);
        expect(c.maxHP).toBe(14);            // 6 + (6 + 2)
        expect(c.armorClass).toBe(16);       // 10 + 3 + (2 + 1)
        expect(c.attacks[0]).toMatchObject({ attackBonus: 6, damage: '1d8+2' });
        expect(c.perception).toEqual({ rank: 'trained', modifier: 4 });
        expect(c.saves.fortitude.modifier).toBe(5);
        expect(c.saves.reflex.modifier).toBe(6);
        expect(c.saves.will.modifier).toBe(4);
        expect(c.size).toBe('small');
        expect(c.skills!.map(s => [s.id, s.rank, s.modifier])).toEqual([
            ['acrobatics', 'trained', 6],
            ['athletics', 'trained', 5],
            ['survival', 'trained', 4],
        ]);
    });

    it('mature wolf at level 4: grows, expert Perception and saves, two dice, type skill expert', () => {
        const c = combat('wolf', 4, 'mature');
        expect(c.size).toBe('medium');
        expect(c.maxHP).toBe(42);            // 6 + (6 + 3) x 4
        expect(c.armorClass).toBe(20);       // 10 + 4 + (2 + 4)
        expect(c.perception).toEqual({ rank: 'expert', modifier: 10 });
        expect(c.saves.fortitude.modifier).toBe(11);
        expect(c.saves.reflex.modifier).toBe(12);
        expect(c.attacks[0]).toMatchObject({ attackBonus: 10, damage: '2d8+3' });
        expect(c.attacks[0].traits).not.toContain('magical');
        const skills = Object.fromEntries(c.skills!.map(s => [s.id, [s.rank, s.modifier]]));
        expect(skills.survival).toEqual(['expert', 10]);
        expect(skills.intimidation).toEqual(['trained', 6]);
        expect(skills.stealth).toEqual(['trained', 10]);
    });

    it('savage bear at level 8: two size increases, +3 damage, magical, expert Athletics', () => {
        const c = combat('bear', 8, 'savage');
        expect(c.size).toBe('large');
        expect(c.attributes).toMatchObject({ str: 6, dex: 4, con: 4, wis: 3 });
        expect(c.maxHP).toBe(88);            // 8 + (6 + 4) x 8
        expect(c.armorClass).toBe(24);       // 10 + 4 + (2 + 8)
        expect(c.attacks[0]).toMatchObject({ attackBonus: 16, damage: '2d8+9' });
        expect(c.attacks[1]).toMatchObject({ attackBonus: 16, damage: '2d6+9', traits: ['agile', 'magical'] });
        const skills = Object.fromEntries(c.skills!.map(s => [s.id, [s.rank, s.modifier]]));
        expect(skills.athletics).toEqual(['expert', 18]);
        expect(skills.acrobatics).toEqual(['trained', 14]);
        expect(skills.intimidation).toEqual(['expert', 12]);
    });

    it('nimble cat at level 8: Dex +3 over young, expert Acrobatics, no extra AC beyond Dexterity', () => {
        const c = combat('cat', 8, 'nimble');
        expect(c.size).toBe('medium');
        expect(c.attributes).toMatchObject({ str: 4, dex: 6, con: 3, wis: 4 });
        expect(c.maxHP).toBe(76);            // 4 + (6 + 3) x 8
        expect(c.armorClass).toBe(26);       // 10 + 6 + (2 + 8)
        expect(c.attacks[0]).toMatchObject({ attackBonus: 16, damage: '2d6+6' });
        expect(c.skills!.find(s => s.id === 'acrobatics')).toMatchObject({ rank: 'expert', modifier: 18 });
    });

    it('specialized savage bear at level 16: expert attacks, master saves, 3 dice, extra damage doubled, Int -2', () => {
        const c = combat('bear', 16, 'savage', true);
        expect(c.attributes).toMatchObject({ str: 6, dex: 5, con: 4, wis: 3, int: -2 });
        expect(c.maxHP).toBe(168);           // 8 + 10 x 16
        expect(c.armorClass).toBe(33);       // 10 + 5 + (2 + 16)
        expect(c.perception).toEqual({ rank: 'master', modifier: 25 });
        expect(c.saves.fortitude).toEqual({ rank: 'master', modifier: 26 });
        expect(c.saves.reflex).toEqual({ rank: 'master', modifier: 27 });
        expect(c.attacks[0]).toMatchObject({ attackBonus: 26, damage: '3d8+12' });  // Str 6 + (4 + 16); 6 + 6
    });

    it('specialized is ignored below nimble or savage', () => {
        expect(combat('wolf', 10, 'mature', true)).toEqual(combat('wolf', 10, 'mature', false));
        expect(combat('wolf', 10, 'young', true)).toEqual(combat('wolf', 10, 'young', false));
    });

    it('riding drake keeps its Charisma; scorpion poison doubles when specialized; shark has no land speed', () => {
        expect(combat('riding-drake', 1).skills!.find(s => s.id === 'intimidation')!.modifier).toBe(5);  // Cha 2 + (2 + 1)
        expect(combat('scorpion', 4, 'mature').attacks[0].damage).toMatch(/\+ 1d4 poison$/);
        expect(combat('scorpion', 16, 'nimble', true).attacks[0].damage).toMatch(/^3d6\+\d+ \+ 2d4 poison$/);
        expect(combat('shark', 1).speed).toEqual({ land: 0, swim: 40 });
    });
});

describe('Ranger and Druid companion stage from feats', () => {
    const ranger = COMPANION_FEAT_IDS.ranger;
    const druid = COMPANION_FEAT_IDS.druid;

    it('feat ids exist in the data and belong to the right class', () => {
        const feats = getFeats();
        for (const id of [...Object.values(ranger), ...Object.values(druid)]) {
            expect(feats.find(f => f.rawId === id), id).toBeTruthy();
        }
    });

    it('goes young -> mature -> nimble/savage -> specialized with the ranger feats and back down with the level', () => {
        const feats = [
            feat(ranger.companion, 1), feat(ranger.mature, 6), feat(ranger.incredible, 10), feat(ranger.specialized, 16),
        ];
        const at = (level: number) => getCompanionAdvancement(makeRanger(level, feats, 'savage'), 'ranger');

        expect(at(5)).toMatchObject({ stage: 'young', specialized: false });
        expect(at(6)).toMatchObject({ stage: 'mature', specialized: false });
        expect(at(9)).toMatchObject({ stage: 'mature' });
        expect(at(10)).toMatchObject({ stage: 'savage', specialized: false });
        expect(at(16)).toMatchObject({ stage: 'savage', specialized: true });
        // Going down reverts, nothing is deleted
        expect(at(12)).toMatchObject({ stage: 'savage', specialized: false });
        expect(at(4)).toMatchObject({ stage: 'young' });
        expect(feats).toHaveLength(4);
    });

    it('uses the druid thresholds (4, 8, 14) and matches feats stored by slug', () => {
        const slugOf = (rawId: string) => getFeats().find(f => f.rawId === rawId)!.id;
        const feats = [feat(slugOf(druid.companion), 1), feat(slugOf(druid.mature), 4), feat(slugOf(druid.incredible), 8), feat(slugOf(druid.specialized), 14)];
        const c = (level: number): Character => ({
            ...createEmptyCharacter(), level, feats,
            druidCompanion: { companionTypeId: 'bear', incredibleChoice: 'nimble', hitPoints: { current: 5, max: 5 } },
        });
        expect(resolveCompanion(c(3), 'druid')).toMatchObject({ stage: 'young' });
        expect(resolveCompanion(c(4), 'druid')).toMatchObject({ stage: 'mature' });
        expect(resolveCompanion(c(8), 'druid')).toMatchObject({ stage: 'nimble', specialized: false });
        expect(resolveCompanion(c(14), 'druid')).toMatchObject({ stage: 'nimble', specialized: true });
    });

    it('stays mature until the incredible choice is made, and ignores specialized without nimble/savage', () => {
        const feats = [feat(ranger.companion, 1), feat(ranger.mature, 6), feat(ranger.incredible, 10), feat(ranger.specialized, 16)];
        const character = makeRanger(16, feats);
        expect(getCompanionAdvancement(character, 'ranger')).toEqual({ stage: 'mature', specialized: false, needsIncredibleChoice: true });
        const chosen = { ...character, ...chooseIncredibleAdvancement(character, 'ranger', 'nimble') };
        expect(getCompanionAdvancement(chosen, 'ranger')).toEqual({ stage: 'nimble', specialized: true, needsIncredibleChoice: false });
    });

    it('computes everything through the engine with the master level; no companion without the feat', () => {
        const feats = [feat(ranger.companion, 1)];
        const resolved = resolveCompanion(makeRanger(1, feats), 'ranger')!;
        expect(resolved.combat.maxHP).toBe(14);
        expect(resolved.combat.armorClass).toBe(16);
        // The saved 1/1 is a companion at full HP: it follows the derived maximum (followCompanionMaxHp, same rule as the character's HP)
        expect(resolved.hitPoints).toEqual({ current: 14, max: 14 });
        expect(resolved.abilities.map(a => a.kind)).toEqual(['sense', 'sense', 'support']);
        expect(resolveCompanion(makeRanger(1, []), 'ranger')).toBeUndefined();
    });

    it('choosing a type starts at full HP and healing stays within the derived maximum', () => {
        const base = { ...createEmptyCharacter(), level: 4, feats: [feat(ranger.companion, 1), feat(ranger.mature, 6)] };
        const picked = { ...base, ...chooseCompanionType(base, 'ranger', 'badger') };
        expect(picked.rangerCompanion).toMatchObject({ companionTypeId: 'badger', hitPoints: { current: 40, max: 40 } });  // 8 + 8 x 4
        const hurt = { ...picked, ...healCompanion(picked, 'ranger', -100) };
        expect(resolveCompanion(hurt, 'ranger')!.hitPoints.current).toBe(0);
        const healed = { ...hurt, ...healCompanion(hurt, 'ranger', 999) };
        expect(resolveCompanion(healed, 'ranger')!.hitPoints.current).toBe(40);
    });
});

describe('old companion ids', () => {
    it('map to Player Core types so old characters still load', () => {
        expect(normalizeCompanionTypeId('dog')).toBe('wolf');
        expect(normalizeCompanionTypeId('reptile')).toBe('crocodile');
        expect(normalizeCompanionTypeId('deer')).toBe('horse');
        expect(normalizeCompanionTypeId('bear_skeletal')).toBe('bear');
        expect(normalizeCompanionTypeId('bear_venom')).toBe('bear');
        expect(normalizeCompanionTypeId('wolf')).toBe('wolf');

        const legacy: Character = {
            ...createEmptyCharacter(),
            level: 1,
            feats: [feat(COMPANION_FEAT_IDS.ranger.companion, 1)],
            rangerCompanion: {
                companionTypeId: 'dog',
                stage: 'savage',  // old stored stage: ignored, the stage comes from the feats
                level: 5,
                bonusAbilities: [],
                hitPoints: { current: 9, max: 12 },
            },
        };
        const resolved = resolveCompanion(legacy, 'ranger')!;
        expect(resolved.typeId).toBe('wolf');
        expect(resolved.stage).toBe('young');
        expect(resolved.hitPoints).toEqual({ current: 9, max: 14 });
    });
});
