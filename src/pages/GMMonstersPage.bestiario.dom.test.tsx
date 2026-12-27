// @vitest-environment happy-dom
/**
 * Il bestiario del GM nell'app intera: ogni parte di un mostro si scrive, si ricarica e si rilegge, nell'editor e sulla scheda da gioco; le copie
 * non si toccano fra loro; la scheda segue il turno con due copie in tabella e i tiri vanno alla sessione aperta. Di finto c'e' solo la rete.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { writeAuthHint } from '../services/authHint';
import { rete } from '../services/firestoreFintoTestUtils';
import { activateSession } from '../services/gmSession';
import { GM_MONSTERS_KEY, saveGMMonsters } from '../utils/gmMonsterStorage';
import { altroBrowser, apriAltra, apriApp, chiudiPagina, preparaPagina, premi, pulsante, riapri, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import { apreCreature, apreIlGiocatore, apreIlGm, CODICE, iniziativaAMano, leggeUnGiocatore, ORCO, preparaTavolo, registro, riga, siede, tabella, TAVOLO } from './tavoloVeroTestUtils';

vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() {} roll() {} } }));

const EDITOR = '/gm/monsters?tab=editor';
const COMBATTIMENTO = '/gm/monsters?tab=combat';
const testo = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
const elenco = () => tutti('.gm-list button').map(testo);
const scheda = () => testo(uno('.gm-sticky-statblock'));

type Campo = HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement;
const editor = () => uno('section[aria-labelledby="gm-editor-title"]');
/** Il campo con questa etichetta esatta (`n`-esimo, se ce ne sono piu' d'uno). */
function campo(etichetta: string, n = 0, dentro: ParentNode = editor()): Campo {
    const trovati = tutti('label', dentro).filter(l => {
        const copia = l.cloneNode(true) as HTMLElement;
        copia.querySelectorAll('input, select, textarea').forEach(c => c.remove());
        return testo(copia) === etichetta;
    }).map(l => uno<Campo>('input, select, textarea', l));
    if (!trovati[n]) throw new Error(`Nessun campo «${etichetta}» (${n})`);
    return trovati[n];
}
async function compila(etichetta: string, valore: string, n = 0, dentro: ParentNode = editor()) {
    const c = campo(etichetta, n, dentro);
    if (c.tagName !== 'TEXTAREA') return scrivi(c, valore);
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(c, valore);
        c.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
const attacchi = () => tutti('.gm-attack-card');
const azioni = () => tutti('.gm-entry', editor());
/** Un attacco come si legge nell'editor: nome, bonus, tratti e la formula dei danni nell'anteprima. */
const attacco = (n: number) => [
    ...['Nome attacco', 'Bonus al tiro per colpire', 'Tratti'].map(e => campo(e, 0, attacchi()[n]).value),
    /Anteprima:(.*?)(Scrivi a mano|Modalità guidata)/.exec(testo(attacchi()[n]))![1].trim(),
];
const azione = (n: number) => ['Nome azione', 'Costo in azioni', 'Descrizione, innesco e frequenza'].map(e => campo(e, 0, azioni()[n]).value);

/** Il GM apre il bestiario con questi mostri. */
async function ilGm(mostri: GMMonster[], indirizzo = EDITOR) {
    await apreIlGm();
    saveGMMonsters(mostri);
    await apriAltra(indirizzo);
}

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    preparaTavolo();
    siede('io', 'Valeros');
});
afterEach(chiudiPagina);

