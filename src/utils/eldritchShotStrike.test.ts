import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ArchetypeSpellcastingEntry, Character } from '../types';
import { getSpells, getWeapons } from '../data/pf2e-loader';
import { getGear } from '../data';
import { personaggio, talento } from '../pages/personaggioTestUtils';
import { prepareCharacterUpdate } from './characterUpdate';
import { getSpellPrintData } from './printSpells';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getSpellByStoredId } from './spellSlug';
import { addBrowserSpellTo } from './spellsPanelState';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier, subscribeConsumedModifiers } from './optionalRollStore';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import {
    eldritchShotOptionKey, getEldritchShotOptions, getEldritchShotStrikeModifiers, getSelectedEldritchShot, hasEldritchShot,
    isEldritchShotEligible, isEldritchShotModifierId, isEldritchShotWeapon, setSelectedEldritchShot, spendEldritchShot,
} from './eldritchShotStrike';

const spell = (n: string) => getSpells().find(s => s.name === n)!;
const bow = () => getWeapons().find(w => w.name === 'Shortbow')!;

const dedication = (level = 6) => ({ featId: 'eldritch-archer-dedication', level, name: 'Eldritch Archer Dedication' }) as unknown as Character['feats'][number];

/** Fighter-like character whose only spellcasting is the Eldritch Archer repertoire (spontaneous, Charisma) */
function archer(level = 6): Character {
    return {
        ...createEmptyCharacter(),
        level,
        feats: [dedication()],
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', archetypeCasting: 'Eldritch Archer Archetype',
            spellSlots: { 1: { max: 1, used: 0 }, 2: { max: 1, used: 0 } },
            knownSpells: [spell('Ray of Frost').id, spell('Acid Arrow').id, spell('Fireball').id, spell('Force Barrage').id],
        },
    } as unknown as Character;
}

afterEach(() => clearArmedModifiers());

describe('Colpo Mistico e Attenuatore del Portale (acqua)', () => {
    function guerriero(classe: 'Wizard' | 'Sorcerer') {
        const item = getGear().find(i => i.name === 'Gate Attenuator')!;
        return personaggio('Fighter', { level: 14, feats: [
            talento(`${classe} Dedication`, 2), talento(`Basic ${classe} Spellcasting`, 4), talento('Eldritch Archer Dedication', 6),
        ], equipment: [{ id: item.id, name: item.name, bulk: 0, invested: true, spellGrant: { selectedChoice: 'water' } }] });
    }

    for (const classe of ['Wizard', 'Sorcerer'] as const) {
        it(`${classe}: Snowball del solo oggetto non occupa posti né spende lo slot di una vecchia selezione`, () => {
            const id = spell('Snowball').id;
            const pg = setSelectedEldritchShot(guerriero(classe), `main|${id}@1`);
            expect(pg.spellcasting).toMatchObject({ archetypeCasting: `${classe} Archetype`, itemGrantedSpells: [id] });
            expect.soft(getEldritchShotOptions(pg).map(o => o.key)).toEqual([]);
            expect.soft(spendEldritchShot(pg).spellcasting!.spellSlots[1].used).toBe(0);
            const stampa = getSpellPrintData(pg);
            expect.soft(stampa.entries[0].ranks[0]).toMatchObject({ spells: [], knownCount: 0 });
            expect(stampa.itemSpells).toMatchObject([{ spell: { id }, left: 1 }]);
        });
    }

    it('lo Stregone che ha imparato solo il 2° mantiene solo quel grado anche togliendo l’oggetto', () => {
        const id = spell('Snowball').id;
        const base = guerriero('Sorcerer');
        const pg = prepareCharacterUpdate({ ...base, spellcasting: { ...base.spellcasting!,
            heightenedSpells: [{ spellId: id, heightenedLevel: 2 }],
        } });
        const slot = { source: 'conscious-spell-specialization' as const, rank: 1, max: 1, used: 0, allowed: [id] };
        expect.soft(getRestrictedSlotSpells(pg, slot, getSpellByStoredId).map(s => s.id)).toEqual([]);
        for (const c of [pg, prepareCharacterUpdate({ ...pg, equipment: [] })]) {
            expect.soft(getEldritchShotOptions(c).map(o => o.key)).toEqual([`main|${id}@2`]);
        }
    });

    it('il Mago impara Snowball con l’oggetto investito e può ancora usarlo dopo averlo tolto', () => {
        const snow = spell('Snowball');
        const pg = prepareCharacterUpdate(addBrowserSpellTo(guerriero('Wizard'), snow, {
            activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
            browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
        }));
        const key = `main|${snow.id}@1`;
        for (const c of [pg, prepareCharacterUpdate({ ...pg, equipment: [] })]) {
            expect.soft(getEldritchShotOptions(c).map(o => o.key)).toEqual([key]);
            expect.soft(spendEldritchShot(setSelectedEldritchShot(c, key)).spellcasting!.spellSlots[1].used).toBe(1);
        }
    });
});

