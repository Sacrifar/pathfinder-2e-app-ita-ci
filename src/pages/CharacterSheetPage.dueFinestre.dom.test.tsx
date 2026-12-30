// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getGear } from '../data';
import { applyShareImport } from '../components/common/ShareLinkImport';
import { decodeSharePayload, encodeSharePayload } from '../utils/shareLink';
import type { Character } from '../types';
import { receiveSessionGift } from '../services/sessionGiftDelivery';
import { applyGiftToCharacter } from '../utils/sessionGift';
import * as b from '../utils/characterStorage';
import { buildGearEquipmentItem } from '../utils/sheetCharacterActions';
import {
    apriScheda, assesta, chiudiPagina, conTesto, guerriero, premi, preparaPagina, pulsante, riapri, salvato, scheda, uno,
} from './schedaVeraTestUtils';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

// Due cache e timer distinti, stesso disco. In B la pagina vera, in A salvataggi
// immediati. Si decide quando consegnare a B la notifica del browser.
let a: typeof b;
let base: Character;
const dono = { id: 'coin_4', fromName: 'Kyra', copper: 4 };
const disco = (): Character[] => JSON.parse(localStorage.getItem(b.CHARACTERS_STORAGE_KEY)!);
const avvisi = vi.fn();
beforeEach(async () => {
    preparaPagina();
    a = await vi.importActual<typeof b>('../utils/characterStorage?finestraA');
    expect(a.loadCharacters).not.toBe(b.loadCharacters);
    a._resetCharacterStorageForTests();
    const torcia = buildGearEquipmentItem(getGear().find(g => g.name === 'Torch')!);
    await apriScheda(guerriero({ equipment: [{ ...torcia, quantity: 1 }] }));
    await scheda('gear');
    base = a.getCharacter(salvato().id)!;
    avvisi.mockClear();
    b.subscribeStorageSaveError(() => {
        const conflict = b.getSheetConflict();
        if (conflict) avvisi(conflict);
    });
});
afterEach(async () => {
    a._resetCharacterStorageForTests();
    await chiudiPagina();
});

async function avvisa(event: Event = new StorageEvent('storage', { key: b.CHARACTERS_STORAGE_KEY })) {
    await act(async () => { window.dispatchEvent(event); });
    await assesta();
}
const piu = () => premi('.quantity-btn.plus', conTesto('.gear-item', 'Torcia'));
const salvaA = (pg: Character) => act(async () => { a.upsertCharacter(pg, { immediate: true }); });
const salvaB = () => act(async () => { b.flushCharacterStorage(); });
const pf = () => Number(uno('.survival-hp .hp-current').textContent);
const ferito = () => ({ ...base, hitPoints: { ...base.hitPoints, current: 3 } });

it('Applica del bonus INT usa la copia già verificata con i PF di A', async () => {
    await salvaA({ ...base, level: 5, abilityBoosts: { ...base.abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } } });
    await riapri();
    await vi.waitFor(() => expect(document.querySelector('[data-testid="plan-intBonusSkills5"]')).toBeTruthy(), { timeout: 5000 });
    await premi('[data-testid="plan-intBonusSkills5"]');
    await premi(conTesto('.selection-modal .selection-list-item', 'Arcano'));
    base = a.getLatestCharacter(base.id)!;
    await salvaA(ferito());
    await premi(pulsante('Applica'));
    await salvaB();
    expect(b.getSheetConflict()).toBeNull();
    expect(pf()).toBe(3);
    expect(disco()[0].intBonusSkills[5]).toEqual(['Arcana']);
});

for (const ordine of ['dopo la riconsegna', 'prima della riconsegna', 'prima di A']) {
    it('4 mr, ricevuta e due torce con + ' + ordine, async () => {
        if (ordine === 'prima di A') await piu();
        await salvaA(applyGiftToCharacter(base, dono, 'id', new Date(Date.now() + 1000).toISOString()));
        if (ordine === 'prima della riconsegna') await piu();
        await act(async () => { expect(receiveSessionGift(base.id, dono)).toBeNull(); });
        if (ordine === 'dopo la riconsegna') await piu();
        await avvisa();
        await riapri();
        expect(salvato()).toMatchObject({ currency: { cp: 4 }, receivedSessionGiftIds: [dono.id], equipment: [{ quantity: 2 }] });
        expect(avvisi).not.toHaveBeenCalled();
    });
}

it('riconsegna, altra modifica di A e poi + prima di storage', async () => {
    await salvaA(applyGiftToCharacter(base, dono, 'id', new Date().toISOString()));
    await act(async () => { receiveSessionGift(base.id, dono); });
    await salvaA({ ...a.getCharacter(base.id)!, notes: 'Kyra' });
    await piu();
    await riapri();
    expect(salvato()).toMatchObject({ notes: 'Kyra', currency: { cp: 4 }, receivedSessionGiftIds: [dono.id], equipment: [{ quantity: 2 }] });
});

