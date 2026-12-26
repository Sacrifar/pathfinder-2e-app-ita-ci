import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { TREASURE_BY_LEVEL, treasureRowForLevel } from '../data/treasureByLevel';
import { applyGiftToCharacter, type SessionCoinGift, type SessionItemGift } from './sessionGift';
import {
    appendTreasureLedger, clearPendingCoinGiftIds, clearTreasureLedger, compareWithTreasureTable, coinsToCp, ledgerTotalCp, ledgerUnpriced,
    loadTreasureLedger, parseCoinAmount, pendingCoinGiftIds, planCoinDistribution, priceGpToCp,
} from './treasure';
import { catalogEntryToEquipped, searchTreasureCatalog, treasureCatalog, type TreasureCatalogEntry } from './treasureItems';
import { getGear, getWeapons } from '../data/pf2e-loader';

const receivedAt = '2026-11-21T10:00:00.000Z';

describe('Tesoro: monete e divisione', () => {
    it('converte le monete in rame (1 mp = 10 mo = 100 ma = 1000 mr) e scarta input non validi', () => {
        expect(coinsToCp({ pp: 1, gp: 2, sp: 3, cp: 4 })).toBe(1234);
        expect(parseCoinAmount('')).toBe(0);
        expect(parseCoinAmount('-3')).toBe(0);
        expect(parseCoinAmount('2,9')).toBe(2);
        expect(parseCoinAmount('abc')).toBe(0);
    });

    it('«a testa»: ogni destinatario riceve l\'intero importo, nessun resto', () => {
        expect(planCoinDistribution(250, 3, 'each')).toEqual({ shareCp: 250, totalCp: 750, remainderCp: 0, recipients: 3 });
    });

    it('«dividi»: parti uguali in rame e resto spiegato (mai monete inventate)', () => {
        expect(planCoinDistribution(1000, 4, 'split')).toEqual({ shareCp: 250, totalCp: 1000, remainderCp: 0, recipients: 4 });
        const odd = planCoinDistribution(1000, 3, 'split'); // 10 mo fra 3: 333 mr a testa, 1 mr di resto
        expect(odd).toEqual({ shareCp: 333, totalCp: 999, remainderCp: 1, recipients: 3 });
        expect(odd.totalCp + odd.remainderCp).toBe(1000);
    });

    it('niente da dare con zero destinatari o importo zero; dividere meno di 1 mr a testa non consegna nulla', () => {
        expect(planCoinDistribution(100, 0, 'split').shareCp).toBe(0);
        expect(planCoinDistribution(0, 3, 'each').shareCp).toBe(0);
        expect(planCoinDistribution(2, 3, 'split')).toEqual({ shareCp: 0, totalCp: 0, remainderCp: 2, recipients: 3 });
    });
});

describe('Tesoro: consegna alla scheda (stessa strada dei doni)', () => {
    it('le monete del GM si sommano cambiate nei tagli più grandi, una volta sola', () => {
        const gift: SessionCoinGift = { id: 'coin_dist-0001', copper: 1234, fromName: 'GM' };
        const base = createEmptyCharacter();
        const once = applyGiftToCharacter(base, gift, 'unused', receivedAt);
        expect(once.currency).toEqual({ pp: base.currency.pp + 1, gp: base.currency.gp + 2, sp: base.currency.sp + 3, cp: base.currency.cp + 4 });
        expect(once.receivedSessionGiftIds).toEqual(['coin_dist-0001']);
        expect(applyGiftToCharacter(once, gift, 'unused', receivedAt)).toBe(once);
    });

    it('un importo che le regole non avrebbero accettato non paga niente', () => {
        const bad = applyGiftToCharacter(createEmptyCharacter(), { id: 'coin_x1234567', copper: -5, fromName: 'GM' }, 'u', receivedAt);
        expect(bad.currency).toEqual(createEmptyCharacter().currency);
    });

    it('l\'oggetto dato entra nell\'inventario con istanza propria, non indossato né investito', () => {
        const entry: TreasureCatalogEntry = { id: 'longsword', name: 'Longsword', nameIt: 'Spada lunga', kind: 'weapon', level: 0, priceGp: 1, bulk: 1 };
        const item = { ...catalogEntryToEquipped(entry, 2), containerId: 'gm-bag', wielded: { hands: 1 as const } };
        const gift: SessionItemGift = { id: 'g-item-1', item, fromName: 'GM' };
        const base = createEmptyCharacter();
        const next = applyGiftToCharacter(base, gift, 'inst-new', receivedAt);
        expect(next.equipment).toHaveLength((base.equipment ?? []).length + 1);
        const added = next.equipment![next.equipment!.length - 1];
        expect(added).toMatchObject({ id: 'longsword', name: 'Longsword', quantity: 2, instanceId: 'inst-new', worn: false, invested: false });
        expect(added.containerId).toBeUndefined();
        expect(added.wielded).toBeUndefined();
        expect(applyGiftToCharacter(next, gift, 'inst-2', receivedAt)).toBe(next);
    });
});

