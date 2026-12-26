import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import {
    createFamiliar,
    createAnimalCompanion,
    createEidolon,
    computeAnimalCompanionCombat,
    computeEidolonCombat,
    getAnimalCompanionById,
    getEidolonAttributes,
    getEidolonById,
    type EidolonAbilityBoosts,
    animalCompanionTemplates,
    eidolonTemplates,
    getAnimalCompanionAbilities,
    getEidolonAbilities,
} from '../data/pets';
import {
    calculateFamiliarStats,
    calculateCompanionStats,
    calculateEidolonStats,
    isFamiliarPet,
    isAnimalCompanionPet,
    isEidolonPet,
} from './petStats';

// Fresh master per test: no shared module state (vitest runs with isolate: false)
const makeMaster = (level: number): Character => ({ ...createEmptyCharacter(), level });

// Master with companion feats (slug or Foundry _id) taken at the given levels
const withFeats = (level: number, feats: [string, number][]): Character => ({
    ...makeMaster(level),
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const })),
});

describe('petStats', () => {
    it('calculates familiar stats from pet.data', () => {
        const master = makeMaster(3);
        const pet = createFamiliar('Corvo', ['fam-speech']);
        expect(isFamiliarPet(pet)).toBe(true);
        if (!isFamiliarPet(pet)) return;

        const stats = calculateFamiliarStats(pet, master);
        expect(stats.hp).toBe(15);
        expect(stats.perception).toBeGreaterThanOrEqual(4);
        expect(stats.stealth).toBeGreaterThanOrEqual(4);
        expect(stats.familiarAbilitiesCount).toBe(1);
    });

    it('young wolf at level 3: Player Core stat block, trained proficiencies', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 3);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');

        // Wolf: 6 type HP, Con +2 -> 6 + 8 x 3
        expect(pet.data.hitPoints).toEqual({ current: 30, max: 30 });

        const stats = calculateCompanionStats(pet, makeMaster(3))!;
        expect(stats.level).toBe(3);
        expect(stats.size).toBe('small');
        expect(stats.hitPoints).toEqual({ current: 30, max: 30 });
        // AC 10 + Dex 3 + trained (2 + 3)
        expect(stats.armorClass).toBe(18);
        expect(stats.perception).toEqual({ rank: 'trained', modifier: 6 });
        expect(stats.saves.fortitude).toEqual({ rank: 'trained', modifier: 7 });
        expect(stats.saves.reflex).toEqual({ rank: 'trained', modifier: 8 });
        expect(stats.saves.will).toEqual({ rank: 'trained', modifier: 6 });
        expect(stats.speed).toEqual({ land: 40 });
        // Jaws (finesse): Dex 3 + 5, 1d8 + Str 2
        expect(stats.attacks).toEqual([
            expect.objectContaining({ name: 'Jaws', nameIt: 'Fauci', attackBonus: 8, damage: '1d8+2', damageType: 'piercing' }),
        ]);
        // Stored data at creation comes from the same computation
        expect(pet.data.armorClass).toBe(stats.armorClass);
        expect(pet.data.attacks).toEqual(stats.attacks);
    });

    it('mature wolf at level 4: +1 attributes, bigger, expert Perception and saves, 2 dice', () => {
        const wolf = getAnimalCompanionById('wolf')!;
        const stats = computeAnimalCompanionCombat(wolf, 4, 'mature');
        expect(stats.size).toBe('medium');
        // Con 3: 6 + 9 x 4
        expect(stats.maxHP).toBe(42);
        // AC 10 + Dex 4 + trained (2 + 4)
        expect(stats.armorClass).toBe(20);
        expect(stats.perception).toEqual({ rank: 'expert', modifier: 10 });
        expect(stats.saves.fortitude).toEqual({ rank: 'expert', modifier: 11 });
        expect(stats.saves.reflex).toEqual({ rank: 'expert', modifier: 12 });
        expect(stats.attacks[0]).toMatchObject({ attackBonus: 10, damage: '2d8+3' });
    });

    it('stage comes from the feats, not from the stored value', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 4);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const storedMature = { ...pet, data: { ...pet.data, stage: 'mature' as const } };
        // No feat: young whatever is stored
        expect(calculateCompanionStats(storedMature, makeMaster(4))!.stage).toBe('young');
        // Mature Animal Companion (Druid) by slug and by Foundry _id
        expect(calculateCompanionStats(pet, withFeats(4, [['mature-animal-companion-druid', 4]]))!.armorClass).toBe(20);
        expect(calculateCompanionStats(pet, withFeats(4, [['yozSCfdLFHVBbTxj', 4]]))!.stage).toBe('mature');
    });

    it('stage: feats above the level are ignored, incredible keeps the nimble/savage choice', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 10);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const feats: [string, number][] = [['mature-animal-companion-ranger', 6], ['incredible-companion-ranger', 10]];
        const stageAt = (level: number, stored?: 'nimble' | 'savage') =>
            calculateCompanionStats({ ...pet, data: { ...pet.data, stage: stored ?? pet.data.stage } }, withFeats(level, feats))!.stage;

        expect(stageAt(5)).toBe('young');
        expect(stageAt(9, 'savage')).toBe('mature');
        expect(stageAt(10)).toBe('nimble');
        expect(stageAt(10, 'savage')).toBe('savage');
        // Archetype and class variants count too
        expect(calculateCompanionStats(pet, withFeats(10, [['imposing-destrier', 10]]))!.stage).toBe('nimble');
    });

    it('animal companion: lowering the master level lowers max HP and clamps current', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 5);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');

        const stats = calculateCompanionStats(pet, makeMaster(2))!;
        expect(stats.level).toBe(2);
        expect(stats.hitPoints).toEqual({ current: 22, max: 22 });
    });

    it('snake gets its own stat block (no loader dependency)', () => {
        const pet = createAnimalCompanion('Serpe', 'snake', 3);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const stats = calculateCompanionStats(pet, makeMaster(3))!;
        // Snake: 6 type HP, Con +1 -> 6 + 7 x 3
        expect(stats.hitPoints).toEqual({ current: 27, max: 27 });
        expect(stats.armorClass).toBe(18);
        expect(stats.speed).toEqual({ land: 20, climb: 20, swim: 20 });
    });

    it('eidolon shares the summoner HP pool and level', () => {
        const master: Character = { ...makeMaster(4), hitPoints: { current: 31, max: 46, temporary: 0 } };
        const pet = createEidolon('Angelo', 'angel', 4);
        expect(isEidolonPet(pet)).toBe(true);
        if (!isEidolonPet(pet)) return;

        const stats = calculateEidolonStats(pet, master)!;
        expect(stats.level).toBe(4);
        expect(stats.hitPoints).toEqual({ current: 31, max: 46 });
        expect(pet.data.armorClass).toBe(stats.armorClass);
    });

    it('beast eidolon at level 1', () => {
        const stats = computeEidolonCombat(getEidolonById('beast')!, 1);
        // AC 10 + min(Dex 2, cap 3) + 2 + trained (2 + 1)
        expect(stats.armorClass).toBe(17);
        expect(stats.size).toBe('medium');
        expect(stats.speed).toEqual({ land: 25 });
        expect(stats.perception).toEqual({ rank: 'trained', modifier: 4 });
        expect(stats.saves.fortitude).toEqual({ rank: 'expert', modifier: 8 });
        expect(stats.saves.reflex).toEqual({ rank: 'trained', modifier: 5 });
        expect(stats.saves.will).toEqual({ rank: 'expert', modifier: 6 });
        expect(stats.attacks).toEqual([
            expect.objectContaining({ name: 'Claw', nameIt: 'Artiglio', attackBonus: 7, damage: '1d8+4' }),
            expect.objectContaining({ name: 'Jaws', nameIt: 'Fauci', attackBonus: 7, damage: '1d6+4', traits: ['agile', 'finesse'] }),
        ]);
    });

    it('beast eidolon at level 5: expert unarmed attacks, Perception expert from 3', () => {
        const stats = computeEidolonCombat(getEidolonById('beast')!, 5);
        expect(stats.armorClass).toBe(21);
        expect(stats.perception).toEqual({ rank: 'expert', modifier: 10 });
        expect(stats.attacks[0]).toMatchObject({ attackBonus: 13, damage: '1d8+4' });
    });

    it('beast eidolon at level 11: expert defense, master Fortitude, weapon specialization', () => {
        const stats = computeEidolonCombat(getEidolonById('beast')!, 11);
        // AC 10 + 2 + 2 + expert (4 + 11)
        expect(stats.armorClass).toBe(29);
        expect(stats.saves.fortitude).toEqual({ rank: 'master', modifier: 20 });
        expect(stats.saves.reflex).toEqual({ rank: 'expert', modifier: 17 });
        expect(stats.saves.will).toEqual({ rank: 'expert', modifier: 16 });
        // Expert attacks: Str 4 + 15, damage + Str 4 + specialization 2
        expect(stats.attacks[0]).toMatchObject({ attackBonus: 19, damage: '1d8+6' });
    });

    it('companion abilities: support benefit always, advanced maneuver once nimble or savage', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 8);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const ids = (feats: [string, number][], stage?: 'nimble' | 'savage') =>
            calculateCompanionStats({ ...pet, data: { ...pet.data, stage: stage ?? pet.data.stage } }, withFeats(8, feats))!
                .abilities.map(a => a.id);

        expect(ids([])).toEqual(['ac-wolf-low-light', 'ac-wolf-scent', 'ac-wolf-support']);
        expect(ids([['mature-animal-companion-druid', 4]])).toEqual(['ac-wolf-low-light', 'ac-wolf-scent', 'ac-wolf-support']);
        expect(ids([['incredible-companion-druid', 8]])).toEqual(['ac-wolf-low-light', 'ac-wolf-scent', 'ac-wolf-support', 'ac-wolf-takedown']);
        expect(ids([['incredible-companion-druid', 8]], 'savage')).toContain('ac-wolf-takedown');
        expect(pet.data.specialAbilities.map(a => a.id)).toEqual(['ac-wolf-low-light', 'ac-wolf-scent', 'ac-wolf-support']);
    });

    it('eidolon ability boosts: +1 below +4, half a step (two boosts) from +4', () => {
        const angel = getEidolonById('beast')!;
        const boosts: EidolonAbilityBoosts = { 5: ['str', 'dex', 'con', 'wis'], 10: ['str', 'dex', 'con', 'cha'] };

        // Str +4: the 5th level boost is partial, the 10th level one completes it
        expect(getEidolonAttributes(angel, 5, boosts)).toEqual({ str: 4, dex: 3, con: 4, int: -1, wis: 2, cha: 0 });
        expect(getEidolonAttributes(angel, 10, boosts)).toEqual({ str: 5, dex: 4, con: 4, int: -1, wis: 2, cha: 1 });
        // Boosts above the level are kept but ignored
        expect(getEidolonAttributes(angel, 9, boosts)).toEqual(getEidolonAttributes(angel, 5, boosts));

        // Dex +3 raises AC (cap 3), Wis +2 raises Perception
        const stats = computeEidolonCombat(angel, 5, boosts);
        expect(stats.armorClass).toBe(22);
        expect(stats.perception.modifier).toBe(11);
        expect(stats.attacks[0]).toMatchObject({ attackBonus: 13, damage: '1d8+4' });
        // Level 10: expert attacks 4 + 10 + Str 5; damage Str 5 + weapon specialization 2
        expect(computeEidolonCombat(angel, 10, boosts).attacks[0]).toMatchObject({ attackBonus: 19, damage: '1d8+7' });
    });

    it('eidolon stats read the stored ability boosts', () => {
        const pet = createEidolon('Angelo', 'angel', 5);
        if (!isEidolonPet(pet)) throw new Error('expected eidolon');
        const boosted = { ...pet, data: { ...pet.data, abilityBoosts: { 5: ['dex' as const] } } };
        expect(calculateEidolonStats(pet, makeMaster(5))!.armorClass).toBe(21);
        expect(calculateEidolonStats(boosted, makeMaster(5))!.armorClass).toBe(22);
        expect(calculateEidolonStats(boosted, makeMaster(5))!.attributes.dex).toBe(3);
    });

    it('horse: young size Medium or Large picked by the player, other types ignore it', () => {
        const pet = createAnimalCompanion('Cavallo', 'horse', 4);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const withSize = (baseSize: 'medium' | 'large', mature = false) =>
            calculateCompanionStats({ ...pet, data: { ...pet.data, baseSize } },
                withFeats(4, mature ? [['cavalier-dedication', 2], ['impressive-mount', 4]] : []))!.size;

        expect(calculateCompanionStats(pet, makeMaster(4))!.size).toBe('medium');
        expect(withSize('large')).toBe('large');
        // Mature grows only Medium or smaller companions
        expect(withSize('medium', true)).toBe('large');
        expect(withSize('large', true)).toBe('large');

        const wolf = createAnimalCompanion('Lupo', 'wolf', 4);
        if (!isAnimalCompanionPet(wolf)) throw new Error('expected animal companion');
        expect(calculateCompanionStats({ ...wolf, data: { ...wolf.data, baseSize: 'large' } }, makeMaster(4))!.size).toBe('small');
    });

    it('specialized savage wolf at level 16 (Player Core): expert attacks, master saves, 3 dice, double extra damage', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 16);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const feats: [string, number][] = [['incredible-companion-ranger', 10], ['specialized-companion-ranger', 16]];
        const stats = (specializations: ('wrecker' | 'racer' | 'daredevil' | 'tracker')[], extraFeats: [string, number][] = []) =>
            calculateCompanionStats(
                { ...pet, data: { ...pet.data, stage: 'savage', specializations } },
                withFeats(16, [...feats, ...extraFeats])
            )!;

        // Savage: Str 5, Dex 5, Con 4, Wis 3; specialized Dex +1 and Int +2 (-4 -> -2), Wrecker Str +1
        const wrecker = stats(['wrecker']);
        expect(wrecker.attributes).toEqual({ str: 6, dex: 6, con: 4, int: -2, wis: 3, cha: 0 });
        expect(wrecker.attacks[0]).toMatchObject({ attackBonus: 26, damage: '3d8+12' });
        expect(wrecker.perception).toEqual({ rank: 'master', modifier: 25 });
        expect(wrecker.saves.fortitude).toEqual({ rank: 'master', modifier: 26 });
        expect(wrecker.armorClass).toBe(34);
        expect(wrecker.abilities.map(a => a.id)).toEqual(expect.arrayContaining(['ac-specialized', 'ac-spec-wrecker']));

        // Racer: Con +1, legendary Fortitude, +10 feet
        const racer = stats(['racer']);
        expect(racer.saves.fortitude).toEqual({ rank: 'legendary', modifier: 29 });
        expect(racer.speed.land).toBe(50);
        // Daredevil: Dex +1 and expert unarmored defense
        expect(stats(['daredevil']).armorClass).toBe(37);

        // One feat, one specialization: the second pick is kept but ignored; a second feat applies it
        expect(stats(['tracker', 'wrecker']).attributes.str).toBe(5);
        expect(stats(['tracker', 'wrecker'], [['specialized-companion-ranger', 16]]).attributes.str).toBe(6);
    });

    it('companion skills by stage and specialization (Player Core)', () => {
        const skillRanks = (templateId: string, level: number, feats: [string, number][], data: object = {}) => {
            const pet = createAnimalCompanion('QA', templateId, level);
            if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
            const stats = calculateCompanionStats({ ...pet, data: { ...pet.data, ...data } }, withFeats(level, feats))!;
            return Object.fromEntries(stats.skills!.map(skill => [skill.id, `${skill.rank} ${skill.modifier}`]));
        };

        // Young wolf: Acrobatics, Athletics and its type skill Survival; level 1 trained = +3
        expect(skillRanks('wolf', 1, [])).toEqual({ acrobatics: 'trained 6', athletics: 'trained 5', survival: 'trained 4' });
        // Mature: Intimidation and Stealth trained, Survival (type skill) expert
        expect(skillRanks('wolf', 4, [['mature-animal-companion-druid', 4]])).toEqual({
            acrobatics: 'trained 10', athletics: 'trained 9', intimidation: 'trained 6', stealth: 'trained 10', survival: 'expert 10',
        });
        // Savage + Tracker at 16: Athletics expert, Survival master (already expert from its type)
        const tracker = skillRanks('wolf', 16, [['incredible-companion-ranger', 10], ['specialized-companion-ranger', 16]],
            { stage: 'savage', specializations: ['tracker'] });
        expect(tracker.athletics).toBe('expert 25');
        expect(tracker.survival).toBe('master 26');
        // Bully bear: Cha +3, Intimidation (type skill) master, Athletics expert (not from its type)
        const bully = skillRanks('bear', 16, [['incredible-companion-druid', 8], ['specialized-companion-druid', 14]],
            { stage: 'savage', specializations: ['bully'] });
        expect(bully.intimidation).toBe('master 25');
        expect(bully.athletics).toBe('expert 27');  // Str 3 + savage 3 + Bully 1
        // Daredevil: Acrobatics master
        expect(skillRanks('cat', 16, [['incredible-companion-druid', 8], ['specialized-companion-druid', 14]],
            { stage: 'nimble', specializations: ['daredevil'] }).acrobatics).toMatch(/^master/);
    });

    it('auspice (Auspicious Mount): Int +2, Wis +1, Religion expert, +20/+25 HP, wings', () => {
        const pet = createAnimalCompanion('Destriero', 'horse', 16);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const champion = withFeats(16, [['imposing-destrier', 10], ['auspicious-mount', 16]]);
        const auspice = (auspiceTrait?: 'celestial' | 'monitor') =>
            calculateCompanionStats({ ...pet, data: { ...pet.data, specializations: ['auspice'], auspiceTrait } }, champion)!;

        // Nimble horse: Str 5, Dex 5, Con 4, Wis 3; specialized Dex +1, Int +2; auspice Int +2, Wis +1
        const celestial = auspice('celestial');
        expect(celestial.attributes).toEqual({ str: 5, dex: 6, con: 4, int: 0, wis: 4, cha: 0 });
        // 8 + (6 + 4) x 16 + 20 + 5 (celestial)
        expect(celestial.hitPoints.max).toBe(193);
        expect(auspice('monitor').hitPoints.max).toBe(188);
        expect(celestial.speed).toEqual({ land: 40, fly: 40 });
        expect(celestial.skills!.find(skill => skill.id === 'religion')).toMatchObject({ id: 'religion', rank: 'expert', modifier: 24, nameIt: 'Religione' });
        expect(celestial.abilities.map(a => a.id)).toContain('ac-spec-auspice');

        // Without its own feat the auspice is not available
        const druid = withFeats(16, [['incredible-companion-druid', 8], ['specialized-companion-druid', 14]]);
        expect(calculateCompanionStats({ ...pet, data: { ...pet.data, specializations: ['auspice'] } }, druid)!.abilities.map(a => a.id))
            .not.toContain('ac-spec-auspice');
    });

    it('peerless mascot (Peerless Mascot Companion): Warfare Lore, extra HP by level, climb and swim Speeds', () => {
        const commander = (level: number) => withFeats(level, [['battle-hardened-companion', 10], ['hH2utNrlunNjpkKF', 16]]);
        const stats = (templateId: string, level: number) => {
            const pet = createAnimalCompanion('Mascotte', templateId, level);
            if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
            return calculateCompanionStats({ ...pet, data: { ...pet.data, specializations: ['peerless-mascot'] } }, commander(level))!;
        };

        const wolf = stats('wolf', 18);
        expect(wolf.speed).toEqual({ land: 40, climb: 40, swim: 40 });
        // Int -4 + 2 (specialized) + 2 (peerless mascot), expert at 18
        expect(wolf.skills!.find(skill => skill.id === 'warfare-lore')).toMatchObject({ id: 'warfare-lore', rank: 'expert', modifier: 22, nameIt: 'Sapienza (Guerra)' });
        // Nimble wolf Con 4: 6 + 10 x 18 + 25
        expect(wolf.hitPoints.max).toBe(211);
        expect(stats('wolf', 20).hitPoints.max).toBe(6 + 10 * 20 + 30);
        // A greater Speed (bird fly 60) sets land, climb and swim to it
        expect(stats('bird', 16).speed).toEqual({ land: 60, fly: 60, climb: 60, swim: 60 });
    });

    it('megafauna companion (Mammoth Lord): only the Mammoth Lord feats advance it, indomitable or savage', () => {
        const mammothLord: [string, number][] = [
            ['mammoth-lord-dedication', 4], ['mature-megafauna-companion', 6], ['incredible-megafauna-companion', 8],
            ['gigantic-megafauna-companion', 12], ['specialized-megafauna-companion', 14],
        ];
        const companion = (templateId: string, level: number, data: object) => {
            const pet = createAnimalCompanion('Megafauna', templateId, level);
            if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
            return { ...pet, data: { ...pet.data, ...data } };
        };

        // Dire wolf (wolf statistics) at 8: indomitable by default; Con +2, Str/Dex/Wis +1 on top of mature
        const direWolf = calculateCompanionStats(companion('wolf', 8, { megafauna: true }), withFeats(8, mammothLord))!;
        expect(direWolf.stage).toBe('indomitable');
        expect(direWolf.attributes).toMatchObject({ str: 4, dex: 5, con: 5, wis: 3 });
        expect(direWolf.hitPoints.max).toBe(6 + 11 * 8);
        expect(direWolf.size).toBe('large');
        expect(direWolf.attacks[0]).toMatchObject({ attackBonus: 15, damage: '2d8+7' });
        expect(direWolf.skills!.find(skill => skill.id === 'athletics')).toMatchObject({ rank: 'expert', modifier: 16 });
        expect(direWolf.abilities.map(a => a.id)).toContain('ac-wolf-takedown');
        // Savage is the other choice; nimble is not offered
        expect(calculateCompanionStats(companion('wolf', 8, { megafauna: true, stage: 'savage' }), withFeats(8, mammothLord))!.stage).toBe('savage');
        expect(calculateCompanionStats(companion('wolf', 8, { megafauna: true, stage: 'nimble' }), withFeats(8, mammothLord))!.stage).toBe('indomitable');

        // Feats of the other archetypes do not advance a megafauna, and the Mammoth Lord ones only advance it
        expect(calculateCompanionStats(companion('wolf', 8, { megafauna: true }), withFeats(8, [['mature-animal-companion-druid', 4]]))!.stage).toBe('young');
        expect(calculateCompanionStats(companion('wolf', 8, {}), withFeats(8, mammothLord))!.stage).toBe('young');

        // A Small type can start Medium only as megafauna; Gigantic makes it Huge from 12th level
        expect(calculateCompanionStats(companion('wolf', 4, { megafauna: true, baseSize: 'medium' }), withFeats(4, mammothLord))!.size).toBe('medium');
        expect(calculateCompanionStats(companion('wolf', 4, { baseSize: 'medium' }), makeMaster(4))!.size).toBe('small');
        expect(calculateCompanionStats(companion('elephant', 11, { megafauna: true }), withFeats(11, mammothLord))!.size).toBe('large');
        expect(calculateCompanionStats(companion('elephant', 12, { megafauna: true }), withFeats(12, mammothLord))!.size).toBe('huge');

        // Specialized Megafauna Companion: bully, racer, tracker or wrecker only
        const wrecker = calculateCompanionStats(companion('elephant', 14, { megafauna: true, specializations: ['ambusher', 'wrecker'] }), withFeats(14, mammothLord))!;
        expect(wrecker.abilities.map(a => a.id)).toEqual(expect.arrayContaining(['ac-spec-wrecker']));
        expect(wrecker.abilities.map(a => a.id)).not.toContain('ac-spec-ambusher');
        // Indomitable extra damage 3 -> 6 once specialized; 3 dice; elephant Str 3 + 2 + Wrecker 1
        expect(wrecker.attacks[0].damage).toBe('3d8+12');
    });

    it('new Player Core and megafauna types have their stat blocks', () => {
        expect(computeAnimalCompanionCombat(getAnimalCompanionById('boar')!, 1).attacks[0]).toMatchObject({ name: 'Tusk', damage: '1d8+3' });
        expect(computeAnimalCompanionCombat(getAnimalCompanionById('rhinoceros')!, 1)).toMatchObject({ size: 'large', speed: { land: 30 }, maxHP: 8 + 9 });
        for (const id of ['elephant', 'triceratops', 'tyrannosaurus']) {
            expect(getAnimalCompanionById(id)!.attacks.map(a => a.name)).toContain('Foot');
        }
    });

    it('Animal Trainer companion: Performance instead of the type skill and of one increase per step', () => {
        const trainer: [string, number][] = [
            ['animal-trainer-dedication', 2], ['mature-trained-companion', 6], ['splendid-companion', 12],
            ['specialized-companion-animal-trainer', 18],
        ];
        const stats = (level: number, data: object = {}, feats = trainer) => {
            const pet = createAnimalCompanion('Lupo', 'wolf', level);
            if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
            return calculateCompanionStats({ ...pet, data: { ...pet.data, trainedAnimal: true, ...data } }, withFeats(level, feats))!;
        };
        const ranks = (s: ReturnType<typeof stats>) => Object.fromEntries(s.skills!.map(skill => [skill.id, skill.rank]));

        // Dedication: Performance trained instead of Survival (the wolf's skill); Cha +0 + 2 + 2
        expect(ranks(stats(2))).toEqual({ acrobatics: 'trained', athletics: 'trained', performance: 'trained' });
        expect(stats(2).skills!.find(skill => skill.id === 'performance')!.modifier).toBe(4);

        // Mature Trained Companion: Performance expert instead of one mature increase (the type's skill by default)
        const mature = stats(6);
        expect(mature.stage).toBe('mature');
        expect(ranks(mature)).toEqual({ acrobatics: 'trained', athletics: 'trained', intimidation: 'trained', stealth: 'trained', performance: 'expert' });
        expect(ranks(stats(6, { performanceInsteadOfMature: 'stealth' }))).toMatchObject({ survival: 'trained' });
        expect(ranks(stats(6, { performanceInsteadOfMature: 'stealth' })).stealth).toBeUndefined();
        // Mesmerizing Performance from mature, never the type's advanced maneuver
        expect(mature.abilities.map(a => a.id)).toContain('ac-mesmerizing-performance');
        expect(stats(12).abilities.map(a => a.id)).not.toContain('ac-wolf-takedown');

        // Splendid Companion: Performance master instead of Acrobatics (nimble) or Athletics (savage)
        expect(ranks(stats(12))).toMatchObject({ acrobatics: 'trained', performance: 'master' });
        expect(ranks(stats(12, { stage: 'savage' }))).toMatchObject({ athletics: 'trained', performance: 'master' });

        // Specialized Companion (Animal Trainer): Performance legendary instead of one specialization increase
        const bully = ranks(stats(18, { stage: 'savage', specializations: ['bully'] }));
        expect(bully).toMatchObject({ athletics: 'trained', intimidation: 'expert', performance: 'legendary' });
        expect(ranks(stats(18, { stage: 'savage', specializations: ['bully'], performanceInsteadOfSpecialization: 'intimidation' })))
            .toMatchObject({ athletics: 'expert', intimidation: 'trained', performance: 'legendary' });

        // The other feats do not advance it, and the Animal Trainer feats only advance it
        expect(stats(6, {}, [['mature-animal-companion-druid', 4]]).stage).toBe('young');
        const plain = createAnimalCompanion('Lupo', 'wolf', 6);
        if (!isAnimalCompanionPet(plain)) throw new Error('expected animal companion');
        expect(calculateCompanionStats(plain, withFeats(6, trainer))!.stage).toBe('young');
    });

    it('specializations need a specialized companion feat at or below the level', () => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 15);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const stored = { ...pet, data: { ...pet.data, specializations: ['wrecker' as const] } };
        const master = withFeats(15, [['incredible-companion-ranger', 10], ['Fai5VMyrtOrYC5JL', 16]]);
        expect(calculateCompanionStats(stored, master)!.attacks[0].damage).toBe('2d8+6');  // nimble: Str 4 + 2
        expect(calculateCompanionStats(stored, { ...master, level: 16 })!.attacks[0].damage).toBe('3d8+9');  // Wrecker Str 5 + 4
    });

    it('type guards reject other pet types', () => {
        const familiar = createFamiliar('Gatto');
        expect(isAnimalCompanionPet(familiar)).toBe(false);
        expect(isEidolonPet(familiar)).toBe(false);
    });
});

