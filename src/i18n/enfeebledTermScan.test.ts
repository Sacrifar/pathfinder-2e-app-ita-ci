/**
 * Guardia (QA n241, gemella di drainedTermScan): la condizione Enfeebled in italiano è «Infiacchito» (glossario, «Condizioni
 * (nomi)»), con l'accordo («Infiacchita 2» per la creatura, «Infiacchite 2» per le creature). Le vecchie rese «Indebolito N» e
 * «Debilitato N» non devono tornare in nessun testo dell'app: traduzioni JSON, testi scritti a mano (maledizione dell'oracolo,
 * debilitazioni del ladro, rune). Restano liberi i verbi generici senza grado («lascia la vittima indebolita», «struttura
 * indebolita»), «Colpo Debilitante» e Weakened = «Indebolito» negli aggettivi dei nomi delle creature: nessuno è la condizione.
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
        for (const m of readFileSync(file, 'utf8').matchAll(re)) found.push(`${rel}: …${m[0]}…`);
    }
    return found;
}

/** Nome della condizione con una resa vecchia, seguito dal grado («Indebolito 1», «debilitato 2»). */
const OLD_NAME = /.{0,40}\b(?:[Ii]ndebolit|[Dd]ebilitat)[oaie]\s+\d.{0,30}/gu;
/** Etichetta di un link alla condizione Enfeebled che non dice «Infiacchito/a/i/e» (vieta anche «Indebolito» e «Debilitato» senza grado). */
const BAD_LABEL = /@UUID\[Compendium\.pf2e\.conditionitems\.Item\.Enfeebled\]\{(?!Infiacchit[oaie]\b)[^}]*\}/giu;
/**
 * Nome di una condizione attaccato al grado, «Infiacchito1;» (revisione #491, M1: un replace_all che ha perso lo spazio finale).
 * Tutte le condizioni italiane, con le desinenze di genere e numero, maiuscole o minuscole; anche le rese vecchie.
 */
const GLUED_VALUE = /\b(?:Accecat|Rott|Maldestr|Occultat|Confus|Controllat|Abbagliat|Assordat|Condannat|Prosciugat|Sovraccaric|Infiacchit|Affascinat|Affaticat|Spaventat|Afferrat|Nascost|Immobilizzat|Osservat|Impreparat|Paralizzat|Pietrificat|Pron|Velocizzat|Trattenut|Nauseat|Rallentat|Stordit|Stupefatt|Individuat|Inosservat|Ferit|Morent|Drenat|Indebolit|Debilitat)(?:[oaie]|h[ie])\d.{0,30}/giu;
/** Identificatori del codice, non testo a schermo: gli id della matrice k10 dell'audit («prosciugato2», «indebolito2»). */
const GLUED_VALUE_IDS = /^audit\/k10(?:Matrix|Lib)\.ts: /;

describe('enfeebled in italiano = «Infiacchito»', () => {
    it('la guardia vede le rese vecchie (autocontrollo)', () => {
        expect('il bersaglio è Indebolito 1 per'.match(OLD_NAME)).toHaveLength(1);
        expect('diventa debilitato 2 e'.match(OLD_NAME)).toHaveLength(1);
        expect('lascia la vittima indebolita.'.match(OLD_NAME)).toBeNull();
        expect('il Colpo Debilitante 2 volte'.match(OLD_NAME)).toBeNull();
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Enfeebled]{Debilitato}'.match(BAD_LABEL)).toHaveLength(1);
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Enfeebled]{Indebolito 2}'.match(BAD_LABEL)).toHaveLength(1);
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Enfeebled]{Infiacchite 2}'.match(BAD_LABEL)).toBeNull();
        const files = sourceFiles(SRC);
        expect(files.some(f => /spells\.it\.json$/.test(f))).toBe(true);
        expect(files.some(f => /oracleCurseEffects\.ts$/.test(f))).toBe(true);
    });

    it('nessun «Indebolito N» / «Debilitato N» come nome della condizione nei testi dell\'app', () => {
        expect(hits(OLD_NAME)).toEqual([]);
    });

    it('i link alla condizione Enfeebled con etichetta dicono «Infiacchito» (accordo compreso)', () => {
        expect(hits(BAD_LABEL)).toEqual([]);
    });

    it('nessun nome di condizione attaccato al grado («Infiacchito1», «Prosciugata2») in ts, tsx e json', () => {
        // autocontrollo
        expect("it: 'Infiacchito1; penalità".match(GLUED_VALUE)).toHaveLength(1);
        expect('diventa {Prosciugata2} e'.match(GLUED_VALUE)).toHaveLength(1);
        expect('è spaventati3 e'.match(GLUED_VALUE)).toHaveLength(1);
        expect('Sovraccarichi2'.match(GLUED_VALUE)).toHaveLength(1);
        expect("it: 'Infiacchito 1; penalità".match(GLUED_VALUE)).toBeNull();
        expect('la Prosciugata 2 e Rotto a metà'.match(GLUED_VALUE)).toBeNull();
        expect(hits(GLUED_VALUE).filter(h => !GLUED_VALUE_IDS.test(h))).toEqual([]);
    });
});
