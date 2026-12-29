/**
 * Bonus e penalità scritti negli oggetti che la scheda perdeva (difetti 4g1b, punto 5): due regole dello stesso oggetto sulla stessa statistica,
 * i selettori non riconosciuti (danno dei Colpi, abilità di una caratteristica, abilità del patrono) e il tiro per colpire scritto sull'arma.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { withBaseRunes } from './baseRunes';
import { itemKey } from './equipmentInstance';
import { statContext } from './defenseDCs';
import { calculateSkills } from './sheetStats';
import { calculateSavingThrow } from './pf2e-math';
import { collectSituationalEffects } from './situationalEffects';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

afterEach(clearArmedModifiers);

const build = (level: number, extra: Partial<Character> = {}, cls = 'Fighter'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), id: 'lost', classId: getClassIdByName(cls)!, level, ...extra } as Character);
const worn = (name: string): EquippedItem => {
    const g = getGear().find(x => x.name === name)!;
    return { id: g.id, name: g.name, bulk: 0, worn: true, invested: true };
};
const held = (name: string): EquippedItem => {
    const w = getWeapons().find(x => x.name === name)!;
    return withBaseRunes({ id: w.id, name: w.name, bulk: 1, worn: true, invested: true, wielded: { hands: 1 } } as never) as EquippedItem;
};
const reopened = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
const skill = (c: Character, id: string) => {
    const ctx = statContext(c);
    return calculateSkills(c, ctx.penalties, ctx.armor).find(s => s.id === id)!.modifier;
};
const strike = (c: Character, name: string, thrown = false) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.name === name)!;
    const views = buildWeaponStrikeViews(c, item.weaponData, item as never, item.isTwoHanded, () => '');
    return thrown ? views.thrown! : views.view;
};
const flat = (damage: string) => Number(/[+-]\s*(\d+)\s*$/.exec(damage)?.[1] ?? 0);

describe('due regole dello stesso oggetto sulla stessa statistica: conta la più alta', () => {
    it.each([['Wildwood Ink', 1, 2], ['Wildwood Ink (Greater)', 2, 3], ['Wildwood Ink (Major)', 3, 4]] as const)('%s: +%i a Furtività, +%i nelle foreste', (name, outside, inside) => {
        const plain = skill(build(17), 'stealth');
        const off = build(17, { equipment: [worn(name)] });
        const on = build(17, { equipment: [worn(name)], activeToggles: ['terrain:forest'] });
        expect(skill(off, 'stealth') - plain).toBe(outside);
        expect(skill(on, 'stealth') - plain).toBe(inside);
        expect(skill(reopened(on), 'stealth') - plain).toBe(inside);
        expect(skill(recalculateCharacter({ ...on, activeToggles: [] }), 'stealth') - plain).toBe(outside);
    });

    it('due copie dello stesso oggetto non sommano', () => {
        const ink = worn('Wildwood Ink');
        const two = build(17, { equipment: [{ ...ink, instanceId: 'a' }, { ...ink, instanceId: 'b' }], activeToggles: ['terrain:forest'] });
        expect(skill(two, 'stealth') - skill(build(17), 'stealth')).toBe(2);
    });

    // L'id è scritto nei personaggi salvati: con un solo bonus su una statistica resta «oggetto:statistica»
    it('gli id dei bonus restano quelli già salvati; un secondo tipo sulla stessa statistica ha un id suo e non si perde', () => {
        const ink = getGear().find(g => g.name === 'Wildwood Ink')!;
        const inForest = () => build(17, { equipment: [worn(ink.name)], activeToggles: ['terrain:forest'] }).buffs.filter(b => b.name === ink.name).map(b => [b.id, b.bonus]);
        const id = `equipment:${ink.id}:skill-stealth`;
        expect(inForest()).toEqual([[id, 2]]);

        // Oggi nessun oggetto ha due tipi sempre attivi sulla stessa statistica: due regole in più, solo per questa prova
        const rules = ink.rules;
        ink.rules = [...(rules ?? []), { key: 'FlatModifier', selector: 'stealth', type: 'status', value: 1 }, { key: 'FlatModifier', selector: 'stealth', type: 'item', value: -1 }] as typeof rules;
        try {
            expect(inForest()).toEqual([[id, 2], [`${id}:status`, 1], [`${id}:item:minus`, -1]]);
        } finally {
            ink.rules = rules;
        }
    });

    // Performance: addestrato, esperto, maestro (7°), leggendario (15°)
    const skillIncreases = { 3: 'performance', 5: 'performance', 7: 'performance', 15: 'performance' };
    it.each([[6, 0], [14, 1], [16, 2]] as const)('Fiddle of the Maestro al %i°, mentre lo si suona: +%i a Riflessi e alle abilità di Destrezza', (level, bonus) => {
        const plain = build(level, { skillIncreases });
        const quiet = build(level, { skillIncreases, equipment: [worn('Fiddle of the Maestro')] });
        const playing = build(level, { skillIncreases, equipment: [worn('Fiddle of the Maestro')], activeToggles: ['playing'] });
        for (const id of ['acrobatics', 'stealth', 'thievery']) {
            expect.soft(skill(quiet, id), id).toBe(skill(plain, id));
            expect.soft(skill(playing, id) - skill(plain, id), id).toBe(bonus);
            expect.soft(skill(reopened(playing), id) - skill(plain, id), id).toBe(bonus);
        }
        expect(calculateSavingThrow(quiet, 'reflex')).toBe(calculateSavingThrow(plain, 'reflex'));
        expect(calculateSavingThrow(playing, 'reflex') - calculateSavingThrow(plain, 'reflex')).toBe(bonus);
        expect(skill(playing, 'performance') - skill(plain, 'performance')).toBe(2);
        expect(skill(playing, 'athletics')).toBe(skill(plain, 'athletics'));
    });
});

describe('The Beating: danni dei Colpi in mischia mentre si fiancheggia', () => {
    const equipment = [worn('The Beating'), held('Dagger'), held('Longbow')];
    it.each([[16, 2], [17, 3]] as const)('al %i° vale +%i, solo in mischia e solo ai fianchi', (level, bonus) => {
        const off = build(level, { equipment });
        const on = build(level, { equipment, activeToggles: ['self:flanking'] });
        const without = build(level, { equipment: equipment.slice(1), activeToggles: ['self:flanking'] });
        expect(flat(strike(off, 'Dagger').damage)).toBe(flat(strike(without, 'Dagger').damage));
        expect(flat(strike(on, 'Dagger').damage) - flat(strike(off, 'Dagger').damage)).toBe(bonus);
        expect(strike(on, 'Dagger', true).damage).toBe(strike(off, 'Dagger', true).damage);
        expect(strike(on, 'Longbow').damage).toBe(strike(off, 'Longbow').damage);
        // Una volta sola: né nel tiro per colpire né come spunta da aggiungere
        expect(strike(on, 'Dagger').attackBonus).toBe(strike(off, 'Dagger').attackBonus);
        expect((strike(on, 'Dagger').optionalModifiers ?? []).filter(m => m.source === 'The Beating')).toEqual([]);
    });
});

describe('Corona del Maleficio e Vaso: bonus all\'abilità del patrono', () => {
    const PATRONS = [['spinner-of-threads', 'occultism'], ['faiths-flamekeeper', 'religion'], ['silence-in-snow', 'nature']] as const;
    const ITEMS = [['Crown of Witchcraft', 2], ['Crown of Witchcraft (Greater)', 3], ['Hexing Jar', 2]] as const;
    it.each(PATRONS.flatMap(([patron, id]) => ITEMS.map(([name, bonus]) => ({ patron, id, name, bonus }))))('$patron con $name: +$bonus a $id', ({ patron, id, name, bonus }) => {
        const plain = build(18, { classSpecializationId: patron }, 'Witch');
        const crowned = build(18, { classSpecializationId: patron, equipment: [worn(name)] }, 'Witch');
        for (const c of [crowned, reopened(crowned)]) {
            for (const other of ['occultism', 'religion', 'nature', 'arcana', 'society']) {
                expect.soft(skill(c, other) - skill(plain, other), other).toBe(other === id ? bonus : 0);
            }
        }
    });

    it('cambiando patrono cambia l\'abilità; senza patrono nessun bonus', () => {
        const equipment = [worn('Crown of Witchcraft')];
        const spinner = build(18, { classSpecializationId: 'spinner-of-threads', equipment }, 'Witch');
        const flame = recalculateCharacter({ ...spinner, classSpecializationId: 'faiths-flamekeeper' });
        expect(skill(flame, 'religion') - skill(build(18, { classSpecializationId: 'faiths-flamekeeper' }, 'Witch'), 'religion')).toBe(2);
        expect((flame.buffs ?? []).filter(b => b.name === 'Crown of Witchcraft').map(b => b.selector).sort()).toEqual(['skill-intimidation', 'skill-religion']);
        const none = build(18, { equipment }, 'Witch');
        expect((none.buffs ?? []).filter(b => b.name === 'Crown of Witchcraft').map(b => b.selector)).toEqual(['skill-intimidation']);
    });

    it('chi non è una strega prende solo il bonus a Intimidire', () => {
        const c = build(18, { equipment: [worn('Crown of Witchcraft')] });
        expect((c.buffs ?? []).filter(b => b.name === 'Crown of Witchcraft').map(b => [b.selector, b.bonus])).toEqual([['skill-intimidation', 1]]);
    });

    it.each(['slug', '_id'] as const)('con la Dedizione della Strega vale l\'abilità del patrono scelto (%s)', form => {
        const f = getFeats().find(x => x.name === 'Witch Dedication')!;
        const feats = [{ featId: form === 'slug' ? f.id : f.rawId!, level: 2, source: 'class', choices: ['faiths-flamekeeper'] }] as Character['feats'];
        const plain = build(18, { feats });
        const crowned = build(18, { feats, equipment: [worn('Crown of Witchcraft')] });
        expect(skill(crowned, 'religion') - skill(plain, 'religion')).toBe(2);
    });
});

describe('penalità al tiro per colpire scritta sull\'arma: solo per quell\'arma', () => {
    const attack = (c: Character, name: string) => strike(c, name).attackBonus;
    it.each([['Caress of the Great Serpent', 'serpents-kiss', -2], ['Dragon\'s Crest', 'bomb-attached', -1]] as const)('%s con «%s» acceso: %i nella riga del Colpo', (name, toggle, penalty) => {
        const equipment = [held(name), held('Longsword')];
        const off = build(18, { equipment });
        const on = build(18, { equipment, activeToggles: [toggle] });
        expect(attack(on, name) - attack(off, name)).toBe(penalty);
        expect(attack(reopened(on), name) - attack(off, name)).toBe(penalty);
        expect(attack(on, 'Longsword')).toBe(attack(off, 'Longsword'));
        expect(strike(on, name).damage).toBe(strike(off, name).damage);
        expect(attack(recalculateCharacter({ ...on, activeToggles: [] }), name)).toBe(attack(off, name));
        // Nella riga, quindi non anche come spunta
        const penaltyTicks = (strike(on, name).optionalModifiers ?? []).filter(m => m.bonus < 0 && m.source === name);
        expect(penaltyTicks).toEqual([]);
    });

    // «Make a ranged Strike with a +1 circumstance bonus to the attack roll»; «You gain a +1 status bonus to this Strike»: l'attivazione si conferma sul tiro
    it.each([
        ['Arcing Hand Crossbow', 'curved-bolt', 'circumstance', 'ranged-attack'], ['Pick of Arcane Accuracy', 'mystic-strike', 'status', 'attack'],
    ] as const)('%s: il +1 dell\'attivazione è una spunta di quell\'arma, non più una riga da applicare a mano', (name, atom, bonusType, roll) => {
        const c = build(18, { equipment: [held(name), held('Longsword')] });
        const own = (weapon: string) => (strike(c, weapon).optionalModifiers ?? []).filter(m => m.source === name);
        const attacks = own(name).filter(m => m.selectors.includes(roll));
        expect(attacks).toMatchObject([{ bonus: 1, bonusType, conditions: [atom] }]);
        if (atom === 'mystic-strike') expect(own(name).filter(m => m.persistentRoll)).toMatchObject([{ persistentRoll: { base: '1d4', damageType: 'force' } }]);
        expect(own('Longsword')).toEqual([]);
        expect(collectSituationalEffects(c).unresolved.filter(e => e.source.name === name)).toEqual([]);
        const view = strike(c, name);
        setArmedModifier(attacks[0], true);
        const key = itemKey(getEquippedStrikeItems(c, getWeapons()).find(s => s.name === name) as never);
        expect(applyArmedModifiers(roll, view.attackBonus, view.existingBonuses!.attack, key).modifier).toBe(view.attackBonus + 1);
    });

    // «imposing a –1 item penalty to Deception, Diplomacy, and Intimidation skill checks, and all attacks with it incur a misfire chance»: nessun −1 al tiro
    it('Boastful Hunter insultato: −1 a Ingannare, Diplomazia e Intimidire, il tiro per colpire resta uguale', () => {
        const equipment = [held('Boastful Hunter'), held('Longsword')];
        const off = build(18, { equipment });
        const on = build(18, { equipment, activeToggles: ['insulted-weapon'] });
        for (const c of [on, reopened(on)]) {
            for (const id of ['deception', 'diplomacy', 'intimidation']) expect(skill(c, id) - skill(off, id), id).toBe(-1);
            expect(skill(c, 'performance')).toBe(skill(off, 'performance'));
            expect(attack(c, 'Boastful Hunter')).toBe(attack(off, 'Boastful Hunter'));
        }
        expect((strike(on, 'Boastful Hunter').optionalModifiers ?? []).filter(m => m.bonus < 0)).toEqual([]);
        expect(skill(recalculateCharacter({ ...on, activeToggles: [] }), 'deception')).toBe(skill(off, 'deception'));
    });

    it('Boastful Hunter annoiato: −1 solo contro bersagli non animali, quindi una spunta del tiro', () => {
        const equipment = [held('Boastful Hunter'), held('Longsword')];
        const off = build(18, { equipment });
        const on = build(18, { equipment, activeToggles: ['bored-weapon'] });
        const own = (c: Character, name: string) => (strike(c, name).optionalModifiers ?? []).filter(m => m.source === 'Boastful Hunter' && m.selectors.some(s => /attack/.test(s)));
        expect(attack(on, 'Boastful Hunter')).toBe(attack(off, 'Boastful Hunter'));
        expect(own(off, 'Boastful Hunter')).toEqual([]);
        expect(own(on, 'Boastful Hunter')).toMatchObject([{ bonus: -1, bonusType: 'item', conditions: ['not:target:trait:animal'] }]);
        expect(own(on, 'Longsword')).toEqual([]);
        // La spunta toglie 1 al tiro, anche accanto al +1 della runa di potenza
        const [tick] = own(on, 'Boastful Hunter');
        setArmedModifier(tick, true);
        const view = strike(on, 'Boastful Hunter');
        const key = itemKey(getEquippedStrikeItems(on, getWeapons()).find(s => s.name === 'Boastful Hunter') as never);
        expect(applyArmedModifiers('ranged-attack', view.attackBonus, view.existingBonuses!.attack, key).modifier).toBe(view.attackBonus - 1);
    });
});
