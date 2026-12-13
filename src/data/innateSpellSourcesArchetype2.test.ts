import { describe, it, expect } from 'vitest';
import { getFeats, getSpells } from './pf2e-loader';
import { ARCHETYPE_INNATE_SPELL_SOURCES_E2 } from './innateSpellSourcesArchetype2';
import { INNATE_SPELL_SOURCES, getInnateSpellsFromSource, getAllInnateSpellsForCharacter } from './innateSpellSources';

const feats = new Map(getFeats().map(f => [f.rawId || f.id, f]));
const spells = new Map(getSpells().map(s => [s.id, s]));

describe('ARCHETYPE_INNATE_SPELL_SOURCES_E2 (B9)', () => {
    it('ogni voce e un talento archetipo reale con incantesimi reali, ed e unita al registro', () => {
        const entries = Object.entries(ARCHETYPE_INNATE_SPELL_SOURCES_E2);
        expect(entries.length).toBeGreaterThan(35);
        for (const [key, src] of entries) {
            expect(INNATE_SPELL_SOURCES[key]).toBe(src);
            expect(src.id).toBe(key);
            const feat = feats.get(key);
            expect(feat, `${src.name} (${key})`).toBeDefined();
            expect(feat!.name).toBe(src.name);
            expect(feat!.traits).toContain('archetype');
            const ids = [
                ...(Array.isArray(src.spells) ? src.spells.map(g => g.spellId) : []),
                ...(src.spellSelection?.filter?.spellIds ?? []),
                ...(src.spellSelections ?? []).flatMap(s => s.filter.spellIds ?? []),
            ];
            for (const id of ids) expect(spells.has(id), `${src.name}: ${id}`).toBe(true);
        }
    });

    it('i nomi degli incantesimi corrispondono (controllo a campione)', () => {
        const names = (id: string) => (INNATE_SPELL_SOURCES[id].spells as { spellId: string }[]).map(g => spells.get(g.spellId)!.name);
        expect(names('J1MURfqf0kbxrKG9')).toEqual(['Light']); // Warding Light
        expect(names('bO5ULM0yxTZVydtn')).toEqual(['Breath of Life']);
        expect(names('1F4FD5OdDCEyiEvk')).toEqual(['Deafness', 'Silence']);
        expect(names('chmQgMamyaZX90Tc')).toEqual(['Guidance', 'Message', 'Sigil']);
    });

    it('Stonebound Magic: le concessioni arrivano ai livelli 6 / 8 / 10 / 12', () => {
        const at = (level: number) => getInnateSpellsFromSource('1dfr22286eUdl0D4', 'feat', undefined, { level }).map(s => spells.get(s.spellId)!.name);
        expect(at(6)).toEqual(['Scatter Scree']);
        expect(at(8)).toEqual(['Scatter Scree', 'One with Stone']);
        expect(at(12)).toEqual(['Scatter Scree', 'One with Stone', 'Shape Stone', 'Wall of Stone']);
    });

    it('Manipulative Charm: Charm aumenta di un grado a 5 e ogni 2 livelli (9 a 19)', () => {
        const rank = (level: number) => getInnateSpellsFromSource('lkLwEfc3ZhLJSkVr', 'feat', undefined, { level })[0].heightenedRank;
        expect([4, 5, 6, 7, 9, 15, 19, 20].map(rank)).toEqual([1, 2, 2, 3, 4, 7, 9, 9]);
    });

    it('Call Ursine Ally / Dominating Gaze: gradi per livello', () => {
        const rank = (id: string, level: number) => getInnateSpellsFromSource(id, 'feat', undefined, { level })[0].heightenedRank;
        expect([8, 10, 12, 14].map(l => rank('kYYB7ziQZjlgQWWu', l))).toEqual([3, 4, 5, 6]);
        expect([16, 18, 20].map(l => rank('yqIorA6QGWmbKoOz', l))).toEqual([7, 8, 9]);
    });

    it('un personaggio con il talento ottiene l\'incantesimo, e sopra il livello no (invariante builder)', () => {
        const ch = { level: 12, feats: [{ featId: 'XXOc3MxbkEBMgFeT', level: 16 }, { featId: 'oyIswzxeih08b4rA', level: 12 }] };
        const names = getAllInnateSpellsForCharacter(ch).map(s => spells.get(s.spellId)!.name);
        expect(names).toEqual(['Banishment']);
        expect(getAllInnateSpellsForCharacter({ ...ch, level: 16 }).map(s => spells.get(s.spellId)!.name)).toEqual(['Ethereal Jaunt', 'Banishment']);
    });

    // «one of these curses once per day», chosen when casting: the three rows share one use
    it('Words of Unraveling: le tre maledizioni, un uso al giorno in comune, occulte', () => {
        expect(INNATE_SPELL_SOURCES['JgidFws6bOoGQcti'].sharedUse).toBe(true);
        const got = getInnateSpellsFromSource('JgidFws6bOoGQcti', 'feat');
        expect(got.map(s => [s.maxUses, s.tradition, s.usesGroup])).toEqual(Array(3).fill([1, 'occult', 'JgidFws6bOoGQcti']));
    });

    it('Deific Power: una selezione per grado', () => {
        const sel = (id: string) => INNATE_SPELL_SOURCES[id].spellSelections!.map(s => `${s.key}:${s.filter.rank}`);
        expect(sel('TUeIJ8TVGxIyd8dr')).toEqual(['cantrip:0', 'rank1:1']);
        expect(sel('ol8PwEDWmkl5zdOy')).toEqual(['rank6:6', 'rank7:7', 'rank8:8']);
        const got = getInnateSpellsFromSource('SHhuzlK4VkOMlZBh', 'feat', { rank2: 'Fr58LDSrbndgld9n', rank3: 'DyiD239dNS7RIxZE' });
        expect(got.map(s => s.tradition)).toEqual(['divine', 'divine']);
    });

    it('Reclaimant Plea: il grado sale a 14 e 16', () => {
        const rank = (level: number) => getInnateSpellsFromSource('qmORiUubF2CVgIva', 'feat', { spell1: 'b5sGjGlBf58f8jn0' }, { level })[0].heightenedRank;
        expect([12, 14, 16].map(rank)).toEqual([4, 5, 6]);
    });
});
