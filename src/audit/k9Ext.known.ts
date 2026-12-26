/**
 * Difetti trovati dalle estensioni di K9 (famiglie «typed», «names», «invariants»), una riga per difetto, con lo stesso cricchetto di
 * k9Parity.known.ts: una differenza non coperta fa rosso, una riga che non copre piu' niente pure, e il numero di casi di ogni riga e' fissato
 * per modalita' in EXT_KNOWN_CASES (confrontato con !==). Elenco vuoto: le sette righe K9E-01…07 sono state corrette con il lotto 2B.
 */
import type { ExceptionEntry, KnownCases, KnownEntry } from './k9ParityLib';

export const EXT_KNOWN: KnownEntry[] = [];

export const EXT_EXCEPTIONS: ExceptionEntry[] = [];

export const EXT_KNOWN_CASES: KnownCases = {};
