// @vitest-environment happy-dom
/**
 * WitchModal, tab Talenti: la riga «Calderone: N oggetti temporanei ...» appare solo con il talento Cauldron effettivo e il numero e' quello di
 * getCauldronTemporaryItemCount (Player Core, Cauldron: 1 olio o pozione temporanei durante i preparativi giornalieri; 2 con maestria negli incantesimi, 3 con leggendaria).
 * La funzione legge il grado effettivo della CD degli incantesimi (sf2-gradi-ael): Strega esperta fino al 14°, maestra dal 15°, leggendaria dal 19° → 1 / 2 / 3.
 * «Double, Double» (Player Core, righe 14666-14676): ogni oggetto in due copie, quindi 2 / 4 / 6 in totale; la riga lo dice solo con il talento effettivo.
 * La lingua e' fissata in `pf2e-language` (i testi si confrontano per intero, segnaposto compresi), in inglese e in italiano.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { getFeats } from '../../data/pf2e-loader';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WitchModal } from './WitchModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CAULDRON_ID = 'zUtdBd3IbM7UX0AD'; // Foundry _id di Cauldron
const DOUBLE_DOUBLE_ID = 'wwnhnV3balaVdMu5'; // Foundry _id di Double, Double (liv. 10, prerequisito Cauldron: batchSize 2 sulla voce cauldron)

type Lang = 'en' | 'it';

/** Testi esatti della riga, per lingua: N oggetti (1 singolare, 2 e 3 plurale) e la coda delle copie di Double, Double (senza «each»/«ciascuno» con N = 1) */
const TEXT: Record<Lang, { head: (n: number) => string; copies: (n: number, c: number) => string }> = {
    en: {
        head: n => (n === 1
            ? 'Cauldron: 1 temporary item (oil or potion) during daily preparations'
            : `Cauldron: ${n} temporary items (oils or potions) during daily preparations`),
        copies: (n, c) => (n === 1 ? `, in ${c} copies (total ${n * c})` : `, in ${c} copies each (total ${n * c})`),
    },
    it: {
        head: n => (n === 1
            ? 'Calderone: 1 oggetto temporaneo (olio o pozione) durante i preparativi giornalieri'
            : `Calderone: ${n} oggetti temporanei (oli o pozioni) durante i preparativi giornalieri`),
        copies: (n, c) => (n === 1 ? `, in ${c} copie (totale ${n * c})` : `, in ${c} copie ciascuno (totale ${n * c})`),
    },
};

function witch(level: number, withCauldron: boolean, featLevel = 1, slotType: 'class' | 'archetype' = 'class', freeArchetype = false): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Witch')!;
    c.level = level;
    c.variantRules = { ...c.variantRules, freeArchetype };
    c.feats = withCauldron ? [{ featId: CAULDRON_ID, level: featLevel, source: 'class', slotType }] : [];
    return c;
}

const slugOf = (rawId: string): string => getFeats().find(f => f.rawId === rawId)!.id;

/**
 * Strega vera (incantesimi inizializzati e ricalcolata): il grado della CD degli incantesimi segue il livello, come in gradiAel.test.ts.
 * `slugs`: i talenti salvati con lo slug (la forma che lascia `migrateFeatIds`) invece del `_id` Foundry.
 */
function realWitch(level: number, doubleDouble = false, doubleDoubleLevel = 10, slugs = false): Character {
    const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Witch')!, level } as Character);
    const id = (raw: string) => (slugs ? slugOf(raw) : raw);
    const feats = [{ featId: id(CAULDRON_ID), level: 1, source: 'class', slotType: 'class', choices: [] }];
    if (doubleDouble) feats.push({ featId: id(DOUBLE_DOUBLE_ID), level: doubleDoubleLevel, source: 'class', slotType: 'class', choices: [] });
    return recalculateCharacter({ ...base, feats } as unknown as Character);
}

let container: HTMLDivElement;
let root: Root;

async function renderFeatsTab(character: Character): Promise<void> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <WitchModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
            </LanguageProvider>,
        );
    });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.witch-tab'));
    expect(tabs).toHaveLength(5); // overview, patron, lessons, hexes, feats
    await act(async () => { tabs[4].click(); });
}

