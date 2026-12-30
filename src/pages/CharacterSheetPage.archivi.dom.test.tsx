// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CharacterSheetPage from './CharacterSheetPage';
import { LanguageProvider } from '../hooks/useLanguage';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import * as preparazione from '../utils/prepareStoredCharacter';
import * as modifiche from '../utils/characterUpdate';
import * as fc from 'fast-check';
import { CODICE, IO, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, siede, tutti, uno } from './schedaVeraTestUtils';
import { getArmor, getFeatById, getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { buildPrintPage1 } from '../utils/printSheet';
import { readFileSync } from 'node:fs';
import type { Character } from '../types';
import * as tavolo from '../services/gmSessionCharacter';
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
import { CUSTOM_PACK_STORAGE_KEY, getUnmetCustomRequirements, resetCustomPackCache, sanitizeCustomFeat, upsertCustomAncestry, upsertCustomClass, upsertCustomDefinition } from '../utils/customPack';
import { pickFeat } from '../utils/featActions';
import { CUSTOM_PETS_STORAGE_KEY, getCustomPets, resetCustomPetsCache } from '../utils/customPets';
import { equipArmorFromInventory } from '../utils/defenseEquip';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { emptyCustomAncestry } from '../utils/customAncestry';
import { emptyCustomClass } from '../utils/customClass';
import { condizione, togli } from './numeriSchedaTestUtils';
import { receiveSessionGift } from '../services/sessionGiftDelivery';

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
    expect(membro()).toMatchObject(JSON.parse(JSON.stringify(tavolo.getSessionCharacterStats(prepareStoredCharacter(pg)))));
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

const barra = () => [Number(uno('.survival-hp .hp-current').textContent), hp()];
async function senzaPack(current = 40, origini = false) {
    const feat = sanitizeCustomFeat({ id: 'custom:vigore', name: 'Vigore', effects: [
        { kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 7 },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const classe = emptyCustomClass('custom:classe', 'Classe');
    const stirpe = emptyCustomAncestry('custom:stirpe', 'Stirpe');
    upsertCustomClass(classe);
    upsertCustomAncestry(stirpe);
    const pg = origini ? guerriero({ level: 5, classId: classe.id, ancestryId: stirpe.id,
        abilityBaseScores: { str: 18, dex: 12, con: 10, int: 10, wis: 10, cha: 10 } })
        : guerriero({ level: 3, feats: [{ featId: feat.id, level: 1, source: 'bonus' }] });
    expect(pg.hitPoints.max).toBe(origini ? 48 : 40);
    const data = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
    resetCustomPackCache();
    await apriScheda({ ...pg, hitPoints: { ...pg.hitPoints, current } });
    expect(barra()).toEqual(origini ? [1, 1] : [33, 33]);
    return async () => {
        localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, data);
        await avviso(CUSTOM_PACK_STORAGE_KEY);
    };
}

async function variaPF(valore: string) {
    await premi('.hp-bar-container');
    if (valore === 'temporanei') {
        const campo = uno<HTMLInputElement>('.hp-temp-controls input');
        await scrivi(campo, '4');
        await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })); });
    } else if (['-12', '-7', '-3', '+1', '-1'].includes(valore)) {
        await scrivi(uno<HTMLInputElement>('.hp-controls-section.custom input'), valore);
        await premi('.hp-controls-section.custom .apply');
    } else await premi(pulsante(valore, uno('.hp-quick-buttons')));
    await premi('.hp-modal-close');
}

async function massimoManuale(imposta: boolean) {
    const match = window.matchMedia.bind(window);
    const mobile = vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
    await riapri();
    await vi.waitFor(() => uno('.mobile-hp-bar, .phone-hp'));
    await premi('.mobile-hp-bar, .phone-hp');
    if (imposta) {
        const campo = uno<HTMLInputElement>('[aria-label="PF massimi prima delle condizioni"]');
        await scrivi(campo, '50');
        await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })); });
    } else await premi(pulsante('Usa i PF massimi calcolati'));
    expect(salvato().hitPoints.maxOverride).toBe(imposta ? 50 : undefined);
    mobile.mockRestore();
    await riapri();
}

