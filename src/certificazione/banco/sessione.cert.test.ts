// @vitest-environment node
// Lo schema risolve eccezioni.json da un URL file: si importa in Node, poi si monta il DOM per la scheda.
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { RogueModal } from '../../components/desktop/RogueModal';
import { getFeatById } from '../../data';
import { en } from '../../i18n/en';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { ANIMIST_APPARITIONS, isAnimist } from '../../utils/animistApparitions';
import { getBoostSources } from '../../utils/boostActions';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY, flushCharacterStorage } from '../../utils/characterStorage';
import { commitCharacterUpdate } from '../../utils/characterUpdate';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { caricaEccezioni, confrontaEccezioni } from '../atteso.schema';
import { copione, copioni, type Azione } from './azioni';
import { inventario } from './inventario';
import { pianifica } from './piano';
import { dalPannello, esegui, formuleCompatibili, NonOfferta, Sessione } from './sessione';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterAll(async () => { await dom.teardown(globalThis); });

function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(() => pulisci());
afterEach(() => pulisci());

function ladro() {
    const s = new Sessione();
    s.esegui({ a: 'nuovo', livello: 1, nome: 'Prova' });
    s.esegui({ a: 'classe', livello: 1, nome: 'Rogue' });
    return s;
}

function riapri() {
    expect(flushCharacterStorage().ok).toBe(true);
    const pg: Character[] = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!);
    expect(pg).toHaveLength(1);
    const c = prepareStoredCharacter(pg[0]);
    return { ...c, createdAt: undefined, updatedAt: undefined };
}

it('rifiuta un talento di classe di livello troppo alto prima di scrivere', () => {
    const s = ladro();
    const prima = riapri();
    expect(() => s.esegui({ a: 'talento', livello: 1, posto: 'class', nome: 'Hidden Paragon' }))
        .toThrow('Prova L1 [class] non offerta: Hidden Paragon');
    expect(riapri()).toEqual(prima);
});

async function dallaFinestra(base: Character, racket: string, dettaglio?: string) {
    const nodo = document.createElement('div');
    document.body.appendChild(nodo);
    const root = createRoot(nodo);
    let character = base;
    const render = async () => {
        await act(async () => root.render(h(LanguageProvider, { children: h(RogueModal, {
            character, isOpen: true, onClose: () => undefined,
            onCharacterUpdate: c => { character = commitCharacterUpdate(c); },
        }) })));
    };
    const clic = async (el: HTMLElement) => { await act(async () => el.click()); };
    try {
        await render();
        await clic(document.querySelector<HTMLButtonElement>('.rogue-racket-missing button')!);
        const voci = [...document.querySelectorAll<HTMLElement>('.plan-choice-modal .browser-item')];
        await clic(voci.find(v => v.querySelector('.item-name')?.textContent === racket)!);
        await clic(document.querySelector<HTMLButtonElement>('.plan-choice-modal .modal-btn-primary')!);
        expect(character.classSpecializationId).toBeTruthy();
        if (dettaglio) {
            await render();
            await clic(document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[1]);
            const menu = document.querySelector<HTMLSelectElement>('.racket-tab select')!;
            menu.value = [...menu.options].find(o => o.textContent?.toLowerCase() === dettaglio.toLowerCase())!.value;
            await act(async () => { menu.dispatchEvent(new Event('change', { bubbles: true })); });
        }
        return riapri();
    } finally {
        act(() => root.unmount());
        nodo.remove();
    }
}

it('confronta il salvataggio del piano e di RogueModal dopo la prima apertura di ogni racket', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const lingua = localStorage.getItem('pf2e-language');
    const lang = document.documentElement.lang;
    localStorage.setItem('pf2e-language', 'en');
    try {
        const elenco = inventario('Rogue').sottoclassi;
        expect(elenco).toHaveLength(6);
        for (const { nome } of elenco) {
            pulisci();
            const s = ladro();
            const base = s.personaggio;
            s.esegui({ a: 'specializzazione', livello: 1, nome });
            const flag = nome === 'Mastermind' ? 'mastermind' : 'eldritchTrickster';
            const valore = nome === 'Mastermind' ? 'arcana' : nome === 'Eldritch Trickster' ? 'Bard Dedication' : undefined;
            if (valore) s.esegui({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte: nome, flag, valore, variante: 0 } });
            const piano = riapri();
            pulisci();
            expect(await dallaFinestra(base, nome, valore?.replace(/ Dedication$/, '')), nome).toEqual(piano);
        }
    } finally {
        if (lingua === null) localStorage.removeItem('pf2e-language');
        else localStorage.setItem('pf2e-language', lingua);
        document.documentElement.lang = lang;
        vi.unstubAllGlobals();
    }
});

