/**
 * Difetti noti dell'audit testo-it (testoIt.audit.test.ts): una riga per difetto,
 * [chiave, gravità proposta, attributo, casi nel giro completo, casi nel campione].
 * La chiave è «regola|testo a schermo» con le cifre sostituite da #; l'attributo vuoto vuol dire testo visibile. Un «caso» è
 * un'occorrenza distinta (componente, attributo, testo con le sue cifre): l'audit li confronta con !== (KNOWN_CASES), così un caso in
 * più sotto una riga nota fa rosso, e uno in meno chiede di aggiornare il numero. 0 casi nel campione = la vede solo AUDIT_FULL=1.
 * Il commento sopra ogni blocco è un componente che disegna il testo. Corretto un difetto, si toglie la sua riga (l'audit lo chiede).
 * Alla generazione: 1010 righe (alta 4, media 919, bassa 87; viste dal campione 407).
 */
export type Gravita = 'alta' | 'media' | 'bassa';
export type RigaNota = readonly [chiave: string, gravita: Gravita, attributo: string, casi: number, casiNelCampione: number];

export const KNOWN_BUGS: readonly RigaNota[] = [
    // ── GMCheatSheetContent (1) ──
    ["inglese|Ricarica su evento: alcune abilità tornano Pronte subito quando succede qualcosa. Un drago con Draconic Moment…", 'media', '', 1, 0],
    // ── GMCreatureBrowser (1) ──
    ["inglese|Nome o tratto, es. goblin warrior o dragon -ancient", 'bassa', 'placeholder', 1, 1],
];

export const KNOWN_CASES: Readonly<Record<string, { completo: number; campione: number }>> = Object.fromEntries(
    KNOWN_BUGS.map(([chiave, , , completo, campione]) => [chiave, { completo, campione }]),
);
