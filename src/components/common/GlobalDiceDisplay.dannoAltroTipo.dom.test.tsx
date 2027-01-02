// @vitest-environment happy-dom
/**
 * Lotto H1 (punto 3): il danno piatto di un tipo diverso da quello del Colpo (la forza dell'Arcane Cascade, il Furore di un istinto spirituale, un «+3 fuoco» personalizzato,
 * una spunta «+1 fuoco» come Smithing Weapons) resta FUORI dal totale del tiro e si legge a parte, con il suo tipo (`DiceRoll.typedExtras`), come per gli incantesimi (Oath of the Slayer).
 * Player Core, «Damage Rolls» (p. 407-408): immunita', debolezze e resistenze si applicano a ogni tipo di danno separatamente («7 slashing e 4 fire, resistenza 5 a tutto: 2 e 0»).
 * Il 3D non parte in happy-dom (Math.random a 0: ogni dado vale 1).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import { clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { scopedModifierId } from '../../utils/optionalRollStore';
import { rollDiceText } from '../../utils/gmRollsLog';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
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
const damageButton = () => container.querySelector('button.damage-btn:not(.crit-btn):not(.triple-btn)') as HTMLButtonElement;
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
const fireTick = (over: Partial<OptionalRollModifier> = {}): OptionalRollModifier => ({
    id: scopedModifierId('k', 'smithing'), name: 'Smithing Weapons', bonus: 1, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Smithing Weapons', damageType: 'fire', ...over,
});

beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Titolo dei pulsanti del danno con dadi di un altro tipo (Draining Strike: fix QA giro H, riga 23)', () => {
    it('Colpo Fulminante: separa il dado elementale dal danno dell’arma e dal +1 fisso', async () => {
        await mount('it');
        const tick = fireTick({ name: 'Fulminating Shot', source: 'Fulminating Shot', nameIt: 'Colpo Fulminante',
            bonus: 0, damageType: undefined, dice: '1d6', diceType: 'fire' });
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ damage: '1d6', isRanged: true, optionalModifiers: [tick],
            extraTypedDamage: [{ value: 1, damageType: 'cold' }] })); });
        await act(async () => { setArmedModifier(tick, true); });
        expect.soft(damageButton().title).toContain('1d6 perforante (+1d6 fuoco) + 1 freddo');
        expect.soft(critButton().title).toContain('(+1d6 fuoco ×2)');
        expect.soft(tripleButton().title).toContain('(+1d6 fuoco ×3)');
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+1d6');
        expect(last().label).toContain('1d6 fuoco');
        expect(damageButton().title).not.toContain('fuoco');
    });

    it('keeps critical-only and undoubled dice out of the multiplier', async () => {
        await mount('en');
        const ticks = [
            fireTick({ bonus: 0, damageType: undefined, dice: '2d6', diceType: 'acid', critical: true }),
            fireTick({ id: scopedModifierId('k', 'cold'), bonus: 0, damageType: undefined, dice: '1d4', diceType: 'cold', undoubled: true }),
        ];
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ optionalModifiers: ticks })); });
        await act(async () => { ticks.forEach(m => setArmedModifier(m, true)); });
        expect(damageButton().title).not.toContain('acid');
        expect.soft(damageButton().title).toContain('(+1d4 cold)');
        expect.soft(critButton().title).toContain('(+2d6 acid +1d4 cold)');
        expect.soft(tripleButton().title).toContain('(+2d6 acid +1d4 cold)');
        expect(critButton().title.match(/2d6/g)).toHaveLength(1);
        await act(async () => { critButton().click(); });
        expect(last().total).toBe(13);
    });

    it('«1d4+2 perforante (+3d6 spirituale)»: i dadi dello spirito stanno una volta sola, nella nota; il tiro li ha nella formula', async () => {
        await mount('it');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ weaponName: 'Dagger', damage: '1d4+2+3d6', damageType: 'piercing', diceGroupTypes: [undefined, 'spirit'], extraTypedDice: [{ damageType: 'spirit', dice: '3d6' }] })); });
        expect(damageButton().title).not.toContain('2+3d6');
        expect(damageButton().title).toContain('1d4+2');
        expect(damageButton().title).toMatch(/\(\+3d6 spirit/);
        expect(damageButton().title.match(/3d6/g)).toHaveLength(1);
        expect(critButton().title.match(/3d6/g)).toHaveLength(1);
        // il tiro vero tiene i 3d6 nella formula (nel totale)
        await act(async () => { damageButton().click(); });
        expect(last().formula).toContain('3d6');
    });
});

describe('Colpi: danno piatto di un altro tipo, a parte dal totale', () => {
    it('la forza dell\'Arcane Cascade (+1) non e\' nel totale: 1d6+4 piercing = 5, a parte «+1 force»; critico ×2 e triplo ×3 la moltiplicano', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ extraTypedDamage: [{ damageType: 'force', value: 1 }] })); });
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+4');
        expect(last().total).toBe(5);
        expect(last().typedExtras).toEqual([{ damageType: 'force', value: 1 }]);
        await act(async () => { critButton().click(); });
        expect(last()).toMatchObject({ doubled: true, total: 10, typedExtras: [{ damageType: 'force', value: 2 }] });
        await act(async () => { tripleButton().click(); });
        expect(last()).toMatchObject({ doubled: true, damageFactor: 3, total: 15, typedExtras: [{ damageType: 'force', value: 3 }] });
        // l'etichetta non ripete il valore a parte: lo mostra la finestra accanto al totale
        expect(last().label).not.toContain('force');
    });

    it('la finestra mostra «+ 1» con l\'icona del tipo accanto al totale (IT: «forza»); il titolo del pulsante lo elenca dopo la formula', async () => {
        await mount('it');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ extraTypedDamage: [{ damageType: 'force', value: 1 }] })); });
        expect(damageButton().title).toContain('1d6+4');
        expect(damageButton().title).toMatch(/\+ 1 /);
        await act(async () => { damageButton().click(); });
        const extra = container.querySelector('.roll-typed-extra');
        expect(extra?.textContent?.replace(/\s+/g, ' ')).toContain('+ 1');
        expect(extra?.querySelector('.damage-type-icon')?.getAttribute('title')).toBe('forza');
    });

    it('il registro del GM scrive il valore a parte dopo i dadi: «1d6+4 [1] + 1 force»', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ extraTypedDamage: [{ damageType: 'force', value: 1 }] })); });
        await act(async () => { damageButton().click(); });
        expect(rollDiceText(last())).toMatch(/^1d6\+4 \[1\] \+ 1 force$/);
    });

    it('una spunta di danno piatto di un altro tipo (Smithing Weapons +1 fuoco) e\' a parte; dello stesso tipo del Colpo resta nel totale', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ optionalModifiers: [fireTick(), fireTick({ id: scopedModifierId('k', 'same'), name: 'Same', damageType: 'piercing', bonus: 2 })] })); });
        setArmedModifier(fireTick(), true);
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+4');
        expect(last().typedExtras).toEqual([{ damageType: 'fire', value: 1 }]);
        expect(last().total).toBe(5);
        setArmedModifier(fireTick({ id: scopedModifierId('k', 'same'), name: 'Same', damageType: 'piercing', bonus: 2 }), true);
        await act(async () => { damageButton().click(); });
        expect(last().formula).toBe('1d6+4+2');
        expect(last().typedExtras).toBeUndefined();
        expect(last().total).toBe(7);
    });

    it('una spunta di tipo diverso «solo sul critico» non esce a parte su ogni colpo: sul tiro normale non c\'e\', sul critico e\' un extra non moltiplicato (come prima)', async () => {
        await mount('en');
        const critOnly = fireTick({ id: scopedModifierId('k', 'crit-fire'), name: 'Crit fire', critical: true, bonus: 2 });
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ optionalModifiers: [critOnly] })); });
        setArmedModifier(critOnly, true);
        await act(async () => { damageButton().click(); });
        // tiro normale: la spunta solo-critico non si applica e resta armata; niente valore a parte
        expect(last().typedExtras).toBeUndefined();
        expect(last().total).toBe(5);
        await act(async () => { critButton().click(); });
        // critico: (1+4)×2 = 10, piu' il +2 fuori dalla moltiplicazione = 12; non un «+ 2 fuoco» a parte raddoppiato
        expect(last()).toMatchObject({ doubled: true, total: 12 });
        expect(last().typedExtras).toBeUndefined();
    });

    it('la precisione e\' una categoria del danno del Colpo, non un tipo: resta nel totale e nell\'etichetta («+2 precision»)', async () => {
        await mount('en');
        await act(async () => { api.openDiceBoxWithWeapon(weapon({ damage: '1d6+4+2', labelTypedDamage: [{ damageType: 'precision', value: 2 }] })); });
        await act(async () => { damageButton().click(); });
        expect(last().total).toBe(7);
        expect(last().typedExtras).toBeUndefined();
        expect(last().label).toContain('+2 precision');
    });
});
