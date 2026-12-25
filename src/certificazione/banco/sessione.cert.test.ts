// @vitest-environment node
// Lo schema risolve eccezioni.json da un URL file: si importa in Node, poi si monta il DOM per la scheda.
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { RogueModal } from '../../components/desktop/RogueModal';
import { getFeatById } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getDedicationBloodlineKey, getDedicationExemplar } from '../../utils/bloodlineSkills';
import { resolveCompanionStage } from '../../utils/companionStage';
import { isAnimalCompanionPet } from '../../utils/petStats';
import { getCharacterActions } from '../../utils/characterActions';
import * as ricalcolo from '../../utils/characterRecalculator';
import * as caselle from '../../utils/choiceActions';
import * as magie from '../../utils/spellsPanelState';
import * as apertura from '../../utils/prepareStoredCharacter';
import * as archivio from '../../utils/characterStorage';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { en } from '../../i18n/en';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character, CharacterFeat } from '../../types';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { ANIMIST_APPARITIONS, getDedicationApparition, isAnimist } from '../../utils/animistApparitions';
import * as concessioni from '../../utils/grantOwnership';
import * as libro from '../../utils/craftingFormulaBook';
import { crossoverPicks } from '../../utils/kreightonCrossover';
import { getBoostSources } from '../../utils/boostActions';
import { getSkillTrainingOffer } from '../../utils/skillActions';
import { getSpellPrintData } from '../../utils/printSpells';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import * as pianoTalenti from '../../utils/featPlanChoices';
import * as pianoPrivilegi from '../../utils/featurePlanChoices';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY, flushCharacterStorage } from '../../utils/characterStorage';
import { commitCharacterUpdate } from '../../utils/characterUpdate';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { caricaEccezioni, confrontaEccezioni } from '../atteso.schema';
import { copione, copioni, type Azione } from './azioni';
import { inventario } from './inventario';
import { pianifica } from './piano';
import { campiSalvati, esegui, formuleCompatibili, NonOfferta, Sessione } from './sessione';

const piani = new Map<string, ReturnType<typeof pianifica>>();
function pianoPilota(classe: string) {
    if (!piani.has(classe)) piani.set(classe, pianifica(inventario(classe), 1));
    return piani.get(classe)!;
}

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
async function chiudiDom() {
    await dom.teardown(globalThis);
    // listenersRegistered appartiene al modulo di storage e vale solo per la finestra appena chiusa.
    vi.resetModules();
}
afterAll(async () => { await chiudiDom(); });

function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(() => pulisci());
afterEach(() => {
    vi.restoreAllMocks();
    pulisci();
});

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
    return prepareStoredCharacter(pg[0]);
}

function senzaDate(c: Character) {
    return { ...c, createdAt: undefined, updatedAt: undefined };
}

it('rifiuta un talento di classe di livello troppo alto prima di scrivere', () => {
    const s = ladro();
    const prima = riapri();
    const nome = 'Mobility';
    const feat = getFeatById('mobility')!;
    expect(feat.name).toBe(nome);
    expect(feat.prerequisites).toHaveLength(0);
    expect(() => s.esegui({ a: 'talento', livello: 1, posto: 'class', nome }))
        .toThrow('Prova L1 [class] non offerta: ' + nome);
    expect(riapri()).toEqual(prima);
    s.esegui({ a: 'livello', livello: feat.level });
    expect(s.esegui({ a: 'talento', livello: feat.level, posto: 'class', nome }).feats
        .some(f => getFeatById(f.featId)?.name === nome)).toBe(true);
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
            const s = umano();
            s.esegui({ ...iniziali, stirpe: ['dex', 'cha'] });
            const base = s.personaggio;
            if (nome === 'Eldritch Trickster') expect(base.abilityScores.cha).toBeGreaterThanOrEqual(14);
            s.esegui({ a: 'specializzazione', livello: 1, nome });
            const flag = nome === 'Mastermind' ? 'mastermind' : 'eldritchTrickster';
            const valore = nome === 'Mastermind' ? 'arcana' : nome === 'Eldritch Trickster' ? 'Bard Dedication' : undefined;
            if (valore) s.esegui({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte: nome, flag, valore, variante: 0 } });
            const piano = riapri();
            expect(piano.classSpecializationId).toBe('racket_' + nome.toLowerCase().replace(/ /g, '_'));
            if (nome === 'Mastermind') expect(piano.mastermindSkill).toBe('arcana');
            if (nome === 'Eldritch Trickster') expect(piano.eldritchTricksterArchetype).toBe('bard');
            pulisci();
            expect(senzaDate(await dallaFinestra(base, nome, valore?.replace(/ Dedication$/, ''))), nome).toEqual(senzaDate(piano));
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
    const piano = pianoPilota('Rogue');
    const alternative = piano.personaggi.filter(p => p.chiave && p.chiave !== 'dex');
    expect(alternative.length).toBeGreaterThan(0);
    for (const p of alternative) {
        const azioni = copione('Rogue', p);
        pulisci();
        const s = new Sessione();
        const i = azioni.findIndex(a => a.a === 'aumenti iniziali' && a.chiave === p.chiave);
        expect(i, p.id).toBeGreaterThan(0);
        for (const a of azioni.slice(0, i)) s.esegui(a);
        const c = s.personaggio;
        expect(c.classSpecializationId).toBeTruthy();
        if (p.sottoclasse === 'Eldritch Trickster') expect(c.eldritchTricksterArchetype).toBeTruthy();
        const fonte = getBoostSources(c).find(f => f.id === 'class')!;
        expect(fonte.boosts, p.id).toEqual(['free']);
        expect(fonte.choices, p.id).toEqual(expect.arrayContaining(['dex', p.chiave]));
        expect(fonte.selected, p.id).toEqual(['dex']);
        const dopo = s.esegui(azioni[i]);
        expect(dopo.abilityBoosts.class, p.id).toBe(p.chiave);
    }
});

function primaDellaScelta(fonte: string, id?: string) {
    pulisci();
    const richiesta = (a: Azione) => a.a === 'scelta' && a.scelta.fonte === fonte;
    const classe = id?.startsWith('bard-') ? 'Bard' : 'Rogue';
    const p = pianoPilota(classe).personaggi.find(p => id ? p.id === id : p.scelte.some(s => s.fonte === fonte))!;
    const azioni = copione(classe, p);
    const i = azioni.findIndex(richiesta);
    expect(i).toBeGreaterThan(0);
    const s = new Sessione();
    for (const a of azioni.slice(0, i)) s.esegui(a);
    const c = s.personaggio;
    const indice = c.feats.findIndex(f => getFeatById(f.featId)?.name === fonte);
    expect(indice).toBeGreaterThanOrEqual(0);
    const feat = getFeatById(c.feats[indice].featId)!;
    const caselle = getFeatPlanChoices(c, { language: 'en', t: k => en[k] || k, getName: e => e.name }, indice);
    return { s, indice, azione: azioni[i], descrizione: feat.rawDescription || feat.description, caselle };
}

function verificaSceltaOfferta(fonte: string, flag: string, frase: string, personaggi: string[]) {
    for (const id of personaggi) {
        const { s, indice, azione, descrizione, caselle } = primaDellaScelta(fonte, id);
        expect(azione, id).toMatchObject({ a: 'scelta', copia: 0, scelta: { fonte, flag } });
        expect(descrizione, id).toContain(frase);
        const c = verificaRiapertura(s.esegui(azione));
        const mappa = c.feats[indice].choiceMap!;
        if (fonte === 'Quah Bond') {
            expect(Object.fromEntries(caselle[0].options.map(o => [o.label.split(' — ')[0], o.value])), id).toEqual({
                'Lyrune-Quah': 'religion', 'Shadde-Quah': 'athletics', 'Shriikirri-Quah': 'nature', 'Shundar-Quah': 'diplomacy',
                'Sklar-Quah': 'intimidation', 'Skoan-Quah': 'medicine', 'Tamiir-Quah': 'acrobatics',
            });
            const abilita = c.feats[indice].choices?.[0]?.toLowerCase() || mappa.quahSkill;
            expect(c.feats.find(f => f.grantedBy === 'quah-bond')?.choices, id).toEqual([abilita]);
            expect(c.skills.find(x => x.name.toLowerCase() === abilita)?.assuranceRanks, id).toBe(1);
        } else {
            const scelta = fonte === 'Pet' ? mappa.petType : mappa.secretSociety;
            if (fonte === 'Pet') {
                expect(caselle[0].options.map(o => o.value).sort(), id).toEqual(['bird', 'cat', 'rodent']);
                for (const box of caselle.slice(2)) expect(box.options.map(o => o.value).sort(), id).toEqual([
                    'amphibious', 'burrower', 'climber', 'darkvision', 'echolocation', 'fast-movement', 'flier', 'manual-dexterity', 'scent', 'tough',
                ]);
            }
            expect(caselle[0].options.map(o => o.value), id).toContain(scelta);
        }
    }
}

