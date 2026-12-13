// @vitest-environment happy-dom
// Il pulsante che apre la scelta del tipo (famiglio, compagno animale, eidolon) non nomina un tipo solo
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => { localStorage.clear(); });

describe('pulsante «Aggiungi» della scheda Compagni', () => {
    for (const [language, label] of [['it', '+ Aggiungi famiglio o compagno'], ['en', '+ Add familiar or companion']] as const) {
        it(`${language}: vale per tutti i tipi che poi fa scegliere`, () => {
            localStorage.setItem('pf2e-language', language);
            const host = document.createElement('div');
            document.body.appendChild(host);
            const root = createRoot(host);
            act(() => root.render(<LanguageProvider><DiceRollerProvider><PetsPanel character={createEmptyCharacter()} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>));
            expect(host.querySelector('.panel-header button')!.textContent).toBe(label);
            act(() => root.unmount());
            host.remove();
        });
    }
});
