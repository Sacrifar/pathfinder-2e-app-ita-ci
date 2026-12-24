/** Casi noti dell'audit featSlugOnly. Vedi featSlugOnly.audit.test.ts. */

/** Per caso: chiave `file::ambito::letterale` → motivo (caso voluto o spiegato singolarmente). Vuoto: nessun caso voluto. */
export const KNOWN_FEAT_ID_GAPS: Record<string, string> = {};

/**
 * Per file: numero di casi ancora da correggere + motivo. Il conteggio deve essere ESATTO: scendendo (corretto) o salendo (caso nuovo)
 * il test diventa rosso. Quando un file e' pulito togli la riga. Elenco dei casi: audit-out/featSlugOnly.json dopo `npm run audit:effects`.
 * Vuoto: tutti i rilevatori riconoscono il talento sia per slug sia per _id.
 */
export const KNOWN_FEAT_ID_FILE_DEBT: Record<string, { count: number; reason: string }> = {};
