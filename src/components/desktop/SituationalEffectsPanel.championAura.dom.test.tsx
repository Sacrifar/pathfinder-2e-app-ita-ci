// @vitest-environment happy-dom
/** La riga dell'aura del Campione con la Dedizione: interruttore e raggio, in metri in italiano. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { isToggleOn } from '../../utils/situationalToggles';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

const session = vi.hoisted(() => ({ role: 'none' as 'none' | 'self' }));
vi.mock('../../hooks/useSessionCharacterRole', () => ({ useSessionCharacterRole: () => session.role }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let updated: Character | undefined;

// Con un compagno che riceve il Giuramento del Difensore: senza, la riga non c'è (l'interruttore non cambierebbe nulla)
const fighter = (): Character => {
    const entry = (id: string, level: number) => {
        const f = getFeats().find(x => x.id === id)!;
        return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
    };
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4, pets: [{ id: 'wolf', name: 'Fido', type: 'animal' }],
        feats: [entry('champion-dedication', 2), { ...entry('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } }],
    } as unknown as Character);
};
// Senza compagni: l'aura dà qualcosa solo agli alleati della sessione
const loneChampion = (extra: Partial<Character> = {}): Character => {
    const oath = getFeats().find(x => x.id === 'oath-of-the-defender')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 4,
        feats: [{ featId: oath.rawId || oath.id, level: 4, source: 'class', slotType: 'class', choiceMap: { oathOfTheDefender: 'undead' } }], ...extra,
    } as unknown as Character);
};
const mount = async (language: 'en' | 'it', character: Character = fighter()) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={c => { updated = c; }} /></LanguageProvider>); });
};
// La riga dell'aura: il primo gruppo che non è «Le mie offerte» (in sessione)
const auraRow = () => [...container.querySelectorAll('.situational-group:not(.situational-my-offers)')].find(g => g.textContent?.includes('Aura del campione')) as HTMLElement | undefined;
const badge = () => container.querySelector('.situational-badge')?.textContent ?? null;
const row = () => container.querySelector('.situational-group') as HTMLElement;

beforeEach(() => {
    session.role = 'none';
    clearArmedModifiers();
    updated = undefined;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
});

describe('Aura del campione: la riga del pannello', () => {
    it('in italiano: nome, raggio in metri, interruttore acceso che la spegne', async () => {
        await mount('it');
        expect(row().textContent).toContain('Aura del campione');
        expect(row().textContent).toContain('Emanazione di 4,5 m intorno a te');
        expect(row().textContent).not.toContain('Champion');
        const box = row().querySelector('input[type="checkbox"]') as HTMLInputElement;
        expect(box.checked).toBe(true);
        await act(async () => { box.click(); });
        expect(isToggleOn(updated!, 'self:effect:champions-aura')).toBe(false);
    });
    it('in inglese: raggio in piedi', async () => {
        await mount('en');
        expect(row().textContent).toContain("Champion's aura");
        expect(row().textContent).toContain('Emanation of 15 ft around you');
    });
});

describe('Aura del campione senza compagni: la riga c\'è solo in una sessione da giocatore', () => {
    const box = () => auraRow()!.querySelector('input[type="checkbox"]') as HTMLInputElement;

    it('in sessione: riga accesa, contatore 1', async () => {
        session.role = 'self';
        await mount('it', loneChampion());
        expect(auraRow()?.textContent).toContain('Emanazione di 4,5 m intorno a te');
        expect(box().checked).toBe(true);
        expect(badge()).toBe('1');
    });
    it('fuori sessione: nessuna riga e nessun contatore', async () => {
        await mount('it', loneChampion());
        expect(auraRow()).toBeUndefined();
        expect(badge()).toBeNull();
    });
    it('spenta in sessione, la riga resta per riaccenderla', async () => {
        session.role = 'self';
        await mount('it', loneChampion({ activeToggles: ['off:self:effect:champions-aura'] }));
        expect(box().checked).toBe(false);
    });
    it('con tutte le offerte dell\'aura sospese una per una: nessuna riga', async () => {
        session.role = 'self';
        await mount('it', loneChampion({ suspendedAuras: ['aura:champion:oath-of-the-defender'] }));
        expect(auraRow()).toBeUndefined();
    });
});
