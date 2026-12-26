import { describe, expect, it } from 'vitest';
import type { EquippedItem } from '../types';
import { buildArmorOptionsItem, type ArmorOptionsForm } from './armorOptionsItem';

const form = (extra: Partial<ArmorOptionsForm> = {}): ArmorOptionsForm => ({ potencyRune: 0, propertyRunes: [], ...extra });
const item = (extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: 'chain-mail', name: 'Chain Mail', bulk: 2, ...extra }) as EquippedItem;

describe('buildArmorOptionsItem', () => {
    it('older saves without bulkOverride keep the bulk they already have', () => {
        expect(buildArmorOptionsItem(item({ bulk: 3 }), { bulk: 2 }, form()).bulk).toBe(3);
    });
    it('a manual bulk override wins and is stored in the customization', () => {
        const saved = buildArmorOptionsItem(item(), { bulk: 2 }, form({ bulkOverride: 0.1 }));
        expect(saved.bulk).toBe(0.1);
        expect((saved.customization as { bulkOverride?: number }).bulkOverride).toBe(0.1);
    });
    it('removing the override brings back the armor bulk', () => {
        const withOverride = item({ bulk: 0.1, customization: { bulkOverride: 0.1 } });
        const saved = buildArmorOptionsItem(withOverride, { bulk: 2 }, form());
        expect(saved.bulk).toBe(2);
        expect((saved.customization as { bulkOverride?: number }).bulkOverride).toBeUndefined();
    });
    it('stores material, runes and overrides', () => {
        const saved = buildArmorOptionsItem(item(), { bulk: 2 }, form({ potencyRune: 1, material: 'mithral', dexCapOverride: 3, bonusAC: 1, customName: '' }));
        expect(saved.runes).toEqual({ potencyRune: 1, resilientRune: undefined, propertyRunes: undefined });
        expect(saved.customization).toMatchObject({ material: 'mithral', dexCapOverride: 3, bonusAC: 1, customName: undefined });
    });
});
