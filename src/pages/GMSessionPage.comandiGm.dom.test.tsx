// @vitest-environment happy-dom
/**
 * I comandi del pannello del GM nell'app intera, con due copie della stessa creatura in tabella: ogni comando deve toccare la riga e il
 * giocatore scelti, e nessun altro. Dopo il gesto si guarda la tabella del GM e quella di un giocatore, dal suo browser. Di finto c'e' solo la
 * rete. Iniziativa segreta e pubblica, PNG, rifiuti del server, «Svuota» e Tesoro stanno in `GMSessionPage.tavolo.dom.test.tsx`.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeAuthHint } from '../services/authHint';
import { rete } from '../services/firestoreFintoTestUtils';
import type { EquippedItem } from '../types/character';
import { upsertCharacter } from '../utils/characterStorage';
import { saveGMItemLibrary } from '../utils/gmItemLibrary';
import { saveGMMonsters } from '../utils/gmMonsterStorage';
import { altroBrowser, apriApp, chiudiPagina, conTesto, guerriero, preparaPagina, premi, pulsante, riapri, salvato, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import { apreCreature, apreIlGiocatore, apreIlGm, CODICE, iniziativaAMano, invio, leggeUnGiocatore, ORCO, preparaTavolo, registro, riga, siede, tabella, TAVOLO } from './tavoloVeroTestUtils';

vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
// Senza scheda grafica i dadi 3D non partono e vale il tiro calcolato
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));

const dati = (raccolta: string) => rete.raccolta(`${TAVOLO}/${raccolta}`).map(d => d.dati);
const pf = (nome: string) => uno('.gm-hp-bar [aria-label]', riga(nome)).textContent!.trim();
const condizioni = (nome: string) => tutti('.gm-condition-chip-label', riga(nome)).map(n => n.textContent);
/** La parola sulla salute accanto al nome; null se non c'e'. */
const salute = (nome: string) => riga(nome).querySelector('.gm-health-badge')?.textContent!.replace(/[^\p{L} ]/gu, '').trim() ?? null;
/** Di chi e' il turno, e il round. */
const turno = () => `${uno('.gm-combatant-current .gm-combatant-name-line').textContent!.trim()}, round ${uno('.gm-round-number').textContent}`;
const spunta = (testo: string, dentro: ParentNode = document.body) => uno<HTMLInputElement>('input', conTesto('label', testo, dentro));

/** «+ Creatura», quantita', «Aggiungi»; poi chiude il riquadro. */
async function aggiungeOrchi(quanti: number) {
    await apreCreature();
    await scrivi(uno<HTMLInputElement>('.gm-copies-input'), String(quanti));
    await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
    await premi(pulsante('Chiudi', uno('#gm-add-creature-panel')));
}
async function aggiungeRapido(nome: string, iniziativa: string, png = false) {
    await apreCreature();
    const modulo = uno('.gm-add-creature-quick');
    await scrivi(uno<HTMLInputElement>('.gm-quick-name', modulo), nome);
    if (iniziativa) await scrivi(uno<HTMLInputElement>('.gm-add-creature-quick-init input', modulo), iniziativa);
    if (png) await premi(uno('.gm-add-creature-quick-npc input', modulo));
    await premi(pulsante('Aggiungi al combattimento', modulo));
    await premi(pulsante('Chiudi', uno('#gm-add-creature-panel')));
}
async function danno(nome: string, quanto: string, comando = 'Danno') {
    await premi(uno('.gm-hp-bar', riga(nome)));
    await scrivi(uno<HTMLInputElement>('.gm-hp-popover input', riga(nome)), quanto);
    await premi(pulsante(`${comando}: ${nome}`, riga(nome)));
}
/** Apre il dettaglio della riga, se e' chiuso. */
async function apreRiga(nome: string) {
    const freccia = uno('.gm-row-toggle', riga(nome));
    if (freccia.getAttribute('aria-expanded') !== 'true') await premi(freccia);
}
/** Scrive in un campo della riga e conferma con Invio. */
async function campoDellaRiga(nome: string, selettore: string, valore: string) {
    const campo = uno<HTMLInputElement>(selettore, riga(nome));
    await act(async () => { campo.focus(); });
    await scrivi(campo, valore);
    await invio(campo);
}
async function mette(condizione: string, nome: string, valore?: string) {
    await premi(uno('.gm-condition-add', riga(nome)));
    const finestra = uno('.condition-browser-modal');
    expect(finestra.textContent).toContain(nome);
    await premi(tutti('.feat-list-item', finestra).find(n => n.textContent === condizione)!);
    if (valore) await scrivi(uno<HTMLInputElement>('.detail-actions input', finestra), valore);
    await premi(uno('.add-btn', finestra));
}
/** Le righe che un giocatore vede, dal suo browser. */
async function guarda(uid: string, nome: string) {
    await apreIlGiocatore(uid, nome);
    return tabella();
}

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    // Ogni d20 fa 11
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    preparaTavolo();
    siede('io', 'Valeros');
    siede('kyra', 'Kyra');
});
afterEach(chiudiPagina);

