/**
 * Scudi con Durezza e PF a zero nei dati di Foundry e i valori solo nel testo (SHIELD_STAT_FIXES in errataSystem.ts). Oggi e' uno solo:
 * Worldscale Shield (Pathfinder #218: Titanbane), «(Hardness 9, HP 60, BT 30)». Portato in mano mostrava 0/0 e un Blocco con lo Scudo da 0.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { equipShieldFromInventory } from '../utils/defenseEquip';
import { getCatalogShieldStats, getShieldDisplayStats, isHeldShieldBroken } from '../utils/shieldStats';
import { getClassIdByName } from './classMetadata';
import { getShields } from './pf2e-loader';

const worldscale = () => getShields().find(s => s.name === 'Worldscale Shield')!;
const carried = (): Character => recalculateCharacter(equipShieldFromInventory({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8,
    equipment: [{ id: worldscale().id, instanceId: 'inst-worldscale', name: 'Worldscale Shield', bulk: 0.1, quantity: 1 }],
} as Character, worldscale(), 'inst-worldscale'));

describe('scudi senza Durezza e PF nei dati', () => {
    it('Worldscale Shield: Durezza 9, PF 60, soglia 30, come dice il suo testo', () => {
        expect(worldscale().rawDescription).toContain('(Hardness 9, HP 60, BT 30)');
        expect(worldscale()).toMatchObject({ hardness: 9, hp: 60, maxHp: 60 });
        expect(getCatalogShieldStats(worldscale())).toEqual({ hardness: 9, maxHp: 60, brokenThreshold: 30 });
    });

    it('in mano: 60/60, Rotto a 30 e non a 31', () => {
        const c = carried();
        expect(c.shieldState?.currentHp).toBe(60);
        expect(getShieldDisplayStats(c, worldscale(), c.equipment[0])).toMatchObject({ hardness: 9, maxHp: 60, brokenThreshold: 30 });
        const at = (currentHp: number) => isHeldShieldBroken({ ...c, shieldState: { currentHp, raised: true } } as Character);
        expect([60, 31, 30].map(at)).toEqual([false, false, true]);
    });

    it('nessuno scudo del catalogo ha Durezza o PF a zero', () => {
        expect(getShields().filter(s => !(s.hardness > 0) || !(s.maxHp > 0) || !(s.hp > 0)).map(s => s.name)).toEqual([]);
    });
});