describe('companion and eidolon abilities (Player Core / Secrets of Magic)', () => {
    it('wolf has senses, the support benefit and Takedown (nimble or savage), no invented abilities', () => {
        const wolf = getAnimalCompanionById('wolf')!;
        const ids = (stage: 'young' | 'mature' | 'nimble' | 'savage') => getAnimalCompanionAbilities(wolf, stage).map(a => a.id);
        expect(ids('young').some(id => id.includes('pack-attack'))).toBe(false);
        expect(ids('young')).not.toContain('ac-wolf-takedown');
        expect(ids('mature')).not.toContain('ac-wolf-takedown');
        expect(ids('nimble')).toContain('ac-wolf-takedown');
        expect(ids('savage')).toContain('ac-wolf-takedown');
        expect(wolf.specialAbilities.find(a => a.kind === 'advanced-maneuver')!.name).toContain('Takedown');
    });

    it('every companion type has a support benefit and an advanced maneuver, with Italian text', () => {
        for (const template of animalCompanionTemplates) {
            const kinds = template.specialAbilities.map(a => a.kind);
            expect(kinds.filter(k => k === 'support'), template.id).toHaveLength(1);
            expect(kinds.filter(k => k === 'advanced-maneuver'), template.id).toHaveLength(1);
            for (const ability of template.specialAbilities) {
                expect(ability.nameIt, `${template.id}/${ability.id}`).toBeTruthy();
                expect(ability.descriptionIt, `${template.id}/${ability.id}`).toBeTruthy();
            }
        }
    });

    it('eidolon abilities appear at level 1, 7 and 17', () => {
        for (const template of eidolonTemplates) {
            expect(template.abilities.map(a => a.minLevel)).toEqual([1, 7, 17]);
            expect(getEidolonAbilities(template, 1)).toHaveLength(1);
            expect(getEidolonAbilities(template, 6)).toHaveLength(1);
            expect(getEidolonAbilities(template, 7)).toHaveLength(2);
            expect(getEidolonAbilities(template, 16)).toHaveLength(2);
            expect(getEidolonAbilities(template, 17)).toHaveLength(3);
        }
        const angel = getEidolonById('angel')!;
        expect(getEidolonAbilities(angel, 20).map(a => a.name)).toEqual(['Hallowed Strikes', "Traveler's Aura", 'Angelic Mercy']);
        // The eidolon card reads them from the computed stats
        const pet = createEidolon('Angelo', 'angel', 7);
        if (!isEidolonPet(pet)) throw new Error('expected eidolon');
        expect(calculateEidolonStats(pet, makeMaster(7))!.abilities.map(a => a.name)).toEqual(['Hallowed Strikes', "Traveler's Aura"]);
    });
});

