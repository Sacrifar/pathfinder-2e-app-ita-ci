// @vitest-environment happy-dom
/** Gestione Chierico, linguetta Domini: il riepilogo elenca anche i domini scelti sui talenti che concedono Iniziato al Dominio. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ClericModal } from './ClericModal';

vi.mock('../../hooks/useLanguage', async importOriginal => {
    const vero = await importOriginal<Record<string, unknown>>();
    const t = (k: string) => (itDict as Record<string, string>)[k] ?? k;
    const nome = (x: { name?: string; nameIt?: string }) => (x.nameIt || x.name) ?? '';
    return { ...vero, useLanguage: () => ({ language: 'it', t }), useLocalizedName: () => nome, useLocalizedFeatName: () => nome };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
afterEach(() => {
    act(() => root?.unmount());
    document.body.innerHTML = '';
});

describe('riepilogo dei domini del Chierico', () => {
    it.each([
        ['diabolic-usurpation', 'diabolicDomain', 'tyranny', 'Tirannia'],
        ["liberty's-promise", 'libertyDomain', 'zeal', 'Zelo'],
        ["listener's-boon", 'listenersBoonDomain', 'travel', 'Viaggio'],
        ['unholy-pact', 'unholyPactDomain', 'trickery', 'Inganno'],
        ['dedication-to-the-five', 'dedicationFiveDomain', 'might', 'Potenza'],
    ])('%s: il dominio scelto sul talento compare', async (featId, flag, domain, label) => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), level: 12, classId: classes.find(c => c.name === 'Cleric')!.id,
            feats: [{ featId, level: 6, source: 'class', slotType: 'class', choices: [domain], choiceMap: { [flag]: domain } }],
        } as Character);
        const container = document.body.appendChild(document.createElement('div'));
        root = createRoot(container);
        await act(async () => { root!.render(<ClericModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />); });
        const tab = Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.includes('Domini'))!;
        await act(async () => { tab.click(); });
        expect(document.body.querySelector('.plan-choice-summary')?.textContent).toContain(label);
    });
});