it('PF e monete prima della notifica, poi gesti alternati e nessuna eco', async () => {
    await salvaA({ ...base, currency: { ...base.currency, cp: 7 } });
    await premi('.hp-bar-container');
    await premi(pulsante('−5', uno('.hp-quick-buttons')));
    await premi('.hp-modal-close');
    await salvaB();
    expect(disco()[0]).toMatchObject({ currency: { cp: 7 }, hitPoints: { current: base.hitPoints.current - 5 } });
    const prima = b.getSuccessfulSaveCount();
    await salvaA({ ...a.getLatestCharacter(base.id)!, hitPoints: ferito().hitPoints });
    await avvisa();
    expect(pf()).toBe(3);
    await avvisa();
    await salvaB();
    expect(b.getSuccessfulSaveCount()).toBe(prima);
    expect(avvisi).not.toHaveBeenCalled();
});

for (const evento of [true, false]) {
    it('la scrittura pendente conserva PF e torcia anche nel cloud, storage=' + evento, async () => {
        const save = vi.fn(async (_pg: Character) => {});
        b.setCloudSynchronizer({ save, delete: async () => {} });
        await piu();
        await salvaA(ferito());
        if (evento) await avvisa();
        await salvaB();
        await assesta();
        expect(disco()[0]).toMatchObject({ hitPoints: { current: 3 }, equipment: [{ quantity: 2 }] });
        expect(save.mock.calls.map(([pg]) => JSON.parse(JSON.stringify(pg)))).toEqual(disco());
        expect(pf()).toBe(3);
        expect(avvisi).not.toHaveBeenCalled();
    });
    it('stesso campo, una sola segnalazione e nessuna riscrittura, storage=' + evento, async () => {
        const prima = b.getSuccessfulSaveCount();
        await piu();
        await salvaA({ ...base, equipment: [{ ...base.equipment[0], quantity: 5 }] });
        if (evento) await avvisa();
        await salvaB();
        await avvisa();
        expect(avvisi).toHaveBeenCalledTimes(1);
        expect(avvisi).toHaveBeenCalledWith({ name: base.name, deleted: false });
        b.dismissSheetConflict();
        expect(b.getSheetConflict()).toBeNull();
        expect(b.getSuccessfulSaveCount()).toBe(prima);
        expect(disco()[0].equipment[0].quantity).toBe(5);
        await piu();
        expect(salvato().equipment[0].quantity).toBe(6);
    });
}

it('eliminazione prima del clic, senza evento, nessuna resurrezione', async () => {
    await act(async () => { a.deleteCharacter(base.id); });
    await piu();
    await salvaB();
    expect(disco()).toEqual([]);
    expect(avvisi).toHaveBeenCalledTimes(1);
    expect(avvisi).toHaveBeenCalledWith({ name: base.name, deleted: true });
});

it('sostituzione da link compresso prima del clic, mantiene i PF importati', async () => {
    const pg = await decodeSharePayload(await encodeSharePayload(ferito()));
    await act(async () => {
        expect(applyShareImport(pg, 'replace', { copyName: '', upsert: a.upsertCharacter }))
            .toMatchObject({ kind: 'saved', id: base.id });
    });
    await piu();
    await riapri();
    expect(pf()).toBe(3);
    expect(salvato().equipment[0].quantity).toBe(2);
    expect(avvisi).not.toHaveBeenCalled();
});

it('quota piena, modifica di A e riprova di B conservano entrambe le modifiche', async () => {
    await piu();
    const errore = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pieno = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
        throw new DOMException('pieno', 'QuotaExceededError');
    });
    await salvaB();
    pieno.mockRestore();
    errore.mockRestore();
    expect(b.getStorageSaveError()?.reason).toBe('quota');
    await salvaA(ferito());
    await salvaB();
    expect(b.hasStorageSaveError()).toBe(false);
    expect(disco()[0]).toMatchObject({ hitPoints: { current: 3 }, equipment: [{ quantity: 2 }] });
});

it('la pagina ferma alla riconsegna non riscrive il disco né invia al cloud', async () => {
    const save = vi.fn(async () => {});
    b.setCloudSynchronizer({ save, delete: async () => {} });
    const prima = b.getSuccessfulSaveCount();
    await salvaA(applyGiftToCharacter(ferito(), dono, 'id', new Date().toISOString()));
    await act(async () => { receiveSessionGift(base.id, dono); });
    await avvisa();
    await salvaB();
    expect(pf()).toBe(3);
    expect(b.getSuccessfulSaveCount()).toBe(prima);
    expect(save).not.toHaveBeenCalled();
    expect(disco()[0]).toMatchObject({ currency: { cp: 4 }, receivedSessionGiftIds: [dono.id] });
});

it('al risveglio dopo la sostituzione con data vecchia adotta senza scrivere', async () => {
    const prima = b.getSuccessfulSaveCount();
    await act(async () => { a.upsertCharacter({ ...ferito(), updatedAt: '2020-01-01' }, { fromCloud: true, immediate: true }); });
    await avvisa(new Event('pageshow'));
    expect(pf()).toBe(3);
    await piu();
    await riapri();
    expect(pf()).toBe(3);
    expect(b.getSuccessfulSaveCount()).toBe(prima + 1);
    expect(avvisi).not.toHaveBeenCalled();
});
