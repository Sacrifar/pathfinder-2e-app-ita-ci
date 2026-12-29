// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apriApp, assesta, chiudiPagina, conTesto, preparaPagina, premi, pulsante, riapri, scrivi, tutti, uno } from './schedaVeraTestUtils';
import { apreIlGiocatore, apreIlGm, ORCO, preparaTavolo, riga, siede } from './tavoloVeroTestUtils';
import { GM_MONSTERS_KEY, loadGMMonsters } from '../utils/gmMonsterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters } from '../utils/gmEncounterLibrary';
import { GM_ITEM_LIBRARY_KEY, loadGMItemLibrary, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { exportLibrary } from '../utils/gmEncounterLibraryBackup';
import { GM_MONSTERS_SYNCED_EVENT } from '../utils/gmMonsterSync';
import * as monsters from '../services/gmMonstersCloud';
import * as encounters from '../services/gmEncounterLibrary';
import { retryCustomSaves } from '../utils/safeStorage';
import { switchArchive } from '../services/accountArchive';
import { LIBRERIE, riempieLibrerie } from '../contexts/accessoVeroTestUtils';
import { rete } from '../services/firestoreFintoTestUtils';
import { recoverGMArchive } from '../utils/gmArchiveRecovery';
import { CHARACTERS_STORAGE_KEY, flushCharacterStorage, loadCharacters, removeLocalCharacter, upsertCharacter } from '../utils/characterStorage';
import { classe } from './personaggioTestUtils';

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

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    preparaTavolo();
    siede('io', 'Valeros');
    siede('kyra', 'Kyra');
});
afterEach(chiudiPagina);

it('il GM aggiunge Spaventato 1 a Kyra, Valeros lo vede in /join in sola lettura', async () => {
    await apreIlGm();
    await premi(pulsante('Aggiungi condizione: Kyra'));
    await premi(conTesto('.condition-browser-modal .feat-list-item', 'Spaventato'));
    await premi('.condition-browser-modal .add-btn');
    expect(riga('Kyra').textContent).toContain('Spaventato 1');
    await apreIlGiocatore('io', 'Valeros');
    expect(riga('Kyra').textContent).toContain('Spaventato 1');
    expect(riga('Valeros').textContent).not.toContain('Spaventato');
    expect(tutti('.gm-condition-remove, .gm-condition-add, .gm-hp-bar')).toEqual([]);
});

const nome = 'A $& $$ {creatures}';
const incontro = { id: 'nuovo', name: nome, createdAt: 1, updatedAt: 1, creatures: [], hazards: [] };
const pannello = () => uno('.gm-enclib');

async function altraScheda(key: string, dati: unknown, evento = true) {
    localStorage.setItem(key, JSON.stringify(dati));
    if (evento) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key })); });
    await assesta();
}

async function creaPersonaggio() {
    await apriApp('/sheet');
    await premi('.hero-point-icon.empty');
    await premi('[data-testid="plan-class"]');
    await premi(`[data-testid="class-${classe('Fighter')}"]`);
    const scelta = uno('.class-browser .selected');
    await altraScheda(CHARACTERS_STORAGE_KEY, []);
    expect(loadCharacters()).toHaveLength(0);
    expect(uno('.class-browser .selected')).toBe(scelta);
    await premi('.class-browser .modal-btn-primary');
    flushCharacterStorage();
    expect(loadCharacters()).toHaveLength(1);
    return loadCharacters()[0];
}

