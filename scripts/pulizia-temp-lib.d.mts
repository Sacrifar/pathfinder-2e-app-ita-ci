export const ORE_PROFILO: number;
export const ORE_CACHE: number;
/** Processi vivi: riga di comando e avvio (ms). */
export interface Contesto { adesso: number; processi: { comando: string; avvio: number }[] }
export interface Voce { tipo: 'profilo' | 'cache'; dir: string; byte: number; ultima: number; motivo: string | null }
export function trova(temp: string, contesto: Contesto): Voce[];
export function elimina(temp: string, voce: Pick<Voce, 'tipo' | 'dir'>, contesto: Contesto): string | null;
