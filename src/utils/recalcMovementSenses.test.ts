import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getBackgrounds, getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { getAncestrySizeOptions, getCharacterSize, getLanguageChoices, stackModifiers } from './recalcMovementSenses';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;
const background = (name: string) => getBackgrounds().find(b => b.name === name)!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const g = getGear().find(x => x.name === name)!;
    return { id: g.id, name: g.name, bulk: 0, worn: true, ...extra };
};
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 1, ancestryId: ancestry('Human'), ...extra } as Character);

describe('speeds (BaseSpeed / FlatModifier)', () => {
    it('Hindering stacks with armor, stops at 5 and vanishes on removal without creating movement types', () => {
        const armor = getArmor().find(a => a.name === 'Lamellar Breastplate')!;
        const ch = build({ equippedArmor: armor.id, ancestryId: ancestry('Merfolk') });
        expect(ch.speed).toEqual({ land: 5, swim: 15 });
        expect(recalculateCharacter(ch).speed).toEqual(ch.speed);
        expect(recalculateCharacter({ ...ch, equippedArmor: undefined }).speed).toEqual({ land: 5, swim: 25 });
        const strong = build({ equippedArmor: armor.id, abilityBaseScores: { str: 18, con: 10, dex: 10, cha: 10, int: 10, wis: 10 } });
        expect(strong.abilityScores.str).toBeGreaterThanOrEqual(16);
        expect(strong.speed).toEqual({ land: 20 });
    });

    it('Hindering survives Unburdened Iron on all five armors and applies once to fixed and derived speeds', () => {
        const armors = getArmor().filter(a => a.traits.includes('hindering'));
        expect(armors.map(a => a.name).sort()).toEqual(['Bastion Plate', 'Bastion of the Inheritor', 'Highhelm Stronghold Plate', 'Immortal Bastion', 'Lamellar Breastplate']);
        for (const armor of armors) {
            const ch = build({ equippedArmor: armor.id, level: 18, classId: classes.find(c => c.name === 'Kineticist')!.id,
                classSpecializationId: getClassFeatureByName('Earth Gate')!.id,
                feats: [feat('Unburdened Iron'), feat('Undersea Privateer Dedication', 2), feat('Trained Swimmer', 4), feat('Skilled Climber', 5), feat('Hellbound Aspirant Dedication', 2), feat("Devil's Wings", 16), feat('Elemental Apotheosis', 18)] });
            expect(ch.speed, armor.name).toEqual({ land: 20, swim: 10, climb: 5, fly: 20, burrow: 15 });
            expect(ch.conditionalSpeeds?.find(s => s.type === 'climb')?.value).toBe(20);
        }
    });
    it('Merfolk ancestry: land 5, swim 25', () => {
        const ch = build({ ancestryId: ancestry('Merfolk') });
        expect(ch.speed).toEqual({ land: 5, swim: 25 });
    });

    it('a manual Speed buff adds to the land Speed by its type, a conditional one does not', () => {
        const base = build({ ancestryId: ancestry('Human') }).speed.land;
        const longstrider = { id: 'ls', name: 'Longstrider', bonus: 10, type: 'status' as const, selector: 'speed' as const };
        expect(build({ ancestryId: ancestry('Human'), buffs: [longstrider] }).speed.land).toBe(base + 10);
        expect(build({ ancestryId: ancestry('Human'), buffs: [{ ...longstrider, condition: 'in combat' }] }).speed.land).toBe(base);
    });

    it('an auto-generated buff (source feat:Fleet) is not counted twice on top of the Fleet rule', () => {
        const fleet = { id: 'fleet', name: 'Fleet', bonus: 5, type: 'circumstance' as const, selector: 'speed' as const, source: 'feat:Fleet' };
        const withFleet = build({ feats: [feat('Fleet', 1)] }).speed.land;
        expect(build({ feats: [feat('Fleet', 1)], buffs: [fleet] }).speed.land).toBe(withFleet);
        // stale mirror buff without the feat must not add speed
        expect(build({ buffs: [fleet] }).speed.land).toBe(build({}).speed.land);
    });

    it('Awakened Animal ancestry BaseSpeed land 20 replaces the 5 ft ancestry Speed', () => {
        expect(build({ ancestryId: ancestry('Awakened Animal') }).speed.land).toBe(20);
    });

    it('Aquatic Elf heritage gives swim 30', () => {
        const ch = build({ ancestryId: ancestry('Elf'), heritageId: heritage('Aquatic Elf') });
        expect(ch.speed.land).toBe(30);
        expect(ch.speed.swim).toBe(30);
    });

    it('Trained Swimmer (swim-speed selector) gives swim 15 only from its level', () => {
        const feats = [feat('Undersea Privateer Dedication', 2), feat('Trained Swimmer', 4)];
        expect(build({ level: 8, feats }).speed.swim).toBe(15);
        expect(build({ level: 3, feats }).speed.swim).toBeUndefined();
    });

    it('Quick Swim needs legendary Athletics (predicate skill:athletics:rank:4)', () => {
        const ch = build({ level: 8, feats: [feat('Quick Swim', 7)] });
        expect(ch.speed.swim).toBeUndefined();
    });

    it("Devil's Wings: fly Speed equal to the land Speed (data typo `value0`)", () => {
        const ch = build({ level: 16, feats: [feat('Hellbound Aspirant Dedication', 2), feat("Devil's Wings", 16)] });
        expect(ch.speed.fly).toBe(ch.speed.land);
    });

    it("Scout's Speed is absent below level 6 and stacks with untyped Fleet", () => {
        const feats = [feat('Fleet', 1), feat('Scout Dedication', 2), feat("Scout's Speed", 6)];
        expect(build({ level: 5, feats }).speed.land).toBe(30); // 25 + Fleet 5
        expect(build({ level: 6, feats }).speed.land).toBe(40); // + status 10
    });

    it('Boots of Bounding give +5 item only while invested; item bonuses do not stack', () => {
        expect(build({ equipment: [item('Boots of Bounding', { invested: true })] }).speed.land).toBe(30);
        expect(build({ equipment: [item('Boots of Bounding', { invested: false })] }).speed.land).toBe(25);
        const both = build({ equipment: [item('Boots of Bounding', { invested: true }), item('Boots of Bounding (Greater)', { invested: true })] });
        expect(both.speed.land).toBe(35);
    });

    it('heritage land-speed FlatModifier applies (Fleetwind Centaur +5)', () => {
        const centaur = ancestries.find(a => a.name === 'Centaur')!;
        const ch = build({ ancestryId: centaur.id, heritageId: heritage('Fleetwind Centaur') });
        expect(ch.speed.land).toBe(centaur.speed + 5);
    });

    it('rage-only speeds apply only while the toggle is on (Raging Athlete)', () => {
        const ch = build({ level: 4, feats: [feat('Raging Athlete', 4)] });
        expect(ch.speed.climb).toBeUndefined();
        const on = build({ level: 4, feats: [feat('Raging Athlete', 4)], activeToggles: ['self:effect:rage'] });
        expect(on.speed.climb).toBe(on.speed.land);
        expect(on.speed.swim).toBe(on.speed.land);
    });

    it('stackModifiers: highest per type, untyped add up, typed penalties lowest', () => {
        expect(stackModifiers([{ type: 'item', value: 5 }, { type: 'item', value: 10 }, { type: 'untyped', value: 5 }, { type: 'untyped', value: 5 }])).toBe(20);
        expect(stackModifiers([{ type: 'status', value: 10 }, { type: 'status', value: -5 }, { type: 'status', value: -10 }])).toBe(0);
    });
});

