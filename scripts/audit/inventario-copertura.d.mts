export interface InventoryResult {
    /** Il testo di docs/audit/INVENTARIO-COPERTURA.md */
    md: string;
    /** Ciò che lo script non sa mappare: categoria di dati nuova, tipo di regola non classificato, file di una mappa che non c'è, riga del registro illeggibile */
    problems: string[];
    zones: Array<{ id: string; bugs: number; open: number; risk: number }>;
    /** Schermate col «sì» che poggiano solo sulla regola larga dell'italiano */
    looseItalian: number;
    counts: { data: number; rules: number; screens: number; bugs: number; noControl: number; noGuard: number; holesAll: number; holes: number };
}
export function build(): Promise<InventoryResult>;
/** Le zone fra le prime `n` (righe già ordinate per rischio) che nessuna proposta nomina: si scrivono nel file, non sono un problema */
export function zonesWithoutProposal(rows: Array<{ id: string }>, n?: number): string[];
