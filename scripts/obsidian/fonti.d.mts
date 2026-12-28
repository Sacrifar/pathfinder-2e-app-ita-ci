/** Solo ciò che il test importa da fonti.mjs */
export interface Defect {
    id: string;
    key: string;
    name: string;
    gravity: string;
    zone: string;
    cases: number;
    nature: string;
    text: string;
    rows: { key: string; cases: number; extra?: string }[];
    /** La PR del difetto, quando non è quella dell'audit */
    pr?: number;
}
export interface Audit {
    note: string;
    pr: number;
    report: string;
    known: string[];
    files: string[];
    read: (modules: Record<string, unknown>, repo: string, warnings: string[]) => { defects: Defect[]; numbers: [string, string | number][] };
}
export const AUDITS: Audit[];
export const EXCLUDED_KNOWN: Record<string, string>;
export function unregisteredKnownFiles(repo: string): { unregistered: string[]; staleExclusions: string[] };
export function readAudits(repo: string, warnings: string[]): Promise<{ audits: (Audit & { defects: Defect[] })[]; inventory: { zones: { zone: string; position: number }[] } }>;
