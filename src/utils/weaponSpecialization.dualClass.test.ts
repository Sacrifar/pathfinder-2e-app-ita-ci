/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class [...] class features». La Specializzazione con le Armi
 * (Player Core: +2/+3/+4 da esperto/maestro/leggendario, raddoppiata dalla Specializzazione con le Armi Superiore) arriva con
 * la classe che la dà prima, prima o seconda che sia. È lo stesso privilegio: le due classi non si sommano, vale il grado migliore.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getAllClassMetadata, getClassIdByName } from '../data/classMetadata';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getWeaponSpecializationDamage } from './weaponSpecialization';
import { getWeaponDamageParts } from './pf2e-math';
import { secondaryClassModalView } from './secondaryClassView';
import {
    getWeaponSpecializationBonus, hasWeaponSpecialization, hasGreaterWeaponSpecialization, weaponQualifiesForSpecialization,
} from './fighterWeaponSpecialization';

/** Personaggio minimo per il calcolo puro: le due classi e la variante */
function pair(first: string, second: string, level: number, on = true): Character {
    const c = createEmptyCharacter();
    return {
        ...c, id: `${first}-${second}`, level,
        classId: getClassIdByName(first)!,
        secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: on },
    };
}

/** Personaggio ricalcolato (gradi delle armi veri), come nella scheda */
function built(first: string, second: string, level: number, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `${first}-${second}-built`, level,
        classId: getClassIdByName(first)!,
        secondaryClassId: getClassIdByName(second)!,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: on },
    }));
}

function single(name: string, level: number): Character {
    return { ...createEmptyCharacter(), level, classId: getClassIdByName(name)! };
}

const RANKS = [4, 6, 8];
const LEVELS = [1, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 20];

describe('Specializzazione con le Armi della seconda classe', () => {
    it('Mago + Pistolero e Pistolero + Mago al 9°, maestro: +3 in entrambi gli ordini (QA KO 2)', () => {
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Gunslinger', 9), 6)).toBe(3);
        expect(getWeaponSpecializationDamage(pair('Gunslinger', 'Wizard', 9), 6)).toBe(3);
    });

    it('Mago + Guerriero al 9°, maestro: +3 come Guerriero + Mago', () => {
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 9), 6)).toBe(3);
        expect(getWeaponSpecializationDamage(pair('Fighter', 'Wizard', 9), 6)).toBe(3);
    });

    it('variante spenta: il Mago da solo non l\'ha al 9°', () => {
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 9, false), 6)).toBe(0);
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Gunslinger', 9, false), 6)).toBe(0);
    });

    it('builder: al 6° non c\'è, al 7° arriva, tornando al 6° sparisce', () => {
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 6), 4)).toBe(0);
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 7), 4)).toBe(2);
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 6), 4)).toBe(0);
    });

    it('Superiore dalla seconda classe: Mago + Guerriero al 15°, maestro: +6 (il Mago da solo +3)', () => {
        expect(getWeaponSpecializationDamage(pair('Wizard', 'Fighter', 15), 6)).toBe(6);
        expect(getWeaponSpecializationDamage(single('Wizard', 15), 6)).toBe(3);
    });

    it('le due classi non si sommano: Guerriero + Guardiano al 17°, leggendario: +8, non +16', () => {
        expect(getWeaponSpecializationDamage(pair('Fighter', 'Guardian', 17), 8)).toBe(8);
        expect(getWeaponSpecializationDamage(pair('Guardian', 'Fighter', 7), 4)).toBe(2);
        expect(getWeaponSpecializationDamage(pair('Guardian', 'Fighter', 15), 4)).toBe(4);
    });

    it('Esemplare (senza specializzazione) + Guerriero: quella del Guerriero', () => {
        expect(getWeaponSpecializationDamage(pair('Exemplar', 'Fighter', 7), 4)).toBe(2);
        expect(getWeaponSpecializationDamage(pair('Fighter', 'Exemplar', 15), 6)).toBe(6);
    });

    it('nella vista della seconda classe (finestra della classe) lo stesso valore del personaggio', () => {
        expect(getWeaponSpecializationDamage(secondaryClassModalView(pair('Fighter', 'Wizard', 9))!, 6)).toBe(3);
        expect(getWeaponSpecializationDamage(secondaryClassModalView(pair('Wizard', 'Guardian', 15))!, 6)).toBe(3);
        expect(getWeaponSpecializationDamage(secondaryClassModalView(pair('Fighter', 'Guardian', 15))!, 6)).toBe(6);
    });

    it('ogni classe come seconda (e come prima) col Mago: il migliore dei due, a ogni livello e grado', () => {
        const names = getAllClassMetadata().map(m => m.name).filter(n => n !== 'Wizard');
        expect(names.length).toBeGreaterThan(20);
        for (const name of names) {
            for (const level of LEVELS) {
                for (const rank of RANKS) {
                    const best = Math.max(
                        getWeaponSpecializationDamage(single('Wizard', level), rank),
                        getWeaponSpecializationDamage(single(name, level), rank),
                    );
                    expect(getWeaponSpecializationDamage(pair('Wizard', name, level), rank), `Mago + ${name} ${level}° rango ${rank}`).toBe(best);
                    expect(getWeaponSpecializationDamage(pair(name, 'Wizard', level), rank), `${name} + Mago ${level}° rango ${rank}`).toBe(best);
                }
            }
        }
    });
});

