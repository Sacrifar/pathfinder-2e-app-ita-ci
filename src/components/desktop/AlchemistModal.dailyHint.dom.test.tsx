// @vitest-environment happy-dom
/**
 * QA ricontrollo N-2: nella finestra dell'Alchimista il «+» della quantità degli oggetti giornalieri si disattiva senza slot di Alchimia
 * Avanzata e spiega perché, con lo stesso messaggio di Creazione (`crafting.dailyLimitReached`), in italiano e in inglese.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes, ancestries } from '../../data';
import { getGear } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getAdvancedAlchemyRemainingSlots } from '../../utils/alchemistQuickAlchemy';
import { AlchemistModal } from './AlchemistModal';

const state = vi.hoisted(() => ({ language: 'it' as 'en' | 'it' }));
vi.mock('../../hooks/useLanguage', async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    useLanguage: () => ({
        language: state.language,
        t: (k: string) => ((state.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k,
    }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => (state.language === 'it' ? e.nameIt || e.name : e.name),
    useLocalizedFeatName: () => (e: { name: string; nameIt?: string }) => (state.language === 'it' ? e.nameIt || e.name : e.name),
    useLocalizedDescription: () => (e: { description?: string; descriptionIt?: string }) => (state.language === 'it' ? e.descriptionIt || e.description || '' : e.description || ''),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    state.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const item = () => getGear().find(g => g.level === 1 && g.traits.includes('alchemical') && g.traits.includes('consumable'))!;
const alchemist = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 5, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Alchemist')!.id, formulas: [item().id],
} as unknown as Character);

const plusButton = async (c: Character, language: 'en' | 'it'): Promise<HTMLButtonElement> => {
    state.language = language;
    await act(async () => { root.render(<AlchemistModal key={language} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
    await act(async () => { Array.from(document.body.querySelectorAll<HTMLButtonElement>('.alchemist-tab'))[1].click(); });
    return Array.from(document.body.querySelectorAll<HTMLButtonElement>('.daily-item-quantity .quantity-btn')).find(b => b.textContent?.trim() === '+')!;
};

describe('Alchimista: durata nella linguetta Mutageni', () => {
    const header = async (language: 'en' | 'it'): Promise<string> => {
        state.language = language;
        await act(async () => { root.render(<AlchemistModal key={language} isOpen onClose={() => undefined} character={alchemist()} onCharacterUpdate={() => undefined} />); });
        const tabName = (language === 'it' ? itDict : enDict as Record<string, string>)['alchemist.mutagens'];
        await act(async () => { Array.from(document.body.querySelectorAll<HTMLButtonElement>('.alchemist-tab')).find(b => b.textContent?.includes(tabName))!.click(); });
        return document.body.querySelector('.mutagens-stats')!.textContent ?? '';
    };

    // Player Core 2 / GM Core: each mutagen lasts 1 minute, 10 minutes or 1 hour according to its grade, not always 1 hour
    it('dice che la durata dipende dal mutageno, in italiano e in inglese', async () => {
        expect(await header('it')).toContain('1 minuto, 10 minuti o 1 ora, secondo il mutageno');
        expect(await header('en')).toContain('1 minute, 10 minutes or 1 hour, by mutagen');
    });
});

describe('Alchimista: niente righe doppie o numeri inventati nella linguetta Mutageni', () => {
    const openMutagens = async (): Promise<HTMLElement> => {
        const mutagenist: Character = recalculateCharacter({
            ...alchemist(), classSpecializationId: 'tvdb1jkjl2bRZjSp',
            feats: [{ featId: 'revivifying-mutagen', level: 2, source: 'class', slotType: 'class' }],
        });
        await act(async () => { root.render(<AlchemistModal isOpen onClose={() => undefined} character={mutagenist} onCharacterUpdate={() => undefined} />); });
        const tab = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.alchemist-tab')).find(b => b.textContent?.includes((itDict as Record<string, string>)['alchemist.mutagens']))!;
        await act(async () => { tab.click(); });
        return tab;
    };

    // Il pulsante sulla carta e sotto l'interruttore fa già quello che diceva la riga (mutagenActions.ts)
    it('niente riga informativa su Rivitalizzante, niente bonus di oggetto né conteggio sulla linguetta', async () => {
        const tab = await openMutagens();
        const body = document.body.querySelector('.mutagens-tab')!;
        expect(body.querySelector('.mutagen-feat')).toBeNull();
        // Le righe doppie tolte dalla linguetta (la chiave non c'è più: il testo è scritto qui)
        expect(body.textContent).not.toContain('Bonus oggetto:');
        expect(tab.querySelector('.badge')).toBeNull();
    });
});

describe('Alchimista: «+» degli oggetti giornalieri', () => {
    const base = alchemist();
    const max = getAdvancedAlchemyRemainingSlots(base);
    const withQuantity = (quantity: number): Character => ({ ...base, crafting: { projects: [], dailyItems: [{ id: item().id, quantity }] } });

    it('con uno slot libero è attivo e senza suggerimento', async () => {
        const plus = await plusButton(withQuantity(max - 1), 'it');
        expect(plus.disabled).toBe(false);
        expect(plus.getAttribute('title')).toBeNull();
    });

    it('a slot finiti è disattivato e dice perché, in italiano e in inglese (stesso testo di Creazione)', async () => {
        const it = await plusButton(withQuantity(max), 'it');
        expect(it.disabled).toBe(true);
        expect(it.getAttribute('title')).toBe((itDict as Record<string, string>)['crafting.dailyLimitReached']);
        const en = await plusButton(withQuantity(max), 'en');
        expect(en.disabled).toBe(true);
        expect(en.getAttribute('title')).toBe((enDict as Record<string, string>)['crafting.dailyLimitReached']);
    });

    it('il menu «Aggiungi oggetto» si disattiva per lo stesso motivo e ha lo stesso suggerimento', async () => {
        const picker = () => document.body.querySelector<HTMLSelectElement>('.daily-item-picker select')!;
        await plusButton(withQuantity(max - 1), 'it');
        expect(picker().disabled).toBe(false);
        expect(picker().getAttribute('title')).toBeNull();
        await plusButton(withQuantity(max), 'it');
        expect(picker().disabled).toBe(true);
        expect(picker().getAttribute('title')).toBe((itDict as Record<string, string>)['crafting.dailyLimitReached']);
        await plusButton(withQuantity(max), 'en');
        expect(picker().getAttribute('title')).toBe((enDict as Record<string, string>)['crafting.dailyLimitReached']);
    });
});
