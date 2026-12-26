// @vitest-environment happy-dom
/**
 * N23 (audit K9-06/07/08 e K10-02): nella finestra dei dadi i titoli dei pulsanti dicono quello che il tiro farà con le spunte armate (chi tira i dadi veri
 * legge lì la formula), senza consumarle; un incantesimo con tiro per colpire ha anche il secondo e il terzo attacco con la penalità per attacchi multipli
 * (Player Core p. 402: vale per ogni prova col tratto attacco, anche gli attacchi con incantesimo). Il 3D non parte in happy-dom.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { ImpulseRollData, SpellRollData } from '../../types/dice';
import { clearArmedModifiers, getArmedModifiers } from '../../utils/optionalRollStore';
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

const tick = (id: string, selectors: string[], over: Partial<OptionalRollModifier> = {}): OptionalRollModifier =>
    ({ id, name: id, bonus: 2, bonusType: 'circumstance', selectors, conditions: [], source: id, ...over });
const spell = (over: Partial<SpellRollData> = {}): SpellRollData => ({
    spellId: 'spell-di-prova', spellName: 'Ray', rank: 1, damage: '2d6 fire', spellAttack: 12, spellDC: 22, castTime: '2', requiresAttackRoll: true,
    scopeKey: 'spell:ray', ...over,
});
const impulse = (over: Partial<ImpulseRollData> = {}): ImpulseRollData => ({
    impulseType: 'attack', impulseName: 'Blast', element: 'fire', attackBonus: 9, damage: '2d6', isAgile: false, isMelee: false, isTwoActions: false,
    scopeKey: 'impulse:blast', ...over,
});

const section = () => container.querySelector('.weapon-actions-section')!;
const attackButtons = () => Array.from(section().querySelectorAll<HTMLButtonElement>('.attack-btn'));
const title = (start: string) => Array.from(section().querySelectorAll('button')).map(b => b.getAttribute('title') ?? '').find(t => t.startsWith(start));
const button = (start: string) => Array.from(section().querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').startsWith(start)) as HTMLButtonElement;
const armAll = async () => {
    const boxes = () => Array.from(section().querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    for (let i = 0; i < boxes().length; i++) if (!boxes()[i].checked) await act(async () => { boxes()[i].click(); });
};
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const last = () => api.rolls[api.rolls.length - 1];

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});
const mount = async () => { await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); }); };
const openSpell = async (data: SpellRollData) => { await mount(); await act(async () => { api.openDiceBoxWithSpell(data); }); };

describe('impulso: titolo del pulsante d\'attacco (K9-06)', () => {
    it('con la spunta armata il titolo dice lo stesso numero del tiro; guardare il titolo non la consuma', async () => {
        await mount();
        await act(async () => { api.openDiceBoxWithImpulse(impulse({ optionalModifiers: [tick('aid', ['impulse-attack'])] })); });
        expect(title('Attack (')).toBe('Attack (1d20+9)');
        await armAll();
        expect(title('Attack (')).toBe('Attack (1d20+11)');
        expect(getArmedModifiers()).toHaveLength(1);
        await click(attackButtons()[0]);
        expect(last().formula).toBe('1d20+11');
    });
    it('bonus negativo: «1d20-1», non «1d20+-1»', async () => {
        await mount();
        await act(async () => { api.openDiceBoxWithImpulse(impulse({ attackBonus: -1 })); });
        expect(title('Attack (')).toBe('Attack (1d20-1)');
    });
});

describe('incantesimo: titolo e testo del pulsante d\'attacco (K9-07)', () => {
    it('con la spunta armata titolo e testo dicono lo stesso numero del tiro', async () => {
        await openSpell(spell({ optionalModifiers: [tick('aid', ['spell-attack'])] }));
        await armAll();
        expect(title('Spell Attack (')).toBe('Spell Attack (1d20+14)');
        expect(attackButtons()[0].textContent).toContain('(+14)');
        await click(attackButtons()[0]);
        expect(last().formula).toBe('1d20+14');
    });
});

describe('incantesimo: titoli del danno, del critico, del triplo e della cura (K9-08)', () => {
    const potency = () => tick('Potency', ['spell-damage'], { bonus: 4, bonusType: 'status' });
    it('danno: il titolo conta la spunta armata ed è la formula tirata', async () => {
        await openSpell(spell({ optionalModifiers: [potency()] }));
        expect(title('Damage Roll: ')).toBe('Damage Roll: 2d6 fire');
        await armAll();
        expect(title('Damage Roll: ')).toBe('Damage Roll: 2d6+4 fire');
        expect(getArmedModifiers()).toHaveLength(1);
        await click(button('Damage Roll: '));
        expect(last().formula).toBe('2d6+4 fire');
    });
    it('critico e triplo: tutto il danno con la spunta è dentro il moltiplicatore', async () => {
        await openSpell(spell({ optionalModifiers: [potency()] }));
        await armAll();
        expect(title('Critical Damage: ')).toBe('Critical Damage: (2d6+4 fire)×2');
        expect(title('Triple damage')).toMatch(/: \(2d6\+4 fire\)×3$/);
    });
    it('un extra solo sul critico sta fuori dal moltiplicatore e solo nei titoli del critico', async () => {
        await openSpell(spell({ optionalModifiers: [tick('Fatal', ['spell-damage'], { bonus: 0, dice: '1d10', critical: true, bonusType: 'untyped' })] }));
        await armAll();
        expect(title('Damage Roll: ')).toBe('Damage Roll: 2d6 fire');
        expect(title('Critical Damage: ')).toBe('Critical Damage: (2d6 fire)×2 + 1d10');
    });
    it('un bonus piatto di un altro tipo è scritto a parte col suo tipo, moltiplicato sul critico', async () => {
        await openSpell(spell({ optionalModifiers: [tick('Oath', ['spell-damage'], { bonus: 3, damageType: 'spirit', bonusType: 'untyped' })] }));
        await armAll();
        expect(title('Damage Roll: ')).toBe('Damage Roll: 2d6 fire + 3 spirit');
        expect(title('Critical Damage: ')).toBe('Critical Damage: (2d6 fire)×2 + 6 spirit');
        await click(button('Damage Roll: '));
        expect(last().formula).toBe('2d6 fire');
        expect(last().typedExtras).toEqual([{ damageType: 'spirit', value: 3 }]);
    });
    it('cura: il titolo conta la spunta della cura, non quella del danno', async () => {
        await openSpell(spell({ damage: '1d8 vitality', healing: '1d8 vitality', requiresAttackRoll: false, optionalModifiers: [tick('Staff', ['spell-healing'], { bonus: 2, bonusType: 'item' }), potency()] }));
        await armAll();
        expect(title('Healing: ')).toBe('Healing: 1d8+2 vitality');
        expect(title('Damage Roll: ')).toBe('Damage Roll: 1d8+4 vitality');
        await click(button('Healing: '));
        expect(last().formula).toBe('1d8+2 vitality');
    });
});

describe('incantesimo: secondo e terzo attacco (K10-02)', () => {
    it('tre pulsanti: il tiro e quello con la penalità -5 e -10; il tooltip dice che è la penalità per attacchi multipli, col numero del tiro', async () => {
        await openSpell(spell());
        // non sono attacchi in più: sono lo stesso attacco con la penalità per attacchi multipli
        expect(attackButtons().map(b => b.getAttribute('title'))).toEqual([
            'Spell Attack (1d20+12)',
            'Spell Attack (1d20+7): multiple attack penalty -5 (second attack of the turn)',
            'Spell Attack (1d20+2): multiple attack penalty -10 (third or later attack of the turn)',
        ]);
        expect(attackButtons().map(b => b.textContent?.trim())).toEqual(['Spell Attack (+12)', 'Attack -5', 'Attack -10']);
        await click(attackButtons()[1]);
        expect(last().formula).toBe('1d20+7');
        expect(last().label).toBe('Spell Attack: Ray (2)');
        await click(attackButtons()[2]);
        expect(last().formula).toBe('1d20+2');
        expect(last().label).toBe('Spell Attack: Ray (3)');
        await click(attackButtons()[0]);
        expect(last().formula).toBe('1d20+12');
        expect(last().label).toBe('Spell Attack: Ray');
    });
    // Al telefono il tooltip non si vede: la parola «penalità» sta in un'etichetta visibile sopra i due tasti, e il testo del tooltip è anche il loro nome accessibile
    it.each([['en', 'Multiple attack penalty'], ['it', 'Penalità per attacchi multipli']])('(%s) etichetta visibile sopra i due tasti con la penalità, aria-label uguale al tooltip', async (lang, label) => {
        localStorage.setItem('pf2e-language', lang);
        await openSpell(spell());
        const [first, second, third] = attackButtons();
        const group = second.parentElement!;
        expect(group).toBe(third.parentElement);
        expect(group.contains(first)).toBe(false);
        expect(group.firstElementChild!.textContent).toBe(label);
        expect(group.firstElementChild!.tagName).not.toBe('BUTTON');
        for (const b of [second, third]) expect(b.getAttribute('aria-label')).toBe(b.getAttribute('title'));
        expect(first.hasAttribute('aria-label')).toBe(false);
    });
    it('la spunta armata entra anche nel secondo attacco', async () => {
        await openSpell(spell({ optionalModifiers: [tick('aid', ['spell-attack'])] }));
        await armAll();
        await click(attackButtons()[1]);
        expect(last().formula).toBe('1d20+9');
    });
    it('in italiano', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await openSpell(spell());
        const texts = attackButtons().map(b => b.textContent?.trim());
        expect(texts[1]).toMatch(/^Attacco -5$/);
        expect(texts[2]).toMatch(/^Attacco -10$/);
        expect(attackButtons()[1].getAttribute('title')).toBe('Attacco incantesimo (1d20+7): penalità per attacchi multipli -5 (secondo attacco del turno)');
        expect(attackButtons()[2].getAttribute('title')).toBe('Attacco incantesimo (1d20+2): penalità per attacchi multipli -10 (terzo attacco del turno o successivo)');
    });
    it('con la spunta armata anche i tooltip con la penalità la contano', async () => {
        await openSpell(spell({ optionalModifiers: [tick('aid', ['spell-attack'])] }));
        await armAll();
        expect(attackButtons()[1].getAttribute('title')).toMatch(/^Spell Attack \(1d20\+9\)/);
        expect(attackButtons()[2].getAttribute('title')).toMatch(/^Spell Attack \(1d20\+4\)/);
        expect(getArmedModifiers()).toHaveLength(1);
    });
    it('un incantesimo a tiro salvezza non ha pulsanti d\'attacco', async () => {
        await openSpell(spell({ requiresAttackRoll: false }));
        expect(attackButtons()).toEqual([]);
    });
});
