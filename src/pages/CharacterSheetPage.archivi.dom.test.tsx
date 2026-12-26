// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CODICE, IO, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, siede, tutti, uno } from './schedaVeraTestUtils';
import { getArmor, getFeatById, getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { buildPrintPage1 } from '../utils/printSheet';
import { readFileSync } from 'node:fs';
import type { Character } from '../types';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { sanitizeCustomMaterial, upsertCustomMaterial } from '../utils/customMaterials';
import { forgetFailedCustomKey } from '../utils/safeStorage';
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
afterEach(async () => { await chiudiPagina(); _resetFirebaseSyncForTests(); forgetFailedCustomKey(CUSTOM_GEAR_STORAGE_KEY); reset(); });

const keys = [CUSTOM_GEAR_STORAGE_KEY, CUSTOM_PACK_STORAGE_KEY, CUSTOM_PETS_STORAGE_KEY];
const ca = () => Number(uno('.survival-ac .ac-value').textContent);
const hp = () => Number(uno('.hp-max').textContent);
const devoto = (): Character => JSON.parse(readFileSync('scripts/qa/fixtures/H-guerriero-devout-magic-L16.json', 'utf8'));
const membro = () => rete.leggi(`gmSessions/${CODICE}/members/${IO}`);
const pubblica = () => vi.waitFor(() => expect(membro()?.ac).toBe(ca()));
async function sincronizza() {
    await act(async () => { window.dispatchEvent(new Event('pf2e-characters-synced')); });
    await assesta();
    flushCharacterStorage();
}

it('apre la vecchia scheda una volta, senza cambiare data, e pubblica CA, Percezione e CD preparate', async () => {
    const pg = devoto();
    const before = getSuccessfulSaveCount();
    entraInSessione(pg);
    await apriScheda(pg);
    flushCharacterStorage();
    expect.soft(salvato().hitPoints.max).toBe(168);
    expect(salvato().updatedAt).toBe(pg.updatedAt);
    const writes = getSuccessfulSaveCount();
    expect.soft(writes - before).toBe(2); // semina e apertura
    await sincronizza();
    expect(getSuccessfulSaveCount()).toBe(writes);
    await pubblica();
    expect(membro()).toMatchObject({ ac: 30, perception: 22 });
    expect(membro()).toMatchObject(JSON.parse(JSON.stringify(getSessionCharacterStats(prepareStoredCharacter(pg)))));
});

it('Opzioni armatura conserva la copia aperta anche se torna dal cloud la stessa scheda senza id', async () => {
    const { id, name } = getArmor().find(a => a.name === 'Breastplate')!;
    const pg = { ...guerriero(), equippedArmor: id, equipment: [{ id, name, bulk: 1, quantity: 1 }] };
    await apriScheda(pg);
    await scheda('defense');
    await premi('.equipment-slot .options-btn');
    await scrivi(uno<HTMLInputElement>('.armor-options-modal input.option-input[type="text"]'), 'Piastra');
    const key = salvato().equipment[0].instanceId;
    expect.soft(key).toBeTruthy();
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([{ ...pg, updatedAt: new Date(Date.now() + 5000).toISOString() }]));
    await avviso(CHARACTERS_STORAGE_KEY);
    await premi('.armor-options-modal .give-btn');
    expect(salvato().equipment).toHaveLength(1);
    expect(salvato().equipment[0]).toMatchObject({ instanceId: key, customization: { customName: 'Piastra' } });
});

it.each(['spada', 'avviso', 'rifiuto', 'rimossa'])('prima vendita divisa su scheda vecchia, %s', async caso => {
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    const shield = getShields().find(s => s.name === 'Worldscale Shield')!;
    const pg = caso === 'rifiuto' ? devoto() : guerriero();
    pg.equipment = [{ id, name, bulk: 1, quantity: 1 }];
    if (caso === 'spada') {
        pg.equippedShield = shield.id;
        pg.shieldState = { raised: false, currentHp: 0 };
        pg.equipment.push({ id: shield.id, name: shield.name, bulk: 1, quantity: 1 });
    }
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    await apriScheda(pg);
    await scheda('gear');
    await premi('.gear-sell-toggle');
    const select = uno<HTMLSelectElement>('.gear-sell-add select');
    await scrivi(select, Array.from(select.options).find(o => o.textContent?.includes('Spada'))!.value);
    await premi('.gear-sell-add button');
    await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune')));
    if (caso === 'avviso') await sincronizza();
    if (caso === 'rifiuto') rete.guasta('transazione', 'negato');
    if (caso === 'rimossa') localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([{ ...salvato(), equipment: [] }]));
    await premi(pulsante('Vendi', uno('.gear-sell-section')));
    const doni = rete.raccolta(`gmSessions/${CODICE}/members/kyra/gifts`);
    if (caso === 'rifiuto') {
        expect([ca(), hp()]).toEqual([30, 168]);
        expect(doni).toHaveLength(0);
    } else if (caso === 'rimossa') {
        expect(doni).toHaveLength(0);
        expect(monete()).toBe(0);
    } else {
        expect.soft(doni.map(d => d.dati.copper)).toEqual([25]);
        expect.soft(monete()).toBe(25);
        expect.soft(salvato().equipment.some(e => e.id === id)).toBe(false);
        if (caso === 'spada') {
            await scheda('defense');
            expect(uno('.shield-hp-header').textContent).toContain('60/60');
        }
    }
});

