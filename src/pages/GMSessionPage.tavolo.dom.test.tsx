// @vitest-environment happy-dom
/**
 * Il tavolo della sessione nell'app intera: il GM preme i pulsanti del suo pannello, poi si guarda che cosa vede il giocatore dal suo browser
 * e che cosa potrebbe leggere dal server. Di finto c'e' solo la rete (`services/firestoreFintoTestUtils.ts`), con le regole vere.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { altraSchedaAccede, altraSchedaEsce } from '../contexts/accessoVeroTestUtils';
import { writeAuthHint } from '../services/authHint';
import { moduloFirestore, rete } from '../services/firestoreFintoTestUtils';
import { rememberClears, rollClears } from '../services/gmRollTime';
import { activeSession, changeSession, OUTBOX, showSessionMonsterRoll, watchSession, type Session, type SessionRoll } from '../services/gmSession';
import { upsertCharacter } from '../utils/characterStorage';
import { ACTIVE_SESSION_KEY, activeSessionSlot, pendingRollsSlot, sessionMemberSlot } from '../utils/sessionMemberStorage';
import { altroBrowser, apriApp, assesta, chiudiPagina, conTesto, guerriero, preparaPagina, premi, pulsante, riapri, scadono, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import {
    apreCreature, apreIlGiocatore, apreIlGm, CODICE, iniziativaAMano, invio, leggeUnGiocatore, preparaTavolo, registro, riga, siede, tabella, TAVOLO, tiraIniziativa,
} from './tavoloVeroTestUtils';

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
/** Un tiro d'iniziativa gia' nel registro. */
const tirato = (uid: string, nome: string, total: number) => rete.crea(`${TAVOLO}/rolls/tiro-${uid}`, {
    id: `tiro-${uid}`, uid, rollerName: uid, characterName: nome, perception: 5, visibility: 'public', kind: 'initiative', formula: '1d20+5', label: 'Iniziativa',
    total, modifier: 5, rolls: [{ sides: 20, count: 1, results: [total - 5], total: total - 5 }], timestamp: 1000,
});
/** Il numero come valore di un campo: le sue cifre da sole possono stare anche in un identificativo casuale. */
const valore = (n: number) => new RegExp(`[:,[]${n}[,}\\]]`);
const rimosso = 'Il GM ti ha rimosso dalla sessione.';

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

it('QA28: la testata e il round seguono cambio e uscita in un’altra scheda', async () => {
    preparaTavolo({ round: 6 });
    await apreIlGiocatore('io', 'PG', '/sheet/pg-io');
    expect(uno('.session-link').textContent).toContain(CODICE);
    expect(uno('.sheet-initiative')).toBeTruthy();
    const changed = async () => {
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        await assesta();
    };
    const code = 'FF001122';
    rete.scrivi(`gmSessions/${code}`, { gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 2, monsters: [] });
    rete.crea(`gmSessions/${code}/members/io`, { uid: 'io', characterId: 'pg-io', characterName: 'PG' });
    activeSessionSlot().write(JSON.stringify({ code, uid: 'io', gm: false }));
    await changed();
    expect(uno('.session-link').textContent).toContain(code);
    if (tutti('.sheet-initiative-minimized').length) await premi('.sheet-initiative-toggle-btn');
    expect(uno('.sheet-initiative-round-pill').textContent).toContain('2');
    activeSessionSlot().remove();
    await changed();
    expect(tutti('.session-link, .sheet-initiative')).toHaveLength(0);
    expect(testoPagina()).not.toMatch(/ti ha rimosso|sessione è stata eliminata/);
});

it.each([
    ['removed', rimosso],
    ['deleted', 'La sessione è stata eliminata: non sei più collegato.'],
])('QA28 bis: due schede, %s prima o dopo la notifica di uscita', async (reason, message) => {
    for (const storageFirst of [true, false]) {
        preparaTavolo({ round: 6 });
        siede('io', 'Valeros');
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
        expect(uno('.session-link').textContent).toContain(CODICE);
        const signal = () => window.dispatchEvent(new StorageEvent('storage', {
            key: 'pf2e-session-end', newValue: JSON.stringify({ code: CODICE, uid: 'io', reason }),
        }));
        const clear = () => {
            activeSessionSlot().remove();
            window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY }));
        };
        await act(async () => {
            if (storageFirst) clear();
            else {
                rete.togli(`${TAVOLO}/members/io`);
                if (reason === 'deleted') rete.togli(TAVOLO);
            }
        });
        await assesta();
        await act(async () => { signal(); if (!storageFirst) clear(); });
        await assesta();
        expect(testoPagina()).toContain(message);
        expect(tutti('.session-link, .sheet-initiative')).toHaveLength(0);
        await premi(uno('[role="status"] button[aria-label="Chiudi"]'));
        await act(async () => { signal(); });
        expect(testoPagina()).not.toContain(message);
        await riapri();
        expect(testoPagina()).not.toContain(message);
    }
});

it('QA28 bis: il motivo arriva prima di storage e non segue il giocatore al tavolo successivo', async () => {
    await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
    const changed = () => window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY }));
    const signal = (uid: string) => window.dispatchEvent(new StorageEvent('storage', {
        key: 'pf2e-session-end', newValue: JSON.stringify({ code: CODICE, uid, reason: 'removed' }),
    }));
    activeSessionSlot().remove();
    await act(async () => { signal('altro'); });
    expect(testoPagina()).not.toContain(rimosso);
    await act(async () => { signal('io'); changed(); });
    await assesta();
    expect(testoPagina()).toContain(rimosso);
    const code = 'FF001122';
    rete.scrivi(`gmSessions/${code}`, { gmUid: 'gm', monsters: [], round: 2 });
    rete.crea(`gmSessions/${code}/members/io`, { uid: 'io', characterId: 'pg-io', characterName: 'Valeros' });
    activeSessionSlot().write(JSON.stringify({ code, uid: 'io', gm: false }));
    await act(async () => { changed(); signal('io'); });
    await assesta();
    expect(uno('.session-link').textContent).toContain(code);
    expect(testoPagina()).not.toContain(rimosso);
});

it('QA28 ter: eliminazione dal GM, la seconda scheda spiega una volta sola perché è uscita', async () => {
    await apreIlGm();
    const write = vi.spyOn(localStorage, 'setItem');
    await premi(pulsante('Elimina sessione'));
    await premi(pulsante('Sì, elimina per sempre'));
    expect(testoPagina()).toContain(`Sessione ${CODICE} eliminata.`);
    const signals = write.mock.calls.filter(([key]) => key === 'pf2e-session-end');
    expect(signals).toHaveLength(1);
    preparaTavolo();
    await apreIlGm();
    const signal = () => window.dispatchEvent(new StorageEvent('storage', { key: signals[0][0], newValue: signals[0][1] }));
    await act(async () => {
        activeSessionSlot().remove();
        window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY }));
        signal();
    });
    const message = 'La sessione è stata eliminata: non sei più collegato.';
    expect(testoPagina()).toContain(message);
    await premi(uno('[role="status"] button[aria-label="Chiudi"]'));
    await act(async () => { signal(); rete.togli(TAVOLO); });
    await assesta();
    expect(testoPagina()).not.toContain(message);
});

async function openJoin() {
    rete.entra('io');
    writeAuthHint(true, 'io');
    upsertCharacter(guerriero({ id: 'pg-io', name: 'PG' }), { immediate: true });
    await apriApp('/join');
}

const localMember = () => JSON.parse(sessionMemberSlot().read()!);
const playerPath = `${TAVOLO}/members/io`;
it.each(['heartbeatSession', 'sendTacticSignal', 'leaveSession'] as const)('B2006: %s corregge il server anche con la copia locale pulita', async action => {
    rete.entra('io');
    const gm = await import('../services/gmSession');
    gm.activateSession({ code: CODICE, uid: 'io', gm: false });
    sessionMemberSlot().write(JSON.stringify({ uid: 'io', characterId: 'pg-io', characterName: 'Valeros', rollerName: 'Valeros' }));
    rete.scrivi(playerPath, { ...rete.leggi(playerPath), characterName: 'Lia', rollerName: 'old@example.test' });
    await gm[action]('strike-hard');
    await assesta();
    expect(rete.leggi(playerPath)).toMatchObject({ rollerName: 'Valeros', characterName: 'Lia' });
});

it('B2007: iniziativa senza id prima e dopo la rinomina di K@ra', async () => {
    tirato('io', 'K@ra', 22);
    rete.scrivi(playerPath, { ...rete.leggi(playerPath), characterName: 'K@ra', rollerName: 'D@do' });
    await apreIlGm();
    expect(tabella()).toContain('K@ra 22');
    expect(testoPagina()).toContain('D@do');
    await act(async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), characterName: 'Lia', previousNames: ['K@ra'], rollerName: 'K@ra' });
    });
    await assesta();
    expect(tabella()).toContain('Lia 22');
    expect(conTesto('.gm-member-row', 'Lia').textContent).not.toContain('K@ra');
});

it('B2004: il tavolo legge Giocatore anche in iniziativa con un membro vecchio senza nome', async () => {
    rete.crea(playerPath, { uid: 'io', characterId: 'pg-io', characterName: '', rollerName: 'old@example.test', connected: true });
    await apreIlGm();
    expect(tabella()).toContain('Giocatore 0');
    expect(testoPagina()).not.toContain('old@example.test');
});

it.each(['menu', 'join'])('B2000: ingresso da %s senza pubblicare l’indirizzo dell’account', async via => {
    rete.entra('nuovo');
    Object.assign(rete.auth.currentUser!, { displayName: via === 'menu' ? '' : ' alias@example.test ', email: 'nuovo@example.test' });
    writeAuthHint(true, 'nuovo');
    upsertCharacter(guerriero({ id: 'a', name: 'Merisiel' }), { immediate: true });
    await apriApp(via === 'menu' ? '/sheet/a' : '/join');
    if (via === 'menu') {
        await premi('.topbar-menu-btn');
        await scrivi(uno<HTMLInputElement>('.menu-session-entry input'), CODICE);
        await premi('.menu-session-entry button');
    } else {
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        await premi(pulsante('Entra nella sessione'));
    }
    expect(dati('members').find(m => m.uid === 'nuovo')).toMatchObject({ rollerName: 'Merisiel', characterName: 'Merisiel' });
    expect(localMember().rollerName).toBe('Merisiel');
    expect(await leggeUnGiocatore('kyra')).not.toContain('@example.test');
});

const ingresso = 'Sei entrato nella sessione.';
const avvisiIngresso = () => tutti('[role="status"] div').filter(e => e.childElementCount === 0 && e.textContent === ingresso);

async function ingressoDalMenu() {
    rete.togliInSilenzio(playerPath);
    rete.entra('io');
    writeAuthHint(true, 'io');
    upsertCharacter(guerriero({ id: 'pg-io', name: 'PG' }), { immediate: true });
    await apriApp('/sheet/pg-io');
    await premi('.topbar-menu-btn');
    await scrivi(uno<HTMLInputElement>('.menu-session-entry input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi('.menu-session-entry button');
    await scadono();
    expect(testoPagina()).toContain('Errore di connessione alla sessione');
}

async function confermaIngresso() {
    await act(async () => { rete.sblocca(); });
    await assesta();
}

describe('QA28 G: avviso ingresso', () => {
    it('QA29 E5: rimosso durante il rientro, su /join compare solo il messaggio di ingresso', async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        rete.togli(playerPath);
        await confermaIngresso();
        expect(testoPagina()).toContain('Ingresso nella sessione non riuscito.');
        expect(testoPagina()).not.toContain('Operazione fallita');
    });

    it.each([false, true])('coda: tavolo eliminato dopo la scadenza, cambia PG %s', async cambio => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await act(async () => { upsertCharacter(guerriero({ id: 'b', name: 'Ezren' }), { immediate: true }); });
        await riapri();
        await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'pg-io');
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        rete.togli(playerPath);
        rete.togli(TAVOLO);
        if (cambio) await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'b');
        await premi(pulsante('Entra nella sessione'));
        await confermaIngresso();
        expect(testoPagina()).toContain("Non c'è nessuna sessione con questo codice.");
        expect(activeSession()).toBeNull();
        expect(rete.leggi(playerPath)).toBeUndefined();
    });

    it('seguiti 2: rifiuto dopo la scadenza e il ritorno alla home', async () => {
        await ingressoDalMenu();
        await premi(pulsante('Torna alla home'));
        rete.rifiuta('set', 'io');
        await confermaIngresso();
        expect(activeSession()).toBeNull();
        expect(testoPagina()).toContain('Ingresso nella sessione non riuscito.');
        await premi('.gift-notice-close');
        expect(testoPagina()).not.toContain('Ingresso nella sessione non riuscito.');
    });

    it('seguiti 2: dopo la rimozione un nuovo Entra riesce anche con il vecchio rientro in coda', async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        rete.togli(playerPath);
        await premi(pulsante('Entra nella sessione'));
        await confermaIngresso();
        expect(tabella()).toContain('PG 0');
        expect(rete.leggi(playerPath)).toMatchObject({ connected: true, characterName: 'PG' });
        expect(testoPagina()).not.toContain('Ingresso nella sessione non riuscito.');
    });

    it('seguiti 2: la rilettura scaduta non ricrea il membro rimosso dopo il ritorno alla home', async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        // Ritarda la lettura stessa, non la conferma di una foto già presa.
        let riprendi!: () => void;
        const pausa = new Promise<void>(resolve => { riprendi = resolve; });
        const esegui = moduloFirestore.runTransaction;
        const lettura = vi.spyOn(moduloFirestore, 'runTransaction').mockImplementationOnce(async (db, lavoro) => {
            await pausa;
            return esegui(db, lavoro);
        });
        try {
            await premi(pulsante('Entra nella sessione'));
            expect(lettura).toHaveBeenCalledOnce();
            await scadono();
            expect(testoPagina()).toContain('Errore di connessione alla sessione');
            await premi('a[href="/"]');
            rete.togli(playerPath);
        } finally {
            await act(async () => { riprendi(); });
            await assesta();
            await confermaIngresso();
        }
        expect.soft(avvisiIngresso()).toHaveLength(0);
        expect.soft(activeSession()).toBeNull();
        expect.soft(rete.leggi(playerPath)).toBeUndefined();
        expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(playerPath))).toHaveLength(1);
    });

    it.each([true, false])('seguiti 2: altro personaggio al primo clic col rientro in coda, rimozione e reinvito %s', async rimozione => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await act(async () => { upsertCharacter(guerriero({ id: 'b', name: 'Ezren' }), { immediate: true }); });
        await riapri();
        await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'pg-io');
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        if (rimozione) rete.togli(playerPath);
        await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'b');
        await premi(pulsante('Entra nella sessione'));
        await confermaIngresso();
        expect(tabella()).toContain('Ezren 0');
        expect(localMember().characterId).toBe('b');
        expect(rete.leggi(playerPath)).toMatchObject({ connected: true, characterId: 'b', characterName: 'Ezren', previousNames: [] });
        expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(playerPath))).toHaveLength(rimozione ? 2 : 1);
    });

    it('seguiti 2: una rimozione dopo il secondo Entra non viene annullata', async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        await premi(pulsante('Entra nella sessione'));
        rete.togli(playerPath);
        await confermaIngresso();
        expect(activeSession()).toBeNull();
        expect(rete.leggi(playerPath)).toBeUndefined();
        expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(playerPath))).toHaveLength(1);
    });

    it('seguiti 2: rimozione durante il rientro di un giocatore scollegato', async () => {
        rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        await premi('a[href="/"]');
        rete.togli(playerPath);
        await confermaIngresso();
        expect.soft(activeSession()).toBeNull();
        expect.soft(rete.leggi(playerPath)).toBeUndefined();
        expect(testoPagina()).toContain('Ingresso nella sessione non riuscito.');
        await premi(pulsante('Entra nella sessione'));
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        await premi(pulsante('Entra nella sessione'));
        expect(tabella()).toContain('PG 0');
        expect(testoPagina()).not.toContain('Ingresso nella sessione non riuscito.');
    });

    it('dopo aver lasciato /join, un altro codice nel Menu annulla anche la conferma tardiva', async () => {
        rete.togliInSilenzio(playerPath);
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        await premi('a[href="/characters"]');
        await premi('[data-testid="open-character"]');
        await premi('.topbar-menu-btn');
        await scrivi(uno<HTMLInputElement>('.menu-session-entry input'), 'FF001122');
        await premi(pulsante('Torna alla home'));
        await confermaIngresso();
        expect(avvisiIngresso()).toHaveLength(0);
        expect(activeSession()).toBeNull();
    });

    it('dopo aver lasciato il Menu, un altro codice su /join annulla anche la conferma tardiva', async () => {
        await ingressoDalMenu();
        await premi(pulsante('Torna alla home'));
        await premi(pulsante('Entra nella sessione'));
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), 'FF001122');
        await premi('a[href="/"]');
        await confermaIngresso();
        expect(avvisiIngresso()).toHaveLength(0);
        expect(activeSession()).toBeNull();
    });

    it('se torna su /join prima della conferma la pagina mostra già l’ingresso', async () => {
        rete.togliInSilenzio(playerPath);
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        await premi('a[href="/"]');
        await premi(pulsante('Entra nella sessione'));
        expect(uno('.gm-join-form')).toBeTruthy();
        await confermaIngresso();
        expect(tabella()).toContain('PG 0');
        expect(avvisiIngresso()).toHaveLength(0);
    });

    it('dal Menu alla home, un solo avviso anche con dono, chiusura e riconnessione', async () => {
        await ingressoDalMenu();
        await premi(pulsante('Torna alla home'));
        expect(avvisiIngresso()).toHaveLength(0);
        await confermaIngresso();
        expect(activeSession()?.code).toBe(CODICE);
        await act(async () => {
            rete.crea(`${playerPath}/gifts/coin_sale-0001`, { id: 'coin_sale-0001', copper: 250, fromUid: 'kyra', fromName: 'Kyra' });
            window.dispatchEvent(new Event('pf2e-session'));
        });
        await assesta();
        expect(uno('.gift-notice').textContent).toContain('Monete ricevute');
        expect(avvisiIngresso()).toHaveLength(1);
        await premi('.gift-notice-close');
        await act(async () => { rete.stacca(); rete.riattacca(); window.dispatchEvent(new Event('online')); });
        await assesta();
        expect(avvisiIngresso()).toHaveLength(0);
        await riapri();
        expect(activeSession()?.code).toBe(CODICE);
        expect(avvisiIngresso()).toHaveLength(0);
    });

    it('da /join a un’altra pagina, anche dopo un secondo tentativo, scade dopo 8 s', async () => {
        rete.togliInSilenzio(playerPath);
        await openJoin();
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        await premi(pulsante('Entra nella sessione'));
        await premi('a[href="/characters"]');
        const timer = vi.spyOn(window, 'setTimeout');
        await confermaIngresso();
        expect(activeSession()?.code).toBe(CODICE);
        expect(avvisiIngresso()).toHaveLength(1);
        const scadenza = timer.mock.calls.filter(([, ms]) => ms === 8000);
        expect(scadenza).toHaveLength(1);
        await act(async () => { (scadenza[0][0] as () => void)(); });
        expect(avvisiIngresso()).toHaveLength(0);
    });

    it.each(['uscita', 'espulsione', 'eliminazione', 'account', 'tavolo', 'ricarica'])('sparisce subito per %s', async caso => {
        await ingressoDalMenu();
        await premi(pulsante('Torna alla home'));
        await confermaIngresso();
        expect(activeSession()?.code).toBe(CODICE);
        expect(avvisiIngresso()).toHaveLength(1);
        if (caso === 'account') await altraSchedaAccede('bruno');
        else if (caso === 'ricarica') await riapri();
        else await act(async () => {
            if (caso === 'uscita') await (await import('../services/gmSession')).leaveSession();
            if (caso === 'tavolo') {
                const code = 'FF001122';
                rete.scrivi(`gmSessions/${code}`, { gmUid: 'gm', monsters: [] });
                rete.crea(`gmSessions/${code}/members/io`, localMember());
                activeSessionSlot().write(JSON.stringify({ code, uid: 'io', gm: false }));
                window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY }));
            }
            if (caso === 'espulsione' || caso === 'eliminazione') rete.togli(playerPath);
            if (caso === 'eliminazione') rete.togli(TAVOLO);
        });
        await assesta();
        expect(avvisiIngresso()).toHaveLength(0);
    });

    it.each(['normale', 'GM', 'codice', 'personaggio', 'uscita', 'account'])('nessun avviso per %s, poi un ingresso valido', async caso => {
        rete.togliInSilenzio(playerPath);
        await openJoin();
        if (caso === 'personaggio') {
            await act(async () => { upsertCharacter(guerriero({ id: 'b', name: 'Ezren' }), { immediate: true }); });
            await riapri();
            await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'pg-io');
        }
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        if (caso === 'GM') preparaTavolo({ gmUid: 'io' });
        if (caso !== 'normale' && caso !== 'GM') rete.guasta('set', 'appeso');
        await premi(pulsante('Entra nella sessione'));
        await scadono();
        if (caso === 'codice') await scrivi(uno<HTMLInputElement>('.gm-code-input'), 'FF001122');
        if (caso === 'personaggio') await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'b');
        if (caso === 'uscita') await act(async () => { await (await import('../services/gmSession')).leaveSession(); });
        if (caso === 'account') await altraSchedaAccede('bruno');
        await premi('a[href="/"]');
        await confermaIngresso();
        expect(avvisiIngresso()).toHaveLength(0);
        if (caso === 'normale' || caso === 'GM') expect(activeSession()?.gm).toBe(caso === 'GM');
        else expect(activeSession()).toBeNull();
        await altroBrowser();
        preparaTavolo();
        await ingressoDalMenu();
        await premi(pulsante('Torna alla home'));
        await confermaIngresso();
        expect(avvisiIngresso()).toHaveLength(1);
    });
});

