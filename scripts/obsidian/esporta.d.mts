/** Solo ciò che il test importa da esporta.mjs */
export function fileName(name: string): string;
/** Il nome della nota di un bug: «B004 · <sintesi del sintomo>», al massimo BUG_NAME_LENGTH caratteri */
export const BUG_NAME_LENGTH: number;
export function bugNoteName(id: string, symptom: string): string;
/** Lancia un errore se la destinazione non è una cartella dedicata */
export function checkDestination(destination: string, home?: string): void;
export function writeNotes(destination: string, files: Map<string, string>, date: string): { total: number; written: number; removed: number };
export function exportToVault(options: { vault: string; date: string; tables?: Parameters<typeof import('./collegamenti.mjs').resolveLinks>[2] }): Promise<{ destination: string; warnings: string[]; total: number; written: number; removed: number }>;
