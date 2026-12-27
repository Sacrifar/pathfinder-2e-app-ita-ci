import { beforeAll, describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import {
    applyPrimalElement, applyThoughtform, getAvailableSummonModifiers, getSummonModifiers, raiseSpeed, raiseTypedValue, reduceLandSpeed,
    sanitizeSummonModifiers, setSummonPrimalElement, summonTempHpAmount, thoughtformPhysicalResistance, toggleSummonTempHpSource,
    toggleSummonThoughtform, SUMMON_ELEMENTS,
} from './summonModifiers';
import { applySummonDamage, createSummonedPet, sanitizeSummonPets, setSummonTempHp, type SummonPet } from './summonedCreatures';

function monster(patch: Partial<GMMonster> = {}): GMMonster {
    return { ...createGMMonster(), name: 'Test', level: 4, hp: 40, speeds: '25 ft', attacks: [{ name: 'Bite', bonus: 10, damage: '1d8+4 piercing', traits: '' }], ...patch };
}
const pet = (rank: number, patch: Partial<GMMonster> = {}, opts: { sourceKind?: 'spell' | 'item' | 'feat'; sourceId?: string } = {}): SummonPet =>
    createSummonedPet(monster(patch), { creatureId: 'test', sourceKind: opts.sourceKind ?? 'spell', sourceId: opts.sourceId ?? 'summon-animal', castRank: rank, now: 1, id: 'p1' });
const withItem = (id: string, name = id): Character => ({ ...createEmptyCharacter(), equipment: [{ id, name, bulk: 0, instanceId: `i-${id}` }] });
const feat = (featId: string, level: number): CharacterFeat => ({ featId, level } as CharacterFeat);

describe('PF temporanei (Staff of Summoning / Staff of the Dead / Summoning Handscroll)', () => {
    it('Staff of Summoning acceso con rango 3: 3 PF temporanei; spento: 0', () => {
        const on = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        expect(on.data.tempHp).toBe(3);
        expect(getSummonModifiers(on).tempHpSources).toEqual(['staff-of-summoning']);
        const off = toggleSummonTempHpSource(on, 'staff-of-summoning');
        expect(off.data.tempHp ?? 0).toBe(0);
        expect(off.data.tempHp).toBeUndefined();
        expect(getSummonModifiers(off)).toEqual({});
        expect((off.data as unknown as Record<string, unknown>).modifiers).toBeUndefined();
    });

    it('Staff of the Dead: pari al rango; Handscroll: 10 qualunque sia il rango', () => {
        expect(toggleSummonTempHpSource(pet(2), 'staff-of-the-dead').data.tempHp).toBe(2);
        expect(toggleSummonTempHpSource(pet(1), 'summoning-handscroll').data.tempHp).toBe(10);
        expect(summonTempHpAmount('staff-of-summoning', 5)).toBe(5);
        expect(summonTempHpAmount('summoning-handscroll', 5)).toBe(10);
    });

    it('i PF temporanei non si sommano: vale il piu\' alto; spegnere lo staff lascia il valore di partenza se piu\' alto', () => {
        const start = setSummonTempHp(pet(3), 5);
        const on = toggleSummonTempHpSource(start, 'staff-of-summoning');
        expect(on.data.tempHp).toBe(5);
        const off = toggleSummonTempHpSource(on, 'staff-of-summoning');
        expect(off.data.tempHp).toBe(5);
    });

    it('due fonti accese: vale la piu\' alta; spegnendo la piu\' alta resta l\'altra (senza superare quanto rimane)', () => {
        const staff = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        const both = toggleSummonTempHpSource(staff, 'summoning-handscroll');
        expect(both.data.tempHp).toBe(10);
        expect(toggleSummonTempHpSource(both, 'summoning-handscroll').data.tempHp).toBe(3);
        expect(toggleSummonTempHpSource(both, 'staff-of-summoning').data.tempHp).toBe(10);
    });

    it('spegnere dopo aver subito danno non restituisce PF temporanei', () => {
        const on = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        const hit = applySummonDamage(on, 2);
        expect(hit.data.tempHp).toBe(1);
        expect(toggleSummonTempHpSource(hit, 'staff-of-summoning').data.tempHp).toBeUndefined();
    });

    it('il danno consuma prima i PF temporanei dello staff', () => {
        const on = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        const hit = applySummonDamage(on, 3);
        expect(hit.data.tempHp).toBeUndefined();
        expect(hit.data.hp.current).toBe(hit.data.hp.max);
    });

    it('solo con la fonte: nessun interruttore senza oggetto; con l\'oggetto l\'interruttore c\'e\' (anche con slug o versione Greater)', () => {
        const base = createEmptyCharacter();
        expect(getAvailableSummonModifiers(base, pet(3)).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(withItem('v0IrX97Pf96jPvxP'), pet(3)).tempHp).toEqual([{ source: 'staff-of-summoning', amount: 3 }]);
        expect(getAvailableSummonModifiers(withItem('staff-of-the-dead-greater'), pet(2, {}, { sourceId: 'summon-undead' })).tempHp).toEqual([{ source: 'staff-of-the-dead', amount: 2 }]);
        expect(getAvailableSummonModifiers(withItem('GeAz02cQMU4X9nYp'), pet(2)).tempHp.map(e => e.source)).toEqual(['staff-of-summoning']);
        expect(getAvailableSummonModifiers(withItem('ImokJgCMIb0dFyKH'), pet(1)).tempHp).toEqual([{ source: 'summoning-handscroll', amount: 10 }]);
    });

    it('un oggetto personalizzato con lo stesso nome non conta; senza rango i bastoni non si offrono', () => {
        const custom: Character = { ...createEmptyCharacter(), equipment: [{ id: 'custom-1', name: 'Staff of Summoning', bulk: 0 }] };
        expect(getAvailableSummonModifiers(custom, pet(3)).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(withItem('v0IrX97Pf96jPvxP'), pet(0)).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(withItem('ImokJgCMIb0dFyKH'), pet(0)).tempHp).toHaveLength(1);
    });

    it('il bastone compare solo sulle evocazioni dei suoi incantesimi', () => {
        const dead = withItem('staff-of-the-dead');
        expect(getAvailableSummonModifiers(dead, pet(3, {}, { sourceId: 'summon-animal' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(dead, pet(3, {}, { sourceId: 'summon-undead' })).tempHp.map(e => e.source)).toEqual(['staff-of-the-dead']);
        const summoning = withItem('v0IrX97Pf96jPvxP');
        expect(getAvailableSummonModifiers(summoning, pet(3, {}, { sourceId: 'summon-undead' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(summoning, pet(3, {}, { sourceId: 'summon-elemental' })).tempHp.map(e => e.source)).toEqual(['staff-of-summoning']);
        expect(getAvailableSummonModifiers(summoning, pet(3, {}, { sourceId: 'summon-dragon' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(withItem('staff-of-summoning-major'), pet(5, {}, { sourceId: 'summon-dragon' })).tempHp.map(e => e.source)).toEqual(['staff-of-summoning']);
    });

    it('creature da oggetti o talenti: niente bastone e niente Handscroll', () => {
        const both: Character = { ...createEmptyCharacter(), equipment: [
            { id: 'staff-of-summoning', name: 'Staff', bulk: 0, instanceId: 'a' }, { id: 'ImokJgCMIb0dFyKH', name: 'Handscroll', bulk: 0, instanceId: 'b' },
        ] };
        expect(getAvailableSummonModifiers(both, pet(3, {}, { sourceKind: 'item', sourceId: 'beastmasters-sigil' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(both, pet(1, {}, { sourceKind: 'item', sourceId: 'viper-arrow' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(both, pet(1, {}, { sourceKind: 'feat', sourceId: 'fearsome-familiar' })).tempHp).toEqual([]);
        expect(getAvailableSummonModifiers(both, pet(3)).tempHp.map(e => e.source)).toEqual(['staff-of-summoning', 'summoning-handscroll']);
    });

    it('spegnere non cancella i PF temporanei scritti a mano; se sono ancora quelli dell\'interruttore tornano al valore di prima', () => {
        const on = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        expect(on.data.tempHp).toBe(3);
        const written = setSummonTempHp(on, 8);
        expect(toggleSummonTempHpSource(written, 'staff-of-summoning').data.tempHp).toBe(8);
        // valore di partenza 2: acceso 3, spento torna a 2
        const base = toggleSummonTempHpSource(setSummonTempHp(pet(3), 2), 'staff-of-summoning');
        expect(base.data.tempHp).toBe(3);
        expect(toggleSummonTempHpSource(base, 'staff-of-summoning').data.tempHp).toBe(2);
        // scritti a mano con un'altra fonte accesa: restano anche spegnendola
        const two = toggleSummonTempHpSource(setSummonTempHp(on, 8), 'summoning-handscroll');
        expect(two.data.tempHp).toBe(10);
        expect(toggleSummonTempHpSource(two, 'summoning-handscroll').data.tempHp).toBe(8);
    });

    it('un interruttore gia\' acceso resta offerto anche se l\'oggetto e\' sparito (si puo\' spegnere)', () => {
        const on = toggleSummonTempHpSource(pet(3), 'staff-of-summoning');
        expect(getAvailableSummonModifiers(createEmptyCharacter(), on).tempHp.map(e => e.source)).toEqual(['staff-of-summoning']);
    });
});

describe('testo dello statblock', () => {
    it('raiseTypedValue: aggiunge, alza, non abbassa e rispetta le parentesi', () => {
        expect(raiseTypedValue('', 'fire', 5)).toBe('fire 5');
        expect(raiseTypedValue('—', 'fire', 5)).toBe('fire 5');
        expect(raiseTypedValue('cold 5', 'fire', 10)).toBe('cold 5, fire 10');
        expect(raiseTypedValue('fire 5, cold 5', 'fire', 10)).toBe('fire 10, cold 5');
        expect(raiseTypedValue('fire 15', 'fire', 10)).toBe('fire 15');
        expect(raiseTypedValue('physical 5 (except silver, adamantine), fire 3', 'fire', 10)).toBe('physical 5 (except silver, adamantine), fire 10');
        expect(raiseTypedValue('physical 5 (except silver)', 'physical', 8)).toBe('physical 8 (except silver)');
    });

    it('raiseSpeed e reduceLandSpeed', () => {
        expect(raiseSpeed('25 ft', 'fly', 60)).toBe('25 ft, fly 60 ft');
        expect(raiseSpeed('25 ft, fly 40 ft', 'fly', 60)).toBe('25 ft, fly 60 ft');
        expect(raiseSpeed('25 ft, fly 80 ft', 'fly', 60)).toBe('25 ft, fly 80 ft');
        expect(raiseSpeed('—', 'swim', 60)).toBe('swim 60 ft');
        expect(raiseSpeed('25 ft (can walk on walls)', 'climb', 30)).toBe('25 ft, climb 30 ft (can walk on walls)');
        expect(reduceLandSpeed('25 ft, swim 30 ft', 10, 5)).toBe('15 ft, swim 30 ft');
        expect(reduceLandSpeed('10 ft', 10, 5)).toBe('5 ft');
        expect(reduceLandSpeed('fly 60 ft', 10, 5)).toBe('fly 60 ft');
    });
});

describe('Primal Summons', () => {
    const base = monster({ speeds: '25 ft', resistances: '', weaknesses: 'fire 3' });

    it('aria: velocita\' di volo 60', () => {
        expect(applyPrimalElement(base, 'air').speeds).toBe('25 ft, fly 60 ft');
    });
    it('terra: scavo 20, terra -10 (min 5), resistenza fisica 5', () => {
        const out = applyPrimalElement(base, 'earth');
        expect(out.speeds).toBe('15 ft, burrow 20 ft');
        expect(out.resistances).toBe('physical 5');
        expect(applyPrimalElement(monster({ speeds: '10 ft' }), 'earth').speeds).toBe('5 ft, burrow 20 ft');
    });
    it('fuoco: +1d6 fuoco ai colpi, resistenza fuoco 10, debolezza freddo e acqua 5', () => {
        const out = applyPrimalElement(base, 'fire');
        expect(out.attacks[0].damage).toBe('1d8+4 piercing plus 1d6 fire');
        expect(out.resistances).toBe('fire 10');
        expect(out.weaknesses).toBe('fire 3, cold 5, water 5');
    });
    it('metallo: +1d6 elettricita\' ai colpi, resistenza elettricita\' 5', () => {
        const out = applyPrimalElement(base, 'metal');
        expect(out.attacks[0].damage).toBe('1d8+4 piercing plus 1d6 electricity');
        expect(out.resistances).toBe('electricity 5');
    });
    it('acqua: nuoto 60, Spingere gratuito dopo un attacco in mischia, resistenza fuoco 5', () => {
        const out = applyPrimalElement(base, 'water');
        expect(out.speeds).toBe('25 ft, swim 60 ft');
        expect(out.resistances).toBe('fire 5');
        expect(out.actions.map(a => a.name)).toEqual(['Shove (Primal Summons)']);
    });
    it('legno: scalare 30, resistenza 2 a contundente e perforante', () => {
        const out = applyPrimalElement(base, 'wood');
        expect(out.speeds).toBe('25 ft, climb 30 ft');
        expect(out.resistances).toBe('bludgeoning 2, piercing 2');
    });
    it('un colpo senza danno scritto prende solo il danno extra', () => {
        const out = applyPrimalElement(monster({ attacks: [{ name: 'Slam', bonus: 5, damage: '', traits: '' }] }), 'fire');
        expect(out.attacks[0].damage).toBe('1d6 fire');
    });

    it('sulla creatura: scegliere l\'elemento cambia lo statblock, tornare a «nessuno» lo ripristina identico', () => {
        const start = pet(1, { speeds: '25 ft', resistances: 'cold 5' });
        const fire = setSummonPrimalElement(start, 'fire');
        expect(fire.data.statblock.resistances).toBe('cold 5, fire 10');
        expect(fire.data.statblock.attacks[0].damage).toContain('1d6 fire');
        expect(getSummonModifiers(fire).primalElement).toBe('fire');
        expect(getSummonModifiers(fire).baseStatblock?.resistances).toBe('cold 5');
        // cambio di elemento: si riparte dall'originale, nessun effetto del fuoco resta
        const water = setSummonPrimalElement(fire, 'water');
        expect(water.data.statblock.attacks[0].damage).toBe('1d8+4 piercing');
        expect(water.data.statblock.resistances).toBe('cold 5, fire 5');
        expect(water.data.statblock.speeds).toBe('25 ft, swim 60 ft');
        const none = setSummonPrimalElement(water, null);
        expect(none.data.statblock).toEqual(start.data.statblock);
        expect((none.data as unknown as Record<string, unknown>).modifiers).toBeUndefined();
        expect(setSummonPrimalElement(start, null)).toBe(start);
    });

    it('gli elementi sono sei e ognuno cambia lo statblock', () => {
        expect(SUMMON_ELEMENTS).toHaveLength(6);
        for (const element of SUMMON_ELEMENTS) expect(applyPrimalElement(base, element)).not.toEqual(base);
    });

    it('senza il talento nessun interruttore; col talento (slug o _id) solo su Summon Animal / Plant or Fungus', () => {
        const none = createEmptyCharacter();
        const druid: Character = { ...createEmptyCharacter(), level: 12, feats: [feat('primal-summons', 12)] };
        const druidRaw: Character = { ...createEmptyCharacter(), level: 12, feats: [feat('I00uuseTfPypVgLQ', 12)] };
        expect(getAvailableSummonModifiers(none, pet(1)).primalSummons).toBe(false);
        expect(getAvailableSummonModifiers(druid, pet(1)).primalSummons).toBe(true);
        expect(getAvailableSummonModifiers(druidRaw, pet(1)).primalSummons).toBe(true);
        expect(getAvailableSummonModifiers(druid, pet(1, {}, { sourceId: 'summon-plant-or-fungus' })).primalSummons).toBe(true);
        expect(getAvailableSummonModifiers(druid, pet(1, {}, { sourceId: 'summon-undead' })).primalSummons).toBe(false);
        expect(getAvailableSummonModifiers(druid, pet(2, {}, { sourceKind: 'item', sourceId: 'beastmasters-sigil' })).primalSummons).toBe(true);
        expect(getAvailableSummonModifiers(druid, pet(0, {}, { sourceKind: 'item', sourceId: 'viper-arrow' })).primalSummons).toBe(false);
        // talento sopra il livello corrente (builder): non conta
        expect(getAvailableSummonModifiers({ ...druid, level: 8 }, pet(1)).primalSummons).toBe(false);
    });

    it('Primal Summons in uno slot d\'archetipo con Archetipo Gratuito spento: nessun interruttore anche passando il personaggio grezzo; acceso: c\'e\'', () => {
        const slotted = (freeArchetype: boolean): Character => ({
            ...createEmptyCharacter(), level: 12,
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
            feats: [{ ...feat('primal-summons', 12), source: 'class', slotType: 'archetype' }, { ...feat('thoughtform-summoning', 4), source: 'class', slotType: 'archetype' }],
        });
        const off = getAvailableSummonModifiers(slotted(false), pet(1));
        expect(off.primalSummons).toBe(false);
        expect(off.thoughtform).toBe(false);
        const on = getAvailableSummonModifiers(slotted(true), pet(1));
        expect(on.primalSummons).toBe(true);
        expect(on.thoughtform).toBe(true);
    });
});

describe('Thoughtform Summoning', () => {
    it('resistenza fisica = meta\' del livello (per difetto), debolezza 5 a forza e mentale', () => {
        expect(thoughtformPhysicalResistance(4)).toBe(2);
        expect(thoughtformPhysicalResistance(5)).toBe(2);
        expect(thoughtformPhysicalResistance(-1)).toBe(0);
        const out = applyThoughtform(monster({ level: 6, resistances: 'fire 5', weaknesses: '' }));
        expect(out.resistances).toBe('fire 5, physical 3');
        expect(out.weaknesses).toBe('force 5, mental 5');
        expect(out.actions.map(a => a.name)).toEqual(['Psychic Construct (Thoughtform Summoning)']);
    });

    it('a livello 0 o 1 non aggiunge una resistenza fisica 0', () => {
        expect(applyThoughtform(monster({ level: 1 })).resistances).toBe('');
        expect(applyThoughtform(monster({ level: 1 })).weaknesses).toBe('force 5, mental 5');
    });

    it('sulla creatura: acceso cambia lo statblock, spento lo ripristina', () => {
        const start = pet(1, { level: 4 });
        const on = toggleSummonThoughtform(start);
        expect(on.data.statblock.resistances).toBe('physical 2');
        expect(on.data.statblock.weaknesses).toBe('force 5, mental 5');
        expect(getSummonModifiers(on).thoughtform).toBe(true);
        const off = toggleSummonThoughtform(on);
        expect(off.data.statblock).toEqual(start.data.statblock);
    });

    it('insieme a Primal Summons: si sommano sullo statblock originale e si tolgono uno alla volta', () => {
        const start = pet(1, { level: 4, speeds: '25 ft' });
        const both = setSummonPrimalElement(toggleSummonThoughtform(start), 'earth');
        expect(both.data.statblock.resistances).toBe('physical 5');
        expect(both.data.statblock.weaknesses).toBe('force 5, mental 5');
        expect(both.data.statblock.speeds).toBe('15 ft, burrow 20 ft');
        const onlyThought = setSummonPrimalElement(both, null);
        expect(onlyThought.data.statblock.speeds).toBe('25 ft');
        expect(onlyThought.data.statblock.resistances).toBe('physical 2');
        expect(toggleSummonThoughtform(onlyThought).data.statblock).toEqual(start.data.statblock);
    });

    it('senza il talento nessun interruttore; col talento si offre su qualunque evocazione', () => {
        const psychic: Character = { ...createEmptyCharacter(), level: 4, feats: [feat('thoughtform-summoning', 4)] };
        const psychicRaw: Character = { ...createEmptyCharacter(), level: 4, feats: [feat('pqVG9mRKcXg5Rsjc', 4)] };
        expect(getAvailableSummonModifiers(createEmptyCharacter(), pet(1)).thoughtform).toBe(false);
        expect(getAvailableSummonModifiers(psychic, pet(1, {}, { sourceId: 'summon-undead' })).thoughtform).toBe(true);
        expect(getAvailableSummonModifiers(psychicRaw, pet(1)).thoughtform).toBe(true);
        expect(getAvailableSummonModifiers({ ...psychic, level: 3 }, pet(1)).thoughtform).toBe(false);
    });
});

describe('dati salvati', () => {
    it('gli interruttori sopravvivono a sanitizeSummonPets; i dati malformati si scartano', () => {
        const on = setSummonPrimalElement(toggleSummonTempHpSource(pet(3), 'staff-of-summoning'), 'air');
        const kept = sanitizeSummonPets([on]);
        expect(kept[0]).toBe(on);
        const broken = { ...on, data: { ...on.data, modifiers: { primalElement: 'lava', thoughtform: 'yes', baseStatblock: 'x', tempHpSources: ['nope'] } } } as unknown as SummonPet;
        const cleaned = sanitizeSummonPets([broken])[0] as SummonPet;
        expect((cleaned.data as unknown as Record<string, unknown>).modifiers).toBeUndefined();
    });

    it('il danno extra va prima degli effetti aggiuntivi (Grab...)', () => {
        const out = applyPrimalElement(monster({ attacks: [{ name: 'Claw', bonus: 8, damage: '1d6+2 slashing plus Grab', traits: '' }] }), 'fire');
        expect(out.attacks[0].damage).toBe('1d6+2 slashing plus 1d6 fire plus Grab');
    });

    it('un salvataggio con la sola copia originale ripristina lo statblock e scarta la copia', () => {
        const base = pet(1);
        const modified = setSummonPrimalElement(base, 'fire');
        const broken = { ...modified, data: { ...modified.data, modifiers: { baseStatblock: base.data.statblock } } } as unknown as SummonPet;
        const cleaned = sanitizeSummonPets([broken])[0] as SummonPet;
        expect(cleaned.data.statblock).toEqual(base.data.statblock);
        expect((cleaned.data as unknown as Record<string, unknown>).modifiers).toBeUndefined();
    });

    it('un elemento senza copia originale si scarta (non si potrebbe piu\' togliere)', () => {
        expect(sanitizeSummonModifiers({ primalElement: 'fire' })).toBeUndefined();
        expect(sanitizeSummonModifiers({ tempHpSources: ['summoning-handscroll'], tempHpBase: 2 })).toEqual({ tempHpSources: ['summoning-handscroll'], tempHpBase: 2 });
        expect(sanitizeSummonModifiers(null)).toBeUndefined();
    });
});

describe('con una creatura vera dell\'archivio', () => {
    let rat: SummonPet;
    beforeAll(async () => {
        const creature = await loadCreature('giant-rat');
        rat = createSummonedPet(foundryCreatureToGMMonster(creature!, { id: 'db:giant-rat' }), {
            creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', castRank: 1, now: 1, id: 'r1',
        });
    }, 60_000);

    it('Primal Summons (fuoco) e Thoughtform su un ratto gigante: statblock modificato, poi ripristinato', () => {
        const fire = setSummonPrimalElement(toggleSummonThoughtform(rat), 'fire');
        expect(fire.data.statblock.resistances).toContain('fire 10');
        expect(fire.data.statblock.weaknesses).toContain('force 5');
        expect(fire.data.statblock.attacks.every(a => a.damage.includes('plus 1d6 fire'))).toBe(true);
        const back = toggleSummonThoughtform(setSummonPrimalElement(fire, null));
        expect(back.data.statblock).toEqual(rat.data.statblock);
    });
});
