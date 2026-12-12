// @vitest-environment happy-dom
/**
 * D13: «Entra nella Posizione» / «Esci dalla Posizione» del modale Guerriero sono pulsanti veri (raggiungibili da tastiera),
 * e il loro clic cambia la posizione una volta sola (il clic sale alla carta).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { FighterModal } from './FighterModal';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => itDict[k] ?? en[k] ?? k }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => e.nameIt || e.name,
}));
vi.mock('./CharacterChoiceModal', () => ({ ChoiceRow: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn();

function fighter(active: string | null): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = 1;
    c.feats = [{ featId: 'point-blank-stance', level: 1, source: 'class' }];
    c.activeFighterStance = active;
    return c;
}

async function openStances(character: Character): Promise<void> {
    await act(async () => {
        root.render(<FighterModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={onUpdate} />);
    });
    const tab = document.body.querySelectorAll('button.fighter-tab')[1] as HTMLButtonElement;
    await act(async () => { tab.click(); });
}

describe('FighterModal: azione della posizione', () => {
    beforeEach(() => {
        onUpdate.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
    });

    it('«Entra nella Posizione» è un button e il clic attiva la posizione una volta sola', async () => {
        await openStances(fighter(null));
        const actions = Array.from(document.body.querySelectorAll('.stance-action'));
        expect(actions.length).toBeGreaterThan(0);
        for (const a of actions) expect(a.tagName).toBe('BUTTON');
        expect(actions[0].textContent).toBe('Entra nella Posizione');
        await act(async () => { (actions[0] as HTMLButtonElement).click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(onUpdate.mock.calls[0][0].activeFighterStance).toBe('point-blank-stance');
    });

    it('con la posizione attiva il pulsante dice «Esci dalla Posizione» e la termina', async () => {
        await openStances(fighter('point-blank-stance'));
        const btn = document.body.querySelector('.stances-grid .stance-action') as HTMLButtonElement;
        expect(btn.tagName).toBe('BUTTON');
        expect(btn.textContent).toBe('Esci dalla Posizione');
        await act(async () => { btn.click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(onUpdate.mock.calls[0][0].activeFighterStance).toBeFalsy();
    });
});