for (const cloud of [false, true]) {
    it(`/sheet dopo il primo salvataggio conserva le note e recepisce la cancellazione da ${cloud ? 'cloud' : 'altra scheda'}`, async () => {
        const pg = await creaPersonaggio();
        await premi('[data-testid="tab-gear"]');
        const linguetta = uno('.currency-amount');
        const aggiorna = async (copia?: typeof pg) => {
            if (!cloud) return altraScheda(CHARACTERS_STORAGE_KEY, copia ? [copia] : []);
            await act(async () => {
                if (copia) upsertCharacter(copia, { fromCloud: true, immediate: true });
                else removeLocalCharacter(pg.id);
                window.dispatchEvent(new Event('pf2e-characters-synced'));
            });
            await assesta();
        };
        await premi('[data-testid="plan-class"]');
        await premi(`[data-testid="class-${classe('Wizard')}"]`);
        const scelta = uno('.class-browser .selected');
        await aggiorna({ ...pg, name: 'Luna', notes: 'Bosco', updatedAt: new Date(Date.parse(pg.updatedAt) + 1).toISOString() });
        expect.soft(uno('.character-name').textContent).toContain('Luna');
        expect(uno('.class-browser .selected')).toBe(scelta);
        await act(async () => { window.history.back(); });
        await assesta();
        expect(tutti('.class-browser')).toHaveLength(0);
        expect(uno('.currency-amount')).toBe(linguetta);
        await premi('.hero-point-icon.empty');
        flushCharacterStorage();
        expect.soft(loadCharacters()[0]).toMatchObject({ notes: 'Bosco', heroPoints: 3 });
        await aggiorna();
        expect(document.body.textContent).toContain('Personaggio non trovato');
        expect(tutti('.hero-point-icon')).toHaveLength(0);
    });
}

for (const [key, tab, lista, campo, editor] of [
    [GM_MONSTERS_KEY, '', '.gm-list', '.gm-fields input', '.gm-page'],
    [GM_ITEM_LIBRARY_KEY, '#gm-tab-library', '.gm-item-library-list', '#custom-item-name', '.custom-item-modal'],
    [GM_ENCOUNTER_LIBRARY_KEY, '#gm-tab-encounters', '.gm-enclib-list', '.gm-enclib-editor input', '.gm-enclib-editor'],
] as const) {
    const apri = async () => {
        if (tab) {
            await apreIlGm();
            riempieLibrerie();
            await riapri();
            await premi(tab);
            await premi(pulsante('Modifica', uno(lista)));
        } else {
            riempieLibrerie();
            await apriApp('/gm/monsters?tab=editor');
        }
        return JSON.parse(localStorage.getItem(key)!)[0];
    };
    const nomeCampo = () => uno<HTMLInputElement>(campo);
    const salva = () => premi(pulsante(tab ? 'Salva' : 'Salva mostro', uno(editor)));
    it(`modulo intatto ${key}, segue anche la cancellazione senza avviso`, async () => {
        const prima = await apri();
        const altra = tab === '#gm-tab-library' ? { ...prima, item: { ...prima.item, name: 'Remoto' } } : { ...prima, name: 'Remoto' };
        await altraScheda(key, [altra]);
        expect.soft(nomeCampo().value).toBe('Remoto');
        if (!tab) expect.soft(uno('.gm-stat-title').textContent).toBe('Remoto');
        await altraScheda(key, tab ? [] : [ORCO]);
        expect(document.body.textContent).not.toContain('eliminato in un’altra scheda');
        if (tab) expect(tutti(campo)).toHaveLength(0);
        else {
            expect(nomeCampo().value).toBe('Orco');
            expect(uno('.gm-stat-title').textContent).toBe('Orco');
        }
    });
    for (const evento of [false, true]) {
        it(`modifiche concorrenti ${key}, notifica ${evento}, cambia solo il nome`, async () => {
            const prima = await apri();
            const altra = key === GM_MONSTERS_KEY ? { ...prima, name: 'Remoto', ac: 33 }
                : key === GM_ITEM_LIBRARY_KEY ? { ...prima, item: { ...prima.item, name: 'Remoto', custom: { ...prima.item.custom, level: 8 } } }
                    : { ...prima, name: 'Remoto', notes: 'Nota', hazards: [{ name: 'Fossa', level: 1, complex: false }] };
            await scrivi(nomeCampo(), 'Bozza');
            await altraScheda(key, [altra], evento);
            if (evento) expect.soft(uno(lista).textContent).toContain('Remoto');
            expect(nomeCampo().value).toBe('Bozza');
            await scrivi(nomeCampo(), 'Locale');
            await salva();
            if (key === GM_MONSTERS_KEY) {
                expect(loadGMMonsters().monsters[0]).toMatchObject({ name: 'Locale', ac: 33 });
                expect(uno<HTMLInputElement>('input', conTesto('.gm-fields label', 'CA')).value).toBe('33');
                expect(conTesto('.gm-stat-tile', 'CA').textContent).toContain('33');
            } else if (key === GM_ITEM_LIBRARY_KEY) {
                expect(loadGMItemLibrary()[0].item).toMatchObject({ name: 'Locale', custom: { level: 8 } });
            } else {
                expect(loadGMEncounters()[0]).toMatchObject({ name: 'Locale', notes: 'Nota', hazards: [{ name: 'Fossa' }] });
            }
        });

        it(`eliminato altrove ${key}, notifica ${evento}, conserva il testo e salva come nuovo`, async () => {
            const prima = await apri();
            if (evento) await scrivi(nomeCampo(), 'Bozza');
            await altraScheda(key, [], evento);
            await scrivi(nomeCampo(), 'Ritrovato');
            if (tab) await salva();
            expect(JSON.parse(localStorage.getItem(key)!)).toEqual([]);
            expect(document.body.textContent).not.toContain('Mostro salvato.');
            expect(conTesto('[role=alert]', 'eliminato').textContent).toContain('altra scheda');
            expect(nomeCampo().value).toBe('Ritrovato');
            await premi(pulsante('Salva come nuovo'));
            const righe = JSON.parse(localStorage.getItem(key)!);
            expect(righe).toHaveLength(1);
            expect(righe[0].id).not.toBe(prima.id);
            expect((righe[0].item ?? righe[0]).name).toBe('Ritrovato');
        });
    }
}

