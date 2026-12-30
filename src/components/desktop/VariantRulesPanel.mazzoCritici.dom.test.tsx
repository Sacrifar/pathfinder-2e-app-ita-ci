// @vitest-environment happy-dom
/**
 * Opzione «Mazzo dei critici» nel pannello delle regole varianti (spenta per default), con le carte rimaste e il rimescola;
 * e il ponte fra la scheda e la finestra dei dadi (`useCriticalDeckSheet`).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useCriticalDeckSheet } from '../../hooks/useCriticalDeckSheet';
import { getCriticalDeckHost } from '../../utils/criticalDeckHost';
import { drawCard } from '../../utils/criticalDeck';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { VariantRulesPanel } from './VariantRulesPanel';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getClassIdByName } from '../../data/classMetadata';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

function Sheet({ initial, panel }: { initial: Character; panel?: boolean }) {
    const [character, setCharacter] = useState<Character | null>(initial);
    const ref = useRef<Character | null>(character);
    ref.current = character;
    latest = character!;
    useCriticalDeckSheet(character, ref, setCharacter);
    return panel ? <VariantRulesPanel character={character!} onCharacterUpdate={setCharacter} onClose={() => undefined} /> : null;
}

const mount = async (initial: Character, language: 'en' | 'it' = 'it', panel = true) => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><Sheet initial={initial} panel={panel} /></LanguageProvider>); });
};
const unmount = async () => {
    if (!container?.isConnected) return;
    await act(async () => { root.unmount(); });
    container.remove();
};
afterEach(async () => { await unmount(); localStorage.clear(); });

const option = () => container.querySelector('.critical-deck-option-toggle') as HTMLButtonElement;
const shuffle = () => container.querySelector('button.critical-deck-shuffle') as HTMLButtonElement | null;

describe('opzione «Mazzo dei critici»', () => {
    it('spenta per default e assente nei personaggi nuovi e migrati', () => {
        expect(createEmptyCharacter().variantRules.criticalDeck).toBeUndefined();
        expect(migrateCharacter({}).variantRules.criticalDeck).toBeUndefined();
        expect(migrateCharacter({ variantRules: { criticalDeck: true } as never }).variantRules.criticalDeck).toBe(true);
        expect(migrateCharacter({ variantRules: { criticalDeck: 'yes' } as never }).variantRules.criticalDeck).toBeUndefined();
    });

    it('si accende e si spegne dal pannello; accesa mostra le carte rimaste e la finestra dei dadi ha il mazzo', async () => {
        await mount(createEmptyCharacter());
        expect(container.textContent).toContain('Mazzo dei critici');
        expect(option().getAttribute('aria-pressed')).toBe('false');
        expect(getCriticalDeckHost()).toBeNull();
        await act(async () => { option().click(); });
        expect(latest.variantRules.criticalDeck).toBe(true);
        expect(option().getAttribute('aria-pressed')).toBe('true');
        expect(container.textContent).toContain('53/53');
        expect(getCriticalDeckHost()?.characterId).toBe(latest.id);
        await act(async () => { option().click(); });
        expect(latest.variantRules.criticalDeck).toBe(false);
        expect(getCriticalDeckHost()).toBeNull();
    });

    it('il conteggio delle regole del Gamemastery Guide non include il mazzo', async () => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        await mount(character, 'en');
        expect(container.textContent).toContain('Active: 0/');
    });

    it('rimescola rimette tutte le carte nei due mazzi', async () => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        character.criticalDeck = { hit: [1, 2, 3], fumble: [4] };
        await mount(character);
        expect(container.textContent).toContain('50/53');
        expect(container.textContent).toContain('52/53');
        await act(async () => { shuffle()!.click(); });
        expect(latest.criticalDeck).toEqual({ hit: [], fumble: [] });
        expect(container.textContent).not.toContain('50/53');
        expect(shuffle()!.disabled).toBe(true);
    });

    it('lasciata la scheda, la finestra dei dadi non ha più il mazzo', async () => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        await mount(character, 'it', false);
        expect(getCriticalDeckHost()).not.toBeNull();
        await unmount();
        expect(getCriticalDeckHost()).toBeNull();
    });

    it('Variante mortale: facoltativa (assente nei personaggi nuovi, solo un booleano resta nei migrati)', () => {
        expect(createEmptyCharacter().variantRules.criticalDeckDeadly).toBeUndefined();
        expect(migrateCharacter({ variantRules: { criticalDeckDeadly: true } as never }).variantRules.criticalDeckDeadly).toBe(true);
        expect(migrateCharacter({ variantRules: { criticalDeckDeadly: 1 } as never }).variantRules.criticalDeckDeadly).toBeUndefined();
    });

    it('Variante mortale: compare solo col mazzo acceso, spenta di partenza; accesa arriva alla finestra dei dadi e non conta tra le regole', async () => {
        await mount(createEmptyCharacter());
        const deadly = () => container.querySelector('.critical-deck-option-toggle.critical-deck-deadly') as HTMLButtonElement | null;
        expect(deadly()).toBeNull();
        await act(async () => { option().click(); });
        expect(deadly()!.getAttribute('aria-pressed')).toBe('false');
        expect(deadly()!.textContent).toContain('Variante mortale');
        expect(getCriticalDeckHost()?.deadly).toBeFalsy();
        await act(async () => { deadly()!.click(); });
        expect(latest.variantRules.criticalDeckDeadly).toBe(true);
        expect(deadly()!.getAttribute('aria-pressed')).toBe('true');
        expect(getCriticalDeckHost()?.deadly).toBe(true);
        expect(container.textContent).toContain('Attive: 0/');
        await act(async () => { deadly()!.click(); });
        expect(getCriticalDeckHost()?.deadly).toBe(false);
    });

    it('la scheda presta alla finestra la sua CD di classe (CD degli effetti delle carte): 10 + livello + addestrato 2 + chiave', async () => {
        const fighter = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3 } as Character);
        fighter.variantRules = { ...fighter.variantRules, criticalDeck: true };
        await mount(fighter, 'it', false);
        const str = Math.floor((fighter.abilityScores.str - 10) / 2);
        expect(getCriticalDeckHost()!.attackerDc!()).toBe(10 + 3 + 2 + str);
        // senza classe: nessuna CD
        await unmount();
        const nobody = createEmptyCharacter();
        nobody.variantRules = { ...nobody.variantRules, criticalDeck: true };
        await mount(nobody, 'it', false);
        expect(getCriticalDeckHost()!.attackerDc!()).toBeUndefined();
    });

    it('due pescate di fila salvano due carte diverse sulla scheda', async () => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        await mount(character, 'it', false);
        const before = latest.updatedAt;
        await act(async () => {
            const host = getCriticalDeckHost()!;
            host.write(drawCard(host.read(), 'hit', () => 0).state);
            host.write(drawCard(host.read(), 'hit', () => 0).state);
        });
        expect(latest.criticalDeck!.hit).toEqual([1, 2]);
        expect(latest.updatedAt >= before).toBe(true);
    });
});
