import { describe, it, expect } from 'vitest';
import { generateInstanceId, itemKey, matchesItemKey, isInContainer } from './equipmentInstance';

describe('equipment instance ids', () => {
    it('generates unique ids', () => {
        expect(generateInstanceId()).not.toBe(generateInstanceId());
    });
    it('distinguishes identical items', () => {
        const [a, b] = [{ id: 'torch', instanceId: generateInstanceId() }, { id: 'torch', instanceId: generateInstanceId() }];
        expect(itemKey(a)).not.toBe(itemKey(b));
        expect(matchesItemKey(a, itemKey(a))).toBe(true);
        expect(matchesItemKey(b, itemKey(a))).toBe(false);
    });
    it('falls back to id for legacy items', () => {
        expect(matchesItemKey({ id: 'rope' }, 'rope')).toBe(true);
        expect(itemKey({ id: 'rope' })).toBe('rope');
    });
    it('keeps existing instance ids and resolves containers by either key', () => {
        const c = { id: 'backpack', instanceId: 'x1' };
        expect(isInContainer({ containerId: 'x1' }, c)).toBe(true);
        expect(isInContainer({ containerId: 'backpack' }, c)).toBe(true);
        expect(isInContainer({}, c)).toBe(false);
    });
});

import { migrateCharacter } from '../types/character';

describe('migrateCharacter equipment', () => {
    it('adds distinct instanceIds to old duplicate items', () => {
        const c = migrateCharacter({ equipment: [{ id: 'torch', name: 'Torch', bulk: 0.1 }, { id: 'torch', name: 'Torch', bulk: 0.1 }, { id: 'rope', name: 'Rope', bulk: 0.1, instanceId: 'keep' }] });
        const [a, b, r] = c.equipment;
        expect(a.instanceId).toBeTruthy();
        expect(a.instanceId).not.toBe(b.instanceId);
        expect(r.instanceId).toBe('keep');
        expect(migrateCharacter(c).equipment[0].instanceId).toBe(a.instanceId);
    });
});