it.each(['Entra nella sessione', 'Crea sessione senza GM', 'Crea sessione', 'Entra come GM'])('QA28 D: %s senza rete anche al secondo tentativo', async label => {
    await openJoin();
    if (label === 'Crea sessione' || label === 'Entra come GM') await premi(pulsante('Pannello Game Master'));
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.stacca();
    for (let i = 0; i < 2; i++) {
        await premi(pulsante(label));
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
        expect(testoPagina()).not.toContain('Operazione fallita.');
        expect(pulsante(label).nextElementSibling?.getAttribute('role')).toBe('alert');
    }
});

it('QA28 D: transazione scaduta dal lato SDK', async () => {
    await openJoin();
    const tx = vi.spyOn(moduloFirestore, 'runTransaction').mockRejectedValueOnce(Object.assign(new Error('Request time out'), { code: 'deadline-exceeded' }));
    try {
        await premi(pulsante('Crea sessione senza GM'));
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
    } finally { tx.mockRestore(); }
});

it.each(['conferma', 'altro tavolo', 'altro account', 'uscita', 'ritenta', 'cambia PG', 'cambia codice'] as const)('QA28 D: registrazione scaduta, %s', async caso => {
    rete.togliInSilenzio(playerPath);
    await openJoin();
    if (caso === 'cambia PG') {
        await act(async () => { upsertCharacter(guerriero({ id: 'b', name: 'Ezren' }), { immediate: true }); });
        await riapri();
        await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'pg-io');
    }
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi(pulsante('Entra nella sessione'));
    try {
        await scadono();
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
        if (caso === 'altro tavolo') {
            rete.scrivi('gmSessions/FF001122', { gmUid: 'io', monsters: [], round: 1 });
            await scrivi(uno<HTMLInputElement>('.gm-code-input'), 'FF001122');
            await premi(pulsante('Entra nella sessione'));
        }
        if (caso === 'altro account') await altraSchedaAccede('bruno');
        if (caso === 'cambia PG') await scrivi(uno<HTMLSelectElement>('.gm-join-form select'), 'b');
        if (caso === 'cambia codice') await scrivi(uno<HTMLInputElement>('.gm-code-input'), 'FF001122');
        if (caso === 'uscita') await act(async () => { await (await import('../services/gmSession')).leaveSession(); });
        if (caso === 'ritenta') await premi(pulsante('Entra nella sessione'));
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    if (caso === 'conferma' || caso === 'ritenta') {
        expect(avvisiIngresso()).toHaveLength(0);
        expect(activeSession()?.code).toBe(CODICE);
        expect(testoPagina()).not.toContain('Errore di connessione alla sessione');
        expect(tabella()).toContain('PG 0');
        expect(rete.leggi(playerPath)?.connected).toBe(true);
    } else {
        expect(activeSession()?.code).toBe(caso === 'altro tavolo' ? 'FF001122' : undefined);
        expect(rete.leggi(playerPath)?.connected).not.toBe(true);
        await apreIlGm();
        expect(tabella()).toEqual(['Kyra 0']);
    }
    expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(playerPath))).toHaveLength(1);
});

it('QA28 D: il secondo tentativo identico senza rete conserva la conferma in coda', async () => {
    rete.togliInSilenzio(playerPath);
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi(pulsante('Entra nella sessione'));
    try {
        await scadono();
        rete.stacca();
        await premi(pulsante('Entra nella sessione'));
        await scadono();
    } finally { await act(async () => { rete.riattacca(); rete.sblocca(); }); await assesta(); }
    expect(activeSession()?.code).toBe(CODICE);
    expect(tabella()).toContain('PG 0');
    expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(playerPath))).toHaveLength(1);
});

it('QA28 D: un tentativo superato non cancella dal tavolo il PG disconnesso', async () => {
    rete.scrivi(playerPath, { ...rete.leggi(playerPath), connected: false });
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi(pulsante('Entra nella sessione'));
    try {
        await scadono();
        await altraSchedaAccede('bruno');
        await altraSchedaAccede('io');
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    expect(activeSession()).toBeNull();
    expect(rete.leggi(playerPath)).toMatchObject({ characterName: 'Valeros', connected: false });
    expect(rete.leggi(playerPath)?.left).not.toBe(true);
});

it('QA28 quarto: una pubblicazione ordinaria corregge anche un identificativo rimasto indietro', async () => {
    rete.scrivi(playerPath, { ...rete.leggi(playerPath), characterId: 'old', characterName: 'Kyra' });
    await apreIlGiocatore('io', 'Valeros');
    expect(rete.leggi(playerPath)).toMatchObject({ characterId: 'pg-io', characterName: 'Valeros' });
});

it.each(['/sheet/kyra', '/join'])('QA28 quarto: cambio senza rete da %s, alla riconnessione resta Kyra anche dopo una modifica', async path => {
    rete.scrivi(playerPath, { ...rete.leggi(playerPath), perceptionDC: 31 });
    await apreIlGiocatore('io', 'Valeros', path, { id: 'kyra', name: 'Kyra' });
    const menu = path !== '/join';
    if (menu) await premi('.topbar-menu-btn');
    await act(async () => { rete.stacca(); });
    await premi(pulsante(menu ? 'Usa questa scheda in sessione' : 'Usa questo personaggio'));
    await scadono();
    await act(async () => { rete.riattacca(); });
    await assesta();
    const kyra = { characterId: 'kyra', characterName: 'Kyra' };
    expect.soft(localMember()).toMatchObject(kyra);
    expect(rete.leggi(playerPath)).toMatchObject(kyra);
    expect(rete.leggi(playerPath)).not.toHaveProperty('perceptionDC');
    if (menu) expect(testoPagina()).not.toContain('Usa questa scheda in sessione');
    else expect(uno('a[href="/sheet/kyra"]')).toBeTruthy();
    await act(async () => {
        upsertCharacter(guerriero({ id: 'pg-io', name: 'Valeros' }), { immediate: true });
        upsertCharacter(guerriero({ id: 'kyra', name: 'Kyra II' }), { immediate: true });
        window.dispatchEvent(new Event('pf2e-characters-changed'));
        await new Promise(resolve => setTimeout(resolve, 250));
    });
    await assesta();
    expect(rete.leggi(playerPath)).toMatchObject({ characterId: 'kyra', characterName: 'Kyra II' });
});

it.each([false, true])('QA28 quarto: A, B, A senza rete, uscita prima della conferma %s', async leave => {
    await apreIlGiocatore('io', 'Valeros');
    const { joinSession } = await import('../services/gmSession');
    const initial = localMember();
    await act(async () => { rete.stacca(); });
    for (const [characterId, characterName] of [['a', 'Kyra'], ['b', 'Ezren'], ['a', 'Kyra']]) {
        await act(async () => { void joinSession(CODICE, { ...initial, characterId, characterName }).catch(() => undefined); });
        await assesta();
        await scadono();
    }
    if (leave) await premi(pulsante('Disconnetti'));
    await act(async () => { rete.riattacca(); });
    await assesta();
    expect.soft(rete.leggi(playerPath)).toMatchObject({ characterId: 'a', characterName: 'Kyra', connected: !leave });
    expect(activeSession()?.code).toBe(leave ? undefined : CODICE);
    if (!leave) expect(localMember()).toMatchObject({ characterId: 'a', characterName: 'Kyra' });
});

it('QA28 quarto: dopo Disconnetti resta il codice digitato, al cambio di account sparisce', async () => {
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    await premi(pulsante('Entra nella sessione'));
    await premi(pulsante('Disconnetti'));
    expect.soft(uno<HTMLInputElement>('.gm-code-input').value).toBe(CODICE);
    await act(async () => { rete.accede('kyra'); });
    await assesta();
    await act(async () => { upsertCharacter(guerriero({ id: 'kyra', name: 'Kyra' }), { immediate: true }); });
    await assesta();
    expect(testoPagina()).not.toContain(CODICE);
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
});

it('QA28 quarto: creare un altro tavolo e uscire conserva il codice digitato prima', async () => {
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    await premi(pulsante('Crea sessione senza GM'));
    await premi(pulsante('Disconnetti'));
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(CODICE);
});

// Character saves also use transactions. Count only table creation.
const creazioniTavolo = () => rete.tentativiDi('transazione')
    .filter(t => t.percorsi.some(path => /^gmSessions\/[^/]+$/.test(path)));

it('QA28 quarto: senza risposta dal server il codice in sospeso resta e non nasce un secondo tavolo', async () => {
    await openJoin();
    rete.rifiuta('set', 'io');
    await premi(pulsante('Crea sessione senza GM'));
    const saved = uno<HTMLInputElement>('.gm-code-input').value;
    rete.accetta();
    await act(async () => { rete.stacca(); });
    await premi(pulsante('Crea sessione senza GM'));
    expect(testoPagina()).toContain(saved);
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(saved);
    await act(async () => { rete.riattacca(); });
    await premi(pulsante('Crea sessione senza GM'));
    expect(activeSession()?.code).toBe(saved);
    expect(creazioniTavolo()).toHaveLength(1);
});

it.each(['ricarica', 'crea', 'entra'])('QA28 quarto: tavolo in sospeso sparito dal server, %s scarta il vecchio codice', async action => {
    await openJoin();
    rete.rifiuta('set', 'io');
    await premi(pulsante('Crea sessione senza GM'));
    const old = uno<HTMLInputElement>('.gm-code-input').value;
    expect(old).toMatch(/^[A-F0-9]{8}$/);
    rete.accetta();
    await act(async () => { rete.togli(`gmSessions/${old}`); });
    if (action !== 'crea') {
        if (action === 'ricarica') await riapri();
        else await premi(pulsante('Entra nella sessione'));
        expect.soft(testoPagina()).not.toContain(old);
        expect.soft(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
    }
    await premi(pulsante('Crea sessione senza GM'));
    expect(creazioniTavolo()).toHaveLength(2);
    expect(activeSession()?.code).toBe(creazioniTavolo()[1].percorsi[0].split('/')[1]);
    expect(activeSession()?.code).not.toBe(old);
});

it.each(['Crea sessione senza GM', 'Crea sessione', 'Entra nella sessione'])('QA28 bis: %s blocca il doppio clic fino alla risposta', async label => {
    await openJoin();
    const join = label.startsWith('Entra');
    if (label === 'Crea sessione') await premi(pulsante('Pannello Game Master'));
    if (join) await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta(join ? 'set' : 'transazione', 'appeso');
    const button = pulsante(label);
    try {
        await act(async () => { button.click(); button.click(); });
        await assesta();
        expect.soft(button.disabled).toBe(true);
        expect.soft(button.textContent).toContain(join ? 'Ingresso in corso…' : 'Creazione in corso…');
        expect(activeSession()).toBeNull();
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    expect(activeSession()?.gm).toBe(label === 'Crea sessione');
    expect(join ? rete.tentativiDi('set').filter(t => t.percorsi.includes(`${TAVOLO}/members/io`))
        : creazioniTavolo()).toHaveLength(1);
});

it('QA28 ter: ingresso sospeso, cambio pannello immediato e nuovo tentativo dopo 20 secondi', async () => {
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi(pulsante('Entra nella sessione'));
    try {
        expect.soft(pulsante('Pannello Game Master').disabled).toBe(false);
        expect.soft(pulsante(/Sei il Game Master/).disabled).toBe(false);
        await premi(pulsante('Pannello Game Master'));
        expect.soft(testoPagina()).toContain('Sei un giocatore?');
        await premi(pulsante('Partecipa come Giocatore'));
        await scadono();
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
        expect(uno<HTMLInputElement>('.gm-code-input').disabled).toBe(false);
        expect(uno<HTMLSelectElement>('.gm-join-form select').disabled).toBe(false);
        await premi(pulsante('Entra nella sessione'));
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    expect(activeSession()?.code).toBe(CODICE);
    expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(`${TAVOLO}/members/io`))).toHaveLength(1);
});

it('QA28 ter: cambiare tavolo e uscire prima della risposta impedisce il rientro tardivo', async () => {
    await openJoin();
    await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
    rete.guasta('set', 'appeso');
    await premi(pulsante('Entra nella sessione'));
    const { activateSession, leaveSession } = await import('../services/gmSession');
    await act(async () => {
        activateSession({ code: 'FF001122', uid: 'io', gm: true });
        await leaveSession();
        rete.sblocca();
    });
    await assesta();
    expect(activeSession()).toBeNull();
    expect(pulsante('Entra nella sessione').disabled).toBe(false);
});

it.each(['Crea sessione senza GM', 'Crea sessione'])('QA28 ter: %s con transazione lenta, il secondo tentativo aspetta la prima conferma', async label => {
    await openJoin();
    if (label === 'Crea sessione') await premi(pulsante('Pannello Game Master'));
    rete.guasta('transazione', 'appeso');
    await premi(pulsante(label));
    try {
        await scadono();
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
        await premi(pulsante(label));
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    expect(creazioniTavolo()).toHaveLength(1);
    expect(activeSession()?.code).toBe(creazioniTavolo()[0].percorsi[0].split('/')[1]);
});

it('QA28 ter: senza GM mostra subito il codice e lo recupera dopo la ricarica fino alla chiusura', async () => {
    await openJoin();
    rete.guasta('set', 'appeso');
    await premi(pulsante('Crea sessione senza GM'));
    const code = creazioniTavolo()[0].percorsi[0].split('/')[1];
    expect(testoPagina()).toContain(code);
    expect(testoPagina()).not.toContain('Non sei riuscito');
    await riapri();
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(code);
    expect(testoPagina()).toContain(code);
    expect(testoPagina()).toContain('Hai creato questa sessione ma non sei ancora entrato.');
    await premi(pulsante('Scarta il codice', uno('.gm-session-card')));
    await riapri();
    expect(testoPagina()).not.toContain(code);
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
});

it.each(['appeso', 'scrive-e-tace'] as const)('QA28 ter: ingresso %s, dopo la ricarica il codice recuperato permette di entrare', async fault => {
    await openJoin();
    rete.guasta('set', fault);
    await premi(pulsante('Crea sessione senza GM'));
    const code = creazioniTavolo()[0].percorsi[0].split('/')[1];
    await riapri();
    await premi(pulsante('Entra nella sessione'));
    expect(activeSession()?.code).toBe(code);
    expect(rete.raccolta(`gmSessions/${code}/members`)).toHaveLength(1);
    expect(creazioniTavolo()).toHaveLength(1);
});

it('QA28 ter: Scarta il codice durante la registrazione impedisce di entrare alla conferma tardiva', async () => {
    await openJoin();
    rete.guasta('set', 'appeso');
    await premi(pulsante('Crea sessione senza GM'));
    await premi(pulsante('Scarta il codice', uno('.gm-session-card')));
    await act(async () => { rete.sblocca(); });
    await assesta();
    expect(activeSession()).toBeNull();
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
});

it('QA28 ter: senza GM riprovare dopo la scadenza usa lo stesso tavolo e un solo membro', async () => {
    await openJoin();
    rete.guasta('set', 'appeso');
    await premi(pulsante('Crea sessione senza GM'));
    const code = creazioniTavolo()[0].percorsi[0].split('/')[1];
    try {
        await scadono();
        expect(testoPagina()).toContain('Errore di connessione alla sessione');
        await premi(pulsante('Crea sessione senza GM'));
    } finally { await act(async () => { rete.sblocca(); }); await assesta(); }
    expect(activeSession()?.code).toBe(code);
    expect(creazioniTavolo()).toHaveLength(1);
    expect(rete.tentativiDi('set').filter(t => t.percorsi.includes(`gmSessions/${code}/members/io`))).toHaveLength(1);
    await premi(pulsante('Disconnetti'));
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
    await riapri();
    expect(testoPagina()).not.toContain(code);
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('');
});

it('QA28 ter: il rifiuto dopo la creazione resta al giocatore e registra la causa', async () => {
    await openJoin();
    rete.rifiuta('set', 'io');
    await premi(pulsante('Crea sessione senza GM'));
    expect(testoPagina()).toContain('Non sei riuscito a entrare');
    expect.soft(console.error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ code: 'permission-denied' }));
    await premi(pulsante('Pannello Game Master'));
    expect(testoPagina()).not.toContain('Non sei riuscito a entrare');
    await premi(pulsante('Partecipa come Giocatore'));
    expect(testoPagina()).toContain('Non sei riuscito a entrare');
});

it('QA28 bis: senza GM, se il primo ingresso fallisce il codice creato permette di riprovare', async () => {
    await openJoin();
    rete.rifiuta('set', 'io');
    await premi(pulsante('Crea sessione senza GM'));
    const code = creazioniTavolo()[0].percorsi[0].split('/')[1];
    expect(rete.leggi(`gmSessions/${code}`)).toMatchObject({ gmless: true });
    expect(activeSession()).toBeNull();
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(code);
    expect(testoPagina()).toContain(`Sessione ${code} creata`);
    rete.accetta();
    await premi(pulsante('Entra nella sessione'));
    expect(activeSession()?.code).toBe(code);
    expect(creazioniTavolo()).toHaveLength(1);
});

it('QA28: il codice di un tavolo eliminato spiega che manca la sessione', async () => {
    rete.entra('io');
    writeAuthHint(true, 'io');
    upsertCharacter(guerriero({ id: 'pg-io', name: 'PG' }), { immediate: true });
    await apriApp('/join?code=FF001122');
    await premi(pulsante('Entra nella sessione'));
    expect(testoPagina()).toContain("Non c'è nessuna sessione con questo codice.");
});

it('QA28: il codice recente di un altro account non viene proposto come proprio', async () => {
    await apreIlGm();
    const { joinSessionAsGM, leaveSession } = await import('../services/gmSession');
    await act(async () => {
        await joinSessionAsGM(CODICE);
        await leaveSession();
    });
    await act(async () => { rete.esce(); });
    await assesta();
    await act(async () => { rete.accede('io'); });
    await assesta();
    await premi(pulsante('Pannello Game Master'));
    expect(tutti('.gm-recent-session')).toHaveLength(0);
});

it('QA28: dopo un ingresso da giocatore il GM ritrova solo il proprio codice', async () => {
    await apreIlGm();
    await premi(pulsante('Esci (resta aperta)'));
    const code = 'FF001122';
    rete.scrivi(`gmSessions/${code}`, { gmUid: '', gmless: true, showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [] });
    const { joinSession, leaveSession, joinSessionAsGM } = await import('../services/gmSession');
    await act(async () => {
        await joinSessionAsGM(CODICE);
        await leaveSession();
        await joinSession(code, { uid: 'gm', characterName: 'PG', rollerName: '', characterId: 'pg', connected: true,
            level: 1, dex: 0, perception: 4, ac: 17, classDC: [], fortitudeDC: 16, reflexDC: 14, willDC: 14 });
        await leaveSession();
    });
    await assesta();
    await premi(pulsante('Pannello Game Master'));
    expect(uno('.gm-recent-session').textContent).toContain(CODICE);
});

describe('il GM', () => {
    it('iniziativa segreta di un mostro: i giocatori non ne sanno nulla finche\' il GM non la aggiunge alla tabella', async () => {
        await apreIlGm();
        await apreCreature();
        await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
        expect(registro()).toEqual(['Orco = 17']);
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
        const segreto = async () => {
            const letto = await leggeUnGiocatore('io');
            expect(letto).not.toMatch(/orco/i);
            expect(letto).not.toMatch(valore(17));
        };
        await segreto();
        await premi(pulsante('Tieni segreto'));
        await segreto();
        await premi(pulsante('Aggiungi alla tabella'));
        expect(await leggeUnGiocatore('io')).toMatch(valore(17));
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
        // La Percezione usata resta del GM
        expect(await leggeUnGiocatore('io')).not.toMatch(/initiativeSkill/);
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
        expect(registro()).toEqual([]);
    });

    it('iniziativa pubblica: tabella e registro dicono lo stesso totale a tutti', async () => {
        await apreIlGm();
        await apreCreature();
        await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
        expect([tabella(), registro()]).toEqual([['Orco 17', 'Valeros 0', 'Kyra 0'], ['Orco = 17']]);
        await apreIlGiocatore('io', 'Valeros');
        expect([tabella(), registro()]).toEqual([['Orco 17', 'Valeros 0', 'Kyra 0'], ['Orco = 17']]);
    });

    it('l\'iniziativa scritta a mano per un giocatore vale piu\' del suo tiro, e non tocca gli altri', async () => {
        tirato('io', 'Valeros', 12);
        tirato('kyra', 'Kyra', 14);
        await apreIlGm();
        expect(tabella()).toEqual(['Kyra 14', 'Valeros 12']);
        await iniziativaAMano('Valeros', 21);
        await iniziativaAMano('Kyra', 9);
        expect(tabella()).toEqual(['Valeros 21', 'Kyra 9']);
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toEqual(['Valeros 21', 'Kyra 9']);
    });

    it('«PNG» segna una creatura per tutti, senza toccarne iniziativa e PF, e si toglie', async () => {
        await apreIlGm();
        await apreCreature();
        await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
        await iniziativaAMano('Orco', 15);
        const prima = [tabella(), uno('.gm-hp-bar').textContent];
        await premi(pulsante('Segna come PNG: Orco'));
        expect([tabella(), uno('.gm-hp-bar').textContent]).toEqual(prima);
        expect(uno('.gm-hp-bar').textContent).toContain('30/30');
        await apreIlGiocatore('io', 'Valeros');
        expect(uno('.gm-npc-tag', riga('Orco')).textContent).toBe('PNG');
        await apreIlGm();
        await premi(pulsante('Segna come PNG: Orco'));
        await apreIlGiocatore('io', 'Valeros');
        expect(tutti('.gm-npc-tag')).toEqual([]);
    });

    it('i PF di un mostro restano del GM; se il server li rifiuta restano sul suo computer con l\'avviso, e risalgono quando li accetta', async () => {
        await apreIlGm();
        await apreCreature();
        await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
        const danno = async (n: string) => {
            if (uno('.gm-hp-bar').getAttribute('aria-expanded') !== 'true') await premi(uno('.gm-hp-bar'));
            const campo = uno<HTMLInputElement>('.gm-hp-popover input');
            await scrivi(campo, n);
            await invio(campo);
        };
        await danno('4');
        expect(uno('.gm-hp-bar').textContent).toContain('26/30');
        expect(await leggeUnGiocatore('io')).not.toMatch(/"hp"|"ac"/);
        expect(await leggeUnGiocatore('io')).not.toMatch(valore(26));
        rete.rifiuta('update', 'monsterStats');
        rete.rifiuta('transazione', 'monsterStats');
        await danno('5');
        expect(uno('.gm-hp-bar').textContent).toContain('21/30');
        expect(tutti('.gm-stats-cloud-off')).toHaveLength(1);
        rete.accetta();
        const adesso = Date.now();
        vi.spyOn(Date, 'now').mockReturnValue(adesso + 31000);
        await danno('1');
        expect(uno('.gm-hp-bar').textContent).toContain('20/30');
        expect(tutti('.gm-stats-cloud-off')).toEqual([]);
        // Dopo una ricarica i PF vengono dal server
        await apreIlGm();
        expect(uno('.gm-hp-bar').textContent).toContain('20/30');
        expect(await leggeUnGiocatore('io')).not.toMatch(/"hp"|"ac"/);
    });

    it('«Pulisci tiri» svuota il registro di tutti, segreti compresi', async () => {
        tirato('io', 'Valeros', 12);
        await apreIlGm();
        await apreCreature();
        await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
        expect(registro().sort()).toEqual(['Orco = 17', 'Valeros = 12']);
        await premi(pulsante('Pulisci tiri'));
        expect(registro()).toHaveLength(2);
        await premi(pulsante('Sì, pulisci'));
        expect(registro()).toEqual([]);
        expect([dati('rolls'), dati('gmRolls'), dati('rollSecrets')]).toEqual([[], [], []]);
        await apreIlGiocatore('io', 'Valeros');
        expect(registro()).toEqual([]);
    });

    it('il GM spegne i tiri di tutti: nel registro dei giocatori restano solo le iniziative, finche\' non li riaccende', async () => {
        tirato('io', 'Valeros', 12);
        tirato('kyra', 'Kyra', 14);
        rete.scrivi(`${TAVOLO}/rolls/tiro-kyra`, { ...rete.leggi(`${TAVOLO}/rolls/tiro-kyra`), kind: 'roll', label: 'Atletica' });
        await apreIlGiocatore('io', 'Valeros');
        expect(registro().sort()).toEqual(['Kyra = 14', 'Valeros = 12']);
        await apreIlGm();
        await premi(uno('.gm-inline-check input'));
        await apreIlGiocatore('io', 'Valeros');
        expect(registro()).toEqual(['Valeros = 12']);
        await apreIlGm();
        await premi(uno('.gm-inline-check input'));
        await apreIlGiocatore('io', 'Valeros');
        expect(registro().sort()).toEqual(['Kyra = 14', 'Valeros = 12']);
    });

    it('la Furtivita\' di un giocatore per l\'iniziativa la vede il GM, non gli altri giocatori', async () => {
        tirato('io', 'Valeros', 12);
        rete.scrivi(`${TAVOLO}/rollSecrets/tiro-io`, { id: 'tiro-io', uid: 'io', initiativeSkill: 'stealth' });
        await apreIlGm();
        expect(riga('Valeros').textContent).toContain('Furtività');
        expect(await leggeUnGiocatore('kyra')).not.toMatch(/stealth/);
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toEqual(['Valeros 12', 'Kyra 0']);
        expect(testoPagina()).not.toContain('Furtività');
    });

    it('un\'operazione rifiutata lo dice, e quella dopo parte dal tavolo com\'e\'', async () => {
        await apreIlGm();
        rete.rifiuta('update', CODICE);
        await iniziativaAMano('Valeros', 21);
        expect(testoPagina()).toContain('Operazione fallita.');
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
        rete.accetta();
        await iniziativaAMano('Kyra', 9);
        expect(tabella()).toEqual(['Kyra 9', 'Valeros 0']);
    });
});

describe('il giocatore', () => {
    /** Il GM fa una cosa dal suo computer mentre la pagina del giocatore resta aperta. */
    const ilGm = async (lavoro: () => void) => { await act(async () => { lavoro(); }); await assesta(); };
    const togli = (uid: string) => ilGm(() => { rete.togli(`${TAVOLO}/members/${uid}`); });

    it('entra con il codice e il suo personaggio: il GM e gli altri lo vedono', async () => {
        rete.entra('nuovo');
        writeAuthHint(true, 'nuovo');
        upsertCharacter(guerriero({ id: 'a', name: 'Merisiel' }), { immediate: true });
        await apriApp('/join');
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), 'abcd1234');
        await premi(pulsante('Entra nella sessione'));
        expect(activeSession()).toEqual({ code: CODICE, uid: 'nuovo', gm: false });
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0', 'Merisiel 0']);
        await apreIlGm();
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0', 'Merisiel 0']);
        expect(testoPagina()).toContain('Giocatori (3)');
    });

    it.each([['non esiste', 'FFFF0000', () => undefined], ['e\' in eliminazione', CODICE, () => preparaTavolo({ deleting: true })]])(
        'un tavolo che %s non si apre: resta fuori con l\'errore', async (_caso, codice, prepara) => {
            prepara();
            rete.entra('nuovo');
            writeAuthHint(true, 'nuovo');
            upsertCharacter(guerriero({ id: 'a', name: 'Merisiel' }), { immediate: true });
            await apriApp('/join');
            await scrivi(uno<HTMLInputElement>('.gm-code-input'), codice);
            await premi(pulsante('Entra nella sessione'));
            expect(testoPagina()).toContain("Non c'è nessuna sessione con questo codice.");
            expect([activeSession(), rete.leggi(`gmSessions/${codice}/members/nuovo`)]).toEqual([null, undefined]);
            expect(pulsante('Entra nella sessione').disabled).toBe(false);
        });

    it('rimosso dal GM esce subito, lo sa, tiene la scheda e dopo una ricarica non rientra', async () => {
        await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
        await togli('io');
        expect(testoPagina()).toContain(rimosso);
        expect(testoPagina()).toContain('Valeros');
        expect(testoPagina()).not.toContain('Operazione fallita');
        expect([activeSession(), dati('members').map(m => m.uid)]).toEqual([null, ['kyra']]);
        // I battiti di presenza e le modifiche della scheda non lo rimettono a sedere
        await premi(pulsante('Punto eroe 3 di 3'));
        await act(async () => { await new Promise(r => setTimeout(r, 300)); });
        expect(dati('members').map(m => m.uid)).toEqual(['kyra']);
        await riapri();
        expect(testoPagina()).toContain('Valeros');
        expect([activeSession(), dati('members').map(m => m.uid)]).toEqual([null, ['kyra']]);
    });

    it('rimosso mentre un suo tiro parte: e\' fuori con l\'avviso, senza errori di connessione', async () => {
        await apreIlGiocatore('io', 'Valeros');
        // Il server lo ha gia' tolto, ma l'avviso non e' ancora arrivato alla sua pagina
        rete.rifiuta('set');
        rete.togliInSilenzio(`${TAVOLO}/members/io`);
        // L'errore di connessione non deve comparire nemmeno per un attimo, prima dell'avviso
        const errore = vi.fn();
        window.addEventListener('pf2e-session-error', errore);
        await tiraIniziativa();
        window.removeEventListener('pf2e-session-error', errore);
        expect(console.error).not.toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ code: 'permission-denied' }));
        expect(errore).not.toHaveBeenCalled();
        expect(testoPagina()).toContain(rimosso);
        expect(testoPagina()).not.toContain('Operazione fallita');
        expect([activeSession(), dati('rolls')]).toEqual([null, []]);
    });

    it('un tiro fatto senza rete parte quando la rete torna, una volta sola', async () => {
        await apreIlGiocatore('io', 'Valeros');
        await act(async () => { rete.stacca(); });
        await tiraIniziativa();
        expect(dati('rolls')).toEqual([]);
        await act(async () => { rete.riattacca(); window.dispatchEvent(new Event('online')); });
        await assesta();
        expect(dati('rolls').map(r => [r.uid, r.total])).toEqual([['io', 16]]);
        expect(JSON.parse(localStorage.getItem(OUTBOX) ?? '[]')).toEqual([]);
        expect(tabella()).toEqual(['Valeros 16', 'Kyra 0']);
    });

    it('chi entra nell\'account dopo di lui, sullo stesso browser, non si ritrova seduto al suo tavolo', async () => {
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
        await altraSchedaEsce();
        await altraSchedaAccede('bruno');
        expect([activeSession(), tabella()]).toEqual([null, []]);
        expect(dati('members').map(m => m.uid)).toEqual(['io', 'kyra']);
    });

    it('un suo tiro in attesa non parte con l\'account di chi entra dopo: aspetta che torni lui', async () => {
        const inAttesa = () => (JSON.parse(localStorage.getItem(OUTBOX) ?? '[]') as { roll: { uid: string } }[]).map(q => q.roll.uid);
        const versoIlRegistro = () => rete.tentativi.filter(t => t.percorsi.some(p => p.startsWith(`${TAVOLO}/rolls/`))).length;
        await apreIlGiocatore('io', 'Valeros');
        // Il tiro parte in gruppo con la sua abilita', che legge solo il GM
        rete.rifiuta('commit');
        await tiraIniziativa();
        expect([inAttesa(), dati('rolls')]).toEqual([['io'], []]);
        await altraSchedaEsce();
        rete.accetta();
        const prima = versoIlRegistro();
        await altraSchedaAccede('bruno');
        await act(async () => { window.dispatchEvent(new Event('online')); });
        await assesta();
        // Le regole rifiuterebbero comunque il tiro: qui si guarda che non ci provi nemmeno
        expect([versoIlRegistro() - prima, inAttesa()]).toEqual([0, ['io']]);
        await altraSchedaEsce();
        await altraSchedaAccede('io');
        expect(dati('rolls').map(r => [r.uid, r.total])).toEqual([['io', 16]]);
        expect(inAttesa()).toEqual([]);
    });

    it('il tavolo eliminato lo saluta con il suo motivo, non con «ti ha rimosso»', async () => {
        await apreIlGiocatore('io', 'Valeros');
        await ilGm(() => { rete.togli(`${TAVOLO}/members/io`); rete.togli(TAVOLO); });
        expect(testoPagina()).toContain('La sessione è stata eliminata: non sei più collegato.');
        expect(testoPagina()).not.toContain(rimosso);
        expect(activeSession()).toBeNull();
    });

    it('«Disconnetti» lo lascia al tavolo ma non collegato, e i suoi battiti finiscono', async () => {
        // I 30 secondi fra un battito e l'altro
        const parti = globalThis.setInterval;
        const battiti: (() => void)[] = [];
        vi.stubGlobal('setInterval', (fn: () => void, ms?: number, ...resto: unknown[]) => { if (ms === 30000) battiti.push(fn); return parti(fn, ms, ...resto); });
        await apreIlGiocatore('io', 'Valeros');
        const io = () => rete.leggi(`${TAVOLO}/members/io`)!;
        rete.scrivi(`${TAVOLO}/members/io`, { ...io(), connected: false });
        await act(async () => { battiti.forEach(fn => fn()); });
        await assesta();
        expect(io().connected).toBe(true);
        await premi(pulsante('Disconnetti'));
        expect([io().connected, activeSession()]).toEqual([false, null]);
        await act(async () => { battiti.forEach(fn => fn()); });
        await assesta();
        expect(io().connected).toBe(false);
        await apreIlGm();
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
    });
});

