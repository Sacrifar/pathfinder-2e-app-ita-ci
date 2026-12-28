// @vitest-environment happy-dom
/**
 * Gli incontri preparati del GM e la loro copia di sicurezza, nell'app intera: si preme come il GM e si rilegge dopo una ricarica o da un altro
 * computer. Le funzioni pure stanno in `gmEncounterLibrary*.test.ts`; qui conta che un gesto non tocchi gli altri incontri e che
 * un'importazione fallita non cancelli niente. Di finto c'e' solo la rete, piu' il disco del computer (file salvato, file scelto, spazio finito).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reteCade } from '../contexts/accessoVeroTestUtils';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { rete } from '../services/firestoreFintoTestUtils';
import { GM_ENCOUNTER_LIBRARY_KEY, saveGMEncounters } from '../utils/gmEncounterLibrary';
import { GM_MONSTERS_KEY, saveGMMonsters } from '../utils/gmMonsterStorage';
import { altroBrowser, apriAltra, apriApp, assesta, chiudiPagina, preparaPagina, premi, pulsante, riapri, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import { apreCreature, apreIlGiocatore, apreIlGm, CODICE, leggeUnGiocatore, ORCO, preparaTavolo, riga, siede, tabella } from './tavoloVeroTestUtils';

vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));

const FABBRO: GMMonster = { ...createGMMonster(), id: 'fabbro', name: 'Fabbro', level: 2, hp: 12, ac: 14, isNpc: true, updatedAt: 5 };
const testo = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
const voci = () => tutti('.gm-enclib-list > li');
const nomi = () => voci().map(v => testo(uno('.gm-enclib-name', v)));
/** La `n`-esima voce con questo nome. */
function voce(nome: string, n = 0): HTMLElement {
    const trovata = voci().filter(v => v.querySelector('.gm-enclib-name')?.textContent === nome)[n];
    if (!trovata) throw new Error(`L'incontro «${nome}» non c'e'`);
    return trovata;
}
/** Che cosa contiene un incontro, come si legge nell'elenco. */
const contenuto = (nome: string, n = 0) => tutti('.gm-enclib-main .gm-enclib-details, .gm-enclib-lines > li, p', voce(nome, n)).map(testo);
const avvisi = () => tutti('.gm-enclib [role=alert]').map(testo);
const editor = () => uno('.gm-enclib-editor');
const campo = (etichetta: string) => {
    const trovato = tutti('label', editor()).find(l => testo(l).startsWith(etichetta))?.querySelector<HTMLInputElement>('input, select, textarea');
    if (!trovato) throw new Error(`Nessun campo «${etichetta}»`);
    return trovato;
};
async function scriviAppunti(valore: string) {
    const area = campo('Appunti') as unknown as HTMLTextAreaElement;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(area, valore);
        area.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
async function mette(mostro: string, quanti: string, nota = '') {
    await scrivi(campo('Creatura del bestiario'), mostro);
    await scrivi(campo('Quante'), quanti);
    if (nota) await scrivi(campo('Nota'), nota);
    await premi(pulsante('Aggiungi creatura', editor()));
}
async function pericolo(nome: string, livello: string, complesso = false) {
    await scrivi(campo('Livello del pericolo'), livello);
    await scrivi(campo('Tipo'), complesso ? 'complex' : 'simple');
    await scrivi(campo('Nome (facoltativo)'), nome);
    await premi(pulsante('Aggiungi pericolo', editor()));
}
const salva = () => premi(pulsante('Salva', editor()));
/** Un incontro con questi Orchi e basta. */
async function prepara(nome: string, orchi = '1') {
    await premi(pulsante('Nuovo incontro'));
    await scrivi(campo('Nome dell\'incontro'), nome);
    await mette('orco', orchi);
    await salva();
}
const apreIncontri = () => premi('#gm-tab-encounters');
const ricarica = async () => { await riapri(); await apreIncontri(); };

/** Il GM apre gli incontri con l'Orco e il Fabbro nel bestiario. */
async function ilGm(mostri = [ORCO, FABBRO]) {
    await apreIlGm();
    saveGMMonsters(mostri);
    await ricarica();
}

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    preparaTavolo();
    siede('io', 'Valeros');
});
afterEach(chiudiPagina);