const batchLine = () => document.body.querySelector('.cauldron-batch');

describe('i talenti si salvano anche con lo slug (migrateFeatIds): la forma e\' quella che il test usa', () => {
    it('gli slug di Cauldron e Double, Double (quello vero del loader: la virgola del nome resta) sono diversi dai `_id`', () => {
        expect(slugOf(CAULDRON_ID)).toBe('cauldron');
        expect(slugOf(DOUBLE_DOUBLE_ID)).toBe('double,-double');
    });
});

describe.each(['en', 'it'] as const)('WitchModal: riga del Calderone nel tab Talenti (lingua %s)', (lang) => {
    const T = TEXT[lang];
    beforeEach(() => {
        localStorage.setItem('pf2e-language', lang);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('pf2e-language');
    });

    it('Strega con Cauldron a livello 1: la riga c\'e\' e dice 1 oggetto temporaneo (grado base), testo esatto', async () => {
        await renderFeatsTab(witch(1, true));
        expect(batchLine()?.textContent).toBe(T.head(1));
    });

    it.each([[14, 1], [15, 2], [18, 2], [19, 3], [20, 3]] as const)('Strega %i° con Cauldron: %i oggetti (esperta fino al 14°, maestra dal 15°, leggendaria dal 19°), nessuna copia', async (level, count) => {
        await renderFeatsTab(realWitch(level));
        expect(batchLine()?.textContent).toBe(T.head(count));
    });

    // Double, Double: «per ogni oggetto ... se ne preparano due copie: due al giorno, quattro da maestro, sei da leggendario» (Player Core, righe 14666-14676)
    it.each([[14, 1], [15, 2], [19, 3]] as const)('con Double, Double (Strega %i°): %i oggetti in 2 copie, totale %i... testo esatto con i segnaposto sostituiti', async (level, count) => {
        await renderFeatsTab(realWitch(level, true));
        const text = batchLine()?.textContent ?? '';
        expect(text).toBe(T.head(count) + T.copies(count, 2));
        expect(text).not.toMatch(/[{}]/); // nessun segnaposto rimasto
    });

    it.each([[14, 1], [15, 2], [19, 3]] as const)('con i talenti salvati con lo slug (forma di migrateFeatIds), Strega %i°: stessa riga di quella con i `_id`', async (level, count) => {
        await renderFeatsTab(realWitch(level, true, 10, true));
        expect(batchLine()?.textContent).toBe(T.head(count) + T.copies(count, 2));
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await renderFeatsTab(realWitch(level, false, 10, true)); // solo Cauldron con lo slug: nessuna copia
        expect(batchLine()?.textContent).toBe(T.head(count));
    });

    it('Double, Double preso a un livello sopra quello della scheda (nessun effetto, la voce resta): nessuna menzione delle copie', async () => {
        const c = realWitch(9, true, 10);
        await renderFeatsTab(c);
        expect(c.feats).toHaveLength(2);
        expect(batchLine()?.textContent).toBe(T.head(1));
    });

    it('Strega senza Cauldron: nessuna riga (la voce del talento resta nell\'elenco)', async () => {
        await renderFeatsTab(witch(1, false));
        expect(batchLine()).toBeNull();
        expect(document.body.querySelector('.feat-list')).not.toBeNull();
    });

    it('Cauldron preso a un livello sopra quello della scheda (nessun effetto, la voce resta): nessuna riga', async () => {
        const c = witch(1, true, 4);
        await renderFeatsTab(c);
        expect(batchLine()).toBeNull();
        expect(c.feats).toHaveLength(1);
    });

    it('voce in slot d\'archetipo: nascosta con Archetipo Gratuito spento, visibile da acceso', async () => {
        await renderFeatsTab(witch(5, true, 1, 'archetype', false));
        expect(batchLine()).toBeNull();
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await renderFeatsTab(witch(5, true, 1, 'archetype', true));
        expect(batchLine()?.textContent).toBe(T.head(1));
    });
});