describe('sessione senza GM', () => {
    it('ogni giocatore corregge l\'iniziativa e segna i PNG; gli altri lo vedono', async () => {
        preparaTavolo({ gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), 'Lupo');
        await scrivi(uno<HTMLInputElement>('input[placeholder="Iniziativa"]'), '13');
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
        await iniziativaAMano('Kyra', 18);
        await premi(pulsante('Segna come PNG: Lupo'));
        await altroBrowser();
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toEqual(['Kyra 18', 'Lupo 13', 'Valeros 0']);
        expect(pulsante('Segna come PNG: Lupo').getAttribute('aria-pressed')).toBe('true');
    });
});

it('Pulisci tiri conserva il combattimento, accetta un nuovo tiro e Svuota iniziativa riparte da zero', async () => {
    preparaTavolo({ currentTurn: 'm1', round: 3, monsters: [{ id: 'm1', name: 'Orco', total: 17, isMonster: true, dex: 1, order: 1 }] });
    tirato('io', 'Valeros', 12);
    tirato('kyra', 'Kyra', 20);
    rete.scrivi(`${TAVOLO}/rollSecrets/tiro-io`, { id: 'tiro-io', uid: 'io', initiativeSkill: 'stealth' });
    const pulisci = async () => {
        await premi(pulsante('Pulisci tiri'));
        await premi(pulsante('Sì, pulisci'));
        expect(registro()).toEqual([]);
    };
    await apreIlGm();
    await pulisci();
    expect(tabella()).toEqual(['Kyra 20', 'Orco 17', 'Valeros 12']);
    expect(rete.leggi(TAVOLO)).toMatchObject({ currentTurn: 'm1', round: 3 });
    expect(await leggeUnGiocatore('kyra')).not.toMatch(/stealth|initiativeSkill/);
    await apreIlGiocatore('io', 'Valeros');
    expect(tabella()).toEqual(['Kyra 20', 'Orco 17', 'Valeros 12']);
    await tiraIniziativa();
    expect(tabella()).toEqual(['Kyra 20', 'Orco 17', 'Valeros 16']);
    await apreIlGm();
    await pulisci();
    expect(tabella()).toEqual(['Kyra 20', 'Orco 17', 'Valeros 16']);
    await apreIlGm('/sheet/pg-gm');
    await premi('.sheet-initiative-toggle-btn');
    await premi(uno('[aria-label="Svuota iniziativa"]'));
    await premi(uno('[aria-label="Conferma svuotamento"]'));
    await apreIlGiocatore('kyra', 'Kyra');
    expect(tabella().sort()).toEqual(['Kyra 0', 'Valeros 0']);
});

describe('iniziative concorrenti', () => {
    it('il GM salva due righe prima della risposta del server', async () => {
        await apreIlGm();
        const salva = (nome: string, valore: string) => {
            act(() => uno('button.gm-initiative-score-pill', riga(nome)).click());
            const campo = uno<HTMLInputElement>('.gm-score-input', riga(nome));
            act(() => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, valore);
                campo.dispatchEvent(new Event('input', { bubbles: true }));
            });
            act(() => uno('.gm-score-save', riga(nome)).click());
        };
        salva('Valeros', '21');
        salva('Kyra', '9');
        await assesta();
        expect(tabella()).toEqual(['Valeros 21', 'Kyra 9']);
    });

    it('senza GM le correzioni di due giocatori si incontrano al ritorno della rete, anche con un punto nello uid', async () => {
        preparaTavolo({ gmUid: '', gmless: true });
        rete.togli(`${TAVOLO}/members/io`);
        siede('io.1', 'Valeros');
        await apreIlGiocatore('io.1', 'Valeros');
        rete.stacca();
        await iniziativaAMano('Valeros', 21);
        await apreIlGiocatore('kyra', 'Kyra');
        await iniziativaAMano('Kyra', 9);
        rete.entra('io.1');
        rete.riattacca();
        rete.entra('kyra');
        await assesta();
        expect(tabella()).toEqual(['Valeros 21', 'Kyra 9']);
    });
});

describe('link di invito', () => {
    it.each([true, false])('compila il codice senza entrare, accesso già fatto %s', async collegato => {
        if (collegato) rete.entra('nuovo');
        writeAuthHint(collegato, collegato ? 'nuovo' : undefined);
        upsertCharacter(guerriero({ id: 'a', name: 'Merisiel' }), { immediate: true });
        await apriApp('/join?code=abcd1234');
        if (!collegato) {
            rete.sceltaGoogle = 'nuovo';
            await premi(pulsante('Accedi con Google'));
        }
        expect(uno<HTMLInputElement>('.gm-code-input').value).toBe(CODICE);
        expect(activeSession()).toBeNull();
        await premi(pulsante('Entra nella sessione'));
        expect(activeSession()?.code).toBe(CODICE);
    });

    it('un codice non valido lascia il campo vuoto e modificabile', async () => {
        rete.entra('nuovo');
        writeAuthHint(true, 'nuovo');
        upsertCharacter(guerriero({ id: 'a', name: 'Merisiel' }), { immediate: true });
        await apriApp('/join?code=ABCD1234X');
        const campo = uno<HTMLInputElement>('.gm-code-input');
        expect(campo.value).toBe('');
        expect(testoPagina()).not.toContain('Operazione fallita.');
        await scrivi(campo, CODICE);
        expect(pulsante('Entra nella sessione').disabled).toBe(false);
    });
});

describe('Tesoro del GM', () => {
    const doni = (uid: string) => dati(`members/${uid}/gifts`).map(d => d.copper);
    const dato = () => uno('[data-testid="gm-treasure-given"]').textContent;
    const invia = async (oro: string) => {
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), oro);
        await premi(pulsante('Dai le monete'));
    };
    beforeEach(async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
    });

    it('QA28: Tesoro, 3 mo a testa, 6 nel registro e un solo accredito per ciascun membro', async () => {
        await invia('3');
        expect([doni('io'), doni('kyra')]).toEqual([[300], [300]]);
        expect(dato()).toContain('6 mo');
        const { monete, scheda } = await import('./schedaVeraTestUtils');
        for (const uid of ['io', 'kyra']) {
            await apreIlGiocatore(uid, 'PG', `/sheet/pg-${uid}`, { currency: { pp: 0, gp: 15, sp: 0, cp: 0 } });
            await scheda('gear');
            expect(monete()).toBe(1800);
            expect(doni(uid)).toEqual([]);
            await riapri();
            await scheda('gear');
            expect(monete()).toBe(1800);
        }
    });

    it('senza rete il primo dono non parte al ritorno della connessione, neppure cambiando importo', async () => {
        rete.stacca();
        await invia('3');
        await scadono();
        expect(dato()).toContain('0 mo');
        rete.riattacca();
        await assesta();
        await invia('5');
        expect([doni('io'), doni('kyra')]).toEqual([[500], [500]]);
        expect(dato()).toContain('10 mo');
    });

    it('la conferma tardiva aggiorna il registro una volta anche riaprendo il pannello', async () => {
        rete.guasta('commit', 'appeso');
        rete.guasta('transazione', 'appeso');
        await invia('3');
        await scadono();
        expect(testoPagina()).not.toContain('Consegna non riuscita');
        expect(testoPagina()).toContain('In attesa di conferma');
        await premi('#gm-tab-session');
        await premi('#gm-tab-treasure');
        expect(testoPagina()).toContain('In attesa di conferma');
        expect(uno<HTMLFieldSetElement>('.gm-treasure fieldset').disabled).toBe(true);
        expect(dato()).toContain('0 mo');
        rete.sblocca();
        await assesta();
        expect(testoPagina()).toContain('Monete consegnate.');
        expect(dato()).toContain('6 mo');
        expect([doni('io'), doni('kyra')]).toEqual([[300], [300]]);
    });

    it('risposta persa dopo la consegna, il nuovo tentativo usa gli stessi doni', async () => {
        rete.guasta('commit', 'scrive-e-tace');
        rete.guasta('transazione', 'scrive-e-tace');
        await invia('3');
        expect(testoPagina()).toContain('Consegna non confermata');
        expect(dato()).toContain('0 mo');
        await invia('3');
        expect([doni('io'), doni('kyra')]).toEqual([[300], [300]]);
        expect(dato()).toContain('6 mo');
    });
});

it('Pulisci tiri svuota anche i tiri già visibili di un dispositivo con l’orologio avanti', async () => {
    tirato('io', 'Valeros', 12);
    const percorso = `${TAVOLO}/rolls/tiro-io`;
    rete.scrivi(percorso, { ...rete.leggi(percorso), timestamp: Date.now() + 60000 });
    await apreIlGm();
    expect(registro()).toEqual(['Valeros = 12']);
    await premi(pulsante('Pulisci tiri'));
    await premi(pulsante('Sì, pulisci'));
    expect(registro()).toEqual([]);
    expect(tabella()).toEqual(['Valeros 12', 'Kyra 0']);
});

