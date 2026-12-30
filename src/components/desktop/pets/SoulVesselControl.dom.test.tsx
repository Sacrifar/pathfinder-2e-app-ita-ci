// @vitest-environment happy-dom
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type AnimalCompanionData, type Character, type Pet } from '../../../types';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { SoulVesselControl } from './SoulVesselControl';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pet = { id: 'p1', name: 'Morte', type: 'animal-companion', data: { companionType: 'horse', level: 18, stage: 'young', hitPoints: { current: 10, max: 200 } } } as unknown as Pet;
const rider: Character = {
    ...createEmptyCharacter(), level: 18, pets: [pet],
    feats: [
        { featId: 'apocalypse-rider-dedication', level: 12, source: 'class', slotType: 'class' },
        { featId: 'drcZf55HVsTnnTcF', level: 18, source: 'class', slotType: 'class' },
    ],
};

let container: HTMLDivElement;
let root: Root;
let latest: Character;

const Harness: React.FC<{ initial: Character }> = ({ initial }) => {
    const [character, setCharacter] = useState(initial);
    latest = character;
    return <SoulVesselControl pet={character.pets![0]} character={character} onCharacterUpdate={setCharacter} />;
};
const render = (initial: Character) => act(async () => { root.render(<LanguageProvider><Harness initial={initial} /></LanguageProvider>); });
const box = () => container.querySelector('[data-testid="soul-vessel"]');
const click = () => act(async () => { box()!.querySelector('button')!.click(); });

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

describe('SoulVesselControl', () => {
    it('consuma l\'anima, dice cosa vale per un minuto e poi lo chiude', async () => {
        await render(rider);
        expect(box()!.querySelector('button')!.textContent).toBe('Consuma l’anima (+36 PF)');
        await click();
        expect((latest.pets![0].data as AnimalCompanionData).soulConsumed).toBe(true);
        expect((latest.pets![0].data as AnimalCompanionData).hitPoints.current).toBe(46);
        expect(box()!.textContent).toContain('Anima consumata, per 1 minuto: Velocità +6 m, Colpi con competenza mitica.');
        await click();
        expect((latest.pets![0].data as AnimalCompanionData).soulConsumed).toBe(false);
        expect((latest.pets![0].data as AnimalCompanionData).hitPoints.current).toBe(46);
    });

    it('senza il talento non c\'è niente', async () => {
        await render({ ...rider, feats: [] });
        expect(box()).toBeNull();
    });

    it('un compagno senza la capacità Cavalcatura (lupo) non è la cavalcatura apocalittica: nessun bottone', async () => {
        await render({ ...rider, pets: [{ ...pet, data: { ...pet.data, companionType: 'wolf' } } as Pet] });
        expect(box()).toBeNull();
    });
});