it('scudo in acciaio senza materiale, danno e Opzioni conservano i PF fino alla reimportazione', async () => {
    const { id, name } = getShields().find(s => s.name === 'Steel Shield')!;
    const mat = sanitizeCustomMaterial({ id: 'custom:lega', name: 'Lega', grades: { low: { hardness: 10, hp: 60 } } })!;
    upsertCustomMaterial(mat);
    const pack = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    await apriScheda(guerriero({ equippedShield: id, shieldState: { raised: false, currentHp: 60 },
        equipment: [{ id, name, bulk: 1, quantity: 1, instanceId: 's', customization: { material: 'custom:lega', materialGrade: 'low', currentHP: 60 } }] }));
    await scheda('defense');
    const pf = () => uno('.shield-hp-header').textContent;
    expect(pf()).toContain('60/60');
    localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
    await avviso(CUSTOM_PACK_STORAGE_KEY);
    expect.soft(pf()).toContain('60/');
    await premi(tutti('.hp-btn.damage')[1]);
    expect.soft(salvato().shieldState?.currentHp).toBe(55);
    await premi('.equipment-slot .options-btn');
    expect.soft(uno('.shield-stat .stat-value').textContent).toContain('55 /');
    await premi('.weapon-options-modal .give-btn');
    expect.soft(salvato().shieldState?.currentHp).toBe(55);
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pack);
    await avviso(CUSTOM_PACK_STORAGE_KEY);
    expect(pf()).toContain('55/60');
});

it('la scheda mostra il senso, la lingua e il tratto propri come salvati', async () => {
    const feat = sanitizeCustomFeat({ id: 'custom:eco', name: 'Eco', traits: ['Vento-di-Luna'], effects: [
        { kind: 'sense', sense: 'eco della Luna' }, { kind: 'language', language: 'voci del Bosco' },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const weapon = { id: 'custom:lama', name: 'Lama', traits: ['agile-5', 'filo di Luna'] };
    localStorage.setItem(CUSTOM_GEAR_STORAGE_KEY, JSON.stringify({ weapons: [weapon] }));
    reset();
    await apriScheda(guerriero({ feats: [{ featId: feat.id, level: 1, source: 'bonus' }],
        equipment: [{ id: weapon.id, name: weapon.name, bulk: 1, wielded: { hands: 1 } }] }));
    expect.soft(getFeatById(feat.id)?.traits).toContain('Vento-di-Luna');
    expect.soft(uno('.topbar-languages').textContent).toContain('voci del Bosco');
    expect.soft(tutti('.physical-stat').some(e => e.textContent?.includes('eco della Luna'))).toBe(true);
    await scheda('weapons');
    const traits = tutti('.weapon-trait').map(e => e.textContent);
    expect(traits).toEqual(expect.arrayContaining(weapon.traits));
});

it('le difese e i suggerimenti per sensi e velocità riportano la condizione libera', async () => {
    const condition = 'solo di notte';
    const feat = sanitizeCustomFeat({ id: 'custom:buio', name: 'Buio', effects: [
        { kind: 'immunity', immunityType: 'poison', condition },
        { kind: 'weakness', damageType: 'cold', value: 3, condition },
        { kind: 'resistance', damageType: 'fire', value: 5, condition },
        { kind: 'sense', sense: 'darkvision', condition },
        { kind: 'speed', move: 'swim', value: 20, condition },
    ] })!;
    upsertCustomDefinition('feats', feat);
    await apriScheda(guerriero({ ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        feats: [{ featId: feat.id, level: 1, source: 'bonus' }] }));
    await scheda('defense');
    expect(tutti('.defense-entry-note').filter(e => e.textContent?.includes(condition))).toHaveLength(3);
    expect(tutti('.physical-stat').filter(e => e.title.includes(condition))).toHaveLength(2);
    const print = buildPrintPage1(salvato(), 'it').defenses;
    for (const lines of [print.resistances, print.immunities, print.weaknesses]) {
        expect(lines.some(line => line.includes(condition))).toBe(true);
    }
});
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

it('senza definizioni fissa gli id della spada, mantiene CA e PF salvati e non perde il cambio di nome', async () => {
    const { pg } = primaScheda();
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    pg.equipment = [{ id, name, quantity: 1, bulk: 1 }];
    await apriScheda(pg);
    expect.soft(salvato().equipment[0].instanceId).toBeTruthy();
    expect(salvato().armorClass.acBonus).toBe(4);
    await premi('[data-testid="edit-name"]');
    const input = uno<HTMLInputElement>('[data-testid="character-name"]');
    await scrivi(input, 'Iris');
    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })); });
    await avviso(CHARACTERS_STORAGE_KEY);
    await sincronizza();
    expect(salvato().name).toBe('Iris');
    expect(salvato().armorClass.acBonus).toBe(4);
    expect(salvato().hitPoints.max).toBe(pg.hitPoints.max);
    expect(ca()).toBe(14);
    // Taking off a missing armor is a real change, even if the local AC stays the same.
    await scheda('defense');
    await premi('.equipment-slot .unequip-btn');
    await riapri();
    expect(salvato().equippedArmor).toBeUndefined();
    expect(salvato().armorClass.acBonus).toBe(0);
    expect(ca()).toBe(14);
});