describe('totali dopo la pulizia', () => {
    const avanti = () => {
        tirato('io', 'Valeros', 9);
        const percorso = `${TAVOLO}/rolls/tiro-io`;
        rete.scrivi(percorso, { ...rete.leggi(percorso), timestamp: Date.now() + 3600000, createdAt: moduloFirestore.serverTimestamp() });
    };
    const pulisci = async () => {
        await premi(pulsante('Pulisci tiri'));
        await premi(pulsante('Sì, pulisci'));
    };
    it('dopo Pulisci tiri il 16 del secondo dispositivo supera il 9 con orologio avanti', async () => {
        avanti();
        await apreIlGm();
        await pulisci();
        expect(tabella()).toContain('Valeros 9');
        await apreIlGiocatore('io', 'Valeros');
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 16');
    });

    it.each(['solo', 'poi pulisci', 'senza GM'])('Svuota iniziativa esclude il 9 futuro anche alla riapertura, %s', async caso => {
        avanti();
        if (caso === 'senza GM') {
            preparaTavolo({ gmUid: '', gmless: true });
            await apreIlGiocatore('kyra', 'Kyra');
        } else await apreIlGm();
        expect(tabella()).toContain('Valeros 9');
        if (caso !== 'senza GM') await premi('#gm-tools-btn');
        await premi(pulsante('Svuota iniziativa'));
        await premi(pulsante('Sì, svuota'));
        if (caso === 'poi pulisci') await pulisci();
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toContain('Valeros 0');
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 16');
    });

    it('seguiti 2: dopo la rinomina resta il tiro senza id della pagina vecchia, anche dopo Pulisci', async () => {
        tirato('io', 'Valeros', 19);
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toContain('Valeros 19');
        await act(async () => {
            upsertCharacter(guerriero({ id: 'pg-io', name: 'Luna' }), { immediate: true });
            window.dispatchEvent(new Event('pf2e-characters-changed'));
            await new Promise(resolve => setTimeout(resolve, 250));
        });
        await assesta();
        expect(tabella()).toContain('Luna 19');
        await premi(pulsante('Disconnetti'));
        await scrivi(uno<HTMLInputElement>('.gm-code-input'), CODICE);
        await premi(pulsante('Entra nella sessione'));
        expect.soft(tabella()).toContain('Luna 19');
        await apreIlGm();
        expect.soft(tabella()).toContain('Luna 19');
        await pulisci();
        expect(tabella()).toContain('Luna 19');
    });

    it.each([false, true])('QA28 D: un altro PG dopo la rimozione non eredita il tiro, pulizia dopo il rientro %s', async pulizia => {
        tirato('io', 'Valeros', 9);
        await apreIlGm();
        await premi(pulsante('Rimuovi dalla sessione: Valeros'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        await altroBrowser();
        rete.entra('io');
        writeAuthHint(true, 'io');
        upsertCharacter(guerriero({ id: 'nuovo', name: 'Merisiel' }), { immediate: true });
        await apriApp('/join?code=ABCD1234');
        await premi(pulsante('Entra nella sessione'));
        if (pulizia) { await apreIlGm(); await pulisci(); }
        expect(tabella()).toContain('Merisiel 0');
    });

    it('Pulisci tiri lascia a zero il giocatore rimosso quando rientra col codice', async () => {
        tirato('io', 'Valeros', 9);
        await apreIlGm();
        await premi(pulsante('Rimuovi dalla sessione: Valeros'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        await pulisci();
        await altroBrowser();
        rete.entra('io');
        writeAuthHint(true, 'io');
        upsertCharacter(guerriero({ id: 'pg-io', name: 'Valeros' }), { immediate: true });
        await apriApp('/join?code=ABCD1234');
        await premi(pulsante('Entra nella sessione'));
        expect(tabella()).toContain('Valeros 0');
    });
});

describe('consegne da verificare', () => {
    const oro = () => uno<HTMLInputElement>('#gm-treasure-gp');
    const dato = () => uno('[data-testid="gm-treasure-given"]').textContent;
    const doni = (uid: string) => dati(`members/${uid}/gifts`).map(d => d.copper);
    const invia = () => premi(pulsante('Dai le monete'));
    const destinatari = () => tutti<HTMLInputElement>('.gm-treasure input[type="checkbox"]');
    beforeEach(async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
        await scrivi(oro(), '3');
    });

    it('«È arrivata» registra senza rinviare e libera gli id per altre 3 mo', async () => {
        rete.guasta('transazione', 'scrive-e-tace');
        await invia();
        expect(testoPagina()).toContain('Consegna non confermata');
        await premi(pulsante('È arrivata'));
        expect(dato()).toContain('6 mo');
        expect(doni('io')).toEqual([300]);
        await scrivi(oro(), '3');
        await invia();
        expect(doni('io')).toEqual([300, 300]);
        expect(dato()).toContain('12 mo');
    });

    it('Dai le monete avverte che riprova e conserva entrambe le quote anche togliendo una spunta', async () => {
        rete.guasta('transazione', 'scrive-e-tace');
        await invia();
        await premi(destinatari()[1]);
        expect.soft(testoPagina()).toContain('Riproverai la consegna intera');
        expect.soft(uno('[data-testid="gm-treasure-plan"]').textContent).toContain('Totale: 6 mo');
        await invia();
        expect(dato()).toContain('6 mo');
        expect([doni('io'), doni('kyra')]).toEqual([[300], [300]]);
        expect(rete.tentativiDi('transazione').at(-1)?.percorsi).toHaveLength(2);
    });

    it.each([['negato', 'Consegna non riuscita'], ['scrive-e-tace', 'Consegna non confermata']] as const)(
        'risposta %s su un’altra linguetta, al ritorno ritrovo avviso e quote', async (guasto, avviso) => {
            await premi(destinatari()[1]);
            await premi(uno('.gm-treasure input[type="radio"]:not(:checked)'));
            rete.guasta('transazione', guasto);
            act(() => {
                pulsante('Dai le monete').click();
                uno('#gm-tab-session').click();
            });
            await assesta();
            expect(tutti('#gm-treasure-gp')).toHaveLength(0);
            await premi('#gm-tab-treasure');
            expect(testoPagina()).toContain(avviso);
            expect(oro().value).toBe('3');
            expect(destinatari().map(c => c.checked)).toEqual([true, false]);
            expect(tutti<HTMLInputElement>('.gm-treasure input[type="radio"]')[1].checked).toBe(true);
            if (guasto === 'negato') await invia();
            else await premi(pulsante('Riprova'));
            expect([doni('io'), doni('kyra')]).toEqual([[300], []]);
            expect(dato()).toContain('3 mo');
        });
});

describe('invito durante una sessione', () => {
    it('se è per un altro tavolo avvisa prima di disconnettersi e poi lascia il codice pronto', async () => {
        await apreIlGiocatore('io', 'Valeros', '/join?code=ff001122');
        expect(testoPagina()).toContain('Hai un invito per un altro tavolo');
        expect(testoPagina()).toContain('FF001122');
        expect(activeSession()?.code).toBe(CODICE);
        await premi(pulsante('Disconnetti'));
        expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('FF001122');
        expect(activeSession()).toBeNull();
    });

    it.each(['abcd1234', 'invalido'])('nessun avviso per %s', async codice => {
        await apreIlGiocatore('io', 'Valeros', `/join?code=${codice}`);
        expect(testoPagina()).not.toContain('Hai un invito per un altro tavolo');
    });
});

describe('verifiche dopo la riapertura del Tesoro', () => {
    it('mantiene le quote tornando alla linguetta anche con lo spazio locale esaurito', async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), '3');
        const scrittura = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        rete.guasta('transazione', 'scrive-e-tace');
        await premi(pulsante('Dai le monete'));
        await premi('#gm-tab-session');
        scrittura.mockRestore();
        await premi('#gm-tab-treasure');
        expect(uno<HTMLInputElement>('#gm-treasure-gp').value).toBe('3');
        await premi(pulsante('Riprova'));
        expect(dati('members/io/gifts').map(d => d.copper)).toEqual([300]);
        expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('6 mo');
    });

    it('ricarica, ritentativo rifiutato, poi conferma a mano delle quote originali al livello originale', async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
        await scrivi(uno<HTMLInputElement>('#gm-treasure-level'), '3');
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), '7');
        await premi(tutti('.gm-treasure input[type="radio"]')[1]);
        rete.guasta('transazione', 'scrive-e-tace');
        await premi(pulsante('Dai le monete'));
        await riapri();
        await premi('#gm-tab-treasure');
        await premi(tutti('.gm-treasure input[type="checkbox"]')[0]);
        rete.guasta('transazione', 'negato');
        await premi(pulsante('Dai le monete'));
        expect(testoPagina()).toContain('Consegna non riuscita');
        await premi(pulsante('È arrivata'));
        expect(uno<HTMLInputElement>('#gm-treasure-level').value).toBe('3');
        expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('7 mo');
        expect(dati('members/io/gifts').map(d => d.copper)).toEqual([350]);
    });
});

it('anche il GM ritrova il codice invitato quando esce', async () => {
    await apreIlGm('/join?code=ff001122');
    expect(testoPagina()).toContain('Hai un invito per un altro tavolo');
    await premi(pulsante('Esci (resta aperta)'));
    expect(uno<HTMLInputElement>('.gm-code-input').value).toBe('FF001122');
});

describe('Tesoro tra rimozioni, linguette e schede', () => {
    const chiave = `pf2e-gm-treasure-pending-${CODICE}`;
    const registro = `pf2e-gm-treasure-${CODICE}`;
    const dato = () => uno('[data-testid="gm-treasure-given"]').textContent;
    const doni = (uid: string) => dati(`members/${uid}/gifts`).map(d => d.copper);
    const invia = async (mo: string) => {
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), mo);
        await premi(pulsante('Dai le monete'));
    };
    const sospendi = async () => {
        rete.guasta('transazione', 'senza-rete');
        await invia('3');
        expect(dato()).toContain('0 mo');
    };
    const altraScheda = async (key: string, value: string | null, avvisa = true) => {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
        if (avvisa) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key, newValue: value })); });
    };
    beforeEach(async () => { await apreIlGm(); await premi('#gm-tab-treasure'); });

    it('Riprova conserva gli id dei presenti e conta solo le quote inviate', async () => {
        await sospendi();
        const [percorso] = rete.tentativiDi('transazione').at(-1)!.percorsi;
        await premi('#gm-tab-session');
        await premi(pulsante('Rimuovi dalla sessione: Kyra'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        await premi('#gm-tab-treasure');
        expect.soft(testoPagina()).toContain('Non più al tavolo: Kyra');
        expect.soft(uno('[data-testid="gm-treasure-plan"]').textContent).toContain('Totale: 3 mo');
        await premi(pulsante('Riprova'));
        expect([doni('io'), doni('kyra')]).toEqual([[300], []]);
        expect(rete.leggi(percorso)?.copper).toBe(300);
        expect(dato()).toContain('3 mo');
        expect(localStorage.getItem(chiave)).toBeNull();
    });

    it('un membro disconnesso resta tra i destinatari del ritentativo', async () => {
        await sospendi();
        const path = `${TAVOLO}/members/kyra`;
        await act(async () => { rete.scrivi(path, { ...rete.leggi(path), connected: false }); });
        await assesta();
        await premi(pulsante('Riprova'));
        expect([doni('io'), doni('kyra')]).toEqual([[300], [300]]);
        expect(dato()).toContain('6 mo');
    });

    it('se sono usciti tutti si può annullare o confermare lo scarto senza registrare', async () => {
        await sospendi();
        await act(async () => { for (const uid of ['io', 'kyra']) rete.togli(`${TAVOLO}/members/${uid}`); });
        await assesta();
        expect.soft(pulsante('Riprova').disabled).toBe(true);
        await premi(pulsante('Non è arrivata'));
        expect(testoPagina()).toContain('un nuovo invio la raddoppia');
        await premi(pulsante('Annulla', uno('.gm-treasure')));
        await premi(pulsante('Non è arrivata'));
        await premi(pulsante('Scarta'));
        expect(localStorage.getItem(chiave)).toBeNull();
        expect(dato()).toContain('0 mo');
        expect(rete.tentativiDi('transazione')).toHaveLength(1);
    });

    it('le 5 mo non cancellano le 3 mo dell’altra scheda anche prima dell’evento storage', async () => {
        await sospendi();
        const prima = localStorage.getItem(chiave)!;
        await premi('#gm-tab-session');
        await altraScheda(chiave, null, false);
        await premi('#gm-tab-treasure');
        await altraScheda(chiave, prima, false);
        await invia('5');
        expect(dato()).toContain('10 mo');
        expect(JSON.parse(localStorage.getItem(chiave)!).deliveries).toEqual(JSON.parse(prima).deliveries);
        await premi(pulsante('Riprova'));
        expect(doni('io')).toEqual([500, 300]);
        expect(dato()).toContain('16 mo');
    });

    it('storage aggiorna le consegne e il registro a pannello aperto', async () => {
        await sospendi();
        const prima = localStorage.getItem(chiave)!;
        await altraScheda(chiave, null);
        expect.soft(testoPagina()).not.toContain('Consegna non confermata');
        await altraScheda(chiave, prima);
        expect(testoPagina()).toContain('Consegna non confermata');
        await altraScheda(registro, JSON.stringify([JSON.parse(prima).deliveries[0].entry]));
        expect(dato()).toContain('6 mo');
    });

    it('È arrivata dopo il cambio linguetta torna a tutti i connessi', async () => {
        await sospendi();
        await premi('#gm-tab-session');
        await premi('#gm-tab-treasure');
        await act(async () => { siede('merisiel', 'Merisiel'); });
        await assesta();
        await premi(pulsante('È arrivata'));
        expect.soft(tutti<HTMLInputElement>('.gm-treasure input[type="checkbox"]').map(c => c.checked)).toEqual([true, true, true]);
        await invia('2');
        expect(doni('merisiel')).toEqual([200]);
    });

    it.each(['È arrivata', 'Non è arrivata', 'Riprova'])('vecchi id senza consegna, %s', async scelta => {
        await premi('#gm-tab-session');
        await altraScheda(chiave, JSON.stringify({ 'io|300': 'vecchio-id', 'kyra|300': 'altro-id', 'item|io|lib:a|1': 'gm-item-12345678' }));
        await premi('#gm-tab-treasure');
        expect(uno('.gm-treasure [role="alert"]').textContent).toContain('Valeros, Kyra');
        await premi(pulsante(scelta));
        if (scelta === 'Non è arrivata') await premi(pulsante('Scarta'));
        expect(dato()).toContain(scelta === 'Non è arrivata' ? '0 mo' : '6 mo');
        expect(JSON.parse(localStorage.getItem(chiave)!)).toEqual({ 'item|io|lib:a|1': 'gm-item-12345678' });
        expect(rete.leggi(`${TAVOLO}/members/io/gifts/coin_vecchio-id`)?.copper).toBe(scelta === 'Riprova' ? 300 : undefined);
        await invia('3');
        expect(dati('members/io/gifts').at(-1)?.id).not.toBe('coin_vecchio-id');
    });
    it('Dai le monete dopo la rimozione non ridivide il totale tra i rimasti', async () => {
        await premi(tutti('.gm-treasure input[type="radio"]')[1]);
        await sospendi();
        await act(async () => { rete.togli(`${TAVOLO}/members/kyra`); });
        await assesta();
        expect(uno('[data-testid="gm-treasure-plan"]').textContent).toContain('Totale: 1 mo, 5 ma');
        await premi(pulsante('Dai le monete'));
        expect(doni('io')).toEqual([150]);
        expect(dato()).toContain('1,5 mo');
    });
    it('una risposta tardiva non cancella la consegna sospesa nel frattempo altrove', async () => {
        await sospendi();
        const prima = localStorage.getItem(chiave)!;
        await altraScheda(chiave, null);
        rete.guasta('transazione', 'appeso');
        await invia('5');
        const corrente = JSON.parse(localStorage.getItem(chiave)!);
        const altra = JSON.parse(prima);
        await altraScheda(chiave, JSON.stringify({ ...corrente, ...altra, deliveries: [...corrente.deliveries, ...altra.deliveries] }));
        rete.sblocca();
        await assesta();
        expect(JSON.parse(localStorage.getItem(chiave)!)).toEqual(altra);
        expect(dato()).toContain('10 mo');
        await premi(pulsante('Non è arrivata'));
        await premi(pulsante('Scarta'));
        expect(dato()).toContain('10 mo');
        expect(localStorage.getItem(chiave)).toBeNull();
    });
});

describe('Iniziativa dalla pagina di accesso', () => {
    it.each(['incredible-initiative', '2kwXTUjYYhoAGySr'])('11 + 5 + 2 − 1 con %s e Spaventato', async featId => {
        await apreIlGiocatore('io', 'Valeros', '/join', {
            feats: [{ featId, level: 1, source: 'class' }], conditions: [{ id: 'frightened', value: 1 }],
        });
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 17');
    });

    it('Furtività scelta sulla scheda arriva solo al GM', async () => {
        await apreIlGiocatore('io', 'Valeros', '/join', { initiativeSkill: 'stealth', initiativeRequirementsMet: true });
        await tiraIniziativa();
        expect(dati('rollSecrets')).toMatchObject([{ initiativeSkill: 'stealth' }]);
        expect(await leggeUnGiocatore('kyra')).not.toMatch(/stealth|Furtività/i);
        expect(tabella()).toContain('Valeros 12');
    });

    it('stabilizzare sostituisce un solo dado anche dopo la riapertura', async () => {
        await apreIlGiocatore('io', 'Valeros', '/join', {
            level: 2, feats: [{ featId: 'chronoskimmer-dedication', level: 2, source: 'class', choiceMap: { chronoskimmerDedication: 'stabilize' } }],
        });
        await tiraIniziativa();
        expect(dati('rolls')).toMatchObject([{ total: 16, rolls: [] }]);
        await riapri();
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 17');
    });

    it.each([true, false])('piano di battaglia, requisiti confermati %s', async conferma => {
        await apreIlGiocatore('io', 'Valeros', '/join', {
            level: 2, backgroundId: 'OL58pki9nNu608hp', feats: [{ featId: 'qvLcZGsV0HP2O0CG', level: 2, source: 'class' }],
            initiativeSkill: 'warfare-lore', initiativeRequirementsMet: conferma, initiativePreparedTotal: 23, initiativeUseBattlePlan: true,
        });
        if (conferma) {
            await tiraIniziativa();
            expect(tabella()).toContain('Valeros 23');
        } else expect(pulsante('Iniziativa').disabled).toBe(true);
    });
});

describe('scritture del tavolo da due dispositivi', () => {
    const orco = { id: 'm', isMonster: true, name: 'Orco', total: 13, dex: 1, order: 1 };
    const aggiungi = async (nome: string) => {
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), nome);
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
    };
    it.each(['aggiunge', 'modifica', 'toglie'])('senza GM Kyra %s mentre Valeros aggiunge un Lupo', async azione => {
        preparaTavolo({ gmUid: '', gmless: true, monsters: [orco] });
        await apreIlGiocatore('io', 'Valeros');
        const prima = await moduloFirestore.getDoc(moduloFirestore.doc({}, TAVOLO));
        await aggiungi('Lupo');
        await apreIlGiocatore('kyra', 'Kyra');
        // La lettura non transazionale era partita prima del salvataggio del Lupo.
        const leggi = moduloFirestore.getDoc;
        const ritardo = vi.spyOn(moduloFirestore, 'getDoc').mockImplementation(r => r.percorso === TAVOLO ? Promise.resolve(prima) : leggi(r));
        try {
            if (azione === 'aggiunge') await aggiungi('Goblin');
            else if (azione === 'modifica') await iniziativaAMano('Orco', 18);
            else {
                await premi(uno('.gm-row-toggle', riga('Orco')));
                await premi(pulsante('Rimuovi: Orco'));
            }
        } finally { ritardo.mockRestore(); }
        expect(tabella()).toContain('Lupo 0');
        if (azione === 'toglie') expect(tabella()).not.toContain('Orco 13');
        else expect(tabella()).toContain(azione === 'aggiunge' ? 'Goblin 0' : 'Orco 18');
    });
    it('una correzione in ritardo non resuscita una riga rimossa', async () => {
        preparaTavolo({ monsters: [orco] });
        await apreIlGm();
        await premi(uno('button.gm-initiative-score-pill', riga('Orco')));
        await scrivi(uno<HTMLInputElement>('.gm-score-input', riga('Orco')), '22');
        const salva = uno('.gm-score-save', riga('Orco'));
        await act(async () => { salva.click(); preparaTavolo(); });
        await assesta();
        expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
    });
});

describe('orologio del GM avanti di un minuto', () => {
    it.each(['initiativeClearedAt', 'rollsClearedAt'])('il nuovo tiro conta subito dopo %s', async campo => {
        tirato('io', 'Valeros', 9);
        await apreIlGm();
        const ora = Date.now();
        const avanti = vi.spyOn(Date, 'now').mockReturnValue(ora + 60000);
        try {
            if (campo === 'initiativeClearedAt') {
                await premi('#gm-tools-btn');
                await premi(pulsante('Svuota iniziativa'));
                await premi(pulsante('Sì, svuota'));
            } else {
                await premi(pulsante('Pulisci tiri'));
                await premi(pulsante('Sì, pulisci'));
            }
        } finally { avanti.mockRestore(); }
        // Il finto usa Date.now anche per il server. Riporta alla sua ora solo i timbri del server.
        const stato = rete.leggi(TAVOLO)!;
        const timbro = typeof stato[campo] === 'object' ? campo : campo + 'Server';
        rete.scrivi(TAVOLO, { ...stato, [timbro]: moduloFirestore.serverTimestamp() });
        await apreIlGiocatore('io', 'Valeros');
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 16');
        expect(registro()).toContain('Valeros = 16');
    });
});

// Lettori estratti da c61cc2541, gmSessionLogic.ts e turnEffects.ts.
function lettorePrecedente(rolls: SessionRoll[], clearedAt?: number, saved?: Record<string, { total: number; timestamp: number }>) {
    const latest = new Map<string, { total: number; timestamp: number; initiativeSkill?: string }>();
    for (const [uid, value] of Object.entries(saved ?? {})) {
        if (!clearedAt || value.timestamp > clearedAt) latest.set(uid, value);
    }
    for (const roll of rolls) {
        if (roll.kind !== 'initiative' || roll.visibility === 'gm' || roll.monsterId || roll.groupResult) continue;
        const received = roll.createdAt?.toMillis?.();
        const timestamp = Math.min(roll.timestamp ?? 0, received ?? Infinity);
        if ((clearedAt && timestamp <= clearedAt) || timestamp < (latest.get(roll.uid)?.timestamp ?? 0)) continue;
        latest.set(roll.uid, { total: roll.total, timestamp, initiativeSkill: roll.initiativeSkill || 'perception' });
    }
    return latest;
}
function finePrecedente(prev: { initiativeClearedAt?: number }, next: { initiativeClearedAt?: number }) {
    return next.initiativeClearedAt !== undefined && next.initiativeClearedAt !== prev.initiativeClearedAt;
}

