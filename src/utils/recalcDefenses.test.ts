import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { contentTranslationFiles } from '../data/i18n';
import { defenseSourceName } from './defenseTypeLabel';
import { getArmor, getBackgrounds, getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateACWithABP } from './pf2e-math';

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
// Fighter (10 HP/level), Con 10, Human (8 ancestry HP) unless overridden
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 1, ancestryId: ancestry('Human'), ...extra } as Character);
const resistance = (ch: Character, type: string) => ch.resistances.filter(r => r.type === type);

describe('derived resistances (Resistance rules)', () => {
    it('Pain Tolerance L8: la fonte salvata non dipende dal caricamento dei nomi italiani', () => {
        const names = contentTranslationFiles.feat.names;
        const name = 'Pain Tolerance';
        const saved = build({ level: 8, feats: [feat(name, 8)] });
        const archive = (c: Character) => JSON.parse(JSON.stringify(c.resistances));
        const warm = archive(saved);
        expect(names[name]).toBe('Tolleranza al Dolore');
        expect(warm).toMatchObject([{ type: 'mental', value: 4, source: { kind: 'feat', name } }]);
        const cold = { ...names };
        delete cold[name];
        try {
            contentTranslationFiles.feat.names = cold;
            const reopened = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(saved))));
            expect(archive(reopened)).toEqual(warm);
        } finally {
            contentTranslationFiles.feat.names = names;
        }
        expect(defenseSourceName(warm[0].source, 'it')).toBe('Tolleranza al Dolore');
        expect(defenseSourceName(warm[0].source, 'en')).toBe(name);
    });

    it('Charhide Goblin: fire resistance max(1, floor(level/2))', () => {
        const base = { ancestryId: ancestry('Goblin'), heritageId: heritage('Charhide Goblin') };
        expect(resistance(build({ ...base, level: 1 }), 'fire').map(r => r.value)).toEqual([1]);
        const l7 = resistance(build({ ...base, level: 7 }), 'fire');
        expect(l7).toHaveLength(1);
        expect(l7[0]).toMatchObject({ value: 3, origin: 'derived', source: { kind: 'heritage', name: 'Charhide Goblin' } });
    });

    it('Strong-Blooded Dwarf: poison resistance', () => {
        const ch = build({ level: 4, ancestryId: ancestry('Dwarf'), heritageId: heritage('Strong-Blooded Dwarf') });
        expect(resistance(ch, 'poison').map(r => r.value)).toEqual([2]);
    });

    it('Fire Resistance (druid feat): half level, only from the feat level', () => {
        const feats = [feat('Fire Resistance', 4)];
        expect(resistance(build({ level: 10, feats }), 'fire')).toMatchObject([{ value: 5, source: { kind: 'feat', name: 'Fire Resistance' } }]);
        expect(resistance(build({ level: 3, feats }), 'fire')).toEqual([]);
    });

    it('Skeletal Resistance: clamp(floor((level - 1) / 4), 2, 4) to five types', () => {
        const feats = [{ ...feat('Skeletal Resistance', 9), source: 'ancestry' as const }];
        const at = (level: number) => build({ level, ancestryId: ancestry('Skeleton'), feats }).resistances.map(r => `${r.type} ${r.value}`).sort();
        expect(at(9)).toEqual(['cold 2', 'electricity 2', 'fire 2', 'piercing 2', 'slashing 2']);
        expect(at(13)).toContain('fire 3');
        expect(at(17)).toContain('fire 4');
    });

    it('Stoney Skin: physical resistance = number of Stone Brawler feats (actor flag counter), with exceptions', () => {
        const feats = [feat('Stone Brawler Dedication', 2), feat('Stoney Skin', 4)];
        expect(resistance(build({ level: 6, feats }), 'physical')).toMatchObject([{ value: 2, exceptions: ['adamantine'] }]);
        expect(resistance(build({ level: 6, feats: [...feats, feat('Stoney Deflection', 6)] }), 'physical')[0].value).toBe(3);
    });

    it('Energy Robe of Fire: resistance 5 only while invested', () => {
        expect(resistance(build({ level: 7, equipment: [item('Energy Robe of Fire', { invested: true })] }), 'fire'))
            .toMatchObject([{ value: 5, source: { kind: 'item', name: 'Energy Robe of Fire' } }]);
        expect(resistance(build({ level: 7, equipment: [item('Energy Robe of Fire', { invested: false })] }), 'fire')).toEqual([]);
    });

    it('Energy Scarred background: resistance to the chosen energy, nothing until chosen', () => {
        const base = { level: 6, backgroundId: background('Energy Scarred') };
        expect(build(base).resistances).toEqual([]);
        const ch = build({ ...base, backgroundChoices: { backgroundEnergyScarred: 'cold' } });
        expect(ch.resistances).toMatchObject([{ type: 'cold', value: 3, source: { kind: 'background', name: 'Energy Scarred' } }]);
        // A value the ChoiceSet doesn't offer is ignored
        expect(build({ ...base, backgroundChoices: { backgroundEnergyScarred: 'mental' } }).resistances).toEqual([]);
    });

    it('fire-resistant armor rune on the equipped armor; same type keeps only the highest', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const armorItem: EquippedItem = { id: armor.id, name: armor.name, bulk: 1, worn: true, runes: { propertyRunes: ['fireResistant'] } };
        const ch = build({ level: 8, equippedArmor: armor.id, equipment: [armorItem] });
        expect(resistance(ch, 'fire')).toMatchObject([{ value: 5, source: { kind: 'rune', name: 'Fire Resistant' } }]);
        // Charhide Goblin 4 at level 8 + rune 5: only 5 counts
        const goblin = build({ level: 8, ancestryId: ancestry('Goblin'), heritageId: heritage('Charhide Goblin'), equippedArmor: armor.id, equipment: [armorItem] });
        expect(resistance(goblin, 'fire').map(r => r.value)).toEqual([5]);
        // Not equipped: no rune resistance
        expect(resistance(build({ level: 8, equipment: [armorItem] }), 'fire')).toEqual([]);
    });

    it('manual entries survive recalculation; derived ones are rebuilt, not duplicated', () => {
        const manual = { id: 'm1', type: 'Cold', value: 5, origin: 'manual' as const };
        const ch = build({ level: 7, ancestryId: ancestry('Goblin'), heritageId: heritage('Charhide Goblin'), resistances: [manual], immunities: [{ id: 'i1', type: 'Disease' }] });
        const again = recalculateCharacter(ch);
        expect(again.resistances).toHaveLength(2);
        expect(again.resistances[0]).toEqual(manual);
        expect(again.immunities).toEqual([{ id: 'i1', type: 'Disease' }]);
        // Changing heritage drops the derived entry but keeps the manual one
        expect(recalculateCharacter({ ...again, heritageId: heritage('Snow Goblin') }).resistances.filter(r => r.type === 'fire')).toEqual([]);
    });

    it('migrateCharacter marks stored entries without an origin as manual', () => {
        const migrated = migrateCharacter({ resistances: [{ id: 'a', type: 'Fire', value: 5 }], immunities: [{ id: 'b', type: 'Poison' }] });
        expect(migrated.resistances[0].origin).toBe('manual');
        expect(migrated.immunities[0].origin).toBe('manual');
    });
});