describe('modificare un mostro', () => {
    it('la conferma usa il nome aggiornato in elenco anche con una bozza aperta', async () => {
        await ilGm([{ ...ORCO, name: '', nameIt: '' }]);
        await compila('CA', '33');
        await act(async () => {
            saveGMMonsters([{ ...ORCO, ac: 33 }]);
            window.dispatchEvent(new StorageEvent('storage', { key: GM_MONSTERS_KEY }));
        });
        expect(elenco()).toEqual(['Orco · Livello 0']);
        const confirm = vi.fn(() => false);
        vi.stubGlobal('confirm', confirm);
        await premi(pulsante('Elimina mostro'));
        expect(confirm).toHaveBeenCalledWith('Eliminare «Orco»? Non si può annullare.');
    });
    const CAMPI: Record<string, string> = {
        'Nome (inglese)': 'Bridge Troll', 'Nome (italiano)': 'Troll del ponte', 'Tratti': 'giant, troll', 'Velocità (includi unità)': '30 feet, swim 20 feet',
        'Abilità e bonus': 'Athletics +14', 'Linguaggi': 'Jotun', 'Sensi': 'darkvision', 'Immunità': 'sleep', 'Debolezze e valori': 'fire 10',
        'Resistenze e valori': 'cold 5', 'Livello': '5', 'Percezione': '11', 'Tempra': '17', 'Riflessi': '12', 'Volontà': '9', 'CA': '20', 'PF': '115',
        'Durezza': '3', 'Forza': '5', 'Destrezza': '2', 'Costituzione': '6', 'Intelligenza': '-2', 'Saggezza': '1', 'Carisma': '-1', 'Taglia': 'large',
        'Rarità': 'rare', 'Fonte': 'Appunti miei', 'Nota sulla CA': '22 col ponte', 'Nota sui PF': 'regeneration 20', 'Nota sui tiri salvezza': '+1 contro magia',
        'Incantesimi (gradi, slot, CD, bonus di attacco e tradizione)': 'Luce, a volontà', 'Descrizione (inglese)': 'A toll collector.',
        'Descrizione (italiano)': 'Riscuote il pedaggio.\nOdia le capre.',
    };

    it('ogni campo resta come scritto dopo la ricarica e da un altro computer, e la scheda da gioco lo mostra', async () => {
        await ilGm([ORCO]);
        await premi(pulsante('Crea mostro'));
        for (const [etichetta, valore] of Object.entries(CAMPI)) await compila(etichetta, valore);
        await premi(campo('PNG (personaggio non giocante)'));
        expect(testoPagina()).toContain('Mostro salvato.');
        const riletto = async () => {
            await premi(pulsante('Troll del ponte · Livello 5'));
            expect(Object.fromEntries(Object.keys(CAMPI).map(e => [e, campo(e).value]))).toEqual(CAMPI);
            expect(campo('PNG (personaggio non giocante)').checked).toBe(true);
        };
        await riapri();
        await riletto();
        await apreIlGm();
        await apriAltra(EDITOR);
        await riletto();
        // Sulla scheda da gioco, in combattimento
        await premi(pulsante('Tavolo di Gioco & Combattimento'));
        const letta = scheda();
        for (const pezzo of ['CA20', 'PF115', 'Durezza3', 'Tempra+17', 'Riflessi+12', 'Volontà+9', 'Forza+5', 'Intelligenza-2', 'Raro', 'Grande', 'Fonte: Appunti miei', 'Odia le capre.', 'Luce, a volontà']) {
            expect(letta).toContain(pezzo);
        }
        // L'altro mostro non e' cambiato
        await premi(pulsante('Editor Bestiario'));
        await premi(pulsante('Orco · Livello 0'));
        expect([campo('Nome (italiano)').value, campo('PF').value, campo('CA').value, campo('PNG (personaggio non giocante)').checked]).toEqual(['', '30', '18', false]);
    });

    it('gli attacchi: danno guidato con un extra e un effetto, cambi e rimozioni toccano solo quello scelto', async () => {
        await ilGm([ORCO]);
        for (const nome of ['Ascia', 'Morso', 'Arco']) {
            await premi(pulsante('Aggiungi attacco'));
            await compila('Nome attacco', nome, attacchi().length - 1);
        }
        const morso = () => attacchi()[1];
        await compila('Bonus al tiro per colpire', '12', 0, morso());
        await compila('Tratti', 'agile', 0, morso());
        await compila('N° dadi', '2', 0, morso());
        await compila('Dado', 'd6', 0, morso());
        await compila('Mod. (+/-)', '4', 0, morso());
        await compila('Tipo di danno', 'perforante', 0, morso());
        await premi(pulsante('Aggiungi danno secondario o effetto', morso()));
        await compila('Dado', 'd4', 1, morso());
        await compila('Tipo di danno', 'veleno', 1, morso());
        await compila('Effetto speciale (es. Afferrare, Veleno)', 'Afferrare', 0, morso());
        const MORSO = ['Morso', '12', 'agile', '2d6+4 perforante più 1d4 veleno e Afferrare'];
        expect([0, 1, 2].map(attacco)).toEqual([['Ascia', '0', '', '1d8 tagliente'], MORSO, ['Arco', '0', '', '1d8 tagliente']]);
        // Un secondo extra, poi via il primo: resta quello giusto
        await premi(pulsante('Aggiungi un altro danno o effetto', morso()));
        await compila('Tipo di danno', 'freddo', 2, morso());
        expect(attacco(1)[3]).toBe('2d6+4 perforante più 1d4 veleno e Afferrare più 1d6 freddo');
        await premi(tutti('button', morso()).filter(b => b.textContent!.includes('Rimuovi extra'))[1]);
        expect(attacco(1)).toEqual(MORSO);
        await premi(tutti('button', attacchi()[0]).find(b => testo(b) === 'Rimuovi')!);
        await riapri();
        expect(attacchi()).toHaveLength(2);
        expect([0, 1].map(attacco)).toEqual([MORSO, ['Arco', '0', '', '1d8 tagliente']]);
        expect(testoPagina()).toContain('Morso +12 (Agile)');
    });

    it('un danno scritto a mano resta com\'e\' scritto', async () => {
        await ilGm([ORCO]);
        await premi(pulsante('Aggiungi attacco'));
        await premi(pulsante('Scrivi a mano', attacchi()[0]));
        await scrivi(uno<HTMLInputElement>('input[placeholder^="es. 1d8+4"]', attacchi()[0]), '3 danni fissi da fuoco');
        await riapri();
        expect(attacco(0)[3]).toBe('3 danni fissi da fuoco');
    });

    it('le azioni: nome, costo e testo su piu\' righe si ritrovano; «Rimuovi» toglie solo quella scelta', async () => {
        await ilGm([ORCO]);
        const AZIONI = [['Carica', 'two', 'Si muove e colpisce.'], ['Schivare', 'reaction', 'Innesco: lo colpiscono.\nEffetto: +2 alla CA.'], ['Pelle dura', 'passive', '']];
        for (const [n, [nome, costo, descrizione]] of AZIONI.entries()) {
            await premi(pulsante('Aggiungi azione'));
            await compila('Nome azione', nome, 0, azioni()[n]);
            await compila('Costo in azioni', costo, 0, azioni()[n]);
            await compila('Descrizione, innesco e frequenza', descrizione, 0, azioni()[n]);
        }
        await riapri();
        expect([0, 1, 2].map(azione)).toEqual(AZIONI);
        await premi(pulsante('Rimuovi', azioni()[0]));
        await riapri();
        expect(azioni()).toHaveLength(2);
        expect([0, 1].map(azione)).toEqual(AZIONI.slice(1));
        await premi(pulsante('Tavolo di Gioco & Combattimento'));
        expect(scheda()).toMatch(/Schivare · Reazione.*Innesco: lo colpiscono/);
        expect(scheda()).not.toContain('Carica');
    });

    it('con lo spazio finito non dice «salvato»; liberato lo spazio, «Salva mostro» conserva quello che c\'e\' scritto', async () => {
        await ilGm([ORCO]);
        const vera = localStorage.setItem.bind(localStorage);
        let pieno = true;
        vi.spyOn(localStorage, 'setItem').mockImplementation((chiave: string, valore: string) => {
            if (pieno && chiave === GM_MONSTERS_KEY) throw new DOMException('pieno', 'QuotaExceededError');
            vera(chiave, valore);
        });
        await compila('PF', '77');
        const errore = 'Archivio non disponibile o non valido. Le modifiche restano in questa pagina.';
        expect(testoPagina()).toContain(errore);
        expect(testoPagina()).not.toContain('Mostro salvato.');
        expect(campo('PF').value).toBe('77');
        pieno = false;
        await premi(pulsante('Salva mostro'));
        expect(testoPagina()).toContain('Mostro salvato.');
        expect(testoPagina()).not.toContain(errore);
        await riapri();
        expect(campo('PF').value).toBe('77');
    });

    it('un bestiario illeggibile non si apre vuoto in silenzio, e «Riprova caricamento» lo riporta quando torna leggibile', async () => {
        const avviso = 'Impossibile leggere il bestiario';
        await altroBrowser();
        saveGMMonsters([ORCO]);
        const buono = localStorage.getItem(GM_MONSTERS_KEY)!;
        localStorage.setItem(GM_MONSTERS_KEY, buono.slice(0, -5));
        await apriApp(EDITOR);
        expect(testoPagina()).toMatch(avviso);
        await premi(pulsante('Riprova caricamento'));
        expect(elenco()).toEqual([]);
        expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe(buono.slice(0, -5));
        localStorage.setItem(GM_MONSTERS_KEY, buono);
        await premi(pulsante('Riprova caricamento'));
        expect(elenco()).toEqual(['Orco · Livello 0']);
        expect(testoPagina()).not.toMatch(avviso);
    });
});