it.each(['Orco', 'Tavolo di Gioco & Combattimento', 'Archivio creature', 'Crea mostro'])('seguiti 2: prima di abbandonare la bozza per %s chiede conferma', async destinazione => {
    riempieLibrerie();
    await apriApp('/gm/monsters?tab=editor');
    await scrivi(uno<HTMLInputElement>('.gm-fields input'), 'Bozza');
    await altraScheda(GM_MONSTERS_KEY, [ORCO]);
    const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const cambia = () => premi(destinazione === 'Orco' ? uno('.gm-list button') : pulsante(destinazione));
    await cambia();
    expect(conferma).toHaveBeenCalledOnce();
    expect(uno<HTMLInputElement>('.gm-fields input').value).toBe('Bozza');
    await cambia();
    expect(conferma).toHaveBeenCalledTimes(2);
    expect(tutti<HTMLInputElement>('.gm-fields input')[0]?.value).not.toBe('Bozza');
});

it('seguiti 2: prima di chiudere chiede conferma solo mentre la bozza è a rischio', async () => {
    riempieLibrerie();
    await apriApp('/gm/monsters?tab=editor');
    const uscita = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await scrivi(uno<HTMLInputElement>('.gm-fields input'), 'Bozza');
    expect(uscita()).toBe(true);
    await altraScheda(GM_MONSTERS_KEY, [ORCO]);
    expect(uscita()).toBe(false);
    await premi(pulsante('Salva come nuovo'));
    expect(uscita()).toBe(true);
    const conferma = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await premi('a[href="/"]');
    expect(conferma).not.toHaveBeenCalled();
});

it.each(['/', '/characters', '/browse', '/join', '/sheet'])('seguiti 2: uscita verso %s con bozza eliminata altrove', async path => {
    riempieLibrerie();
    await apriApp('/gm/monsters?tab=editor');
    await scrivi(uno<HTMLInputElement>('.gm-fields input'), 'Bozza');
    await altraScheda(GM_MONSTERS_KEY, [ORCO], path !== '/characters');
    const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const esci = () => premi(`a[href="${path}"]`);
    await esci();
    expect(conferma).toHaveBeenCalledOnce();
    expect(uno<HTMLInputElement>('.gm-fields input').value).toBe('Bozza');
    await esci();
    expect(conferma).toHaveBeenCalledTimes(2);
    expect(tutti('.gm-fields input')).toHaveLength(0);
});