describe('Tesoro: registro e confronto col GM Core', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        // Con `stubGlobal`, non assegnato: resterebbe nel processo, e i file dopo ci salverebbero il loro Pacchetto personale (nomiInglesi.test.ts rosso)
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); },
        });
    });

    it('registro per sessione: idempotente sull\'id, somma il valore e conta i senza prezzo', () => {
        const entry = { id: 'a', at: 1, kind: 'coin' as const, recipients: ['A'], valueCp: 5000, label: '50 mo' };
        appendTreasureLedger('AAAA1111', entry);
        appendTreasureLedger('AAAA1111', entry);
        const ledger = appendTreasureLedger('AAAA1111', { id: 'b', at: 2, kind: 'item', recipients: ['B'], valueCp: 0, label: 'X ×1', unpriced: true });
        expect(ledger).toHaveLength(2);
        expect(ledgerTotalCp(ledger)).toBe(5000);
        expect(ledgerUnpriced(ledger)).toBe(1);
        expect(loadTreasureLedger('BBBB2222')).toEqual([]);
        expect(loadTreasureLedger('AAAA1111')).toHaveLength(2);
    });

    it('la tabella coincide con quella dei dati Foundry (journals/gm-screen.json) a tutti i 20 livelli', () => {
        expect(TREASURE_BY_LEVEL).toHaveLength(20);
        TREASURE_BY_LEVEL.forEach((row, i) => { expect(row.level).toBe(i + 1); expect(row.currencyGp).toBeLessThanOrEqual(row.totalGp); });
        expect(TREASURE_BY_LEVEL.map(r => r.perExtraPcGp)).toEqual([10, 18, 30, 50, 80, 125, 180, 250, 350, 500, 700, 1000, 1500, 2250, 3250, 5000, 7500, 12000, 20000, 35000]);
        expect(TREASURE_BY_LEVEL.map(r => r.currencyGp)).toEqual([40, 70, 120, 200, 320, 500, 720, 1000, 1400, 2000, 2800, 4000, 6000, 9000, 13000, 20000, 30000, 48000, 80000, 140000]);
        expect(TREASURE_BY_LEVEL.map(r => r.totalGp)).toEqual([175, 300, 500, 850, 1350, 2000, 2900, 4000, 5700, 8000, 11500, 16500, 25000, 36500, 54500, 82500, 128000, 208000, 355000, 490000]);
        expect(treasureRowForLevel(3)).toMatchObject({ totalGp: 500, currencyGp: 120, perExtraPcGp: 30 });
        expect(treasureRowForLevel(99).level).toBe(20);
    });

    it('livello 3 con 3 giocatori: 500 − 30 = 470 mo; con 5: 530', () => {
        expect(compareWithTreasureTable(0, 3, 3).expectedGp).toBe(470);
        expect(compareWithTreasureTable(0, 3, 5).expectedGp).toBe(530);
    });

    it('il registro tiene il livello del dono: il confronto conta solo il livello scelto, e si azzera', () => {
        const at = (id: string, level: number, valueCp: number) => ({ id, at: 1, kind: 'coin' as const, recipients: ['A'], valueCp, label: 'x', level });
        appendTreasureLedger('LLLL0001', at('a', 2, 1000));
        const ledger = appendTreasureLedger('LLLL0001', at('b', 3, 5000));
        expect(ledgerTotalCp(ledger, 3)).toBe(5000);
        expect(ledgerTotalCp(ledger, 2)).toBe(1000);
        expect(ledgerTotalCp(ledger)).toBe(6000);
        expect(clearTreasureLedger('LLLL0001')).toEqual([]);
        expect(loadTreasureLedger('LLLL0001')).toEqual([]);
    });

    it('id di ritentativo per destinatario: stesso (uid, importo) = stesso id anche dopo un altro invio con altri destinatari; confermato, si butta', () => {
        let n = 0;
        const next = () => `id-${String(++n).padStart(8, '0')}`;
        const first = pendingCoinGiftIds('PPPP0001', [{ uid: 'a', copper: 100 }, { uid: 'b', copper: 100 }], next);
        // ritentativo con un destinatario uscito e un altro dentro: a mantiene l'id, c ne ha uno nuovo
        const retry = pendingCoinGiftIds('PPPP0001', [{ uid: 'a', copper: 100 }, { uid: 'c', copper: 100 }], next);
        expect(retry[0].saleId).toBe(first[0].saleId);
        expect(retry[1].saleId).not.toBe(first[1].saleId);
        // importo diverso = consegna diversa
        expect(pendingCoinGiftIds('PPPP0001', [{ uid: 'a', copper: 200 }], next)[0].saleId).not.toBe(first[0].saleId);
        clearPendingCoinGiftIds('PPPP0001', [{ uid: 'a', copper: 100 }]);
        expect(pendingCoinGiftIds('PPPP0001', [{ uid: 'a', copper: 100 }], next)[0].saleId).not.toBe(first[0].saleId);
        // gli id rispettano la forma accettata dalle regole (coin_[A-Za-z0-9-]{8,64})
        expect(first[0].saleId).toMatch(/^[A-Za-z0-9-]{8,64}$/);
    });

    it('confronto: stato sotto / in linea / sopra, e correzione per numero di giocatori', () => {
        expect(compareWithTreasureTable(10_000, 3, 4)).toMatchObject({ expectedGp: 500, status: 'under' });
        expect(compareWithTreasureTable(50_000, 3, 4).status).toBe('onTrack');
        expect(compareWithTreasureTable(90_000, 3, 4).status).toBe('over');
        expect(compareWithTreasureTable(0, 3, 5).expectedGp).toBe(500 + treasureRowForLevel(3).perExtraPcGp);
        expect(compareWithTreasureTable(0, 1, 1).expectedGp).toBe(145); // 175 − 3 × 10
    });

    it('prezzo in mo → rame', () => {
        expect(priceGpToCp(1.5)).toBe(150);
        expect(priceGpToCp(0.1)).toBe(10);
        expect(priceGpToCp(NaN)).toBe(0);
    });
});