describe('sesto giro e successivi', () => {
    const svuota = async () => {
        if (activeSession()?.gm) await premi('#gm-tools-btn');
        await premi(pulsante('Svuota iniziativa'));
        await premi(pulsante('Sì, svuota'));
    };
    const pulisci = async () => {
        await premi(pulsante('Pulisci tiri'));
        await premi(pulsante('Sì, pulisci'));
    };
    const aggiungi = async (nome = 'Lupo') => {
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), nome);
        await scrivi(uno<HTMLInputElement>('.gm-join-form input[type="number"]'), '13');
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
    };
    const senzaGm = async () => {
        preparaTavolo({ gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
    };
    const orco = async () => {
        await apreCreature();
        await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
    };
    const danno = async (n: number) => {
        if (uno('.gm-hp-bar').getAttribute('aria-expanded') !== 'true') await premi(uno('.gm-hp-bar'));
        const campo = uno<HTMLInputElement>('.gm-hp-popover input');
        await scrivi(campo, String(n));
        await invio(campo);
    };
    const passaTempo = async (ms: number) => {
        await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
        await assesta();
    };
    const uscita = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    const attesa = 'Modifiche ai mostri in attesa';

    // Lettura di riserva dell'iniziativa o letture di «Pulisci tiri».
    function trattieniLettura(registro = false) {
        let libera!: () => void;
        const pausa = new Promise<void>(resolve => { libera = resolve; });
        const metodo = registro ? 'getDocsFromServer' : 'getDoc';
        const leggi = moduloFirestore[metodo];
        vi.spyOn(moduloFirestore, metodo).mockImplementation(async ref => {
            if (registro || ref.percorso === TAVOLO) await pausa;
            return leggi(ref);
        });
        return async () => { await act(async () => { libera(); }); await assesta(); };
    }

    // Il batch è già nella vista del GM, ma manca ancora la risposta del server.
    function trattieniSvuotamento(rifiuto = false) {
        rete.guasta('commit', 'appeso');
        return async () => {
            if (rifiuto) rete.rifiuta('commit', CODICE);
            try { rete.sblocca(); await assesta(); } finally { rete.accetta(); }
        };
    }

    function sospendiNotificheTavolo() {
        const ascolta = moduloFirestore.onSnapshot;
        let sospese = false;
        vi.spyOn(moduloFirestore, 'onSnapshot').mockImplementation((ref, ...args) => {
            if (ref.percorso === TAVOLO) {
                const i = args.findIndex(a => typeof a === 'function');
                const consegna = args[i] as (foto: unknown) => void;
                args[i] = (foto: unknown) => { if (!sospese) consegna(foto); };
            }
            return ascolta(ref, ...args);
        });
        return (valore: boolean) => { sospese = valore; };
    }

    describe('dodicesimo giro', () => {
        const su = () => premi(uno("[aria-label=\"Sposta su nell'iniziativa\"]", riga('Kyra')));
        const ordine = TAVOLO + '/order/manual';
        const assegna = async () => {
            await iniziativaAMano('Valeros', 14);
            await iniziativaAMano('Kyra', 9);
            await premi(uno('.gm-set-turn-btn', riga('Kyra')));
            await premi(pulsante('+', uno('.gm-round-controls')));
        };
        const verificaTurno = () => {
            expect.soft(uno('.gm-round-number').textContent).toBe('2');
            expect.soft(riga('Kyra').classList.contains('gm-combatant-current')).toBe(true);
        };

        it.each(['senza rete', 'lettura lenta', 'senza GM'])('due frecce dopo Svuota, Kyra sale subito di un posto a clic, %s', async caso => {
            rete.scrivi(TAVOLO + '/members/ezren', { ...rete.leggi(TAVOLO + '/members/io'), uid: 'ezren', characterName: 'Ezren', dex: 2 });
            if (caso === 'senza GM') await senzaGm();
            else await apreIlGm();
            const libera = trattieniLettura();
            if (caso === 'senza rete') rete.stacca();
            const finale = ['Kyra 0', 'Ezren 0', 'Valeros 0'];
            try {
                await svuota();
                expect(tabella()).toEqual(['Ezren 0', 'Valeros 0', 'Kyra 0']);
                await su();
                expect.soft(tabella()).toEqual(['Ezren 0', 'Kyra 0', 'Valeros 0']);
                await su();
                expect.soft(tabella()).toEqual(finale);
            } finally { rete.riattacca(); await libera(); }
            expect.soft(tabella()).toEqual(finale);
            if (caso === 'senza GM') await apreIlGiocatore('kyra', 'Kyra');
            else await apreIlGm();
            expect(tabella()).toEqual(finale);
        });

        it.each([false, true])('il clic consegna il gruppo senza getDoc, restano 14, 9, turno e round, senza GM %s', async senza => {
            if (senza) await senzaGm();
            else await apreIlGm();
            const libera = trattieniLettura();
            const prima = rete.tentativi.length;
            try {
                if (!senza) await premi('#gm-tools-btn');
                await premi(pulsante('Svuota iniziativa'));
                act(() => { pulsante('Sì, svuota').click(); });
                const gruppo = rete.tentativi.slice(prima).find(t => t.percorsi.includes(ordine));
                expect.soft(gruppo?.percorsi).toEqual(expect.arrayContaining([TAVOLO, ordine]));
                if (senza) expect.soft(gruppo?.percorsi).toHaveLength(2);
                await assesta();
                expect.soft(vi.mocked(moduloFirestore.getDoc).mock.calls.filter(([r]) => r.percorso === TAVOLO)).toEqual([]);
                await assegna();
                verificaTurno();
            } finally { await libera(); }
            expect.soft(tabella()).toEqual(['Valeros 14', 'Kyra 9']);
            verificaTurno();
            if (senza) await apreIlGiocatore('kyra', 'Kyra');
            else await apreIlGm();
            expect.soft(tabella()).toEqual(['Valeros 14', 'Kyra 9']);
            verificaTurno();
        });

        it('Svuota rifiutato ripristina anche i PF e conserva freccia, punteggi, turno e round', async () => {
            await apreIlGm();
            await orco();
            await danno(5);
            rete.stacca();
            rete.guasta('commit', 'negato');
            try {
                await svuota();
                expect.soft(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
                await assegna();
                await su();
                expect.soft(tabella()).toEqual(['Kyra 9', 'Valeros 14']);
            } finally { rete.riattacca(); await assesta(); }
            const verifica = () => {
                expect.soft(tabella()).toEqual(['Kyra 9', 'Valeros 14', 'Orco 0']);
                expect.soft(uno('.gm-hp-bar').textContent).toContain('25/30');
                verificaTurno();
            };
            verifica();
            await apreIlGm();
            verifica();
        });

        it('due Svuota in attesa, il secondo azzera solo i comandi che lo precedono', async () => {
            await apreIlGm();
            const libera = trattieniSvuotamento();
            try {
                await svuota();
                await assegna();
                await su();
                await svuota();
                expect.soft(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
                expect.soft(tutti('.gm-combatant-current')).toHaveLength(0);
                await iniziativaAMano('Kyra', 19);
            } finally { await libera(); }
            expect.soft(tabella()).toEqual(['Kyra 19', 'Valeros 0']);
            await apreIlGm();
            expect(tabella()).toEqual(['Kyra 19', 'Valeros 0']);
        });

        it('la condizione già rimossa prima di Svuota non torna se manca ancora la notifica', async () => {
            preparaTavolo({ playerConditions: { io: [{ id: 'frightened', value: 2, droppedAt: '1:io' }, { id: 'prone' }] } });
            const sospendi = sospendiNotificheTavolo();
            await apreIlGm();
            sospendi(true);
            await premi(pulsante('Rimuovi condizione: Prono (Valeros)'));
            expect(rete.leggi(TAVOLO)?.playerConditions).toEqual({ io: [{ id: 'frightened', value: 2, droppedAt: '1:io' }] });
            sospendi(false);
            await svuota();
            await apreIlGm();
            expect(riga('Valeros').textContent).not.toContain('Prono');
            expect(rete.leggi(TAVOLO)?.playerConditions).toEqual({ io: [{ id: 'frightened', value: 2 }] });
        });

        it.each([false, true])('fine turno in lettura e rimozione in coda, Zanna riappare e Spaventato cala nel nuovo scontro, annullo %s', async annulla => {
            preparaTavolo({ currentTurn: 'io', playerConditions: {
                io: [{ id: 'frightened', value: 3 }, { id: 'prone' }],
                kyra: [{ id: 'frightened', value: 2, droppedAt: '1:kyra' }],
            } });
            const pg = TAVOLO + '/members/io';
            rete.scrivi(pg, { ...rete.leggi(pg), minions: [{ id: 'c1', kind: 'companion', name: 'Zanna', hp: 30, maxHp: 36 }] });
            await apreIlGm();
            await premi(pulsante('Nascondi (è già tra i mostri): Zanna'));
            expect(tutti('.initiative-minion-name')).toHaveLength(0);
            let libera!: () => void;
            const pausa = new Promise<void>(resolve => { libera = resolve; });
            const leggi = moduloFirestore.getDocs;
            vi.spyOn(moduloFirestore, 'getDocs').mockImplementationOnce(async ref => { await pausa; return leggi(ref); });
            try {
                await premi('.gm-next-turn-btn');
                if (annulla) await premi('.gm-prev-turn-btn');
                await premi(pulsante('Rimuovi condizione: Prono (Valeros)'));
                await svuota();
                expect.soft(tutti('.initiative-minion-name').map(el => el.textContent)).toEqual(['Zanna']);
                expect.soft(rete.leggi(TAVOLO)?.currentTurn).toBe('');
                await iniziativaAMano('Valeros', 14);
            } finally { libera(); await assesta(); }
            expect.soft(rete.leggi(TAVOLO)?.playerConditions).toEqual({
                io: [{ id: 'frightened', value: annulla ? 3 : 2 }], kyra: [{ id: 'frightened', value: 2 }],
            });
            await apreIlGm();
            expect.soft(tabella()).toContain('Valeros 14');
            expect(uno('.initiative-minion-name').textContent).toBe('Zanna');
            await premi(uno('.gm-set-turn-btn', riga('Valeros')));
            await premi('.gm-next-turn-btn');
            expect(riga('Valeros').textContent).toContain(annulla ? 'Spaventato 2' : 'Spaventato 1');
        });
    });

    describe('undicesimo giro', () => {
        const orchi = () => tabella().filter(r => r.startsWith('Orco'));

        it.each([1, 2])('dopo Svuota, aggiunta senza tiro (quantità %i) senza interruzioni nella vista', async copie => {
            await apreIlGm();
            const viste: string[][] = [];
            const stop = watchSession(CODICE, s => viste.push(s.monsters.map(m => m.id)), e => { throw e; });
            const libera = trattieniSvuotamento();
            const attese = copie === 1 ? ['Orco 0'] : ['Orco 1 0', 'Orco 2 0'];
            try {
                await svuota();
                await apreCreature();
                await scrivi(uno<HTMLInputElement>('.gm-copies-input'), String(copie));
                viste.length = 0;
                await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
                expect.soft(orchi()).toEqual(attese);
                expect.soft(rete.leggi(TAVOLO)?.monsters).toEqual([]);
            } finally { await libera(); stop(); }
            expect.soft(orchi()).toEqual(attese);
            expect(viste[0]).toHaveLength(copie);
            for (const vista of viste) expect(vista).toEqual(viste[0]);
            await apreIlGm();
            expect(orchi()).toEqual(attese);
        });

        it('Orco pubblico e 5 danni dopo Svuota arrivano anche al secondo dispositivo del GM', async () => {
            await apreIlGm();
            const libera = trattieniSvuotamento();
            try {
                await svuota();
                await apreCreature();
                await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
                await danno(5);
                expect.soft(uno('.gm-hp-bar').textContent).toContain('25/30');
            } finally { await libera(); }
            expect.soft(orchi()).toEqual(['Orco 17']);
            expect.soft(uno('.gm-hp-bar').textContent).toContain('25/30');
            await apreIlGm();
            expect(orchi()).toEqual(['Orco 17']);
            expect(uno('.gm-hp-bar').textContent).toContain('25/30');
        });

        it.each([undefined, 23])('Svuota rifiutato, l’aggiunta aspetta e si applica al tavolo precedente (%s)', async precedente => {
            if (precedente) preparaTavolo({ initiativeClearedAt: precedente });
            await apreIlGm();
            await orco();
            await apreCreature();
            const libera = trattieniSvuotamento(true);
            const viste: string[][] = [];
            const stop = watchSession(CODICE, s => viste.push(s.monsters.map(m => m.id)), e => { throw e; });
            try {
                await svuota();
                expect.soft(orchi()).toHaveLength(0);
                await orco();
                await premi(pulsante('Aggiungi', uno('#gm-add-creature-panel')));
                expect.soft(rete.leggi(TAVOLO)?.monsters).toHaveLength(1);
                expect.soft(orchi()).toHaveLength(2);
            } finally { await libera(); stop(); }
            expect(rete.leggi(TAVOLO)?.initiativeClearedAt).toBe(precedente);
            const tutte = viste.findIndex(v => v.length === 3);
            expect(tutte).toBeGreaterThanOrEqual(0);
            for (const vista of viste.slice(tutte)) expect.soft(vista).toEqual(expect.arrayContaining(viste[tutte].slice(1)));
            await apreIlGm();
            expect(orchi()).toEqual(['Orco 1 0', 'Orco 2 0', 'Orco 3 0']);
        });

        it('la freccia dopo Svuota conserva l’ordine sul secondo dispositivo del GM', async () => {
            await apreIlGm();
            const libera = trattieniSvuotamento();
            try {
                await svuota();
                await orco();
                await iniziativaAMano('Orco', 16);
                await premi(uno("[aria-label=\"Sposta su nell'iniziativa\"]", riga('Valeros')));
            } finally { await libera(); }
            const attese = ['Valeros 0', 'Orco 16', 'Kyra 0'];
            expect.soft(tabella()).toEqual(attese);
            await apreIlGm();
            expect(tabella()).toEqual(attese);
        });

        it('due Svuota con un Orco dopo ciascuno, resta solo il secondo con la sua iniziativa a mano', async () => {
            await apreIlGm();
            const libera = trattieniSvuotamento();
            const viste: string[][] = [];
            const stop = watchSession(CODICE, s => viste.push(s.monsters.map(m => m.id)), e => { throw e; });
            try {
                await svuota();
                await orco();
                await iniziativaAMano('Orco', 9);
                await apreCreature();
                await svuota();
                viste.length = 0;
                await orco();
                await iniziativaAMano('Orco', 16);
            } finally { await libera(); stop(); }
            expect.soft(orchi()).toEqual(['Orco 16']);
            for (const vista of viste) expect.soft(vista).toEqual(viste[0]);
            await apreIlGm();
            expect(orchi()).toEqual(['Orco 16']);
        });

        it('la modifica in coda prima del clic non rientra insieme a quella successiva', async () => {
            await apreIlGm();
            let riprendi!: () => void;
            const pausa = new Promise<void>(resolve => { riprendi = resolve; });
            const esegui = moduloFirestore.runTransaction;
            vi.spyOn(moduloFirestore, 'runTransaction').mockImplementationOnce(async (db, lavoro) => {
                await pausa;
                return esegui(db, lavoro);
            });
            await orco();
            await iniziativaAMano('Orco', 9);
            await apreCreature();
            const libera = trattieniSvuotamento();
            try {
                await svuota();
                await orco();
            } finally {
                await libera();
                await act(async () => { riprendi(); });
                await assesta();
            }
            expect.soft(orchi()).toEqual(['Orco 0']);
            await apreIlGm();
            expect(orchi()).toEqual(['Orco 0']);
        });
    });

    describe('decimo giro', () => {
        // Il servizio che riceve il clic non ha ancora una vista. Solo qui
        // l'attesa della getDoc è ancora parte del tempo misurato dall'app.
        async function senzaVista() {
            const pagina = '../services/gmSession?dispositivo=senzaVista';
            const altra = await import(/* @vite-ignore */ pagina) as typeof import('../services/gmSession');
            vi.spyOn(await import('../services/gmSession'), 'clearSessionInitiative').mockImplementation(altra.clearSessionInitiative);
        }
        function orologi(scarto: number) {
            const clic = Date.now();
            let ms = 0;
            rete.oraServer = () => clic + ms;
            vi.spyOn(Date, 'now').mockImplementation(() => clic + ms + scarto);
            vi.spyOn(performance, 'now').mockImplementation(() => 100 + ms);
            return (tempo: number) => { ms = tempo; };
        }
        function valeros(totale: number, vecchio: boolean, incontro = 0) {
            const id = 'valeros-' + totale;
            rete.scrivi(`${TAVOLO}/rolls/${id}`, {
                id, uid: 'io', characterName: 'Valeros', visibility: 'public', kind: 'initiative', formula: '1d20+5',
                total: totale, modifier: 5, rolls: [], timestamp: rete.oraServer(), createdAt: moduloFirestore.serverTimestamp(),
                ...(!vecchio && { initiativeClearedAt: incontro, rollsClearedAt: 0 }),
            });
            rete.scrivi(`${TAVOLO}/rollSecrets/${id}`, { id, uid: 'io', initiativeSkill: 'stealth', createdAt: moduloFirestore.serverTimestamp() });
        }
        it.each([false, true])('Svuota nella coda offline del GM con vista aperta, secondo dispositivo %s', async secondo => {
            const ora = orologi(secondo ? 180000 : -180000);
            ora(-1000);
            valeros(9, false);
            await apreIlGm();
            rete.stacca();
            try {
                ora(0);
                await svuota();
                expect(tabella()).toContain('Valeros 0');
                ora(1000);
                let incontro = 0;
                if (secondo) {
                    valeros(12, false);
                    ora(2000);
                    incontro = rete.oraServer();
                    preparaTavolo({ ...rete.leggi(TAVOLO), initiativeClearedAt: incontro, initiativeClearedAtServerFor: incontro,
                        initiativeClearedAtServer: moduloFirestore.serverTimestamp(), initiativeClearDelay: { forClear: incontro, ms: 0 } });
                }
                ora(3000);
                valeros(16, false, incontro);
                ora(600000);
            } finally { rete.riattacca(); await assesta(); }
            expect.soft(tabella()).toContain('Valeros 16');
            await apreIlGiocatore('kyra', 'Kyra');
            expect.soft(tabella()).toContain('Valeros 16');
            rete.togli(`${TAVOLO}/rolls/valeros-16`);
            await assesta();
            expect(tabella()).toContain('Valeros 0');
        });

        it('Svuota offline prima che il tavolo segnali la disconnessione, poi Pulisci sull’altro dispositivo', async () => {
            const ora = orologi(180000);
            const sospendi = sospendiNotificheTavolo();
            await apreIlGm();
            sospendi(true);
            rete.stacca();
            const reteBrowser = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
            try {
                await svuota();
                ora(1000);
                const tiro = rete.oraServer();
                ora(2000);
                preparaTavolo({ ...rete.leggi(TAVOLO), rollsClearedAt: rete.oraServer(),
                    rolledPlayerInitiatives: { io: { total: 16, timestamp: tiro, initiativeClearedAt: 0, characterId: 'pg-io' } } });
                ora(600000);
            } finally { reteBrowser.mockRestore(); sospendi(false); rete.riattacca(); await assesta(); }
            await apreIlGiocatore('kyra', 'Kyra');
            expect(tabella()).toContain('Valeros 16');
            expect(registro()).toEqual([]);
        });

        it.each([
            ['iniziativa', -180000, false], ['iniziativa', 180000, true],
            ['registro', 180000, false], ['registro', -180000, true],
        ] as const)('%s, dieci minuti senza rete, scarto %i, tiro vecchio %s', async (cosa, scarto, vecchio) => {
            const log = cosa === 'registro';
            const ora = orologi(scarto);
            ora(-1000);
            valeros(9, vecchio);
            await apreIlGm();
            if (!log) await senzaVista();
            const libera = trattieniLettura(log);
            rete.stacca();
            try {
                ora(0);
                await (log ? pulisci() : svuota());
                ora(1000);
                valeros(16, vecchio);
                ora(600000);
            } finally { rete.riattacca(); await libera(); }
            expect.soft(tabella()).toContain('Valeros 16');
            expect.soft(registro().sort()).toEqual(log ? ['Valeros = 16'] : ['Valeros = 16', 'Valeros = 9']);
            expect.soft(riga('Valeros').textContent).toContain('Furtività');
            await apreIlGiocatore('kyra', 'Kyra');
            expect.soft(tabella()).toContain('Valeros 16');
            if (!log) {
                rete.togli(`${TAVOLO}/rolls/valeros-16`);
                await assesta();
                expect(tabella()).toContain('Valeros 0');
            }
        });

        const pubblico = async () => {
            await apreCreature();
            await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
        };
        it.each(['iniziativa', 'registro'])('Orco pubblico dopo il clic, prima della conferma di %s', async cosa => {
            if (cosa === 'registro') tirato('kyra', 'Kyra', 20);
            await apreIlGm();
            const ora = orologi(-180000);
            const log = cosa === 'registro';
            const libera = log ? trattieniLettura(true) : trattieniSvuotamento();
            await (log ? pulisci() : svuota());
            const clic = Date.now();
            ora(10);
            await pubblico();
            expect.soft(tabella()).toContain('Orco 17');
            ora(2000);
            await libera();
            expect.soft(tabella()).toContain('Orco 17');
            expect.soft(registro()).toEqual(['Orco = 17']);
            expect(dati('rolls')).toMatchObject([{ [log ? 'rollsClearedAt' : 'initiativeClearedAt']: clic }]);
        });

        it('Pulisci tiri ricalcola l’attesa al secondo tentativo della transazione', async () => {
            tirato('kyra', 'Kyra', 20);
            await apreIlGm();
            const ora = orologi(180000);
            const esegui = moduloFirestore.runTransaction;
            vi.spyOn(moduloFirestore, 'runTransaction').mockImplementationOnce((db, lavoro) => esegui(db, async tx => {
                // Il primo tentativo non scrive, come in caso di conflitto.
                await lavoro({ ...tx as object, update() {}, delete() {} });
                ora(100);
                valeros(16, true);
                ora(3000);
                return lavoro(tx);
            }));
            await pulisci();
            expect(registro()).toEqual(['Valeros = 16']);
        });

        it('Pulisci tiri rifiutato conserva l’Orco col numero precedente', async () => {
            preparaTavolo({ rollsClearedAt: Date.now() - 1000 });
            valeros(9, false);
            await apreIlGm();
            orologi(-180000);
            const prima = rollClears(CODICE);
            const libera = trattieniLettura(true);
            rete.guasta('transazione', 'negato');
            await pulisci();
            await pubblico();
            await libera();
            expect(rollClears(CODICE)).toEqual(prima);
            expect(registro().sort()).toEqual(['Orco = 17', 'Valeros = 9']);
            expect(dati('rolls').at(-1)).toMatchObject(prima!);
        });

        it('Orco dopo la conferma di Svuota, prima che arrivi la notifica del tavolo', async () => {
            const sospendi = sospendiNotificheTavolo();
            await apreIlGm();
            const ora = orologi(-180000);
            sospendi(true);
            await svuota();
            const clic = Date.now();
            ora(10);
            await pubblico();
            expect.soft(dati('rolls')[0]).toMatchObject({ initiativeClearedAt: clic });
            sospendi(false);
            await apreIlGiocatore('kyra', 'Kyra');
            expect(tabella()).toContain('Orco 17');
        });

        it('il client del nono giro sostituisce il timbro senza riscrivere l’attesa', async () => {
            await apreIlGm();
            await senzaVista();
            const ora = orologi(0);
            const libera = trattieniLettura();
            await svuota();
            ora(5000);
            await libera();
            ora(6000);
            valeros(16, false);
            await assesta();
            expect(tabella()).toContain('Valeros 16');
            ora(7000);
            preparaTavolo({ ...rete.leggi(TAVOLO), initiativeClearedAt: Date.now(), initiativeClearedAtServerFor: Date.now(),
                initiativeClearedAtServer: moduloFirestore.serverTimestamp() });
            await assesta();
            expect(tabella()).toContain('Valeros 0');
        });

        it('Svuota rifiutato, poi ripetuto, con un Orco dopo ogni clic', async () => {
            preparaTavolo({ initiativeClearedAt: Date.now() - 1000 });
            await apreIlGm();
            const ora = orologi(-180000);
            const prima = rollClears(CODICE);
            const libera = trattieniSvuotamento(true);
            await svuota();
            expect.soft(rollClears(CODICE)?.initiativeClearedAt).toBe(Date.now());
            await pubblico();
            expect.soft(tabella()).toContain('Orco 17');
            await libera();
            expect.soft(rollClears(CODICE)).toEqual(prima);
            expect.soft(dati('rolls')[0]).toMatchObject(prima!);
            expect.soft(tabella()).toContain('Orco 17');
            ora(500);
            await svuota();
            ora(600);
            await pubblico();
            expect.soft(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
            expect(registro()).toHaveLength(2);
        });

        it('due Svuota ravvicinati, rimane solo il tiro dopo il secondo clic', async () => {
            await apreIlGm();
            await senzaVista();
            const ora = orologi(180000);
            const libera = trattieniLettura();
            await svuota();
            ora(100);
            valeros(9, false);
            await assesta();
            ora(200);
            await svuota();
            const secondo = Date.now();
            ora(300);
            valeros(16, false);
            await assesta();
            expect.soft(rollClears(CODICE)?.initiativeClearedAt).toBe(secondo);
            ora(5000);
            await libera();
            expect.soft(tabella()).toContain('Valeros 16');
            rete.togli(`${TAVOLO}/rolls/valeros-16`);
            await assesta();
            expect(tabella()).toContain('Valeros 0');
        });
    });

    describe('nono giro', () => {
        // Ritarda solo il documento del tavolo. Tiri, membri e transazioni continuano a viaggiare.
        function ritardaTavolo() {
            const ascolta = moduloFirestore.onSnapshot;
            const attese = new Set<() => void>();
            let inAttesa = true;
            vi.spyOn(moduloFirestore, 'onSnapshot').mockImplementation((ref, ...args) => {
                if (ref.percorso !== TAVOLO) return ascolta(ref, ...args);
                const i = args.findIndex(a => typeof a === 'function');
                const consegna = args[i] as (foto: unknown) => void;
                const fotoInAttesa: unknown[] = [];
                const invia = () => fotoInAttesa.forEach(consegna);
                attese.add(invia);
                args[i] = (foto: unknown) => inAttesa ? fotoInAttesa.push(foto) : consegna(foto);
                const stop = ascolta(ref, ...args);
                return () => { attese.delete(invia); stop(); };
            });
            return async () => {
                inAttesa = false;
                await act(async () => { attese.forEach(f => f()); });
                await assesta();
            };
        }
        const svuotaAltrove = (ora: number) => {
            rete.oraServer = () => ora;
            preparaTavolo({ ...rete.leggi(TAVOLO),
                initiativeClearedAt: ora, initiativeClearedAtServerFor: ora, initiativeClearedAtServer: moduloFirestore.serverTimestamp(),
                rollsClearedAt: ora, rollsClearedAtServerFor: ora, rollsClearedAtServer: moduloFirestore.serverTimestamp(),
            });
            rete.oraServer = () => ora + 1000;
        };
        it.each(['scheda', '/join'])('prima lettura in ritardo, %s', async via => {
            rememberClears(CODICE, null);
            svuotaAltrove(Date.now() - 1000);
            const consegna = ritardaTavolo();
            await apreIlGiocatore('io', 'Valeros', via === 'scheda' ? '/sheet/pg-io' : '/join');
            await tiraIniziativa(via === 'scheda' ? () => uno('.initiative-display') : undefined);
            const tiro = dati('rolls')[0];
            expect.soft(tiro).not.toHaveProperty('initiativeClearedAt');
            expect.soft(tiro).not.toHaveProperty('rollsClearedAt');
            await consegna();
            if (via === 'scheda') await apreIlGm();
            expect.soft(tabella()).toContain('Valeros 16');
            expect(registro()).toEqual(['Valeros = 16']);
        });

        it.each(['/join', 'telefono'])('tiro dopo lo svuotamento non ancora ricevuto, %s', async via => {
            const telefono = via === 'telefono';
            if (telefono) vi.stubGlobal('matchMedia', (media: string) => ({
                matches: media.includes('767.98px'), media, addEventListener() {}, removeEventListener() {},
            }));
            preparaTavolo({ initiativeClearedAt: 23, rollsClearedAt: 42 });
            await apreIlGiocatore('io', 'Valeros', telefono ? '/sheet/pg-io' : '/join');
            if (telefono) {
                await premi(pulsante('Altro', uno('.phone-dock')));
                await premi(pulsante('Iniziativa'));
            }
            rete.stacca();
            try {
                svuotaAltrove(Date.now() - 1000);
                await tiraIniziativa(telefono ? () => uno('.mobile-initiative .mobile-wide-button') : undefined);
            } finally { rete.riattacca(); await assesta(); }
            expect(dati('rolls')[0]).toMatchObject({ initiativeClearedAt: 23, rollsClearedAt: 42 });
            if (telefono) expect.soft(uno('.mobile-initiative-row.me').textContent).toContain('16');
            else expect.soft(tabella()).toContain('Valeros 16');
            await apreIlGm();
            expect.soft(registro()).toEqual(['Valeros = 16']);
            await pulisci();
            expect(tabella()).toContain('Valeros 16');
            expect(registro()).toEqual([]);
        });

        it('prima conferma in ritardo, il tiro locale supera il totale salvato', async () => {
            rememberClears(CODICE, null);
            const ora = Date.now();
            rete.oraServer = () => ora - 90000;
            preparaTavolo({ initiativeClearedAt: ora - 90000, initiativeClearedAtServerFor: ora - 90000,
                initiativeClearedAtServer: moduloFirestore.serverTimestamp(), rollsClearedAt: ora - 80000,
                rolledPlayerInitiatives: { io: { total: 9, timestamp: ora - 1000, initiativeClearedAt: ora - 90000 } } });
            rete.oraServer = () => ora;
            const consegna = ritardaTavolo();
            await apreIlGiocatore('io', 'Valeros');
            rete.stacca();
            const lento = vi.spyOn(Date, 'now').mockReturnValue(ora - 60000);
            try {
                await tiraIniziativa();
                await consegna();
                expect.soft(tabella()).toContain('Valeros 16');
                expect.soft(registro()).toEqual(['Valeros = 16']);
            } finally { lento.mockRestore(); rete.riattacca(); await assesta(); }
            expect(tabella()).toContain('Valeros 16');
        });

        it.each([120000, 120001])('tiro precedente arrivato dopo %i ms', async ritardo => {
            await apreIlGiocatore('io', 'Valeros');
            rete.stacca();
            try {
                await tiraIniziativa();
                const partito = JSON.parse(localStorage.getItem(OUTBOX)!)[0].roll.timestamp;
                svuotaAltrove(partito + 100);
                rete.oraServer = () => partito + ritardo;
            } finally { rete.riattacca(); await assesta(); }
            const conta = ritardo === 120000;
            expect(tabella()).toContain(conta ? 'Valeros 16' : 'Valeros 0');
            expect(registro()).toEqual(conta ? ['Valeros = 16'] : []);
        });

        it.each(['iniziativa', 'registro'])('il GM riprende il proprio segreto in coda dopo aver pulito %s', async cosa => {
            tirato('kyra', 'Kyra', 20);
            await apreIlGm();
            rete.guasta('transazione', 'negato');
            await apreCreature();
            await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
            expect(JSON.parse(localStorage.getItem(OUTBOX)!)[0].roll.total).toBe(17);
            if (cosa === 'iniziativa') await svuota();
            else await pulisci();
            rete.oraServer = () => Date.now() + 1000;
            await riapri();
            expect(tabella()).not.toContain('Orco 17');
            expect(testoPagina()).not.toContain('Aggiungi alla tabella');
            expect(registro()).toEqual(cosa === 'registro' ? [] : ['Orco = 17', 'Kyra = 20']);
        });

        it('L7 correttivo: il proprietario che torna senza tavolo vede come inviare le modifiche', async () => {
            await senzaGm();
            rete.stacca();
            await aggiungi();
            const avviso = `Hai modifiche in attesa per il tavolo ${CODICE}`;
            await altraSchedaEsce();
            await altraSchedaAccede('bruno');
            activeSessionSlot().remove();
            expect(testoPagina()).not.toContain(avviso);
            await altraSchedaEsce();
            await altraSchedaAccede('io');
            rete.riattacca();
            await assesta();
            expect(activeSession()).toBeNull();
            expect.soft(testoPagina()).toContain(avviso);
            expect(rete.leggi(TAVOLO)?.monsters).toEqual([]);
            activeSessionSlot().write(JSON.stringify({ code: CODICE, uid: 'io', gm: false }));
            await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
            await assesta();
            expect(testoPagina()).not.toContain(avviso);
            expect(rete.leggi(TAVOLO)?.monsters).toMatchObject([{ name: 'Lupo', total: 13 }]);
            expect(uscita()).toBe(false);
        });

        it('L7 le modifiche sospese ripartono solo quando torna lo stesso account', async () => {
            await senzaGm();
            rete.stacca();
            await aggiungi();
            await iniziativaAMano('Lupo', 12);
            expect(tabella()).toContain('Lupo 12');
            const tentativi = rete.tentativiDi('transazione').length;
            await altraSchedaEsce();
            await altraSchedaAccede('bruno');
            await assesta();
            expect.soft(uscita()).toBe(true);
            expect.soft(rete.tentativiDi('transazione')).toHaveLength(tentativi);
            await altraSchedaEsce();
            await altraSchedaAccede('io');
            rete.riattacca();
            await assesta();
            expect(rete.leggi(TAVOLO)?.monsters).toMatchObject([{ name: 'Lupo', total: 12 }]);
            expect(uscita()).toBe(false);
        });

        it('L7 il rientro online dello stesso account non porta il mostro nel nuovo incontro', async () => {
            await senzaGm();
            rete.stacca();
            await aggiungi();
            await altraSchedaEsce();
            await altraSchedaAccede('bruno');
            preparaTavolo({ gmUid: '', gmless: true, initiativeClearedAt: Date.now() });
            await act(async () => { rete.accede('io'); rete.riattacca(); });
            await assesta();
            expect(uscita()).toBe(false);
            expect(rete.leggi(TAVOLO)?.monsters).toEqual([]);
        });

        it('L7 senza GM un tiro rifiutato prima di Svuota dà un solo errore', async () => {
            await senzaGm();
            const errore = vi.fn();
            window.addEventListener('pf2e-session-error', errore);
            try {
                rete.stacca();
                rete.guasta('commit', 'negato');
                await tiraIniziativa();
                await svuota();
                rete.riattacca();
                await assesta();
                expect(dati('rolls')).toEqual([]);
                expect(tabella()).toContain('Valeros 0');
                expect(errore).toHaveBeenCalledTimes(1);
            } finally {
                window.removeEventListener('pf2e-session-error', errore);
            }
        });

        it('senza GM il proprio tiro in attesa resta escluso anche se si corregge l’orologio prima di Svuota', async () => {
            await senzaGm();
            rete.stacca();
            try {
                const avanti = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 60000);
                try { await tiraIniziativa(); } finally { avanti.mockRestore(); }
                expect(tabella()).toContain('Valeros 16');
                await svuota();
                expect.soft(tabella()).toContain('Valeros 0');
            } finally { rete.riattacca(); await assesta(); }
            await apreIlGiocatore('kyra', 'Kyra');
            expect(tabella()).toContain('Valeros 0');
            expect(registro()).toEqual(['Valeros = 16']);
        });

        it('lo stesso GM tira prima e dopo Svuota nella stessa coda', async () => {
            await apreIlGm();
            rete.stacca();
            try {
                await apreCreature();
                await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
                await svuota();
                expect.soft(tabella()).not.toContain('Orco 17');
                await apreCreature();
                await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
                expect.soft(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
            } finally { rete.riattacca(); await assesta(); }
            expect(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
            expect(registro()).toEqual(['Orco = 17', 'Orco = 17']);
            expect(rete.leggi(TAVOLO)?.monsters).toMatchObject([{ id: dati('rolls')[1].id }]);
        });

        it.each(['pubblico', 'segreto', 'gruppo', 'gruppo segreto'])('secondo dispositivo del GM, %s', async caso => {
            const gruppo = caso.startsWith('gruppo');
            const segreto = caso.endsWith('segreto');
            await apreIlGm();
            if (gruppo) await orco();
            rete.stacca();
            try {
                // Questo dispositivo è indietro di un minuto. Decide la ricezione del server.
                svuotaAltrove(Date.now() - 1000);
                const lento = vi.spyOn(Date, 'now').mockReturnValue(Date.now() - 60000);
                try {
                    if (gruppo) {
                        await premi('#gm-tools-btn');
                        await premi(pulsante('Seleziona tutti i mostri'));
                        await premi(pulsante(segreto ? /Iniziativa di gruppo \(segreta\)/ : /Iniziativa di gruppo \(1\)/));
                    } else {
                        await apreCreature();
                        await premi(pulsante(segreto ? 'Solo GM' : 'Pubblico', uno('#gm-add-creature-panel')));
                    }
                } finally { lento.mockRestore(); }
            } finally { rete.riattacca(); window.dispatchEvent(new Event('online')); await assesta(); }
            expect(dati(segreto ? 'gmRolls' : 'rolls')[0]).toMatchObject({ initiativeClearedAt: 0, rollsClearedAt: 0 });
            expect.soft(registro()).toEqual(['Orco = 17']);
            if (segreto) await premi(pulsante('Aggiungi alla tabella'));
            expect(tabella()).toContain('Orco 17');
        });
    });

    describe('ottavo giro', () => {
        const rifiuto = 'Il server ha rifiutato una modifica ai mostri';
        const pubblico = async () => {
            await apreCreature();
            await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
        };
        // origin/main 50f8cb198, gmSession.ts: scritture di clearInitiativeFields
        // senza condizioni o tirapiedi e clearSessionRolls prima della cancellazione facoltativa.
        const svuotaPrima = () => changeSession(CODICE, {
            monsters: [], currentTurn: '', round: 1, secretRollIds: [],
            manualPlayerInitiatives: {}, initiativeClearedAt: Date.now(),
        });
        const pulisciPrima = () => changeSession(CODICE, { rollsClearedAt: Date.now() });
        it.each(['tiro', 'salvato', 'registro', 'tiro precedente', 'salvato precedente', 'registro precedente'])('1. svuotamento da origin/main, %s', async caso => {
            tirato('kyra', 'Kyra', 20);
            await apreIlGm();
            await svuota();
            await pulisci();
            await apreIlGiocatore('io', 'Valeros');
            await tiraIniziativa();
            const tiro = dati('rolls')[0];
            // origin/main 50f8cb198, filtri di initiativeOrder e visibleRolls sul tiro nuovo.
            const stato = rete.leggi(TAVOLO)!;
            const clearedAt = stato.initiativeClearedAt as number;
            const log = stato.rollsClearedAt as number;
            const rolls = dati('rolls') as unknown as SessionRoll[];
            const matching = rolls.filter(r => r.uid === 'io' && r.kind === 'initiative' && (!clearedAt || (r.timestamp ?? 0) > clearedAt))
                .sort((a, b) => a.timestamp - b.timestamp);
            expect(matching.at(-1)?.total).toBe(16);
            expect(rolls.filter(r => {
                if (log && (r.timestamp ?? 0) <= log) return false;
                return r.visibility === 'gm' ? false : r.kind === 'initiative';
            })).toHaveLength(1);
            if (caso.endsWith('precedente')) {
                const { initiativeClearedAt, rollsClearedAt, ...vecchio } = tiro;
                rete.scrivi(`${TAVOLO}/rolls/${tiro.id}`, vecchio);
            }
            await apreIlGm();
            if (caso.startsWith('salvato')) await pulisci();
            if (caso === 'salvato') expect.soft(rete.leggi(TAVOLO)?.rolledPlayerInitiatives).toMatchObject({ io: { initiativeClearedAt: clearedAt, total: 16 } });
            expect(tabella()).toContain('Valeros 16');
            const soloRegistro = caso.startsWith('registro');
            await act(async () => { await (soloRegistro ? pulisciPrima() : svuotaPrima()); });
            await assesta();
            expect(tabella()).toContain(soloRegistro ? 'Valeros 16' : 'Valeros 0');
            expect(registro()).toEqual(caso.startsWith('tiro') ? ['Valeros = 16'] : []);
        });

        it('le date server senza numero associato non valgono per i tiri vecchi', async () => {
            tirato('io', 'Valeros', 16);
            preparaTavolo({ initiativeClearedAt: 2000, rollsClearedAt: 2000, initiativeClearedAtServer: 500, rollsClearedAtServer: 500 });
            await apreIlGm();
            expect.soft(tabella()).toContain('Valeros 0');
            expect(registro()).toEqual([]);
        });

        it('2. Orco pubblico fuori rete prima di Svuota non torna, il registro lo conserva', async () => {
            await apreIlGm();
            rete.stacca();
            try {
                await pubblico();
                expect(tabella()).toContain('Orco 17');
                await svuota();
            } finally { rete.riattacca(); await assesta(); }
            expect.soft(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
            expect(registro()).toEqual(['Orco = 17']);
            expect(testoPagina()).not.toContain(rifiuto);
            await apreIlGiocatore('io', 'Valeros');
            expect(tabella()).not.toContain('Orco 17');
        });

        // Il giocatore non ha ancora ricevuto lo svuotamento del GM. Entro due minuti
        // si accetta anche questo tiro vecchio per non perdere un tiro successivo.
        it.each(['iniziativa', 'registro'])('3. tiro in coda e svuotamento altrove di %s entro due minuti', async cosa => {
            await apreIlGiocatore('io', 'Valeros');
            rete.stacca();
            try {
                await tiraIniziativa();
                expect.soft(JSON.parse(localStorage.getItem(OUTBOX)!)[0].roll).toMatchObject({ initiativeClearedAt: 0, rollsClearedAt: 0 });
                const campo = cosa === 'registro' ? 'rollsClearedAt' : 'initiativeClearedAt';
                const ora = Date.now();
                preparaTavolo({ [campo]: ora, [campo + 'Server']: moduloFirestore.serverTimestamp(), [campo + 'ServerFor']: ora });
                rete.oraServer = () => ora + 1000;
            } finally { rete.riattacca(); await assesta(); }
            expect(tabella()).toContain('Valeros 16');
            expect(registro()).toEqual(['Valeros = 16']);
        });

        it.each(['GM', 'giocatore', 'senza GM', 'scheda'])('orologi avanti e indietro di tre minuti, %s', async chi => {
            const vero = Date.now.bind(Date);
            rete.oraServer = vero;
            const ora = vero();
            preparaTavolo({ initiativeClearedAt: ora, rollsClearedAt: ora - 1, ...(chi === 'senza GM' ? { gmUid: '', gmless: true } : {}) });
            if (chi === 'GM') await apreIlGm();
            else await apreIlGiocatore('io', 'Valeros', chi === 'scheda' ? '/sheet/pg-io' : '/join');
            for (const delta of [-180000, 180000]) {
                const orologio = vi.spyOn(Date, 'now').mockImplementation(() => vero() + delta);
                try {
                    if (chi === 'GM') await pubblico();
                    else await tiraIniziativa(chi === 'scheda' ? () => uno('.initiative-display') : undefined);
                } finally { orologio.mockRestore(); }
                expect.soft(dati('rolls').at(-1)).toMatchObject({ initiativeClearedAt: ora, rollsClearedAt: ora - 1 });
                if (chi !== 'scheda') {
                    if (chi === 'GM' && delta > 0) expect.soft(tabella().slice(0, 2)).toEqual(['Orco 1 17', 'Orco 2 17']);
                    else expect.soft(tabella()).toContain(chi === 'GM' ? 'Orco 17' : 'Valeros 16');
                    expect.soft(registro()).toContain(chi === 'GM' ? 'Orco = 17' : 'Valeros = 16');
                }
            }
            if (chi === 'scheda') await apreIlGm();
            expect(registro()).toHaveLength(2);
            preparaTavolo({ ...rete.leggi(TAVOLO), monsters: [], initiativeClearedAt: vero(), rollsClearedAt: vero() });
            await assesta();
            expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
            expect(registro()).toEqual([]);
        });

        it('il vecchio tiro usa il timbro associato anche se il GM è avanti', async () => {
            tirato('kyra', 'Kyra', 20);
            await apreIlGm();
            const vero = Date.now.bind(Date);
            rete.oraServer = vero;
            const avanti = vi.spyOn(Date, 'now').mockImplementation(() => vero() + 180000);
            try { await svuota(); await pulisci(); } finally { avanti.mockRestore(); }
            tirato('io', 'Valeros', 16);
            const path = `${TAVOLO}/rolls/tiro-io`;
            rete.scrivi(path, { ...rete.leggi(path), timestamp: vero(), createdAt: moduloFirestore.serverTimestamp() });
            await assesta();
            expect(tabella()).toContain('Valeros 16');
            expect(registro()).toEqual(['Valeros = 16']);
        });

        it('un nuovo tiro locale tre minuti indietro supera subito il totale salvato', async () => {
            const ora = Date.now();
            preparaTavolo({ initiativeClearedAt: 23, rollsClearedAt: ora,
                rolledPlayerInitiatives: { io: { total: 9, timestamp: ora - 1000, initiativeClearedAt: 23 } } });
            await apreIlGiocatore('io', 'Valeros');
            expect(tabella()).toContain('Valeros 9');
            rete.stacca();
            const lento = vi.spyOn(Date, 'now').mockReturnValue(ora - 180000);
            try {
                await tiraIniziativa();
                expect.soft(tabella()).toContain('Valeros 16');
            } finally { lento.mockRestore(); rete.riattacca(); await assesta(); }
            expect(tabella()).toContain('Valeros 16');
        });

        it('dadi 3D ripresi dopo la ricarica conservano il tavolo di partenza', async () => {
            preparaTavolo({ initiativeClearedAt: 23, rollsClearedAt: 42 });
            await apreIlGiocatore('io', 'Valeros');
            const scritture = vi.spyOn(pendingRollsSlot(), 'write');
            await tiraIniziativa();
            const salvati = scritture.mock.calls[0][0];
            scritture.mockRestore();
            expect(JSON.parse(salvati)[0].roll).toMatchObject({ initiativeClearedAt: 23, rollsClearedAt: 42 });
            rete.togli(`${TAVOLO}/rolls/${dati('rolls')[0].id}`);
            // Senza timbro server decide la data. Il secondo svuotamento segue davvero il tiro.
            preparaTavolo({ initiativeClearedAt: Date.now(), rollsClearedAt: Date.now() });
            await assesta();
            pendingRollsSlot().write(salvati);
            await riapri();
            expect(dati('rolls')).toMatchObject([{ total: 16, initiativeClearedAt: 23, rollsClearedAt: 42 }]);
            expect(tabella()).toContain('Valeros 0');
            expect(registro()).toEqual([]);
        });

        it.each([false, true])('il gruppo conserva i numeri del tavolo, segreto %s', async segreto => {
            preparaTavolo({ initiativeClearedAt: 23, rollsClearedAt: 42 });
            await apreIlGm();
            await orco();
            await premi('#gm-tools-btn');
            await premi(pulsante('Seleziona tutti i mostri'));
            await premi(pulsante(segreto ? /Iniziativa di gruppo \(segreta\)/ : /Iniziativa di gruppo \(1\)/));
            const tiro = dati(segreto ? 'gmRolls' : 'rolls')[0];
            expect.soft(tiro).toMatchObject({ initiativeClearedAt: 23, rollsClearedAt: 42, total: 17 });
            if (segreto) await premi(pulsante('Aggiungi alla tabella'));
            expect(tabella()).toContain('Orco 17');
        });

        it('il segreto resta nel registro dopo Svuota, anche un clic in ritardo non ripristina la riga', async () => {
            await apreIlGm();
            await apreCreature();
            await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
            const tiro = dati('gmRolls')[0] as unknown as SessionRoll;
            expect.soft(tiro).toMatchObject({ initiativeClearedAt: 0, rollsClearedAt: 0 });
            await svuota();
            expect(registro()).toEqual(['Orco = 17']);
            expect.soft(testoPagina()).not.toContain('Aggiungi alla tabella');
            await act(async () => { await showSessionMonsterRoll(CODICE, tiro); });
            expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
        });

        it('lo svuotamento in attesa vale già per il tiro successivo', async () => {
            await apreIlGm();
            rete.stacca();
            try {
                await svuota();
                await pubblico();
                expect(tabella()).toContain('Orco 17');
            } finally { rete.riattacca(); await assesta(); }
            expect(dati('rolls')[0]).toMatchObject({ initiativeClearedAt: rete.leggi(TAVOLO)?.initiativeClearedAt, rollsClearedAt: 0 });
            expect(tabella()).toContain('Orco 17');
        });

        it.each(['qui', 'altrove', 'rimosso'])('4. nessun rifiuto dopo danni e svuotamento o rimozione, %s', async caso => {
            await apreIlGm();
            if (caso !== 'qui') await orco();
            rete.stacca();
            try {
                if (caso === 'qui') await orco();
                await danno(5);
                if (caso === 'qui') await svuota();
                else preparaTavolo(caso === 'altrove' ? { initiativeClearedAt: Date.now() } : {});
            } finally { rete.riattacca(); await assesta(); }
            expect(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
            expect(testoPagina()).not.toContain(rifiuto);
            expect(testoPagina()).not.toContain('Operazione fallita');
        });

        it('4. sul telefono Chiudi non lascia il secondo avviso generico', async () => {
            vi.stubGlobal('matchMedia', (media: string) => ({
                matches: media.includes('767.98px'), media, addEventListener() {}, removeEventListener() {},
            }));
            preparaTavolo({ gmUid: '', gmless: true });
            await apreIlGiocatore('io', 'Valeros', '/sheet/pg-io');
            await premi(pulsante('Altro', uno('.phone-dock')));
            await premi(pulsante('Iniziativa'));
            rete.guasta('transazione', 'negato');
            await aggiungi();
            await premi(pulsante('Chiudi', conTesto('p', rifiuto)));
            expect(testoPagina()).not.toContain(rifiuto);
            expect(testoPagina()).not.toContain('Operazione fallita');
        });

        it('4. il vero rifiuto resta dopo una notifica e si chiude', async () => {
            await apreIlGm();
            rete.guasta('transazione', 'negato');
            await orco();
            preparaTavolo({ round: 2 });
            await assesta();
            expect(testoPagina()).toContain(rifiuto);
            expect.soft(testoPagina()).not.toContain('Operazione fallita');
            await premi(pulsante('Chiudi', conTesto('p', rifiuto)));
            expect(testoPagina()).not.toContain(rifiuto);
            preparaTavolo({ round: 3 });
            await assesta();
            expect(testoPagina()).not.toContain(rifiuto);
        });
    });

    it('1. la prima transazione perde la rete prima che il dispositivo lo sappia', async () => {
        await senzaGm();
        rete.guasta('transazione', 'senza-rete');
        await aggiungi();
        expect.soft(tabella()).toContain('Lupo 13');
        expect.soft(testoPagina()).not.toContain('Operazione fallita');
        await passaTempo(650);
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toContain('Lupo 13');
    });

    it('2. la rete ricade alla prima di due aggiunte, poi arrivano entrambe', async () => {
        await senzaGm();
        rete.stacca();
        await aggiungi();
        await aggiungi('Gatto');
        await passaTempo(1100);
        expect.soft(testoPagina()).toContain(attesa);
        rete.guasta('transazione', 'senza-rete');
        rete.guasta('transazione', 'appeso');
        rete.riattacca();
        try {
            await passaTempo(600);
            expect.soft(testoPagina()).toContain(attesa);
            expect.soft(tabella().slice(0, 2)).toEqual(['Lupo 13', 'Gatto 13']);
        } finally { rete.sblocca(); await assesta(); }
        expect(testoPagina()).not.toContain(attesa);
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella().slice(0, 2)).toEqual(['Lupo 13', 'Gatto 13']);
    });

    it('3. il turno passa e Spaventato cala una volta anche se cade la transazione', async () => {
        preparaTavolo({ currentTurn: 'l', monsters: [{ id: 'l', name: 'Lupo', isMonster: true, total: 13, conditions: [{ id: 'frightened', value: 2 }] }] });
        await apreIlGm();
        rete.guasta('transazione', 'senza-rete');
        await premi('.gm-next-turn-btn');
        expect.soft(riga('Lupo').textContent).toMatch(/Spaventato\s*1/);
        await passaTempo(650);
        await apreIlGiocatore('kyra', 'Kyra');
        expect(rete.leggi(TAVOLO)?.currentTurn).toBe('io');
        expect(riga('Lupo').textContent).toMatch(/Spaventato\s*1/);
    });

    it('4. aggiunta immediata senza lampi, avviso solo se tarda e protezione dalla chiusura', async () => {
        await senzaGm();
        const viste: string[][] = [];
        const stop = watchSession(CODICE, s => viste.push(s.monsters.map(m => m.name)), e => { throw e; });
        await assesta();
        viste.length = 0;
        rete.guasta('transazione', 'appeso');
        try {
            await aggiungi();
            expect.soft(tabella()).toContain('Lupo 13');
            expect.soft(uscita()).toBe(true);
            expect.soft(testoPagina()).not.toContain(attesa);
            await passaTempo(1100);
            expect.soft(testoPagina()).toContain(attesa);
        } finally { rete.sblocca(); await assesta(); stop(); }
        expect(uscita()).toBe(false);
        expect(testoPagina()).not.toContain(attesa);
        expect(viste.length).toBeGreaterThan(0);
        expect(viste.every(v => v.join() === 'Lupo')).toBe(true);
    });

    it('5. i danni seguono la riga ancora da aggiungere', async () => {
        await apreIlGm();
        const visti: (number | undefined)[] = [];
        const stop = watchSession(CODICE, s => { if (s.monsters.length) visti.push(s.monsters[0].hp?.value); }, e => { throw e; });
        rete.stacca();
        try {
            await orco();
            await danno(5);
            expect.soft(uno('.gm-hp-bar').textContent).toContain('25/30');
            visti.length = 0;
        } finally { rete.riattacca(); await assesta(); stop(); }
        expect.soft([...new Set(visti)]).toEqual([25]);
        await apreIlGm();
        expect(uno('.gm-hp-bar').textContent).toContain('25/30');
    });

    it('i danni in volo restano protetti e la risposta persa non li raddoppia', async () => {
        await apreIlGm();
        await orco();
        // Se la rete tornasse subito, riproverebbe l'SDK da solo e l'app non resterebbe mai in dubbio
        rete.guasta('transazione', 'scrive-e-cade');
        await danno(5);
        expect.soft(uscita()).toBe(true);
        expect.soft(uno('.gm-hp-bar').textContent).toContain('25/30');
        expect.soft(rete.tentativiDi('transazione').at(-1)?.percorsi).toContain(TAVOLO + '/gmState/monsterStats');
        // Il secondo GM ha curato 2 PF tra il commit e la ripetizione del primo.
        const path = TAVOLO + '/gmState/monsterStats';
        const stats = rete.leggi(path)?.stats as Record<string, { hp: { value: number } }>;
        const id = Object.keys(stats)[0];
        rete.scrivi(path, { stats: { [id]: { ...stats[id], hp: { ...stats[id].hp, value: 27 } } } });
        await passaTempo(650);
        expect(uscita()).toBe(false);
        expect(uno('.gm-hp-bar').textContent).toContain('27/30');
        await apreIlGm();
        expect(uno('.gm-hp-bar').textContent).toContain('27/30');
    });

    it('6. la fascia pubblica segue i PF anche dopo più di cinque secondi senza rete', async () => {
        preparaTavolo({ showMonsterHealth: true });
        await apreIlGm();
        await orco();
        rete.stacca();
        try {
            await danno(28);
            await passaTempo(5150);
            expect.soft(uno('.gm-hp-bar').textContent).toContain('2/30');
        } finally { rete.riattacca(); await assesta(); }
        await apreIlGm();
        expect(uno('.gm-hp-bar').textContent).toContain('2/30');
        await apreIlGiocatore('kyra', 'Kyra');
        expect(riga('Orco').textContent).toContain('Quasi a terra');
    }, 15000);

    it('7. aggiunta dopo il proprio svuotamento senza rete', async () => {
        await apreIlGm();
        rete.stacca();
        try {
            await svuota();
            await orco();
            expect.soft(tabella()).toContain('Orco 0');
        } finally { rete.riattacca(); await assesta(); }
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toContain('Orco 0');
    });

    it.each([true, false])('8. il lettore c61cc2541 vede la fine una sola volta, GM %s', async gm => {
        tirato('kyra', 'Kyra', 20);
        if (gm) await apreIlGm(); else await senzaGm();
        await svuota();
        const stato = rete.leggi(TAVOLO)!;
        expect.soft(typeof stato.initiativeClearedAt).toBe('number');
        expect.soft(lettorePrecedente(dati('rolls') as unknown as SessionRoll[], stato.initiativeClearedAt as number).size).toBe(0);
        expect.soft(finePrecedente(stato, JSON.parse(JSON.stringify(stato)))).toBe(false);
        if (!gm) expect(stato).not.toHaveProperty('initiativeClearedAtServer');
        else {
            await pulisci();
            expect(typeof rete.leggi(TAVOLO)?.rollsClearedAt).toBe('number');
        }
    });

    it.each(['GM', 'giocatore'])('9. orologio %s indietro di un minuto, registro e ordine', async chi => {
        tirato('kyra', 'Kyra', 20);
        await apreIlGm();
        await svuota();
        await pulisci();
        if (chi === 'giocatore') await apreIlGiocatore('io', 'Valeros');
        else await apreCreature();
        // L'orologio del server finto deve continuare a scorrere indipendentemente da quello dei dadi.
        const vero = Date.now.bind(Date);
        rete.oraServer = vero;
        const lento = vi.spyOn(Date, 'now').mockImplementation(() => vero() - 60000);
        try {
            if (chi === 'GM') await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
            else await tiraIniziativa();
        } finally { lento.mockRestore(); }
        await assesta();
        const [nome, totale] = chi === 'GM' ? ['Orco', 17] : ['Valeros', 16];
        expect.soft(tabella()).toContain(`${nome} ${totale}`);
        expect(registro()).toContain(`${nome} = ${totale}`);
    });

    it.each(['permesso', 'altro incontro'])('ottavo giro, il rifiuto vero resta fino alla modifica riuscita, %s', async motivo => {
        await senzaGm();
        rete.stacca();
        await aggiungi();
        if (motivo === 'permesso') rete.guasta('transazione', 'negato');
        else preparaTavolo({ gmUid: '', gmless: true, initiativeClearedAt: Date.now() });
        rete.riattacca();
        await assesta();
        expect.soft(testoPagina().includes('Il server ha rifiutato una modifica ai mostri')).toBe(motivo === 'permesso');
        await aggiungi('Gatto');
        expect(tabella().filter(v => v.endsWith('13'))).toEqual(['Gatto 13']);
        expect(testoPagina()).not.toContain('Il server ha rifiutato una modifica ai mostri');
        expect(uscita()).toBe(false);
    });

    it('ottavo giro, il rifiuto non blocca la salute delle nuove creature', async () => {
        preparaTavolo({ showMonsterHealth: true });
        await apreIlGm();
        rete.guasta('transazione', 'negato');
        await orco();
        expect(testoPagina()).toContain('Il server ha rifiutato una modifica ai mostri');
        await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
        await assesta();
        expect(testoPagina()).not.toContain('Il server ha rifiutato una modifica ai mostri');
        await apreIlGiocatore('io', 'Valeros');
        expect(riga('Orco').textContent).toContain('Illeso');
    });

    it('deadline-exceeded e aborted non scartano l’aggiunta', async () => {
        await senzaGm();
        const tx = vi.spyOn(moduloFirestore, 'runTransaction')
            .mockRejectedValueOnce({ code: 'deadline-exceeded' })
            .mockRejectedValueOnce({ code: 'aborted' });
        try {
            await aggiungi();
            expect(tabella()).toContain('Lupo 13');
            await passaTempo(1000);
            expect(tx).toHaveBeenCalledTimes(3);
        } finally { tx.mockRestore(); }
        await apreIlGiocatore('kyra', 'Kyra');
        expect(tabella()).toEqual(['Lupo 13', 'Valeros 0', 'Kyra 0']);
    });

    it('due dispositivi GM, seme 62026, modifiche e cadute a metà', async () => {
        await apreIlGm();
        let seed = 62026;
        const scegli = (n: number) => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return Math.floor(seed / 2 ** 32 * n);
        };
        // Come due pagine: stesso account, code di operazioni e viste indipendenti.
        const altraPagina = '../services/gmSession?dispositivo=62026';
        const dispositivi = [await import('../services/gmSession'), await import(/* @vite-ignore */ altraPagina) as typeof import('../services/gmSession')];
        const viste: Session[] = [];
        const chiudi = dispositivi.map((d, i) => d.watchSession(CODICE, s => { viste[i] = s; }, e => { throw e; }));
        const attesi = new Map<string, { total: number; hp: number }>();
        const confronta = () => {
            for (const vista of viste) {
                expect(vista.monsters.map(m => [m.name, m.total, m.hp?.value])).toEqual([...attesi].map(([n, m]) => [n, m.total, m.hp]));
                expect(new Set(vista.monsters.map(m => m.id)).size).toBe(attesi.size);
                expect(vista.monsterEditFailed).toBeFalsy();
            }
            expect(viste[0].monsters).toEqual(viste[1].monsters);
            expect(viste[0].currentTurn).toBe(viste[1].currentTurn);
            expect(viste[0].round).toBe(viste[1].round);
            expect(tabella().filter(v => v.startsWith('Bestia')).sort()).toEqual([...attesi].map(([n, m]) => n + ' ' + m.total).sort());
        };
        try {
            await assesta();
            for (let giro = 0; giro < 8; giro++) {
                const i = scegli(2);
                const autore = dispositivi[i];
                const altro = dispositivi[1 - i];
                if (giro === 4) {
                    await altro.clearSessionInitiative(CODICE);
                    attesi.clear();
                    await assesta();
                    confronta();
                }
                const nome = 'Bestia' + giro;
                const totale = 1 + scegli(20);
                const danni = 1 + scegli(10);
                rete.stacca();
                await assesta();
                const invii = [autore.addSessionMonsterCopies(CODICE, { name: nome, dex: 0, stats: { hp: { value: 30, max: 30, temp: 0 } } }, 1)];
                const nuovo = viste[i].monsters.find(m => m.name === nome)!;
                invii.push(autore.updateSessionMonsterInitiative(CODICE, nuovo, totale));
                invii.push(autore.updateSessionMonsterStats(CODICE, nuovo.id, { kind: 'hp', expression: { kind: 'damage', amount: danni } }));
                attesi.set(nome, { total: totale, hp: 30 - danni });
                if (attesi.size > 2) {
                    const via = viste[i].monsters[scegli(attesi.size - 1)];
                    invii.push(autore.removeSessionMonster(CODICE, via.id, viste[i].monsters));
                    attesi.delete(via.name);
                }
                rete.guasta('transazione', giro % 2 ? 'scrive-e-tace' : 'senza-rete');
                rete.riattacca();
                await act(async () => { await Promise.all(invii); });
                await assesta();
                const bersaglio = viste[1 - i].monsters[scegli(attesi.size)];
                const altriDanni = 1 + scegli(4);
                if (giro % 3 === 0) rete.guasta('transazione', 'scrive-e-tace');
                await act(async () => {
                    await altro.updateSessionMonsterStats(CODICE, bersaglio.id, { kind: 'hp', expression: { kind: 'damage', amount: altriDanni } });
                    await altro.changeSession(CODICE, { currentTurn: bersaglio.id, round: giro + 1 });
                });
                attesi.get(bersaglio.name)!.hp -= altriDanni;
                await assesta();
                expect(viste[i].currentTurn).toBe(bersaglio.id);
                confronta();
            }
            expect(uscita()).toBe(false);
        } finally { rete.riattacca(); chiudi.forEach(stop => stop()); }
    }, 25000);

    it('10. un tiro locale dopo lo svuotamento in attesa entra subito in tabella', async () => {
        tirato('kyra', 'Kyra', 20);
        await apreIlGm();
        rete.stacca();
        try {
            await svuota();
            await apreCreature();
            await premi(pulsante('Pubblico', uno('#gm-add-creature-panel')));
            expect.soft(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
        } finally { rete.riattacca(); window.dispatchEvent(new Event('online')); await assesta(); }
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0', 'Kyra 0']);
    });

    it('10. prima della conferma i vecchi tiri sono a zero e il nuovo combattimento parte dall’Orco', async () => {
        tirato('kyra', 'Kyra', 20);
        tirato('io', 'Valeros', 12);
        await apreIlGm();
        rete.stacca();
        try {
            await svuota();
            expect.soft(tabella()).toEqual(['Valeros 0', 'Kyra 0']);
            await orco();
            await iniziativaAMano('Orco', 13);
            await premi('.gm-next-turn-btn');
            expect.soft(uno('.gm-combatant-current').textContent).toContain('Orco');
        } finally { rete.riattacca(); await assesta(); }
    });
});

it('Tieni segreto non pubblica neppure l’id del tiro', async () => {
    await apreIlGm();
    await apreCreature();
    await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
    const id = dati('gmRolls')[0].id as string;
    await premi(pulsante('Tieni segreto'));
    expect(await leggeUnGiocatore('kyra')).not.toContain(id);
    await riapri();
    expect(testoPagina()).not.toContain('Tieni segreto');
    await premi(pulsante('Aggiungi alla tabella'));
    expect(tabella()).toContain('Orco 17');
});

it('senza rete mostra subito le modifiche e al ritorno le applica alla nuova tabella', async () => {
    preparaTavolo({ gmUid: '', gmless: true });
    await apreIlGiocatore('io', 'Valeros');
    rete.stacca();
    try {
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), 'Lupo');
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
        expect(tabella()).toContain('Lupo 0');
        await iniziativaAMano('Lupo', 12);
        expect.soft(tabella()).toContain('Lupo 12');
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 1100)); });
        expect.soft(testoPagina()).toContain('Modifiche ai mostri in attesa di conferma');
        preparaTavolo({ gmUid: '', gmless: true, monsters: [{ id: 'm', isMonster: true, name: 'Orco', total: 13, dex: 1, order: 1 }] });
    } finally { rete.riattacca(); await assesta(); }
    expect(tabella()).toEqual(['Orco 13', 'Lupo 12', 'Valeros 0', 'Kyra 0']);
    expect(testoPagina()).not.toContain('Modifiche ai mostri in attesa di conferma');
});

