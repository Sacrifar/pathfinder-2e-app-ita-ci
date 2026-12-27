/**
 * Partite casuali sui PF degli scudi: schede salvate prima e dopo la correzione dei loro numeri (SHIELD_STAT_FIXES), con le mosse della scheda (danno,
 * Ripara, «-» dell'inventario, Riponi, Riprendi, Compra, runa e massimo a mano da «Opzioni scudo», doni di monete e di scudi, riapertura).
 * Due regole: uno scudo intero resta intero, un danno non si cura da solo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import type { ReinforcingRune } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getShields } from '../data/pf2e-loader';
import { getShieldStatsWithReinforcing } from '../data/shieldRunes';
import { receiveSessionGift } from '../services/sessionGiftDelivery';
import { _resetCharacterStorageForTests, upsertCharacter } from './characterStorage';
import { prepareCharacterUpdate } from './characterUpdate';
import { reconcileShieldCurrentHp } from './customMaterials';
import { equipShieldFromInventory, keepEquippedDefenseItem, shieldStateWithSavedHp, withoutEquipmentEntry } from './defenseEquip';
import { getEquippedShieldEntry } from './equippedDefense';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import type { SessionGift } from './sessionGift';
import { buyDefenseCopy } from './sheetCharacterActions';
import { getShieldDisplayStats } from './shieldStats';
import { upsertEquipmentItem } from './upsertEquipmentItem';

const json = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

/** Numeri dei dati prima della correzione; Steel Shield e Dragon Shield non sono mai cambiati */
const BEFORE: Record<string, { hp: number; rune: number }> = {
    'Worldscale Shield': { hp: 0, rune: 0 },
    'Forge Warden': { hp: 40, rune: 0 },
    'Vambrace of Gorum': { hp: 20, rune: 6 },
    'Steel Shield': { hp: 20, rune: 0 },
    'Dragon Shield': { hp: 20, rune: 3 },
};
const NAMES = Object.keys(BEFORE);
const shieldOf = (idOrName: string) => getShields().find(s => s.id === idOrName || s.name === idOrName)!;
const grantedRune = (level: number) => [7, 10, 13, 16, 19].filter(l => level >= l).length + 1;

type Hp = 'intero' | number;
/** Atteso per ogni copia (instanceId), e per lo scudo in mano senza voce */
const NO_ENTRY = 'in mano, senza voce';

