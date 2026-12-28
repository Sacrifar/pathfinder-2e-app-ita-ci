// @vitest-environment happy-dom
/**
 * InventorModal, tab Talenti: un talento ripetibile preso due volte (Ubiquitous Gadgets a L8 e L10) dà due card
 * con chiavi React distinte (nessun warning «same key»); a L9 la presa di L10 è nascosta (builder: niente si cancella).
 * Stessa chiave `${featId}-${indice}` anche nei modali Pistolero, Evocatore e Spadaccino (stesso elenco di getClassFeatIds;
 * coperti da questo test solo per l'Inventore).
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { getFeats } from '../../data/pf2e-loader';
import { InventorModal } from './InventorModal';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: lang.value,
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
    }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function inventorWithGadgets(level: number): Character {
    const f = getFeats().find(x => x.name === 'Ubiquitous Gadgets');
    if (!f) throw new Error('Ubiquitous Gadgets non trovato nei dati');
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Inventor')!;
    c.level = level;
    c.feats = [
        { featId: f.rawId || f.id, level: 8, source: 'class', slotType: 'class' },
        { featId: f.rawId || f.id, level: 10, source: 'class', slotType: 'class' },
    ];
    return c;
}

let container: HTMLDivElement;
let root: Root;
let errorSpy: ReturnType<typeof vi.spyOn>;

async function renderFeats(character: Character): Promise<void> {
    await act(async () => {
        root.render(<InventorModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} initialTab="feats" />);
    });
}

const cards = () => document.body.querySelectorAll('.feat-grid .feat-card');
const duplicateKeyWarnings = () => errorSpy.mock.calls.filter(args => String(args[0]).includes('same key'));

describe('InventorModal: talenti ripetuti', () => {
    beforeEach(() => {
        lang.value = 'it';
        errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        errorSpy.mockRestore();
    });

    it('L10: Ubiquitous Gadgets a L8 e L10 → 2 card, nessun warning di chiave duplicata', async () => {
        await renderFeats(inventorWithGadgets(10));
        expect(cards()).toHaveLength(2);
        expect(duplicateKeyWarnings()).toHaveLength(0);
    });

    it('L9: la presa di L10 è nascosta → 1 card', async () => {
        await renderFeats(inventorWithGadgets(9));
        expect(cards()).toHaveLength(1);
        expect(duplicateKeyWarnings()).toHaveLength(0);
    });
});