describe('Eldritch Shot spell options', () => {
    it('needs the Eldritch Archer Dedication at the current level', () => {
        expect(hasEldritchShot(archer())).toBe(true);
        expect(hasEldritchShot({ ...archer(), feats: [] })).toBe(false);
        expect(hasEldritchShot({ ...archer(3) })).toBe(false); // Dedication at level 6: not yet
        expect(getEldritchShotOptions({ ...archer(), feats: [] })).toEqual([]);
    });

    it('offers only spell attack roll spells of 1-2 actions: no save-only spell, no spell without attack', () => {
        expect(isEldritchShotEligible(spell('Ray of Frost'))).toBe(true);
        expect(isEldritchShotEligible(spell('Fireball'))).toBe(false);
        const names = getEldritchShotOptions(archer()).map(o => `${o.spell.name}@${o.rank}`);
        expect(names).toContain('Ray of Frost@3');
        expect(names).toContain('Acid Arrow@2');
        expect(names.some(n => n.startsWith('Fireball') || n.startsWith('Force Barrage'))).toBe(false);
    });

    it('hides a spell whose slot is spent', () => {
        const c = archer();
        const spent = { ...c, spellcasting: { ...c.spellcasting!, spellSlots: { 1: { max: 1, used: 0 }, 2: { max: 1, used: 1 } } } };
        expect(getEldritchShotOptions(spent).some(o => o.spell.name === 'Acid Arrow')).toBe(false);
        expect(getEldritchShotOptions(spent).some(o => o.spell.name === 'Ray of Frost')).toBe(true);
    });

    it('reads the caster archetype entries of a class that already casts, with their own slots', () => {
        const entry: ArchetypeSpellcastingEntry = {
            archetype: 'Eldritch Archer', archetypeSlug: 'eldritch-archer', tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 2: { max: 1, used: 0 } }, knownSpells: [spell('Acid Arrow').id, spell('Ray of Frost').id], cantrips: 1,
        };
        const base = archer();
        const c = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [], spellSlots: {}, archetypeEntry: entry } } as Character;
        const opts = getEldritchShotOptions(c);
        expect(opts.map(o => o.source)).toEqual(['eldritch-archer', 'eldritch-archer']);
        const acid = opts.find(o => o.spell.name === 'Acid Arrow')!;
        const spent = spendEldritchShot(setSelectedEldritchShot(c, acid.key));
        expect(spent.spellcasting!.archetypeEntry!.spellSlots[2].used).toBe(1);
        expect(getEldritchShotOptions(spent).some(o => o.spell.name === 'Acid Arrow')).toBe(false);
    });

    it('lists prepared slots of a prepared class entry and expends the slot', () => {
        const base = archer();
        const c = {
            ...base,
            spellcasting: { ...base.spellcasting!, spellcastingType: 'prepared', knownSpells: [], preparedSlots: { 2: [{ spellId: spell('Acid Arrow').id }] } },
        } as Character;
        const o = getEldritchShotOptions(c).find(x => x.spell.name === 'Acid Arrow')!;
        expect(o.rank).toBe(2);
        const spent = spendEldritchShot(setSelectedEldritchShot(c, o.key));
        expect(spent.spellcasting!.preparedSlots![2][0].expended).toBe(true);
    });
});

describe('Eldritch Shot spell DC and conditions', () => {
    const dcOf = (c: Character) => getEldritchShotOptions(c).find(o => o.spell.name === 'Ray of Frost')!.dc;
    it('senza livello usa la CD ridotta anche per la dedica', () => {
        const c = archer(10);
        expect(dcOf({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } })).toBe(12);
    });
    const withConditions = (conditions: { id: string; value?: number }[]): Character => ({ ...archer(), conditions }) as Character;

    it('Frightened 2 lowers the DC by 2; Clumsy 2 leaves it unchanged', () => {
        const base = dcOf(archer());
        expect(dcOf(withConditions([{ id: 'frightened', value: 2 }]))).toBe(base - 2);
        expect(dcOf(withConditions([{ id: 'clumsy', value: 2 }]))).toBe(base);
    });

    it('Stupefied 1 (Charisma caster) lowers the DC by 1; Frightened 2 + Stupefied 1 gives -2', () => {
        const base = dcOf(archer());
        expect(dcOf(withConditions([{ id: 'stupefied', value: 1 }]))).toBe(base - 1);
        expect(dcOf(withConditions([{ id: 'frightened', value: 2 }, { id: 'stupefied', value: 1 }]))).toBe(base - 2);
    });

    it('caster archetype entries follow the conditions too', () => {
        const entry: ArchetypeSpellcastingEntry = {
            archetype: 'Eldritch Archer', archetypeSlug: 'eldritch-archer', tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 2: { max: 1, used: 0 } }, knownSpells: [spell('Ray of Frost').id], cantrips: 1,
        };
        const make = (conditions: { id: string; value?: number }[]) => {
            const base = archer();
            return { ...base, conditions, spellcasting: { ...base.spellcasting!, knownSpells: [], spellSlots: {}, archetypeEntry: entry } } as Character;
        };
        expect(dcOf(make([{ id: 'frightened', value: 2 }]))).toBe(dcOf(make([])) - 2);
    });
});