it.each(['{abc 🐉', '{abc \ud800', '\udfff}'])('seguiti 2: Scarica conserva il testo %j e revoca solo dopo 10 secondi', async raw => {
    localStorage.setItem(GM_MONSTERS_KEY, raw);
    await apriApp('/gm/monsters?tab=editor');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await premi(pulsante('Ricomincia da vuoto'));
    await riapri();
    let file: Blob | undefined;
    let nomeFile = '';
    vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => { file = blob as Blob; return 'blob:copia'; });
    const revoca = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { nomeFile = this.download; });
    vi.useFakeTimers();
    try {
        act(() => pulsante('Scarica', uno('.gm-damaged-copy')).click());
        vi.advanceTimersByTime(9999);
        expect.soft(revoca).not.toHaveBeenCalledWith('blob:copia');
        vi.advanceTimersByTime(1);
        expect(revoca).toHaveBeenCalledWith('blob:copia');
    } finally { vi.useRealTimers(); }
    const testo = await file!.text();
    if (raw.includes('🐉')) {
        expect(nomeFile).toMatch(/\.txt$/);
        expect(testo).toBe(raw);
    } else {
        expect(nomeFile).toMatch(/\.json$/);
        expect(JSON.parse(testo)).toBe(raw);
    }
});

it('seguiti 2: copia illeggibile locale, download integrale e cancellazione solo con conferma', async () => {
    localStorage.setItem(GM_MONSTERS_KEY, '{abc');
    localStorage.setItem('pf2e-damaged:"altro":pf2e-gm-monsters:123', 'privato');
    await apriApp('/gm/monsters?tab=editor');
    const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(true).mockReturnValueOnce(false).mockReturnValueOnce(true);
    await premi(pulsante('Ricomincia da vuoto'));
    await riapri();
    expect(tutti('.gm-damaged-copy')).toHaveLength(1);
    let file: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => { file = blob as Blob; return 'blob:prova'; });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await premi(pulsante('Scarica', uno('.gm-damaged-copy')));
    expect(await file?.text()).toBe('{abc');
    await premi(pulsante('Elimina', uno('.gm-damaged-copy')));
    expect(Object.values(localStorage)).toContain('{abc');
    await premi(pulsante('Elimina', uno('.gm-damaged-copy')));
    expect(conferma).toHaveBeenCalledTimes(3);
    expect(tutti('.gm-damaged-copy')).toHaveLength(0);
    expect(Object.values(localStorage)).not.toContain('{abc');
    expect(Object.values(localStorage)).toContain('privato');
    expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe('[]');
});

it('Bestiario intatto anche dopo Salva, il riquadro dadi segue il cloud', async () => {
    riempieLibrerie();
    await apriApp('/gm/monsters?tab=editor');
    await premi(pulsante('Salva mostro'));
    const [prima] = loadGMMonsters().monsters;
    await altraScheda(GM_MONSTERS_KEY, [{ ...prima, ac: 35 }], false);
    await act(async () => { window.dispatchEvent(new Event(GM_MONSTERS_SYNCED_EVENT)); });
    expect(uno<HTMLInputElement>('input', conTesto('.gm-fields label', 'CA')).value).toBe('35');
    expect(conTesto('.gm-stat-tile', 'CA').textContent).toContain('35');
});

it('quota del bestiario, la riprova tiene il nome locale e la CA cambiata altrove', async () => {
    riempieLibrerie();
    await apriApp('/gm/monsters?tab=editor');
    const [prima] = loadGMMonsters().monsters;
    const scrittura = localStorage.setItem.bind(localStorage);
    const pieno = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (key === GM_MONSTERS_KEY) throw new DOMException('full', 'QuotaExceededError');
        scrittura(key, value);
    });
    await scrivi(uno<HTMLInputElement>('.gm-fields input'), 'Locale');
    pieno.mockRestore();
    await altraScheda(GM_MONSTERS_KEY, [{ ...prima, ac: 33 }]);
    await act(async () => { retryCustomSaves(); });
    expect(loadGMMonsters().monsters[0]).toMatchObject({ name: 'Locale', ac: 33 });
});

