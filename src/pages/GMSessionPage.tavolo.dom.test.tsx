// @vitest-environment happy-dom
/**
 * Il tavolo della sessione nell'app intera: il GM preme i pulsanti del suo pannello, poi si guarda che cosa vede il giocatore dal suo browser
 * e che cosa potrebbe leggere dal server. Di finto c'e' solo la rete (`services/firestoreFintoTestUtils.ts`), con le regole vere.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeAuthHint } from '../services/authHint';
import { moduloFirestore, rete } from '../services/firestoreFintoTestUtils';
import { activeSession, OUTBOX } from '../services/gmSession';
import { upsertCharacter } from '../utils/characterStorage';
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
const tirato = (uid: string, nome: string, total: number) => rete.scrivi(`${TAVOLO}/rolls/tiro-${uid}`, {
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
            expect(testoPagina()).toContain('Operazione fallita.');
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
        if (typeof stato[campo] === 'object') rete.scrivi(TAVOLO, { ...stato, [campo]: moduloFirestore.serverTimestamp() });
        await apreIlGiocatore('io', 'Valeros');
        await tiraIniziativa();
        expect(tabella()).toContain('Valeros 16');
        expect(registro()).toContain('Valeros = 16');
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
        expect.soft(testoPagina()).toContain('Modifiche ai mostri in attesa di connessione');
        preparaTavolo({ gmUid: '', gmless: true, monsters: [{ id: 'm', isMonster: true, name: 'Orco', total: 13, dex: 1, order: 1 }] });
    } finally { rete.riattacca(); await assesta(); }
    expect(tabella()).toEqual(['Orco 13', 'Lupo 12', 'Valeros 0', 'Kyra 0']);
    expect(testoPagina()).not.toContain('Modifiche ai mostri in attesa di connessione');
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

    it.each(['risposta', 'chiusura', 'risposta senza Web Locks', 'chiusura senza Web Locks'])('la seconda scheda aspetta la %s della prima', async fine => {
        const { locks, senzaLocks } = await import('./schedaVeraTestUtils');
        if (fine.includes('senza')) senzaLocks();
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
        if (fine.startsWith('risposta')) {
            rete.sblocca();
            await assesta();
            await avvisa(chiave);
            await avvisa(registro);
            expect(uno('[data-testid="gm-treasure-given"]').textContent).toContain('3 mo');
            expect(testo()).not.toContain('Invio in corso');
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
