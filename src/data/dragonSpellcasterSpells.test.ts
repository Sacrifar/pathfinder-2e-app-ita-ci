// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import summon from './i18n/creatures-summon.json';
import { DRAGON_SPELLCASTERS, dragonSpellSlugs } from './dragonSpellcasterSpells';
import { getSpellBySlug } from '../utils/spellSlug';

/*
 * La tabella del Dracomancer ricalcolata dalle schede dei draghi incantatori e dalla tabella del Draconic Benefactor: un
 * aggiornamento dei dati che cambia una lista, una tradizione o aggiunge un drago la fa diventare rossa.
 */
const PF = path.resolve(__dirname, 'pf2e');
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
    .flatMap(e => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = ['lost-omens-bestiary/draconic-codex', 'pathfinder-monster-core', 'pathfinder-monster-core-2']
    .flatMap(d => walk(path.join(PF, d))).filter(f => /dragon.*spellcaster.*\.json$/.test(f));
const benefactor = JSON.parse(readFileSync(path.join(PF, 'ancestry-features/kobold/draconic-benefactor.json'), 'utf8')) as
    { system: { rules: { key: string; choices?: { value: { dragon: string; tradition: string } }[] }[] } };
const types = benefactor.system.rules.find(r => r.key === 'ChoiceSet')!.choices!.map(c => c.value);

interface CreatureItem {
    _id: string; type: string; name: string;
    system: { slug?: string; level?: { value: number }; location?: { value?: string; heightenedLevel?: number }; traits?: { value: string[] }; ritual?: unknown; prepared?: { value: string } };
}
const slugOf = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

describe('incantesimi dei draghi incantatori (Dracomancer)', () => {
    it('un drago per ogni voce del Draconic Benefactor, con la sua tradizione e il nome italiano del glossario', () => {
        expect(Object.keys(DRAGON_SPELLCASTERS).sort()).toEqual(types.map(t => t.dragon).sort());
        const kinds = (summon as unknown as { dragonKinds: Record<string, string> }).dragonKinds;
        for (const { dragon, tradition } of types) {
            expect(DRAGON_SPELLCASTERS[dragon].slice(0, 2), dragon).toEqual([tradition, kinds[dragon[0].toUpperCase() + dragon.slice(1)]]);
        }
    });

    // Ancora esterna alle schede: gli esempi dei due talenti e il riquadro del Monster Core del drago cospiratore
    it('il cospiratore ha gli esempi dei talenti e non gli innati del drago base', () => {
        expect([1, 2, 3, 4].map(rank => dragonSpellSlugs('conspirator', rank))).toEqual([
            ['bane', 'fear', 'phantom-pain'],
            ['calm', 'invisibility', 'paranoia'],
            ['clairaudience', 'paralyze', 'veil-of-privacy'],
            ['clairvoyance', 'honeyed-words', 'suggestion'],
        ]);
    });

    // Il rango proprio: se un aggiornamento elencasse un incantesimo potenziato, la scelta dovrebbe portare anche il rango
    it('le liste sono quelle delle schede delle creature, e ogni incantesimo è elencato al suo rango', () => {
        for (const { dragon } of types) {
            const ranks = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
            for (const file of files.filter(f => new RegExp(`(^|-)${dragon}-(arch)?dragon`).test(path.basename(f)))) {
                const { items } = JSON.parse(readFileSync(file, 'utf8')) as { items: CreatureItem[] };
                const listed = new Set(items.filter(i => i.type === 'spellcastingEntry' && ['prepared', 'spontaneous'].includes(i.system.prepared!.value)).map(i => i._id));
                for (const item of items) {
                    const traits = item.system.traits?.value ?? [];
                    if (item.type !== 'spell' || !listed.has(item.system.location?.value ?? '') || traits.includes('cantrip') || traits.includes('focus') || item.system.ritual) continue;
                    ranks[(item.system.location?.heightenedLevel ?? item.system.level!.value) - 1]?.add(slugOf(item.system.slug || item.name));
                }
            }
            for (const rank of [1, 2, 3, 4]) {
                const listed = dragonSpellSlugs(dragon, rank);
                expect(listed, `${dragon} ${rank}`).toEqual([...ranks[rank - 1]].sort());
                for (const slug of listed) expect(getSpellBySlug(slug)?.rank, `${dragon} ${rank}: ${slug}`).toBe(rank);
            }
        }
    });
});