async function sequenzaPF(bonus: number | 'classe', gesti: string[], livello = 3, con = 12, manuale = false) {
    const feat = sanitizeCustomFeat({ id: 'custom:vigore', name: 'Vigore', effects: [
        { kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: bonus === 'classe' ? 0 : bonus },
    ] })!;
    const classe = emptyCustomClass('custom:classe', 'Classe');
    if (bonus === 'classe') upsertCustomClass(classe);
    else upsertCustomDefinition('feats', feat);
    const pg = guerriero({ level: livello, abilityBaseScores: { str: 18, dex: 12, con, int: 10, wis: 10, cha: 10 },
        ...bonus === 'classe' ? { classId: classe.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id }
            : { feats: [{ featId: feat.id, level: 1, source: 'bonus' as const }] } });
    const pack = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    async function esegui(manca: boolean) {
        const commit = vi.spyOn(modifiche, 'commitCharacterUpdate');
        if (manca && !manuale) {
            localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
            resetCustomPackCache();
        }
        await apriScheda(pg);
        if (manuale) {
            await massimoManuale(true);
            if (manca) {
                localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
                await avviso(CUSTOM_PACK_STORAGE_KEY);
            }
        }
        const risultati = [];
        for (const [i, gesto] of gesti.entries()) {
            const prima = prepareStoredCharacter(salvato()).hitPoints;
            commit.mockClear();
            switch (gesto) {
                case 'manuale': await massimoManuale(true); break;
                case 'calcolato': await massimoManuale(false); break;
                case 'su': await premi('[data-testid="level-up"]'); break;
                case 'giù': await premi('.level-controls .level-btn'); break;
                case 'risucchio': await condizione('Risucchiato', 1); break;
                case 'togli': await togli('Risucchiato'); break;
                case 'riposo':
                    await premi(pulsante('Riposo'));
                    await premi(pulsante('Riposo lungo'));
                    await premi(pulsante(/Esegui Riposo Lungo/));
                    break;
                case 'nota': {
                    await scheda('notes');
                    const campo = uno('.rte-editor');
                    await act(async () => {
                        campo.textContent = 'Nota ' + i;
                        campo.dispatchEvent(new Event('input', { bubbles: true }));
                    });
                    expect(salvato().notes).toContain('Nota ' + i);
                    break;
                }
                case 'dono':
                    await act(async () => { receiveSessionGift(pg.id, { id: 'oro' + i, fromName: 'GM', copper: 25 }); });
                    break;
                case 'riapri': await riapri(); break;
                default: await variaPF(gesto);
            }
            const passo = gesti.slice(0, i + 1).join(' ');
            const vista = prepareStoredCharacter(salvato()).hitPoints;
            if (gesto === '−5') expect.soft(barra()[0], passo).toBe(Math.max(0, prima.current - Math.max(0, 5 - prima.temporary)));
            expect.soft(barra(), passo).toEqual([vista.current, vista.max]);
            if (commit.mock.results.length) expect.soft(commit.mock.results.at(-1)!.value.hitPoints, passo).toEqual(vista);
            const { current, max, temporary } = salvato().hitPoints;
            risultati.push([current, max, temporary]);
        }
        return risultati;
    }
    const riferimento = await esegui(false);
    await chiudiPagina();
    preparaPagina();
    reset();
    const copia = await esegui(true);
    const limite = bonus === 'classe' ? gesti.findIndex(g => g === 'su' || g === 'giù') : -1;
    const fino = limite < 0 ? gesti.length : limite;
    expect.soft(copia.slice(0, fino)).toEqual(riferimento.slice(0, fino));
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pack);
    await avviso(CUSTOM_PACK_STORAGE_KEY);
    if (limite < 0) expect.soft(barra()).toEqual(riferimento.at(-1)!.slice(0, 2));
    return barra();
}

it.each([
    [7, ['−5', '−5', 'su'], [30, 51]],
    [-7, ['−5', '−5'], [16, 26]],
    [-7, ['-12', 'nota'], [14, 26]],
    [7, ['risucchio', 'togli', 'su'], [37, 51]],
] as const)('B1055 %i PF, %j', async (bonus, passi, attesi) => {
    expect(await sequenzaPF(bonus, [...passi])).toEqual(attesi);
}, 30000);

it('B1056 il ricordo del livello inferiore resta distinto dal massimo senza talento', async () => {
    expect(await sequenzaPF(7, ['-12', 'giù'], 4, 10)).toEqual([35, 37]);
    await variaPF('+1');
    await premi('[data-testid="level-up"]');
    expect(barra()).toEqual([36, 47]);
}, 30000);

