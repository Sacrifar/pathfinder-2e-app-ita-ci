/**
 * I file di traduzione delle creature, come import dinamici (un chunk per gruppo di file, vedi `manualChunks` in vite.config.ts).
 * DA IMPORTARE SOLO CON `import()` (lo fa `summonTexts.ts`): un import statico metterebbe tutti i lotti nella chiusura di avvio.
 *
 * Le cartelle si leggono con un glob: un file nuovo (`creatures-mc-texts/t01.it.json`, `creatures-descriptions/d01.it.json`, …) entra senza
 * toccare il codice. Il plugin `vite-plugins/creature-texts-compact.ts` consegna solo «impronta → italiano» (`?compact`) o i soli `names`
 * (`?names`); senza il plugin l'import dà il file sorgente intero e `summonTexts.ts` lo accetta lo stesso.
 */
type Loader = () => Promise<unknown>;

/** Testi delle capacità: `creatures-summon-texts`, `creatures-bestiary-texts`, `creatures-mc-texts`, `creatures-extra-texts`, … */
export const abilityTextFiles = import.meta.glob('../data/i18n/creatures-*-texts/*.it.json', { query: '?compact', import: 'default' }) as Record<string, Loader>;
/** Nomi di capacità dei lotti (subito disponibili in italiano: li usano le etichette dei tiri e `bestiaryFamilies`). */
export const abilityNameFiles = import.meta.glob('../data/i18n/creatures-*-texts/*.it.json', { query: '?names', import: 'default' }) as Record<string, Loader>;
/** Descrizioni: `creatures-descriptions/dNN.it.json`. */
export const descriptionFiles = import.meta.glob('../data/i18n/creatures-descriptions/*.it.json', { query: '?compact', import: 'default' }) as Record<string, Loader>;
