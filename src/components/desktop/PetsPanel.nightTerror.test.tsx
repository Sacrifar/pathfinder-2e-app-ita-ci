// @vitest-environment happy-dom
// Terrore Notturno: i due interruttori sulla carta della cavalcatura applicano davvero il bonus (buio: +3 m al volo; Manovrare in Volo: +2 ad Acrobazia)
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { PetsPanel } from './PetsPanel';
import { it as itDictionary } from '../../i18n/it';

const itDict = itDictionary as Record<string, string>;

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

const cards = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('.pet-card')];
const switches = (card: HTMLElement) => [...card.querySelectorAll<HTMLInputElement>('.pet-night-terror input[type="checkbox"]')];
const toggle = (input: HTMLInputElement) => act(() => { input.click(); });

describe('interruttori di Terrore Notturno', () => {
    it('AR3: sul cavallo solo il buio (vola grazie al talento), sul lupo niente; acceso, il volo sale da 12 m a 15 m', () => {
        const host = mount(fixture('AR3-guerriero-terrore-notturno-L18'));
        const [horse, wolf] = cards(host);
        expect(switches(wolf)).toHaveLength(0);
        expect(switches(horse)).toHaveLength(1);
        expect(horse.textContent).toContain('Di notte o senza luce solare naturale');
        expect(horse.textContent).toContain('Velocità: 12 m, volo 12 m');
        toggle(switches(horse)[0]);
        expect(cards(host)[0].textContent).toContain('Velocità: 12 m, volo 15 m');
        expect((current.pets![0].data as { inDarkness?: boolean }).inDarkness).toBe(true);
        toggle(switches(cards(host)[0])[0]);
        expect(cards(host)[0].textContent).toContain('Velocità: 12 m, volo 12 m');
    });

    it('le Velocità del compagno si chiamano come quelle del famiglio (nomi, non verbi)', () => {
        for (const type of ['fly', 'swim', 'climb', 'burrow']) expect(itDict[`pets.speed.${type}`], type).toBe(itDict[`pets.familiar.speed.${type}`]);
        expect(itDict['customPetUi.speed.climb']).toBe('Scalata');
        expect(itDict['customPetUi.speed.burrow']).toBe('Scavo');
    });

    it('AR3: il lupo non ha il bottone dell\'anima', () => {
        const host = mount(fixture('AR3-guerriero-terrore-notturno-L18'));
        const [horse, wolf] = cards(host);
        expect(horse.querySelector('[data-testid="soul-vessel"]')).not.toBeNull();
        expect(wolf.querySelector('[data-testid="soul-vessel"]')).toBeNull();
    });

    it('AR4: chi volava già ha anche Manovrare in Volo, che alza Acrobazia di 2 e si salva nel compagno di classe', () => {
        const host = mount(fixture('AR4-campione-destriero-auspicale-L18'));
        const [card] = cards(host);
        expect(switches(card)).toHaveLength(2);
        const acrobatics = () => Number(/Acrobazia \+(\d+)/.exec(cards(host)[0].textContent!)![1]);
        const before = acrobatics();
        const forManeuver = /Acrobazia \+\d+ \([^)]*\) per Manovrare in Volo/;
        expect(cards(host)[0].textContent).not.toMatch(forManeuver);
        toggle(switches(card)[1]);
        expect(acrobatics()).toBe(before + 2);
        expect(cards(host)[0].textContent).toMatch(forManeuver);
        expect(current.championCompanion!.maneuveringInFlight).toBe(true);
        expect(current.pets ?? []).toEqual([]);
    });

    it('in inglese', () => {
        const host = mount(fixture('AR4-campione-destriero-auspicale-L18'), 'en');
        expect(cards(host)[0].textContent).toContain('At night or without natural sunlight');
        expect(cards(host)[0].textContent).toContain('Maneuvering in Flight');
    });
});
