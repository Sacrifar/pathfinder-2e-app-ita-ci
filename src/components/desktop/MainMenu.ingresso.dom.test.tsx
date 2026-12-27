// @vitest-environment happy-dom
/**
 * Il menu della scheda nell'app intera (zona 4b): entrare al tavolo con il codice e importare un personaggio, da file o dal testo incollato.
 * Si premono le voci del menu e si legge quello che vede chi gioca; di finto c'e' solo la rete, con le regole vere.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
// Senza scheda grafica i dadi 3D non partono
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));

import { accedi, collegato, nelBrowser, reteCade, reteTorna } from '../../contexts/accessoVeroTestUtils';
import { getGear } from '../../data/pf2e-loader';
import { talento } from '../../pages/personaggioTestUtils';
import {
    altroBrowser, apriAltra, apriApp, assesta, chiudiPagina, guerriero, monete, premi, preparaPagina, pulsante, riapri, scadono, scheda, scrivi, testoPagina, tutti, uno,
} from '../../pages/schedaVeraTestUtils';
import { apreIlGm, CODICE, preparaTavolo, siede, tabella, TAVOLO } from '../../pages/tavoloVeroTestUtils';
import { rete } from '../../services/firestoreFintoTestUtils';
import { activeSession } from '../../services/gmSession';
import type { Character } from '../../types/character';
import { loadCharacters, upsertCharacter } from '../../utils/characterStorage';
import { buildGearEquipmentItem } from '../../utils/sheetCharacterActions';
import { _resetSafeStorageForTests } from '../../utils/safeStorage';

const NIENTE = 'Operazione fallita.';
let avvisi: string[];

beforeEach(() => {
    _resetSafeStorageForTests();
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    avvisi = [];
    vi.stubGlobal('alert', (testo: string) => { avvisi.push(testo); });
});
afterEach(async () => {
    await chiudiPagina();
    _resetSafeStorageForTests();
});

const VALEROS = () => guerriero({ id: 'pg-io', name: 'Valeros', level: 3, notes: 'Teme i ragni' } as Partial<Character>);
const menu = () => premi('.topbar-menu-btn');
const nomeInAlto = () => uno('.character-name').textContent;
async function apreScheda() {
    upsertCharacter(VALEROS(), { immediate: true });
    await apriApp('/sheet/pg-io');
}

describe('Entrare al tavolo dal menu', () => {
    const campo = () => uno<HTMLInputElement>('.main-menu-sidebar input[maxlength="8"]');
    const collega = () => pulsante('Collegati a sessione');
    const almenu = () => ({ attiva: testoPagina().includes('Sessione attiva'), errore: testoPagina().includes(NIENTE), sessione: activeSession() });
    const membri = () => rete.raccolta(`${TAVOLO}/members`).map(d => d.dati.characterName);

    it('con il codice giusto, anche in minuscolo: il GM lo vede, e dopo la ricarica è ancora dentro', async () => {
        preparaTavolo();
        siede('kyra', 'Kyra');
        collegato('io');
        await apreScheda();
        await menu();
        await scrivi(campo(), CODICE.toLowerCase());
        await premi(collega());
        const dentro = { attiva: true, errore: false, sessione: { code: CODICE, uid: 'io', gm: false } };
        expect(almenu()).toEqual(dentro);
        expect(uno('.main-menu-sidebar').textContent).toContain(CODICE);
        expect(rete.raccolta(`${TAVOLO}/members`).map(d => [d.dati.characterName, d.dati.characterId])).toEqual([['Kyra', 'pg-kyra'], ['Valeros', 'pg-io']]);
        await riapri();
        await menu();
        expect(almenu()).toEqual(dentro);
        await apreIlGm();
        expect(tabella()).toEqual(['Kyra 0', 'Valeros 0']);
    });

    // Chi si disconnette resta nell'elenco del tavolo come assente (decisione dell'utente dell'11 novembre 2026)
    it('«Disconnetti» lo fa uscire e ridà il campo del codice', async () => {
        const presenti = () => rete.raccolta(`${TAVOLO}/members`).map(d => [d.dati.characterName, d.dati.connected]);
        preparaTavolo();
        collegato('io');
        await apreScheda();
        await menu();
        await scrivi(campo(), CODICE);
        await premi(collega());
        expect(presenti()).toEqual([['Valeros', true]]);
        await premi(pulsante('Disconnetti'));
        expect([presenti(), activeSession(), campo().value]).toEqual([[['Valeros', false]], null, '']);
        await riapri();
        expect([presenti(), activeSession()]).toEqual([[['Valeros', false]], null]);
    });

    it('QA28 ter: il menu si sblocca e la risposta tardiva non annulla il cambio di tavolo e la disconnessione', async () => {
        preparaTavolo();
        collegato('io');
        rete.scrivi('gmSessions/FF001122', { gmUid: 'io', monsters: [], round: 1 });
        await apreScheda();
        await menu();
        await scrivi(campo(), CODICE);
        rete.guasta('set', 'appeso');
        await premi(collega());
        try {
            await scadono();
            expect(uno('.main-menu-sidebar').textContent).toContain('Errore di connessione alla sessione');
            expect([campo().disabled, collega().disabled]).toEqual([false, false]);
            await scrivi(campo(), 'FF001122');
            await premi(collega());
            expect(activeSession()?.code).toBe('FF001122');
            await premi(pulsante('Esci (resta aperta)'));
        } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
        expect(activeSession()).toBeNull();
        expect(campo().value).toBe('');
    });

    it('QA28 D: dopo la conferma tardiva non resta il vecchio errore alla disconnessione', async () => {
        preparaTavolo();
        collegato('io');
        await apreScheda();
        await menu();
        await scrivi(campo(), CODICE);
        rete.guasta('set', 'appeso');
        await premi(collega());
        try { await scadono(); }
        finally { await act(async () => { rete.sblocca(); }); await assesta(); }
        expect(almenu().attiva).toBe(true);
        await premi(pulsante('Disconnetti'));
        expect(uno('.main-menu-sidebar').textContent).not.toContain('Errore di connessione alla sessione');
    });

    it('un codice incompleto o con lettere fuori dalla F lascia spento il pulsante', async () => {
        collegato('io');
        await apreScheda();
        await menu();
        for (const codice of ['', 'ABCD123', 'ABCD123Z']) {
            await scrivi(campo(), codice);
            expect(collega().disabled, codice || 'vuoto').toBe(true);
        }
        await scrivi(campo(), CODICE);
        expect(collega().disabled).toBe(false);
    });

    it('un codice sbagliato dice che non è riuscito e non lo mette da nessuna parte; corretto, entra', async () => {
        preparaTavolo();
        collegato('io');
        await apreScheda();
        await menu();
        await scrivi(campo(), 'FFFF0000');
        await premi(collega());
        expect(uno('.main-menu-sidebar').textContent).toContain("Non c'è nessuna sessione con questo codice.");
        expect(almenu()).toEqual({ attiva: false, errore: false, sessione: null });
        expect([campo().value, membri(), rete.raccolta('gmSessions/FFFF0000/members')]).toEqual(['FFFF0000', [], []]);
        await scrivi(campo(), CODICE);
        await premi(collega());
        expect([almenu().attiva, almenu().errore, membri()]).toEqual([true, false, ['Valeros']]);
        // Uscito, l'errore del primo tentativo non ricompare
        await premi(pulsante('Disconnetti'));
        expect(almenu()).toEqual({ attiva: false, errore: false, sessione: null });
    });

    it('senza accesso c\'è solo «Accedi con Google»: fatto l\'accesso, si entra', async () => {
        preparaTavolo();
        await apreScheda();
        await menu();
        expect(document.querySelector('.main-menu-sidebar input[maxlength="8"]')).toBeNull();
        await accedi('io');
        if (!document.querySelector('.main-menu-sidebar')) await menu();
        await scrivi(campo(), CODICE);
        await premi(collega());
        expect([almenu().attiva, membri(), nomeInAlto()]).toEqual([true, ['Valeros'], 'Valeros']);
    });

    it('senza rete dice che non è riuscito e tiene il codice; tornata la rete, entra', async () => {
        preparaTavolo();
        collegato('io');
        await apreScheda();
        await menu();
        await reteCade();
        await scrivi(campo(), CODICE);
        await premi(collega());
        expect(uno('.main-menu-sidebar').textContent).toContain('Errore di connessione alla sessione');
        expect(almenu()).toEqual({ attiva: false, errore: false, sessione: null });
        expect([campo().value, collega().disabled]).toEqual([CODICE, false]);
        await reteTorna();
        expect(membri(), 'niente resta in coda').toEqual([]);
        await premi(collega());
        expect([almenu().attiva, almenu().errore, membri()]).toEqual([true, false, ['Valeros']]);
    });
});

describe('Importare un personaggio dal menu', () => {
    const FATTO = 'Personaggio importato come nuovo personaggio.';
    const NON_RIUSCITA = 'Importazione del personaggio non riuscita';
    /** Il testo del file che l'app scarica con «Esporta come JSON». */
    async function esporta() {
        let file: Blob | null = null;
        const crea = vi.spyOn(URL, 'createObjectURL').mockImplementation(dato => { file = dato as Blob; return 'blob:prova'; });
        await premi(pulsante('Esporta come JSON'));
        crea.mockRestore();
        return file!.text();
    }
    /** «Importa da JSON» e la scelta di questo file nella finestra del sistema. */
    async function daFile(contenuto: string) {
        const apre = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
        await premi(pulsante('Importa da JSON'));
        const campo = apre.mock.contexts[0] as HTMLInputElement;
        apre.mockRestore();
        Object.defineProperty(campo, 'files', { configurable: true, value: [new File([contenuto], 'pg.json', { type: 'application/json' })] });
        await act(async () => { campo.dispatchEvent(new Event('change')); });
        await assesta();
    }
    async function incolla(testo: string) {
        const area = uno<HTMLTextAreaElement>('.main-menu-sidebar textarea');
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(area, testo);
            area.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await premi(pulsante('Importa il JSON incollato'));
    }
    const avviso = () => tutti('.action-notice').map(n => n.textContent).join('');
    const MODI = [['da file', daFile], ['dal testo incollato', incolla]] as const;

    /** Classe, talento, PF, oggetti, volume e monete come si leggono nella scheda aperta. */
    async function legge() {
        for (let giro = 0; giro < 200 && document.querySelector('[data-testid="plan-pending"]'); giro++) {
            await act(async () => { await new Promise(r => setTimeout(r, 5)); });
        }
        await scheda('gear');
        for (const chiuso of tutti('.container-info').filter(n => n.getAttribute('aria-expanded') !== 'true')) await premi(chiuso);
        const pulito = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
        const testi = (selettore: string) => tutti(selettore).map(pulito);
        const fuori = tutti('.gear-item').filter(n => !n.closest('.container-contents'));
        return {
            classe: testi('[data-testid="plan-class"] .choice-value'), talento: testi('.choice-value').filter(t => t === 'Carica Improvvisa'),
            pf: testi('.survival-hp .hp-max'), oggetti: fuori.map(n => pulito(uno('.gear-name', n))).sort(), pezzi: testi('.gear-item .quantity-value'),
            dentro: testi('.container-contents .gear-item .gear-name'), capienza: testi('.container-capacity'),
            volume: testi('.bulk-value').map(t => t.replace(/\(.*/, '')), monete: monete(),
        };
    }

    it.each(MODI)('%s: il personaggio esportato altrove si apre qui con i suoi dati e resta', async (_modo, importa) => {
        const [corda, zaino, scala] = ['Rope', 'Backpack', 'Ladder (10-foot)'].map(nome => getGear().find(g => g.name === nome)!);
        upsertCharacter({
            ...VALEROS(), feats: [talento('Sudden Charge', 1)], currency: { pp: 1, gp: 7, sp: 4, cp: 2 },
            equipment: [
                { ...buildGearEquipmentItem(corda), quantity: 3 }, { ...buildGearEquipmentItem(zaino), instanceId: 'zaino', worn: true },
                { ...buildGearEquipmentItem(scala), containerId: 'zaino' },
            ],
        }, { immediate: true });
        await apriApp('/sheet/pg-io');
        // 3° livello: 10 di classe e +1 di Cos a livello. La scala pesa 3, ma lo zaino indossato non conta i primi 2: resta 1, piu' le tre corde da L
        const suoi = {
            classe: ['Guerriero'], talento: ['Carica Improvvisa'], pf: ['33'], oggetti: [corda.nameIt, zaino.nameIt].sort(), pezzi: ['3', '1'],
            dentro: [scala.nameIt], capienza: ['3/4'], volume: ['1; 3 L / 14'], monete: 1742,
        };
        expect(await legge()).toEqual(suoi);
        await menu();
        const testo = await esporta();
        await altroBrowser();
        upsertCharacter(guerriero({ id: 'pg-altro', name: 'Merisiel' }), { immediate: true });
        await apriApp('/sheet/pg-altro');
        await menu();
        await importa(testo);
        expect([nomeInAlto(), uno('.progress-value').textContent, avviso(), avvisi]).toEqual(['Valeros', '3', FATTO, []]);
        expect(nelBrowser()).toEqual(['Merisiel', 'Valeros']);
        await riapri();
        expect(nelBrowser()).toEqual(['Merisiel', 'Valeros']);
        expect(loadCharacters()[1].notes).toBe('Teme i ragni');
        await apriAltra(`/sheet/${loadCharacters()[1].id}`);
        expect([nomeInAlto(), await legge()]).toEqual(['Valeros', suoi]);
    });

    it.each(MODI)('%s, con lo stesso personaggio già presente: ne nasce un altro e quello di prima non cambia', async (_modo, importa) => {
        await apreScheda();
        await menu();
        const vecchio = JSON.parse(await esporta());
        await menu();
        await importa(JSON.stringify({ ...vecchio, name: 'Valeros di ieri', level: 1 }));
        expect(nomeInAlto()).toBe('Valeros di ieri');
        const letti = () => loadCharacters().map(c => [c.name, c.level]);
        expect(letti()).toEqual([['Valeros', 3], ['Valeros di ieri', 1]]);
        expect(new Set(loadCharacters().map(c => c.id)).size).toBe(2);
        await riapri();
        expect(letti()).toEqual([['Valeros', 3], ['Valeros di ieri', 1]]);
    });

    const ROTTI = [['troncato', '{"name":"Valeros","lev'], ['vuoto', ''], ['che non è un personaggio', '{"ricetta":"minestra"}']];
    it.each(MODI.flatMap(([modo, importa]) => ROTTI.map(([caso, testo]) => [modo, caso, testo, importa] as const)))(
        '%s, contenuto %s: lo dice e lascia tutto com\'era', async (_modo, _caso, testo, importa) => {
            await apreScheda();
            await menu();
            await importa(testo);
            expect([avvisi, nomeInAlto(), nelBrowser()]).toEqual([[NON_RIUSCITA], 'Valeros', ['Valeros']]);
        });
});
