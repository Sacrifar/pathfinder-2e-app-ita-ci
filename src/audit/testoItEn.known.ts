/**
 * Cause note del giro in inglese (testoItEn.audit.test.ts). Ogni riga: chiave della causa, gravità, nota, casi nel completo e casi nel
 * modo normale (KNOWN_CASES: confrontati con `!==`). I casi uno per uno sono in audit-out/testoItEn.json.
 */
export type GravitaEn = 'alta' | 'media' | 'bassa';
export interface CausaEn { chiave: string; gravita: GravitaEn; nota: string; casi: number; casiCampione: number }

// Nessuna causa nota: le ultime (chiave del Polimata esoterico e nomi delle icone come etichetta) sono corrette dal lotto 2L
const RIGHE: Array<[chiave: string, gravita: GravitaEn, nota: string, casi: number, casiCampione: number]> = [];

export const KNOWN_EN: CausaEn[] = RIGHE.map(([chiave, gravita, nota, casi, casiCampione]) => ({ chiave, gravita, nota, casi, casiCampione }));

/** Quanti casi copre ogni causa nel modo normale e nel completo. */
export const KNOWN_CASES_EN: Record<string, { casi: number; casiCampione: number }> = Object.fromEntries(KNOWN_EN.map(r => [r.chiave, { casi: r.casi, casiCampione: r.casiCampione }]));