it('un tiro senza data di ricezione con orologio avanti non blocca il successivo dopo Pulisci tiri', async () => {
    tirato('io', 'Valeros', 9);
    const path = `${TAVOLO}/rolls/tiro-io`;
    rete.scrivi(path, { ...rete.leggi(path), timestamp: Date.now() + 60000 });
    await apreIlGm();
    await premi(pulsante('Pulisci tiri'));
    await premi(pulsante('Sì, pulisci'));
    await apreIlGiocatore('io', 'Valeros');
    await tiraIniziativa();
    expect(tabella()).toContain('Valeros 16');
});

it('il GM ritrova la scelta vecchia e rimuove il riferimento pubblico', async () => {
    await apreIlGm();
    await apreCreature();
    await premi(pulsante('Solo GM', uno('#gm-add-creature-panel')));
    const id = dati('gmRolls')[0].id as string;
    await altroBrowser();
    preparaTavolo({ secretRollIds: [id] });
    await apreIlGm();
    expect(testoPagina()).not.toContain('Tieni segreto');
    expect(await leggeUnGiocatore('kyra')).not.toContain(id);
    await premi(pulsante('Aggiungi alla tabella'));
    expect(tabella()).toContain('Orco 17');
});

it('i tiri anteriori alla pulizia ricevuti in ritardo restano esclusi', async () => {
    tirato('kyra', 'Kyra', 20);
    await apreIlGm();
    await premi('#gm-tools-btn');
    await premi(pulsante('Svuota iniziativa'));
    await premi(pulsante('Sì, svuota'));
    await premi(pulsante('Pulisci tiri'));
    await premi(pulsante('Sì, pulisci'));
    tirato('io', 'Valeros', 9);
    const path = `${TAVOLO}/rolls/tiro-io`;
    rete.scrivi(path, { ...rete.leggi(path), createdAt: moduloFirestore.serverTimestamp() });
    await assesta();
    expect(tabella()).toContain('Valeros 0');
    expect(registro()).toEqual([]);
});