describe('Hit Points sources', () => {
    it('Belt of Good Health: +4 max HP while worn', () => {
        expect(build({}).hitPoints.max).toBe(18);
        expect(build({ equipment: [item('Belt of Good Health')] }).hitPoints.max).toBe(22);
    });

    it('Unbreakable-er Goblin: ancestry HP 20 instead of the heritage 10', () => {
        const base = { level: 13, ancestryId: ancestry('Goblin'), heritageId: heritage('Unbreakable Goblin') };
        expect(build(base).hitPoints.max).toBe(10 + 130);
        expect(build({ ...base, feats: [{ ...feat('Unbreakable-er Goblin', 13), source: 'ancestry' }] }).hitPoints.max).toBe(20 + 130);
        // Below the feat level the heritage value stays
        expect(build({ ...base, level: 12, feats: [{ ...feat('Unbreakable-er Goblin', 13), source: 'ancestry' }] }).hitPoints.max).toBe(10 + 120);
    });

    it('Stonebound Dedication: + level max HP', () => {
        expect(build({ level: 4, feats: [feat('Stonebound Dedication', 2)] }).hitPoints.max).toBe(8 + 40 + 4);
    });

    it('Awakened Animal: ancestry HP from the size choice', () => {
        const base = { ancestryId: ancestry('Awakened Animal') };
        // Large 10, medium 8, small 6 (the ancestry's Con boost adds the same to all)
        const large = build({ ...base, ancestrySize: 'large' }).hitPoints.max;
        expect(build({ ...base, ancestrySize: 'medium' }).hitPoints.max).toBe(large - 2);
        expect(build({ ...base, ancestrySize: 'small' }).hitPoints.max).toBe(large - 4);
    });

    it('Warden Human: +4 HP only with the HP choice', () => {
        const base = { heritageId: heritage('Warden Human (BB)') };
        expect(build({ ...base, heritageChoices: { wardenHumanBB: 'hp' } }).hitPoints.max).toBe(22);
        expect(build({ ...base, heritageChoices: { wardenHumanBB: 'fortitude' } }).hitPoints.max).toBe(18);
    });

    it('Barbarian Resiliency: 3 HP per Barbarian archetype feat (actor flag counter)', () => {
        const feats = [feat('Barbarian Dedication', 2), feat('Barbarian Resiliency', 4)];
        expect(build({ level: 4, feats }).hitPoints.max).toBe(8 + 40 + 6);
    });

    it('negative HP modifiers apply (Ghostly Resistance: -level)', () => {
        expect(build({ level: 4, feats: [feat('Ghost Dedication', 2), feat('Ghostly Resistance', 4)] }).hitPoints.max).toBe(8 + 40 - 4);
    });

    it('Sanguine Tenacity: + level HP only while drained (self:condition:drained)', () => {
        const feats = [{ ...feat('Sanguine Tenacity', 11), source: 'general' as const }];
        expect(build({ level: 11, feats }).hitPoints.max).toBe(8 + 110);
        // Drained 1 removes 11, Sanguine Tenacity gives it back
        expect(build({ level: 11, feats, conditions: [{ id: 'drained', value: 1 }] }).hitPoints.max).toBe(8 + 110);
    });

    it('Toughness still adds level HP', () => {
        expect(build({ level: 3, feats: [{ ...feat('Toughness', 3), source: 'general' }] }).hitPoints.max).toBe(8 + 30 + 3);
    });
});

