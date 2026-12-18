export const REGISTER: string;
export const COMPARISON: string;
export type DuplicateMember = { audit: string; key: string } | { file: string; quote: string; label: string };
export interface Duplicate { id: string; title: string; members: DuplicateMember[]; everyRow?: { word: string; fullTexts?: string[] } }
export interface Seen { bug: string; audit: string; row: string }
export interface DefectBug { bug: string; audit: string; key: string; file: string; quote: string }
export const DUPLICATES: Duplicate[];
export const SEEN: Seen[];
export const DEFECT_BUGS: DefectBug[];
export interface RegisterBug { id: string; symptom: string; cause: string; fix: string; state: string }
export function bugState(fix: string): string;
export function parseRegister(markdown: string, warnings: string[]): Map<string, RegisterBug>;
export function resolveLinks(
    sources: { defects: { audit: string; key: string; rows?: { key: string }[] }[]; bugs: Map<string, RegisterBug>; audits: Set<string>; read: (file: string) => string | undefined },
    warnings: string[],
    tables?: { duplicates: Duplicate[]; seen: Seen[]; defectBugs: DefectBug[] },
): { duplicates: Duplicate[]; seen: Seen[]; defectBugs: DefectBug[] };
