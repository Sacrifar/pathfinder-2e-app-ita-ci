// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apriApp, assesta, chiudiPagina, conTesto, preparaPagina, premi, pulsante, riapri, scrivi, tutti, uno } from './schedaVeraTestUtils';
import { apreIlGiocatore, apreIlGm, ORCO, preparaTavolo, riga, siede } from './tavoloVeroTestUtils';
import { GM_MONSTERS_KEY, loadGMMonsters } from '../utils/gmMonsterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters } from '../utils/gmEncounterLibrary';
import { GM_ITEM_LIBRARY_KEY, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { exportLibrary } from '../utils/gmEncounterLibraryBackup';
import { GM_MONSTERS_SYNCED_EVENT } from '../utils/gmMonsterSync';
import * as monsters from '../services/gmMonstersCloud';
import * as encounters from '../services/gmEncounterLibrary';
import { retryCustomSaves } from '../utils/safeStorage';
import { switchArchive } from '../services/accountArchive';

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
    expect.soft(switchArchive('gm', null)).toBe(false);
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