describe('Specializzazione della seconda classe sul Colpo (scheda)', () => {
    const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
    const musket = () => getWeapons().find(w => w.name === 'Flintlock Musket')!;

    // senza gruppo di maestria scelto la spada lunga è da esperto (QA: Guerriero + Mago 1d8+6 = For 4 + 2)
    it('Mago + Guerriero 9°, spada lunga: specializzazione +2 come Guerriero + Mago', () => {
        expect(getWeaponDamageParts(built('Fighter', 'Wizard', 9), longsword())?.specialization).toBe(2);
        expect(getWeaponDamageParts(built('Wizard', 'Fighter', 9), longsword())?.specialization).toBe(2);
        expect(getWeaponDamageParts(built('Wizard', 'Fighter', 9, false), longsword())?.specialization).toBe(0);
    });

    it('Mago + Pistolero 9°, moschetto a pietra focaia: specializzazione +3 come Pistolero + Mago', () => {
        expect(getWeaponDamageParts(built('Gunslinger', 'Wizard', 9), musket())?.specialization).toBe(3);
        expect(getWeaponDamageParts(built('Wizard', 'Gunslinger', 9), musket())?.specialization).toBe(3);
    });
});

describe('fighterWeaponSpecialization: il Guerriero come seconda classe', () => {
    it('Mago + Guerriero: ha la Specializzazione al 7° e la Superiore al 15°; variante spenta no', () => {
        expect(hasWeaponSpecialization(pair('Wizard', 'Fighter', 7))).toBe(true);
        expect(hasWeaponSpecialization(pair('Wizard', 'Fighter', 6))).toBe(false);
        expect(hasGreaterWeaponSpecialization(pair('Wizard', 'Fighter', 15))).toBe(true);
        expect(hasWeaponSpecialization(pair('Wizard', 'Fighter', 9, false))).toBe(false);
    });

    it('Mago + Guerriero 9° ricalcolato: bonus +2 (esperto) come Guerriero + Mago e le armi qualificano', () => {
        const c = built('Wizard', 'Fighter', 9);
        expect(getWeaponSpecializationBonus(c)).toBe(getWeaponSpecializationBonus(built('Fighter', 'Wizard', 9)));
        expect(getWeaponSpecializationBonus(c)).toBe(2);
        expect(weaponQualifiesForSpecialization(c, [], 'sword')).toBe(true);
        expect(getWeaponSpecializationBonus(built('Wizard', 'Fighter', 9, false))).toBe(0);
    });
});