/** L'app rotta: alla risposta il legame coi talenti concessi è diverso da quello che scrive davvero. */
function legameGuasto(guasta: (f: CharacterFeat) => CharacterFeat) {
    const vero = concessioni.linkCopies;
    return vi.spyOn(concessioni, 'linkCopies').mockImplementation((voci, modificata) => {
        const esito = vero(voci, modificata);
        return modificata ? { ...esito, rows: esito.rows.map(f => f.featId === modificata.featId ? guasta(f) : f) } : esito;
    });
}

it('la risposta lega solo chi concede talenti: la Dedizione dell’Evocatore resta senza legame, Natural Ambition che lo perde è rossa', () => {
    // L'eidolon non è un talento: nessuna figlia porterà mai quel legame
    const evocatore = primaDellaScelta('Summoner Dedication', 'rogue-26');
    expect(evocatore.s.esegui(evocatore.azione).feats[evocatore.indice].planChoiceId).toBeUndefined();
    const { s, indice, azione } = primaDellaScelta('Natural Ambition');
    for (const [caso, guasta] of [
        ['perso', f => ({ ...f, planChoiceId: undefined })],
        ['di un’altra copia', f => ({ ...f, planChoiceId: 'natural-ambition:ancestry:1:99' })],
    ] as Array<[string, (f: CharacterFeat) => CharacterFeat]>) {
        const rotta = legameGuasto(guasta);
        expect(() => s.esegui(azione), caso).toThrow('planChoiceId');
        expect(rotta, caso).toHaveBeenCalled();
        rotta.mockRestore();
    }
    expect(s.esegui(azione).feats[indice].planChoiceId).toBeTruthy();
});

it('Multitalented dà l’Alchemist Dedication e con lei Alchemical Crafting: la catena rotta, spostata o mai cominciata è rossa', () => {
    const { s, azione } = primaDellaScelta('Multitalented', 'rogue-03');
    const eCraft = (f: CharacterFeat) => getFeatById(f.featId)?.id === 'alchemical-crafting';
    const vero = concessioni.completeFeatGrants;
    for (const [caso, guasta] of [
        ['non completata', f => eCraft(f) ? [] : f],
        ['al livello sbagliato', f => eCraft(f) ? { ...f, level: 14 } : f],
        ['data da un altro talento', f => eCraft(f) ? { ...f, grantedBy: 'multitalented' } : f],
        ['in più', f => eCraft(f) ? [f, { ...f, featId: 'cat-fall' }] : f],
    ] as Array<[string, (f: CharacterFeat) => CharacterFeat | CharacterFeat[]]>) {
        const rotto = vi.spyOn(concessioni, 'completeFeatGrants').mockImplementation((...x) => {
            const c = vero(...x);
            return { ...c, feats: c.feats.flatMap(guasta) };
        });
        expect(() => s.esegui(azione), caso).toThrow('concessione o talento');
        rotto.mockRestore();
    }
    // Solo la catena può arrivare col ricalcolo: la Dedizione scelta la deve scrivere già il comando
    const leggi = pianoTalenti.getFeatPlanChoices;
    const comando = vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementation((...x) => leggi(...x).map(b => ({
        ...b, select: (...y) => {
            const c = b.select(...y);
            return { ...c, feats: c.feats.filter(f => !f.grantedBy || getFeatById(f.grantedBy)?.id !== 'multitalented') };
        },
    })));
    expect(() => s.esegui(azione)).toThrow('alchemist-dedication');
    comando.mockRestore();
    const c = verificaRiapertura(s.esegui(azione));
    expect(c.feats.filter(eCraft).map(f => [f.level, getFeatById(f.grantedBy)?.id])).toEqual([[13, 'alchemist-dedication']]);
});

it('Secret Speech conserva la società scelta alla riapertura', () => {
    verificaSceltaOfferta('Secret Speech', 'testo:altro', 'Choose a secret society',
        ['rogue-09', 'rogue-10', 'rogue-26', 'rogue-34', 'bard-13', 'bard-14']);
});

it('Pet conserva il tipo di animale alla riapertura', () => {
    verificaSceltaOfferta('Pet', 'testo:altro:tipo', 'a Tiny animal of a type you choose',
        ['rogue-11', 'rogue-12', 'rogue-27', 'rogue-35', 'bard-15', 'bard-16']);
});

it('Quah Bond conserva la stessa abilità per Assurance alla riapertura', () => {
    verificaSceltaOfferta('Quah Bond', 'testo:abilita', 'the skill listed for your quah',
        ['rogue-22', 'rogue-29', 'bard-09', 'bard-10']);
});

it('sceglie due abilità distinte di Kreighton e le ritrova alla riapertura', () => {
    const { s, indice, azione, descrizione, caselle } = primaDellaScelta("Kreighton's Cognitive Crossover");
    expect(descrizione).toContain('choose two of the following skills');
    expect(caselle.map(b => b.id)).toEqual([`feat-${indice}-crossoverSkill1`, `feat-${indice}-crossoverSkill2`]);
    const c = verificaRiapertura(s.esegui(azione));
    const { picks } = crossoverPicks(c.feats[indice], 'en');
    expect(picks.map(p => p.value)).toEqual(['arcana', 'crafting']);
});

it('completa anche la specialità quando Kreighton offre Sapienza come seconda abilità', () => {
    const { s, indice, azione } = primaDellaScelta("Kreighton's Cognitive Crossover", 'rogue-04');
    const c = verificaRiapertura(s.esegui(azione));
    const { picks, lore } = crossoverPicks(c.feats[indice], 'en');
    expect(picks.map(p => p.value)).toEqual(['crafting', 'lore']);
    expect(lore).toMatch(/.+ Lore$/);
    expect(picks[1].label).toBe(lore);
});

it('A2 accetta la variante 0 di Kreighton dopo Sapienza con specialità', () => {
    const fonte = "Kreighton's Cognitive Crossover";
    const { s, indice, azione } = primaDellaScelta(fonte, 'rogue-04');
    const prima = s.esegui(azione);
    const { picks, lore } = crossoverPicks(prima.feats[indice], 'en');
    expect(picks.map(p => p.value)).toEqual(['crafting', 'lore']);
    expect(lore).toBeTruthy();
    const dopo = verificaRiapertura(s.esegui({ ...scelta(fonte, 'testo:abilita'), livello: prima.level }));
    expect(crossoverPicks(dopo.feats[indice], 'en').picks.map(p => p.value)).toEqual(['arcana', 'crafting']);
    expect(dopo.feats[indice].choiceMap).not.toHaveProperty('crossoverLore');
});

it('lega al Ladro una sola apparizione della Dedizione da Animista senza attivare la sintonia', () => {
    const { s, azione, descrizione, caselle } = primaDellaScelta('Animist Dedication');
    expect(descrizione).toContain('Choose a single apparition');
    expect(caselle).toHaveLength(1);
    expect(caselle[0].options.map(o => o.value)).toEqual(ANIMIST_APPARITIONS.map(a => a.id));
    const c = verificaRiapertura(s.esegui(azione));
    expect(isAnimist(c)).toBe(false);
    expect(getDedicationApparition(c)?.id).toBe('crafter-in-the-vault');
    expect(getDedicationApparition(c, true)).toBeUndefined();
});

it('A2 accetta il cambio di apparizione con la sintonia attiva', () => {
    const fonte = 'Animist Dedication';
    const { s, indice, azione } = primaDellaScelta(fonte, 'rogue-07');
    const { level: livello } = s.esegui(azione);
    const prima = s.esegui({ ...scelta(fonte, 'apparitionAttunement', 'crafter-in-the-vault'), livello });
    expect(getDedicationApparition(prima, true)?.id).toBe('crafter-in-the-vault');
    const dopo = verificaRiapertura(s.esegui({ ...scelta(fonte, 'testo:percorso', 'custodian-of-groves'), livello }));
    expect(getDedicationApparition(dopo)?.id).toBe('custodian-of-groves');
    expect(dopo.feats[indice].choiceMap).not.toHaveProperty('apparitionAttunement');
    expect(getDedicationApparition(dopo, true)).toBeUndefined();
});

it('R6 rifiuta la sintonia mostrata come attiva senza averla scelta', () => {
    const { s, indice, azione } = primaDellaScelta('Animist Dedication', 'rogue-07');
    const prima = s.esegui(azione);
    expect(getDedicationApparition(prima)?.id).toBe('crafter-in-the-vault');
    expect(prima.feats[indice].choiceMap).not.toHaveProperty('apparitionAttunement');
    const leggi = pianoTalenti.getFeatPlanChoices;
    vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementation((...args) =>
        leggi(...args).map(b => b.id === `feat-${indice}-apparitionAttunement` ? { ...b, value: 'crafter-in-the-vault' } : b));
    expect(() => s.esegui({ a: 'salva', livello: prima.level })).toThrow(/incoerente.*apparitionAttunement.*lettore: none/);
});