it('il tavolo segue la definizione modificata altrove e la rimozione anche senza eventi sul PG', async () => {
    const { pg, data } = primaScheda();
    keys.forEach((key, i) => localStorage.setItem(key, data[i]));
    entraInSessione(pg);
    await apriScheda(pg);
    await pubblica();
    const gear = JSON.parse(data[0]);
    gear.armors[0].acBonus = 2;
    localStorage.setItem(keys[0], JSON.stringify(gear));
    await avviso(keys[0]);
    expect(ca()).toBe(16);
    await pubblica();
    expect(salvato().armorClass.acBonus).toBe(2);
    localStorage.removeItem(keys[0]);
    await avviso(keys[0]);
    expect(ca()).toBe(14);
    await pubblica();
    expect(salvato().armorClass.acBonus).toBe(2);
});

it.each(['conflitto', 'illeggibile', 'assente'])('B con archivio %s non riscrive i numeri salvati da A', async problema => {
    const { pg, data } = primaScheda();
    keys.forEach((key, i) => localStorage.setItem(key, data[i]));
    await apriScheda(pg);
    flushCharacterStorage();
    const gear = JSON.parse(data[0]);
    gear.armors[0].acBonus = 3;
    localStorage.setItem(keys[0], JSON.stringify(gear));
    if (problema === 'conflitto') upsertCustomGear('armors', { ...gear.armors[0], acBonus: 1 });
    if (problema === 'illeggibile') localStorage.setItem(keys[0], '{');
    if (problema === 'assente') localStorage.removeItem(keys[0]);
    const raw = JSON.stringify([{ ...salvato(), armorClass: { ...pg.armorClass, acBonus: 3 } }]);
    localStorage.setItem(CHARACTERS_STORAGE_KEY, raw);
    const before = getSuccessfulSaveCount();
    for (const key of [CHARACTERS_STORAGE_KEY, ...keys, ...keys, CHARACTERS_STORAGE_KEY]) await avviso(key);
    expect(ca()).toBe(problema === 'conflitto' ? 15 : 14);
    expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(raw);
    expect(getSuccessfulSaveCount()).toBe(before);
});

it.each([true, false])('B migra una sola volta e adotta CA e PF, avviso PG per primo = %s', async first => {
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
    const migrated = localStorage.getItem(CHARACTERS_STORAGE_KEY)!;
    expect(JSON.parse(migrated)).toEqual([JSON.parse(JSON.stringify(prepareStoredCharacter(pg)))]);
    expect(getSuccessfulSaveCount()).toBe(writes + 1);
    if (first) for (const key of keys) await avviso(key);
    localStorage.removeItem(keys[0]);
    await avviso(keys[0]);
    expect(ca()).toBe(14);
    localStorage.setItem(keys[0], data[0]);
    await avviso(keys[0]);
    expect(ca()).toBe(18);
    expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBe(migrated);
    expect(getSuccessfulSaveCount()).toBe(writes + 1);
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

it('download cloud senza id, riapertura e sincronizzazione alla stessa data senza invio', async () => {
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    const base = guerriero();
    const pg = { ...base, equipment: [{ id, name, bulk: 1, quantity: 1 }], updatedAt: new Date(Date.now() + 5000).toISOString() };
    await apriScheda(base);
    rete.entra('prova');
    const path = 'users/prova/characters/' + pg.id;
    rete.scrivi(path, JSON.parse(JSON.stringify(pg)));
    expect(await syncCharactersWithCloud()).toMatchObject({ downloaded: 1, uploaded: 0 });
    const writes = getSuccessfulSaveCount();
    await sincronizza();
    const key = salvato().equipment[0].instanceId;
    expect(key).toBeTruthy();
    expect(salvato().updatedAt).toBe(pg.updatedAt);
    await sincronizza();
    expect(getSuccessfulSaveCount()).toBe(writes + 1);
    await riapri();
    expect(salvato().equipment[0].instanceId).toBe(key);
    expect(await syncCharactersWithCloud()).toMatchObject({ uploaded: 0, downloaded: 0, conflicts: [] });
    expect(rete.tentativi.flatMap(t => t.percorsi)).not.toContain(path);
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