/** L'altra via per gli incontri: il bestiario, che si apre anche senza sessione e senza accesso. */
async function apreDalBestiario() {
    await apriAltra('/gm/monsters?tab=combat');
    await apreIncontri();
}
const AGGUATO = ['3 creature · 1 pericolo', '2× Orco · Livello 0 · di guardia', '1× Fabbro · Livello 2', 'Pericoli: Fossa (Livello 3, Complesso)', 'Il ponte crolla al terzo round.'];
async function preparaAgguato() {
    await premi(pulsante('Nuovo incontro'));
    await scrivi(campo('Nome dell\'incontro'), 'Agguato');
    await mette('orco', '2', 'di guardia');
    await mette('fabbro', '1');
    await pericolo('Fossa', '3', true);
    await scriviAppunti('Il ponte crolla al terzo round.');
    await salva();
}

describe('preparare gli incontri', () => {
    beforeEach(() => ilGm());

    it('un incontro nuovo si ritrova intero dopo la ricarica e da un altro computer', async () => {
        await premi(pulsante('Nuovo incontro'));
        await salva();
        expect(testo(editor())).toContain('Scrivi un nome per l\'incontro.');
        await premi(pulsante('Annulla', editor()));
        expect(voci()).toEqual([]);
        await preparaAgguato();
        const atteso = () => {
            expect(nomi()).toEqual(['Agguato']);
            expect(contenuto('Agguato')).toEqual(AGGUATO);
        };
        atteso();
        // Sale nel cloud da solo dopo mezzo secondo, senza che il GM ricarichi: un altro computer lo riceve
        await act(async () => { await new Promise(r => setTimeout(r, 600)); });
        await assesta();
        await apreIlGm();
        await apreIncontri();
        atteso();
        await ricarica();
        atteso();
    });

    it('un incontro appena salvato resta su questo computer anche ricaricando subito e senza rete', async () => {
        await preparaAgguato();
        await reteCade();
        await ricarica();
        expect(contenuto('Agguato')).toEqual(AGGUATO);
    });

    it('una quantita\' o un livello impossibili non entrano e lo dicono', async () => {
        await premi(pulsante('Nuovo incontro'));
        await scrivi(campo('Creatura del bestiario'), 'orco');
        for (const quanti of ['21', '0', '2.5', '']) {
            await scrivi(campo('Quante'), quanti);
            expect(pulsante('Aggiungi creatura', editor()).disabled).toBe(true);
            expect(testo(editor())).toContain('Scrivi un numero intero da 1 a 20.');
        }
        await pericolo('Fossa', '99');
        expect(tutti('[role=alert]', editor()).length).toBeGreaterThan(1);
        await mette('orco', '20');
        await scrivi(campo('Nome dell\'incontro'), 'Orda');
        // La Fossa rifiutata e' ancora scritta nei campi: «Salva» chiede prima di lasciarla fuori
        const chiede = vi.fn(() => true);
        vi.stubGlobal('confirm', chiede);
        await salva();
        expect(chiede.mock.calls).toEqual([['Non hai aggiunto «Fossa». Vuoi salvare l’incontro senza questo pericolo?']]);
        expect(contenuto('Orda')).toEqual(['20 creature · 0 pericoli', '20× Orco · Livello 0']);
    });

    it('«Modifica» cambia solo quell\'incontro, anche con un omonimo; «Annulla» non cambia niente', async () => {
        await prepara('Agguato', '1');
        await prepara('Agguato', '5');
        await premi(pulsante('Modifica', voce('Agguato', 1)));
        await mette('fabbro', '3');
        await premi(pulsante('Annulla', editor()));
        expect(contenuto('Agguato', 1)).toEqual(['5 creature · 0 pericoli', '5× Orco · Livello 0']);
        await premi(pulsante('Modifica', voce('Agguato', 1)));
        await mette('fabbro', '3');
        await premi(pulsante('Togli: Orco', editor()));
        await scrivi(campo('Nome dell\'incontro'), 'Fucina');
        await salva();
        await ricarica();
        expect(nomi()).toEqual(['Agguato', 'Fucina']);
        expect(contenuto('Agguato')).toEqual(['1 creatura · 0 pericoli', '1× Orco · Livello 0']);
        expect(contenuto('Fucina')).toEqual(['3 creature · 0 pericoli', '3× Fabbro · Livello 2']);
    });

    it('la copia nasce uguale accanto all\'originale, e cambiarla non lo tocca', async () => {
        await preparaAgguato();
        await prepara('Ultimo');
        await premi(pulsante('Duplica', voce('Agguato')));
        expect(nomi()).toEqual(['Agguato', 'Agguato (copia)', 'Ultimo']);
        expect(contenuto('Agguato (copia)')).toEqual(AGGUATO);
        await premi(pulsante('Modifica', voce('Agguato (copia)')));
        await premi(pulsante('Togli: Orco', editor()));
        await scriviAppunti('');
        await salva();
        await ricarica();
        expect(contenuto('Agguato')).toEqual(AGGUATO);
        expect(contenuto('Agguato (copia)')).toEqual(['1 creatura · 1 pericolo', '1× Fabbro · Livello 2', 'Pericoli: Fossa (Livello 3, Complesso)']);
    });

    it('«Duplica» copia la voce scelta tra due con lo stesso nome, e la mette accanto a lei', async () => {
        await prepara('Agguato', '1');
        await prepara('Agguato', '5');
        await prepara('Ultimo', '9');
        await premi(pulsante('Duplica', voce('Agguato', 1)));
        await ricarica();
        expect(nomi()).toEqual(['Agguato', 'Agguato', 'Agguato (copia)', 'Ultimo']);
        expect(voci().map(v => testo(uno('.gm-enclib-lines > li', v)))).toEqual(['1', '5', '5', '9'].map(n => `${n}× Orco · Livello 0`));
    });

    it('«Rinomina» ed «Elimina» toccano solo la voce scelta tra due con lo stesso nome', async () => {
        await prepara('Agguato', '1');
        await prepara('Agguato', '5');
        await prepara('Agguato', '9');
        const modulo = () => uno('.gm-enclib-rename');
        await premi(pulsante('Rinomina', voce('Agguato', 1)));
        await scrivi(uno<HTMLInputElement>('input', modulo()), '  ');
        expect(pulsante('Salva', modulo()).disabled).toBe(true);
        await scrivi(uno<HTMLInputElement>('input', modulo()), 'Imboscata');
        await premi(pulsante('Salva', modulo()));
        expect(nomi()).toEqual(['Agguato', 'Imboscata', 'Agguato']);
        // La ricarica li manda tutti e tre nel cloud: quello eliminato non deve tornare da li'
        await ricarica();
        await premi(pulsante('Elimina', voce('Agguato', 1)));
        expect(testo(uno('[role=alertdialog]'))).toContain('Eliminare «Agguato»? Non si può annullare.');
        await premi(pulsante('Annulla', uno('[role=alertdialog]')));
        expect(nomi()).toHaveLength(3);
        await premi(pulsante('Elimina', voce('Agguato', 1)));
        await premi(pulsante('Elimina', uno('[role=alertdialog]')));
        await ricarica();
        expect(nomi()).toEqual(['Agguato', 'Imboscata']);
        expect([contenuto('Agguato')[1], contenuto('Imboscata')[1]]).toEqual(['1× Orco · Livello 0', '5× Orco · Livello 0']);
        // Neppure un altro computer lo rivede
        await apreIlGm();
        await apreIncontri();
        expect(nomi()).toEqual(['Agguato', 'Imboscata']);
    });

    it('con lo spazio finito lo dice e tiene gli incontri di prima; liberato lo spazio, riprovare basta', async () => {
        await prepara('Agguato');
        const libera = spazioFinitoPer(GM_ENCOUNTER_LIBRARY_KEY);
        const errore = 'Impossibile salvare gli incontri su questo dispositivo. Libera spazio e riprova.';
        await premi(pulsante('Duplica', voce('Agguato')));
        expect([nomi(), avvisi()]).toEqual([['Agguato'], [errore]]);
        await premi(pulsante('Elimina', voce('Agguato')));
        await premi(pulsante('Elimina', uno('[role=alertdialog]')));
        await premi(pulsante('Annulla', uno('[role=alertdialog]')));
        expect(nomi()).toEqual(['Agguato']);
        // Quello che il GM sta scrivendo non si perde
        await premi(pulsante('Nuovo incontro'));
        await scrivi(campo('Nome dell\'incontro'), 'Fucina');
        await mette('fabbro', '2');
        await salva();
        expect([campo('Nome dell\'incontro').value, avvisi()]).toEqual(['Fucina', [errore]]);
        libera();
        await salva();
        expect(avvisi()).toEqual([]);
        await ricarica();
        expect(nomi()).toEqual(['Agguato', 'Fucina']);
    });
});

