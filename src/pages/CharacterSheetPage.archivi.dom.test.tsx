// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apriScheda, assesta, chiudiPagina, guerriero, preparaPagina, riapri, scheda, uno } from './schedaVeraTestUtils';
import { getFeatById } from '../data/pf2e-loader';
import { isFeatTaken } from '../utils/featAvailability';
import { getOwnedFeatIds } from '../utils/heritageFeatChoices';
import { characterHasFeatId } from '../utils/featIdMatch';
import { getFeatsByLevel } from '../utils/printLevels';
import { getEffectiveFeats } from '../utils/featSlotUsage';
import { CHARACTERS_STORAGE_KEY, flushCharacterStorage, getCharacter, getSuccessfulSaveCount } from '../utils/characterStorage';
import { rete } from '../services/firestoreFintoTestUtils';
import { _resetFirebaseSyncForTests, syncCharactersWithCloud } from '../services/firebaseSync';
import { CUSTOM_GEAR_STORAGE_KEY, resetCustomGearCache, sanitizeCustomArmor, upsertCustomGear } from '../utils/customGear';
import { CUSTOM_PACK_STORAGE_KEY, getUnmetCustomRequirements, resetCustomPackCache, sanitizeCustomFeat, upsertCustomDefinition } from '../utils/customPack';
import { pickFeat } from '../utils/featActions';
import { CUSTOM_PETS_STORAGE_KEY, getCustomPets, resetCustomPetsCache } from '../utils/customPets';
import { equipArmorFromInventory } from '../utils/defenseEquip';
import { prepareCharacterUpdate } from '../utils/characterUpdate';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

function reset() {
    resetCustomGearCache();
    resetCustomPetsCache();
    resetCustomPackCache();
}
beforeEach(() => {
    preparaPagina();
    _resetFirebaseSyncForTests();
    reset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(async () => { await chiudiPagina(); _resetFirebaseSyncForTests(); reset(); });

const keys = [CUSTOM_GEAR_STORAGE_KEY, CUSTOM_PACK_STORAGE_KEY, CUSTOM_PETS_STORAGE_KEY];
const ca = () => Number(uno('.survival-ac .ac-value').textContent);
const hp = () => Number(uno('.hp-max').textContent);
async function avviso(key: string) {
    await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key })); });
    await assesta();
    flushCharacterStorage();
}

// A prepara il PG con le proprie librerie. B parte con cache vuote e riceve
// sullo stesso localStorage le scritture di A e i relativi avvisi separati.
function primaScheda() {
    const base = guerriero();
    const armor = sanitizeCustomArmor({ id: 'custom:plate', name: 'Plate', acBonus: 4, dexCap: 1 })!;
    const feat = sanitizeCustomFeat({ id: 'custom:vigor', name: 'Vigor', effects: [
        { kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 7 },
    ] })!;
    upsertCustomGear('armors', armor);
    upsertCustomDefinition('feats', feat);
    const pg = prepareCharacterUpdate({
        ...equipArmorFromInventory(base, armor), updatedAt: new Date(Date.now() + 10000).toISOString(),
        feats: [{ featId: feat.id, level: 1, source: 'bonus' }],
    });
    const data = [localStorage.getItem(keys[0])!, localStorage.getItem(keys[1])!,
        JSON.stringify({ familiars: [{ id: 'custom:shade', name: 'Shade' }] })];
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    reset();
    getCustomPets();
    return { base, pg, data };
}