describe('due copie della stessa creatura', () => {
    beforeEach(async () => {
        await apreIlGm();
        await aggiungeOrchi(2);
    });

    it('nascono numerate, con i loro PF; iniziativa, danni, cura e CA toccano solo la copia scelta', async () => {
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Valeros 0', 'Kyra 0']);
        await iniziativaAMano('Orco 2', 19);
        await danno('Orco 2', '12');
        await danno('Orco 2', '5', 'Cura');
        await danno('Orco 1', '1');
        await campoDellaRiga('Orco 1', '.gm-ac-field input', '21');
        const atteso = () => {
            expect(tabella()).toEqual(['Orco 2 19', 'Orco 1 0', 'Valeros 0', 'Kyra 0']);
            expect([pf('Orco 1'), pf('Orco 2')]).toEqual(['29/30', '23/30']);
            expect(['Orco 1', 'Orco 2'].map(n => uno<HTMLInputElement>('.gm-ac-field input', riga(n)).value)).toEqual(['21', '18']);
        };
        atteso();
        await riapri();
        atteso();
        expect(await guarda('io', 'Valeros')).toEqual(['Orco 2 19', 'Orco 1 0', 'Valeros 0', 'Kyra 0']);
    });

    it('PF massimi, temporanei e commento sono della copia scelta, e nessun giocatore li legge', async () => {
        await apreRiga('Orco 2');
        await campoDellaRiga('Orco 2', '.gm-stats-note input', 'ha la chiave');
        const [temporanei, massimi] = tutti<HTMLInputElement>('.gm-stats-detail input[type=number]', riga('Orco 2'));
        for (const [campo, valore] of [[massimi, '47'], [temporanei, '8']] as const) {
            await act(async () => { campo.focus(); });
            await scrivi(campo, valore);
            await invio(campo);
        }
        // 8 temporanei: i primi 8 danni li prendono loro
        await danno('Orco 2', '10');
        await riapri();
        await apreRiga('Orco 1');
        await apreRiga('Orco 2');
        const nota = (nome: string) => uno<HTMLInputElement>('.gm-stats-note input', riga(nome)).value;
        expect([nota('Orco 1'), nota('Orco 2')]).toEqual(['', 'ha la chiave']);
        expect([pf('Orco 1'), pf('Orco 2')]).toEqual(['30/30', '28/47']);
        expect(await leggeUnGiocatore('io')).not.toMatch(/chiave|"hp"|"note"/);
    });

    it('«Rinomina» cambia solo quella copia, per tutti; Esc e il nome vuoto non cambiano niente', async () => {
        const rinomina = async (nome: string, nuovo: string, tasto = 'Enter') => {
            await apreRiga(nome);
            await premi(pulsante(`Rinomina: ${nome}`));
            const campo = uno<HTMLInputElement>('.gm-rename-input');
            await scrivi(campo, nuovo);
            await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: tasto, bubbles: true })); });
            await vi.waitFor(() => expect(tutti('.gm-rename-input')).toEqual([]));
        };
        await danno('Orco 2', '12');
        await rinomina('Orco 1', 'Zanna', 'Escape');
        await rinomina('Orco 1', '   ');
        expect(tabella()).toEqual(['Orco 1 0', 'Orco 2 0', 'Valeros 0', 'Kyra 0']);
        await rinomina('Orco 2', 'Capo orco');
        expect(tabella()).toEqual(['Orco 1 0', 'Capo orco 0', 'Valeros 0', 'Kyra 0']);
        expect([pf('Orco 1'), pf('Capo orco')]).toEqual(['30/30', '18/30']);
        // Una terza copia non prende un numero gia' usato e non tocca il nome dato dal GM
        await aggiungeOrchi(1);
        expect(tabella().filter(r => /orco/i.test(r))).toEqual(['Orco 1 0', 'Capo orco 0', 'Orco 2 0']);
        expect(await guarda('io', 'Valeros')).toEqual(['Orco 1 0', 'Capo orco 0', 'Orco 2 0', 'Valeros 0', 'Kyra 0']);
    });

    it('una condizione resta sulla copia scelta, i giocatori la vedono lì, e si toglie da lì', async () => {
        await mette('Spaventato', 'Orco 2', '2');
        await mette('Spaventato', 'Orco 1');
        await mette('Prono', 'Orco 2');
        expect([condizioni('Orco 1'), condizioni('Orco 2')]).toEqual([['Spaventato 1'], ['Spaventato 2', 'Prono']]);
        await premi(pulsante('Rimuovi condizione: Spaventato 2 (Orco 2)'));
        await guarda('kyra', 'Kyra');
        expect(['Orco 1', 'Orco 2', 'Valeros', 'Kyra'].map(condizioni)).toEqual([['Spaventato 1'], ['Prono'], [], []]);
        // Il giocatore le legge soltanto
        expect(tutti('.gm-condition-add, .gm-condition-remove')).toEqual([]);
    });

    it('«Rimuovi» toglie solo quella copia: l\'altra tiene PF, iniziativa e condizioni', async () => {
        await iniziativaAMano('Orco 2', 19);
        await danno('Orco 2', '12');
        await mette('Prono', 'Orco 2');
        await apreRiga('Orco 1');
        await premi(pulsante('Rimuovi: Orco 1'));
        const atteso = ['Orco 2 19', 'Valeros 0', 'Kyra 0'];
        expect([tabella(), pf('Orco 2'), condizioni('Orco 2')]).toEqual([atteso, '18/30', ['Prono']]);
        expect(await guarda('io', 'Valeros')).toEqual(atteso);
        expect(condizioni('Orco 2')).toEqual(['Prono']);
    });

    it('«PNG» segna e toglie il segno solo sulla copia scelta, e i giocatori lo vedono lì', async () => {
        const comando = (nome: string) => uno('.gm-npc-toggle', riga(nome));
        const segnate = () => ['Orco 1', 'Orco 2'].filter(n => comando(n).getAttribute('aria-pressed') === 'true');
        const vistoDa = async (uid: string, nome: string) => {
            await guarda(uid, nome);
            return tutti('.gm-npc-tag').map(n => n.closest('.gm-combatant-row')!.querySelector('.gm-combatant-name-line')!.textContent!.trim());
        };
        await premi(comando('Orco 2'));
        expect(segnate()).toEqual(['Orco 2']);
        expect(await vistoDa('io', 'Valeros')).toEqual(['Orco 2']);
        await apreIlGm();
        await premi(comando('Orco 1'));
        await premi(comando('Orco 2'));
        expect(segnate()).toEqual(['Orco 1']);
        expect(await vistoDa('kyra', 'Kyra')).toEqual(['Orco 1']);
    });

    it('la salute ai giocatori e\' una parola per copia, mai un numero; la spunta della riga ne nasconde una sola', async () => {
        await danno('Orco 1', '1');
        await danno('Orco 2', '30');
        expect(uno('.gm-downed-badge', riga('Orco 2')).textContent).toBe('A terra');
        await guarda('io', 'Valeros');
        expect([salute('Orco 1'), salute('Orco 2')]).toEqual([null, null]);
        await apreIlGm();
        await premi('#gm-tools-btn');
        await premi(spunta('Mostra lo stato di salute dei mostri ai giocatori'));
        await guarda('io', 'Valeros');
        expect([salute('Orco 1'), salute('Orco 2'), salute('Valeros')]).toEqual(['Malconcio', 'A terra', null]);
        expect(riga('Orco 1').textContent).not.toMatch(/29|30/);
        expect(await leggeUnGiocatore('io')).not.toMatch(/"hp"/);
        await apreIlGm();
        await apreRiga('Orco 1');
        await premi(spunta('Salute visibile ai giocatori: Orco 1'));
        // I danni dopo averla nascosta non la fanno riapparire
        await danno('Orco 1', '10');
        await guarda('io', 'Valeros');
        expect([salute('Orco 1'), salute('Orco 2')]).toEqual([null, 'A terra']);
        await apreIlGm();
        await premi('#gm-tools-btn');
        await premi(spunta('Mostra lo stato di salute dei mostri ai giocatori'));
        await guarda('io', 'Valeros');
        expect([salute('Orco 1'), salute('Orco 2')]).toEqual([null, null]);
        expect(await leggeUnGiocatore('io')).not.toMatch(/healthBand/);
    });
});