describe('senses', () => {
    it('Orc Sight (subfeatures.senses) gives darkvision instead of low-light vision', () => {
        const ch = build({ ancestryId: ancestry('Orc'), feats: [feat('Orc Sight')] });
        expect(ch.senses).toContain('darkvision');
        expect(ch.senses).not.toContain('low-light-vision');
    });

    it('Draconic Sight: low-light vision, or darkvision if the ancestry has low-light vision', () => {
        expect(build({ feats: [feat('Draconic Sight')] }).senses).toEqual(['low-light-vision']);
        expect(build({ ancestryId: ancestry('Elf'), feats: [feat('Draconic Sight')] }).senses).toEqual(['darkvision']);
    });

    it('Feral Child background: low-light vision and imprecise scent 30 ft', () => {
        const ch = build({ backgroundId: background('Feral Child') });
        expect(ch.senses).toEqual(['low-light-vision', 'scent']);
        expect(ch.senseDetails?.find(s => s.type === 'scent')).toMatchObject({ acuity: 'imprecise', range: 30, source: 'Feral Child' });
    });

    it('senses work without an ancestry (background only)', () => {
        expect(build({ ancestryId: undefined, backgroundId: background('Feral Child') }).senses).toContain('scent');
    });

    it('Eyes of the Cat (item) gives low-light vision only while worn/invested', () => {
        expect(build({ equipment: [item('Eyes of the Cat', { invested: true })] }).senses).toEqual(['low-light-vision']);
        expect(build({ equipment: [item('Eyes of the Cat', { worn: false, invested: false })] }).senses).toEqual([]);
    });

    it('Bloodsense (skill feat) gives imprecise bloodsense 15 ft; inactive above the current level', () => {
        const feats = [feat('Bloodsense', 7)];
        expect(build({ level: 7, feats }).senseDetails).toContainEqual({ type: 'bloodsense', acuity: 'imprecise', range: 15, source: 'Bloodsense' });
        expect(build({ level: 6, feats }).senses).toEqual([]);
    });

    it('Worm Sense tremorsense range follows the level formula', () => {
        const ch = build({ level: 12, feats: [feat('Worm Caller Dedication', 2), feat('Worm Sense', 4)] });
        expect(ch.senseDetails?.find(s => s.type === 'tremorsense')?.range).toBe(15);
    });

    it('rage-only senses apply only while the toggle is on (Acute Vision)', () => {
        const ch = build({ feats: [feat('Acute Vision')] });
        expect(ch.senses).toEqual([]);
        const on = build({ feats: [feat('Acute Vision')], activeToggles: ['self:effect:rage'] });
        expect(on.senses).toContain('darkvision');
    });
});