function mulberry32(seed: number) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function play(seed: number, moves: number) {
    const random = mulberry32(seed);
    const pick = <T,>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
    const int = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
    const trace: string[] = [];
    const expected = new Map<string, Hp>();
    const champion = random() < 0.35;
    const level = champion ? pick([3, 7, 10, 13, 16, 20]) : 10;
    let count = 0;

    /** Una copia come la salvava l'app prima della correzione: nessun segno, PF contati sul massimo di allora */
    const oldCopy = (name: string, held: boolean): { entry: EquippedItem; hp: number; state: Hp } => {
        const shield = shieldOf(name);
        const before = BEFORE[name];
        const own = pick([undefined, undefined, 1, 4, 6]) as ReinforcingRune | undefined;
        const chosen = before.rune > 0; // con una runa nei dati la voce era già fusa: vale quella della voce, anche tolta o abbassata
        const rune = chosen ? pick([before.rune, before.rune, own]) as ReinforcingRune | undefined : own;
        const override = !rune && random() < 0.3 ? int(10, 100) : undefined;
        const best = Math.max(rune ?? 0, champion ? grantedRune(level) : 0);
        const max = best ? getShieldStatsWithReinforcing(5, before.hp, best as ReinforcingRune).maxHP : override ?? before.hp;
        const whole = max === 0 || random() < 0.5;
        const hp = whole ? max : int(0, max - 1);
        const entry = {
            id: shield.id, instanceId: `copia-${++count}`, name, bulk: 1, quantity: 1, invested: false, worn: false,
            ...(rune || chosen ? { runes: rune ? { reinforcingRune: rune } : {} } : {}),
            ...(chosen ? { baseRunesApplied: true } : {}),
            ...(override || !held ? { customization: { ...(override ? { maxHPOverride: override } : {}), ...(held ? {} : { currentHP: hp }) } } : {}),
        } as unknown as EquippedItem;
        return { entry, hp, state: whole ? 'intero' : hp };
    };
    const maxOf = (c: Character, entry: EquippedItem | undefined, id = c.equippedShield!) => getShieldDisplayStats(c, shieldOf(id), entry).maxHp;
    const heldMax = (c: Character) => maxOf(c, getEquippedShieldEntry(c));
    const heldKey = (c: Character) => getEquippedShieldEntry(c)?.instanceId ?? NO_ENTRY;
    /** Una scheda vecchia si apre coi numeri nuovi: uno danneggiato tiene i suoi PF, sotto il massimo nuovo */
    const afterFix = (c: Character, entry: EquippedItem | undefined, id: string, state: Hp): Hp => {
        if (state === 'intero' || !['Worldscale Shield', 'Forge Warden', 'Vambrace of Gorum'].includes(shieldOf(id).name)) return state;
        return Math.min(state, maxOf(c, entry, id) - 1);
    };
    /** Con un massimo nuovo (runa, massimo a mano) l'app tiene i PF; quello che arriva al massimo da lì in poi conta come intero */
    const onNewMax = (state: Hp, max: number): Hp => (state === 'intero' || state >= max ? 'intero' : state);

    const check = (c: Character) => {
        const where = `seme ${seed}, livello ${level}${champion ? ', Campione' : ''}\n${trace.join('\n')}`;
        if (c.equippedShield) {
            const state = expected.get(heldKey(c));
            const max = heldMax(c);
            expect(`${shieldOf(c.equippedShield).name} ${c.shieldState?.currentHp}/${max}`, where)
                .toBe(`${shieldOf(c.equippedShield).name} ${state === 'intero' ? max : state}/${max}`);
        }
        for (const entry of c.equipment) {
            if (entry === getEquippedShieldEntry(c)) continue;
            const state = expected.get(entry.instanceId!);
            const saved = (entry.customization as { currentHP?: number } | undefined)?.currentHP;
            if (typeof state === 'number') expect(`${entry.name} nello zaino: ${saved}`, where).toBe(`${entry.name} nello zaino: ${state}`);
        }
    };
    const stow = (c: Character) => ({
        ...keepEquippedDefenseItem(c, 'shield'), equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined,
    }) as Character;
    /** Lo scudo in mano senza voce che esce dallo slot ne riceve una: l'atteso la segue */
    const follow = (c: Character) => {
        if (!expected.has(NO_ENTRY) || (c.equippedShield && heldKey(c) === NO_ENTRY)) return;
        const born = c.equipment.find(e => !expected.has(e.instanceId!));
        if (!born) throw new Error(`Seme ${seed}: lo scudo in mano senza voce è sparito\n${trace.join('\n')}`);
        expected.set(born.instanceId!, expected.get(NO_ENTRY)!);
        expected.delete(NO_ENTRY);
    };

    // La scheda di partenza: uno scudo in mano (con o senza voce) e uno nello zaino, vecchi o presi adesso
    const isOld = random() < 0.6;
    trace.push(isOld ? 'scheda vecchia' : 'scheda nuova');
    const base = prepareCharacterUpdate({
        ...createEmptyCharacter(), id: 'pg', classId: getClassIdByName(champion ? 'Champion' : 'Fighter')!, level,
        ...(champion ? { championData: { blessingSelections: ['blessed-shield'] } } : {}),
    } as unknown as Character);
    let c = base;
    const [first, second] = [pick(NAMES), pick(NAMES)];
    if (isOld) {
        const held = oldCopy(first, true);
        const bag = oldCopy(second, false);
        const withEntry = random() < 0.8 || !!held.entry.runes || !!held.entry.customization || first === second;
        c = { ...json(base), equipment: withEntry ? [held.entry, bag.entry] : [bag.entry], equippedShield: held.entry.id,
            ...(withEntry ? { equippedShieldInstanceId: held.entry.instanceId } : {}), shieldState: { currentHp: held.hp, raised: false } } as Character;
        trace.push(`in mano ${first} ${held.hp} (${held.state}) ${withEntry ? JSON.stringify(held.entry.runes ?? held.entry.customization ?? {}) : 'senza voce'}; nello zaino ${second} ${JSON.stringify(bag.entry.runes ?? {})} ${JSON.stringify(bag.entry.customization)} (${bag.state})`);
        const asEntry = withEntry ? held.entry : undefined;
        const opened = prepareStoredCharacter(json(c));
        const nowOf = (key: string) => opened.equipment.find(e => e.instanceId === key);
        expected.set(withEntry ? held.entry.instanceId! : NO_ENTRY, afterFix(opened, asEntry && nowOf(held.entry.instanceId!), held.entry.id, held.state));
        expected.set(bag.entry.instanceId!, afterFix(opened, nowOf(bag.entry.instanceId!), bag.entry.id, bag.state));
        if (random() < 0.7) { trace.push('apre'); c = opened; } else { trace.push('riceve monete senza aprirla'); c = gift(c, { id: 'prima', copper: 10, fromName: 'GM' }); }
    } else {
        for (const name of [second, first]) {
            const bought = buyDefenseCopy(c, shieldOf(name), 'shield', false)!;
            c = prepareCharacterUpdate(equipShieldFromInventory(bought.character, shieldOf(name), bought.entryKey));
            expected.set(c.equippedShieldInstanceId!, 'intero');
        }
        trace.push(`in mano ${first}, nello zaino ${second}`);
    }
    check(c);

    function gift(target: Character, what: SessionGift): Character {
        _resetCharacterStorageForTests();
        upsertCharacter(json(target), { immediate: true });
        return json(receiveSessionGift(target.id, what)!);
    }

    const actions: Record<string, () => Character | null> = {
        danno: () => {
            if (!c.equippedShield) return null;
            const lost = pick([1, 1, 5, 20, 200]);
            const hp = Math.max(0, c.shieldState!.currentHp - lost);
            trace.push(`danno ${lost}`);
            expected.set(heldKey(c), hp);
            return { ...c, shieldState: { ...c.shieldState!, currentHp: hp } };
        },
        ripara: () => {
            if (!c.equippedShield) return null;
            const max = heldMax(c);
            const hp = Math.min(max, c.shieldState!.currentHp + pick([1, 5, 200]));
            trace.push(`ripara fino a ${hp}`);
            expected.set(heldKey(c), hp >= max ? 'intero' : hp);
            return { ...c, shieldState: { ...c.shieldState!, currentHp: hp } };
        },
        riponi: () => {
            if (!c.equippedShield) return null;
            trace.push('riponi');
            return stow(c);
        },
        riprendi: () => {
            const entry = pick(c.equipment);
            if (!entry || entry === getEquippedShieldEntry(c)) return null;
            trace.push(`prende ${entry.instanceId} ${entry.name}`);
            const next = equipShieldFromInventory(c, shieldOf(entry.id), entry.instanceId);
            expected.set(entry.instanceId!, onNewMax(expected.get(entry.instanceId!)!, heldMax(next)));
            return next;
        },
        meno: () => {
            const entry = pick(c.equipment);
            if (!entry) return null;
            const held = c.equippedShield && getEquippedShieldEntry(c) === entry;
            trace.push(`«-» su ${entry.instanceId} ${entry.name}${held ? ' (in mano)' : ''}`);
            const next = withoutEquipmentEntry(c, entry.instanceId!);
            const state = expected.get(entry.instanceId!)!;
            expected.delete(entry.instanceId!);
            // Un'altra copia uguale prende il posto coi suoi PF; senza, lo scudo resta in mano coi suoi
            if (held && !getEquippedShieldEntry(next)) expected.set(NO_ENTRY, onNewMax(state, heldMax(next)));
            return next;
        },
        compra: () => {
            const name = pick(NAMES);
            trace.push(`compra ${name}`);
            const bought = buyDefenseCopy(c, shieldOf(name), 'shield', false)!;
            follow({ ...bought.character, equippedShield: undefined, equipment: bought.character.equipment.slice(0, -1) } as Character);
            expected.set(bought.entryKey, 'intero');
            return equipShieldFromInventory(bought.character, shieldOf(name), bought.entryKey);
        },
        opzioni: () => {
            if (!c.equippedShield) return null;
            // Quello che fanno ShieldOptionsModal e handleSaveShieldOptions
            const shield = shieldOf(c.equippedShield);
            const key = heldKey(c);
            const entry = getEquippedShieldEntry(keepEquippedDefenseItem(c, 'shield'))!;
            const rune = pick([undefined, 1, 3, 4, 6]) as ReinforcingRune | undefined;
            const maxHPOverride = rune ? undefined : pick([undefined, 10, 52, 100]);
            trace.push(`opzioni: runa ${rune ?? 'nessuna'}, massimo a mano ${maxHPOverride ?? 'no'}`);
            const draft = { ...entry, runes: { reinforcingRune: rune }, customization: { ...entry.customization, maxHPOverride } } as EquippedItem;
            const max = getShieldDisplayStats(c, shield, draft).maxHp;
            const currentHP = reconcileShieldCurrentHp(c.shieldState!.currentHp, getShieldDisplayStats(c, shield, entry).maxHp, max);
            const saved = { ...draft, customization: { ...draft.customization, currentHP } } as EquippedItem;
            const state = onNewMax(expected.get(key)!, max);
            expected.delete(key);
            expected.set(entry.instanceId!, state);
            return { ...c, equipment: upsertEquipmentItem(c.equipment, saved), shieldState: shieldStateWithSavedHp(c.shieldState, saved.customization as never) };
        },
        'dono di monete': () => {
            trace.push('riceve monete');
            return gift(c, { id: `monete-${trace.length}`, copper: 10, fromName: 'GM' });
        },
        'dono di uno scudo': () => {
            if (champion) return null;
            const name = pick(NAMES);
            const { entry, state } = oldCopy(name, false);
            const old = random() < 0.5;
            // La copia di una scheda nuova porta il suo segno: la prende da uno scudo già in questa
            const mine = c.equipment.find(e => e !== getEquippedShieldEntry(c));
            if (!old && !mine) return null;
            const item = old ? entry : json(mine!);
            trace.push(`riceve ${item.name} ${JSON.stringify(item.runes ?? {})} ${JSON.stringify(item.customization ?? {})} ${old ? `da una scheda vecchia (${state})` : 'da una nuova'}`);
            const next = gift(c, { id: `scudo-${trace.length}`, item, fromName: 'GM' });
            const received = next.equipment[next.equipment.length - 1];
            expected.set(received.instanceId!, old ? afterFix(next, received, item.id, state) : expected.get(mine!.instanceId!)!);
            return next;
        },
        riapre: () => {
            const times = int(1, 2);
            trace.push(`riapre ${times}`);
            for (let i = 0; i < times; i++) c = prepareStoredCharacter(json(c));
            return c;
        },
    };
    for (let i = 0; i < moves; i++) {
        const next = actions[pick(Object.keys(actions))]();
        if (!next) continue;
        follow(next);
        c = json(prepareCharacterUpdate(json(next)));
        check(c);
    }
}

describe('PF degli scudi: partite casuali', () => {
    beforeEach(() => {
        _resetCharacterStorageForTests();
        const data = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => data.get(key) ?? null,
            setItem: (key: string, value: string) => { data.set(key, value); },
            removeItem: (key: string) => { data.delete(key); },
        });
        vi.stubGlobal('window', { addEventListener: vi.fn(), dispatchEvent: vi.fn() });
        vi.stubGlobal('document', { addEventListener: vi.fn() });
        vi.stubGlobal('CustomEvent', class extends Event {});
    });
    afterEach(() => {
        _resetCharacterStorageForTests();
        vi.unstubAllGlobals();
    });

    it.each(Array.from({ length: 10 }, (_, i) => i))('uno scudo intero resta intero e un danno non si cura da solo, gruppo %i', group => {
        for (let game = 0; game < 12; game++) play(group * 1000 + game, 16);
    }, 120_000);
});
