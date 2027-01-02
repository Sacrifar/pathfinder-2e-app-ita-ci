import { describe, it, expect } from 'vitest';
import { getFeats, getSpells } from './pf2e-loader';
import { getInnateSpellsFromSource, INNATE_SPELL_SOURCES } from './innateSpellSources';
import { filterSpellsByConfig } from './innateSpellSources';

describe('Rogue Minor Magic', () => {
    it('is registered on the real feat', () => {
        const feat = getFeats().find(f => f.rawId === 'FrlhErsjR6fEn6kX');
        expect(feat?.name).toBe('Minor Magic');
        expect(INNATE_SPELL_SOURCES['FrlhErsjR6fEn6kX']).toBeDefined();
    });

    it('grants two at-will cantrips in the chosen tradition', () => {
        const cantrips = getSpells().filter(s => s.traditions.includes('occult') && s.rank === 0 && s.rarity === 'common').slice(0, 2);
        expect(cantrips).toHaveLength(2);
        const s = getInnateSpellsFromSource('FrlhErsjR6fEn6kX', 'feat',
            { cantrip1: cantrips[0].id, cantrip2: cantrips[1].id }, { level: 2, choiceMap: { tradition: 'occult' } });
        expect(s).toHaveLength(2);
        expect(s[0]).toMatchObject({ spellId: cantrips[0].id, maxUses: 999, tradition: 'occult' });
        expect(s[1]).toMatchObject({ spellId: cantrips[1].id, maxUses: 999, tradition: 'occult' });
    });

    it('the picker offers only common cantrips', () => {
        const cfg = INNATE_SPELL_SOURCES['FrlhErsjR6fEn6kX'].spellSelections![0].filter;
        const ids = filterSpellsByConfig(getSpells(), cfg);
        expect(ids.length).toBeGreaterThan(10);
        const byId = new Map(getSpells().map(s => [s.id, s]));
        expect(ids.every(id => byId.get(id)!.rank === 0 && byId.get(id)!.rarity === 'common')).toBe(true);
    });
});
