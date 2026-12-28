import { describe, it, expect } from 'vitest';
import { getFeats, getSpells } from './pf2e-loader';
import { ARCHETYPE_INNATE_SPELL_SOURCES } from './innateSpellSourcesArchetype';
import { ANCESTRY_INNATE_SPELL_SOURCES } from './innateSpellSourcesAncestry';
import { INNATE_SPELL_SOURCES, frequencyToDailyUses, getFrequencyText, getInnateSpellsFromSource } from './innateSpellSources';

const feats = new Map(getFeats().map(f => [f.rawId || f.id, f]));
const spells = new Map(getSpells().map(s => [s.id, s.name]));

describe('ARCHETYPE_INNATE_SPELL_SOURCES', () => {
    it('is merged into INNATE_SPELL_SOURCES and every key is a real feat with real spells', () => {
        for (const [key, src] of Object.entries(ARCHETYPE_INNATE_SPELL_SOURCES)) {
            expect(INNATE_SPELL_SOURCES[key]).toBe(src);
            expect(src.id).toBe(key);
            expect(feats.has(key), `${src.name} (${key})`).toBe(true);
            expect(feats.get(key)!.name).toBe(src.name);
            for (const g of src.spells as { spellId: string }[]) expect(spells.has(g.spellId), `${src.name}: ${g.spellId}`).toBe(true);
        }
    });

    it('spot checks', () => {
        const grants = (id: string) => (INNATE_SPELL_SOURCES[id].spells as { spellId: string; frequency: string; tradition: string }[])
            .map(g => `${spells.get(g.spellId)}|${g.frequency}|${g.tradition}`);
        expect(grants('NzxKWwem1M4RmO7W')).toEqual(['Divine Lance|at-will|divine', 'Fear|once-per-day|divine', 'Spiritual Armament|once-per-day|divine']); // Infernal Magic
        expect(grants('hh0e2aeFjQOwu51T')).toEqual(['Suggestion|once-per-day|occult']); // Lion's Magic
        expect(grants('AuIE19F9rY3YvXf6')).toEqual(['Detect Magic|at-will|occult', 'Guidance|at-will|occult', 'Read Aura|at-will|occult']); // Magical Scholastics
        expect(grants('LQ5YW01UD9hGKk0l')).toEqual(['Harm|once-per-day|divine']); // Corpse Tender's Font
    });
});

describe('twice/three per day frequencies', () => {
    it('map to uses and labels', () => {
        expect(frequencyToDailyUses('twice-per-day')).toBe(2);
        expect(frequencyToDailyUses('three-per-day')).toBe(3);
        expect(frequencyToDailyUses('twice-per-week')).toBe(2);
        expect(getFrequencyText('twice-per-day')).toBe('2/day');
        expect(getFrequencyText('three-per-day')).toBe('3/day');
        expect(getFrequencyText('twice-per-week')).toBe('2/week');
    });

    it('previously skipped ancestry feats are registered with 2 or 3 uses', () => {
        const uses = (name: string) => (Object.values(ANCESTRY_INNATE_SPELL_SOURCES).find(s => s.name === name)!.spells as { frequency: Parameters<typeof frequencyToDailyUses>[0] }[])
            .map(g => frequencyToDailyUses(g.frequency));
        expect(uses('Kodama Call')).toEqual([2]);
        expect(uses('Shaitan Skin')).toEqual([3]);
        expect(uses('Janni Hospitality')).toEqual([1, 2]);
    });
});

describe('Greater Magical Scholastics: Veil of Privacy heightens to half level rounded up', () => {
    it.each([[9, 5], [10, 5], [11, 6], [12, 6], [13, 7], [16, 8], [17, 9], [19, 10], [20, 10]])('level %i -> rank %i', (level, rank) => {
        const veil = getInnateSpellsFromSource('ErKwliHplziJY2BW', 'feat', undefined, { level } as never).find(s => spells.get(s.spellId) === 'Veil of Privacy')!;
        expect(veil.heightenedRank).toBe(rank);
    });
});
