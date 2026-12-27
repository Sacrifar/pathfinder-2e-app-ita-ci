// Contratto usato da testoItLib, normalmente escluso dal progetto TypeScript.
declare module '*/scripts/qa/lingua-regole.mjs' {
    interface Whitelist {
        file: string;
        stringhe: Set<string>;
        parole: Set<string>;
        schemi: RegExp[];
    }
    export function caricaWhitelist(file?: string): Whitelist;
    export function analizza(testo: string, wl?: Whitelist): { regola: string; dettaglio: string }[];
}
