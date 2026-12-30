/**
 * Burn It! (Goblin, ancestry 1): «You also gain a +1 status bonus to any persistent fire damage you deal». Non e' nel danno diretto (QA giro F, riga 13): si somma
 * al tiro del persistente, sul pulsante normale e sul critico PRIMA di moltiplicare (dadi + 1, poi ×2 / ×3), solo se il persistente e' da fuoco.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getGear, getSpells, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { addPersistentBonus, addPersistentBonusToDamageText, getPersistentDamageBonus, persistentBonusFromRules, withPersistentBonuses } from './persistentDamageBonus';
import { getSpellPersistentRolls } from './spellFailurePersistent';
import { resolveSpellDamage } from './spellRollModifiers';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getActiveRules } from './activeRules';

const weapon = (n: string) => getWeapons().find(x => x.name === n)!;
const gear = (n: string) => getGear().find(x => x.name === n)!;
const burn = (): CharacterFeat => { const f = getFeats().find(x => x.name === 'Burn It!')!; return { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat; };
const bow = (ammo: string): Partial<Character> => ({
    equipment: [
        { id: weapon('Longbow').id, instanceId: 'w-bow', name: 'Longbow', bulk: 1, quantity: 1, wielded: { hands: 2 as const } } as EquippedItem,
        { id: gear(ammo).id, instanceId: 'a1', name: ammo, bulk: 0, quantity: 5 } as EquippedItem,
    ],
    loadedAmmo: { 'w-bow': 'a1' },
});
const build = (ammo: string, withBurn: boolean) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, feats: withBurn ? [burn()] : [], ...bow(ammo) } as unknown as Character);
// The persistent buttons only: the ammunition's splash (lotto H7) is its own «Splash damage» roll, never boosted by Burn It! (it is not persistent)
const buttons = (c: Character) => persistentStrikeButtons(getWeaponOptionalModifiers(c, weapon('Longbow'), undefined, undefined, 'w-bow')).filter(b => !b.splash);

describe('Burn It!: +1 al persistente da fuoco', () => {
    it('Colpo con munizione di fuoco: 2d4+1 sul pulsante normale; sul critico e sul triplo i dadi sono gli stessi (2d4+1) e il totale si moltiplica (bonus compreso)', () => {
        const b = buttons(build('Elemental Ammunition (Moderate, Fire)', true));
        expect(b.map(x => [x.kind, x.formula, x.multiply?.factor, x.multiply?.undoubledFlat])).toEqual([['base', '2d4+1', undefined, undefined], ['critical', '2d4+1', 2, 0], ['triple', '2d4+1', 3, 0]]);
    });
    it('senza il talento: 2d4, nessun +1', () => {
        expect(buttons(build('Elemental Ammunition (Moderate, Fire)', false))[0].formula).toBe('2d4');
    });
    it('persistente che non e\' da fuoco (acido): nessun +1', () => {
        const b = buttons(build('Elemental Ammunition (Moderate, Acid)', true));
        expect(b[0].damageType).toBe('acid');
        expect(b[0].formula).toBe('2d4');
    });
    it('incantesimo con persistente da fuoco (Scorching Blast, critico): il +1 e\' nella formula; un altro tipo no', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, feats: [burn()] } as unknown as Character);
        const spell = getSpells().find(s => s.name === 'Scorching Blast')!;
        const rolls = getSpellPersistentRolls(spell, 3);
        expect(rolls.length).toBeGreaterThan(0);
        expect(rolls.map(r => addPersistentBonusToDamageText(c, r.damage))).toEqual(rolls.map(r => r.damage.replace(/^(\S+)/, '$1+1')));
        expect(addPersistentBonusToDamageText(c, '2d6 persistent cold')).toBe('2d6 persistent cold');
        expect(getPersistentDamageBonus(c, 'fire')).toBe(1);
        expect(getPersistentDamageBonus(c, 'acid')).toBe(0);
    });
    it('una regola con predicato che non vale (Relentless Reaction del Campione: solo con Retributive Strike) non da nulla', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 9 } as unknown as Character);
        const rule = (predicate?: unknown) => [{ rule: { key: 'FlatModifier', damageCategory: 'persistent', damageType: 'spirit', selector: 'strike-damage', value: 4, ...(predicate ? { predicate } : {}) } }];
        expect(persistentBonusFromRules(c, rule(), 'spirit')).toBe(4);
        expect(persistentBonusFromRules(c, rule(['retributive-strike']), 'spirit')).toBe(0);
    });
    it('persistente da fuoco dentro la formula principale (Heat Metal, Sticky Fire, Searing Rain): +1 solo sul pezzo persistente; senza talento invariato', () => {
        const withBurn = recalculateCharacter({ ...createEmptyCharacter(), level: 9, feats: [burn()] } as unknown as Character);
        const without = recalculateCharacter({ ...createEmptyCharacter(), level: 9 } as unknown as Character);
        for (const name of ['Heat Metal', 'Sticky Fire', 'Searing Rain']) {
            const s = getSpells().find(x => x.name === name)!;
            const plain = withPersistentBonuses(without, resolveSpellDamage(without, s, s.damage, s.rank).damage as string);
            const boosted = withPersistentBonuses(withBurn, resolveSpellDamage(withBurn, s, s.damage, s.rank).damage as string);
            expect(plain, name).toMatch(/persistent fire/);
            expect(boosted, name).not.toBe(plain);
            // il pezzo persistente da fuoco ha +1, gli altri pezzi sono quelli di prima
            const parts = (t: string) => t.split(/\s+\+\s+/);
            parts(boosted).forEach((p, i) => {
                const before = parts(plain)[i];
                expect(p, name).toBe(/persistent fire/i.test(before) ? before.replace(/^(\S+)/, '$1+1') : before);
            });
        }
    });
    it('formula numerica: 3 → 4', () => { expect(addPersistentBonus('3', 1)).toBe('4'); expect(addPersistentBonus('1d6', 0)).toBe('1d6'); });
});