it.each([true, false])('B adotta CA e PF senza riscrivere, avviso PG per primo = %s', async first => {
    const { pg, base, data } = primaScheda();
    await apriScheda(base);
    flushCharacterStorage();
    const writes = getSuccessfulSaveCount();
    keys.forEach((key, i) => localStorage.setItem(key, data[i]));
    const raw = JSON.stringify([pg]);
    localStorage.setItem(CHARACTERS_STORAGE_KEY, raw);
    if (!first) for (const key of keys) await avviso(key);
    await avviso(CHARACTERS_STORAGE_KEY);
    expect.soft(ca()).toBe(18);
    expect.soft(hp()).toBe(base.hitPoints.max + 7);
    expect.soft(getCustomPets().familiars[0]?.name).toBe('Shade');
    expect.soft(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(raw);
    if (first) for (const key of keys) await avviso(key);
    localStorage.removeItem(keys[0]);
    await avviso(keys[0]);
    expect(ca()).toBe(14);
    localStorage.setItem(keys[0], data[0]);
    await avviso(keys[0]);
    expect(ca()).toBe(18);
    expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(raw);
    expect(getSuccessfulSaveCount()).toBe(writes);
});

it.each(['fleet', undefined])('background sospeso (%s), Robustezza libera nel piano e segnata in Talenti e stampa', async replacement => {
    const bg = { id: 'custom:prova', name: 'Prova', description: '', traits: [], effects: [], skills: [], boosts: [], featId: 'toughness' };
    const feat = getFeatById('toughness')!;
    upsertCustomDefinition('backgrounds', bg);
    const initial = guerriero({ level: 3, backgroundId: bg.id });
    const pack = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    if (replacement) upsertCustomDefinition('backgrounds', { ...bg, featId: replacement });
    else { localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY); resetCustomPackCache(); }
    const suspended = prepareCharacterUpdate(initial);
    await apriScheda(suspended);
    await scheda('feats');
    const row = uno('[data-testid="owned-toughness"]');
    expect.soft(row.classList.contains('feat-inactive')).toBe(true);
    expect.soft(row.title).toContain('background');
    const activeCount = document.querySelectorAll('.feats-panel .feat-item:not(.feat-inactive)').length;
    expect.soft(parseInt(uno('.feats-panel .feat-count').textContent!)).toBe(activeCount);
    expect.soft(getUnmetCustomRequirements(suspended, [{ type: 'feat', featName: 'Toughness' }])).toHaveLength(1);
    expect.soft(getFeatsByLevel(suspended, 'it')[0].inactiveFreeFeats).toContainEqual(
        expect.objectContaining({ noteKey: 'feats.inactiveBackground' }));
    expect.soft(isFeatTaken(suspended, feat)).toBe(false);
    expect.soft(getOwnedFeatIds(suspended).has(feat.id)).toBe(false);
    expect.soft(characterHasFeatId(suspended, feat.rawId!)).toBe(false);
    const manual = pickFeat(suspended, { selectionType: 'generalFeat', selectionLevel: 3, selectionSlotIndex: 0, entryIndex: null },
        { feat, source: 'general' })!;
    expect(manual.feats).toContainEqual(expect.objectContaining({ featId: feat.rawId, level: 3 }));
    expect(getUnmetCustomRequirements(manual, [{ type: 'feat', featName: 'Toughness' }], id => getFeatById(id)?.name)).toHaveLength(0);
    expect(manual.hitPoints.max).toBe(initial.hitPoints.max);
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pack);
    await avviso(CUSTOM_PACK_STORAGE_KEY);
    const restored = prepareCharacterUpdate(manual);
    expect(restored.hitPoints.max).toBe(initial.hitPoints.max);
    expect(getEffectiveFeats(restored).filter(f => getFeatById(f.featId)?.id === feat.id)).toHaveLength(1);
});

it('download cloud e riapertura senza definizioni mantengono la copia originale', async () => {
    const { pg, base } = primaScheda();
    await apriScheda(base);
    rete.entra('prova');
    const path = 'users/prova/characters/' + pg.id;
    rete.scrivi(path, JSON.parse(JSON.stringify(pg)));
    expect(await syncCharactersWithCloud()).toMatchObject({ downloaded: 1, uploaded: 0 });
    const writes = getSuccessfulSaveCount();
    const raw = localStorage.getItem(CHARACTERS_STORAGE_KEY);
    await act(async () => { window.dispatchEvent(new Event('pf2e-characters-synced')); });
    await assesta();
    flushCharacterStorage();
    expect(ca()).toBe(14);
    expect.soft(getCharacter(pg.id)?.armorClass.acBonus).toBe(4);
    expect.soft(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(raw);
    await riapri();
    flushCharacterStorage();
    expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(raw);
    expect(getSuccessfulSaveCount()).toBe(writes);
    expect(await syncCharactersWithCloud()).toMatchObject({ uploaded: 0, downloaded: 0, conflicts: [] });
    expect(rete.tentativi.flatMap(t => t.percorsi)).not.toContain(path);
});