it('registra quattro formule compatibili per fonte anche oltre la prima pagina del libro', () => {
    const catalogo = getCraftingFormulaItems();
    for (const [id, fonte] of [
        ['rogue-05', 'Graft Technician'], ['rogue-11', 'Tattoo Artist'], ['rogue-22', 'Magical Crafting'],
    ]) {
        const { s, azione } = primaDellaScelta(fonte, id);
        const prima = s.personaggio.formulas ?? [];
        const pagina = libro.getFormulaBookPage(s.personaggio).items;
        const valide = formuleCompatibili(fonte, 'testo:formula:2', catalogo).map(f => f.id);
        const dopo = s.esegui(azione);
        const nuove = dopo.formulas!.filter(f => !prima.includes(f));
        expect(nuove, fonte).toHaveLength(4);
        expect(new Set(nuove).size).toBe(4);
        expect(valide).toEqual(expect.arrayContaining(nuove));
        expect(nuove.some(id => !pagina.some(f => f.id === id))).toBe(true);
        verificaRiapertura(dopo);
    }
});

function verificaRiapertura(c: Character) {
    const riletto = riapri();
    expect(riletto.level).toBe(c.level);
    expect(campiSalvati(riletto)).toEqual(campiSalvati(c));
    return riletto;
}

const iniziali: Extract<Azione, { a: 'aumenti iniziali' }> = {
    a: 'aumenti iniziali', livello: 1, chiave: 'dex', stirpe: ['dex', 'con'],
    background: ['dex', 'con'], liberi: ['dex', 'cha', 'wis', 'con'],
};

function umano() {
    const s = ladro();
    s.esegui({ a: 'stirpe', livello: 1, nome: 'Human' });
    s.esegui({ a: 'background', livello: 1, nome: 'Tomb Born' });
    return s;
}

it('R6 legge le caselle dei segni e dei semi e conta la scelta singola fra i campi salvati', () => {
    const s = umano();
    for (const nome of ['Sign Bound', 'Harrow-Chosen', 'Harrow-Led', 'Zodiac Bound']) {
        const c = s.esegui({ a: 'background', livello: 1, nome });
        expect(campiSalvati({ ...c, backgroundChoice: 'ox' })).not.toEqual(campiSalvati(c));
    }
});

function maestro() {
    const s = new Sessione();
    s.esegui({ a: 'nuovo', livello: 1, nome: 'Prova' });
    s.esegui({ a: 'classe', livello: 1, nome: 'Bard' });
    s.esegui({ a: 'specializzazione', livello: 1, nome: 'Maestro' });
    return s;
}

function scelta(fonte: string, flag: string, valore: string | null = null): Azione {
    return { a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte, flag, valore, variante: 0 } };
}

function legameQuah(religione = false) {
    const s = umano();
    if (religione) s.esegui({ a: 'addestramento', livello: 1, nomi: ['religion'], completa: false, riservate: [] });
    s.esegui({ a: 'talento', livello: 1, posto: 'ancestry', nome: 'Quah Bond' });
    return s;
}

it('Secret Speech rifiuta come non offerta la società della seconda copia già compilata', () => {
    const s = ladro();
    s.esegui({ a: 'addestramento', livello: 1, nomi: ['deception'], completa: false, riservate: [] });
    const nome = 'Secret Speech';
    const societa = (copia: number, valore: string): Azione => ({
        a: 'scelta', livello: s.personaggio.level, copia, riservati: [], scelta: { fonte: nome, flag: 'testo:altro', valore, variante: 0 },
    });
    s.esegui({ a: 'talento', livello: 1, posto: 'skill', nome });
    s.esegui(societa(0, 'lacunafex'));
    s.esegui({ a: 'livello', livello: 2 });
    s.esegui({ a: 'talento', livello: 2, posto: 'skill', nome });
    const prima = s.esegui(societa(1, 'bellflower-network'));
    expect(() => s.esegui(societa(0, 'bellflower-network'))).toThrow('[Secret Speech/testo:altro] non offerta: bellflower-network');
    verificaRiapertura(prima);
});

it.each([false, true])('Quah esplicito ripetuto in Religione conserva la sostitutiva, Sapienza %s', conoscenza => {
    const s = legameQuah(true);
    const variante = conoscenza ? s.personaggio.skills.filter(x => x.proficiency === 'untrained' && !x.name.endsWith(' Lore')).length : 0;
    const comando: Azione = { a: 'scelta', livello: 1, copia: 0, riservati: [],
        scelta: { fonte: 'Quah Bond', flag: 'testo:abilita', valore: 'religion', variante } };
    const prima = s.esegui(comando);
    const abilita = prima.feats.find(f => getFeatById(f.featId)?.id === 'quah-bond')?.choices?.[0];
    expect(abilita?.endsWith(' Lore')).toBe(conoscenza);
    const dopo = verificaRiapertura(s.esegui(comando));
    expect(dopo.skills.find(x => x.name === abilita)?.assuranceRanks).toBe(1);
});

it('Quah esplicito ripetuto non richiede una sostitutiva per il proprio addestramento', () => {
    const s = legameQuah();
    const medicina = scelta('Quah Bond', 'testo:abilita', 'medicine');
    s.esegui(medicina);
    const c = verificaRiapertura(s.esegui(medicina));
    expect(c.skills.find(x => x.name === 'Medicine')?.assuranceRanks).toBe(1);
});

it('Quah esplicito in Religione già addestrata lascia libera la sostitutiva', () => {
    const s = legameQuah(true);
    expect(s.personaggio.skills.find(x => x.name === 'Religion')?.proficiency).toBe('trained');
    const c = verificaRiapertura(s.esegui(scelta('Quah Bond', 'testo:abilita', 'religion')));
    const sostitutiva = c.feats.find(f => getFeatById(f.featId)?.id === 'quah-bond')?.choices?.[0];
    expect(sostitutiva?.toLowerCase()).not.toBe('religion');
    expect(c.skills.find(x => x.name === sostitutiva)?.assuranceRanks).toBe(1);
});

it('Quah esplicito con variante Sapienza completa la specialità prima di verificare Assurance', () => {
    const s = legameQuah(true);
    const variante = s.personaggio.skills.filter(x => x.proficiency === 'untrained' && !x.name.endsWith(' Lore')).length;
    const c = verificaRiapertura(s.esegui({ a: 'scelta', livello: 1, copia: 0, riservati: [],
        scelta: { fonte: 'Quah Bond', flag: 'testo:abilita', valore: 'religion', variante } }));
    const lore = c.feats.find(f => getFeatById(f.featId)?.id === 'quah-bond')?.choices?.[0];
    expect(lore).toMatch(/ Lore$/);
    expect(c.skills.find(x => x.name === lore)?.assuranceRanks).toBe(1);
});

it('Quah esplicito in Medicina rifiuta Assurance vincolata ma richiesta per Furtività', () => {
    const s = legameQuah();
    s.esegui(scelta('Quah Bond', 'testo:abilita', 'medicine'));
    const comando = (valore: string): Azione => ({ a: 'scelta', livello: 1, copia: 0, riservati: [],
        scelta: { fonte: 'Assurance', flag: 'assurance', stessaDi: 'Quah Bond|testo:abilita', valore, variante: 0 } });
    s.esegui(comando('medicine'));
    expect(() => s.esegui(comando('stealth'))).toThrow(NonOfferta);
});

function guasto(altera: (c: Character) => Character) {
    const vero = ricalcolo.recalculateCharacter;
    vi.spyOn(ricalcolo, 'recalculateCharacter').mockImplementation((...args) => altera(vero(...args)));
}

function togliTalento(nome: string) {
    guasto(c => ({ ...c, feats: c.feats.filter(f => getFeatById(f.featId)?.name !== nome) }));
}

it('rifiuta la perdita di Kreighton sul Bardo prima della scelta delle abilità', () => {
    const nome = "Kreighton's Cognitive Crossover";
    const p = pianoPilota('Bard').personaggi.find(x => x.id === 'bard-05')!;
    const azioni = copione('Bard', p);
    const i = azioni.findIndex(a => a.a === 'scelta' && a.scelta.fonte === nome);
    expect(i).toBeGreaterThan(0);
    togliTalento(nome);
    expect(() => esegui(azioni.slice(0, i))).toThrow(/talento.*Kreighton/);
});

