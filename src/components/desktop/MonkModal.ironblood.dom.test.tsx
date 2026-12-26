// @vitest-environment happy-dom
/**
 * B02: la Posizione del Sangue di Ferro (e le altre posizioni del Monaco) compaiono nella scheda Posizioni del modale del Monaco
 * e, una volta attiva, si può terminare da lì.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { MonkModal } from './MonkModal';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => itDict[k] ?? en[k] ?? k }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => e.nameIt || e.name,
}));
vi.mock('./CharacterChoiceModal', () => ({ ChoiceRow: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn();

function monk(active?: string): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Monk')!;
    c.level = 8;
    const feat = getFeats().find(f => f.name === 'Ironblood Stance')!;
    c.feats = [{ featId: feat.rawId || feat.id, level: 8, source: 'class' }];
    if (active) c.activeMonkStance = { stanceId: active, stanceName: 'Ironblood Stance', stanceNameIt: 'Posizione del Sangue di Ferro', startedAt: '2026-01-01T00:00:00.000Z' };
    return c;
}

async function openStances(character: Character): Promise<void> {
    await act(async () => {
        root.render(<MonkModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={onUpdate} />);
    });
    const tab = Array.from(document.body.querySelectorAll('button.monk-tab')).find(b => b.textContent?.includes(itDict['monk.stances'] ?? 'Posizioni')) as HTMLButtonElement
        ?? document.body.querySelectorAll('button.monk-tab')[1] as HTMLButtonElement;
    await act(async () => { tab.click(); });
}

describe('MonkModal: Posizione del Sangue di Ferro', () => {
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

    it('il pulsante di ogni carta ha un nome accessibile con la posizione («Attiva posizione: …» / «Disattiva posizione: …»), diverso da carta a carta', async () => {
        await openStances(monk());
        const names = Array.from(document.body.querySelectorAll('.stance-card button.monk-stance-action')).map(b => b.getAttribute('aria-label'));
        expect(names.length).toBeGreaterThanOrEqual(1);
        expect(names.every(n => n && n.startsWith(`${itDict['monk.activateStance']}: `))).toBe(true);
        expect(new Set(names).size).toBe(names.length);
        expect(names.some(n => n!.includes('Sangue di Ferro'))).toBe(true);
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await openStances(monk('ironblood-stance'));
        const active = Array.from(document.body.querySelectorAll('.stance-card')).find(c => c.textContent?.includes('Sangue di Ferro'))!.querySelector('button.monk-stance-action')!;
        expect(active.getAttribute('aria-label')).toBe(`${itDict['monk.deactivateStance']}: Posizione del Sangue di Ferro`);
    });

    it('la carta c\'è, si attiva con un clic e, se attiva, si termina con un altro clic', async () => {
        await openStances(monk());
        const card = Array.from(document.body.querySelectorAll('.stance-card')).find(c => c.textContent?.includes('Sangue di Ferro')) as HTMLElement;
        expect(card).toBeTruthy();
        expect(card.classList.contains('unavailable')).toBe(false);
        // da tastiera: il pulsante interno (Invio/Spazio = clic) cambia la posizione una volta sola
        const button = card.querySelector('button.monk-stance-action') as HTMLButtonElement;
        expect(button.tagName).toBe('BUTTON');
        await act(async () => { button.click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(onUpdate.mock.calls[0][0].activeMonkStance?.stanceId).toBe('ironblood-stance');

        await act(async () => { root.unmount(); });
        root = createRoot(container);
        onUpdate.mockReset();
        await openStances(monk('ironblood-stance'));
        const active = Array.from(document.body.querySelectorAll('.stance-card')).find(c => c.textContent?.includes('Sangue di Ferro')) as HTMLElement;
        expect(active.classList.contains('active')).toBe(true);
        await act(async () => { active.click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(onUpdate.mock.calls[0][0].activeMonkStance).toBeUndefined();
    });
});
