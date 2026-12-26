/**
 * Tabella degli incantesimi `summon` che scelgono una creatura dell'archivio, e il modo di riconoscerli.
 *
 * Modulo foglia, SENZA import: lo legge `spellHeightening`, che sta nella chiusura statica dell'avvio (tiro dei dadi). Le funzioni
 * sull'archivio delle creature stanno in `summonRules` (che riesporta quanto qui), e non vanno spostate qui: trascinano i dizionari.
 */

/** Restrizioni che il testo dell'incantesimo impone ma che i dati dell'archivio non permettono di verificare: solo una nota. */
export type SummonNote =
    | 'sanctification'   // la divinita' puo' restringere i tipi (celestial, fiend, monitor, Lesser Servitor, Anarch, Axiom)
    | 'tradition'        // un drago con un tratto di tradizione si evoca solo lanciando con quella tradizione
    | 'alignment'        // allineamento tra quelli preferiti dalla divinita' (Anarch, Axiom: incantesimi legacy)
    | 'servitorAnimal'   // Lesser Servitor: puo' evocare anche un animale «dell'Esterno», non filtrabile per tratto
    | 'elementChoice';   // Summon Elemental: l'elemento si sceglie (o e' fissato dal talento)

export interface SummonSpellRule {
    /** Slug dell'incantesimo (LoadedSpell.id). */
    slug: string;
    /** Rango base: sotto questo rango l'incantesimo non si lancia. */
    minRank: number;
    /** La creatura deve avere ALMENO UNO di questi tratti. */
    anyTraits: readonly string[];
    /** La creatura deve avere TUTTI questi tratti (Anarch: chaotic; Axiom: lawful). */
    allTraits?: readonly string[];
    /** Oltre questo rango il potenziamento non sale (Lesser Servitor elenca i potenziamenti fino al 4°). */
    levelRankCap?: number;
    notes: readonly SummonNote[];
}

const rules: SummonSpellRule[] = [
    { slug: 'summon-animal', minRank: 1, anyTraits: ['animal'], notes: [] },
    { slug: 'summon-construct', minRank: 1, anyTraits: ['construct'], notes: [] },
    { slug: 'summon-fey', minRank: 1, anyTraits: ['fey'], notes: [] },
    { slug: 'summon-plant-or-fungus', minRank: 1, anyTraits: ['plant', 'fungus'], notes: [] },
    { slug: 'summon-undead', minRank: 1, anyTraits: ['undead'], notes: [] },
    { slug: 'summon-lesser-servitor', minRank: 1, anyTraits: ['celestial', 'fiend', 'monitor'], levelRankCap: 4, notes: ['sanctification', 'servitorAnimal'] },
    { slug: 'summon-elemental', minRank: 2, anyTraits: ['elemental'], notes: ['elementChoice'] },
    { slug: 'summon-celestial', minRank: 5, anyTraits: ['celestial'], notes: ['sanctification'] },
    { slug: 'summon-dragon', minRank: 5, anyTraits: ['dragon'], notes: ['tradition'] },
    { slug: 'summon-entity', minRank: 5, anyTraits: ['aberration'], notes: [] },
    { slug: 'summon-fiend', minRank: 5, anyTraits: ['fiend'], notes: ['sanctification'] },
    { slug: 'summon-giant', minRank: 5, anyTraits: ['giant'], notes: [] },
    { slug: 'summon-monitor', minRank: 5, anyTraits: ['monitor'], notes: ['sanctification'] },
    { slug: 'summon-anarch', minRank: 5, anyTraits: ['celestial', 'monitor', 'fiend'], allTraits: ['chaotic'], notes: ['sanctification', 'alignment'] },
    { slug: 'summon-axiom', minRank: 5, anyTraits: ['celestial', 'monitor', 'fiend'], allTraits: ['lawful'], notes: ['sanctification', 'alignment'] },
];

/** Incantesimi `summon` che scelgono una creatura dell'archivio, per slug. */
export const SUMMON_SPELL_RULES: Readonly<Record<string, SummonSpellRule>> = Object.freeze(
    Object.fromEntries(rules.map(rule => [rule.slug, rule])),
);

export function getSummonSpellRule(slug: string): SummonSpellRule | undefined {
    return Object.prototype.hasOwnProperty.call(SUMMON_SPELL_RULES, slug) ? SUMMON_SPELL_RULES[slug] : undefined;
}

/** Slug di un incantesimo dal nome inglese ("Summon Plant or Fungus" -> "summon-plant-or-fungus"): `LoadedSpell.id` e' l'_id Foundry, non lo slug. */
export function summonSpellSlug(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Incantesimi legacy della tabella che nei dati NON hanno il tratto `summon` (Secrets of Magic) ma evocano comunque una creatura. */
const LEGACY_SUMMON_WITHOUT_TRAIT: ReadonlySet<string> = new Set(['summon-anarch', 'summon-axiom']);

/** Regola dell'incantesimo (dal nome) se e' un summon che sceglie una creatura dell'archivio; altrimenti undefined. */
export function getSummonRuleForSpell(spell: { name: string; traits?: readonly string[] }): SummonSpellRule | undefined {
    const rule = getSummonSpellRule(summonSpellSlug(spell.name));
    if (!rule) return undefined;
    return spell.traits?.includes('summon') || LEGACY_SUMMON_WITHOUT_TRAIT.has(rule.slug) ? rule : undefined;
}
