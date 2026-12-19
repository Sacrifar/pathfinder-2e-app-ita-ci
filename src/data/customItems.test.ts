import { describe, it, expect } from 'vitest';
import { getGear } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { getContentNameIt, getContentDescriptionIt } from './translations';

describe('custom items', () => {
    it('loads the legacy Bandolier from src/data/custom-items', async () => {
        await loadContentTranslations();
        const item = getGear().find(g => g.name === 'Bandolier');
        expect(item).toBeDefined();
        expect(item?.level).toBe(0);
        expect(item?.priceGp).toBeCloseTo(0.1);
        expect(item?.category).toBe('backpack');
        expect(item?.bulk).toBe(0.1);
        expect(item?.capacity).toBeCloseTo(0.8);
        expect(getContentNameIt('equipment', 'Bandolier')).toBe('Bandoliera');
        expect(getContentDescriptionIt('equipment', item!.id, 'Bandolier')).toContain('bandoliera');
    });
});