it.each([
    [7, false, [44, 50]], [-7, false, [30, 50]],
    [7, true, [40, 47]], [-7, true, [26, 33]],
] as const)('B1067 %i PF, massimo manuale iniziale %s', async (bonus, manuale, attesi) => {
    const passi = manuale ? ['calcolato', '-7'] : ['-3', 'manuale'];
    expect(await sequenzaPF(bonus, passi, 4, 10, manuale)).toEqual(attesi);
}, 30000);

it.each([7, -7])('B1067 %i PF, danno anche sotto il massimo manuale e ritorno al calcolato', async bonus => {
    expect(await sequenzaPF(bonus, ['-3', 'manuale', '-7', 'riapri', 'calcolato'], 4, 10)).toEqual([30 + bonus, 40 + bonus]);
}, 30000);

it('B1068 un altro dispositivo cambia i PF completi senza aggiornare la vista', async () => {
    const pg = guerriero({ level: 4, abilityBaseScores: { str: 18, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
        feats: [{ featId: 'custom:vigore', level: 1, source: 'bonus' }] });
    await apriScheda({ ...pg, hitPoints: { current: 47, max: 47, temporary: 0 } });
    await variaPF('-12');
    await riapri();
    expect(barra()).toEqual([28, 40]);
    const copia = salvato();
    expect(copia.hitPoints).toMatchObject({ current: 35, max: 47, dormantView: { current: 28, max: 40 } });
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([{ ...copia, hitPoints: { ...copia.hitPoints, current: 25 } }]));
    await riapri();
    expect(barra()).toEqual([25, 40]);
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([{ ...copia, hitPoints: { ...copia.hitPoints, max: 48 } }]));
    await riapri();
    expect(barra()).toEqual([35, 40]);
});

for (const seed of [1055, 1056]) {
    it.each([7, -7, 'classe'] as const)(`B1055/B1056 sequenza casuale ${seed} con %s`, async bonus => {
        const blocchi = [bonus === 'classe' ? ['-1', '+1'] : ['−5', '−5', '+5'], ['nota'], ['dono'], ['riapri'],
            ['temporanei', '−5'], ['risucchio', 'togli'], ['riposo'], ['manuale', 'riapri', 'calcolato']];
        const [ordine] = await fc.sample(fc.shuffledSubarray(blocchi, { minLength: blocchi.length }), { seed, numRuns: 1 });
        const passi = ordine.flat();
        await sequenzaPF(bonus, [...passi, 'su', '−5', 'giù', 'riapri', 'nota', '+1', 'su'], 5);
    }, 60000);
}