function primaDi(azioni: Azione[], fino: (a: Azione) => boolean) {
    pulisci();
    const i = azioni.findIndex(fino);
    expect(i).toBeGreaterThan(0);
    return esegui(azioni.slice(0, i));
}

it('verifica la chiave offerta per ogni racket e archetipo con alternativa nel piano', () => {
    const piano = pianifica(inventario('Rogue'), 1);
    const alternative = piano.personaggi.filter(p => p.chiave && p.chiave !== 'dex');
    expect(alternative.length).toBeGreaterThan(0);
    for (const p of alternative) {
        const c = primaDi(copione('Rogue', p), a => a.a === 'aumenti iniziali');
        expect(c.classSpecializationId).toBeTruthy();
        if (p.sottoclasse === 'Eldritch Trickster') expect(c.eldritchTricksterArchetype).toBeTruthy();
        const fonte = getBoostSources(c).find(f => f.id === 'class')!;
        expect(fonte.boosts, p.id).toEqual(['dex']);
        expect(fonte.selected, p.id).toEqual(['dex']);
    }
});

function verificaCaselle(fonte: string, frase: string) {
    const piano = pianifica(inventario('Rogue'), 1);
    const richiesta = (a: Azione) => a.a === 'scelta' && a.scelta.fonte === fonte;
    const c = primaDi(copioni(piano).find(azioni => azioni.some(richiesta))!, richiesta);
    const indice = c.feats.findIndex(f => getFeatById(f.featId)?.name === fonte);
    expect(indice).toBeGreaterThanOrEqual(0);
    const feat = getFeatById(c.feats[indice].featId)!;
    expect(feat.rawDescription || feat.description).toContain(frase);
    expect(getFeatPlanChoices(c, { language: 'en', t: k => en[k] || k, getName: e => e.name }, indice)).toEqual([]);
    return c;
}

it('verifica che Kreighton richieda due abilità e che il talento acquisito non abbia caselle', () => {
    verificaCaselle("Kreighton's Cognitive Crossover", 'choose two of the following skills');
});

it('verifica che la Dedizione da Animista richieda una apparizione senza offrire il selettore al Ladro', () => {
    const c = verificaCaselle('Animist Dedication', 'Choose a single apparition');
    expect(ANIMIST_APPARITIONS.length).toBeGreaterThan(0);
    expect(isAnimist(c)).toBe(false);
});

it('confronta il catalogo con le formule visibili e selezionabili nel pannello di Fabbricazione', () => {
    const catalogo = getCraftingFormulaItems();
    let c = ladro().personaggio;
    for (let i = 0; i <= 2; i++) {
        const nuovo = dalPannello(c, visibili => {
            expect(visibili).toEqual(catalogo.filter(f => !c.formulas?.includes(f.id)).slice(0, 50));
            for (const fonte of ['Graft Technician', 'Tattoo Artist', 'Magical Crafting']) {
                expect(formuleCompatibili(fonte, 'testo:formula:2', catalogo).length).toBeGreaterThanOrEqual(4);
                expect(formuleCompatibili(fonte, 'testo:formula:2', visibili)).toHaveLength(fonte === 'Magical Crafting' ? 2 - i : 0);
            }
            // Anche quando non rimangono formule magiche il pannello consente un'aggiunta ordinaria.
            return formuleCompatibili('Magical Crafting', 'testo:formula', visibili)[0] ?? visibili[0];
        });
        c = commitCharacterUpdate(nuovo);
        expect(c.formulas).toHaveLength(i + 1);
    }
});

it('costruisce i personaggi del seme 1 e confronta ogni primo rifiuto con il registro', () => {
    const registro = caricaEccezioni();
    const esiti = [];
    for (const classe of ['Rogue', 'Bard']) {
        const elenco = copioni(pianifica(inventario(classe), 1));
        expect(elenco).toHaveLength(classe === 'Rogue' ? 35 : 18);
        const problemi: string[] = [];
        for (const azioni of elenco) {
            pulisci();
            try {
                const c = esegui(azioni);
                expect(c.level).toBe(20);
                expect(riapri()).toMatchObject({ name: c.name, id: c.id, level: 20 });
            } catch (e) {
                if (!(e instanceof NonOfferta)) throw e;
                problemi.push(e.rilievo);
            }
        }
        const confronto = confrontaEccezioni(registro, 'sessione', classe === 'Rogue' ? 'rogue' : 'bard', problemi);
        esiti.push(confronto);
    }
    for (const esito of esiti) expect.soft(esito).toEqual({ nonDichiarati: [], superate: [] });
});
