/**
 * Guardia (QA n241, gemella di drainedTermScan): la condizione Enfeebled in italiano è «Indebolito», come nei manuali italiani
 * (decisione utente 2026-12-22; glossario, «Condizioni (nomi)»), con l'accordo («Indebolita 2» per la creatura, «Indebolite 2»
 * per le creature). Le vecchie rese «Infiacchito» e «Debilitato N» non devono tornare in nessun testo dell'app: traduzioni JSON,
 * testi scritti a mano (maledizione dell'oracolo, debilitazioni del ladro, rune). Restano liberi «Colpo Debilitante» e Weakened =
 * «Indebolito» negli aggettivi dei nomi delle creature: la stessa parola, ma senza grado, e non è la condizione.
 * Qui sta anche il controllo delle etichette dei link di tutte le condizioni e atteggiamenti rinominati quel giorno: è l'unico per
 * Encumbered e Helpful, i cui nomi vecchi («Sovraccarico», «Disponibile») hanno altri usi giusti e non si possono vietare.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const SRC = resolve(__dirname, '..');
/** Dati Foundry grezzi e generati: non sono testi nostri. */
const SKIP_DIR = /[\\/](pf2e|generated)$/;

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
            if (!SKIP_DIR.test(path)) sourceFiles(path, out);
        } else if (/\.(ts|tsx|json)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
            out.push(path);
        }
    }
    return out;
}

function hits(re: RegExp): string[] {
    const found: string[] = [];
    for (const file of sourceFiles(SRC)) {
        const rel = relative(SRC, file).replace(/\\/g, '/');
        const text = readFileSync(file, 'utf8');
        for (const m of text.matchAll(re)) found.push(`${rel}: …${text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 30)}…`);
    }
    return found;
}

/** Nome della condizione con una resa vecchia: «Infiacchito» anche senza grado, «infiacchito 1», «debilitato 2». */
const OLD_NAME = /\bInfiacchit[oaie]\b|\b(?:infiacchit|[Dd]ebilitat)[oaie]\s+\d/gu;
/** Condizioni e atteggiamenti rinominati il 2026-12-22: nome inglese → inizio dell'unica etichetta ammessa. */
const LABELS: Readonly<Record<string, string>> = {
    Enfeebled: 'Indebolit', Drained: 'Risucchiat', Stupefied: 'Sbigottit', Quickened: 'Accelerat', Encumbered: 'Ingombrat',
    Helpful: 'Collaborativ', Unfriendly: 'Maldispost',
};
/** Etichetta di un link alla condizione che non dice il nome nuovo (vieta anche le rese vecchie senza grado). */
const badLabel = (condition: string) =>
    new RegExp(String.raw`@UUID\[Compendium\.pf2e\.conditionitems\.Item\.${condition}\]\{(?!${LABELS[condition]}[oaie]\b)[^}]*\}`, 'giu');
/**
 * Nome di una condizione attaccato al grado, «Indebolito1;» (revisione #491, M1: un replace_all che ha perso lo spazio finale).
 * Tutte le condizioni italiane, con le desinenze di genere e numero, maiuscole o minuscole; anche le rese vecchie.
 */
const GLUED_VALUE = /\b(?:Accecat|Rott|Maldestr|Occultat|Confus|Controllat|Abbagliat|Assordat|Condannat|Risucchiat|Prosciugat|Ingombrat|Sovraccaric|Infiacchit|Affascinat|Affaticat|Spaventat|Afferrat|Nascost|Immobilizzat|Osservat|Impreparat|Paralizzat|Pietrificat|Pron|Accelerat|Velocizzat|Trattenut|Nauseat|Rallentat|Stordit|Sbigottit|Stupefatt|Individuat|Inosservat|Ferit|Morent|Drenat|Indebolit|Debilitat)(?:[oaie]|h[ie])\d.{0,30}/giu;
/** Identificatori del codice, non testo a schermo: gli id della matrice k10 dell'audit («prosciugato2», «indebolito2»). */
const GLUED_VALUE_IDS = /^audit\/k10(?:Matrix|Lib)\.ts: /;

describe('enfeebled in italiano = «Indebolito»', () => {
    it('la guardia vede le rese vecchie (autocontrollo)', () => {
        expect('il bersaglio è Infiacchito per'.match(OLD_NAME)).toHaveLength(1);
        expect('diventa infiacchita 1 e'.match(OLD_NAME)).toHaveLength(1);
        expect('diventa debilitato 2 e'.match(OLD_NAME)).toHaveLength(1);
        expect('il bersaglio è Indebolito 1 per'.match(OLD_NAME)).toBeNull();
        expect('lascia la vittima indebolita.'.match(OLD_NAME)).toBeNull();
        expect('il Colpo Debilitante 2 volte'.match(OLD_NAME)).toBeNull();
        const link = '@UUID[Compendium.pf2e.conditionitems.Item.';
        expect(`${link}Enfeebled]{Debilitato}`.match(badLabel('Enfeebled'))).toHaveLength(1);
        expect(`${link}Enfeebled]{Infiacchito 2}`.match(badLabel('Enfeebled'))).toHaveLength(1);
        expect(`${link}Enfeebled]{Indebolite 2}`.match(badLabel('Enfeebled'))).toBeNull();
        expect(`${link}Encumbered]{Sovraccarico}`.match(badLabel('Encumbered'))).toHaveLength(1);
        expect(`${link}Helpful]{Disponibile}`.match(badLabel('Helpful'))).toHaveLength(1);
        const files = sourceFiles(SRC);
        expect(files.some(f => /spells\.it\.json$/.test(f))).toBe(true);
        expect(files.some(f => /oracleCurseEffects\.ts$/.test(f))).toBe(true);
    });

    it('nessun «Infiacchito» / «Debilitato N» come nome della condizione nei testi dell\'app', () => {
        expect(hits(OLD_NAME)).toEqual([]);
    });

    it('i link a una condizione rinominata, se hanno un\'etichetta, dicono il nome nuovo (accordo compreso)', () => {
        expect(Object.keys(LABELS).flatMap(condition => hits(badLabel(condition)))).toEqual([]);
    });

    it('nessun nome di condizione attaccato al grado («Indebolito1», «Risucchiata2») in ts, tsx e json', () => {
        // autocontrollo
        expect("it: 'Indebolito1; penalità".match(GLUED_VALUE)).toHaveLength(1);
        expect('diventa {Risucchiata2} e'.match(GLUED_VALUE)).toHaveLength(1);
        expect('è spaventati3 e'.match(GLUED_VALUE)).toHaveLength(1);
        expect('Sovraccarichi2'.match(GLUED_VALUE)).toHaveLength(1);
        expect("it: 'Indebolito 1; penalità".match(GLUED_VALUE)).toBeNull();
        expect('la Risucchiata 2 e Rotto a metà'.match(GLUED_VALUE)).toBeNull();
        expect(hits(GLUED_VALUE).filter(h => !GLUED_VALUE_IDS.test(h))).toEqual([]);
    });
});