describe('turni e ordine', () => {
    beforeEach(async () => {
        await apreIlGm();
        await aggiungeOrchi(2);
        await iniziativaAMano('Orco 1', 20);
        await iniziativaAMano('Valeros', 15);
        await iniziativaAMano('Orco 2', 10);
        await iniziativaAMano('Kyra', 5);
    });

    it('il turno passa in ordine, dall\'ultimo si entra nel round dopo, e il giocatore vede lo stesso', async () => {
        const passati: string[] = [];
        for (let i = 0; i < 5; i++) {
            await premi('.gm-next-turn-btn');
            passati.push(turno());
        }
        expect(passati).toEqual(['Orco 1, round 1', 'Valeros, round 1', 'Orco 2, round 1', 'Kyra, round 1', 'Orco 1, round 2']);
        await guarda('kyra', 'Kyra');
        expect(turno()).toBe('Orco 1, round 2');
        await apreIlGm();
        await premi(pulsante('Turno precedente'));
        expect(turno()).toBe('Kyra, round 1');
        // «Dai il turno» alla copia scelta, senza cambiare round
        await premi(uno('.gm-set-turn-btn', riga('Orco 2')));
        expect(turno()).toBe('Orco 2, round 1');
        await guarda('io', 'Valeros');
        expect(turno()).toBe('Orco 2, round 1');
        // Neppure al secondo round, dove tornare al primo si vede
        await apreIlGm();
        await premi(pulsante('Prossimo round'));
        await premi(uno('.gm-set-turn-btn', riga('Orco 1')));
        expect(turno()).toBe('Orco 1, round 2');
        await guarda('io', 'Valeros');
        expect(turno()).toBe('Orco 1, round 2');
    });

    it('i pulsanti del round non toccano il turno, e sotto il primo round non si scende', async () => {
        await premi(uno('.gm-set-turn-btn', riga('Orco 2')));
        expect(pulsante('Round precedente').disabled).toBe(true);
        await premi(pulsante('Prossimo round'));
        await premi(pulsante('Prossimo round'));
        await premi(pulsante('Round precedente'));
        expect(turno()).toBe('Orco 2, round 2');
        await premi(pulsante('Prossimo round'));
        await guarda('io', 'Valeros');
        expect(turno()).toBe('Orco 2, round 3');
        await apreIlGm();
        await premi(pulsante('Reimposta round'));
        await guarda('io', 'Valeros');
        expect(turno()).toBe('Orco 2, round 1');
    });

    it('le frecce spostano la riga scelta di un posto, per tutti e nei turni; il ripristino rimette i totali', async () => {
        const automatico = ['Orco 1 20', 'Valeros 15', 'Orco 2 10', 'Kyra 5'];
        expect(tabella()).toEqual(automatico);
        await premi(pulsante('Sposta su nell\'iniziativa', riga('Orco 2')));
        await premi(pulsante('Sposta giù nell\'iniziativa', riga('Orco 1')));
        const aMano = ['Orco 2 10', 'Orco 1 20', 'Valeros 15', 'Kyra 5'];
        expect(tabella()).toEqual(aMano);
        expect(pulsante('Sposta su nell\'iniziativa', riga('Orco 2')).disabled).toBe(true);
        await premi('.gm-next-turn-btn');
        await premi('.gm-next-turn-btn');
        expect(turno()).toBe('Orco 1, round 1');
        expect(await guarda('io', 'Valeros')).toEqual(aMano);
        await apreIlGm();
        await premi(pulsante('Ripristina ordine automatico'));
        expect(turno()).toBe('Orco 1, round 1');
        expect(await guarda('io', 'Valeros')).toEqual(automatico);
    });
});

