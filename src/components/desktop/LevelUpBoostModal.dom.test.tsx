// @vitest-environment happy-dom
/** Rilievi L2 11 e 12: le anteprime delle due finestre degli aumenti mostrano i punteggi che la scheda avrà */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { backgrounds } from '../../data';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { applyLevelUpBoosts, previewLevelUpBoostScores } from '../../utils/boostActions';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { AbilityBoostModal } from './AbilityBoostModal';
import { BackgroundBrowser } from './BackgroundBrowser';
import { LevelUpBoostModal } from './LevelUpBoostModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const ORDER = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

async function render(node: React.ReactNode) {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const container = document.createElement('div');
    const root = createRoot(container);
    const rerender = (next: React.ReactNode) => act(async () => { root.render(<LanguageProvider>{next}</LanguageProvider>); });
    await rerender(node);
    const values = () => Array.from(container.querySelectorAll('.ability-scores-display .ability-value')).map(e => e.textContent?.replace(/\s+/g, ' ').trim());
    return { container, values, rerender, unmount: () => act(async () => { root.unmount(); }) };
}

const backgroundId = (name: string) => backgrounds.find(bg => bg.name === name)!.id;

it('The Hunted: il dettaglio riporta due aumenti e la finestra offre la terna senza doppioni', async () => {
    const character = { ...createEmptyCharacter(), backgroundId: backgroundId('The Hunted') };
    const view = await render(<BackgroundBrowser currentBackgroundId={character.backgroundId} onClose={vi.fn()} onSelect={vi.fn()} />);
    const rows = () => Array.from(view.container.querySelectorAll('.boost-slot')).map(row =>
        Array.from(row.querySelectorAll('button'), b => b.textContent));
    try {
        expect(view.container.querySelector('.boost-value')?.textContent).toContain('2');
        const apply = vi.fn();
        await view.rerender(<AbilityBoostModal character={character} onClose={vi.fn()} onApply={apply} />);
        const options = ['COS', 'DES', 'SAG'];
        expect(rows()).toEqual([options, options]);
        const click = (selector: string) => act(async () => { view.container.querySelector<HTMLButtonElement>(selector)!.click(); });
        await click('[data-testid="boost-background-0-wis"]');
        expect(rows()[1]).toEqual(options.slice(0, 2));
        await click('[data-testid="boost-background-1-con"]');
        expect(view.values()).toEqual(['10', '10', '12', '10', '12', '10']);
        await click('.modal-btn-primary');
        expect(apply.mock.calls[0][1].background).toEqual(['wis', 'con']);
    } finally { await view.unmount(); }
});

