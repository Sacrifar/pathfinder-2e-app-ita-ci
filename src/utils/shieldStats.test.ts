import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getArmor, getShields } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getShieldStatsWithReinforcing } from '../data/shieldRunes';
import { getCatalogShieldHardnessLabel, getCatalogShieldStats, getEffectiveReinforcingRune, getShieldDisplayStats, getShieldDraftStats, getShieldSavedMaxHp } from './shieldStats';
import { reconcileShieldCurrentHp } from './customMaterials';
import { getAC, getArmorCardAcBonus, getEquippedShieldMaxHp, getRaisedShieldAcBonus } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';

const dragon = getShields().find(s => s.name === 'Dragon Shield')!;
const steel = getShields().find(s => s.name === 'Steel Shield')!;
const barrier = getShields().find(s => s.id === 'hardlight-barrier')!;

const pg = (extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 5, ...extra } as Character);
const entry = (id: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, instanceId: 'e1', name: 'x', bulk: 1, ...extra });

describe('getShieldDisplayStats: Durezza e PF max del pannello Difesa', () => {
    it('Scudo di Drago con la runa incorporata sull entry: Durezza 8, PF 84 (come "Opzioni scudo")', () => {
        const stats = getShieldDisplayStats(pg(), dragon, entry(dragon.id, { runes: { reinforcingRune: 3 } as never, baseRunesApplied: true }));
        expect(stats).toEqual({ hardness: 8, maxHp: 84, reinforcingRune: 3, brokenThreshold: 42 });
        expect(Math.floor(stats.maxHp / 2)).toBe(42);
        expect(getShieldStatsWithReinforcing(dragon.hardness, dragon.maxHp, 3)).toEqual({ hardness: 8, maxHP: 84 });
    });

    it('Scudo di Drago senza entry in inventario (equipaggiato dal catalogo): conta la runa incorporata', () => {
        expect(getShieldDisplayStats(pg(), dragon, null)).toMatchObject({ hardness: 8, maxHp: 84 });
        expect(getShieldDisplayStats(pg(), dragon, undefined)).toMatchObject({ hardness: 8, maxHp: 84 });
    });

    it('entry salvata prima della fusione (baseRunesApplied assente): la runa incorporata conta comunque', () => {
        expect(getShieldDisplayStats(pg(), dragon, entry(dragon.id))).toMatchObject({ hardness: 8, maxHp: 84 });
    });

    it('scudo comune: valori base, override manuali solo senza runa', () => {
        expect(getShieldDisplayStats(pg(), steel, entry(steel.id))).toEqual({ hardness: steel.hardness, maxHp: steel.maxHp, reinforcingRune: 0, brokenThreshold: Math.floor(steel.maxHp / 2) });
        const custom = getShieldDisplayStats(pg(), steel, entry(steel.id, { customization: { hardnessOverride: 9, maxHPOverride: 50 } }));
        expect(custom).toMatchObject({ hardness: 9, maxHp: 50 });
        const rune = getShieldDisplayStats(pg(), steel, entry(steel.id, { runes: { reinforcingRune: 1 } as never, customization: { hardnessOverride: 99, maxHPOverride: 999 } }));
        const withRune = getShieldStatsWithReinforcing(steel.hardness, steel.maxHp, 1);
        expect(rune).toMatchObject({ hardness: withRune.hardness, maxHp: withRune.maxHP });
    });

    it('Blessed Shield (Campione) usa la runa piu alta tra la concessa e quella propria', () => {
        const champion = pg({
            classId: getClassIdByName('Champion'), level: 3,
            championData: { blessingSelections: ['blessed-shield'] },
        } as Partial<Character>);
        const granted = getShieldStatsWithReinforcing(steel.hardness, steel.maxHp, 1);
        const own = getShieldDisplayStats(champion, steel, entry(steel.id));
        // runa concessa di livello 3 = minor; senza runa propria niente +1 Durezza
        expect(own).toMatchObject({ hardness: granted.hardness, maxHp: granted.maxHP, reinforcingRune: 1 });
        // lo Scudo di Drago (runa 3) supera quella concessa: vale la propria
        expect(getShieldDisplayStats(champion, dragon, null)).toMatchObject({ reinforcingRune: 3, maxHp: 84 });
    });
});