describe('size', () => {
    it('Towering Bugbear heritage is Large', () => {
        const ch = build({ ancestryId: ancestry('Goblin'), heritageId: heritage('Towering Bugbear') });
        expect(getCharacterSize(ch)).toBe('large');
    });

    it('Toy Poppet heritage is Tiny; feats above the current level do not change size', () => {
        expect(getCharacterSize(build({ ancestryId: ancestry('Poppet'), heritageId: heritage('Toy Poppet') }))).toBe('tiny');
        const jotun = [feat("Jotun's Heart", 17)];
        expect(getCharacterSize(build({ level: 16, feats: jotun }))).toBe('medium');
        expect(getCharacterSize(build({ level: 17, feats: jotun }))).toBe('huge');
    });

    it('ancestry size ChoiceSet (Automaton, Awakened Animal) follows the pick', () => {
        expect(getAncestrySizeOptions(ancestry('Automaton')).sort()).toEqual(['medium', 'small']);
        expect(getCharacterSize(build({ ancestryId: ancestry('Automaton') }))).toBe('medium');
        expect(getCharacterSize(build({ ancestryId: ancestry('Automaton'), ancestrySize: 'small' }))).toBe('small');
        expect(getCharacterSize(build({ ancestryId: ancestry('Awakened Animal'), ancestrySize: 'large' }))).toBe('large');
        expect(getAncestrySizeOptions(ancestry('Human'))).toEqual([]);
    });
});

describe('languages granted by feat rules', () => {
    it('Avenging Runelord Dedication grants Thassilonian', () => {
        const f = getFeats().find(x => x.name === 'Avenging Runelord Dedication')!;
        const ch = build({ level: 12, feats: [{ featId: f.rawId || f.id, level: 12, source: 'class' } as CharacterFeat] });
        expect((ch.languages || []).map(l => l.toLowerCase())).toContain('thassilonian');
    });
});