/** Il browser rifiuta di scrivere questa chiave, finche' non si chiama la funzione che torna. */
function spazioFinitoPer(...chiavi: string[]) {
    const vera = localStorage.setItem.bind(localStorage);
    let pieno = true;
    vi.spyOn(localStorage, 'setItem').mockImplementation((chiave: string, valore: string) => {
        if (pieno && chiavi.includes(chiave)) throw new DOMException('pieno', 'QuotaExceededError');
        vera(chiave, valore);
    });
    return () => { pieno = false; };
}

describe('avviare un incontro', () => {
    beforeEach(() => ilGm());
    const avvia = (nome: string, n = 0) => premi(pulsante('Avvia nella sessione', voce(nome, n)));
    const pericoli = () => tutti('.gm-encounter-hazard-name').map(testo);

    it('seguiti 2: commento privato su entrambe le copie, assente sul Fabbro', async () => {
        await preparaAgguato();
        await avvia('Agguato');
        for (const nome of ['Orco 1', 'Orco 2', 'Fabbro']) {
            await premi(uno('.gm-row-toggle', riga(nome)));
            expect.soft(uno<HTMLInputElement>('.gm-stats-note input', riga(nome)).value).toBe(nome === 'Fabbro' ? '' : 'di guardia');
        }
        expect(await leggeUnGiocatore('io')).not.toContain('di guardia');
    });

    it('porta al tavolo le creature numerate coi loro PF e i pericoli; un secondo avvio continua i numeri', async () => {
        await preparaAgguato();
        await avvia('Agguato');
        // Il pannello torna sulla tabella
        expect(uno('#gm-tabpanel-session').hidden).toBe(false);
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Fabbro 0', 'Valeros 0']);
        expect(tutti('.gm-hp-bar [aria-label]').map(testo)).toEqual(['30/30', '30/30', '12/12']);
        expect(pericoli()).toEqual(['Fossa']);
        await apreIncontri();
        expect(testo(uno('.gm-enclib-report'))).toBe('«Agguato» avviato: 3 creature aggiunte alla tabella, 1 pericolo caricato.');
        await avvia('Agguato');
        // A pari iniziativa viene prima chi ha piu' Destrezza: gli Orchi, poi i Fabbri
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Orco 3 0', 'Orco 4 0', 'Fabbro 1 0', 'Fabbro 2 0', 'Valeros 0']);
        expect(pericoli()).toEqual(['Fossa', 'Fossa']);
        // L'incontro preparato resta com'era
        await ricarica();
        expect(contenuto('Agguato')).toEqual(AGGUATO);
        // Le note e i pericoli sono del GM
        expect(await leggeUnGiocatore('io')).not.toMatch(/guardia|ponte|Fossa/);
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toHaveLength(7);
        expect(uno('.gm-npc-tag', riga('Fabbro 1')).textContent).toBe('PNG');
    });

    it('fra tre incontri, due con lo stesso nome, parte quello scelto', async () => {
        await prepara('Fucina', '7');
        await prepara('Agguato', '1');
        await prepara('Agguato', '3');
        await avvia('Agguato', 1);
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Orco 3 0', 'Valeros 0']);
        await apreIncontri();
        await avvia('Agguato', 0);
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Orco 3 0', 'Orco 4 0', 'Valeros 0']);
    });

    it('una creatura tolta dal bestiario si segnala prima e dopo l\'avvio, e le altre entrano', async () => {
        await preparaAgguato();
        vi.stubGlobal('confirm', () => true);
        await apriAltra('/gm/monsters?tab=editor');
        await premi(pulsante('Orco · Livello 0'));
        await premi(pulsante('Elimina mostro'));
        await apriAltra('/join');
        await apreIncontri();
        expect(contenuto('Agguato')[1]).toBe('2× Orco · Livello 0 · di guardia (non più nel bestiario)');
        expect(contenuto('Agguato')[2]).toBe('1× Fabbro · Livello 2');
        await avvia('Agguato');
        expect(tabella()).toEqual(['Fabbro 0', 'Valeros 0']);
        await apreIncontri();
        expect(testo(uno('.gm-enclib-report'))).toBe('«Agguato» avviato: 1 creatura aggiunta alla tabella, 1 pericolo caricato.Non aggiunte perché non sono più nel bestiario: 2× Orco');
        // L'incontro non perde la riga, neppure dopo la ricarica
        await ricarica();
        expect(contenuto('Agguato')[1]).toBe('2× Orco · Livello 0 · di guardia (non più nel bestiario)');
    });

    it('rifiutato dal server non porta niente al tavolo, lo dice, e riprovando entra una volta sola', async () => {
        await preparaAgguato();
        rete.rifiuta('update', CODICE);
        rete.rifiuta('transazione', CODICE);
        await avvia('Agguato');
        expect(avvisi()).toEqual(['Non è stato possibile avviare l\'incontro: nessuna creatura e nessun pericolo sono stati aggiunti. Riprova.']);
        expect([tabella(), pericoli()]).toEqual([['Valeros 0'], []]);
        rete.accetta();
        await avvia('Agguato');
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Fabbro 0', 'Valeros 0']);
        expect(pericoli()).toEqual(['Fossa']);
    });

    it('senza una sessione aperta l\'avvio e\' spento, e preparare si puo\' lo stesso', async () => {
        await premi(pulsante('Esci (resta aperta)'));
        await apreDalBestiario();
        await prepara('Agguato', '2');
        expect(pulsante('Avvia nella sessione', voce('Agguato')).disabled).toBe(true);
        expect(testoPagina()).toContain('Per avviare un incontro apri prima una sessione nella scheda Sessione.');
        expect(contenuto('Agguato')).toEqual(['2 creature · 0 pericoli', '2× Orco · Livello 0']);
    });
});