describe('Opzioni scudo: PF attuali dopo un salvataggio senza toccare la runa di rinforzo (I4)', () => {
    it('Scudo Benedetto del Campione, scudo danneggiato: i PF attuali restano quelli (non tornano al massimo)', () => {
        const champion = pg({
            classId: getClassIdByName('Champion'), level: 3,
            championData: { blessingSelections: ['blessed-shield'] },
        } as Partial<Character>);
        const saved = entry(steel.id);
        const max = getShieldDisplayStats(champion, steel, saved).maxHp;
        expect(max).toBeGreaterThan(steel.maxHp);
        const damaged = max - 14;
        // il massimo di apertura e quello della bozza (nessuna modifica) vengono dalla stessa fonte
        const newMax = getShieldDraftStats(champion, steel, saved).maxHp;
        expect(getShieldSavedMaxHp(champion, steel, saved)).toBe(newMax);
        expect(reconcileShieldCurrentHp(damaged, getShieldSavedMaxHp(champion, steel, saved), newMax)).toBe(damaged);
    });
});

describe('getEffectiveReinforcingRune', () => {
    it('entry fusa: solo la sua runa (anche se l utente l ha abbassata); non fusa: max con l incorporata', () => {
        expect(getEffectiveReinforcingRune(dragon.id, entry(dragon.id, { runes: { reinforcingRune: 1 } as never, baseRunesApplied: true }))).toBe(1);
        expect(getEffectiveReinforcingRune(dragon.id, entry(dragon.id, { runes: { reinforcingRune: 1 } as never }))).toBe(3);
        expect(getEffectiveReinforcingRune(steel.id, undefined)).toBe(0);
    });
});

describe('getEquippedShieldMaxHp: una sola fonte per il massimo PF (PG vecchi senza entry)', () => {
    const noEntry = (currentHp: number, raised: boolean): Character =>
        pg({ equippedShield: dragon.id, equipment: [], shieldState: { currentHp, raised } } as Partial<Character>);

    it('Scudo di Drago equipaggiato senza entry: massimo 84 (non 20)', () => {
        expect(getEquippedShieldMaxHp(noEntry(84, false))).toBe(84);
    });

    it('con entry fusa o non fusa il massimo e lo stesso; scudo comune invariato', () => {
        const merged = pg({ equippedShield: dragon.id, equipment: [entry(dragon.id, { runes: { reinforcingRune: 3 } as never, baseRunesApplied: true })] } as Partial<Character>);
        const legacy = pg({ equippedShield: dragon.id, equipment: [entry(dragon.id)] } as Partial<Character>);
        expect(getEquippedShieldMaxHp(merged)).toBe(84);
        expect(getEquippedShieldMaxHp(legacy)).toBe(84);
        expect(getEquippedShieldMaxHp(pg({ equippedShield: steel.id, equipment: [] } as Partial<Character>))).toBe(steel.maxHp);
        expect(getEquippedShieldMaxHp(pg())).toBe(0);
    });

    it('la soglia di rottura della CA segue il massimo reale: a 40 PF (BT 42) lo scudo alzato e rotto e non da bonus', () => {
        const penalties = calculateConditionPenalties([]);
        const lowered = getAC(noEntry(84, false), penalties);
        expect(getAC(noEntry(84, true), penalties) - lowered).toBe(dragon.acBonus || 2);
        expect(getAC(noEntry(40, true), penalties)).toBe(getAC(noEntry(40, false), penalties));
    });
});