it('incontro intatto, il campo mantiene il cursore e riceve i tasti dopo due aggiornamenti', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await creaIncontro();
    const [prima] = loadGMEncounters();
    await premi(pulsante('Modifica', pannello()));
    const campo = uno<HTMLInputElement>('.gm-enclib-editor input');
    campo.focus();
    const remoto = { ...prima, name: 'Bosco', notes: 'Alba', hazards: [{ name: 'Fossa', level: 1, complex: false }] };
    await altraScheda(GM_ENCOUNTER_LIBRARY_KEY, [remoto]);
    expect(document.activeElement === campo).toBe(true);
    expect(campo.value).toBe('Bosco');
    campo.setSelectionRange(2, 2);
    const aggiornato = { ...remoto, notes: 'Notte', creatures: [{ monsterId: 'orco', name: 'Orco', count: 2 }] };
    await altraScheda(GM_ENCOUNTER_LIBRARY_KEY, [aggiornato]);
    expect(document.activeElement === campo).toBe(true);
    expect(campo.selectionStart).toBe(2);
    const editor = uno('.gm-enclib-editor');
    expect(uno<HTMLTextAreaElement>('textarea', editor).value).toBe('Notte');
    expect(editor.textContent).toContain('2× Orco');
    expect(editor.textContent).toContain('Fossa');
    await scrivi(campo, 'Bosco fitto');
    await altraScheda(GM_ENCOUNTER_LIBRARY_KEY, [{ ...aggiornato, name: 'Altro', notes: 'Giorno' }]);
    expect(campo.value).toBe('Bosco fitto');
    await premi(pulsante('Salva', editor));
    expect(loadGMEncounters()).toMatchObject([{ id: prima.id, name: 'Bosco fitto', notes: 'Giorno', creatures: aggiornato.creatures, hazards: remoto.hazards }]);
});

it('incontro eliminato durante la rinomina, conserva il nome e offre una nuova voce', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await creaIncontro();
    const [prima] = loadGMEncounters();
    await premi(pulsante('Rinomina', pannello()));
    await altraScheda(GM_ENCOUNTER_LIBRARY_KEY, [{ ...prima, name: 'Nuvola' }]);
    expect(uno<HTMLInputElement>('.gm-enclib-rename input').value).toBe('Nuvola');
    await scrivi(uno<HTMLInputElement>('.gm-enclib-rename input'), 'Bosco');
    await altraScheda(GM_ENCOUNTER_LIBRARY_KEY, []);
    expect(conTesto('[role=alert]', 'eliminato').textContent).toContain('altra scheda');
    await premi(pulsante('Salva come nuovo', pannello()));
    expect(loadGMEncounters()[0].name).toBe('Bosco');
    expect(loadGMEncounters()[0].id).not.toBe(prima.id);
});

it('Crea mostro e Salva rileggono il bestiario prima dell’evento storage', async () => {
    await apriApp('/gm/monsters?tab=editor');
    riempieLibrerie();
    await premi(pulsante('Crea mostro'));
    expect(loadGMMonsters().monsters.map(m => m.name)).toContain('Orco di Anna');
});

it('Salva incontro conserva quanto aggiunto altrove prima dell’evento storage', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    riempieLibrerie();
    await creaIncontro();
    expect(loadGMEncounters().map(e => e.name)).toEqual(expect.arrayContaining(['Agguato di Anna', nome]));
});

it('Duplica oggetto conserva quanto aggiunto altrove prima dell’evento storage', async () => {
    await apreIlGm();
    riempieLibrerie();
    await riapri();
    await premi('#gm-tab-library');
    const [prima] = loadGMItemLibrary();
    saveGMItemLibrary([prima, { ...prima, id: 'altra', item: { ...prima.item, name: 'Ascia' } }]);
    await premi(pulsante('Duplica', uno('.gm-item-library')));
    expect(loadGMItemLibrary().map(e => e.item.name).sort()).toEqual(['Ascia', 'Spada di Anna', 'Spada di Anna']);
});

