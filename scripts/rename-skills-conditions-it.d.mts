export interface RenameEdit { index: number; old: string; next: string }
export interface RenameDoubt { index: number; word: string; reason: string }
/** Testo inglese della voce; null = non c'è; 'trust' = sorgente riletto a mano */
export type English = string | null;
export const NAME_OVERRIDES: Record<string, string>;
export function findRenames(it: string, en: English, phrases?: Map<string, string>): { edits: RenameEdit[]; doubts: RenameDoubt[] };
export function applyEdits(text: string, edits: RenameEdit[]): string;
export function renameItalianText(it: string, en: English, phrases?: Map<string, string>): string;
export function buildPhrases(names: Array<[string, string]>): Map<string, string>;
export function codePhrases(phrases: Map<string, string>): Map<string, string>;
export function renameName(en: string, it: string): string;
export function jsonStrings(raw: string): Array<{ path: Array<string | number>; start: number; end: number; value: string }>;
export function renameJsonText(
    raw: string, english: (path: Array<string | number>) => English | { name: string } | undefined, phrases: Map<string, string>,
): { text: string; edits: Array<RenameEdit & { path: Array<string | number>; value: string; name?: string }>; doubts: Array<RenameDoubt & { path: Array<string | number>; value: string; en: English }> };
