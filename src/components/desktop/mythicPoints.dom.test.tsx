// @vitest-environment happy-dom
/**
 * War of Immortals p. 77: per un personaggio mitico i Punti Mitici prendono il posto dei Punti Eroe (stesso contatore, al massimo 3).
 * L'app non fa scegliere la Vocazione: è mitico chi ha, entro il livello, un talento col tratto `mythic` (Destino mitico compreso).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { buildPrintPage1 } from '../../utils/printSheet';
import { CombatColumn } from './CombatColumn';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const withFeat = (level: number, featId: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-mitico', level,
    // slot di classe: uno slot d'archetipo senza Archetipo Libero non conta (getActiveFeats)
    feats: [{ featId, level: 12, source: 'class', slotType: 'class', choices: [] } as unknown as CharacterFeat],
});

const status = async (character: Character, language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider>
            <CombatColumn heroPoints={2} perception={0} character={character} onCharacterUpdate={() => undefined} skills={[]} />
        </DiceRollerProvider></LanguageProvider>);
    });
    const box = container.querySelector('.hero-points-display')!;
    return { label: box.querySelector('.status-label')?.textContent, first: box.querySelector('button')?.getAttribute('aria-label') };
};

describe('contatore in testata di un personaggio mitico', () => {
    // slug e _id Foundry della stessa dedica
    it.each(['avenging-runelord-dedication', 'Af7vcTToxetHThj4'])('%s al 12°: Punti Mitici, anche nel nome dei pallini', async featId => {
        expect(await status(withFeat(12, featId), 'it')).toEqual({ label: 'Punti Mitici', first: 'Punto Mitico 1 di 3' });
    });

    it('in inglese «Mythic Points»', async () => {
        expect(await status(withFeat(12, 'avenging-runelord-dedication'), 'en')).toEqual({ label: 'Mythic Points', first: 'Mythic Point 1 of 3' });
    });

    it('sotto il livello del talento il personaggio non è mitico: restano i Punti Eroe', async () => {
        expect(await status(withFeat(11, 'avenging-runelord-dedication'), 'it')).toEqual({ label: 'Punti eroe', first: 'Punto eroe 1 di 3' });
    });

    it('un talento non mitico non cambia nulla', async () => {
        expect((await status(withFeat(12, 'toughness'), 'it')).label).toBe('Punti eroe');
    });

    it('la stampa sa che il contatore è dei Punti Mitici', () => {
        expect(buildPrintPage1(withFeat(12, 'avenging-runelord-dedication'), 'it').header.mythic).toBe(true);
        expect(buildPrintPage1(withFeat(11, 'avenging-runelord-dedication'), 'it').header.mythic).toBe(false);
    });
});
