// @vitest-environment happy-dom
// The cards on a minion: Italian names, the condition's + and the remove button, what is added from the sheet
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { backToCloseCore } from '../../hooks/useBackToClose';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getEffectLibrary } from '../../data/effectLibrary';
import { getConditions } from '../../data/pf2e-loader';
import { createActiveEffect } from '../../utils/effectInstances';
import { MinionEffects } from './MinionEffects';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
let latest: Character;

const nature = { level: 5, mindless: false, speaks: false, immunities: [] };

function Harness({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    latest = character;
    return <MinionEffects character={character} onCharacterUpdate={setCharacter} minionId="wolf" nature={nature} name="Lupo" />;
}

const start = (): Character => {
    const heroism = getEffectLibrary().find(d => d.name === 'Heroism')!;
    const frightened = getConditions().find(c => c.name === 'Frightened')!;
    return {
        ...createEmptyCharacter(), level: 5,
        minionStates: { wolf: { conditions: [{ id: frightened.id, value: 2 }], effects: [{ ...createActiveEffect(heroism, 'card', { rank: 3 }), roundsRemaining: 100 }] } },
    };
};

const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
const click = (element: HTMLElement) => act(() => { element.click(); });

beforeEach(() => {
    // The «back» stack of the windows belongs to the module: no test may start with an entry left by the one before
    expect(backToCloseCore.depth()).toBe(0);
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root.render(<LanguageProvider><Harness initial={start()} /></LanguageProvider>));
});

afterEach(async () => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    // Unmounting releases the «back» entries on a timer: let it run, then clear the rest (as testSetup does between files)
    if (backToCloseCore.depth() > 0) await new Promise(resolve => setTimeout(resolve, 50));
    backToCloseCore.reset();
});

describe('the cards on a minion, in Italian', () => {
    it('B2009: effetto di un alleato senza nome', () => {
        const pg = start();
        pg.minionStates!.wolf.effects![0].fromAlly = { uid: 'ally', key: 'spell:heroism', name: '' };
        act(() => root.render(<LanguageProvider><Harness key="ally" initial={pg} /></LanguageProvider>));
        expect(host.textContent).toContain('da Giocatore');
    });

    it('names the condition and the effect, with the rounds left', () => {
        const text = host.textContent!;
        expect(text).toContain('Effetti e condizioni');
        expect(text).toContain('Spaventato 2');
        expect(text).toContain('Eroismo');
        expect(text).toContain('100');
        expect(text).not.toMatch(/Frightened|Heroism|minion\./);
    });

    it('raises the condition and removes the card', () => {
        click(button('Aumenta Spaventato'));
        expect(latest.minionStates!.wolf.conditions![0].value).toBe(3);
        click(button('Togli Eroismo'));
        expect(latest.minionStates!.wolf.effects ?? []).toEqual([]);
    });

    // The pet card moves on hover (`.card:hover { transform }`): a `position: fixed` window drawn inside it would be cut to the card
    it.each([
        ['+ Condizione', '.condition-browser-modal'],
        ['+ Effetto', '.buff-browser-modal'],
    ])('«%s» opens its window for this minion on the page body, outside the card of the pet', (label, selector) => {
        click([...host.querySelectorAll('button')].find(b => b.textContent === label)!);
        const modal = document.querySelector(selector)!;
        expect(modal.querySelector('.modal-header')!.textContent).toContain('Lupo');
        expect(modal.parentElement!.parentElement).toBe(document.body);
        click(modal.querySelector<HTMLButtonElement>('.modal-close')!);
        expect(document.querySelector(selector)).toBeNull();
    });
});
