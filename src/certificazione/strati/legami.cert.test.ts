// @vitest-environment node
/**
 * I guasti dei legami fra i talenti che la sola Sessione vede mentre costruisce i PG. Le altre prove di banco/sessione.cert.test.ts restano
 * fuori dal giro, che pretende un file intero; queste due stanno qui per girarci.
 */
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { getFeatById } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY, flushCharacterStorage } from '../../utils/characterStorage';
import * as pianoTalenti from '../../utils/featPlanChoices';
import * as concessioni from '../../utils/grantOwnership';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { copione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { campiSalvati, Sessione } from '../banco/sessione';

let dom: EnvironmentReturn;
let ladri: ReturnType<typeof pianifica>['personaggi'];
function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeAll(async () => {
    dom = await builtinEnvironments['happy-dom'].setup(globalThis, {});
    ladri = pianifica(inventario('Rogue'), 1).personaggi;
});
beforeEach(() => pulisci());
afterEach(() => {
    vi.restoreAllMocks();
    pulisci();
});
afterAll(async () => {
    await dom.teardown(globalThis);
    // listenersRegistered appartiene al modulo di storage e vale solo per la finestra appena chiusa
    vi.resetModules();
});

/** Il Ladro del piano, costruito fino al passo prima di rispondere alla casella di quel talento */
function primaDellaScelta(fonte: string, id?: string) {
    pulisci();
    const p = ladri.find(p => id ? p.id === id : p.scelte.some(s => s.fonte === fonte))!;
    const azioni = copione('Rogue', p);
    const i = azioni.findIndex(a => a.a === 'scelta' && a.scelta.fonte === fonte);
    expect(i).toBeGreaterThan(0);
    const s = new Sessione();
    for (const a of azioni.slice(0, i)) s.esegui(a);
    const indice = s.personaggio.feats.findIndex(f => getFeatById(f.featId)?.name === fonte);
    expect(indice).toBeGreaterThanOrEqual(0);
    return { s, indice, azione: azioni[i] };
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
    const c = s.esegui(azione);
    expect(c.feats.filter(eCraft).map(f => [f.level, getFeatById(f.grantedBy)?.id])).toEqual([[13, 'alchemist-dedication']]);
    // E così resta nel salvataggio riaperto
    expect(flushCharacterStorage().ok).toBe(true);
    const [salvato]: Character[] = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!);
    expect(campiSalvati(prepareStoredCharacter(salvato))).toEqual(campiSalvati(c));
});
