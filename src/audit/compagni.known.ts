/**
 * Difetti trovati dall'audit «compagni» (compagni.audit.test.ts) e non ancora corretti: una riga per difetto (chiave = causa), con la gravita' proposta.
 * L'audit e' un cricchetto: un difetto fuori da questo elenco lo fa diventare rosso; una riga che non si verifica piu' chiede di essere tolta.
 */
export type Severity = 'alta' | 'media' | 'bassa';

export interface KnownBug { severity: Severity; note: string }

const bug = (severity: Severity, note: string): KnownBug => ({ severity, note });

const COMPANION_KNOWN: Record<string, KnownBug> = {
};

// (vuoto: le descrizioni del primo blocco di animali, con Bison, Cave Fisher e Deinonychus, sono in italiano dal lotto D1; il resto arriva con D2-D5 e il controllo `creatureTextGuards` vigila sulle misure)
const TEXT_KNOWN: Record<string, KnownBug> = {
};

export const KNOWN_BUGS: Record<string, KnownBug> = { ...COMPANION_KNOWN, ...TEXT_KNOWN };

/** Quanti casi mostrano oggi ogni difetto: il cricchetto e' rosso se cambiano (di piu' = peggiorato, di meno = corretto in parte) */
export const KNOWN_CASES: Record<string, number> = {
};