describe('getCatalogShieldStats: dettaglio del browser equipaggiamento', () => {
    it('Scudo di Drago: Durezza 8, PF 84, SR 42 (runa incorporata inclusa, come sulla scheda)', () => {
        expect(getCatalogShieldStats(dragon)).toEqual({ hardness: 8, maxHp: 84, brokenThreshold: 42 });
        expect(getCatalogShieldStats(dragon).hardness).toBe(getShieldDisplayStats(pg(), dragon, null).hardness);
    });

    it('B144: la Durezza della riga /browse (ContentBrowser) per lo Scudo di Drago è quella della scheda, non il valore grezzo 5', () => {
        expect(dragon.hardness).toBe(5);
        expect(getCatalogShieldHardnessLabel(dragon)).toBe('8');
        expect(getCatalogShieldHardnessLabel(dragon)).toBe(String(getShieldDisplayStats(pg(), dragon, null).hardness));
        expect(getCatalogShieldHardnessLabel(steel)).toBe(String(steel.hardness));
    });

    it('scudo comune: valori base, SR meta dei PF', () => {
        expect(getCatalogShieldStats(steel)).toEqual({ hardness: steel.hardness, maxHp: steel.maxHp, brokenThreshold: Math.floor(steel.maxHp / 2) });
    });

    it('tutti gli scudi specifici con baseRunes coincidono con il valore della scheda equipaggiata (senza entry)', () => {
        const withBase = getShields().filter(s => s.baseRunes);
        expect(withBase.length).toBeGreaterThan(0);
        for (const s of withBase) {
            const catalog = getCatalogShieldStats(s);
            const sheet = getShieldDisplayStats(pg(), s, null);
            expect({ id: s.id, hardness: catalog.hardness, maxHp: catalog.maxHp }).toEqual({ id: s.id, hardness: sheet.hardness, maxHp: sheet.maxHp });
            expect(catalog.hardness).toBeGreaterThanOrEqual(s.hardness);
        }
    });
});

describe('getArmorCardAcBonus: badge CA della card armatura', () => {
    const jacket = getArmor().find(a => a.name === "Percher's Jacket")!;
    const chain = getArmor().find(a => a.name === 'Chain Mail')!;
    const wearing = (armor: typeof chain, runes?: Record<string, unknown>, extra: Partial<Character> = {}): Character =>
        pg({ equippedArmor: armor.id, equipment: [entry(armor.id, { runes: runes as never, baseRunesApplied: !!runes })], ...extra } as Partial<Character>);

    it('Giacca del Posatoio: base +2 piu potenza +1 = +3', () => {
        expect(jacket.acBonus).toBe(2);
        expect(getArmorCardAcBonus(wearing(jacket, { potencyRune: 1 }), jacket)).toBe(3);
    });

    it('armatura senza runa: solo il bonus base; con runa incisa a mano si somma', () => {
        expect(getArmorCardAcBonus(wearing(chain), chain)).toBe(chain.acBonus);
        expect(getArmorCardAcBonus(wearing(chain, { potencyRune: 2 }), chain)).toBe(chain.acBonus + 2);
    });

    it('ABP: al posto della runa conta la potenza di difesa (+1 dal livello 5)', () => {
        const abp = wearing(chain, { potencyRune: 3 }, { variantRules: { automaticBonusProgression: true } } as Partial<Character>);
        expect(getArmorCardAcBonus(abp, chain)).toBe(chain.acBonus + 1);
    });
});

describe('getRaisedShieldAcBonus', () => {
    it('Barriera di Luce Solida: +1; scudo comune: +2; nessuno scudo: +2 (default)', () => {
        const nobody = createEmptyCharacter();
        expect(getRaisedShieldAcBonus(nobody, barrier)).toBe(1);
        expect(getRaisedShieldAcBonus(nobody, steel)).toBe(2);
        expect(getRaisedShieldAcBonus(nobody, null)).toBe(2);
    });
});
