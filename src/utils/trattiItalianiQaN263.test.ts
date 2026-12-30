/**
 * QA n263: nella scheda italiana nessun tratto resta in inglese, né in Sfoglia (azioni) né nell'archivio creature (tratti della
 * creatura, dei Colpi e delle capacità). Chi resta com'è sta in una lista chiusa: nomi propri.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getActions } from '../data/pf2e-loader';
import type { FoundryCreature } from '../data/creatureIndex';
import original from '../data/i18n/creatures-original.json';
import { it as itDict } from '../i18n/it';
import { formatTraitLabel, localizeTrait, TRAIT_IT } from './traitLabel';
import { visibleCreatureTraits } from './monsterDisplay';

/** Nomi propri di stirpi, creature o famiglie, invariati in italiano (quelli approvati dall'utente stanno in creatures-original.json). */
const PROPER_NAMES = new Set([
    'anadi', 'anugobu', 'aphorite', 'ardande', 'charau-ka', 'drow', 'formian', 'ganzi', 'geniekin', 'ghoran', 'gigas', 'hantu', 'hryngar',
    'ikeshti', 'kaiju', 'kovintus', 'lilu', 'morlock', 'mortic', 'nindoru', 'paaridar', 'palinthanos', 'seugathi', 'shabti', 'shisk', 'shobhad',
    'shoony', 'siktempora', 'skelm', 'skulk', 'spriggan', 'stheno', 'talos', 'tripkee',
]);
const KEPT = new Set([...PROPER_NAMES, ...(original as unknown as { traits: string[] }).traits]);

// Il formattatore riconosce anche i parametri composti (danno integrato e versatile).
function base(slug: string): string {
    let key = slug;
    formatTraitLabel(slug, name => { key = name; return undefined; }, 'it');
    // monsterTraitLabel separa anche i dadi multipli delle creature (deadly-2d8).
    return key.replace(/-\d+d\d+$/, '');
}
const untranslated = (slugs: Iterable<string>) => [...new Set([...slugs].map(base))]
    .filter(slug => !TRAIT_IT[slug] && !(itDict as Record<string, string>)[`traits.${slug}`] && !KEPT.has(slug)
        // slug di distanza dei Colpi (range-30, range-increment-30): li traduce monsterTraitLabel
        && slug !== 'range' && slug !== 'range-increment')
    .sort();

// Gli shard si leggono da disco come testo, come in monsterTextItScan.test.ts
const SHARD_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../data/generated/creatures');
function readShard(file: string): Record<string, FoundryCreature> {
    const source = readFileSync(resolve(SHARD_DIR, file), 'utf8');
    return new Function(`return ${source.slice(source.indexOf('export default ') + 'export default '.length)}`)() as Record<string, FoundryCreature>;
}

describe('nessun tratto inglese nella scheda italiana (QA n263)', () => {
    it('Tactic è «Tattica» e Brutal è «Brutale»', () => {
        expect(localizeTrait('tactic', 'it')).toBe('Tattica');
        expect(localizeTrait('brutal', 'it')).toBe('Brutale');
        expect(localizeTrait('tactic', 'en')).toBe('Tactic');
        expect(localizeTrait('brutal', 'en')).toBe('Brutal');
    });

    it('i tratti di creatura e capacità hanno le maiuscole dei nomi già tradotti, quelli d\'arma no', () => {
        expect(['certain-kill', 'sea-devil', 'sporeborn'].map(slug => localizeTrait(slug, 'it'))).toEqual(['Uccisione Certa', 'Diavolo Marino', 'Nato dalle Spore']);
        expect(['critical-fusion', 'cold-iron', 'versatile-fire'].map(slug => localizeTrait(slug, 'it'))).toEqual(['Fusione critica', 'Ferro freddo', 'Versatile fuoco']);
    });

    it('tutti i tratti delle azioni hanno un nome italiano', () => {
        expect(untranslated(getActions().flatMap(action => action.traits ?? []))).toEqual([]);
    });

    it('tutti i tratti dell\'archivio creature (creatura, Colpi, capacità) hanno un nome italiano', () => {
        const slugs = new Set<string>();
        const files = readdirSync(SHARD_DIR).filter(file => /^shard-\d+\.js$/.test(file));
        expect(files.length, 'shard dell\'archivio non generati: npm run generate:pf2e-data').toBeGreaterThan(0);
        for (const file of files) {
            for (const creature of Object.values(readShard(file))) {
                const traitsOf = (value: unknown) => visibleCreatureTraits((value as { traits?: { value?: string[] } } | undefined)?.traits?.value);
                for (const slug of traitsOf(creature.system)) slugs.add(slug);
                for (const item of creature.items) for (const slug of traitsOf(item.system)) slugs.add(slug);
            }
        }
        expect(slugs.has('brutal'), 'la scansione vede i tratti dei Colpi').toBe(true);
        expect(untranslated(slugs)).toEqual([]);
    }, 120_000);
});