it('conserva lingua, talento e scelta del 5° livello scendendo al 4° e risalendo', () => {
    const s = umano();
    s.esegui(iniziali);
    const base = s.esegui({ a: 'lingue', livello: 1 });
    s.esegui({ a: 'livello', livello: 5 });
    s.esegui({ a: 'aumenti', livello: 5, nomi: ['int', 'dex', 'con', 'wis'] });
    s.esegui({ a: 'talento', livello: 5, posto: 'ancestry', nome: 'Unconventional Weaponry' });
    s.esegui({ ...scelta('Unconventional Weaponry', 'arma', 'Dogslicer'), livello: 5 });
    const quinto = s.esegui({ a: 'lingue', livello: 5 });
    expect(quinto.chosenLanguages).toHaveLength(base.chosenLanguages!.length + 1);
    const lingua = quinto.chosenLanguages![base.chosenLanguages!.length];
    expect(quinto.languages).toContain(lingua);
    const quarto = s.esegui({ a: 'livello', livello: 4 });
    expect(quarto.languages).not.toContain(lingua);
    expect(quarto.chosenLanguages).toEqual(quinto.chosenLanguages);
    expect(quarto.feats.some(f => f.level === 5 && f.choices?.includes('Dogslicer'))).toBe(true);
    verificaRiapertura(quarto);
    const ritorno = s.esegui({ a: 'livello', livello: 5 });
    expect(ritorno.languages).toContain(lingua);
    expect(campiSalvati(ritorno)).toEqual(campiSalvati(quinto));
});

it('correttivo 2 della #824, B3: riconfermare gli aumenti del 10° dopo aver cambiato il 5° conserva la scelta di Intelligenza', () => {
    const s = umano();
    // Intelligenza 16 al 1°: stirpe, background e un aumento libero
    s.esegui({ ...iniziali, stirpe: ['int', 'con'], background: ['dex', 'int'], liberi: ['int', 'dex', 'con', 'wis'] });
    s.esegui({ a: 'livello', livello: 5 });
    s.esegui({ a: 'aumenti', livello: 5, nomi: ['str', 'dex', 'con', 'wis'] });
    s.esegui({ a: 'livello', livello: 10 });
    // 16 → 18 al 10°: un'abilità di Intelligenza
    s.esegui({ a: 'aumenti', livello: 10, nomi: ['int', 'dex', 'con', 'wis'] });
    const scelta = s.esegui({ a: 'intelligenza', livello: 10 }).intBonusSkills?.[10];
    expect(scelta).toHaveLength(1);
    // il 5° prende Intelligenza: al 10° 18 → 19 non paga più, ma la scelta resta salvata
    s.esegui({ a: 'livello', livello: 5 });
    s.esegui({ a: 'aumenti', livello: 5, nomi: ['int', 'dex', 'con', 'wis'] });
    s.esegui({ a: 'livello', livello: 10 });
    const dopo = s.esegui({ a: 'aumenti', livello: 10, nomi: ['int', 'dex', 'con', 'wis'] });
    expect(dopo.intBonusSkills?.[10]).toEqual(scelta);
    verificaRiapertura(dopo);
});

it('A3 conserva repertorio e firme del Bardo dal 5° al 4° e di nuovo al 5°', () => {
    const s = maestro();
    s.esegui({ a: 'livello', livello: 5 });
    s.esegui({ a: 'repertorio', livello: 5 });
    const prima = s.esegui({ a: 'firma', livello: 5, variante: 0 });
    const magie = prima.spellcasting!;
    expect(magie.signatureSpells?.some(id => getSpellByStoredId(id)?.rank === 3)).toBe(true);
    for (const livello of [4, 5]) {
        const c = s.esegui({ a: 'livello', livello });
        expect(c.spellcasting?.knownSpells).toEqual(magie.knownSpells);
        expect(c.spellcasting?.signatureSpells).toEqual(magie.signatureSpells);
        verificaRiapertura(c);
    }
});