describe('copia di sicurezza', () => {
    /** Preme «Esporta su file» e restituisce il file salvato. */
    async function esporta(): Promise<{ nome: string; testo: string }> {
        let blob: Blob | undefined;
        let nome = '';
        vi.spyOn(URL, 'createObjectURL').mockImplementation(b => { blob = b as Blob; return 'blob:prova'; });
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
        const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { nome = this.download; });
        await premi(pulsante('Esporta su file'));
        clic.mockRestore();
        return { nome, testo: await blob!.text() };
    }
    async function sceglie(contenutoFile: string) {
        const scelta = uno<HTMLInputElement>('.gm-enclib-backup input[type=file]');
        Object.defineProperty(scelta, 'files', { configurable: true, value: [new File([contenutoFile], 'copia.json', { type: 'application/json' })] });
        await act(async () => { scelta.dispatchEvent(new Event('change', { bubbles: true })); });
        await assesta();
    }
    const anteprima = () => tutti('.gm-enclib-preview .gm-enclib-lines li').map(testo);
    const esito = () => testo(uno('.gm-enclib-backup [role=status]'));
    /** Le creature che «+ Creatura» propone, con il loro livello. */
    const bestiario = async () => {
        await premi('#gm-tab-session');
        await apreCreature();
        const lette = tutti('.gm-add-creature-name').map(n => testo(uno('strong', n)) + ' ' + testo(uno('.gm-add-creature-level', n)));
        await premi(pulsante('Chiudi', uno('#gm-add-creature-panel')));
        await apreIncontri();
        return lette;
    };
    /** Un altro computer, senza accesso: niente arriva dal cloud, solo il file. */
    const altroGm = async () => {
        await altroBrowser();
        await apriApp('/gm/monsters?tab=combat');
        await apreIncontri();
    };

    it('il file esportato riporta tutto su un computer vuoto, e reimportarlo dove tutto c\'e\' gia\' non cambia niente', async () => {
        await ilGm();
        await preparaAgguato();
        await prepara('Orda', '20');
        const file = await esporta();
        expect(file.nome).toMatch(/^pf2e-gm-library-\d{4}-\d\d-\d\d\.json$/);
        await sceglie(file.testo);
        expect(anteprima()).toEqual(['Creature · nuove: 0 · diverse dalle tue: 0 · già identiche: 2', 'Incontri · nuovi: 0 · diversi dai tuoi: 0 · già identici: 2']);
        expect(testo(uno('.gm-enclib-preview'))).toContain('Niente da importare');
        expect(tutti('.gm-enclib-preview button').map(testo)).toEqual(['Annulla']);

        await altroGm();
        expect(voci()).toEqual([]);
        await sceglie(file.testo);
        expect(anteprima()).toEqual(['Creature · nuove: 2 · diverse dalle tue: 0 · già identiche: 0', 'Incontri · nuovi: 2 · diversi dai tuoi: 0 · già identici: 0']);
        // Fino alla conferma non entra niente
        expect(voci()).toEqual([]);
        await premi(pulsante('Importa solo i nuovi (4)'));
        expect(esito()).toBe('Importazione fatta · nuovi: 4 · sovrascritti: 0');
        await ricarica();
        expect(nomi()).toEqual(['Agguato', 'Orda']);
        // Le creature sono arrivate davvero: nessuna riga «non piu' nel bestiario»
        expect(contenuto('Agguato')).toEqual(AGGUATO);
    });

    describe('su una libreria che ha gia\' cambiato quelle voci', () => {
        let file = '';
        beforeEach(async () => {
            await ilGm();
            await prepara('Agguato', '2');
            await prepara('Orda', '20');
            file = (await esporta()).testo;
            // Dopo la copia: Agguato e l'Orco cambiano, Orda sparisce, ne nasce uno nuovo
            await premi(pulsante('Modifica', voce('Agguato')));
            await mette('fabbro', '4');
            await salva();
            await premi(pulsante('Elimina', voce('Orda')));
            await premi(pulsante('Elimina', uno('[role=alertdialog]')));
            await prepara('Solo mio', '7');
            saveGMMonsters([{ ...ORCO, level: 9, updatedAt: 6 }, FABBRO, { ...ORCO, id: 'mio', name: 'Ragno', updatedAt: 6 }]);
            await ricarica();
            await sceglie(file);
        });
        const mio = ['6 creature · 0 pericoli', '2× Orco · Livello 0', '4× Fabbro · Livello 2'];

        it('l\'anteprima conta nuovi e diversi, e «Annulla» non importa niente', async () => {
            expect(anteprima()).toEqual(['Creature · nuove: 0 · diverse dalle tue: 1 · già identiche: 1', 'Incontri · nuovi: 1 · diversi dai tuoi: 1 · già identici: 0']);
            expect(testo(uno('.gm-enclib-preview'))).toContain('contenuto diverso: 2. Sovrascrivendo, la tua copia viene sostituita.');
            await premi(pulsante('Annulla', uno('.gm-enclib-preview')));
            await ricarica();
            expect(nomi()).toEqual(['Agguato', 'Solo mio']);
            expect(contenuto('Agguato')).toEqual(mio);
        });

        it('«Importa solo i nuovi» riporta quello che manca e lascia le mie modifiche', async () => {
            await premi(pulsante('Importa solo i nuovi (1)'));
            expect(esito()).toBe('Importazione fatta · nuovi: 1 · sovrascritti: 0');
            await ricarica();
            expect(nomi()).toEqual(['Agguato', 'Solo mio', 'Orda']);
            expect(contenuto('Agguato')).toEqual(mio);
            expect((await bestiario()).sort()).toEqual(['Fabbro (Livello 2)', 'Orco (Livello 9)', 'Ragno (Livello 0)']);
        });

        it('«Importa e sovrascrivi» rimette le voci del file, e quello che nel file non c\'e\' resta', async () => {
            await premi(pulsante('Importa e sovrascrivi i diversi (2)'));
            expect(esito()).toBe('Importazione fatta · nuovi: 1 · sovrascritti: 2');
            await ricarica();
            expect(nomi()).toEqual(['Agguato', 'Solo mio', 'Orda']);
            expect(contenuto('Agguato')).toEqual(['2 creature · 0 pericoli', '2× Orco · Livello 0']);
            expect((await bestiario()).sort()).toEqual(['Fabbro (Livello 2)', 'Orco (Livello 0)', 'Ragno (Livello 0)']);
            // Il computer di casa riceve la versione importata, non rimanda quella vecchia
            await apreIlGm();
            await apreIncontri();
            expect(contenuto('Agguato')).toEqual(['2 creature · 0 pericoli', '2× Orco · Livello 0']);
        });

        it('se il bestiario non si puo\' salvare non entra niente, lo dice, e si puo\' riprovare', async () => {
            const libera = spazioFinitoPer(GM_MONSTERS_KEY);
            await premi(pulsante('Importa e sovrascrivi i diversi (2)'));
            expect(testo(uno('.gm-enclib-backup [role=alert]'))).toBe('Impossibile salvare su questo dispositivo. Libera spazio e riprova.');
            expect(nomi()).toEqual(['Agguato', 'Solo mio']);
            expect(contenuto('Agguato')).toEqual(mio);
            expect((await bestiario()).sort()).toEqual(['Fabbro (Livello 2)', 'Orco (Livello 9)', 'Ragno (Livello 0)']);
            libera();
            await premi(pulsante('Importa e sovrascrivi i diversi (2)'));
            expect(nomi()).toEqual(['Agguato', 'Solo mio', 'Orda']);
        });
    });

    it.each([
        ['tagliato a meta\'', () => '{"kind":"pf2e-gm-library","version":1,"monsters":[{"id":', 'non è un JSON valido'],
        ['di un\'altra app', () => '{"characters":[]}', 'non è una copia fatta da quest\'app'],
        ['di una versione futura', () => JSON.stringify({ kind: 'pf2e-gm-library', version: 2, monsters: [ORCO], encounters: [] }), 'da una versione più recente dell\'app'],
        ['senza niente di leggibile', () => JSON.stringify({ kind: 'pf2e-gm-library', version: 1, monsters: [{ id: 'x' }], encounters: [null] }), 'non contiene creature o incontri utilizzabili'],
    ])('un file %s si rifiuta dicendo perche\', e la libreria resta com\'era', async (_caso, file, motivo) => {
        await ilGm();
        await preparaAgguato();
        await sceglie(file());
        const avviso = testo(uno('.gm-enclib-backup [role=alert]'));
        expect(avviso).toContain(motivo);
        expect(avviso).toContain('Non è stato importato nulla.');
        expect(tutti('.gm-enclib-preview')).toEqual([]);
        await ricarica();
        expect(contenuto('Agguato')).toEqual(AGGUATO);
        expect((await bestiario()).sort()).toEqual(['Fabbro (Livello 2)', 'Orco (Livello 0)']);
    });

    it('a 200 incontri non se ne aggiungono altri, neppure dal file: lo dice prima e dopo, e i 200 restano', async () => {
        await altroGm();
        const incontro = (n: number, da = 'Mio') => ({ id: `${da}-${n}`, name: `${da} ${n}`, creatures: [], hazards: [], createdAt: 1, updatedAt: 1 });
        saveGMEncounters(Array.from({ length: 199 }, (_, n) => incontro(n)));
        await ricarica();
        await sceglie(JSON.stringify({ kind: 'pf2e-gm-library', version: 1, monsters: [], encounters: [incontro(1, 'File'), incontro(2, 'File'), incontro(3, 'File')] }));
        expect(testo(uno('.gm-enclib-preview'))).toContain('2 incontri del file non entrano: la libreria ne tiene al massimo 200.');
        await premi(pulsante('Importa solo i nuovi (3)'));
        expect(esito()).toBe('Importazione fatta · nuovi: 1 · sovrascritti: 02 incontri non sono stati importati: la libreria ne tiene al massimo 200.');
        for (const gesto of [pulsante('Nuovo incontro'), pulsante('Duplica', voce('Mio 0'))]) {
            await premi(gesto);
            expect(avvisi()).toContain('La libreria tiene al massimo 200 incontri. Eliminane uno prima di aggiungerne un altro.');
        }
        expect(tutti('.gm-enclib-editor')).toEqual([]);
        await ricarica();
        expect(nomi()).toEqual([...Array.from({ length: 199 }, (_, n) => `Mio ${n}`), 'File 1']);
    });

    it('da un file con voci rovinate entrano quelle buone, e le altre si contano', async () => {
        await ilGm();
        const buono = { id: 'nuovo', name: 'Dal file', creatures: [{ monsterId: 'orco', name: 'Orco', count: 3 }, { count: 2 }], hazards: [], createdAt: 1, updatedAt: 1 };
        await sceglie(JSON.stringify({ kind: 'pf2e-gm-library', version: 1, monsters: [{ ...ORCO, id: 'troll', name: 'Troll', level: 5 }, { id: 'rotto', name: 'Rotto' }], encounters: [buono, { id: 'senza-nome' }] }));
        expect(testo(uno('.gm-enclib-preview'))).toContain('2 voci rovinate nel file sono state saltate.');
        await premi(pulsante('Importa solo i nuovi (2)'));
        await ricarica();
        expect(nomi()).toEqual(['Dal file']);
        expect(contenuto('Dal file')).toEqual(['3 creature · 0 pericoli', '3× Orco']);
        expect((await bestiario()).sort()).toEqual(['Fabbro (Livello 2)', 'Orco (Livello 0)', 'Troll (Livello 5)']);
    });
});
