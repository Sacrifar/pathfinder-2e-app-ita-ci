// @vitest-environment happy-dom
/**
 * Mazzo dei critici del GM: interruttore del pannello dei mostri (spento di default, ricordato sul dispositivo, mazzo del dispositivo
 * senza sessione) e Colpi dello statblock che portano le righe dei mazzi. I danni e gli altri d20 non sono tiri per colpire.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { getCriticalDeckHost } from '../../utils/criticalDeckHost';
import { drawCard } from '../../utils/criticalDeck';
import { setTableDeckDepsForTests } from '../../utils/criticalDeckTable';
import { GM_DECK_STORAGE_KEY } from '../../utils/gmCriticalDeck';
import { GmCriticalDeckToggle } from './GmCriticalDeckToggle';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const mount = async (node: ReactNode) => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{node}</DiceRollerProvider></LanguageProvider>); });
};
const unmount = async () => {
    if (!container?.isConnected) return;
    await act(async () => { root.unmount(); });
    container.remove();
};
afterEach(async () => { await unmount(); document.body.innerHTML = ''; localStorage.clear(); setTableDeckDepsForTests(); });

const toggle = () => container.querySelector('.gm-critical-deck input[type="checkbox"]') as HTMLInputElement;
const shuffle = () => container.querySelector('.gm-critical-deck button.critical-deck-shuffle') as HTMLButtonElement | null;
const click = async (element: HTMLElement | null) => { expect(element).toBeTruthy(); await act(async () => { element!.click(); }); };

describe('interruttore del mazzo nel pannello dei mostri', () => {
    it('spento di default: nessun mazzo nella finestra dei dadi', async () => {
        await mount(<GmCriticalDeckToggle />);
        expect(container.textContent).toContain('Mazzo dei critici');
        expect(toggle().checked).toBe(false);
        expect(getCriticalDeckHost()).toBeNull();
        expect(shuffle()).toBeNull();
    });

    it('acceso: la finestra dei dadi ha il mazzo del dispositivo, ricordato anche riaprendo il pannello', async () => {
        await mount(<GmCriticalDeckToggle />);
        await click(toggle());
        expect(getCriticalDeckHost()?.characterId).toBe('gm');
        expect(container.textContent).toContain('53/53');
        await act(async () => { const host = getCriticalDeckHost()!; host.write(drawCard(host.read(), 'hit', () => 0).state); });
        expect(container.textContent).toContain('52/53');
        expect(JSON.parse(localStorage.getItem(GM_DECK_STORAGE_KEY)!)).toMatchObject({ enabled: true, deck: { hit: [1] } });

        await unmount();
        expect(getCriticalDeckHost()).toBeNull();
        await mount(<GmCriticalDeckToggle />);
        expect(toggle().checked).toBe(true);
        expect(getCriticalDeckHost()!.read()!.hit).toEqual([1]);
        await click(shuffle());
        expect(getCriticalDeckHost()!.read()!.hit).toEqual([]);
        expect(container.textContent).toContain('53/53');
    });

    it('Variante mortale del GM: spenta di partenza, nel riquadro delle carte; accesa arriva alla finestra dei dadi ed è ricordata sul dispositivo', async () => {
        await mount(<GmCriticalDeckToggle />);
        const deadly = () => container.querySelector('.gm-critical-deck-panel input.critical-deck-deadly') as HTMLInputElement | null;
        expect(deadly()).toBeNull();
        await click(toggle());
        expect(deadly()!.checked).toBe(false);
        expect(deadly()!.closest('label')!.textContent).toContain('Variante mortale');
        expect(getCriticalDeckHost()?.deadly).toBeFalsy();
        await click(deadly());
        expect(getCriticalDeckHost()?.deadly).toBe(true);
        expect(JSON.parse(localStorage.getItem(GM_DECK_STORAGE_KEY)!)).toMatchObject({ enabled: true, deadly: true });
        await unmount();
        await mount(<GmCriticalDeckToggle />);
        expect(getCriticalDeckHost()?.deadly).toBe(true);
    });

    it('presta alla finestra i livelli dei PG del tavolo, letti al momento (bersagli per la regola del livello)', async () => {
        let levels: Array<number | undefined> = [4];
        localStorage.setItem(GM_DECK_STORAGE_KEY, JSON.stringify({ enabled: true }));
        const Wrapper = () => <GmCriticalDeckToggle targetLevels={levels} />;
        await mount(<Wrapper />);
        expect(getCriticalDeckHost()!.targetLevels!()).toEqual([4]);
        levels = [4, 7];
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Wrapper /></DiceRollerProvider></LanguageProvider>); });
        expect(getCriticalDeckHost()!.targetLevels!()).toEqual([4, 7]);
    });

    it('un salvataggio rovinato non rompe il pannello', async () => {
        localStorage.setItem(GM_DECK_STORAGE_KEY, 'non-json');
        await mount(<GmCriticalDeckToggle />);
        expect(toggle().checked).toBe(false);
        await click(toggle());
        expect(container.textContent).toContain('53/53');
    });
});

const monster = (): GMMonster => ({
    ...createGMMonster(),
    id: 'wolf', name: 'Wolf', nameIt: 'Lupo',
    attacks: [
        { name: 'Jaws', bonus: 9, damage: '1d8+2 piercing', traits: 'unarmed' },
        { name: 'Shortbow', bonus: 8, damage: '1d6 piercing', traits: 'deadly-d10, range-increment-60' },
        { name: 'Flame Lash', bonus: 7, damage: '2d4 fire', traits: 'reach-10' },
    ],
});

describe('Colpi dello statblock del GM', () => {
    const attackGroups = () => [...container.querySelectorAll('.gm-attack-roll')] as HTMLElement[];

    it.each([
        [0, { hit: 'piercing', fumble: 'unarmed' }],
        [1, { hit: 'piercing', fumble: 'ranged' }],
        [2, { hit: undefined, fumble: 'melee' }],
    ])('il tiro per colpire n. %i porta le sue righe', async (index, expected) => {
        await mount(<GMMonsterStatBlock monster={monster()} />);
        await click(attackGroups()[index].querySelector('button'));
        expect(api.rolls.at(-1)!.deckAttack).toEqual(expected);
    });

    it('anche il secondo e il terzo attacco; danni e Percezione no', async () => {
        await mount(<GMMonsterStatBlock monster={monster()} />);
        await click(attackGroups()[0].querySelectorAll('button')[2]);
        expect(api.rolls.at(-1)!.deckAttack).toEqual({ hit: 'piercing', fumble: 'unarmed' });
        await click(container.querySelector('button.gm-damage-button'));
        expect(api.rolls.at(-1)!.damage).toBe(true);
        expect(api.rolls.at(-1)!.deckAttack).toBeUndefined();
    });

    it('il tiro per colpire porta livello e CD difficile del mostro (GM Core, CD per livello + 2): 3° → 20, 10° → 29, −1 → riga 0 (16)', async () => {
        for (const [level, dc] of [[3, 20], [10, 29], [-1, 16]] as const) {
            await mount(<GMMonsterStatBlock monster={{ ...monster(), level }} />);
            await click(attackGroups()[0].querySelector('button'));
            expect(api.rolls.at(-1)!.deckAttacker).toEqual({ level, dc });
            await click(container.querySelector('button.gm-damage-button'));
            expect(api.rolls.at(-1)!.deckAttacker).toBeUndefined();
            await unmount();
        }
    });

    it('la creatura evocata dal giocatore: anche i suoi Colpi pescano (mazzo della scheda)', async () => {
        await mount(<GMMonsterStatBlock monster={monster()} ownerRoll />);
        await click(attackGroups()[0].querySelector('button'));
        expect(api.rolls.at(-1)!.deckAttack).toEqual({ hit: 'piercing', fumble: 'unarmed' });
    });
});
