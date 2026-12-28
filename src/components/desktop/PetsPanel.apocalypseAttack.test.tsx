// @vitest-environment happy-dom
// Apocalypse Rider Dedication, «Special»: il menu sulla carta del compagno sceglie l'attacco con un dado in più e il danno scritto lo mostra
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (file: string) => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8')));

let cleanup: (() => void) | undefined;
afterEach(() => { cleanup?.(); cleanup = undefined; localStorage.clear(); });

let current: Character;
function Sheet({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    current = character;
    return <PetsPanel character={character} onCharacterUpdate={setCharacter} />;
}

function mount(initial: Character, language: 'en' | 'it' = 'it'): HTMLDivElement {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider><Sheet initial={initial} /></DiceRollerProvider></LanguageProvider>));
    cleanup = () => { act(() => root.unmount()); host.remove(); };
    return host;
}

const menus = (host: HTMLElement) => [...host.querySelectorAll<HTMLSelectElement>('.pet-apocalypse-attack select')];
const choose = (select: HTMLSelectElement, value: string) => act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
});
const labels = (select: HTMLSelectElement) => [...select.options].map(o => o.textContent);

describe('menu del dado in più sulla carta della cavalcatura', () => {
    it('AR1: solo il cavallo ha il menu; scelto lo Zoccolo il danno passa a 2d8+7 e la scelta si salva', () => {
        const host = mount(fixture('AR1-guerriero-cavalcatura-apocalisse-L16'));
        expect(host.querySelectorAll('.pet-card')).toHaveLength(2);
        expect(menus(host)).toHaveLength(1);
        const [menu] = menus(host);
        expect(labels(menu)).toEqual(['Nessuno', 'Zoccolo (d6 → d8)']);
        expect(menu.value).toBe('');
        expect(host.textContent).toContain('Energie daimoniche');
        expect(host.textContent).toContain('2d6+7');
        choose(menu, 'Hoof');
        expect(host.textContent).toContain('2d8+7');
        expect(host.textContent).not.toContain('2d6+7');
        expect((current.pets![0].data as { apocalypseAttack?: string }).apocalypseAttack).toBe('Hoof');
        choose(menus(host)[0], '');
        expect(host.textContent).toContain('2d6+7');
    });

    it('AR2: sul destriero di classe la scelta va nel campo di classe, non in pets', () => {
        const host = mount(fixture('AR2-campione-destriero-apocalisse-L12'));
        choose(menus(host)[0], 'Hoof');
        expect(current.championCompanion!.apocalypseAttack).toBe('Hoof');
        expect(current.pets ?? []).toEqual([]);
        expect(host.textContent).toContain('2d8+4');
    });

    it('in inglese', () => {
        const host = mount(fixture('AR1-guerriero-cavalcatura-apocalisse-L16'), 'en');
        expect(labels(menus(host)[0])).toEqual(['None', 'Hoof (d6 → d8)']);
        expect(host.textContent).toContain('Daemonic energies');
    });
});
