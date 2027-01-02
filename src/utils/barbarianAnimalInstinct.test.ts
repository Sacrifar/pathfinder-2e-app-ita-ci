import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { chooseAnimalisticBrutality, getAnimalInstinctStrikes } from './barbarianAnimalInstinct';
import { getGrantedUnarmedStrikes, isStrikeStanceActive } from './grantedUnarmedStrikes';
import { getRageStrikeDamage, startRaging, stopRaging } from './barbarianRage';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getStrikeRows } from './printStrikes';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getWeapons } from '../data/pf2e-loader';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyEncounterEndEffects } from './turnEffects';
import { calculateDamageBreakdown } from './damageBreakdown';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const build = (level: number, raging: boolean, animal: string | undefined): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, level, classSpecializationId: 'instinct_animal',
        ...(raging ? { activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } : {}),
        barbarianInstinctChoice: animal ? { animal } : undefined,
    } as Character);

describe('B2014 Animalistic Brutality', () => {
    const chosen = (trait: string, animal = 'bear', featId = 'animalistic-brutality') => {
        const c = build(8, true, animal);
        return recalculateCharacter({ ...c, activeRage: { ...c.activeRage!, animalisticBrutality: trait },
            feats: [{ featId, source: 'class', level: 8 }] });
    };
    for (const [trait, label] of Object.entries({ backswing: 'Recupero', forceful: 'Impeto', parry: 'Parata', razing: 'Demolitrice', sweep: 'Spazzare' })) {
        it(trait + ' segue solo i Colpi animali, anche su carta e dopo la riapertura', () => {
            const c = chosen(trait, 'bear', 'L1fnOLZQX68kTmHF');
            for (const pg of [c, prepareStoredCharacter(JSON.parse(JSON.stringify(c)))]) {
                const items = getEquippedStrikeItems(pg, getWeapons());
                const strikes = items.filter(i => i.weaponData.id.startsWith('animal-instinct-'));
                expect(strikes).toHaveLength(2);
                for (const item of strikes) {
                    const line = getStrikeLine(pg, item, { language: 'en', t: k => k });
                    expect(line.strikeTraits.filter(t => t === trait)).toEqual([trait]);
                    const mods = getWeaponOptionalModifiers(pg, item.weaponData, undefined, undefined, item.id);
                    if (trait === 'forceful') expect(mods.filter(m => m.id.includes('trait-forceful')).map(m => m.bonus)).toEqual([1, 2]);
                    if (trait === 'backswing') expect(mods.find(m => m.id.includes('trait-backswing'))?.bonus).toBe(1);
                }
                const printed = getStrikeRows(pg, { language: 'it' });
                expect(printed.filter(r => r.traits.includes(label)).map(r => r.name)).toEqual(['Fauci', 'Artiglio']);
            }
        });
    }
    it('accetta la vecchia condizione senza concedere PF né riavviare il timer', () => {
        const c = { ...chosen('sweep'), activeRage: undefined, conditions: [{ id: 'rage' }] };
        expect(chooseAnimalisticBrutality(c, 'deadly-d12')).toBe(c);
        const first = chooseAnimalisticBrutality(c, 'parry');
        expect(first.hitPoints).toEqual(c.hitPoints);
        expect(first.activeRage?.roundsRemaining).toBeUndefined();
        expect(getAnimalInstinctStrikes(first)[0].traits).toContain('parry');
        const next = chooseAnimalisticBrutality(startRaging(stopRaging(first)), 'sweep');
        expect(getAnimalInstinctStrikes(next)[0].traits).toContain('sweep');
        expect(getAnimalInstinctStrikes(next)[0].traits).not.toContain('parry');
    });
    it('sospende sotto soglia, termina con la Furia e non altera il catalogo', () => {
        const c = chosen('sweep');
        const has = (pg: Character) => getAnimalInstinctStrikes(pg).some(w => w.traits.includes('sweep'));
        expect(chooseAnimalisticBrutality(c, 'forceful')).toBe(c);
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const armed = { ...c, equipment: [{ id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 as const } }] };
        expect(getEquippedStrikeItems(armed, getWeapons()).some(i => i.id === sword.id)).toBe(false);
        const weapon = getEquippedStrikeItems(stopRaging(armed), getWeapons()).find(i => i.id === sword.id)!;
        expect(weapon.weaponData.traits).not.toContain('sweep');
        const down = recalculateCharacter({ ...c, level: 7 });
        expect(has(down)).toBe(false);
        expect(has(recalculateCharacter({ ...down, level: 8 }))).toBe(true);
        expect(has(startRaging(stopRaging(c)))).toBe(false);
        expect(has(startRaging(applyEncounterEndEffects(c)))).toBe(false);
        expect(has(build(8, true, 'bear'))).toBe(false);
        expect(getAnimalInstinctStrikes(chosen('deadly-d12'))[0].traits).not.toContain('deadly-d12');
        expect(getAnimalInstinctStrikes(chosen('forceful', 'orca'))[0].traits.filter(t => t === 'forceful')).toHaveLength(1);
    });
});

describe('Animal Instinct (Bestial Rage)', () => {
    it('no attacks out of rage or without a chosen animal', () => {
        expect(getAnimalInstinctStrikes(build(3, false, 'bear'))).toEqual([]);
        expect(getAnimalInstinctStrikes(build(3, true, undefined))).toEqual([]);
        expect(isStrikeStanceActive(build(3, true, undefined))).toBe(false);
    });
    it('bear: jaws d10 piercing and agile claw d6, without an exclusive stance', () => {
        const c = build(3, true, 'bear');
        const s = getGrantedUnarmedStrikes(c);
        expect(s.map(w => [w.name, w.damage, w.damageType])).toEqual([['Jaws', '1d10', 'piercing'], ['Claw', '1d6', 'slashing']]);
        expect(s[1].traits).toContain('agile');
        expect(s.every(w => w.group === 'brawling')).toBe(true);
        expect(isStrikeStanceActive(c)).toBe(false);
    });
    it('7th level steps the die up; Rage damage 5 (12 at 15th) only on the animal attacks', () => {
        const c = build(7, true, 'bear');
        expect(getAnimalInstinctStrikes(c).map(w => w.damage)).toEqual(['1d12', '1d8']);
        const melee = { isRanged: false, isThrown: false, isAgile: false };
        expect(getRageStrikeDamage(c, { ...melee, isAnimalAttack: true })).toBe(5);
        expect(getRageStrikeDamage(c, { ...melee, isAnimalAttack: true, isAgile: true })).toBe(2);
        expect(getRageStrikeDamage(c, melee)).toBe(2);
        expect(getRageStrikeDamage(build(15, true, 'bear'), { ...melee, isAnimalAttack: true })).toBe(12);
        const jaws = getAnimalInstinctStrikes(c)[0];
        expect(calculateDamageBreakdown(c, jaws, false, undefined, []).buffs.some(b => b.label === 'Rage' && b.value === '+5')).toBe(true);
    });
});