it('R1 rifiuta una risposta estranea aggiunta alla mappa durante il salvataggio', () => {
    const s = truffatoreConStirpe('imperial');
    const prima = s.personaggio;
    guasto(c => ({ ...c, feats: c.feats.map(f => ({ ...f, choiceMap: { ...f.choiceMap, estranea: 'x' } })) }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/estranea/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('R1 rifiuta la modifica di una risposta sopra livello senza consultare la casella', () => {
    const s = umano();
    s.esegui({ a: 'livello', livello: 5 });
    s.esegui({ a: 'talento', livello: 5, posto: 'ancestry', nome: 'Unconventional Weaponry' });
    s.esegui({ ...scelta('Unconventional Weaponry', 'arma', 'Dogslicer'), livello: 5 });
    guasto(c => ({ ...c, feats: c.feats.map(f => f.level === 5 ? { ...f, choices: ['Horsechopper'],
        choiceMap: { 'unconventional-weaponry_weapon_0': 'Horsechopper' } } : f) }));
    expect(() => s.esegui({ a: 'livello', livello: 4 })).toThrow(/Dogslicer/);
});

it('R2 rifiuta la perdita della sola mappa anche se il valore resta nell’array', () => {
    const s = truffatoreConStirpe('imperial');
    guasto(c => ({ ...c, feats: c.feats.map(f => ({ ...f, choiceMap: undefined })) }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/choiceMap/);
});

it('R3 rifiuta una prima lingua diversa da quella dichiarata anche se attiva', () => {
    const s = umano();
    s.esegui(iniziali);
    guasto(c => c.chosenLanguages?.length ? { ...c, chosenLanguages: ['Elven'], languages: ['Common', 'Elven'] } : c);
    expect(() => s.esegui({ a: 'lingue', livello: 1 })).toThrow(/chosenLanguages/);
});

it('completa anche il posto lasciato vuoto da una scelta diventata gratuita, in qualunque casella', () => {
    for (const altre of [[], ['arcana'], ['arcana', 'nature', 'medicine', 'occultism', 'survival', 'crafting']]) {
        pulisci();
        const s = ladro();
        s.esegui({ a: 'addestramento', livello: 1, nomi: [...altre, 'religion'], completa: true, riservate: [] });
        const conAccolito = s.esegui({ a: 'background', livello: 1, nome: 'Acolyte' });
        const visibili = getSkillTrainingOffer(conAccolito).initialPicks.filter(Boolean);
        expect([altre, visibili.length, getSkillTrainingOffer(conAccolito).totalSlots]).toEqual([altre, 6, 7]);
        const c = s.esegui({ a: 'addestramento', livello: 1, nomi: [], completa: true, riservate: [] });
        const dopo = getSkillTrainingOffer(c).initialPicks.filter(Boolean);
        expect([altre, dopo.length]).toEqual([altre, 7]);
        expect(dopo).toEqual(expect.arrayContaining(visibili));
        expect(c.manualSkillTraining).toContain('Religion');
        verificaRiapertura(c);
    }
});

it('il talento concesso da background e retaggio porta la scelta già fissata dai dati', () => {
    const s = ladro();
    const conBackground = s.esegui({ a: 'background', livello: 1, nome: 'Farmhand' });
    expect(conBackground.feats.find(f => getFeatById(f.featId)?.id === 'assurance')?.choiceMap).toEqual({ assurance: 'athletics' });
    // un cambio di background e il ritorno
    s.esegui({ a: 'background', livello: 1, nome: 'Tomb Born' });
    s.esegui({ a: 'background', livello: 1, nome: 'Farmhand' });
    s.esegui({ a: 'stirpe', livello: 1, nome: 'Orc' });
    const conRetaggio = s.esegui({ a: 'retaggio', livello: 1, nome: 'Deep Orc' });
    expect(conRetaggio.feats.find(f => getFeatById(f.featId)?.id === 'terrain-expertise')?.choiceMap).toEqual({ terrain: 'underground' });
});

it.each(['Firebrand Follower', 'Friend of Greensteeples', 'Scholar', 'Stargazer', 'Tapestry Refugee', 'Toymaker', 'Conservator', 'Dedicated Delver'])(
    'rifiuta il background %s: la scelta fissata dipende da un’altra scelta', nome => {
        expect(() => ladro().esegui({ a: 'background', livello: 1, nome })).toThrow(/caso non coperto/);
    });

it('R6 rifiuta Nature nel piano se il primo addestramento del Ladro è Arcana', () => {
    const s = ladro();
    const prima = s.esegui({ a: 'addestramento', livello: 1, nomi: ['arcana'], completa: false, riservate: [] });
    expect(prima.manualSkillTraining?.[0]).toBe('Arcana');
    const leggi = pianoPrivilegi.getFeaturePlanChoices;
    vi.spyOn(pianoPrivilegi, 'getFeaturePlanChoices').mockImplementation((...args) =>
        leggi(...args).map(b => b.id === 'class-training-0' ? { ...b, value: 'Nature' } : b));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/incoerente.*class-training-0/);
    expect(s.personaggio.manualSkillTraining?.[0]).toBe('Arcana');
});

it('R6 rifiuta il solo valore errato del piano con entrambe le risposte salvate intatte', () => {
    const s = truffatoreConStirpe('imperial');
    const leggi = pianoTalenti.getFeatPlanChoices;
    let guasta = false;
    guasto(c => { guasta = true; return c; });
    vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementation((...args) =>
        leggi(...args).map(b => guasta && b.id.endsWith('-bloodline') ? { ...b, value: 'angelic' } : b));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/incoerente.*bloodline/);
});

it('A4 accetta la riscrittura in slug e il riordino delle concessioni', () => {
    const s = maestro();
    s.esegui({ a: 'stirpe', livello: 1, nome: 'Human' });
    s.esegui({ a: 'retaggio', livello: 1, nome: 'Versatile Human' });
    const prima = s.esegui({ a: 'talento retaggio', livello: 1, nome: 'Toughness' });
    expect(prima.feats).toHaveLength(2);
    expect(prima.feats.some(f => f.featId !== getFeatById(f.featId)?.id)).toBe(true);
    guasto(c => ({ ...c, feats: c.feats.map(f => ({ ...f, featId: getFeatById(f.featId)!.id })).reverse() }));
    const dopo = s.esegui({ a: 'salva', livello: 1 });
    expect(dopo.feats.map(f => f.featId)).toEqual(prima.feats.map(f => getFeatById(f.featId)!.id).reverse());
    vi.restoreAllMocks();
    verificaRiapertura(dopo);
});

it('A2 sostituisce la musa con la sua concessione e conserva il talento del retaggio', () => {
    const s = maestro();
    s.esegui({ a: 'stirpe', livello: 1, nome: 'Human' });
    s.esegui({ a: 'retaggio', livello: 1, nome: 'Versatile Human' });
    s.esegui({ a: 'talento retaggio', livello: 1, nome: 'Toughness' });
    const dopo = s.esegui({ a: 'specializzazione', livello: 1, nome: 'Enigma' });
    expect(dopo.feats.map(f => getFeatById(f.featId)?.name).sort()).toEqual(['Bardic Lore', 'Toughness']);
    verificaRiapertura(dopo);
});

it('A5 sceglie Psychic lasciando vuota la chiave provvisoria incompatibile', () => {
    const s = new Sessione();
    const vuota = s.esegui({ a: 'nuovo', livello: 1, nome: 'Prova' });
    expect(vuota.abilityBoosts.class).toBe('str');
    const dopo = s.esegui({ a: 'classe', livello: 1, nome: 'Psychic' });
    expect(dopo.classId).toBe(getClassIdByName('Psychic'));
    expect(dopo.abilityBoosts.class).toBe('');
    verificaRiapertura(dopo);
});

it('sostituisce esplicitamente Arcana con Nature per la Mente', () => {
    const s = umano();
    s.esegui({ a: 'specializzazione', nome: 'Mastermind', livello: 1 });
    expect(s.esegui(scelta('Mastermind', 'mastermind', 'arcana')).mastermindSkill).toBe('arcana');
    const dopo = s.esegui(scelta('Mastermind', 'mastermind', 'nature'));
    expect(dopo.mastermindSkill).toBe('nature');
    verificaRiapertura(dopo);
});

it('sostituisce solo la risposta richiesta e rifiuta la perdita di una lingua salvata', () => {
    const s = umano();
    s.esegui({ a: 'specializzazione', nome: 'Mastermind', livello: 1 });
    s.esegui(scelta('Mastermind', 'mastermind', 'arcana'));
    const prima = s.esegui({ a: 'lingue', livello: 1 });
    expect(prima.chosenLanguages).toHaveLength(1);
    guasto(c => ({ ...c, chosenLanguages: [] }));
    expect(() => s.esegui(scelta('Mastermind', 'mastermind', 'nature'))).toThrow(/chosenLanguages/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('A2 sostituisce Dogslicer salvato con il flag storico weapon', () => {
    const s = umano();
    const nome = 'Unconventional Weaponry';
    s.esegui({ a: 'talento', livello: 1, posto: 'ancestry', nome });
    const prima = s.esegui(scelta(nome, 'arma', 'Dogslicer'));
    const indice = prima.feats.findIndex(f => getFeatById(f.featId)?.name === nome);
    const storico = { ...prima, feats: prima.feats.map((f, i) => i === indice
        ? { ...f, choices: ['Dogslicer'], choiceMap: { weapon: 'Dogslicer' } } : f) };
    vi.spyOn(s, 'personaggio', 'get').mockReturnValueOnce(storico);
    const dopo = s.esegui(scelta(nome, 'arma', 'Horsechopper'));
    expect(dopo.feats[indice].choices).toEqual(['Horsechopper']);
    expect(dopo.feats[indice].choiceMap).toEqual({ 'unconventional-weaponry_weapon_0': 'Horsechopper' });
    verificaRiapertura(dopo);
});

it('sostituisce la risposta nella casella del talento e nella mappa della stessa copia', () => {
    const s = umano();
    const nome = 'Unconventional Weaponry';
    s.esegui({ a: 'talento', livello: 1, posto: 'ancestry', nome });
    const prima = s.esegui(scelta(nome, 'arma', 'Dogslicer'));
    const indice = prima.feats.findIndex(f => getFeatById(f.featId)?.name === nome);
    // Il lettore riconosce anche le vecchie schede con il solo array o il flag senza prefisso.
    for (const risposta of [{ choices: ['Dogslicer'], choiceMap: undefined }, { choices: undefined, choiceMap: { weapon: 'Dogslicer' } }]) {
        const feats = prima.feats.map((f, i) => i === indice ? { ...f, ...risposta } : f);
        const migrato = prepareStoredCharacter({ ...prima, feats });
        expect(campiSalvati(migrato)).toEqual(campiSalvati(prima));
    }
    const [casella] = getFeatPlanChoices(prima, { language: 'en', t: k => en[k] || k, getName: e => e.name }, indice);
    const altra = casella.options.find(o => o.value !== casella.value)!;
    const dopo = s.esegui(scelta(nome, 'arma', altra.value));
    expect(dopo.feats[indice].choices).toContain(altra.value);
    expect(Object.values(dopo.feats[indice].choiceMap!)).toContain(altra.value);
    verificaRiapertura(dopo);
});

it('sostituisce la Dedizione del Truffatore Mistico quando cambia archetipo', () => {
    const s = umano();
    s.esegui({ ...iniziali, stirpe: ['dex', 'cha'] });
    s.esegui({ a: 'specializzazione', nome: 'Eldritch Trickster', livello: 1 });
    s.esegui(scelta('Eldritch Trickster', 'eldritchTrickster', 'Bard Dedication'));
    const dopo = s.esegui(scelta('Eldritch Trickster', 'eldritchTrickster', 'Sorcerer Dedication'));
    expect(dopo.eldritchTricksterArchetype).toBe('sorcerer');
    expect(dopo.feats.map(f => getFeatById(f.featId)?.name)).not.toContain('Bard Dedication');
    verificaRiapertura(dopo);
});

function truffatoreConStirpe(stirpe: string) {
    const s = umano();
    const nome = 'Sorcerer Dedication';
    s.esegui({ ...iniziali, stirpe: ['dex', 'cha'] });
    s.esegui({ a: 'specializzazione', nome: 'Eldritch Trickster', livello: 1 });
    s.esegui(scelta('Eldritch Trickster', 'eldritchTrickster', nome));
    s.esegui(scelta(nome, 'bloodline', stirpe));
    return s;
}

it('A1 accetta il cambio di stirpe e ritrova l’esemplare quando la casella torna attiva', () => {
    const s = truffatoreConStirpe('draconic');
    const nome = 'Sorcerer Dedication';
    const voce = (c: Character) => c.feats.find(f => getFeatById(f.featId)?.name === nome)!;
    s.esegui(scelta(nome, 'exemplar', 'primal'));
    const imperiale = s.esegui(scelta(nome, 'bloodline', 'imperial'));
    expect(getDedicationBloodlineKey(voce(imperiale))).toBe('imperial');
    expect(voce(riapri()).choiceMap?.draconicExemplar).toBe('primal');
    const ritorno = s.esegui(scelta(nome, 'bloodline', 'draconic'));
    expect(getDedicationExemplar(ritorno, voce(ritorno))).toBe('primal');
    verificaRiapertura(ritorno);
});

function verificaPerditaEsemplare(azione: 'cambio' | 'salva') {
    const s = truffatoreConStirpe('draconic');
    const nome = 'Sorcerer Dedication';
    s.esegui(scelta(nome, 'exemplar', 'primal'));
    const cambio = scelta(nome, 'bloodline', 'imperial');
    if (azione === 'salva') s.esegui(cambio);
    const prima = s.personaggio;
    guasto(c => ({ ...c, feats: c.feats.map(f => {
        if (getFeatById(f.featId)?.name !== nome || getDedicationBloodlineKey(f) !== 'imperial') return f;
        const choiceMap = { ...f.choiceMap };
        delete choiceMap.draconicExemplar;
        return { ...f, choiceMap };
    }) }));
    expect(() => s.esegui(azione === 'cambio' ? cambio : { a: 'salva', livello: 1 })).toThrow(/exemplar/);
    vi.restoreAllMocks();
    expect(s.personaggio).toBe(prima);
    verificaRiapertura(prima);
    expect(riapri().feats.find(f => getFeatById(f.featId)?.name === nome)?.choiceMap?.draconicExemplar).toBe('primal');
}

it('rifiuta la perdita dell’esemplare salvato al cambio di stirpe', () => {
    verificaPerditaEsemplare('cambio');
});

it('rifiuta la perdita dell’esemplare salvato al salvataggio successivo', () => {
    verificaPerditaEsemplare('salva');
});

it('rifiuta la stirpe nella posizione sbagliata anche se il lettore la ritrova', () => {
    const s = truffatoreConStirpe('imperial');
    const prima = s.personaggio;
    const spostata = { choices: ['', 'imperial'], choiceMap: undefined };
    expect(getDedicationBloodlineKey(spostata)).toBe('imperial');
    guasto(c => ({ ...c, feats: c.feats.map(f => getFeatById(f.featId)?.id === 'sorcerer-dedication'
        ? { ...f, ...spostata } : f) }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/bloodline/);
    vi.restoreAllMocks();
    expect(s.personaggio).toBe(prima);
    verificaRiapertura(prima);
});

it('R4 rifiuta una stirpe diversa fra array e mappa e ripristina la scheda', () => {
    const s = truffatoreConStirpe('imperial');
    const prima = s.personaggio;
    const i = prima.feats.findIndex(f => getFeatById(f.featId)?.id === 'sorcerer-dedication');
    expect(prima.feats[i].choiceMap?.['sorcerer-dedication_bloodline_0']).toBe('imperial');
    guasto(c => ({ ...c, feats: c.feats.map((f, j) => j === i ? { ...f, choices: ['angelic'] } : f) }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/incoerente.*bloodline/);
    vi.restoreAllMocks();
    expect(s.personaggio).toBe(prima);
    verificaRiapertura(prima);
});

it('rifiuta una risposta diversa fra array e mappa anche per una scelta ordinaria', () => {
    const s = umano();
    const nome = 'Unconventional Weaponry';
    s.esegui({ a: 'talento', livello: 1, posto: 'ancestry', nome });
    const prima = s.esegui(scelta(nome, 'arma', 'Dogslicer'));
    guasto(c => ({ ...c, feats: c.feats.map(f => getFeatById(f.featId)?.name === nome
        ? { ...f, choices: ['Horsechopper'] } : f) }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/incoerente.*weapon/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('sostituisce l’esemplare draconico anche se la casella e il dato hanno nomi diversi', () => {
    const s = truffatoreConStirpe('draconic');
    const nome = 'Sorcerer Dedication';
    const esemplare = (c: Character) => getDedicationExemplar(c, c.feats.find(f => getFeatById(f.featId)?.name === nome)!);
    expect(esemplare(s.esegui(scelta(nome, 'exemplar', 'arcane')))).toBe('arcane');
    const dopo = s.esegui(scelta(nome, 'exemplar', 'primal'));
    expect(esemplare(dopo)).toBe('primal');
    verificaRiapertura(dopo);
});

it('rifiuta Medicine al posto di Religion già al primo ricalcolo della sostituzione', () => {
    const s = umano();
    s.esegui({ a: 'livello', livello: 3 });
    const prima = s.esegui({ a: 'abilità', livello: 3, nome: 'nature', riservate: [] });
    expect(prima.skillIncreases?.[3]).toBe('Nature');
    guasto(c => c.skillIncreases?.[3] === 'Religion'
        ? { ...c, skillIncreases: { ...c.skillIncreases, 3: 'Medicine' } } : c);
    expect(() => s.esegui({ a: 'abilità', livello: 3, nome: 'religion', riservate: [] })).toThrow(/skillIncreases\.3=Religion/);
    vi.restoreAllMocks();
    expect(s.personaggio).toBe(prima);
    verificaRiapertura(prima);
});

it('sostituisce un aumento di abilità senza cambiare quello del livello precedente', () => {
    const s = umano();
    s.esegui({ a: 'livello', livello: 2 });
    s.esegui({ a: 'abilità', livello: 2, nome: 'arcana', riservate: [] });
    s.esegui({ a: 'livello', livello: 3 });
    s.esegui({ a: 'abilità', livello: 3, nome: 'nature', riservate: [] });
    const dopo = s.esegui({ a: 'abilità', livello: 3, nome: 'religion', riservate: [] });
    expect(dopo.skillIncreases).toMatchObject({ 2: 'Arcana', 3: 'Religion' });
    verificaRiapertura(dopo);
});

it('rifiuta la perdita di una risposta già confermata al ricalcolo successivo', () => {
    const s = umano();
    s.esegui({ a: 'specializzazione', nome: 'Mastermind', livello: 1 });
    s.esegui(scelta('Mastermind', 'mastermind', 'arcana'));
    const prima = riapri();
    guasto(c => ({ ...c, mastermindSkill: undefined }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/mastermindSkill/);
    vi.restoreAllMocks();
    expect(riapri()).toEqual(prima);
});

it('rileva una scrittura incompleta anche prima della riapertura', () => {
    const s = ladro();
    const prima = riapri();
    const salva = archivio.upsertCharacter;
    vi.spyOn(archivio, 'upsertCharacter').mockImplementationOnce(c => salva({ ...c, feats: [] }));
    expect(() => s.esegui({ a: 'talento', livello: 1, nome: 'Nimble Dodge', posto: 'class' }))
        .toThrow('salvataggio diverso dalla scheda');
    expect(riapri()).toEqual(prima);
});

it('non salva due formule se la terza viene rifiutata per rogue-22', () => {
    const { s, azione } = primaDellaScelta('Magical Crafting', 'rogue-22');
    const prima = riapri();
    const memoria = s.personaggio;
    const conferma = libro.confirmFormulaBookChoice;
    const scelte = vi.spyOn(libro, 'confirmFormulaBookChoice')
        .mockImplementationOnce(conferma).mockImplementationOnce(conferma).mockImplementationOnce(c => c);
    expect(() => s.esegui(azione)).toThrow(/formulas/);
    expect(scelte).toHaveBeenCalledTimes(3);
    expect(s.personaggio).toBe(memoria);
    expect(riapri()).toEqual(prima);
});

it('pretende anche le concessioni senza scelte del Maestro', () => {
    const p = pianoPilota('Bard').personaggi.find(x => x.sottoclasse === 'Maestro')!;
    const azioni = copione('Bard', p).filter(a => a.livello === 1);
    togliTalento('Lingering Composition');
    expect(() => esegui(azioni)).toThrow(/Lingering Composition/);
});

it('R3 rifiuta il concedente sbagliato alla prima selezione della musa', () => {
    const s = new Sessione();
    s.esegui({ a: 'nuovo', livello: 1, nome: 'Prova' });
    const prima = s.esegui({ a: 'classe', livello: 1, nome: 'Bard' });
    guasto(c => ({ ...c, feats: c.feats.map(f => ({ ...f, grantedBy: 'altra-fonte' })) }));
    expect(() => s.esegui({ a: 'specializzazione', livello: 1, nome: 'Maestro' })).toThrow(/Lingering Composition/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('R1 rifiuta la sovrascrittura se il piano mostra vuoto un addestramento già salvato', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.giaAddestrato?.fonte === 'Bard Dedication')!;
    const azioni = copione('Rogue', p);
    const s = new Sessione();
    const i = azioni.findIndex(a => a.a === 'sostituzioni');
    expect(i).toBeGreaterThan(0);
    for (const a of azioni.slice(0, i + 1)) s.esegui(a);
    const prima = s.personaggio;
    const leggi = pianoTalenti.getFeatPlanChoices;
    const risposte = leggi(prima, { language: 'en', t: k => en[k] || k, getName: e => e.name })
        .filter(b => b.id.includes('conditionalSkill_') && b.value);
    expect(risposte).toHaveLength(2);
    vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementationOnce((...args) =>
        leggi(...args).map(b => b.id === risposte[0].id ? { ...b, value: '' } : b));
    expect(() => s.esegui(azioni[i])).toThrow(/Bard Dedication.*(choices|choiceMap)/);
    verificaRiapertura(prima);
});

it('R3 rifiuta una sostituzione errata anche se mappa e array concordano e il grado è corretto', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.giaAddestrato?.fonte === 'Bard Dedication')!;
    const azioni = copione('Rogue', p);
    const s = new Sessione();
    const i = azioni.findIndex(a => a.a === 'sostituzioni');
    expect(i).toBeGreaterThan(0);
    for (const a of azioni.slice(0, i)) s.esegui(a);
    const prima = s.personaggio;
    guasto(c => ({ ...c, feats: c.feats.map(f => {
        const key = Object.keys(f.choiceMap ?? {}).find(k => k.includes('_conditionalSkill_'));
        if (!key) return f;
        const pos = Number(key.slice(key.lastIndexOf('_') + 1));
        const choices = [...f.choices!];
        choices[pos] = choices[pos] === 'medicine' ? 'nature' : 'medicine';
        return { ...f, choices, choiceMap: { ...f.choiceMap, [key]: choices[pos] } };
    }) }));
    expect(() => s.esegui(azioni[i])).toThrow(/choices|choiceMap/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('risolve i due addestramenti sostitutivi di Bard Dedication prima di completare le abilità', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.giaAddestrato?.fonte === 'Bard Dedication')!;
    const azioni = copione('Rogue', p);
    const c = primaDi(azioni, a => a.a === 'addestramento' && a.completa);
    const sostituzioni = getFeatPlanChoices(c, { language: 'en', t: k => en[k] || k, getName: e => e.name })
        .filter(b => b.id.includes('conditionalSkill_')).map(b => b.value.toLowerCase());
    expect(sostituzioni).toHaveLength(2);
    expect(new Set(sostituzioni.filter(Boolean)).size).toBe(2);
    for (const nome of sostituzioni) {
        expect(c.skills.find(s => s.name.toLowerCase() === nome)?.proficiency).toBe('trained');
    }
});

it('rogue-18 anticipa Società e lascia disponibile il passaggio a esperto al 3°', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.id === 'rogue-18')!;
    const s = new Sessione();
    for (const a of copione('Rogue', p)) {
        if (a.livello > 3) break;
        const c = s.esegui(a);
        if (a.a === 'addestramento' && a.completa) {
            expect(getSkillTrainingOffer(c).totalSlots).toBe(10);
            expect(c.manualSkillTraining).toHaveLength(10);
            expect(c.manualSkillTraining).toContain('Society');
            expect(c.manualSkillTraining).not.toContain('Arcana');
            expect(c.skills.find(x => x.name === 'Arcana')?.proficiency).toBe('trained');
            expect(c.skills.find(x => x.name === 'Medicine')?.proficiency).toBe('untrained');
        }
    }
    expect(s.personaggio.skillIncreases[2]).not.toBe('Society');
    expect(s.personaggio.skills.find(x => x.name === 'Society')?.proficiency).toBe('expert');
});

it('rogue-19 ritrova i trucchetti della prima Dedizione dopo Multitalented', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.id === 'rogue-19')!;
    const s = new Sessione();
    for (const a of copione('Rogue', p)) {
        if (a.livello > 9) break;
        s.esegui(a);
    }
    const c = verificaRiapertura(s.personaggio);
    const oracolo = getSpellPrintData(c).entries.find(e => e.id === 'oracle')!;
    expect(oracolo.cantrips.spells).toHaveLength(2);
    expect(oracolo.cantrips.spells.map(x => x.spell.name)).toContain('Approximate');
    const sc = c.spellcasting!;
    const perso = { ...sc, archetypeEntries: sc.archetypeEntries!.map(e => ({ ...e, knownSpells: [] })) };
    expect(campiSalvati({ ...c, spellcasting: perso })).not.toEqual(campiSalvati(c));
});

it('bard-01 riempie il posto di Deep Lore a ogni rango lanciabile', () => {
    const p = pianoPilota('Bard').personaggi.find(x => x.id === 'bard-01')!;
    const s = new Sessione();
    for (const a of copione('Bard', p)) {
        if (a.livello > 18) break;
        s.esegui(a);
    }
    const c = verificaRiapertura(s.personaggio);
    const ranghi = getSpellPrintData(c).entries.find(e => e.id === 'class')!.ranks;
    expect(ranghi.map(r => r.knownCount)).toEqual([5, 4, 4, 4, 4, 4, 4, 4, 4]);
    const extra = c.spellbook!.deepLore!.extraSpells;
    expect(Object.keys(extra)).toHaveLength(9);
    const sotto = s.esegui({ a: 'livello', livello: 17 });
    expect(sotto.spellbook?.deepLore?.extraSpells).toEqual(extra);
    expect(sotto.spellcasting!.knownSpells.filter(id => Object.values(extra).includes(id))).toEqual([]);
    const ritorno = s.esegui({ a: 'livello', livello: 18 });
    expect(ritorno.spellcasting?.knownSpells).toEqual(c.spellcasting?.knownSpells);
});

it('non assegna sostituzioni senza sovrapposizione a Bard Dedication', () => {
    const p = pianoPilota('Rogue').personaggi.find(x => x.id === 'rogue-09')!;
    expect(p.giaAddestrato).toBeNull();
    const azioni = copione('Rogue', p);
    const prima = primaDi(azioni, a => a.a === 'scelta' && a.scelta.flag === 'eldritchTrickster');
    for (const nome of ['Occultism', 'Performance']) {
        expect(prima.skills.find(s => s.name === nome)?.proficiency).toBe('untrained');
    }
    const dopo = primaDi(azioni, a => a.a === 'addestramento' && a.completa);
    const voce = dopo.feats.find(f => getFeatById(f.featId)?.name === 'Bard Dedication')!;
    expect(Object.keys(voce.choiceMap ?? {}).some(k => k.includes('conditionalSkill_'))).toBe(false);
});

it('non conta la casella umana al posto delle lingue di Multilingual', () => {
    const s = umano();
    s.esegui({ a: 'addestramento', livello: 1, nomi: ['society'], completa: false, riservate: [] });
    s.esegui({ a: 'talento', livello: 1, posto: 'skill', nome: 'Multilingual' });
    const vero = caselle.getChoiceSlots;
    vi.spyOn(caselle, 'getChoiceSlots').mockImplementation((...args) => vero(...args).slice(0, 1));
    expect(() => s.esegui(scelta('Multilingual', 'testo:lingua'))).toThrow(/lingue/);
    vi.restoreAllMocks();
    const pg = s.esegui(scelta('Multilingual', 'testo:lingua'));
    expect(pg.chosenLanguages).toHaveLength(3);
    for (const [livello, grado, numero] of [[2, 'expert', 3], [7, 'master', 4], [15, 'legendary', 5]] as const) {
        s.esegui({ a: 'livello', livello });
        s.esegui({ a: 'abilità', livello, nome: 'society', grado, riservate: [] });
        expect(s.esegui({ a: 'lingue', livello }).chosenLanguages).toHaveLength(numero);
    }
});

it('rileva una perdita di repertorio alla riapertura', () => {
    const c = maestro().esegui({ a: 'repertorio', livello: 1 });
    expect(c.spellcasting!.knownSpells.length).toBeGreaterThan(0);
    const vero = apertura.prepareStoredCharacter;
    vi.spyOn(apertura, 'prepareStoredCharacter').mockImplementation(x => vero({
        ...x, spellcasting: { ...x.spellcasting!, knownSpells: [] },
    }));
    expect(() => verificaRiapertura(c)).toThrow();
});

it('non accetta una lingua scelta ma assente dalla scheda dopo la conferma', () => {
    const s = umano();
    s.esegui({ a: 'lingue', livello: 1 });
    guasto(c => ({ ...c, languages: [] }));
    expect(() => s.esegui({ a: 'salva', livello: 1 })).toThrow(/lingue/);
});

it('pretende la risposta della Mente anche nel momento in cui viene scelta', () => {
    const s = ladro();
    s.esegui({ a: 'specializzazione', livello: 1, nome: 'Mastermind' });
    guasto(c => ({ ...c, mastermindSkill: undefined }));
    expect(() => s.esegui(scelta('Mastermind', 'mastermind', 'arcana'))).toThrow(/mastermind/);
});

it('usa un background senza scelte residue e con una concessione fissa', () => {
    const p = pianoPilota('Rogue').personaggi[0];
    const c = primaDi(copione('Rogue', p), a => a.a === 'specializzazione');
    expect(getCharacterActions(c, 'en').some(x => x.name === 'Final Spite')).toBe(true);
});

it('non ricostruisce manualmente una Dedizione imposta mancante', () => {
    const s = ladro();
    s.esegui({ a: 'specializzazione', nome: 'Avenger', livello: 1 });
    togliTalento('Avenger Dedication');
    // R3: la concessione è dovuta già al passaggio di livello, prima della scelta manuale.
    expect(() => s.esegui({ a: 'livello', livello: 2 })).toThrow(/concessione.*Avenger Dedication/);
    expect(s.personaggio.level).toBe(1);
});

it('riconosce arma e conserva la scelta di Unconventional Weaponry', () => {
    const s = umano();
    s.esegui({ a: 'talento', livello: 1, posto: 'ancestry', nome: 'Unconventional Weaponry' });
    const c = s.esegui(scelta('Unconventional Weaponry', 'arma', 'Dogslicer'));
    expect(c.feats.some(f => f.choices?.includes('Dogslicer'))).toBe(true);
});

it('sostituisce solo gli aumenti iniziali non più richiesti', () => {
    const s = umano();
    s.esegui(iniziali);
    expect(s.esegui({ ...iniziali, stirpe: ['dex', 'wis'] }).abilityBoosts.ancestry).toEqual(['dex', 'wis']);
});

it('non insegna di nuovo Soothe già concesso dalla Musa', () => {
    const s = maestro();
    expect(() => s.esegui({ a: 'incantesimo', livello: 1, nome: 'Soothe', rango: 1 })).toThrow(/Soothe/);
});

it('rifiuta tre Incantesimi Distintivi con il terzo rango scoperto', () => {
    const s = maestro();
    s.esegui({ a: 'livello', livello: 5 });
    const c = s.esegui({ a: 'repertorio', livello: 5 });
    const duplicato = c.spellcasting!.knownSpells.filter(id => getSpellByStoredId(id)?.rank === 1)[1];
    expect(duplicato).toBeTruthy();
    const vero = magie.toggleSignatureSpellOf;
    vi.spyOn(magie, 'toggleSignatureSpellOf').mockImplementation((pg, id) => {
        if (getSpellByStoredId(id)?.rank !== 3) return vero(pg, id);
        const sc = pg.spellcasting!;
        return { ...pg, spellcasting: { ...sc, signatureSpells: [...sc.signatureSpells!, duplicato] } };
    });
    expect(() => s.esegui({ a: 'firma', livello: 5, variante: 0 })).toThrow(/rango 3/);
});

it('usa il nome italiano del privilegio nei rifiuti', () => {
    const s = maestro();
    s.esegui({ a: 'livello', livello: 3 });
    expect(() => s.esegui({ a: 'firma', livello: 3, variante: 0 })).toThrow('[Incantesimo Distintivo]');
});

it('lascia invariata la lingua anche quando il libro rifiuta una formula', () => {
    const { s, azione } = primaDellaScelta('Graft Technician', 'rogue-05');
    localStorage.removeItem('pf2e-language');
    vi.spyOn(libro, 'getFormulaBookPage').mockReturnValue({ items: [], page: 1, pages: 1 });
    expect(() => s.esegui(azione)).toThrow(/formula 1/);
    expect(localStorage.getItem('pf2e-language')).toBeNull();
});

function zoofonia() {
    const azioni = copioni(pianoPilota('Bard')).find(lista => lista.some(a => a.a === 'talento' && a.nome === 'Chorus Companion'))!;
    const s = new Sessione();
    const i = azioni.findIndex(a => a.a === 'scelta' && a.scelta.flag === 'companionType');
    expect(i).toBeGreaterThan(0);
    for (const a of azioni.slice(0, i)) s.esegui(a);
    const rispondi = (variante: number) => s.esegui({
        a: 'scelta', livello: 2, copia: 0, riservati: [],
        scelta: { fonte: 'Beastmaster Dedication', flag: 'companionType', valore: null, variante },
    });
    return { s, rispondi };
}

it('R5 rifiuta due compagni per la stessa copia anche alla prima risposta', () => {
    const { s, rispondi } = zoofonia();
    const prima = s.personaggio;
    guasto(c => c.pets?.length ? { ...c, pets: [...c.pets, { ...c.pets[0], id: 'altro' }] } : c);
    expect(() => rispondi(0)).toThrow(/compagno/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
    expect(rispondi(1).pets).toHaveLength(1);
});

it('R5 rifiuta un compagno in più fuori dalla scelta e ripristina quello precedente', () => {
    const { s, rispondi } = zoofonia();
    const prima = rispondi(0);
    guasto(c => ({ ...c, pets: [...c.pets!, { ...c.pets![0], id: 'altro' }] }));
    expect(() => s.esegui({ a: 'salva', livello: 2 })).toThrow(/compagno/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('R5 rifiuta il cambio di ID alla seconda risposta sulla stessa copia', () => {
    const { rispondi } = zoofonia();
    const prima = rispondi(0);
    guasto(c => ({ ...c, pets: c.pets?.map(p => ({ ...p, id: 'sostituito' })) }));
    expect(() => rispondi(1)).toThrow(/compagno/);
    vi.restoreAllMocks();
    verificaRiapertura(prima);
});

it('R5 rifiuta la scomparsa del compagno fuori dalla scelta', () => {
    const { s, rispondi } = zoofonia();
    rispondi(0);
    guasto(c => ({ ...c, pets: [] }));
    expect(() => s.esegui({ a: 'salva', livello: 2 })).toThrow(/compagno/);
});

it('sostituisce il compagno di Zoofonia sulla stessa copia della Dedizione al 2°', () => {
    const { rispondi } = zoofonia();
    const tipi = (c: Character) => c.pets?.filter(isAnimalCompanionPet).map(p => p.data.companionType);
    const prima = rispondi(0);
    expect(tipi(prima)).toEqual(['wolf']);
    expect(prima.pets![0].name).toBe('Lupo');
    const dopo = rispondi(1);
    expect(dopo.pets![0].id).toBe(prima.pets![0].id);
    expect(tipi(dopo)).toEqual(['bear']);
    expect(dopo.pets![0].name).toBe('Orso');
    expect(tipi(riapri())).toEqual(['bear']);
});

it('sceglie due compagni di Zoofonia diversi e li ritrova maturi con Chorus Companion', () => {
    const tipi = new Set<string>();
    const via = ['Beastmaster Dedication', 'Mature Beastmaster Companion', 'Chorus Companion'];
    const bardi = copioni(pianoPilota('Bard')).filter(azioni => azioni.some(a => a.a === 'talento' && a.nome === via[2]));
    expect(bardi).toHaveLength(2);
    for (const azioni of bardi) {
        pulisci();
        const s = new Sessione();
        for (const a of azioni) {
            const c = s.esegui(a);
            if (a.a === 'scelta' && a.scelta.flag === 'companionType') {
                expect(c.level).toBe(2);
                const animali = c.pets?.filter(isAnimalCompanionPet) ?? [];
                expect(animali).toHaveLength(1);
                const { data } = animali[0];
                expect(resolveCompanionStage(c, data.stage, data)).toBe('young');
                tipi.add(data.companionType);
                verificaRiapertura(c);
            }
            if (a.a === 'talento' && a.nome === via[1]) {
                verificaRiapertura(c);
                const { data } = c.pets!.filter(isAnimalCompanionPet)[0];
                expect(c.level).toBe(4);
                expect(resolveCompanionStage(c, data.stage, data)).toBe('mature');
            }
            if (a.a === 'talento' && a.nome === via[2]) break;
        }
        const c = riapri();
        expect(c.level).toBe(12);
        const posti = c.feats.filter(f => f.slotType === 'class').map(f => [f.level, getFeatById(f.featId)?.name]);
        expect(posti).toEqual(expect.arrayContaining([[2, via[0]], [4, via[1]], [12, via[2]]]));
    }
    expect(tipi.size).toBe(2);
});

it('costruisce i personaggi del seme 1 e confronta ogni primo rifiuto con il registro', () => {
    const registro = caricaEccezioni();
    for (const classe of ['Rogue', 'Bard']) {
        const elenco = copioni(pianoPilota(classe));
        expect(elenco).toHaveLength(classe === 'Rogue' ? 37 : 20);
        const problemi: NonOfferta[] = [];
        for (const azioni of elenco) {
            pulisci();
            try {
                const c = esegui(azioni);
                expect(c.level).toBe(20);
                verificaRiapertura(c);
            } catch (e) {
                if (!(e instanceof NonOfferta)) throw e;
                problemi.push(e);
            }
        }
        const confronto = confrontaEccezioni(registro, 'sessione', classe === 'Rogue' ? 'rogue' : 'bard', problemi.map(e => e.rilievo));
        const nuovi = problemi.filter(e => confronto.nonDichiarati.includes(e.rilievo));
        expect.soft(confronto, [classe, ...nuovi.map(e => e.message)].join('\n')).toEqual({ nonDichiarati: [], superate: [] });
    }
});

it('registra gli ascoltatori anche nella finestra successiva', async () => {
    ladro();
    pulisci();
    await chiudiDom();
    dom = await builtinEnvironments['happy-dom'].setup(globalThis, {});
    const storage = await import('../../utils/characterStorage');
    const ascolta = vi.spyOn(window, 'addEventListener');
    storage.loadCharacters();
    expect(ascolta.mock.calls.map(([nome]) => nome)).toEqual(expect.arrayContaining(['pagehide', 'beforeunload']));
});