describe('copie dello stesso mostro', () => {
    const conferma = (nome: string) => premi(pulsante(`Salva ${nome} nel mio bestiario`));

    it('«Élite» mostra i cambi e salva una copia coi valori della regola; l\'originale resta, e modificare la copia non lo tocca', async () => {
        await ilGm([{ ...ORCO, attacks: [{ name: 'Ascia', bonus: 8, damage: '1d8+4 tagliente', traits: '' }] }]);
        await premi(pulsante('Élite'));
        // Fino alla conferma non nasce niente
        expect(elenco()).toEqual(['Orco · Livello 0']);
        await conferma('Orco (Élite)');
        expect(elenco()).toEqual(['Orco · Livello 0', 'Orco (Élite) · Livello 2']);
        // La scelta resta sull'originale
        expect(campo('PF').value).toBe('30');
        const leggi = () => ['Livello', 'CA', 'PF', 'Percezione', 'Tempra', 'Riflessi', 'Volontà'].map(e => campo(e).value);
        const originale = ['0', '18', '30', '6', '0', '0', '0'];
        expect(leggi()).toEqual(originale);
        await premi(pulsante('Orco (Élite) · Livello 2'));
        // Livello 0: sale di 2; +2 a CA, attacchi, danni, tiri salvezza e Percezione; +10 PF fino al livello 1
        expect(leggi()).toEqual(['2', '20', '40', '8', '2', '2', '2']);
        expect(attacco(0)).toEqual(['Ascia', '10', '', '1d8+6 tagliente']);
        await compila('PF', '55');
        await compila('Nome attacco', 'Mazza');
        await riapri();
        await premi(pulsante('Orco · Livello 0'));
        expect(leggi()).toEqual(originale);
        expect(attacco(0)).toEqual(['Ascia', '8', '', '1d8+4 tagliente']);
        await premi(pulsante('Orco (Élite) · Livello 2'));
        expect([campo('PF').value, attacco(0)[0]]).toEqual(['55', 'Mazza']);
        // Una copia gia' aggiustata non si aggiusta di nuovo
        expect(tutti<HTMLButtonElement>('.gm-adjust-bar button').map(b => b.disabled)).toEqual([true, true]);
    });

    it('una creatura copiata due volte dall\'archivio da\' due mostri coi suoi numeri: cambiarne uno non tocca l\'altro ne\' l\'archivio', async () => {
        await ilGm([ORCO], '/gm/monsters?tab=archive');
        const aspetta = async (selettore: string) => {
            for (let i = 0; i < 100 && tutti(selettore).length === 0; i++) await act(async () => { await new Promise(r => setTimeout(r, 30)); });
            return uno(selettore);
        };
        const copia = async () => {
            await scrivi(await aspetta('.gm-creatures input[type="search"], input[type="search"]') as HTMLInputElement, 'goblin warrior');
            await aspetta('.gm-creature-row');
            await premi(tutti('.gm-creature-row').find(r => r.textContent!.includes('Guerriero Goblin'))!);
            await aspetta('.gm-creatures-detail-bar button');
            await premi(pulsante('Copia nel mio bestiario'));
        };
        await copia();
        await copia();
        await premi(pulsante('Editor Bestiario'));
        const GOBLIN = 'Guerriero Goblin · Livello -1';
        expect(elenco()).toEqual(['Orco · Livello 0', GOBLIN, GOBLIN]);
        // Guerriero goblin (Monster Core): CA 16, PF 6, Tempra +5, Riflessi +7, Volontà +3, Percezione +2
        const numeri = () => ['CA', 'PF', 'Tempra', 'Riflessi', 'Volontà', 'Percezione'].map(e => campo(e).value);
        await premi(tutti('.gm-list button')[1]);
        expect(numeri()).toEqual(['16', '6', '5', '7', '3', '2']);
        await compila('PF', '20');
        await compila('Nome (italiano)', 'Capo goblin');
        await riapri();
        await premi(pulsante('Editor Bestiario'));
        expect(elenco()).toEqual(['Orco · Livello 0', 'Capo goblin · Livello -1', GOBLIN]);
        await premi(tutti('.gm-list button')[2]);
        expect(numeri()).toEqual(['16', '6', '5', '7', '3', '2']);
        await premi(pulsante('Archivio creature'));
        await copia();
        await premi(pulsante('Editor Bestiario'));
        // Dall'archivio arriva ancora quello originale, ed e' il mostro scelto
        expect(elenco()).toHaveLength(4);
        expect(numeri()).toEqual(['16', '6', '5', '7', '3', '2']);
    });

    it('tra due mostri con lo stesso nome si modifica ed elimina quello scelto, anche per il cloud', async () => {
        await ilGm([ORCO, { ...ORCO, id: 'orco-2', hp: 99 }, { ...ORCO, id: 'orco-3', hp: 5 }]);
        const pf = async () => {
            const letti: string[] = [];
            for (const n of tutti('.gm-list button').keys()) { await premi(tutti('.gm-list button')[n]); letti.push(campo('PF').value); }
            return letti;
        };
        await premi(tutti('.gm-list button')[1]);
        await compila('PF', '80');
        expect(await pf()).toEqual(['30', '80', '5']);
        await premi(tutti('.gm-list button')[1]);
        const chieste: string[] = [];
        let risposta = false;
        vi.stubGlobal('confirm', (domanda: string) => { chieste.push(domanda); return risposta; });
        await premi(pulsante('Elimina mostro'));
        expect(chieste).toEqual(['Eliminare «Orco»? Non si può annullare.']);
        expect(elenco()).toHaveLength(3);
        risposta = true;
        await premi(pulsante('Elimina mostro'));
        expect(await pf()).toEqual(['30', '5']);
        await riapri();
        expect(await pf()).toEqual(['30', '5']);
        // Da un altro computer, che riceve solo il cloud
        await altroBrowser();
        rete.entra('gm');
        writeAuthHint(true, 'gm');
        await apriApp(EDITOR);
        expect((await pf()).sort()).toEqual(['30', '5']);
    });
});

