/**
 * Riscrive testoIt.known.ts e testoIt.percorsi.ts da ciò che l'audit ha visto (solo con TESTO_IT_WRITE=1, come QA_FIXTURES_WRITE per
 * le fixture QA).
 * Le gravità già scritte si conservano; a una riga nuova se ne propone una dalla regola e da dove sta il testo; le gravità decise
 * (GRAVITA_DECISE) valgono sempre.
 */
import type { Casi, Difetto } from './testoItHarness';
import type { Gravita, RigaNota } from './testoIt.known';
import { GRAVITA_DECISE } from './testoIt.eccezioni';

/** La gravità fissata da una decisione per questo difetto, se c'è. */
export function gravitaDecisa(d: Pick<Difetto, 'testo' | 'dettaglio'>): Gravita | undefined {
    return GRAVITA_DECISE.find(g => (g.dettaglio === undefined || g.dettaglio === d.dettaglio) && (g.testo === undefined || g.testo.test(d.testo)))?.gravita;
}

/**
 * Gravità proposta: alta = testo grezzo (chiave, slug, undefined/NaN) leggibile a schermo; media = inglese, piedi o termine vietato
 * leggibile a schermo; bassa = solo in un attributo (title, aria-label, placeholder…), punto decimale, parole doppie o incollate.
 */
export function gravitaProposta(d: Pick<Difetto, 'regola' | 'attributo'>): Gravita {
    if (d.attributo || d.regola === 'decimale' || d.regola === 'doppia') return 'bassa';
    return d.regola === 'grezzo' || d.regola === 'slug' ? 'alta' : 'media';
}

/** Letterale TypeScript di una riga: le virgolette doppie di JSON evitano di dover trattare gli apostrofi italiani. */
const letterale = (s: string) => JSON.stringify(s);

export function rigeneraKnown(difetti: readonly Difetto[], noti: readonly RigaNota[], casi: Casi, delCampione: Casi): string {
    const quanti = (di: Casi, chiave: string) => di.get(chiave)?.size ?? 0;
    const gia = new Map(noti.map(r => [r[0], r[1]]));
    const gravita = (d: Difetto): Gravita => gravitaDecisa(d) ?? gia.get(d.chiave) ?? gravitaProposta(d);
    const perComponente = new Map<string, Difetto[]>();
    for (const d of difetti) perComponente.set(d.componente, [...(perComponente.get(d.componente) ?? []), d]);
    const blocchi = [...perComponente.keys()].sort().map(componente => {
        const righe = perComponente.get(componente)!.sort((a, b) => a.chiave.localeCompare(b.chiave));
        return [`    // ── ${componente} (${righe.length}) ──`, ...righe.map(d => `    [${letterale(d.chiave)}, '${gravita(d)}', '${d.attributo ?? ''}', ${quanti(casi, d.chiave)}, ${quanti(delCampione, d.chiave)}],`)].join('\n');
    });
    const quante = (g: Gravita) => difetti.filter(d => gravita(d) === g).length;
    return `/**
 * Difetti noti dell'audit testo-it (testoIt.audit.test.ts): una riga per difetto,
 * [chiave, gravità proposta, attributo, casi nel giro completo, casi nel campione].
 * La chiave è «regola|testo a schermo» con le cifre sostituite da #; l'attributo vuoto vuol dire testo visibile. Un «caso» è
 * un'occorrenza distinta (componente, attributo, testo con le sue cifre): l'audit li confronta con !== (KNOWN_CASES), così un caso in
 * più sotto una riga nota fa rosso, e uno in meno chiede di aggiornare il numero. 0 casi nel campione = la vede solo AUDIT_FULL=1.
 * Il commento sopra ogni blocco è un componente che disegna il testo. Corretto un difetto, si toglie la sua riga (l'audit lo chiede).
 * Alla generazione: ${difetti.length} righe (alta ${quante('alta')}, media ${quante('media')}, bassa ${quante('bassa')}; viste dal campione ${difetti.filter(d => quanti(delCampione, d.chiave) > 0).length}).
 */
export type Gravita = 'alta' | 'media' | 'bassa';
export type RigaNota = readonly [chiave: string, gravita: Gravita, attributo: string, casi: number, casiNelCampione: number];

export const KNOWN_BUGS: readonly RigaNota[] = [
${blocchi.join('\n')}
];

export const KNOWN_CASES: Readonly<Record<string, { completo: number; campione: number }>> = Object.fromEntries(
    KNOWN_BUGS.map(([chiave, , , completo, campione]) => [chiave, { completo, campione }]),
);
`;
}

export function rigeneraPercorsi(percorsi: ReadonlyArray<readonly [string, readonly string[]]>): string {
    return `/**
 * Percorsi di clic del campione dell'audit testo-it: [scenario, passi]. Ogni passo è la firma di un elemento cliccabile
 * (componente|tag|classe|etichetta). Generato da AUDIT_FULL=1 TESTO_IT_WRITE=1: non si scrive a mano.
 */
export const PERCORSI: ReadonlyArray<readonly [scenario: string, percorso: readonly string[]]> = [
${percorsi.map(([scenario, passi]) => `    [${letterale(scenario)}, [${passi.map(letterale).join(', ')}]],`).join('\n')}
];
`;
}
