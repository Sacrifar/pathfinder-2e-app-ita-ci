// @vitest-environment happy-dom
/** Carta del Guardiano Spirituale: nota «non è una creatura», PF con i tasti −10, −1, +1. Le altre due carte non hanno PF. */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { it as italiano } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getEffectByName } from '../../data/effectLibrary';
import { ActiveConditions } from './ActiveConditions';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const noop = () => undefined;

beforeAll(() => {
    // Spie e non vi.mock: con isolate:false il componente può essere già in cache
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => italiano[key] ?? key, language: 'it' })) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });

async function render(name: string, hp: number | undefined, onSet: (id: string, value: number) => void) {
    const character: Character = { ...createEmptyCharacter(), level: 11, activeEffects: [{ id: 'g1', effectId: getEffectByName(name)!.id, ...(hp === undefined ? {} : { hp }) }] };
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
        root.render(<ActiveConditions character={character} onRemoveCondition={noop} onUpdateConditionValue={noop} onRemoveBuff={noop}
            onUpdateBuffDuration={noop} onSetSpiritHp={onSet} />);
    });
}

const hpButtons = () => [...container.querySelectorAll<HTMLButtonElement>('.spirit-hp-control button')];

describe('carta di un incantesimo spirituale', () => {
    it('il Guardiano mostra i PF e li cambia di 10 o di 1; a pieno il «+1» è spento', async () => {
        const onSet = vi.fn();
        await render('Spiritual Guardian', undefined, onSet);
        expect(container.textContent).toContain('Guardiano Spirituale');
        expect(container.textContent).toContain('Non è una creatura');
        expect(container.textContent).toContain('PF del guardiano: 50/50');
        expect(hpButtons().map(b => [b.textContent, b.disabled])).toEqual([['-10', false], ['-1', false], ['+1', true]]);
        await act(async () => { hpButtons()[0].click(); });
        expect(onSet).toHaveBeenCalledWith('g1', 40);
        expect(hpButtons()[0].getAttribute('aria-label')).toBe('Togli 10 PF: Guardiano Spirituale');
    });

    it('l’Armamento non ha PF', async () => {
        await render('Spiritual Armament', undefined, noop);
        expect(container.textContent).toContain('Armamento Spirituale');
        expect(container.querySelector('.spirit-hp-control')).toBeNull();
    });
});
