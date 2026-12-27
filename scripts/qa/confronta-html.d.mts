export const GENERATED_ID: RegExp;
export function pulisciInPagina(args: [string, { tieniStile: boolean; ignora: string[]; generatedSrc: { source: string; flags: string } }]): CatturaHtml | null;
export function diffRighe(a: string | undefined, b: string | undefined): string[];
export interface CatturaHtml { html: string; testo: string }
export interface RisultatoConfronto { nome?: string; selettore: string; a: CatturaHtml | null | undefined; b: CatturaHtml | null | undefined }
export function rapporto(risultati: RisultatoConfronto[], opzioni?: { formato?: 'md' | 'diff'; maxRighe?: number; intestazione?: string }): { testo: string; differenze: number };
export function leggiSelettori(opzioni: { sel?: string; selFile?: string }): Array<{ nome: string; selettore: string; tab?: string }>;