describe('languages granted by items, heritages and backgrounds', () => {
    const langs = (c: Character) => (c.languages || []).map(l => l.toLowerCase());
    it('Robe of Stone grants Petran only while worn and invested', () => {
        expect(langs(build({ equipment: [item('Robe of Stone', { invested: true })] }))).toContain('petran');
        expect(langs(build({ equipment: [item('Robe of Stone', { worn: false, invested: false })] }))).not.toContain('petran');
        expect(langs(build({}))).not.toContain('petran');
    });
    it('Heavenscribe Kobold heritage grants Draconic', () => {
        expect(langs(build({ heritageId: heritage('Heavenscribe Kobold') }))).toContain('draconic');
    });
    it('Azlanti Researcher background grants Azlanti', () => {
        expect(langs(build({ backgroundId: background('Azlanti Researcher') }))).toContain('azlanti');
    });
});

describe('language slots by level', () => {
    it('Intelligence boosts and Multilingual add slots only at the level they are taken', () => {
        const ch = build({
            level: 5,
            abilityScores: { ...createEmptyCharacter().abilityScores, int: 16 },
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int'] } },
            feats: [feat('Multilingual', 3)],
        } as Partial<Character>);
        const slots = (level: number) => getLanguageChoices(ch, level).totalSlots;
        expect(slots(2)).toBe(slots(1));
        expect(slots(3)).toBeGreaterThan(slots(2));
        expect(slots(5)).toBeGreaterThan(slots(4));
    });
});

describe('Voice of Elements', () => {
    it('grants the language of each kinetic gate', async () => {
        const { getSpecializationsForClass } = await import('../data/classSpecializations');
        const kin = classes.find(c => c.name === 'Kineticist')!;
        const air = getSpecializationsForClass(kin.id).flatMap(t => t.options).find(s => /air/i.test(s.name));
        const f = getFeats().find(x => x.name === 'Voice of Elements')!;
        expect(air).toBeTruthy();
        const ch = build({ classId: kin.id, level: 2, classSpecializationId: air!.id, feats: [{ featId: f.rawId || f.id, level: 2, source: 'class' } as CharacterFeat] });
        expect((ch.languages || []).map(l => l.toLowerCase())).toContain('sussuran');
        const none = build({ classId: kin.id, level: 2, feats: [{ featId: f.rawId || f.id, level: 2, source: 'class' } as CharacterFeat] });
        expect((none.languages || []).map(l => l.toLowerCase())).not.toContain('sussuran');
    });
});

// Ramo `conditional.push` dei BaseSpeed non a terra (recalcMovementSenses.ts): una Velocita che esiste solo in una situazione
// (Skilled Climber: scalare = terra mentre si scala un muro di caverna o un albero, predicato non risolvibile dalla scheda) finisce in
// conditionalSpeeds con lo stesso calcolo del ramo attivo (formula sulla terra FINALE + bonus propri non gia' nella terra): il bonus
// alla Velocita a terra di un'altra fonte non si conta due volte.
describe('Velocita condizionale derivata dalla terra con un bonus alla terra di un\'altra fonte', () => {
    const longstrider = { id: 'ls', name: 'Longstrider', bonus: 10, type: 'status' as const, selector: 'speed' as const };
    const climber = (extra: Partial<Character> = {}) => build({ level: 5, feats: [feat('Skilled Climber', 5)], ...extra });
    it('la voce condizionale di scalare = terra (con il bonus alla terra, una volta sola); il permanente resta il 10 fisso', () => {
        const base = climber();
        expect(base.conditionalSpeeds?.find(s => s.type === 'climb')).toMatchObject({ value: base.speed.land, source: 'Skilled Climber' });
        const c = climber({ buffs: [longstrider] });
        expect(c.speed.land).toBe(base.speed.land + 10);
        // terra + 10 di stato: la formula la legge gia' sulla terra finale, il bonus non si aggiunge una seconda volta (non terra + 20)
        expect(c.conditionalSpeeds?.find(s => s.type === 'climb')).toEqual({ type: 'climb', value: c.speed.land, source: 'Skilled Climber' });
        expect(c.speed.climb).toBe(10);
    });
});
