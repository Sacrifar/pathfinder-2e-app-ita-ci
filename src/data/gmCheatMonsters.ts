/**
 * Cheat sheet del GM (F6 L17-11): gruppo «Mostri».
 *
 * - «Abilità dei mostri»: una scheda per ogni voce di `GLOSSARY_ENTRIES` (L17-3). Il testo breve e' quello
 *   del glossario (`gm.glossary.<slug>`, nessun testo duplicato); qui ci sono solo i nomi italiani delle
 *   schede (`gmCheat.monster.<slug>.name`), per cercare «afferrare» o «stritolare» come «grab» o «constrict».
 * - «Ricariche e frequenza»: la regola delle abilita a ricarica («non puo usare X di nuovo per 1d4 round») e
 *   delle abilita con Frequenza. Testi nostri (parafrasi brevi), verificati sul Monster Core / Monster Core 2:
 *   «can't use X again for 1d4 rounds» (Pyre Breath, Poison Breath del catoblepas, Strobe dell'aqudel),
 *   «Draconic Momentum» (ricarica su colpo critico), «Frequency once per round / turn / minute / 10 minutes /
 *   hour / day» (Cyclops, Wing Snap, Hadrosaurid, Captivating Display, Ankhrav, Balisse).
 *
 * Solo dati e chiavi: nessuna UI e nessuno stato (il tracker non conta ancora le ricariche).
 */

import { GLOSSARY_ENTRIES, type GlossaryEntry } from './monsterAbilityGlossary';

/** Una scheda per ogni voce del glossario, nell'ordine del glossario (alfabetico inglese). */
export const MONSTER_ABILITY_ENTRIES: readonly GlossaryEntry[] = GLOSSARY_ENTRIES;

export const monsterAbilityNameKey = (slug: string): string => `gmCheat.monster.${slug}.name`;

/** Chiave del testo breve: e' quella del glossario, non ne esiste una copia nel cheat sheet. */
export const monsterAbilityTextKey = (entry: Pick<GlossaryEntry, 'textKey'>): string => entry.textKey;

/** Chiavi `gm.glossary.*` gia esistenti (glossario L17-3) che le schede riusano per costo e prova. */
export const MONSTER_ABILITY_REUSED_KEYS: readonly string[] = Object.freeze([
  'gm.glossary.cost.one',
  'gm.glossary.cost.free',
  'gm.glossary.check.none',
  'gm.glossary.check.athletics-fortitude',
  'gm.glossary.check.athletics-reflex',
  'gm.glossary.noMap',
]);

// ---------------------------------------------------------------------------
// Ricariche e frequenza
// ---------------------------------------------------------------------------

export const MONSTER_RECHARGE_TITLE_KEY = 'gmCheat.monster.recharge.title';

/** Righe della regola, in ordine di lettura (i testi stanno in en.ts / it.ts). */
export const MONSTER_RECHARGE_LINES: readonly string[] = Object.freeze(
  ['rule', 'counting', 'fixed', 'conditional', 'frequency', 'resets', 'notRecharge'].map((line) => `gmCheat.monster.recharge.${line}`),
);

export const MONSTER_ABILITIES_TITLE_KEY = 'gmCheat.monster.abilities.title';
export const MONSTER_ABILITIES_HINT_KEY = 'gmCheat.monster.abilities.hint';
export const MONSTER_ABILITIES_STRIKE_KEY = 'gmCheat.monster.abilities.strike';

/** Parole inglesi cercate oltre ai nomi inglesi delle singole voci. */
export const MONSTER_ABILITY_TERMS: readonly string[] = Object.freeze([
  'monster ability',
  'monster abilities',
  'ability glossary',
  'universal monster ability',
]);

export const MONSTER_RECHARGE_TERMS: readonly string[] = Object.freeze([
  'recharge',
  'cooldown',
  'frequency',
  'breath weapon',
  "can't use again",
  'cannot use again',
  '1d4 rounds',
  'once per day',
  'once per hour',
  'once per round',
  'draconic momentum',
]);

/** Parole inglesi di una voce: nome, nomi alternativi e nome senza trattini (lo slug). */
export function monsterAbilitySearchTerms(entry: GlossaryEntry): string[] {
  return [entry.name, ...(entry.aliases ?? []), entry.slug.replace(/-/g, ' ')];
}

/** Tutte le chiavi i18n del gruppo, per la parita EN/IT. */
export const GM_CHEAT_MONSTER_I18N_KEYS: readonly string[] = Object.freeze([
  MONSTER_ABILITIES_TITLE_KEY,
  MONSTER_ABILITIES_HINT_KEY,
  MONSTER_ABILITIES_STRIKE_KEY,
  MONSTER_RECHARGE_TITLE_KEY,
  ...MONSTER_RECHARGE_LINES,
  ...GLOSSARY_ENTRIES.map((entry) => monsterAbilityNameKey(entry.slug)),
]);