describe('la scheda al tavolo, con due copie in tabella', () => {
    const TROLL: GMMonster = { ...createGMMonster(), id: 'troll', name: 'Troll', level: 5, hp: 115, ac: 20, perception: 11, updatedAt: 5 };
    const segui = () => uno('.gm-follow-turn');
    const scelto = () => uno<HTMLSelectElement>('.gm-statblock-selector-card select');
    // Non `selectedOptions`: happy-dom non lo aggiorna quando e' React a cambiare la scelta
    const opzione = (s: HTMLSelectElement) => s.options[s.selectedIndex].textContent;
    const nomeScelto = () => opzione(scelto());
    const copia = () => opzione(uno<HTMLSelectElement>('.gm-statblock-combatant select'));
    const ca = () => /CA(\d+)/.exec(scheda())![1];
    const turnoA = (nome: string) => premi(uno('.gm-set-turn-btn', riga(nome)));

    /** In tabella: Orco 1 a 20, Orco 2 a 15 (Spaventato 1), Troll a 10, Valeros a 0. */
    async function alTavolo() {
        await ilGm([ORCO, TROLL], COMBATTIMENTO);
        await apreCreature();
        for (const nome of ['Orco', 'Orco', 'Troll']) {
            await premi(uno('.gm-add-creature-add', tutti('.gm-add-creature-row').find(r => uno('strong', r).textContent === nome)!));
        }
        await premi(pulsante('Chiudi', uno('#gm-add-creature-panel')));
        await iniziativaAMano('Orco 1', 20);
        await iniziativaAMano('Orco 2', 15);
        await iniziativaAMano('Troll', 10);
        await premi(uno('.gm-condition-add', riga('Orco 2')));
        await premi(tutti('.condition-browser-modal .feat-list-item').find(n => n.textContent === 'Spaventato')!);
        await premi('.condition-browser-modal .add-btn');
        expect(tabella()).toEqual(['Orco 1 20', 'Orco 2 15', 'Troll 10', 'Valeros 0']);
    }

    it('segue il turno sulla copia giusta, con le sue condizioni; una scelta a mano ferma l\'inseguimento finche\' non si riaccende', async () => {
        await alTavolo();
        expect(segui().getAttribute('aria-pressed')).toBe('true');
        await turnoA('Orco 1');
        expect([nomeScelto(), copia(), ca()]).toEqual(['Orco (Livello 0)', 'Orco 1', '18']);
        await turnoA('Orco 2');
        // Spaventato 1 toglie 1 anche alla CA
        expect([nomeScelto(), copia(), ca()]).toEqual(['Orco (Livello 0)', 'Orco 2', '17']);
        await turnoA('Troll');
        expect([nomeScelto(), ca()]).toEqual(['Troll (Livello 5)', '20']);
        // Il turno di un giocatore non ha una scheda da mostrare: resta l'ultima
        await turnoA('Valeros');
        expect(nomeScelto()).toBe('Troll (Livello 5)');
        await scrivi(scelto(), 'orco');
        expect(segui().getAttribute('aria-pressed')).toBe('false');
        await turnoA('Troll');
        expect(nomeScelto()).toBe('Orco (Livello 0)');
        // Riacceso, torna a chi e' di turno
        await premi(segui());
        expect(nomeScelto()).toBe('Troll (Livello 5)');
    });

    it('la copia si sceglie anche a mano, avanti e indietro: CA e «In tabella» sono le sue, e il turno non la cambia', async () => {
        await alTavolo();
        const tendina = () => uno<HTMLSelectElement>('.gm-statblock-combatant select');
        const sceglie = async (nome: string) => {
            await scrivi(tendina(), [...tendina().options].find(o => o.textContent === nome)!.value);
            return [copia(), ca(), /In tabella: (\d+)/.exec(scheda())![1]];
        };
        const [UNO, DUE] = [['Orco 1', '18', '20'], ['Orco 2', '17', '15']];
        expect(await sceglie('Orco 1')).toEqual(UNO);
        expect(await sceglie('Orco 2')).toEqual(DUE);
        expect(await sceglie('Orco 1')).toEqual(UNO);
        expect(segui().getAttribute('aria-pressed')).toBe('false');
        await turnoA('Orco 2');
        expect([copia(), ca()]).toEqual(['Orco 1', '18']);
    });

    it('spento resta spento dopo la ricarica', async () => {
        await alTavolo();
        await premi(segui());
        await riapri();
        expect(segui().getAttribute('aria-pressed')).toBe('false');
        const prima = nomeScelto();
        await turnoA('Troll');
        expect([prima, nomeScelto()]).toEqual(['Orco (Livello 0)', 'Orco (Livello 0)']);
    });

    it('l\'iniziativa pubblica della scheda entra in tabella, quella «Solo GM» no, e nessun giocatore la legge', async () => {
        await ilGm([ORCO, TROLL], COMBATTIMENTO);
        await premi(pulsante('Pubblico', uno('.gm-sticky-statblock')));
        // d20 a meta' (11) piu' Percezione 6
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0']);
        await scrivi(scelto(), 'troll');
        await premi(pulsante('Solo GM', uno('.gm-sticky-statblock')));
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0']);
        expect(registro()).toEqual(expect.arrayContaining(['Orco = 17', 'Troll = 22']));
        expect(await leggeUnGiocatore('io')).not.toMatch(/Troll|"total":22/);
        await apreIlGiocatore('io', 'Valeros');
        expect(tabella()).toEqual(['Orco 17', 'Valeros 0']);
        expect(registro()).toEqual(['Orco = 17']);
    });

    it('un tiro della scheda nasce segreto; reso pubblico, arriva ai giocatori di quella sessione e di nessun\'altra', async () => {
        const altra = 'WXYZ9876';
        rete.scrivi(`gmSessions/${altra}`, { gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], secretRollIds: [] });
        await ilGm([TROLL], COMBATTIMENTO);
        const tira = async () => {
            const spediti = () => rete.tentativi.filter(t => t.percorsi.some(p => /\/(rolls|gmRolls)\//.test(p))).length;
            const prima = spediti();
            await premi('.gm-perception-btn');
            for (let i = 0; i < 40 && spediti() === prima; i++) await act(async () => { await new Promise(r => setTimeout(r, 50)); });
            await act(async () => { await new Promise(r => setTimeout(r, 0)); });
        };
        await tira();
        expect(registro()).toEqual(['Troll = 22']);
        expect(await leggeUnGiocatore('io')).not.toMatch(/Troll|"total":22/);
        await premi('.gm-roll-mode');
        await tira();
        expect(registro()).toEqual(['Troll = 22', 'Troll = 22']);
        await apreIlGiocatore('io', 'Valeros');
        expect(registro()).toEqual(['Troll = 22']);
        const scritti = rete.tentativi.flatMap(t => t.percorsi).filter(p => /\/(rolls|gmRolls)\//.test(p));
        expect(scritti.length).toBeGreaterThan(1);
        expect(scritti.filter(p => !p.startsWith(`${TAVOLO}/`))).toEqual([]);
    });

    it('chi non e\' il GM del tavolo apre il suo bestiario ma non ha i comandi per tirarne l\'iniziativa', async () => {
        await altroBrowser();
        rete.entra('io');
        writeAuthHint(true, 'io');
        saveGMMonsters([ORCO]);
        activateSession({ code: CODICE, uid: 'io', gm: false });
        await apriApp(COMBATTIMENTO);
        expect(scheda()).toContain('CA18');
        expect(tutti('.gm-init-btn')).toEqual([]);
    });
});
