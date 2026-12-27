// @vitest-environment happy-dom
/**
 * QA n264, modale dell'Alchimista: durata della fiala di campo (1 minuto, come il pulsante sulla carta e il privilegio), nome del
 * Mutageno Juggernaut nelle note e nome vero del pulsante da cui si apre la libreria degli effetti (diverso sul telefono).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes, ancestries } from '../../data';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { SHEET_MOBILE_MEDIA_QUERY } from '../../hooks/useMediaQuery';
import { createQuickVial } from '../../utils/alchemistQuickAlchemy';
import { AlchemistModal } from './AlchemistModal';

const state = vi.hoisted(() => ({ language: 'it' as 'en' | 'it', mobile: false }));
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
    state.mobile = false;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    // La scheda del telefono si riconosce dalla media query (useMediaQuery): qui la decide `state.mobile`
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
        matches: state.mobile && query === SHEET_MOBILE_MEDIA_QUERY, media: query,
        addEventListener: () => undefined, removeEventListener: () => undefined,
    } as unknown as MediaQueryList));
});
afterEach(() => {
    vi.restoreAllMocks();
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const mutagenist = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 13, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Alchemist')!.id, classSpecializationId: 'tvdb1jkjl2bRZjSp',
} as unknown as Character);

const dict = (): Record<string, string> => (state.language === 'it' ? itDict : enDict) as Record<string, string>;

/** Testo della linguetta aperta: 'overview' (quella iniziale) o 'mutagens' */
const tabText = async (tab: 'overview' | 'mutagens', language: 'en' | 'it'): Promise<string> => {
    state.language = language;
    await act(async () => { root.render(<AlchemistModal key={`${language}-${tab}-${state.mobile}`} isOpen onClose={() => undefined} character={mutagenist()} onCharacterUpdate={() => undefined} />); });
    if (tab === 'mutagens') {
        const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.alchemist-tab')).find(b => b.textContent?.includes(dict()['alchemist.mutagens']))!;
        await act(async () => { button.click(); });
    }
    return document.body.querySelector('.alchemist-modal-content')!.textContent ?? '';
};

describe('Alchimista: note del modale sui mutageni', () => {
    it('la fiala di campo sopprime lo svantaggio per 1 minuto, non fino al prossimo turno', async () => {
        const it = await tabText('overview', 'it');
        expect(it).toContain('lo svantaggio di un mutageno che ti influenza per 1 minuto');
        expect(it).not.toContain('fino all’inizio del tuo prossimo turno');
        const en = await tabText('overview', 'en');
        expect(en).toContain('one of your versatile vials to suppress the drawback you take from one mutagen currently affecting you for 1 minute');
        expect(en).not.toContain('beginning of your next turn');
    });

    // Senza classe il pulsante nudo non ha bordo (index.css lo toglie a ogni button): stesso stile dei pulsanti dei mutageni
    it('tutti i pulsanti della Panoramica hanno lo stile con il bordo (Alchimia Rapida e Formulario compresi)', async () => {
        const withItem = createQuickVial({
            ...mutagenist(), customResources: [{ id: 'v', name: 'Versatile Vials', current: 7, max: 7, frequency: 'daily' }],
        } as Character);
        await act(async () => { root.render(<AlchemistModal isOpen onClose={() => undefined} character={withItem} onCharacterUpdate={() => undefined} />); });
        const buttons = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.overview-tab button'));
        const labels = buttons.map(b => b.textContent ?? '');
        for (const key of ['alchemist.quickAlchemySpend', 'alchemist.quickAlchemySpendDouble', 'alchemist.quickAlchemyCreate', 'alchemist.quickVialCreate', 'alchemist.formulaBookAdd']) {
            expect(labels, key).toContain(dict()[key].replace(/\{n\}/g, '1'));
        }
        expect(labels.some(l => l.startsWith(dict()['alchemist.quickAlchemyClear'].split('{n}')[0]))).toBe(true);
        expect(labels.some(l => l.startsWith(dict()['alchemist.vialsRecover'].split('{n}')[0]))).toBe(true);
        expect(buttons.filter(b => !b.classList.contains('effect-ally-renew-btn')).map(b => b.textContent)).toEqual([]);
    });

    it('il Juggernaut si chiama col suo nome e la scoperta con quello del privilegio', async () => {
        const overview = await tabText('overview', 'it');
        const mutagens = await tabText('mutagens', 'it');
        expect(overview).toContain('Mutageno Juggernaut');
        expect(overview + mutagens).not.toContain('Colosso');
        expect(mutagens).toContain('Bestiale, Juggernaut e Argento Vivo');
        expect(overview).toContain('Scoperta di Campo Superiore');
    });

    it('cita il pulsante con il suo nome, in ogni lingua e sul telefono', async () => {
        expect(await tabText('mutagens', 'it')).toContain('da «+Bonus» → Effetti');
        expect(await tabText('mutagens', 'en')).toContain('from “+Buff” → Effects');
        state.mobile = true;
        expect(await tabText('mutagens', 'it')).toContain('da «Aggiungi bonus personalizzato» → Effetti');
        expect(await tabText('mutagens', 'en')).toContain('from “Add Custom Buff” → Effects');
    });
});
