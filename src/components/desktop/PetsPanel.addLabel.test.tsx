// @vitest-environment happy-dom
// Il pulsante che apre la scelta del tipo (famiglio, compagno animale, eidolon) non nomina un tipo solo
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => { localStorage.clear(); });

it('anteprima e conferma del compagno senza livello, poi riapertura con le regole normali', () => {
    localStorage.setItem('pf2e-language', 'it');
    let c = createEmptyCharacter();
    c = { ...c, level: 10, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } };
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const render = (pg: Character) => act(() => root.render(<LanguageProvider><DiceRollerProvider>
        <PetsPanel character={pg} onCharacterUpdate={next => { c = next; }} />
    </DiceRollerProvider></LanguageProvider>));
    const click = (selector: string) => act(() => host.querySelector<HTMLElement>(selector)!.click());
    try {
        render(c);
        click('.panel-header button');
        click('[data-testid="animal-companion"]');
        expect(host.querySelector('[data-testid="companion-bear"]')?.textContent).toContain('CA: 14');
        click('[data-testid="companion-bear"]');
        const name = host.querySelector<HTMLInputElement>('[data-testid="pet-name"]')!;
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(name, 'Bruno');
            name.dispatchEvent(new Event('input', { bubbles: true }));
        });
        click('[data-testid="save-pet"]');
        expect(c.pets?.[0].data).toMatchObject({ armorClass: 14 });
        const cardAC = () => [...host.querySelectorAll('.pet-card div')].find(el => el.textContent === 'CA')?.nextElementSibling?.textContent;
        render(c);
        expect(cardAC()).toBe('14');
        render({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: false } });
        expect(cardAC()).toBe('24');
        render(c);
        expect(cardAC()).toBe('14');
    } finally {
        act(() => root.unmount());
        host.remove();
    }
});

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