it('B1056 il tavolo rilegge la stessa vista anche dal vecchio ricordo del massimo ridotto', async () => {
    const pg = guerriero({ level: 4, abilityBaseScores: { str: 18, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
        feats: [{ featId: 'custom:vigore', level: 1, source: 'bonus' }] });
    const invii = vi.spyOn(tavolo, 'getSessionCharacterStats');
    entraInSessione(pg);
    await apriScheda({ ...pg, hitPoints: { current: 35, max: 47, temporary: 0, dormantCurrent: 35,
        dormantLower: [{ upTo: 40, hp: 28 }] } });
    expect(barra()).toEqual([28, 40]);
    await premi('.level-controls .level-btn');
    expect(salvato().hitPoints).toMatchObject({ current: 35, max: 37 });
    expect(barra()).toEqual([28, 30]);
    await vi.waitFor(() => {
        expect(invii.mock.calls.at(-1)?.[0].hitPoints).toEqual(prepareStoredCharacter(salvato()).hitPoints);
        expect(membro()?.level).toBe(3);
    }, { timeout: 3000 });
});

it.each([40, 37, 48])('B1050 temporanei senza definizioni a %i PF', async current => {
    const torna = await senzaPack(current, current === 48);
    await variaPF('temporanei');
    expect(salvato().hitPoints.temporary).toBe(4);
    await riapri();
    await torna();
    expect(barra()).toEqual([current, current === 48 ? 48 : 40]);
});

it.each([40, 37])('B1050 danno, dono, effetto ricevuto e cura a %i PF', async current => {
    const torna = await senzaPack(current);
    await variaPF('−5');
    expect.soft(salvato().hitPoints.current).toBe(current - 5);
    await act(async () => {
        receiveSessionGift(salvato().id, { id: 'monete', fromName: 'GM', copper: 25 });
        receiveSessionGift(salvato().id, { id: 'effetto', fromName: 'GM', effect: { effectId: 'fuQVJiPPUsvL6fi5' } });
    });
    expect(salvato().receivedSessionGiftIds).toEqual(['monete', 'effetto']);
    await act(async () => {
        expect(receiveSessionGift(salvato().id, { id: 'monete', fromName: 'GM', copper: 25 })).toBeNull();
    });
    expect(barra()).toEqual([28, 33]);
    await riapri();
    expect(barra()).toEqual([28, 33]);
    await variaPF('+5');
    await torna();
    expect(barra()).toEqual([current, 40]);
});

it('B1050 senza ritorno della definizione, danno e cura, riapertura e livello', async () => {
    await senzaPack();
    await variaPF('−5');
    await variaPF('+5');
    await riapri();
    await premi('[data-testid="level-up"]');
    await riapri();
    expect(barra()).toEqual([44, 44]);
});

it('B1050 il livello più basso nasconde i PF feriti anche sulla copia completa', async () => {
    const torna = await senzaPack(37);
    await premi('.level-controls .level-btn');
    await variaPF('temporanei');
    expect(salvato().hitPoints.dormantCurrent).toBe(37);
    await riapri();
    expect(barra()).toEqual([22, 22]);
    await premi('[data-testid="level-up"]');
    await torna();
    expect(barra()).toEqual([37, 40]);
});

it('B1050 dopo il danno il riposo recupera tre PF anche sulla copia completa', async () => {
    const torna = await senzaPack();
    await variaPF('−5');
    await premi(pulsante('Riposo'));
    await premi(pulsante('Riposo lungo'));
    await premi(pulsante(/Esegui Riposo Lungo/));
    await riapri();
    expect(barra()).toEqual([31, 33]);
    await torna();
    expect(barra()).toEqual([38, 40]);
});

it('B1050 a zero nella vista si perdono anche i PF nascosti', async () => {
    const torna = await senzaPack();
    for (let i = 0; i < 4; i++) await variaPF('−10');
    await torna();
    expect(barra()).toEqual([0, 40]);
});

it('B1050 danno, Risucchiato, riapertura e cura conservano lo stesso scarto', async () => {
    const torna = await senzaPack();
    await variaPF('−5');
    await condizione('Risucchiato', 1);
    expect(barra()).toEqual([25, 30]);
    await riapri();
    expect.soft(barra()).toEqual([25, 30]);
    await variaPF('+5');
    await torna();
    expect(barra()).toEqual([37, 37]);
});

it('B1050 Risucchiato al minimo, poi temporanei senza riaprire', async () => {
    const torna = await senzaPack(48, true);
    await condizione('Risucchiato', 1);
    await variaPF('temporanei');
    await torna();
    expect(barra()).toEqual([43, 43]);
});

it.each([false, true])('B1050 Risucchiato si paga una volta, origini mancanti = %s', async origini => {
    const torna = await senzaPack(origini ? 48 : 37, origini);
    await condizione('Risucchiato', 1);
    await riapri();
    await torna();
    expect.soft(barra()).toEqual(origini ? [43, 43] : [34, 37]);
    await togli('Risucchiato');
    expect(barra()).toEqual(origini ? [43, 48] : [34, 40]);
});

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

// Una pagina per finestra. Consegniamo solo al destinatario il suo avviso, con la
// sua versione del calcolo. Il disco e la revisione delle raccolte sono condivisi.
it.each([[2, true], [2, false], [3, true], [3, false]] as const)(
    'B1051 %i finestre con calcoli diversi, prima il PG = %s', async (count, pgFirst) => {
        const { pg, data } = primaScheda();
        keys.forEach((key, i) => localStorage.setItem(key, data[i]));
        const originale = preparazione.prepareStoredCharacter;
        let versione = 0;
        vi.spyOn(preparazione, 'prepareStoredCharacter').mockImplementation(stored => {
            const view = originale(stored);
            return { ...view, hitPoints: { ...view.hitPoints, max: view.hitPoints.max + versione } };
        });
        const listeners = vi.spyOn(window, 'addEventListener');
        const radici: Root[] = [];
        const finestre: { pagina: HTMLElement; avvisa: EventListener }[] = [];
        try {
            for (versione = 0; versione < count; versione++) {
                listeners.mockClear();
                const pagina = document.createElement('div');
                if (!versione) await apriScheda(pg);
                else {
                    document.body.appendChild(pagina);
                    const root = createRoot(pagina);
                    radici.push(root);
                    await act(async () => root.render(
                        <MemoryRouter initialEntries={['/sheet/' + pg.id]}><LanguageProvider><DiceRollerProvider>
                            <Routes><Route path="/sheet/:id" element={<CharacterSheetPage />} /></Routes>
                        </DiceRollerProvider></LanguageProvider></MemoryRouter>,
                    ));
                    await assesta();
                }
                const calls = listeners.mock.calls;
                const handler = calls.find(([name, fn]) => name === 'storage' &&
                    calls.some(([type, other]) => type === 'pf2e-characters-synced' && other === fn))!;
                finestre.push({ pagina: versione ? pagina : document.body.firstElementChild as HTMLElement, avvisa: handler[1] as EventListener });
            }
            const giro = async (key: string) => {
                for (const [i, finestra] of finestre.entries()) {
                    versione = i;
                    const n = getSuccessfulSaveCount();
                    await act(async () => { finestra.avvisa(new StorageEvent('storage', { key })); });
                    await assesta();
                    flushCharacterStorage();
                    scritture[i] += getSuccessfulSaveCount() - n;
                }
            };
            const scritture = finestre.map(() => 0);
            await giro(CHARACTERS_STORAGE_KEY);
            expect.soft(scritture).toEqual(finestre.map(() => 0));
            const pack = JSON.parse(data[1]);
            pack.feats[0].effects[0].value = 9;
            localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify(pack));
            for (const key of pgFirst ? [CHARACTERS_STORAGE_KEY, CUSTOM_PACK_STORAGE_KEY] : [CUSTOM_PACK_STORAGE_KEY, CHARACTERS_STORAGE_KEY]) {
                await giro(key);
            }
            for (const [i, finestra] of finestre.entries()) {
                expect(Number(uno('.hp-max', finestra.pagina).textContent)).toBe(20 + i);
                expect(scritture[i]).toBeLessThanOrEqual(1);
            }
            const stop = getSuccessfulSaveCount();
            await giro(CHARACTERS_STORAGE_KEY);
            await giro(CUSTOM_PACK_STORAGE_KEY);
            expect(getSuccessfulSaveCount()).toBe(stop);
            expect(salvato().updatedAt).toBe(pg.updatedAt);
        } finally {
            await act(async () => { for (const root of radici) root.unmount(); });
        }
    },
);