describe('Eldritch Shot damage tick', () => {
    const pick = (c: Character, name: string) => {
        const o = getEldritchShotOptions(c).find(x => x.spell.name === name)!;
        return setSelectedEldritchShot(c, o.key);
    };

    it('is empty without a selection, and for weapons outside bow / crossbow', () => {
        expect(getEldritchShotStrikeModifiers(archer(), { group: 'bow' })).toEqual([]);
        const c = pick(archer(), 'Ray of Frost');
        expect(getEldritchShotStrikeModifiers(c, { group: 'sword' })).toEqual([]);
        expect(isEldritchShotWeapon({ group: 'Crossbow' })).toBe(true);
    });

    it('adds the spell dice (heightened cantrip / slot spell) with its damage type on bow and crossbow', () => {
        const ray = getEldritchShotStrikeModifiers(pick(archer(6), 'Ray of Frost'), { group: 'bow' });
        expect(ray).toHaveLength(1);
        expect(ray[0].dice).toBe('4d4'); // level 6 cantrip: rank 3 (2d4 + 1d4 per rank above 1)
        expect(ray[0].spends).toBeUndefined();
        expect(ray[0].source).toContain('cold');
        expect(ray[0].undoubled).toBe(false); // attack roll: a critical hit doubles it
        expect(isEldritchShotModifierId(ray[0].id)).toBe(true);
        const acid = getEldritchShotStrikeModifiers(pick(archer(6), 'Acid Arrow'), { group: 'crossbow' });
        expect(acid[0].dice).toBe('3d8');
        expect(acid[0].spends).toBe('eldritch-shot');
        expect(acid[0].spellDamage).toMatchObject([{ formula: '3d8', damageType: 'acid' }]);
        expect(persistentStrikeButtons(acid).map(b => [b.formula, b.multiply?.factor])).toEqual([['1d6', undefined], ['1d6', 2], ['1d6', 3]]);
        const c = archer();
        c.spellcasting!.knownSpells = [spell('Exploding Earth').id];
        const shot = getWeaponOptionalModifiers(pick(c, 'Exploding Earth'), bow(), undefined, undefined, 'bow1');
        expect(persistentStrikeButtons(shot)).toMatchObject([{ formula: '1d6', splash: true, kind: 'base' }]);
    });

    it('does not duplicate Enchanting Shot', () => {
        // PG di livello 8: Enchanting Shot (talento di livello 8) ha effetto solo a livello pari o sopra (getEffectiveFeats)
        const c = { ...pick(archer(8), 'Ray of Frost'), feats: [dedication(), { featId: 'enchanting-shot', level: 8 } as unknown as Character['feats'][number]] } as Character;
        const mods = getWeaponOptionalModifiers(c, bow(), undefined, undefined, 'bow1');
        expect(mods.filter(m => m.id.includes('enchanting-shot'))).toHaveLength(1);
        expect(mods.filter(m => isEldritchShotModifierId(m.id))).toHaveLength(1);
    });

    it('arms on the weapon card, rolls with the damage and reports the consumed id', () => {
        const c = pick(archer(6), 'Ray of Frost');
        const mod = getWeaponOptionalModifiers(c, bow(), undefined, undefined, 'bow1').find(m => isEldritchShotModifierId(m.id))!;
        const used: string[] = [];
        const off = subscribeConsumedModifiers(u => used.push(...u.map(m => m.id)));
        setArmedModifier(mod, true);
        const rolled = applyArmedToFormula('damage', '1d6', [], 'bow1');
        off();
        expect(rolled.formula).toContain('4d4');
        expect(used.some(isEldritchShotModifierId)).toBe(true);
    });
});

describe('Eldritch Shot selection', () => {
    it('round-trips the key and drops a spell that is no longer available', () => {
        const c = archer();
        const o = getEldritchShotOptions(c).find(x => x.spell.name === 'Acid Arrow')!;
        expect(o.key).toBe(eldritchShotOptionKey('main', o.spellId, 2));
        const chosen = setSelectedEldritchShot(c, o.key);
        expect(getSelectedEldritchShot(chosen)?.option.spell.name).toBe('Acid Arrow');
        expect(getSelectedEldritchShot(setSelectedEldritchShot(chosen, null))).toBeUndefined();
        const spent = spendEldritchShot(chosen);
        expect(spent.spellcasting!.spellSlots[2].used).toBe(1);
        expect(getSelectedEldritchShot(spent)).toBeUndefined();
    });

    it('spends nothing for a cantrip', () => {
        const c = archer();
        const o = getEldritchShotOptions(c).find(x => x.spell.name === 'Ray of Frost')!;
        const chosen = setSelectedEldritchShot(c, o.key);
        expect(spendEldritchShot(chosen).spellcasting).toEqual(chosen.spellcasting);
    });
});