describe('PF correnti del compagno al cambio di livello (followCompanionMaxHp)', () => {
    const wolf = (level: number, hp: { current: number; max: number }) => {
        const pet = createAnimalCompanion('Lupo', 'wolf', 4);
        if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
        const saved = { ...pet, data: { ...pet.data, hitPoints: hp } };
        return calculateCompanionStats(saved, makeMaster(level))!.hitPoints;
    };

    it('un compagno a PF pieni segue il nuovo massimo quando sale di livello', () => {
        const atLevel4 = wolf(4, { current: 1, max: 1 }).max; // stored current 1 = max 1: full
        const atLevel10 = wolf(10, { current: atLevel4, max: atLevel4 });
        expect(atLevel10.max).toBeGreaterThan(atLevel4);
        expect(atLevel10.current).toBe(atLevel10.max);
    });

    it('un compagno ferito mantiene i PF correnti (non diventa pieno)', () => {
        const max4 = wolf(4, { current: 1, max: 1 }).max;
        const hurt = wolf(10, { current: max4 - 10, max: max4 });
        expect(hurt.current).toBe(max4 - 10);
        expect(hurt.max).toBeGreaterThan(max4);
    });

    it('scendendo di livello i PF correnti si limitano al nuovo massimo', () => {
        const max10 = wolf(10, { current: 1, max: 1 }).max;
        const down = wolf(4, { current: max10, max: max10 });
        expect(down.current).toBe(down.max);
        expect(down.max).toBeLessThan(max10);
    });
});