describe('Tesoro: catalogo vero', () => {
    it('una voce per id (niente doppioni armi/equipaggiamento) e il livello vero delle armi magiche', () => {
        const catalog = treasureCatalog();
        expect(new Set(catalog.map(e => e.id)).size).toBe(catalog.length);
        const magicWeapon = getWeapons().find(w => w.level > 0 && !getGear().some(g => g.id === w.id))!;
        expect(catalog.find(e => e.id === magicWeapon.id)).toMatchObject({ kind: 'weapon', level: magicWeapon.level });
    });

    it('un oggetto con rune proprie le porta con sé come nell\'aggiunta normale (arma con rune proprie e oggetto dell\'equipaggiamento)', () => {
        const catalog = treasureCatalog();
        const weapon = getWeapons().find(w => w.baseRunes && !getGear().some(g => g.id === w.id))!;
        const entry = catalog.find(e => e.id === weapon.id)!;
        const given = catalogEntryToEquipped(entry, 1);
        expect(given.baseRunesApplied).toBe(true);
        expect(given.runes).toBeDefined();
        const gear = getGear().find(g => g.baseRunes)!;
        const gearEntry = catalog.find(e => e.id === gear.id)!;
        expect(gearEntry.gearRunes).toMatchObject(gear.baseRunes!);
        expect(catalogEntryToEquipped(gearEntry, 1).runes).toMatchObject(gear.baseRunes!);
    });
});

describe('Tesoro: ricerca bilingue nel catalogo', () => {
    const entries: TreasureCatalogEntry[] = [
        { id: 'a', name: 'Longsword', nameIt: 'Spada lunga', kind: 'weapon', level: 0, priceGp: 1, bulk: 1 },
        { id: 'b', name: 'Longbow', nameIt: 'Arco lungo', kind: 'weapon', level: 0, priceGp: 6, bulk: 2 },
        { id: 'c', name: 'Healing Potion', nameIt: 'Pozione Curativa (Minore)', kind: 'gear', level: 1, priceGp: 4, bulk: 0.1 },
    ];
    it('trova per nome inglese o italiano, senza accenti e per parti, minimo 2 caratteri', () => {
        expect(searchTreasureCatalog(entries, 'long').map(e => e.id)).toEqual(['b', 'a']);
        expect(searchTreasureCatalog(entries, 'spada').map(e => e.id)).toEqual(['a']);
        expect(searchTreasureCatalog(entries, 'pozione minore').map(e => e.id)).toEqual(['c']);
        expect(searchTreasureCatalog(entries, 'l')).toEqual([]);
        expect(searchTreasureCatalog(entries, 'zzz')).toEqual([]);
    });
});
