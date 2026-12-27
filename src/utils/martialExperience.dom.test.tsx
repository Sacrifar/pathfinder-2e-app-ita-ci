// @vitest-environment happy-dom
/**
 * Martial Experience (Elf 5): «When wielding a weapon you aren't proficient with, treat your level as your proficiency bonus. At 11th level, you become trained in all weapons.»
 * The same number on the sheet's attack, in the MAP row, in the header of the weapon proficiencies and in the roll's typed bonuses.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../hooks/useLanguage';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { WeaponsPanel } from '../components/desktop/WeaponsPanel';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getWeapons } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFistWeapon } from './fistStrike';
import { calculateWeaponAttack, getWeaponAttackBonus } from './pf2e-math';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getOptionalRollModifiers } from './situationalEffects';
import { getStrikeAttackBonus, getStrikeExistingBonuses } from './strikeData';

vi.mock('../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const IDS = ['martial-experience', 'qXl2cOh3wL3QszCy'];
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const elf = (level: number, featIds: string[], over: Partial<Character> = {}, cls = 'Wizard'): Character => {
    const c = recalculateCharacter({
        ...createEmptyCharacter(), level, classId: getClassIdByName(cls)!, ancestryId: ancestries.find(a => a.name === 'Elf')!.id,
        feats: featIds.map(featId => ({ featId, level: 5, source: 'ancestry' })), ...over,
    } as unknown as Character);
    return { ...c, abilityScores: { ...c.abilityScores, str: 18, dex: 10 } };
};
const attack = (c: Character, name: string) => getWeaponAttackBonus(c, weapon(name));

describe.each(IDS)('Martial Experience (%s)', id => {
    it('arma in cui non si è addestrati: il livello è il bonus di competenza fino al 10°, addestrato dall\'11°', () => {
        expect(attack(elf(5, [id]), 'Longsword')).toBe(9);
        expect(attack(elf(10, [id]), 'Longsword')).toBe(14);
        expect(attack(elf(11, [id]), 'Longsword')).toBe(17);
        expect(calculateWeaponAttack(elf(5, [id]), weapon('Longsword'))).toEqual([9, 4, -1]);
        expect(getStrikeAttackBonus(elf(5, [id]), weapon('Longsword'))).toBe(9);
    });

    it('armi avanzate comprese; armi già competenti, colpi senz\'armi e Guerriero invariati', () => {
        expect(attack(elf(5, [id]), 'Dwarven War Axe')).toBe(9);
        for (const level of [5, 10, 11]) {
            expect(attack(elf(level, [id]), 'Dagger')).toBe(attack(elf(level, []), 'Dagger'));
            const [mio, senza] = [elf(level, [id]), elf(level, [])];
            expect(getWeaponAttackBonus(mio, getFistWeapon(mio))).toBe(getWeaponAttackBonus(senza, getFistWeapon(senza)));
            expect(attack(elf(level, [id], {}, 'Fighter'), 'Longsword')).toBe(attack(elf(level, [], {}, 'Fighter'), 'Longsword'));
        }
    });

    it('competenza senza livello: il bonus pari al livello vale 0, come per le altre competenze', () => {
        const senzaLivello = { variantRules: { ...createEmptyCharacter().variantRules, proficiencyWithoutLevel: true } };
        expect(attack(elf(10, [id], senzaLivello), 'Longsword')).toBe(4);
        expect(attack(elf(11, [id], senzaLivello), 'Longsword')).toBe(6);
    });

    it('livello su e giù, talento tolto e scheda riaperta', () => {
        let c = elf(10, [id]);
        const passo = (over: Partial<Character>) => {
            const next = recalculateCharacter({ ...c, ...over });
            c = { ...next, abilityScores: { ...next.abilityScores, str: 18, dex: 10 } };
            return attack(c, 'Longsword');
        };
        expect(passo({ level: 1 })).toBe(4);
        expect(passo({ level: 7 })).toBe(11);
        expect(passo({ level: 11 })).toBe(17);
        expect(passo({ level: 10 })).toBe(14);
        const riaperta = prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
        expect(attack({ ...riaperta, abilityScores: c.abilityScores }, 'Longsword')).toBe(14);
        expect(passo({ feats: [] })).toBe(4);
    });
});

it('senza il talento un\'arma non competente resta senza bonus di competenza', () => {
    for (const level of [5, 10, 11]) expect(attack(elf(level, []), 'Longsword')).toBe(4);
});

it('con il Warrior\'s Training Ring spuntato il livello non conta due volte', () => {
    const ring = { equipment: [{ id: 'c0gjWASSeNIRNmEw', name: "Warrior's Training Ring", worn: true, bulk: 0, quantity: 1, invested: true }] } as unknown as Partial<Character>;
    const tiro = (c: Character) => {
        const tick = getOptionalRollModifiers(c, 'strike-attack').find(t => t.source === "Warrior's Training Ring")!;
        setArmedModifier(tick, true);
        const total = applyArmedModifiers(['strike-attack', 'attack'], attack(c, 'Longsword'), getStrikeExistingBonuses(c, weapon('Longsword')).attack).modifier;
        clearArmedModifiers();
        return total;
    };
    expect(tiro(elf(10, [], ring))).toBe(14);
    expect(tiro(elf(10, IDS.slice(0, 1), ring))).toBe(14);
});

describe('testata delle competenze nel pannello Armi', () => {
    let container: HTMLDivElement;
    let root: Root;
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });
    const totals = async (c: Character) => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><WeaponsPanel character={c} onCharacterUpdate={() => { /* solo lettura */ }} /></DiceRollerProvider></LanguageProvider>); });
        return [...container.querySelectorAll('.weapon-prof-item .prof-total')].map(e => e.textContent);
    };

    it('Mago Elfo di 5° con Forza +4: guerra e avanzate mostrano lo stesso +9 dell\'attacco, senza un grado acceso', async () => {
        expect(await totals(elf(5, IDS.slice(0, 1)))).toEqual(['+11', '+9', '+9', '+11']);
        expect(container.querySelectorAll('.weapon-prof-item')[1].querySelectorAll('.prof-badge.active')).toHaveLength(0);
    });

    it('senza il talento guerra e avanzate restano a +0', async () => {
        expect(await totals(elf(5, []))).toEqual(['+11', '+0', '+0', '+11']);
    });
});