it('recupero, distingue il cloud vuoto dalla rete assente e conserva il testo', async () => {
    await apreIlGm();
    localStorage.setItem(GM_ITEM_LIBRARY_KEY, '{');
    await riapri();
    await premi('#gm-tab-library');
    const avviso = () => uno('.gm-item-library [role=alert]').textContent;
    await premi(pulsante('Recupera dal cloud'));
    expect.soft(avviso()).toContain('Nel cloud non c’è nulla da recuperare');
    rete.stacca();
    await premi(pulsante('Recupera dal cloud'));
    expect(avviso()).toContain('Recupero non riuscito');
    expect(avviso()).not.toContain('nulla da recuperare');
    expect(localStorage.getItem(GM_ITEM_LIBRARY_KEY)).toBe('{');
});

for (const [key, tab] of [[GM_MONSTERS_KEY, ''], [GM_ENCOUNTER_LIBRARY_KEY, '#gm-tab-encounters'], [GM_ITEM_LIBRARY_KEY, '#gm-tab-library']] as const) {
    it('recupero senza invii e ripartenza confermata ' + key, async () => {
        await apreIlGm(tab ? '/join' : '/gm/monsters?tab=combat');
        riempieLibrerie();
        const [row] = JSON.parse(localStorage.getItem(key)!);
        const path = 'users/gm/' + LIBRERIE[key];
        rete.scrivi(path + '/' + row.id, key === GM_MONSTERS_KEY ? { monster: row } : key === GM_ITEM_LIBRARY_KEY ? row : { encounter: row });
        const cloud = structuredClone(rete.raccolta(path));
        for (const raw of ['{1', '{2']) {
            localStorage.setItem(key, raw);
            await riapri();
            if (tab) await premi(tab);
            await premi(pulsante('Riprova caricamento'));
            if (raw === '{1') {
                await premi(pulsante('Recupera dal cloud'));
                expect(localStorage.getItem(key)).toContain('di Anna');
            } else {
                const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
                await premi(pulsante('Ricomincia da vuoto'));
                expect(localStorage.getItem(key)).toBe(raw);
                await premi(pulsante('Ricomincia da vuoto'));
                expect(confirm).toHaveBeenCalledTimes(2);
                expect(localStorage.getItem(key)).toBe('[]');
            }
            expect(Object.values(localStorage)).toContain(raw);
            expect(rete.raccolta(path)).toEqual(cloud);
        }
    });
}

it('anche Copia di sicurezza permette di recuperare il bestiario quando la lettura fallisce', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    await premi(pulsante('Esporta su file', pannello()));
    await premi(pulsante('Riprova caricamento', pannello()));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await premi(pulsante('Ricomincia da vuoto', pannello()));
    expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe('[]');
    expect(tutti('.gm-enclib-backup [role=alert]')).toHaveLength(0);
});

it('un recupero tardivo non sostituisce i dati di un altro account nemmeno a parità di byte', async () => {
    await apreIlGm();
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    const request = recoverGMArchive({ ...monsters.monsterRecovery,
        download: async () => ({ rows: [ORCO], tombstones: {} }) }, true);
    expect(switchArchive('gm', 'bruno')).toBe(true);
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    expect(await request).toBe(false);
    expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe('{');
});

it('se manca spazio per le lapidi, recupero annullato senza cambiare il testo', async () => {
    await apreIlGm();
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(localStorage, 'setItem').mockImplementation((k, v) => {
        if (k === monsters.monsterRecovery.tombstones) throw new DOMException('Quota', 'QuotaExceededError');
        set(k, v);
    });
    expect(await recoverGMArchive(monsters.monsterRecovery, false)).toBe(false);
    expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe('{');
});

it('senza account in Archivio si può riprovare o ricominciare', async () => {
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    await apriApp('/gm/monsters?tab=archive');
    expect(uno('[role=alert]').textContent).not.toContain('Recupera dal cloud');
    await premi(pulsante('Riprova caricamento'));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await premi(pulsante('Ricomincia da vuoto'));
    expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe('[]');
    expect(Object.values(localStorage)).toContain('{');
});

