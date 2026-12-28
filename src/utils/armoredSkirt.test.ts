import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getArmor, getGear } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { equipArmorFromInventory } from './defenseEquip';
import { recalculateCharacter } from './characterRecalculator';
import { calculateACWithABP, getAcDexCap, getArmorBaseAcBonus } from './pf2e-math';
import { getEffectiveArmorPenalties, getEffectiveEquippedArmor } from './inventorArmor';
import { applyWornArmorAlterations } from './armorAlterations';
import { getArmorClassBreakdown } from './armorClassBreakdown';

// Lotto H2, L7: Gonna Corazzata (Armored Skirt). Pathfinder Lost Omens Character Guide (campo `publication` del JSON): «When worn with a breastplate, chain shirt, chain mail, or scale mail,
// an armored skirt increases the armor's item bonus to AC by 1, worsens the armor's check penalty by 1, reduces the armor's Dex cap by 1, increases the
// Strength score required […] by 2, and adds the noisy trait. This also makes the armor one step heavier […] and you use the proficiency bonus
// appropriate to this adjusted armor type. Alternatively, […] half plate or full plate, reduce the armor's item bonus to AC by 1, lessen the check
// penalty by 1, decrease the Strength score required […] by 2, increase the armor's Dex cap by 1, and add the noisy trait. […] grants no benefit when
// worn by itself or with armors other than those listed here.»
// Barbaro L1 (addestrato in leggera e media, non in pesante), Des 14 (+2), For 16 (+3).

const barbarian = getClassIdByName('Barbarian')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const skirt = getGear().find(g => g.name === 'Armored Skirt')!;
const armorOf = (name: string) => getArmor().find(a => a.name === name)!;

function wear(armorName: string | null, withSkirt: boolean): Character {
    const equipment: Character['equipment'] = [];
    if (armorName) equipment.push({ id: armorOf(armorName).id, instanceId: 'arm', name: armorName, bulk: 2 } as Character['equipment'][number]);
    if (withSkirt) equipment.push({ id: skirt.id, instanceId: 'skirt', name: skirt.name, bulk: 1, worn: true } as Character['equipment'][number]);
    let c = recalculateCharacter({
        ...createEmptyCharacter(), classId: barbarian, ancestryId: human, level: 1,
        abilityScores: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 },
        equipment,
    } as Character);
    if (armorName) c = recalculateCharacter(equipArmorFromInventory(c, armorOf(armorName), 'arm'));
    return scored(c);
}
/** Il ricalcolo riparte dai potenziamenti (Des 10): i punteggi della prova si rimettono dopo, come fanno gli altri test di CA. */
const scored = (c: Character): Character => ({ ...c, abilityScores: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 } });

describe('Gonna Corazzata (L7): CA, limite di Destrezza e competenza dopo il ricalcolo', () => {
    it('Corazza di piastre (Breastplate, media, +4, cap 1) con la gonna: +5, cap 0, diventa pesante e il Barbaro non è addestrato', () => {
        const without = wear('Breastplate', false);
        const withSkirt = wear('Breastplate', true);
        // senza gonna: 10 + Des limitata a 1 + 4 + addestrato (1 + 2)
        expect(calculateACWithABP(without)).toBe(10 + 1 + 4 + 3);
        // con la gonna: 10 + Des limitata a 0 + 5 + non addestrato (0)
        expect(getArmorBaseAcBonus(withSkirt)).toBe(5);
        expect(getAcDexCap(withSkirt)).toBe(0);
        expect(withSkirt.armorClass.proficiency).toBe('untrained');
        expect(calculateACWithABP(withSkirt)).toBe(10 + 0 + 5 + 0);
    });

    it('Maglia leggera (Chain Shirt, leggera, +2, cap 3) con la gonna: diventa media, +3, cap 2, il Barbaro resta addestrato', () => {
        const without = wear('Chain Shirt', false);
        const withSkirt = wear('Chain Shirt', true);
        expect(calculateACWithABP(without)).toBe(10 + 2 + 2 + 3);
        expect(getAcDexCap(withSkirt)).toBe(2);
        expect(withSkirt.armorClass.proficiency).toBe('trained');
        expect(calculateACWithABP(withSkirt)).toBe(10 + 2 + 3 + 3);
    });

    it('Armatura completa (Full Plate): la gonna sostituisce parti, -1 alla CA (5) e +1 al limite di Destrezza (1); resta pesante', () => {
        const withSkirt = wear('Full Plate', true);
        expect(getArmorBaseAcBonus(withSkirt)).toBe(5);
        expect(getAcDexCap(withSkirt)).toBe(1);
        expect(getArmorBaseAcBonus(wear('Full Plate', false))).toBe(6);
        expect(getAcDexCap(wear('Full Plate', false))).toBe(0);
    });

    it('la gonna da sola o con un\'armatura non elencata (cuoio) non cambia nulla', () => {
        const alone = wear(null, true);
        expect(calculateACWithABP(alone)).toBe(calculateACWithABP(wear(null, false)));
        const leatherPlain = wear('Leather Armor', false);
        const leather = wear('Leather Armor', true);
        expect(getArmorBaseAcBonus(leather)).toBe(getArmorBaseAcBonus(leatherPlain));
        expect(getAcDexCap(leather)).toBe(getAcDexCap(leatherPlain));
        expect(calculateACWithABP(leather)).toBe(calculateACWithABP(leatherPlain));
    });

    it('tolta la gonna (non più indossata) tutto torna come prima; un secondo ricalcolo non somma due volte', () => {
        const withSkirt = wear('Chain Shirt', true);
        const twice = scored(recalculateCharacter(withSkirt));
        expect(calculateACWithABP(twice)).toBe(calculateACWithABP(withSkirt));
        expect(getArmorBaseAcBonus(twice)).toBe(3);
        const off = scored(recalculateCharacter({ ...twice, equipment: twice.equipment.map(e => (e.id === skirt.id ? { ...e, worn: false } : e)) }));
        expect(calculateACWithABP(off)).toBe(calculateACWithABP(wear('Chain Shirt', false)));
        expect(getArmorBaseAcBonus(off)).toBe(2);
        expect(getAcDexCap(off)).toBe(3);
    });

    it('un limite di Destrezza manuale dell\'armatura vince sulla gonna', () => {
        const worn = wear('Breastplate', true);
        const entry = worn.equipment.find(e => e.instanceId === 'arm')!;
        const manual = scored(recalculateCharacter(equipArmorFromInventory({
            ...worn, equipment: worn.equipment.map(e => (e === entry ? { ...e, customization: { dexCapOverride: 3 } } : e)),
        } as Character, armorOf('Breastplate'), 'arm')));
        expect(getAcDexCap(manual)).toBe(3);
    });
});

