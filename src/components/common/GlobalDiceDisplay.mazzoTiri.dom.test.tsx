// @vitest-environment happy-dom
/**
 * Dai tasti di tiro veri alla finestra dei dadi: sul 20 e sull'1 naturale di un Colpo di un mostro del GM e di un compagno animale
 * compare il tasto della carta giusta, e la carta pescata ha la riga di quell'attacco.
 * Il 3D non parte in happy-dom; Math.random decide il d20 (0.999 → 20, 0 → 1) e la carta pescata (0 → la prima rimasta).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { createAnimalCompanion } from '../../data/pets';
import { createEmptyCharacter, type CriticalDeckState } from '../../types/character';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { setCriticalDeckHost } from '../../utils/criticalDeckHost';
import { loadCriticalDeckIt } from '../../utils/criticalDeck';
import { GMMonsterStatBlock } from '../desktop/GMMonsterStatBlock';
import { GmCriticalDeckToggle } from '../desktop/GmCriticalDeckToggle';
import { PetsPanel } from '../desktop/PetsPanel';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let deck: CriticalDeckState | undefined;
let unregister: (() => void) | undefined;
let random: ReturnType<typeof vi.spyOn>;

const pause = (ms = 200) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const mount = async (node: ReactNode) => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><GlobalDiceDisplay />{node}</DiceRollerProvider></LanguageProvider>); });
};
const click = async (element: Element | null | undefined) => { expect(element).toBeTruthy(); await act(async () => { (element as HTMLElement).click(); }); };
/** Clicks a real attack button; `die` is the natural d20 */
const attack = async (button: Element | null | undefined, die: number) => {
    random.mockReturnValue(die === 20 ? 0.999 : (die - 1) / 20);
    await click(button);
    await pause();
    random.mockReturnValue(0);
    await pause();
};
const suggestion = () => container.querySelector('button.critical-deck-suggest');
const card = () => container.querySelector('.critical-deck-card');
const ownColumn = () => card()!.querySelector('.critical-deck-row.is-own .critical-deck-row-column')!.textContent;

const monster = (): GMMonster => ({ ...createGMMonster(), id: 'wolf', name: 'Wolf', nameIt: 'Lupo', attacks: [{ name: 'Jaws', bonus: 9, damage: '1d8+2 piercing', traits: 'unarmed' }] });

beforeAll(async () => { await loadContentTranslations(); await loadCriticalDeckIt(); await import('./CriticalDeckSection'); });
beforeEach(() => { deck = undefined; random = vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    unregister?.();
    unregister = undefined;
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Colpo di un mostro del GM', () => {
    const attackButton = () => container.querySelector('.gm-attack-roll button');
    // Regola del livello (carta «The Rules»): il GM pesca per un mostro solo se il suo livello è almeno quello del bersaglio; qui un PG del tavolo
    // dello stesso livello del mostro. Senza PG noti (bersaglio ignoto) il colpo critico si pesca a mano
    const mountGm = async (targetLevels: number[] = [monster().level]) => {
        await mount(<><GmCriticalDeckToggle targetLevels={targetLevels} /><GMMonsterStatBlock monster={monster()} /></>);
        await click(container.querySelector('.gm-critical-deck input'));
    };

    it('bersaglio ignoto (nessun PG in sessione): né sul 20 né sull\'1 naturale c\'è il tasto evidenziato, la pesca a mano resta', async () => {
        await mountGm([]);
        await attack(attackButton(), 20);
        expect(suggestion()).toBeNull();
        expect(container.querySelector('button.critical-deck-manual-hit')).toBeTruthy();
        await attack(attackButton(), 1);
        expect(suggestion()).toBeNull();
        expect(container.querySelector('button.critical-deck-manual-fumble')).toBeTruthy();
    });

    it.each([
        [20, 'Pesca la carta del colpo critico', 'Perforante'],
        [1, 'Pesca la carta del fallimento critico', 'Senz\'armi'],
    ])('sul %i naturale compare il tasto della carta, con la riga del Colpo', async (die, label, column) => {
        await mountGm();
        await attack(attackButton(), die);
        expect(suggestion()!.textContent).toBe(label);
        await click(suggestion());
        await pause(20);
        expect(ownColumn()).toBe(column);
    });

    it('con l\'interruttore spento la finestra non ha il mazzo', async () => {
        await mount(<><GmCriticalDeckToggle /><GMMonsterStatBlock monster={monster()} /></>);
        await attack(attackButton(), 20);
        expect(suggestion()).toBeNull();
        expect(container.querySelector('.critical-deck-section')).toBeNull();
    });
});

describe('Colpo del compagno animale', () => {
    it.each([
        [20, 'Pesca la carta del colpo critico', 'Perforante'],
        [1, 'Pesca la carta del fallimento critico', 'Senz\'armi'],
    ])('sul %i naturale compare il tasto della carta, con la riga del Colpo', async (die, label, column) => {
        unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; } });
        const pet = createAnimalCompanion('Lupo', 'wolf', 3);
        await mount(<PetsPanel character={{ ...createEmptyCharacter(), level: 3, pets: [pet] }} onCharacterUpdate={() => undefined} />);
        await attack(container.querySelector('.pet-attack-roll'), die);
        expect(suggestion()!.textContent).toBe(label);
        await click(suggestion());
        await pause(20);
        expect(ownColumn()).toBe(column);
        expect(deck!.last!.number).toBe(1);
    });
});