describe('iniziativa di gruppo e combattente rapido', () => {
    const gruppo = async (nomi: string[], segreto = false) => {
        for (const nome of nomi) await premi(pulsanteSelezione(nome));
        await premi('#gm-tools-btn');
        await premi(tutti('.gm-group-init-btn')[segreto ? 1 : 0]);
    };
    const pulsanteSelezione = (nome: string) => uno<HTMLInputElement>('.gm-select-row input', riga(nome));

    it('un tiro solo per le copie dello stesso mostro, e solo per le righe scelte', async () => {
        await apreIlGm();
        await aggiungeOrchi(3);
        await aggiungeRapido('Lupo', '3');
        await gruppo(['Orco 1', 'Orco 3', 'Lupo']);
        // Orco: 11 + Percezione 6; il Lupo non ha scheda: 11 e basta
        const atteso = ['Orco 1 17', 'Orco 3 17', 'Lupo 11', 'Orco 2 0', 'Valeros 0', 'Kyra 0'];
        expect(tabella()).toEqual(atteso);
        expect(registro().sort()).toEqual(['Lupo = 11', 'Orco = 17']);
        expect(await guarda('io', 'Valeros')).toEqual(atteso);
    });

    it('quella segreta resta del GM finche\' non la aggiunge, e l\'abilita\' usata non la sa nessuno', async () => {
        await apreIlGm();
        await aggiungeOrchi(2);
        await premi('#gm-tools-btn');
        await premi(pulsante('Seleziona tutti i mostri'));
        await scrivi(uno<HTMLSelectElement>('.gm-group-skill select'), 'stealth');
        await premi(tutti('.gm-group-init-btn')[1]);
        // 11 + Furtivita' 9
        expect(registro()).toEqual(['Orco = 20']);
        expect(tabella().slice(0, 2)).toEqual(['Orco 1 0', 'Orco 2 0']);
        expect(await leggeUnGiocatore('io')).not.toMatch(/[:,[]20[,}\]]|stealth/i);
        await premi(pulsante('Aggiungi alla tabella'));
        const atteso = ['Orco 1 20', 'Orco 2 20', 'Valeros 0', 'Kyra 0'];
        expect(tabella()).toEqual(atteso);
        expect(await leggeUnGiocatore('io')).not.toMatch(/stealth|furtivit/i);
        expect(await guarda('io', 'Valeros')).toEqual(atteso);
        expect(registro()).toEqual([]);
        expect(testoPagina()).not.toContain('Furtività');
    });

    it('il combattente rapido entra con nome, iniziativa e PNG scritti dal GM, e i PF si scrivono dopo', async () => {
        await apreIlGm();
        await aggiungeRapido('Guardia del ponte', '14', true);
        await aggiungeRapido('Ragno', '');
        await premi(uno('.gm-hp-bar', riga('Ragno')));
        const campo = uno<HTMLInputElement>('.gm-hp-popover input', riga('Ragno'));
        await scrivi(campo, '=16');
        await invio(campo);
        await danno('Ragno', '6');
        expect([pf('Ragno'), uno('.gm-hp-bar', riga('Guardia del ponte')).getAttribute('aria-label')]).toEqual(['10/16', 'Danno / cura: Guardia del ponte (PF non impostati)']);
        expect(await guarda('io', 'Valeros')).toEqual(['Guardia del ponte 14', 'Ragno 0', 'Valeros 0', 'Kyra 0']);
        expect(tutti('.gm-npc-tag').map(n => n.closest('.gm-combatant-row'))).toEqual([riga('Guardia del ponte')]);
    });
});