// Player Core, Arboreal Sapling, Throw Rock: «throws it with a ranged rock Strike that deals a base of 1d6 bludgeoning damage with a
// range increment of 30 feet. The damage is 2d6 for a mature arboreal sapling and 3d6 for a specialized one.» The maneuver comes at
// nimble or savage; the +2 / +3 of those stages is for its unarmed attacks, the rock is not one. «Its attacks become magical»
// (nimble, savage) is for every attack: the rock is magical.
describe('Arboreal Sapling, Throw Rock: a ranged rock Strike once it knows the maneuver', () => {
    const sapling = getAnimalCompanionById('arboreal-sapling')!;
    const rock = (combat: ReturnType<typeof computeAnimalCompanionCombat>) => combat.attacks.find(a => a.name === 'Rock');

    it('young and mature have no rock; a trained animal never learns the maneuver', () => {
        expect(rock(computeAnimalCompanionCombat(sapling, 1))).toBeUndefined();
        expect(rock(computeAnimalCompanionCombat(sapling, 4, 'mature'))).toBeUndefined();
        expect(rock(computeAnimalCompanionCombat(sapling, 8, 'savage', undefined, { trainedAnimal: true }))).toBeUndefined();
    });

    it.each(['nimble', 'savage'] as const)('%s: 2d6 + Strength, Dexterity to hit, range increment 30 feet, bludgeoning', stage => {
        const combat = computeAnimalCompanionCombat(sapling, 8, stage);
        const branch = combat.attacks.find(a => a.name === 'Branch')!;
        const proficiency = branch.attackBonus - combat.attributes.str;
        expect(rock(combat)).toEqual({
            // «Roccia» as the creatures' Rock Strike and the «Lancio di Roccia» maneuver on the same card; thrown: why it adds Strength
            name: 'Rock', nameIt: 'Roccia', actionCost: null,
            attackBonus: combat.attributes.dex + proficiency,
            damage: `2d6+${combat.attributes.str}`, damageType: 'bludgeoning', traits: ['thrown', 'range-increment-30', 'magical'],
        });
    });

    it('specialized: 3d6 + Strength', () => {
        const combat = computeAnimalCompanionCombat(sapling, 16, 'savage', undefined, { specializations: ['bully'] });
        expect(rock(combat)!.damage).toBe(`3d6+${combat.attributes.str}`);
    });
});