it.each([false, true])('B1051 la prima modifica salva gli id preparati, definizioni mancanti = %s', async incomplete => {
    const { pg, base } = primaScheda();
    await apriScheda(base);
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    const raw = { ...(incomplete ? pg : salvato()), name: 'Iris', equipment: [{ id, name, bulk: 1, quantity: 1 }] };
    const key = prepareStoredCharacter(raw).equipment[0].instanceId;
    const writes = getSuccessfulSaveCount();
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([raw]));
    await avviso(CHARACTERS_STORAGE_KEY);
    expect.soft(getSuccessfulSaveCount()).toBe(writes);
    await variaPF('−5');
    flushCharacterStorage();
    expect.soft(salvato().equipment[0].instanceId).toBe(key);
    if (incomplete) expect(salvato().armorClass.acBonus).toBe(4);
    await riapri();
    expect(salvato().name).toBe('Iris');
    expect(salvato().equipment[0].instanceId).toBe(key);
    expect(barra()).toEqual([6, 11]);
});

it('B1051 download cloud senza id, riapertura e sincronizzazione alla stessa data senza invio', async () => {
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
    const key = prepareStoredCharacter(pg).equipment[0].instanceId;
    expect(key).toBeTruthy();
    expect.soft(salvato().equipment[0].instanceId).toBeUndefined();
    expect(salvato().updatedAt).toBe(pg.updatedAt);
    await sincronizza();
    expect.soft(getSuccessfulSaveCount()).toBe(writes);
    await riapri();
    expect(getSuccessfulSaveCount()).toBe(writes + 1);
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