describe('daily-pick and custom resistances', () => {
    it('Planar Resilience resists nothing until the player picks cold or fire', async () => {
        const { setFeatDailyPick, listFeatDailyPicks } = await import('./featDailyPicks');
        const f = feat('Planar Resilience', 5);
        const ch = build({ level: 6, feats: [f] });
        expect(ch.resistances.filter(r => r.origin === 'derived')).toEqual([]);
        expect(listFeatDailyPicks(ch)[0]).toMatchObject({ flag: 'resistance', options: ['cold', 'fire'] });
        const picked = recalculateCharacter(setFeatDailyPick(ch, f.featId, 'resistance', 'fire'));
        expect(resistance(picked, 'fire')).toMatchObject([{ value: 3 }]);
        expect(resistance(picked, 'cold')).toEqual([]);
        const bogus = recalculateCharacter(setFeatDailyPick(ch, f.featId, 'resistance', 'acid'));
        expect(resistance(bogus, 'acid')).toEqual([]);
    });

    it('Mask of Uncanny Breath: inhaled-poison resistance is shown as a conditional entry, not always-on', () => {
        const ch = build({ level: 11, equipment: [item('Mask of Uncanny Breath', { invested: true })] });
        const r = ch.resistances.filter(x => x.origin === 'derived');
        expect(r).toMatchObject([{ type: 'inhaled poisons', value: 10, conditional: true }]);
    });
});

describe('B7: Resistance da talenti archetipo', () => {
    const withChoices = (name: string, level: number, choices: string[]): CharacterFeat => ({ ...feat(name, level), choices });
    it('Scales of the Dragon: 3 + metà livello al tipo del drago (flag energyType), dal livello del talento', () => {
        const feats = [withChoices('Dragon Disciple Dedication', 2, ['fire']), feat('Scales of the Dragon', 6)];
        expect(resistance(build({ level: 10, feats }), 'fire')).toMatchObject([{ value: 8 }]);
        // sotto il livello del talento resta la sola resistenza della Dedizione (metà livello)
        expect(resistance(build({ level: 4, feats }), 'fire')).toMatchObject([{ value: 2 }]);
    });
    it('Perfect Resistance: metà livello ai danni di effetti col tratto dell\'elemento, situazionale', () => {
        const feats = [withChoices('Student of Perfection Dedication', 2, ['fire', 'acrobatics']), feat('Perfect Resistance', 6)];
        const r = build({ level: 10, feats }).resistances.filter(x => /effects/.test(x.type));
        expect(r).toMatchObject([{ type: 'damage from fire effects', value: 5, conditional: true }]);
        expect(build({ level: 4, feats }).resistances.filter(x => /effects/.test(x.type))).toEqual([]);
    });
    it('The Dead Tell Tales: resistenza pari al livello a void/spirit da haunt, spirito, non morto (situazionale)', () => {
        const r = build({ level: 9, feats: [feat('Campfire Chronicler Dedication', 2), feat('The Dead Tell Tales', 9)] }).resistances;
        expect(r).toMatchObject([{ type: 'void/spirit damage from haunt/spirit/undead', value: 9, conditional: true }]);
    });
});