describe('i giocatori', () => {
    const rigaGiocatore = (nome: string) => conTesto('.gm-member-name', nome).closest<HTMLElement>('.gm-member-row')!;

    it('«Mostra tiri» spento per un giocatore nasconde al tavolo i suoi e non quelli degli altri, finche\' non si riaccende', async () => {
        for (const [uid, nome, total] of [['io', 'Valeros', 12], ['kyra', 'Kyra', 14]] as const) {
            rete.crea(`${TAVOLO}/rolls/tiro-${uid}`, {
                id: `tiro-${uid}`, uid, rollerName: uid, characterName: nome, perception: 5, visibility: 'public', kind: 'roll', formula: '1d20+5', label: 'Atletica',
                total, modifier: 5, rolls: [{ sides: 20, count: 1, results: [total - 5], total: total - 5 }], timestamp: 1000,
            });
        }
        siede('merisiel', 'Merisiel');
        await apreIlGm();
        const casella = () => uno<HTMLInputElement>('.gm-member-show input', rigaGiocatore('Kyra'));
        expect(registro().sort()).toEqual(['Kyra = 14', 'Valeros = 12']);
        await premi(casella());
        await guarda('merisiel', 'Merisiel');
        expect(registro()).toEqual(['Valeros = 12']);
        await apreIlGm();
        expect(casella().checked).toBe(false);
        await premi(casella());
        await guarda('merisiel', 'Merisiel');
        expect(registro().sort()).toEqual(['Kyra = 14', 'Valeros = 12']);
    });

    it('una condizione messa a un giocatore si vede sulla sua riga dalle schede di tutti, e non entra nel suo personaggio', async () => {
        /** Le condizioni nell'iniziativa accanto alla scheda: di chi e quali. */
        const accantoAllaScheda = async (uid: string, nome: string) => {
            await apreIlGiocatore(uid, nome, `/sheet/pg-${uid}`);
            await premi('.sheet-initiative-toggle-btn');
            return tutti('.sheet-initiative .gm-condition-chips').map(n => [n.getAttribute('aria-label'), ...tutti('.gm-condition-chip-label', n).map(c => c.textContent)]);
        };
        await apreIlGm();
        await mette('Spaventato', 'Kyra', '3');
        expect([condizioni('Valeros'), condizioni('Kyra')]).toEqual([[], ['Spaventato 3']]);
        expect(await accantoAllaScheda('io', 'Valeros')).toEqual([['Condizioni: Kyra', 'Spaventato 3']]);
        expect(await accantoAllaScheda('kyra', 'Kyra')).toEqual([['Condizioni: Kyra', 'Spaventato 3']]);
        expect(salvato('pg-kyra').conditions ?? []).toEqual([]);
        await apreIlGm();
        await premi(pulsante('Rimuovi condizione: Spaventato 3 (Kyra)'));
        expect(await accantoAllaScheda('io', 'Valeros')).toEqual([]);
    });

    it('«Rimuovi» chiede conferma, «Annulla» non toglie nessuno, e poi esce solo il giocatore scelto', async () => {
        await apreIlGm();
        await premi(pulsante('Rimuovi dalla sessione: Kyra'));
        expect(uno('.gm-member-remove-confirm').textContent).toContain('Kyra: ');
        await premi(pulsante('Annulla', uno('.gm-member-remove-confirm')));
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
        await premi(pulsante('Rimuovi dalla sessione: Kyra'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        expect(tabella()).toEqual(['Valeros 0']);
        expect(dati('members').map(m => m.uid)).toEqual(['io']);
        expect(await guarda('io', 'Valeros')).toEqual(['Valeros 0']);
    });

    it('l\'uscita di un giocatore lascia agli altri l\'iniziativa a mano e le condizioni', async () => {
        siede('merisiel', 'Merisiel');
        await apreIlGm();
        for (const [nome, totale] of [['Valeros', 15], ['Merisiel', 12], ['Kyra', 5]] as const) await iniziativaAMano(nome, totale);
        await mette('Prono', 'Valeros');
        await mette('Spaventato', 'Merisiel', '2');
        await mette('Spaventato', 'Kyra', '3');
        expect(['Valeros', 'Merisiel', 'Kyra'].map(condizioni)).toEqual([['Prono'], ['Spaventato 2'], ['Spaventato 3']]);
        await premi(pulsante('Rimuovi dalla sessione: Kyra'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        const restano = ['Valeros 15', 'Merisiel 12'];
        await riapri();
        expect(tabella()).toEqual(restano);
        expect(['Valeros', 'Merisiel'].map(condizioni)).toEqual([['Prono'], ['Spaventato 2']]);
        expect(await guarda('merisiel', 'Merisiel')).toEqual(restano);
    });

    it('un oggetto donato dalla riga di Kyra arriva una volta sulla sua scheda, e solo sulla sua', async () => {
        await apreIlGm();
        const custom = { description: '', level: 1, priceGp: 1, category: 'equipment', rarity: 'common', traits: [] };
        saveGMItemLibrary([{ id: 'voce-1', createdAt: 5, updatedAt: 5, item: { id: 'custom-item-chiave', name: 'Chiave di bronzo', bulk: 0, quantity: 1, custom } as unknown as EquippedItem }]);
        await riapri();
        await premi(pulsante('Dai oggetto: Kyra'));
        const finestra = uno('.gm-item-gift-modal');
        expect(tutti<HTMLInputElement>('.gm-item-gift-recipient', finestra).map(l => [l.textContent!.trim(), uno<HTMLInputElement>('input', l).checked]))
            .toEqual([['Valeros', false], ['Kyra', true]]);
        await scrivi(uno<HTMLSelectElement>('#gm-library-choice'), 'voce-1');
        await scrivi(uno<HTMLInputElement>('#gm-gift-quantity'), '2');
        await premi(pulsante('Dai oggetto', uno('.modal-footer', finestra)));
        const [, dono] = JSON.stringify(dati('members/kyra/gifts')).match(/"quantity":(\d+)/) ?? [];
        expect(dono).toBe('2');
        const oggetti = async (uid: string, nome: string) => {
            await apreIlGiocatore(uid, nome, `/sheet/pg-${uid}`);
            await premi('[data-testid="tab-gear"]');
            return conTestoOVuoto('Chiave di bronzo');
        };
        const conTestoOVuoto = (testo: string) => tutti('body *').filter(n => n.children.length === 0 && n.textContent!.includes(testo)).length;
        expect(await oggetti('io', 'Valeros')).toBe(0);
        expect(await oggetti('kyra', 'Kyra')).toBeGreaterThan(0);
        // Ritirato: riaprendo la scheda non arriva di nuovo
        expect(dati('members/kyra/gifts')).toEqual([]);
    });
});

describe('aprire, chiudere e lasciare la sessione', () => {
    const chiusa = 'Il GM ha chiuso la sessione.';
    /** Un browser nuovo: `uid` accede, apre il pannello del GM ed entra col codice. */
    const entraComeGm = async (uid: string, codice: string) => {
        await altroBrowser();
        rete.entra(uid);
        writeAuthHint(true, uid);
        saveGMMonsters([ORCO]);
        await apriApp('/join');
        await premi(pulsante('Pannello Game Master'));
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), codice);
        await premi(pulsante('Entra come GM'));
    };

    it('«Crea sessione» apre un tavolo vuoto col suo codice, e un giocatore ci entra con quel codice', async () => {
        await altroBrowser();
        rete.entra('gm');
        writeAuthHint(true, 'gm');
        await apriApp('/join');
        await premi(pulsante('Pannello Game Master'));
        await premi(pulsante('Crea sessione'));
        const codice = uno('.gm-session-header-info .gm-code-badge').textContent!;
        expect(codice).toMatch(/^[0-9A-F]{8}$/);
        expect(tabella()).toEqual([]);
        await altroBrowser();
        rete.entra('kyra');
        writeAuthHint(true, 'kyra');
        upsertCharacter(guerriero({ id: 'pg-kyra', name: 'Kyra' }), { immediate: true });
        await apriApp(`/join?code=${codice}`);
        await premi(pulsante('Entra nella sessione'));
        expect(tabella()).toEqual(['Kyra 0']);
        expect(rete.raccolta(`gmSessions/${codice}/members`).map(d => d.dati.uid)).toEqual(['kyra']);
    });

    it('«Chiudi sessione» chiede conferma; poi i giocatori la vedono chiusa con la tabella com\'era, e rientrando il GM la riapre', async () => {
        await apreIlGm();
        await aggiungeOrchi(2);
        await danno('Orco 2', '12');
        await iniziativaAMano('Kyra', 9);
        const tavolo = ['Kyra 9', 'Orco 1 0', 'Orco 2 0', 'Valeros 0'];
        await premi(pulsante('Chiudi sessione'));
        await premi(pulsante('Annulla', uno('.gm-close-confirm')));
        await guarda('io', 'Valeros');
        expect(testoPagina()).not.toContain(chiusa);
        await entraComeGm('gm', CODICE);
        await premi(pulsante('Chiudi sessione'));
        await premi(pulsante('Sì, chiudi'));
        expect(tutti('.gm-tracker-card')).toEqual([]);
        expect(uno('.gm-recent-session').textContent).toContain(CODICE);
        await premi(pulsante('Usa codice'));
        expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(CODICE);
        expect(await guarda('io', 'Valeros')).toEqual(tavolo);
        expect(testoPagina()).toContain(chiusa);
        await entraComeGm('gm', CODICE.toLowerCase());
        expect(tabella()).toEqual(tavolo);
        expect([pf('Orco 1'), pf('Orco 2')]).toEqual(['30/30', '18/30']);
        expect(await guarda('io', 'Valeros')).toEqual(tavolo);
        expect(testoPagina()).not.toContain(chiusa);
    });

    it('«Esci (resta aperta)» lascia il tavolo ai giocatori, e dopo una ricarica il GM non e\' piu\' dentro', async () => {
        await apreIlGm();
        await aggiungeOrchi(1);
        await premi(pulsante('Esci (resta aperta)'));
        expect(tutti('.gm-tracker-card')).toEqual([]);
        await riapri();
        expect(tutti('.gm-tracker-card')).toEqual([]);
        expect(await guarda('io', 'Valeros')).toEqual(['Orco 0', 'Valeros 0', 'Kyra 0']);
        expect(testoPagina()).not.toContain(chiusa);
    });

    it('chi non e\' il GM di quel tavolo non entra come GM, e il tavolo non cambia', async () => {
        preparaTavolo({ closed: true });
        await entraComeGm('estraneo', CODICE);
        expect(testoPagina()).toContain('Operazione fallita.');
        expect(tutti('.gm-tracker-card')).toEqual([]);
        expect(rete.leggi(TAVOLO)).toMatchObject({ gmUid: 'gm', closed: true });
    });
});