describe('Gonna Corazzata (L7): penalità, Forza e tratti dell\'armatura che il giocatore legge', () => {
    it('Cotta di maglia (Chain Mail) con la gonna: penalità -3, Forza richiesta +4, rumorosa, pesante', () => {
        const worn = wear('Chain Mail', true);
        const effective = getEffectiveEquippedArmor(worn)!;
        expect(effective.category).toBe('heavy');
        expect(effective.checkPenalty).toBe(-3);
        expect(effective.strength).toBe(4);
        expect(effective.traits).toContain('noisy');
        // Forza +3 (16) < 4: la penalità si applica
        const pen = getEffectiveArmorPenalties(worn, armorOf('Chain Mail'));
        expect(pen.strengthRequirement).toBe(4);
        expect(pen.strengthMet).toBe(false);
        expect(pen.checkPenalty).toBe(-3);
        expect(pen.noisy).toBe(true);
    });

    it('Forza +3: senza la gonna la Cotta di maglia (Forza 3) non penalizza, con la gonna (Forza 4) sì: penalità -3 e Velocità -5', () => {
        const chainMail = armorOf('Chain Mail');
        const without = getEffectiveArmorPenalties(wear('Chain Mail', false), chainMail);
        expect([without.strengthMet, without.checkPenalty, without.speedPenalty]).toEqual([true, 0, 0]);
        const withSkirt = getEffectiveArmorPenalties(wear('Chain Mail', true), chainMail);
        expect([withSkirt.strengthMet, withSkirt.checkPenalty, withSkirt.speedPenalty]).toEqual([false, -3, -5]);
    });

    it('non si applica due volte: il pannello Difesa e il modale tengono l\'armatura già alterata e la ripassano ai lettori', () => {
        const worn = wear('Chain Mail', true);
        const once = getEffectiveEquippedArmor(worn)!;
        expect(applyWornArmorAlterations(worn, once)).toBe(once);
        expect(getEffectiveArmorPenalties(worn, once)).toEqual(getEffectiveArmorPenalties(worn, armorOf('Chain Mail')));
        expect(getEffectiveArmorPenalties(worn, once).strengthRequirement).toBe(4);
        // anteprima del modale (armatura alterata o di catalogo): stesso limite DES e stesso bonus della CA della scheda
        const shirt = wear('Chain Shirt', true);
        for (const armor of [armorOf('Chain Shirt'), getEffectiveEquippedArmor(shirt)!]) {
            const b = getArmorClassBreakdown(shirt, armor, {});
            expect(b.dexCap).toBe(getAcDexCap(shirt));
            expect(b.armorBonus).toBe(getArmorBaseAcBonus(shirt));
        }
    });

    it('Mezza armatura (Half Plate, -3, Forza +3) con la gonna: penalità -2, Forza +2, rumorosa', () => {
        const effective = getEffectiveEquippedArmor(wear('Half Plate', true))!;
        expect(effective.checkPenalty).toBe(-2);
        expect(effective.strength).toBe(2);
        expect(effective.traits).toContain('noisy');
        expect(effective.category).toBe('heavy');
    });
});