// B385: la CA con l'armatura indossata usa anche i gradi concessi da dediche/talenti (non solo la classe)
describe('armorClass.proficiency con gradi di armatura concessi da talenti', () => {
    const wizard = classes.find(c => c.name === 'Wizard')!;
    const chainMail = getArmor().find(a => a.name === 'Chain Mail')!;
    const mailItem: EquippedItem = { id: chainMail.id, name: chainMail.name, bulk: 2, worn: true };
    const championFeat: CharacterFeat = {
        ...feat('Champion Dedication', 2),
        choices: ['light-and-medium', 'str', 'peEXunfbSD8WcMFk'] as unknown as CharacterFeat['choices'],
    };
    // Des +2 (tetto +1 della cotta di maglia), bonus armatura +4
    const buildWizard = (level: number, feats: CharacterFeat[]): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: wizard.id, level, ancestryId: ancestry('Human'),
        abilityBoosts: { ancestry: [], background: [], class: 'int', free: ['dex', 'int', 'str', 'cha'], levelUp: {} },
        feats, equippedArmor: chainMail.id, equipment: [mailItem],
        armorClass: { base: 10, proficiency: 'untrained', itemBonus: 0, acBonus: 4, dexCap: 1 },
    } as Character);

    it('Mago senza dedica in cotta di maglia: non addestrato (invariato)', () => {
        expect(buildWizard(2, []).armorClass.proficiency).toBe('untrained');
    });

    it('Mago con Dedica Campione in cotta di maglia: addestrato dal 2°, esperto dal 13° (Difese di Stoffa)', () => {
        const feats = [championFeat];
        const l2 = buildWizard(2, feats);
        expect(l2.armorProficiencies?.find(p => p.category === 'medium')?.proficiency).toBe('trained');
        expect(l2.armorClass.proficiency).toBe('trained');
        expect(calculateACWithABP(l2)).toBe(10 + 1 + 4 + (2 + 2)); // 19
        expect(buildWizard(12, feats).armorClass.proficiency).toBe('trained');
        expect(buildWizard(13, feats).armorClass.proficiency).toBe('expert');
    });
});

// B394: armature di categoria "unarmored" = senza armatura; una categoria senza competenza non ripiega sulla leggera
describe('armorClass.proficiency per categoria di armatura (B394)', () => {
    const monk = classes.find(c => c.name === 'Monk')!;
    const wizard = classes.find(c => c.name === 'Wizard')!;
    const rogue = classes.find(c => c.name === 'Rogue')!;
    const explorers = getArmor().find(a => a.name === "Explorer's Clothing")!;
    const chainMail = getArmor().find(a => a.name === 'Chain Mail')!;
    const wear = (a: { id: string; name: string }): Partial<Character> =>
        ({ equippedArmor: a.id, equipment: [{ id: a.id, name: a.name, bulk: 1, worn: true }] });
    const make = (cls: { id: string }, level: number, extra: Partial<Character>): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: cls.id, level, ancestryId: ancestry('Human'), ...extra,
    } as Character);

    it("l'oggetto reale 'Explorer's Clothing' ha categoria unarmored", () => {
        expect(explorers.category).toBe('unarmored');
    });

    it("Monaco L1 con abiti da esploratore: grado della CA = grado senza armatura (esperto dal 1°)", () => {
        const dressed = make(monk, 1, wear(explorers));
        const naked = make(monk, 1, {});
        expect(naked.armorProficiencies?.find(p => p.category === 'unarmored')?.proficiency).toBe('expert');
        expect(dressed.armorClass.proficiency).toBe(naked.armorClass.proficiency);
        expect(dressed.armorClass.proficiency).toBe('expert');
    });

    it('Monaco con abiti da esploratore segue la progressione senza armatura (maestro al 13°)', () => {
        const dressed = make(monk, 13, wear(explorers));
        const unarmored = dressed.armorProficiencies?.find(p => p.category === 'unarmored')?.proficiency;
        expect(unarmored).toBe('master');
        expect(dressed.armorClass.proficiency).toBe('master');
    });

    it('Mago L1 in cotta di maglia senza dedica: non addestrato per la media', () => {
        expect(make(wizard, 1, wear(chainMail)).armorClass.proficiency).toBe('untrained');
    });

    it('Ladro (leggera addestrata, media no) in cotta di maglia: non addestrato, non ripiega sulla leggera', () => {
        const r = make(rogue, 1, wear(chainMail));
        expect(r.armorProficiencies?.find(p => p.category === 'light')?.proficiency).toBe('trained');
        expect(r.armorProficiencies?.find(p => p.category === 'medium')).toBeUndefined();
        expect(r.armorClass.proficiency).toBe('untrained');
    });

    it('senza armatura: grado della difesa senza armatura', () => {
        expect(make(wizard, 1, {}).armorClass.proficiency).toBe('trained');
        expect(make(monk, 1, {}).armorClass.proficiency).toBe('expert');
    });
});