it('rinomina conserva le modifiche della bozza, elimina avvisa e la chiude', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await creaIncontro();
    const list = () => uno('.gm-enclib-list');
    const editor = () => uno('.gm-enclib-editor');
    await premi(pulsante('Modifica', list()));
    await scrivi(uno<HTMLSelectElement>('select', editor()), 'orco');
    await premi(pulsante('Aggiungi creatura', editor()));
    await premi(pulsante('Rinomina', list()));
    await scrivi(uno<HTMLInputElement>('.gm-enclib-rename input'), 'Nuovo');
    await premi(pulsante('Salva', list()));
    expect.soft(uno<HTMLInputElement>('input', editor()).value).toBe('Nuovo');
    await premi(pulsante('Salva', editor()));
    expect.soft(loadGMEncounters()[0]).toMatchObject({ name: 'Nuovo', creatures: [{ monsterId: 'orco' }] });
    await premi(pulsante('Modifica', list()));
    await scrivi(uno<HTMLInputElement>('input', editor()), 'Bozza');
    await premi(pulsante('Elimina', list()));
    expect.soft(uno('[role=alertdialog]').textContent).toContain('modifiche');
    await premi(pulsante('Elimina', list()));
    expect(tutti('.gm-enclib-editor')).toHaveLength(0);
    expect(loadGMEncounters()).toEqual([]);
});

it('avverte prima di ignorare una creatura scelta ma non aggiunta', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await premi(pulsante('Nuovo incontro', pannello()));
    await scrivi(uno<HTMLInputElement>('.gm-enclib-editor input'), 'Prova');
    await scrivi(uno<HTMLSelectElement>('.gm-enclib-editor select'), 'orco');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await premi(pulsante('Salva', pannello()));
    expect(loadGMEncounters()).toEqual([]);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Orco'));
    await premi(pulsante('Salva', pannello()));
    expect(loadGMEncounters()[0].creatures).toEqual([]);
});
it('avverte prima di ignorare un pericolo non aggiunto e permette di completarlo', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await premi(pulsante('Nuovo incontro', pannello()));
    await scrivi(uno<HTMLInputElement>('.gm-enclib-editor input'), 'Prova');
    await scrivi(uno<HTMLInputElement>('.gm-enclib-editor input[maxlength="60"]'), 'Fossa');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await premi(pulsante('Salva', pannello()));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Fossa'));
    expect(loadGMEncounters()).toEqual([]);
    await scrivi(uno<HTMLInputElement>('.gm-enclib-editor input[min="-1"]'), '0');
    await premi(pulsante('Aggiungi pericolo', pannello()));
    await premi(pulsante('Salva', pannello()));
    expect(confirm).toHaveBeenCalledOnce();
    expect(loadGMEncounters()[0].hazards).toMatchObject([{ name: 'Fossa', level: 0 }]);
});

async function creaIncontro() {
    await premi(pulsante('Nuovo incontro', pannello()));
    const campo = uno<HTMLInputElement>('input[id$="-name"]', pannello());
    for (const c of nome) await scrivi(campo, campo.value + c);
    await premi(pulsante('Salva', pannello()));
}

it('duplica e avvia con il nome letterale, inclusi dollari e segnaposto', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    await creaIncontro();
    await premi(pulsante('Duplica', pannello()));
    expect.soft(loadGMEncounters()[1].name).toBe(nome + ' (copia)');
    await premi(pulsante('Avvia nella sessione', pannello()));
    await premi('#gm-tab-encounters');
    expect(uno('.gm-enclib-report').textContent).toContain('«' + nome + '» avviato');
});

it('Crea mostro protegge il bestiario illeggibile anche dopo l’apertura', async () => {
    await apriApp('/gm/monsters?tab=editor');
    const sync = vi.spyOn(monsters, 'notifyGMMonstersChanged');
    localStorage.setItem(GM_MONSTERS_KEY, '{');
    await premi(pulsante('Crea mostro'));
    expect.soft(localStorage.getItem(GM_MONSTERS_KEY)).toBe('{');
    expect.soft(sync).not.toHaveBeenCalled();
    await riapri();
    expect(pulsante('Crea mostro').disabled).toBe(true);
    expect(conTesto('[role=alert]', 'leggere il bestiario').textContent).toContain('conservare i dati');
    localStorage.setItem(GM_MONSTERS_KEY, '[]');
    await premi(pulsante('Riprova caricamento'));
    await premi(pulsante('Crea mostro'));
    expect(loadGMMonsters().monsters).toHaveLength(1);
});

