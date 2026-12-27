// @vitest-environment happy-dom
// Un effetto che dà resistenze (Resistere all'Energia) sta sulla carta dell'effetto e nelle resistenze del servitore
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type ActiveEffect, type Character } from '../../types/character';
import { classCompanionPets } from '../../utils/classCompanionPets';
import { getEffectLibrary } from '../../data/effectLibrary';
import { InventorModal } from './InventorModal';
import { RangerModal } from './RangerModal';
import { createAnimalCompanion, createFamiliar } from '../../data/pets';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const resist = (type: string, rank: number): ActiveEffect => ({ id: `r-${type}`, effectId: 'con2Hzt47JjpuUej', rank, choices: { resistEnergyType: type } });

let cleanups: (() => void)[] = [];
afterEach(() => { cleanups.forEach(fn => fn()); cleanups = []; localStorage.clear(); });

function mount(view: ReactNode, language: 'it' | 'en' = 'it'): HTMLElement {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider>{view}</DiceRollerProvider></LanguageProvider>));
    cleanups.push(() => { act(() => root.unmount()); host.remove(); });
    return host;
}

const cardTexts = (character: Character, language: 'it' | 'en'): string[] =>
    [...mount(<PetsPanel character={character} onCharacterUpdate={() => undefined} />, language).querySelectorAll('.pet-card')]
        .map(card => card.textContent ?? '');

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8')));
const resisting = (c: Character, minionId: string): Character => ({ ...c, minionStates: { [minionId]: { effects: [resist('fire', 4)] } } });

const sheet = (): Character => {
    const wolf = createAnimalCompanion('Lupo', 'wolf', 5);
    const familiar = createFamiliar('Mimì', []);
    return {
        ...createEmptyCharacter(), level: 5, pets: [wolf, familiar],
        minionStates: { [wolf.id]: { effects: [resist('fire', 4)] }, [familiar.id]: { effects: [resist('cold', 2)] } },
    };
};

describe('le resistenze date a un servitore', () => {
    it('in italiano: sulla carta dell\'effetto e tra le resistenze del compagno e del famiglio', () => {
        const [wolf, familiar] = cardTexts(sheet(), 'it');
        expect(wolf).toContain('Resistenza fuoco 10');
        expect(wolf).toContain('Resistenze: fuoco 10');
        expect(familiar).toContain('Resistenza freddo 5');
        expect(familiar).toContain('Resistenze: freddo 5');
    });

    it('in inglese', () => {
        const [wolf] = cardTexts(sheet(), 'en');
        expect(wolf).toContain('Resistance fire 10');
        expect(wolf).toContain('Resistances: fire 10');
    });

    it('nella finestra del Ranger: una riga tra le statistiche del compagno', () => {
        const ranger = fixture('AR5-ranger-rovina-immortale-L20');
        const c = resisting(ranger, classCompanionPets(ranger)[0].id);
        const host = mount(<RangerModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="companion" />);
        expect([...host.querySelectorAll('.stat-item')].map(item => item.textContent)).toContain('Resistenzafuoco 10');
    });

    it('nella finestra dell\'Inventore: tra le righe del costrutto', () => {
        const c = resisting(fixture('DCP1-inventore-costrutto-L3'), 'construct');
        mount(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        expect([...document.body.querySelectorAll('li')].map(item => item.textContent)).toContain('Resistenza fuoco 10');
    });

    it('il costrutto elenca le sue immunità, e quelle date da un effetto senza doppioni', () => {
        const given = ['Sand Form', 'Body of Air'].map((name, i): ActiveEffect => ({ id: `e${i}`, effectId: getEffectLibrary().find(d => d.name === name)!.id, rank: 6 }));
        const c = { ...fixture('DCP1-inventore-costrutto-L3'), minionStates: { construct: { effects: given } } };
        mount(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        expect([...document.body.querySelectorAll('li')].map(item => item.textContent)).toContain('Immune: sanguinamento, effetti di morte, malattia, condannato, '
            + 'risucchiato, affaticato, guarigione, attacchi non letali, paralizzato, veleno, nauseato, privo di sensi, vitalità, vuoto, precisione');
    });
});
