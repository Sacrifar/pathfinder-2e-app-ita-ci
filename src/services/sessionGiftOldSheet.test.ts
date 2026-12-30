/**
 * Un dono della sessione arriva anche a una scheda salvata tempo fa e non ancora aperta (la coda è montata su ogni pagina): la scheda che ne esce
 * deve essere quella che si avrebbe aprendola, coi PF e gli scudi di prima. Il ricalcolo qui è quello vero (sessionGiftDelivery.test.ts lo finge).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getConditions, getFeats, getShields } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getEquippedShieldEntry } from '../utils/equippedDefense';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { getShieldDisplayStats } from '../utils/shieldStats';
import { receiveSessionGift } from './sessionGiftDelivery';

const json = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

describe('dono della sessione su una scheda vecchia non ancora aperta', () => {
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

    const coins = (stored: Character) => {
        upsertCharacter(json(stored), { immediate: true });
        return receiveSessionGift(stored.id, { id: 'monete', copper: 100, fromName: 'GM' })!;
    };

    it.each(['Svetocher', 'Sanguine Tenacity'])('massimo a mano 152, %s, Risucchiato 2: i PF sono quelli dell\'apertura, non curati', name => {
        const feat = getFeats().find(f => f.name === name)!;
        const sheet = recalculateCharacter({
            ...createEmptyCharacter(), id: 'pg', classId: getClassIdByName('Fighter')!, level: 12,
            feats: [{ featId: feat.rawId, source: 'class', level: 1, slotType: 'class' }],
            conditions: [{ id: getConditions().find(c => c.name === 'Drained')!.id, value: 2 }],
        } as unknown as Character);
        for (const current of [128, 98]) for (const paid of [{ drainedValue: 2 }, {}]) {
            const stored = { ...json(sheet), hitPoints: { current, max: 128, temporary: 0, maxOverride: 152, ...paid } } as Character;
            const hp = (c: Character) => `${c.hitPoints.current}/${c.hitPoints.max}`;
            const received = coins(stored);
            expect(hp(received), JSON.stringify(paid)).toBe(`${current}/140`);
            expect(hp(received)).toBe(hp(prepareStoredCharacter(json(stored))));
            expect(hp(prepareStoredCharacter(json(received)))).toBe(`${current}/140`);
            expect(received.currency.gp).toBe(sheet.currency.gp + 1);
            _resetCharacterStorageForTests();
        }
    });

    it.each([
        ['Steel Shield', false, 3, 3, 20], ['Steel Shield', false, 20, 20, 20],
        ['Worldscale Shield', false, 0, 0, 60], ['Forge Warden', false, 40, 40, 72], ['Forge Warden', false, 72, 72, 72],
        ['Forge Warden', true, 40, 72, 72], ['Forge Warden', true, 31, 31, 72], ['Vambrace of Gorum', true, 128, 160, 160],
    ] as const)('in dono uno scudo uguale a quello in mano senza voce (%s, scheda vecchia: %s, %i PF): non prende il suo posto', (name, old, saved, now, max) => {
        const shield = getShields().find(s => s.name === name)!;
        const stored = {
            ...createEmptyCharacter(), id: 'pg', classId: getClassIdByName('Fighter')!, level: 5, equippedShield: shield.id,
            shieldState: { currentHp: saved, raised: false, ...(old ? {} : { statsCorrected: true }) },
        } as unknown as Character;
        upsertCharacter(json(stored), { immediate: true });
        // La copia ricevuta è più malconcia e ha un massimo suo
        const item = { id: shield.id, instanceId: 'del GM', name, bulk: 1, quantity: 1, baseRunesApplied: true, shieldStatsCorrected: true, customization: { maxHPOverride: 49, currentHP: 7 } };
        const received = receiveSessionGift('pg', { id: 'scudo', item: item as unknown as EquippedItem, fromName: 'GM' })!;
        const held = getEquippedShieldEntry(received);
        expect(received.equipment).toHaveLength(2);
        expect(`${received.shieldState?.currentHp}/${getShieldDisplayStats(received, shield, held).maxHp}`).toBe(`${now}/${max}`);
        expect((received.equipment.find(e => e !== held)!.customization as { currentHP?: number }).currentHP).toBe(7);
        expect(prepareStoredCharacter(json(received)).shieldState?.currentHp).toBe(now);
    });

    it('scudo coi numeri corretti: intero resta intero (Forge Warden 40/40 -> 72/72), danneggiato tiene i suoi PF', () => {
        const forge = getShields().find(s => s.name === 'Forge Warden')!;
        for (const [saved, now] of [[40, 72], [31, 31]]) {
            const stored = {
                ...createEmptyCharacter(), id: 'pg', classId: getClassIdByName('Fighter')!, level: 5, equippedShield: forge.id, equippedShieldInstanceId: 'forge',
                equipment: [{ id: forge.id, instanceId: 'forge', name: forge.name, bulk: 1 }], shieldState: { currentHp: saved, raised: false },
            } as unknown as Character;
            expect(coins(stored).shieldState?.currentHp).toBe(now);
            _resetCharacterStorageForTests();
        }
    });
});