it('incontri illeggibili al salvataggio e alla riapertura, con avviso e senza sovrascrittura', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    localStorage.setItem(GM_ENCOUNTER_LIBRARY_KEY, '{');
    await creaIncontro();
    expect.soft(localStorage.getItem(GM_ENCOUNTER_LIBRARY_KEY)).toBe('{');
    await riapri();
    await premi('#gm-tab-encounters');
    expect(pannello().querySelector('[role=alert]')?.textContent).toMatch(/leggere/);
    expect(pulsante('Nuovo incontro', pannello()).disabled).toBe(true);
    expect(pannello().querySelector('input[type=file]')).toBeNull();
});

it('anche la libreria oggetti avvisa e conserva i dati illeggibili', async () => {
    await apreIlGm();
    localStorage.setItem(GM_ITEM_LIBRARY_KEY, '{}');
    await riapri();
    await premi('#gm-tab-library');
    expect.soft(uno('.gm-item-library').querySelector('[role=alert]')?.textContent).toMatch(/leggere/);
    expect.soft(saveGMItemLibrary([])).toBe(false);
    expect(localStorage.getItem(GM_ITEM_LIBRARY_KEY)).toBe('{}');
});

it('il cambio di account non mette da parte un elenco vuoto al posto dei dati illeggibili', async () => {
    await apreIlGm();
    localStorage.setItem(GM_ENCOUNTER_LIBRARY_KEY, '{');
    expect(switchArchive('gm', null)).toBe(true);
    expect(localStorage.getItem(GM_ENCOUNTER_LIBRARY_KEY)).toBeNull();
    expect(switchArchive(null, 'gm')).toBe(true);
    expect(localStorage.getItem(GM_ENCOUNTER_LIBRARY_KEY)).toBe('{');
});

it('importazione interrotta per quota, nessuna metà locale o cloud, poi riprova riuscita', async () => {
    await apreIlGm();
    await premi('#gm-tab-encounters');
    const prima = localStorage.getItem(GM_MONSTERS_KEY);
    const file = new File([exportLibrary({ monsters: [{ ...ORCO, name: 'Fiamma', id: 'fiamma' }], encounters: [incontro] })], 'copia.json');
    await premi(pulsante('Importa da file', pannello()));
    const input = uno<HTMLInputElement>('input[type=file]', pannello());
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
    await assesta();
    const inviaMostri = vi.spyOn(monsters, 'notifyGMMonstersChanged');
    const inviaIncontri = vi.spyOn(encounters, 'notifyGMEncountersChanged');
    const evento = vi.fn();
    window.addEventListener(GM_MONSTERS_SYNCED_EVENT, evento);
    const scrittura = localStorage.setItem.bind(localStorage);
    const pieno = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (key === GM_ENCOUNTER_LIBRARY_KEY) throw new DOMException('full', 'QuotaExceededError');
        scrittura(key, value);
    });
    try {
        await premi(pulsante('Importa solo i nuovi (2)'));
        expect(uno('.gm-enclib-backup [role=alert]').textContent).toContain('Libera spazio');
        pieno.mockRestore();
        retryCustomSaves();
        expect.soft(localStorage.getItem(GM_MONSTERS_KEY)).toBe(prima);
        expect.soft(loadGMEncounters()).toEqual([]);
        expect.soft(inviaMostri).not.toHaveBeenCalled();
        expect.soft(inviaIncontri).not.toHaveBeenCalled();
        expect.soft(evento).not.toHaveBeenCalled();
        await premi(pulsante('Importa solo i nuovi (2)'));
        expect(loadGMMonsters().monsters.map(m => m.id)).toEqual(['orco', 'fiamma']);
        expect(loadGMEncounters()[0].name).toBe(nome);
        expect(inviaMostri).toHaveBeenCalledTimes(1);
        expect(inviaIncontri).toHaveBeenCalledTimes(1);
    } finally { window.removeEventListener(GM_MONSTERS_SYNCED_EVENT, evento); }
});