it('Kyra rientra a zero prima del passaggio e il posto resta a 20', async () => {
    const orco = { id: 'm1', name: 'Orco', total: 17, isMonster: true, dex: 1, order: 1 };
    preparaTavolo({ currentTurn: 'kyra', manualPlayerInitiatives: { kyra: 20, io: 12 },
        monsters: [orco, { ...orco, id: 'm2', name: 'Goblin', total: 15 }] });
    await apreIlGm();
    await premi(pulsante('Rimuovi dalla sessione: Kyra'));
    await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
    await altroBrowser();
    rete.entra('kyra');
    writeAuthHint(true, 'kyra');
    upsertCharacter(guerriero({ id: 'pg-kyra', name: 'Kyra' }), { immediate: true });
    await apriApp('/join?code=ABCD1234');
    await premi(pulsante('Entra nella sessione'));
    await apreIlGm();
    expect(tabella()).toEqual(['Orco 17', 'Goblin 15', 'Valeros 12', 'Kyra 0']);
    const visti = [];
    for (let i = 0; i < 4; i++) {
        await premi('.gm-next-turn-btn');
        visti.push([uno('.gm-combatant-current .gm-combatant-name-line').textContent?.trim(), uno('.gm-round-number').textContent]);
    }
    expect(visti).toEqual([['Orco', '1'], ['Goblin', '1'], ['Valeros', '1'], ['Kyra', '1']]);
});

