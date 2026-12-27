// @vitest-environment happy-dom
// C22 («Incantesimi del Qi esauriti ancora offerti», fix-qa-e1-4.md, limiti di B1): i quattro talenti degli incantesimi qi si
// possono prendere più volte «scegliendo ogni volta un incantesimo diverso». Atteso (decisione del coordinatore): quando le copie
// del giocatore hanno già tutti gli incantesimi che la casella offre, il selettore non offre più il talento («non offerto» =
// assente dalla lista, o in lista e disattivato, come un talento non ripetibile già preso). Quanto è lunga la
// lista degli incantesimi non conta: se un giorno ne offrisse di più, qui se ne prendono di più prima di aprire il selettore.
// Il selettore è quello vero, montato; le opzioni sono quelle delle caselle del piano.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { FeatBrowser } from '../components/desktop/FeatBrowser';
import { LanguageProvider } from '../hooks/useLanguage';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { planLabels } from './backgroundHeritageLib';
import { featEntry } from './sceltaTalentiLib';
import { KNOWN_BUGS, KNOWN_QI_CASES } from './sceltaTalenti.known';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const QI_TALENTS = ['qi-spells', 'advanced-qi-spells', 'master-qi-spells', 'grandmaster-qi-spells'];
const feat = (id: string): LoadedFeat => {
    const found = getFeats().find(f => f.id === id);
    if (!found) throw new Error(`talento non trovato: ${id}`);
    return found;
};
const entry = featEntry;

function monk(feats: CharacterFeat[]): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), id: 'audit-qi', level: 20, classId: classes.find(c => c.name === 'Monk')!.id,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 18, cha: 14 }, feats,
    } as Character);
}

/** Aggiunge una copia del talento e restituisce la scheda con la casella della scelta di quella copia */
function addCopy(character: Character, talent: LoadedFeat) {
    const next = recalculateCharacter({ ...character, feats: [...character.feats, entry(talent)] });
    const box = getFeatPlanChoices(next, planLabels('it')).find(b => b.parentId === `feat-${next.feats.length - 1}`);
    return { character: next, box };
}

/** Prende copie del talento finché la casella offre un incantesimo; restituisce la scheda piena e la casella della copia dopo */
function exhaust(talent: LoadedFeat) {
    let character = monk(talent.id === 'qi-spells' ? [] : [entry(feat('qi-spells'))]);
    const taken: string[] = [];
    for (let copy = 0; copy < 40; copy++) {
        const next = addCopy(character, talent);
        const option = next.box?.options[0];
        if (!option) return { full: character, taken, nextBox: next.box };
        taken.push(option.value);
        character = next.box!.select(next.character, option.value);
    }
    throw new Error(`${talent.id}: dopo quaranta copie la casella offre ancora un incantesimo`);
}

let container: HTMLDivElement;
let root: Root;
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

/**
 * Il selettore aperto sul talento, cercato per nome nella lista: la sua riga c'è (`.browser-item`, quella selezionata)? «Seleziona»
 * si può premere? «Offerto» vuol dire tutte e due. La ricerca serve perché la lista si ferma a un numero massimo di voci.
 */
async function openPicker(character: Character, talent: LoadedFeat, category: 'class' | 'general' = 'class') {
    await act(async () => {
        root.render(createElement(LanguageProvider, null, createElement(FeatBrowser, {
            onClose: () => undefined, onSelect: () => undefined, character, characterLevel: 20, filterCategory: category,
            classId: character.classId, preSelectedFeatId: talent.id,
        })));
    });
    const text = italian as Record<string, string>;
    const button = () => Array.from(container.querySelectorAll<HTMLButtonElement>('button.modal-btn-primary'))
        .find(b => b.textContent?.trim() === text['actions.select']);
    await vi.waitFor(() => { if (!button()) throw new Error('il selettore non è ancora disegnato'); }, { timeout: 10_000 });
    const search = Array.from(container.querySelectorAll('input')).find(input => input.placeholder === text['search.placeholder']);
    if (!search) throw new Error('il selettore non ha la casella di ricerca');
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, talent.nameIt || talent.name);
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const row = container.querySelector('.browser-item.selected');
    const rows = container.querySelectorAll('.browser-item').length;
    const listed = !!row;
    const selectable = !button()!.disabled;
    return { listed, rows, selectable, offered: listed && selectable, ownedLabel: row?.querySelector('.item-owned')?.textContent?.trim() ?? '' };
}

const expected = new Map(KNOWN_BUGS.flatMap(b => Object.entries(b.keys)).filter(([key]) => key.startsWith('qi:')));
const found = new Map<string, number>();

describe('C22: gli incantesimi del Qi esauriti', () => {
    it.each(QI_TALENTS)('%s: con gli incantesimi offerti già presi', async id => {
        const talent = feat(id);
        const { full, taken, nextBox } = exhaust(talent);
        expect(taken.length).toBeGreaterThan(0);
        expect(new Set(taken).size).toBe(taken.length);
        expect(nextBox?.options ?? []).toEqual([]);
        const picker = await openPicker(full, talent);
        console.info(`${id}: presi ${taken.join(', ')}; nella lista: ${picker.listed ? 'sì' : 'no'}; selezionabile: ${picker.selectable ? 'sì' : 'no'} («${picker.ownedLabel}»)`);
        const key = `qi:offerto-senza-incantesimi:${id}`;
        // atteso: non offerto, cioè assente dalla lista o disattivato (come un talento non ripetibile già preso)
        if (picker.offered) found.set(key, 1);
        expect({ key, visto: found.has(key) }).toEqual({ key, visto: expected.has(key) });
    }, 120_000);

    it('lo strumento distingue: un talento non ripetibile è offerto finché non lo si ha, poi è in lista ma disattivato', async () => {
        const toughness = feat('toughness');
        expect(await openPicker(monk([]), toughness, 'general')).toMatchObject({ listed: true, selectable: true, offered: true });
        const owned = await openPicker(monk([entry(toughness)]), toughness, 'general');
        expect(owned).toMatchObject({ listed: true, selectable: false, offered: false });
    }, 120_000);

    it('i casi sono quelli elencati', () => {
        expect([...found.values()].reduce((n, cases) => n + cases, 0)).toBe(KNOWN_QI_CASES);
        expect([...expected.keys()].filter(key => !found.has(key))).toEqual([]);
    });
});
