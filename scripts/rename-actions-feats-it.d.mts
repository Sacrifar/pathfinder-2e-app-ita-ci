/** Inglese -> [nome nuovo, nomi vecchi...] */
export const FEATS: Record<string, string[]>;
/** Pezzo del percorso del file -> inglese -> nome italiano */
export const FILE_NAMES: Record<string, Record<string, string>>;
export function fixArticles(text: string): string;
/** `english` null = la voce non ha testo inglese */
export function renameText(
    it: string, english: string | null, log?: (edit: { name: string; old: string; next: string; around: string }) => void,
): string;
/** Le correzioni di una voce, in ordine: [parte del percorso, parte della chiave, testo, testo nuovo] */
export function applyFixes(file: string, key: string, value: string, fixes: { f: string[]; used: number }[]): string;
export function renameName(en: string, it: string, file?: string): string;