it('a finestra aperta il vincolo segue segno, divinità e background, senza cambiare la coppia salvata', async () => {
    const base = createEmptyCharacter();
    const apply = vi.fn();
    const modal = (name: string, choices: Partial<Character>) => <AbilityBoostModal onClose={vi.fn()} onApply={apply}
        character={{ ...base, backgroundId: backgroundId(name), ...choices }} />;
    base.abilityBoosts.background = ['dex', 'int'];
    const view = await render(modal('Zodiac Bound', {}));
    const selected = () => Array.from(view.container.querySelectorAll('.boost-slot button.selected'), b => b.textContent);
    try {
        await view.rerender(modal('Zodiac Bound', { backgroundChoice: 'sky-dragon' }));
        expect(selected()).toEqual(['INT', 'DES']);
        await view.rerender(modal('Zodiac Bound', { backgroundChoice: 'ox' }));
        expect(selected()).toEqual(['INT']);
        expect(view.values()).toEqual(['10', '10', '10', '12', '10', '10']);
        await act(async () => { view.container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        expect(apply.mock.calls[0][1].background).toEqual(['dex', 'int']);
        await view.rerender(modal('Raised by Belief', { deityId: 'deity-shelyn' }));
        expect(selected()).toEqual(['INT']);
        await view.rerender(modal('Raised by Belief', { deityId: 'deity-abadar' }));
        expect(selected()).toEqual(['INT', 'DES']);
    } finally { await view.unmount(); }
});

it('tornare al primo background a finestra aperta non riprende la bozza scartata', async () => {
    const base = createEmptyCharacter();
    const apply = vi.fn();
    const modal = (name: string) => <AbilityBoostModal character={{ ...base, backgroundId: backgroundId(name) }}
        onClose={vi.fn()} onApply={apply} />;
    const view = await render(modal('Sign Bound'));
    try {
        const click = (key: string) => act(async () => { view.container.querySelector<HTMLButtonElement>(key)!.click(); });
        await click('[data-testid="boost-background-dex"]');
        await click('[data-testid="boost-free-cha"]');
        await view.rerender(modal('Harrow-Led'));
        await view.rerender(modal('Sign Bound'));
        await click('.modal-btn-primary');
        expect(apply.mock.calls[0][1]).toMatchObject({ background: [], free: ['cha'] });
    } finally { await view.unmount(); }
});

it('Harrow-Led e Sign Bound: la finestra aperta rilegge entrambi i semi e il segno', async () => {
    const base = createEmptyCharacter();
    base.abilityBoosts.background = ['dex', 'int'];
    const modal = (name: string, choices: Partial<Character>) => <AbilityBoostModal onClose={vi.fn()} onApply={vi.fn()}
        character={{ ...base, backgroundId: backgroundId(name), ...choices }} />;
    const led = (misalignedSuit: string) => modal('Harrow-Led', { backgroundChoices: { alignedSuit: 'stars', misalignedSuit } });
    const view = await render(led('keys'));
    const first = () => Array.from(view.container.querySelectorAll('[data-testid^="boost-background-0-"]'), b => b.textContent);
    try {
        expect(first()).toEqual(['SAG', 'DES']);
        await view.rerender(led('stars'));
        expect(first()).toEqual(['SAG']);
        expect(view.values()).toEqual(['10', '10', '10', '12', '10', '10']);
        await view.rerender(modal('Sign Bound', { backgroundChoice: 'thrush' }));
        expect(first()).toEqual(['DES']);
        expect(view.values()).toEqual(['10', '12', '10', '12', '10', '10']);
    } finally { await view.unmount(); }
});

it('cambiare segno o divinità e tornare indietro conserva la bozza, cambiare background la sostituisce', async () => {
    const base = createEmptyCharacter();
    const apply = vi.fn();
    const modal = (name: string, choices: Partial<Character>) => <AbilityBoostModal onClose={vi.fn()} onApply={apply}
        character={{ ...base, backgroundId: backgroundId(name), ...choices }} />;
    const view = await render(modal('Zodiac Bound', {}));
    const click = (id: string) => act(async () => { view.container.querySelector<HTMLButtonElement>(`[data-testid="boost-${id}"]`)!.click(); });
    const selected = () => Array.from(view.container.querySelectorAll('.boost-option.selected'), b => b.textContent);
    try {
        await click('background-dex');
        await click('background-int');
        await click('free-cha');
        await view.rerender(modal('Zodiac Bound', { backgroundChoice: 'ox' }));
        expect(selected()).toEqual(['INT', 'CAR']);
        await view.rerender(modal('Zodiac Bound', { backgroundChoice: 'sky-dragon' }));
        expect(selected()).toEqual(['INT', 'DES', 'CAR']);
        await view.rerender(modal('Raised by Belief', { deityId: 'deity-abadar' }));
        expect(selected()).toEqual(['CAR']);
        await click('background-0-con');
        await click('background-1-dex');
        await view.rerender(modal('Raised by Belief', { deityId: 'deity-shelyn' }));
        expect(selected()).toEqual(['DES', 'CAR']);
        await view.rerender(modal('Raised by Belief', { deityId: 'deity-abadar' }));
        expect(selected()).toEqual(['COS', 'DES', 'CAR']);
        await act(async () => { view.container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        expect(apply.mock.calls[0][1].background).toEqual(['con', 'dex']);
    } finally { await view.unmount(); }
});

it('rilievo L2-12: riaperto il 5°, l\'Intelligenza che era passata da 16 a 18 si mostra 16 → 18', async () => {
    const sheet = recalculateCharacter(fixture('DC2-guerriero-mago-L5'));
    expect(sheet.abilityBoosts.levelUp[5]).toContain('int');
    expect(sheet.abilityScores.int).toBe(18);
    const view = await render(<LevelUpBoostModal character={sheet} level={5} onClose={() => undefined} onApply={() => undefined} />);
    try {
        expect(view.values()[ORDER.indexOf('int')]).toBe('16 → 18');
        // Forza: 18 al 1° (quattro aumenti), +1 al 5° perché già a 18
        expect(view.values()[ORDER.indexOf('str')]).toBe('18 → 19');
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-12: su una scheda oltre il livello riaperto, l\'anteprima è quella della scheda (Q19b al 9°, riaperto il 5°)', async () => {
    const sheet = recalculateCharacter(fixture('Q19b-investigatore-L9'));
    expect(sheet.abilityBoosts.levelUp[5]).toEqual(['int']);
    // Intelligenza 18 al 1°, +1 al 5° e +1 al 7°: 20 in scheda, 19 senza l'aumento del 5°
    expect(sheet.abilityScores.int).toBe(20);
    expect(previewLevelUpBoostScores(sheet, 5, ['int']).after).toEqual(applyLevelUpBoosts(sheet, 5, ['int']).abilityScores);
    const view = await render(<LevelUpBoostModal character={sheet} level={5} onClose={() => undefined} onApply={() => undefined} />);
    try {
        expect(view.values()[ORDER.indexOf('int')]).toBe('19 → 20');
        expect(view.values()[ORDER.indexOf('dex')]).toBe(String(sheet.abilityScores.dex));
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-28: con gli aumenti graduali il promemoria del blocco usa il nome italiano della variante', async () => {
    const sheet = recalculateCharacter(fixture('E-cineta-weapon-infusion-L5'));
    const view = await render(<LevelUpBoostModal character={sheet} level={4} onClose={() => undefined} onApply={() => undefined} />);
    try {
        const hint = view.container.querySelector('.boost-rule-hint')?.textContent ?? '';
        expect(hint).toContain('Aumenti Graduali delle Caratteristiche');
        expect(hint).not.toMatch(/\bGradual\b/);
        // il blocco 2-5 conta anche il 5° (rilievo L2-9): Destrezza è fra le già usate
        expect(hint).toContain('Destrezza');
    } finally {
        await view.unmount();
    }
});

it('correttivo R8: un doppione graduale già salvato nel blocco non si conferma finché non lo si toglie', async () => {
    const base = recalculateCharacter(fixture('E-cineta-weapon-infusion-L5'));
    expect(base.abilityBoosts.levelUp[5]).toContain('dex');
    // salvataggio di una versione precedente: Destrezza anche al 4°, nello stesso blocco 2-5
    const sheet = recalculateCharacter({ ...base, abilityBoosts: { ...base.abilityBoosts, levelUp: { ...base.abilityBoosts.levelUp, 4: ['dex'] } } });
    const onApply = vi.fn();
    const view = await render(<LevelUpBoostModal character={sheet} level={4} onClose={() => undefined} onApply={onApply} />);
    const button = (key: string) => view.container.querySelector<HTMLButtonElement>(`[data-testid="increase-${key}"]`)!;
    const apply = () => view.container.querySelector<HTMLButtonElement>('.modal-btn-primary')!;
    try {
        expect(button('dex').classList.contains('selected')).toBe(true);
        expect(apply().disabled).toBe(true);
        await act(async () => { apply().click(); });
        expect(onApply).not.toHaveBeenCalled();
        // tolta Destrezza (si può), un'altra libera si conferma
        await act(async () => { button('dex').click(); });
        const free = ORDER.find(k => !button(k).disabled && !button(k).classList.contains('selected'))!;
        await act(async () => { button(free).click(); });
        expect(apply().disabled).toBe(false);
    } finally {
        await view.unmount();
    }
});

it('correttivo R13: il pulsante di ogni caratteristica mostra il punteggio della scheda, aumenti personalizzati compresi', async () => {
    // Intelligenza 16 prima del 5°, +2 dall'aumento personalizzato del modificatore: 18; con l'aumento del 5° 18 → 20 sulla scheda
    const sheet = recalculateCharacter({ ...fixture('DC2-guerriero-mago-L5'), extraAbilityIncreases: { 1: { int: 1 } } });
    expect(sheet.abilityScores.int).toBe(20);
    const view = await render(<LevelUpBoostModal character={sheet} level={5} onClose={() => undefined} onApply={() => undefined} />);
    try {
        const label = view.container.querySelector('[data-testid="increase-int"] .boost-preview')?.textContent?.replace(/\s+/g, ' ').trim();
        expect(label).toBe('18 → 20');
    } finally {
        await view.unmount();
    }
});

it('rilievo L2-11: l\'anteprima degli aumenti al 1° comprende gli aumenti personalizzati, come la scheda', async () => {
    const sheet = recalculateCharacter({ ...fixture('DC2-guerriero-mago-L5'), extraAbilityIncreases: { 1: { str: 1 } } });
    // Forza 19 dagli aumenti, +2 dall'aumento personalizzato del modificatore
    expect(sheet.abilityScores.str).toBe(21);
    const view = await render(<AbilityBoostModal character={sheet} onClose={() => undefined} onApply={() => undefined} />);
    try {
        expect(view.values()[ORDER.indexOf('str')]).toBe('21');
    } finally {
        await view.unmount();
    }
});
