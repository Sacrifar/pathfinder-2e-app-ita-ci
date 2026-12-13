// @vitest-environment happy-dom
/**
 * Elfo Antico (retaggio con ChoiceSet su una Dedizione multiclasse): il picker del talento di retaggio offre le
 * Dedizioni di livello 2 anche a un personaggio di livello 1 (il prerequisito di livello si ignora, gli altri valgono)
 * e «Seleziona» si attiva. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes, ancestries } from '../../data';
import { getHeritages } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { HeritageFeatModal } from './HeritageFeatModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const heritage = (name: string) => getHeritages().find(h => h.name === name)!;
/** Guerriero di livello 1; Int e Car a 14 (prerequisiti delle Dedizioni del Comandante e del Bardo), Forza 14 */
const fighter = (heritageName: string, ancestryName: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1,
    ancestryId: ancestries.find(a => a.name === ancestryName)!.id,
    heritageId: heritage(heritageName).id,
    abilityBoosts: { ancestry: ['dex', 'int'], background: ['wis', 'con'], class: 'str', free: ['cha', 'wis', 'int', 'con'], levelUp: {} },
}) as Character;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

const names = () => Array.from(container.querySelectorAll('.browser-item .item-name')).map(n => n.textContent?.trim() ?? '');
const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };
const selectButton = () => Array.from(container.querySelectorAll('button')).find(b => b.classList.contains('modal-btn-primary')) as HTMLButtonElement;

async function open(character: Character, onApply: (id: string) => void = () => undefined): Promise<void> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <HeritageFeatModal isOpen heritageId={character.heritageId!} character={character} onClose={() => undefined} onApply={onApply} />
            </LanguageProvider>,
        );
    });
}

describe('HeritageFeatModal: Elfo Antico a livello 1', () => {
    it('offre le Dedizioni di livello 2 (non quella della propria classe) e «Seleziona» si attiva per quella con prerequisiti soddisfatti', async () => {
        const onApply = vi.fn();
        await open(fighter('Ancient Elf', 'Elf'), onApply);
        const list = names();
        expect(list.length).toBeGreaterThan(20);
        expect(list.some(n => /Fighter Dedication|Dedizione del Guerriero/i.test(n))).toBe(false);
        const commander = Array.from(container.querySelectorAll('.browser-item')).find(el => /Commander Dedication|Dedizione del Comandante/i.test(el.textContent ?? ''))!;
        expect(commander).toBeTruthy();
        await click(commander);
        expect(selectButton().disabled).toBe(false);
        await click(selectButton());
        expect(onApply).toHaveBeenCalledTimes(1);
        expect(onApply.mock.calls[0][0]).toMatch(/commander-dedication/);
    });

    it('un prerequisito non di livello (Dedizione del Mago: Intelligenza +2 mancante) continua a bloccare «Seleziona»', async () => {
        const base = fighter('Ancient Elf', 'Elf');
        await open(recalculateCharacter({ ...base, abilityBoosts: { ancestry: ['dex'], background: ['wis', 'con'], class: 'str', free: ['cha', 'wis', 'dex', 'con'], levelUp: {} } }));
        const wizard = Array.from(container.querySelectorAll('.browser-item')).find(el => /Wizard Dedication|Dedizione del Mago/i.test(el.textContent ?? ''))!;
        await click(wizard);
        expect(selectButton().disabled).toBe(true);
    });
});