it.each(['disconnessa', 'rimossa'])('Tesoro, la spunta di Kyra %s non conta per il nuovo invio', async stato => {
    siede('merisiel', 'Merisiel');
    await apreIlGm();
    await premi('#gm-tab-treasure');
    const spunta = (nome: string) => premi(uno('input', conTesto('.gm-treasure label', nome)));
    await spunta('Valeros');
    await spunta('Merisiel');
    await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), '3');
    rete.guasta('transazione', 'senza-rete');
    await premi(pulsante('Dai le monete'));
    await premi('#gm-tab-session');
    if (stato === 'rimossa') {
        await premi(pulsante('Rimuovi dalla sessione: Kyra'));
        await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
    } else {
        const path = `${TAVOLO}/members/kyra`;
        await act(async () => { rete.scrivi(path, { ...rete.leggi(path), connected: false }); });
        await assesta();
    }
    await premi('#gm-tab-treasure');
    await spunta('Valeros');
    await spunta('Merisiel');
    expect.soft(testoPagina()).not.toContain('Riproverai');
    expect.soft(uno('[data-testid="gm-treasure-plan"]').textContent).toContain('Totale: 6 mo');
    await premi(pulsante('Dai le monete'));
    expect(['io', 'merisiel', 'kyra'].map(uid => dati(`members/${uid}/gifts`).map(d => d.copper))).toEqual([[300], [300], []]);
    expect(uno('.gm-treasure [role="alert"]').textContent).toContain('Kyra');
    expect(pulsante('Riprova').disabled).toBe(stato === 'rimossa');
    expect(pulsante('È arrivata').disabled).toBe(false);
    await premi(pulsante('Non è arrivata'));
    await premi(pulsante('Scarta'));
    expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('6 mo');
});

describe('settimo giro, turno in sospeso', () => {
    const orco = { id: 'm1', name: 'Orco', total: 17, isMonster: true, dex: 1, order: 1 };
    const goblin = { ...orco, id: 'm2', name: 'Goblin', total: 15 };
    const base = { currentTurn: 'kyra', manualPlayerInitiatives: { kyra: 20, io: 12 }, monsters: [orco, goblin] };
    const manuale = `${TAVOLO}/order/manual`;
    const togli = async (nome: string) => {
        if (nome === 'Kyra') {
            await premi(pulsante('Rimuovi dalla sessione: Kyra'));
            await premi(pulsante('Rimuovi', uno('.gm-member-remove-confirm')));
        } else {
            await premi(uno('.gm-row-toggle', riga(nome)));
            await premi(pulsante(`Rimuovi: ${nome}`));
        }
    };
    const rientra = async (total = 0) => {
        await altroBrowser();
        rete.entra('kyra');
        writeAuthHint(true, 'kyra');
        upsertCharacter(guerriero({ id: 'pg-kyra', name: 'Kyra' }), { immediate: true });
        await apriApp('/join?code=ABCD1234');
        await premi(pulsante('Entra nella sessione'));
        await apreIlGm();
        if (total) await iniziativaAMano('Kyra', total);
    };
    const su = async (nome: string, vecchia = false) => {
        // Il pulsante della vecchia versione scambia solo gli id visibili.
        const vecchio = vecchia && vi.spyOn(await import('../services/gmSessionLogic'), 'moveVisibleEntry')
            .mockImplementationOnce((rows, id) => {
                const ids = rows.map(r => r.id);
                const i = ids.indexOf(id);
                ids.splice(i - 1, 0, ...ids.splice(i, 1));
                return ids;
            });
        try { await premi(uno("[aria-label=\"Sposta su nell'iniziativa\"]", riga(nome))); }
        finally { if (vecchio) vecchio.mockRestore(); }
    };
    const passa = async (...attesi: string[]) => {
        const visti = [];
        for (const _ of attesi) {
            await premi('.gm-next-turn-btn');
            visti.push(uno('.gm-combatant-current .gm-combatant-name-line').textContent?.trim() + ' ' + uno('.gm-round-number').textContent);
        }
        expect(visti).toEqual(attesi);
    };

    it('1. la seconda rimozione di Kyra ultima non ripete il primo round', async () => {
        preparaTavolo(base);
        await apreIlGm();
        await togli('Kyra');
        await su('Valeros');
        await passa('Orco 1');
        await rientra();
        await passa('Valeros 1', 'Goblin 1', 'Kyra 1');
        await togli('Kyra');
        await passa('Orco 2');
        expect(rete.leggi(manuale)?.ids).toEqual(['m1', 'io', 'm2']);
    });

    it.each([[20, 20], [20, 0], [16, 16], [16, 0]])('2. ordine con id nudo, Kyra da %i rientra a %i', async (total, nuovo) => {
        preparaTavolo({ ...base, manualPlayerInitiatives: { kyra: total, io: 12 } });
        await apreIlGm();
        await su('Valeros');
        await togli('Kyra');
        await rientra(nuovo);
        expect(tabella().indexOf('Kyra ' + nuovo)).toBe(total === 20 ? 0 : 1);
        await su('Goblin');
        if (total === 20) await passa('Orco 1', 'Goblin 1', 'Valeros 1', 'Kyra 2');
        else await passa('Goblin 1', 'Valeros 1', 'Orco 2', 'Kyra 2');
        expect(rete.leggi(manuale)?.ids).not.toContain('turn/kyra');
    });

    it('Kyra rientra e scende sotto Goblin, resta nel round corrente', async () => {
        preparaTavolo(base);
        await apreIlGm();
        await su('Valeros');
        await togli('Kyra');
        await rientra();
        await su('Orco');
        await su('Valeros');
        await su('Goblin');
        await passa('Orco 1', 'Valeros 1', 'Goblin 1', 'Kyra 1');
    });

    it.each([false, true])('3. due versioni scambiano le righe sotto il posto, senza GM %s', async senza => {
        preparaTavolo({ ...base, ...(senza ? { gmUid: '', gmless: true } : {}) });
        if (senza) await apreIlGiocatore('io', 'Valeros');
        else await apreIlGm();
        await passa('Orco 1');
        await togli('Orco');
        await su('Valeros');
        await su('Goblin', true);
        await passa('Goblin 1', 'Valeros 1', 'Kyra 2');
    });

    it.each([false, true])('vecchio turno senza elenco, segnaposto ignorato e ripulito, senza GM %s', async senza => {
        preparaTavolo({ ...base, currentTurn: orco, monsters: [goblin], ...(senza ? { gmUid: '', gmless: true } : {}) });
        rete.scrivi(manuale, { ids: ['turn/m1', 'kyra', 'io', 'm2'] });
        if (senza) await apreIlGiocatore('io', 'Valeros');
        else await apreIlGm();
        await su('Goblin');
        await passa('Goblin 1', 'Valeros 1');
        expect(rete.leggi(manuale)?.ids).toEqual(['kyra', 'm2', 'io']);
    });

    it.each([false, true])('due rimozioni, Kyra esce da chi ha già agito e rientra, ordine a mano %s', async manual => {
        preparaTavolo(base);
        await apreIlGm();
        if (manual) await su('Valeros');
        await passa('Orco 1');
        await togli('Orco');
        await togli('Kyra');
        if (manual) await su('Goblin');
        await rientra();
        await passa('Goblin 1', 'Valeros 1', 'Kyra 1');
    });

    it.each([false, true])('più mostri tolti senza GM, ordine a mano %s', async manual => {
        preparaTavolo({ ...base, gmUid: '', gmless: true, currentTurn: 'm1' });
        await apreIlGiocatore('io', 'Valeros');
        if (manual) await su('Valeros');
        await togli('Orco');
        await togli('Goblin');
        await su('Valeros', true);
        await passa('Valeros 2', 'Kyra 2');
    });

    it.each([16, 18])('il rinforzo a %i resta dalla sua parte anche dopo una freccia più sotto', async total => {
        preparaTavolo({ ...base, gmUid: '', gmless: true });
        await apreIlGiocatore('io', 'Valeros');
        await passa('Orco 1');
        await togli('Orco');
        await scrivi(uno<HTMLInputElement>('input[placeholder^="Nome mostro"]'), 'Lupo');
        await scrivi(uno<HTMLInputElement>('input[placeholder="Iniziativa"]'), String(total));
        await premi(conTesto<HTMLButtonElement>('button', 'Aggiungi mostro'));
        await su('Valeros');
        if (total === 16) await passa('Lupo 1', 'Valeros 1', 'Goblin 1', 'Kyra 2');
        else await passa('Valeros 1', 'Goblin 1', 'Kyra 2', 'Lupo 2');
    });

    it.each(['turno assegnato', 'svuotamento'])('il posto sparisce dopo %s', async come => {
        preparaTavolo(base);
        await apreIlGm();
        await passa('Orco 1');
        await togli('Orco');
        await su('Valeros');
        if (come === 'turno assegnato') {
            await premi(uno('.gm-set-turn-btn', riga('Valeros')));
            expect(rete.leggi(TAVOLO)?.currentTurn).toBe('io');
            await passa('Goblin 1');
        } else {
            await premi('#gm-tools-btn');
            await premi(pulsante('Svuota iniziativa'));
            await premi(pulsante('Sì, svuota'));
            expect(rete.leggi(TAVOLO)?.currentTurn).toBe('');
            await passa('Valeros 1');
        }
    });

    it('seme 72026, nessun doppio turno o salto sotto il posto in otto round', async () => {
        let seed = 72026;
        const scegli = (n: number) => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return Math.floor(seed / 2 ** 32 * n);
        };
        const extra = Array.from({ length: 8 }, (_, i) => ({ ...orco, id: 'b' + i, name: 'Belva ' + i, total: 11 - i }));
        preparaTavolo({ ...base, currentTurn: '', monsters: [...base.monsters, ...extra] });
        await apreIlGm();
        const ordine = ['Kyra', 'Orco', 'Goblin', 'Valeros', ...extra.map(m => m.name)];
        const agito = new Set<string>();
        const avanza = async (nome: string, round: number) => {
            await passa(nome + ' ' + round);
            expect(agito.has(nome)).toBe(false);
            agito.add(nome);
        };
        await avanza('Kyra', 1);
        for (let round = 1; round <= 8; round++) {
            const possibili = ordine.filter((n, i) => i > 0 && n !== 'Valeros');
            const tolto = round === 1 ? 'Kyra' : possibili[scegli(possibili.length)];
            for (const nome of ordine.slice(1, ordine.indexOf(tolto) + 1)) await avanza(nome, round);
            await togli(tolto);
            agito.delete(tolto);
            ordine.splice(ordine.indexOf(tolto), 1);
            const ritorna = tolto === 'Kyra' || (round % 3 === 0 && ordine.includes('Kyra'));
            if (ritorna && tolto !== 'Kyra') {
                await togli('Kyra');
                agito.delete('Kyra');
                ordine.splice(ordine.indexOf('Kyra'), 1);
            }
            const mosse = 2 + scegli(3);
            for (let i = 0; i < mosse; i++) {
                const j = 1 + scegli(ordine.length - 1);
                await su(ordine[j], i % 2 === 1);
                [ordine[j - 1], ordine[j]] = [ordine[j], ordine[j - 1]];
            }
            if (ritorna) {
                await rientra();
                ordine.push('Kyra');
            }
            expect(tabella().map(r => r.slice(0, r.lastIndexOf(' ')))).toEqual(ordine);
            // Il primo posto era a 20. Poi si riparte dopo l'ultimo superstite che ha agito.
            const sotto = ordine.slice(1 + Math.max(-1, ...[...agito].map(n => ordine.indexOf(n))));
            for (const nome of sotto) await avanza(nome, round);
            agito.clear();
            await avanza(ordine[0], round + 1);
        }
    }, 60_000);
});

describe('Tesoro in due schede del GM', () => {
    const chiave = `pf2e-gm-treasure-pending-${CODICE}`;
    const registro = `pf2e-gm-treasure-${CODICE}`;
    const avvisa = async (key: string) => {
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key, newValue: localStorage.getItem(key) })); });
    };
    const invia = async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
        await premi(uno('input', conTesto('.gm-treasure label', 'Kyra')));
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), '3');
        rete.guasta('transazione', 'appeso-altrove');
        await premi(pulsante('Dai le monete'));
        await scadono();
    };

    it.each(['scartata', 'registrata'])('la conferma tardiva vale una volta anche se altrove è già stata %s', async esito => {
        await invia();
        // Una scheda della versione precedente può ancora chiudere la consegna.
        if (esito === 'registrata') {
            localStorage.setItem(registro, JSON.stringify([JSON.parse(localStorage.getItem(chiave)!).deliveries[0].entry]));
            await avvisa(registro);
        }
        localStorage.removeItem(chiave);
        await avvisa(chiave);
        rete.sblocca();
        await assesta();
        expect(dati('members/io/gifts').map(d => d.copper)).toEqual([300]);
        expect.soft(uno('[data-testid="gm-treasure-given"]').textContent).toContain('3 mo');
        expect(uno('.gm-treasure').textContent).toContain('Monete consegnate.');
        expect(JSON.parse(localStorage.getItem(registro)!)).toHaveLength(1);
    });

    it.each(['risposta', 'chiusura', 'risposta senza Web Locks', 'chiusura senza Web Locks', 'risposta con request rifiutata', 'risposta negata'])('la seconda scheda aspetta la %s della prima', async fine => {
        const { locks, senzaLocks } = await import('./schedaVeraTestUtils');
        if (fine.includes('senza')) senzaLocks();
        if (fine.includes('request')) vi.spyOn(locks, 'request').mockRejectedValue(new Error('Web Locks non disponibili'));
        // Due copie del pannello con memorie distinte, stessa rete, archivio e Web Locks.
        const pannello = await import('../components/desktop/GMTreasurePanel');
        const prima = await vi.importActual<typeof pannello>('../components/desktop/GMTreasurePanel?prima=' + fine);
        const copia = vi.spyOn(pannello, 'GMTreasurePanel').mockImplementation(prima.GMTreasurePanel);
        await invia();
        await premi('#gm-tab-session');
        copia.mockRestore();
        await premi('#gm-tab-treasure');
        const testo = () => uno('.gm-treasure').textContent;
        expect.soft(testo()).toContain('Invio in corso in un’altra scheda del browser');
        expect.soft(testo()).not.toContain('Non è arrivata');
        if (fine === 'risposta negata') {
            rete.rifiuta('transazione');
            rete.sblocca();
            await assesta();
            await avvisa(chiave);
            expect(testo()).toContain('Consegna non riuscita');
            expect(uno<HTMLInputElement>('#gm-treasure-gp').value).toBe('3');
            expect(dati('members/io/gifts')).toEqual([]);
        } else if (fine.startsWith('risposta')) {
            rete.sblocca();
            await assesta();
            await avvisa(chiave);
            await avvisa(registro);
            expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('3 mo');
            expect(testo()).not.toContain('Invio in corso');
            expect.soft(testo()).toContain('Monete consegnate.');
            expect.soft(uno<HTMLInputElement>('#gm-treasure-gp').value).toBe('');
            expect(pulsante('Dai le monete').disabled).toBe(true);
        } else {
            locks.tenuti.clear();
            if (fine.includes('senza')) vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 91_000);
            await vi.waitFor(() => expect(testo()).toContain('Consegna non confermata'), { timeout: 2000 });
            expect(pulsante('Riprova').disabled).toBe(false);
            expect(pulsante('È arrivata').disabled).toBe(false);
            await premi(pulsante('Non è arrivata'));
            await premi(pulsante('Scarta'));
            expect(localStorage.getItem(chiave)).toBeNull();
            // Libera anche la transazione della copia di prova.
            rete.sblocca();
            await assesta();
        }
    });

    it.each(['conferma', 'rifiuto', 'stesso importo per Kyra'])('settimo giro, bozza nella seconda scheda e %s', async esito => {
        const pannello = await import('../components/desktop/GMTreasurePanel');
        const Prima = pannello.GMTreasurePanel;
        const { GMTreasurePanel: Seconda } = await vi.importActual<typeof pannello>('../components/desktop/GMTreasurePanel?bozza=' + esito);
        const copia = vi.spyOn(pannello, 'GMTreasurePanel').mockImplementation(props => <><Prima {...props} /><Seconda {...props} /></>);
        try {
            await apreIlGm();
            await premi('#gm-tab-treasure');
            const [a, b] = tutti('.gm-treasure');
            const importo = (p: HTMLElement) => uno<HTMLInputElement>('#gm-treasure-gp', p);
            const spunta = (p: HTMLElement, nome: string) => uno<HTMLInputElement>('input', conTesto('label', nome, p));
            const altro = esito === 'stesso importo per Kyra';
            await premi(spunta(b, altro ? 'Valeros' : 'Kyra'));
            if (!altro) await premi(spunta(b, "Dividi l'importo"));
            await scrivi(importo(b), altro ? '3' : '5');
            await premi(spunta(a, 'Kyra'));
            await scrivi(importo(a), '3');
            rete.guasta('transazione', 'appeso-altrove');
            await premi(pulsante('Dai le monete', a));
            await avvisa(chiave);
            expect(b.textContent).toContain('Invio in corso in un’altra scheda');
            if (esito === 'rifiuto') rete.rifiuta('transazione');
            rete.sblocca();
            await assesta();
            await avvisa(registro);
            await avvisa(chiave);
            expect.soft(b.textContent).toContain(esito === 'rifiuto' ? 'Consegna non riuscita' : 'Monete consegnate.');
            expect.soft(importo(b).value).toBe(altro ? '3' : '5');
            expect.soft(spunta(b, 'Kyra').checked).toBe(altro);
            expect.soft(spunta(b, 'Valeros').checked).toBe(!altro);
            expect.soft(spunta(b, "Dividi l'importo").checked).toBe(!altro);
            expect(dati('members/io/gifts').map(d => d.copper)).toEqual(esito === 'rifiuto' ? [] : [300]);
            expect(dati('members/kyra/gifts')).toEqual([]);
        } finally { copia.mockRestore(); rete.accetta(); }
    });

    it('settimo giro, request rifiutata usa la scadenza anche se query funziona', async () => {
        const { locks } = await import('./schedaVeraTestUtils');
        const request = vi.spyOn(locks, 'request').mockRejectedValue(new Error('Web Locks non disponibili'));
        try {
            await invia();
            expect.soft(uno('.gm-treasure').textContent).toContain('Invio');
            rete.sblocca();
            await assesta();
            expect.soft(uno('.gm-treasure').textContent).toContain('Monete consegnate.');
            expect(dati('members/io/gifts').map(d => d.copper)).toEqual([300]);
        } finally { request.mockRestore(); }
    });

    it('Riprova avvisa anche una scheda già aperta sulle stesse quote', async () => {
        await apreIlGm();
        await premi('#gm-tab-treasure');
        await scrivi(uno<HTMLInputElement>('#gm-treasure-gp'), '3');
        rete.guasta('transazione', 'senza-rete');
        await premi(pulsante('Dai le monete'));
        rete.guasta('transazione', 'senza-rete');
        await premi(pulsante('Riprova'));
        const prima = localStorage.getItem(chiave);
        rete.guasta('transazione', 'appeso');
        await premi(pulsante('Riprova'));
        // Il browser invia storage solo se il valore è cambiato.
        expect.soft(localStorage.getItem(chiave)).not.toBe(prima);
        rete.sblocca();
        await assesta();
        expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('6 mo');
    });
});
