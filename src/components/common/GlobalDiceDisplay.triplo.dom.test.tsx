// @vitest-environment happy-dom
/**
 * «Triplo (×3)» nella finestra dadi dell'arma e dell'incantesimo con tiro per colpire: stesso percorso del Critico (stessi extra «solo su critico»,
 * dado letale / fatale dopo la moltiplicazione), ma fattore 3 nella formula, nel titolo e nell'etichetta del tiro.
 * Il 3D non parte in happy-dom (Math.random a 0: ogni dado vale 1).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { SpellRollData, WeaponRollData } from '../../types/dice';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const weapon = (over: Partial<WeaponRollData> = {}): WeaponRollData => ({
    weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, ...over,
});
const critButton = () => container.querySelector('button.crit-btn:not(.triple-btn)') as HTMLButtonElement;
const tripleButton = () => container.querySelector('button.triple-btn') as HTMLButtonElement;
const last = () => api.rolls[api.rolls.length - 1];
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};

beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Triplo (×3) sulla carta dei Colpi', () => {
    it('bomba senza danni: nessun suggerimento con formula vuota', async () => {
        await mount('it');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ damage: '', damageType: 'bludgeoning' })); });
        expect(critButton().disabled).toBe(true);
        for (const btn of document.querySelectorAll<HTMLButtonElement>('.weapon-action-btn.damage-btn')) {
            expect(btn.title).not.toMatch(/\(\)|contundente/);
        }
    });
    it('il tasto c\'e\' accanto a Critico, con testo e titolo ×3 (IT)', async () => {
        await mount('it');
        await act(async () => { api.openDiceBoxWithWeapon(weapon()); });
        expect(tripleButton()).toBeTruthy();
        expect(tripleButton().textContent).toContain('Triplo (×3)');
        expect(tripleButton().title).toContain('(1d6+4)×3');
        expect(critButton().title).toContain('(1d6+4)×2');
    });

    it('tira il danno ×3 con etichetta «Triplo»; il Critico resta ×2', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon()); });
        await act(async () => { tripleButton().click(); });
        // si tira la formula normale; il ×3 è sul totale (ogni dado vale 1: (1+4)×3)
        expect(last().formula).toBe('1d6+4');
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, total: 15 });
        expect(last().label).toContain('Triple ×3');
        await act(async () => { critButton().click(); });
        expect(last().formula).toBe('1d6+4');
        expect(last()).toMatchObject({ doubled: true, total: 10 });
        expect(last().damageFactor).toBeUndefined();
        expect(last().label).toContain('(Critical)');
    });

    it('letale d10: il dado extra resta fuori dalla moltiplicazione ×3', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ criticalDice: '+1d10' })); });
        await act(async () => { tripleButton().click(); });
        expect(last().formula).toBe('1d6+4+1d10');
        // (1+4)×3 + 1: il d10 sta fuori dalla moltiplicazione
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, undoubledDice: 1, undoubledText: '+1d10', total: 16 });
    });

    it('fatale d12: i dadi dell\'arma diventano d12, ×3, piu\' un d12', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ fatalDie: 12 })); });
        await act(async () => { tripleButton().click(); });
        expect(last().formula).toBe('1d12+4+1d12');
        // (1+4)×3 + 1: il d12 fatale extra non si triplica
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, undoubledDice: 1, total: 16 });
    });
});

describe('Triplo (×3) sugli impulsi: solo con tiro per colpire (Esplosione, Colpo), non a tiro salvezza', () => {
    const impulse = (impulseType: 'blast' | 'attack' | 'damage') => ({
        impulseType, impulseName: 'Test Impulse', element: 'fire', attackBonus: 9, damage: '2d6', isAgile: false, isMelee: false, isTwoActions: false,
    });

    it('Esplosione: tasto presente, danno ×3; impulso a tiro salvezza: Critico ma nessun Triplo', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithImpulse(impulse('blast')); });
        expect(tripleButton()).toBeTruthy();
        await act(async () => { tripleButton().click(); });
        expect(last().formula).toBe('2d6');
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, total: 6 }); // 2 dadi da 1, ×3
        expect(last().label).toContain('Triple ×3');
        await act(async () => { api.openDiceBoxWithImpulse(impulse('damage')); });
        expect(critButton()).toBeTruthy();
        expect(container.querySelector('button.triple-btn')).toBeNull();
    });
});

describe('Triplo (×3) sull\'incantesimo con tiro per colpire', () => {
    const spell = (over: Partial<SpellRollData> = {}): SpellRollData => ({
        spellId: 'ray', spellName: 'Ray of Frost', spellAttack: 9, spellDC: 0, damage: '2d4 cold', requiresAttackRoll: true, scopeKey: 's', ...over,
    } as SpellRollData);

    it('con tiro per colpire: tasto presente e danno ×3; senza tiro per colpire: nessun tasto', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithSpell(spell()); });
        expect(tripleButton()).toBeTruthy();
        await act(async () => { tripleButton().click(); });
        expect(last().formula).toContain('2d4');
        expect(last().formula).not.toContain('6d4');
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, total: 6 }); // 2 dadi da 1, ×3
        expect(last().label).toContain('Triple ×3');
        await act(async () => { api.openDiceBoxWithSpell(spell({ requiresAttackRoll: false })); });
        expect(container.querySelector('button.triple-btn')).toBeNull();
    });
});
