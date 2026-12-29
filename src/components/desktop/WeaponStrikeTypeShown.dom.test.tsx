// @vitest-environment happy-dom
/**
 * Nono QA E1: Mazza con «Tagliente» nel tipo personalizzato: il tiro era tagliente, la carta restava «1d6 contundente» (la scomposizione
 * del danno partiva dal tipo dell'arma). I test leggono il testo scritto sulla carta e nell'anteprima delle opzioni: confrontare con la
 * carta del tipo canonico non basta, perché sbagliavano tutte e due.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, WeaponCustomization } from '../../types';
import { classes, getWeapons } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { it as italian } from '../../i18n/it';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
const unmount = () => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
};
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
});
afterEach(() => {
    unmount();
    vi.restoreAllMocks();
    localStorage.clear();
});

const mount = (element: ReactElement) => {
    unmount();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
};
const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] => Array.from(document.body.querySelectorAll<T>(selector));

const fighter = (equipment: EquippedItem[]): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    equipment,
});
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const wielded = (name: string, customization: Partial<WeaponCustomization>) => ({
    id: weapon(name).id, instanceId: 'a', name: weapon(name).name, bulk: weapon(name).bulk, invested: false, worn: false, wielded: { hands: 1 },
    customization,
}) as unknown as EquippedItem;

/** La carta del Colpo dell'arma (non quella del Pugno, che è sempre contundente) */
const card = (name: string, customization: Partial<WeaponCustomization>): HTMLElement => {
    mount(<WeaponsPanel character={fighter([wielded(name, customization)])} onCharacterUpdate={() => undefined} />);
    const found = all('.weapon-card').find(n => (n.textContent ?? '').includes(weapon(name).nameIt || name));
    expect(found, `carta di «${name}»`).toBeDefined();
    return found!;
};
/** Il danno scritto sulla carta, con il markup: testo, nomi delle icone dei tipi e suggerimento */
const damageOf = (name: string, customization: Partial<WeaponCustomization>) => {
    const value = card(name, customization).querySelector('.damage-value')!;
    return { text: (value.textContent ?? '').replace(/\s+/g, ' ').trim(), markup: value.outerHTML };
};

describe('la carta del Colpo scrive il tipo di danno personalizzato', () => {
    it.each(['slashing', 'tagliente', 'Taglienti'])('Mazza con «%s» salvato: «tagliente», mai «contundente»', stored => {
        const damage = damageOf('Mace', { customDamageType: stored });
        expect(damage.markup).toContain('tagliente');
        expect(damage.markup).not.toContain('contundente');
    });

    it('un testo che non è un tipo si legge com’è', () => {
        const damage = damageOf('Mace', { customDamageType: 'Caos' });
        expect(damage.text).toContain('Caos');
        expect(damage.markup).not.toContain('contundente');
    });

    it('arma a danno fisso: anche il danno di base prende il tipo personalizzato', () => {
        const flat = getWeapons().find(w => /^\d+$/.test(w.damage) && w.damageType === 'piercing')!;
        const damage = damageOf(flat.name, { customDamageType: 'fuoco' });
        expect(damage.markup).toContain('fuoco');
        expect(damage.markup).not.toContain('perforante');
    });

    it('un danno extra dello stesso tipo si somma al danno dell’arma', () => {
        // sulla carta la parola del tipo è un'icona: il testo intero sta nel suggerimento («1d6+3 tagliente», senza un secondo addendo)
        const title = card('Mace', { customDamageType: 'tagliente', extraDamage: [{ id: 'x', amount: '2', damageType: 'slashing' }] })
            .querySelector('.damage-value')!.getAttribute('title');
        expect(title).toMatch(/^1d6\+\d+ tagliente$/);
    });

    it.each([undefined, '   '])('senza tipo personalizzato (%j) resta quello dell’arma', stored => {
        expect(damageOf('Mace', { customDamageType: stored }).markup).toContain('contundente');
    });

    it('anteprima del Colpo nelle opzioni dell’arma: stesso tipo della carta', () => {
        const options = card('Mace', { customDamageType: 'tagliente' }).querySelector<HTMLElement>(`button.weapon-options-btn[aria-label="${italian['weapons.options']}"]`);
        expect(options, 'pulsante delle opzioni').toBeTruthy();
        act(() => { options!.click(); });
        const preview = all('.weapon-options-modal .rune-total-price[aria-live="polite"]')[0];
        expect(preview, 'anteprima del Colpo').toBeDefined();
        expect(preview.outerHTML).toContain('tagliente');
        expect(preview.outerHTML).not.toContain('contundente');
    });
});
