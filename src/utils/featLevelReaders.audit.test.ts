/**
 * Audit (cricchetto): chi può leggere i talenti con `getActiveFeats(...)`, che NON filtra per livello.
 *
 * Perche': il builder tiene nell'elenco anche i talenti sopra il livello attuale (AGENTS.md, «Builder-mode invariant»): la voce resta, ma
 * non deve dare nessun effetto. `getActiveFeats` toglie solo gli archetipi inattivi (Archetipo Gratuito spento); il livello e' a carico
 * di chi legge. Chi RILEVA un talento per dargli un effetto passa da `getEffectiveFeats` (featSlotUsage.ts) o da
 * `characterHasEffectiveFeatId` (featIdMatch.ts): e' il caso di `hasTrickMagicItem` (docs/report/casi-mai-coperti.md) e dei 23 rilevatori
 * corretti in docs/report/rilevatori-livello.md (`featLevelDetectors.test.ts` li prova uno a uno).
 *
 * Cosa controlla (per FILE, come `rawFeatsReads.audit.test.ts`):
 * 1. ogni lettura del piano ha una ragione e un conteggio esatto. Un filtro di livello in linea non basta:
 *    non esclude i talenti che hanno perso la Dedizione. Per gli effetti si usa getEffectiveFeats.
 * 2. `characterHasFeatId` (possesso SENZA livello) non si usa fuori da featIdMatch.ts: i rilevatori usano `characterHasEffectiveFeatId`.
 *    Il filtro di una voce presa a mano per un elenco si scrive con `getActiveFeats` (e finisce in READERS).
 * 3. Il cricchetto non si aggira: gli import si leggono (`characterHasFeatId as x` e `getActiveFeats as x` sono rossi) e `getActiveFeats` si
 *    conta anche senza parentesi (`.map(getActiveFeats)`, `const f = getActiveFeats`). `scanSource` e' pura e provata con sorgenti finti.
 *
 * Ogni riga indica il numero di chiamate, il tipo e il motivo.
 * Sono esclusi i test, i dati grezzi (data/pf2e, module, scripts, util), `src/audit` e `utils/__fixtures__` (scaffolding di prova).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = join(process.cwd(), 'src');

const SKIP_PREFIXES = ['data/pf2e', 'data/module', 'data/scripts', 'data/util', 'audit/', 'utils/__fixtures__'];

/** File che DEFINISCONO i due helper: non sono lettori */
const DEFINITIONS = new Set(['utils/featSlotUsage.ts', 'utils/featIdMatch.ts']);

type Kind = 'elenco' | 'piano' | 'derivato';
type Entry = [count: number, kind: Kind, reason: string];

const READERS: Record<string, Entry> = {
    // --- Modali e pannelli ---
    'components/desktop/DruidModal.tsx': [3, 'elenco', 'schede dei talenti d\'ordine nel modale: mostra anche le voci pianificate'],
    'components/desktop/GuardianModal.tsx': [1, 'elenco', 'elenco dei talenti del Guardiano per livello; le posture usano gia\' getEffectiveFeats (riga sopra)'],
    'components/desktop/KineticistModal.tsx': [1, 'elenco', 'elenco delle voci nel modale della classe'],
    'components/desktop/NecromancerModal.tsx': [1, 'elenco', 'elenco delle voci nel modale della classe'],
    'components/desktop/RunesmithModal.tsx': [1, 'elenco', 'scheda talenti del modale (Fabbro delle Rune): elenco con anche le voci pianificate'],
    // --- Utilita' ---
    'utils/alchemicalCraftingFormulas.ts': [1, 'piano', 'opzioni di formule: «keep higher-level choices available in builder mode» (scritto nel modulo)'],
    'utils/archetypeChoiceOptions.ts': [1, 'piano', 'alimenta i selettori dei domini dell\'Oracolo (opzioni del piano); la focalizzazione dei domini passa da archetypeSpellFeats, che filtra'],
    'utils/archetypeDedication.ts': [6, 'piano', 'tracciamento e ordine delle Dedizioni su tutti i livelli (regole di scelta del piano)'],
    'utils/archetypeSpellFeats.ts': [1, 'piano', 'getOwnQiSpellFeats usa il piano per la casella della tradizione, gli effetti passano le voci efficaci'],
    'utils/championSimpleFeats.ts': [3, 'elenco', 'elenco e contatori dei talenti del Campione per livello: vedono anche le voci pianificate'],
    'utils/classFeatEntries.ts': [1, 'elenco', 'elenco delle voci nel modale della classe'],
    'utils/commanderTactics.ts': [1, 'piano', 'dedicationFolioGrowsAt legge le righe future del piano'],
    'utils/customPack.ts': [1, 'piano', 'avviso dei requisiti di un talento del Pacchetto Personale (non un effetto)'],
    'utils/druidSimpleFeats.ts': [2, 'elenco', 'elenchi e contatori d\'ordine e di classe: devono vedere anche le voci pianificate (scritto nel modulo)'],
    'utils/effectInstances.ts': [1, 'piano', 'livello minimo a cui l\'effetto e\' disponibile (Math.max col livello della voce): calcolo del piano'],
    'utils/featChoiceOptions.ts': [3, 'piano', 'predicati delle caselle, potenziamenti e risposte mancanti'],
    'utils/featFrequency.ts': [1, 'elenco', 'nota di frequenza di un talento mostrato (anche pianificato)'],
    'utils/featPlanChoices.ts': [5, 'piano', 'scelte future e potenziamenti, esotericChoices limita copie e gradi al livello corrente o del posto futuro'],
    'utils/featPredicates.ts': [1, 'piano', 'solo in modalità planning per le opzioni delle caselle future'],
    'utils/fighterSimpleFeats.ts': [3, 'elenco', 'elenco e contatori dei talenti del Guerriero per livello: vedono anche le voci pianificate'],
    'utils/investigatorSimpleFeats.ts': [1, 'elenco', 'elenco dei talenti di classe dell\'Investigatore (slot della sua classe): vede anche le voci pianificate'],
    'utils/magusSimpleFeats.ts': [1, 'elenco', 'contatore dei talenti del Magus per il riepilogo per livello'],
    'utils/multifariousMuse.ts': [1, 'elenco', 'contatore del builder («presa 3 volte»): una copia pianificata consuma comunque una delle tre prese (scritto nel modulo)'],
    'utils/oracleMysteryFeat.ts': [1, 'derivato', 'genera il talento concesso dal mistero: niente filtro di livello, o la voce apparirebbe e sparirebbe cambiando livello (scritto nel modulo, B723)'],
    'utils/oracleSimpleFeats.ts': [3, 'elenco', 'elenchi e contatori dei talenti dell\'Oracolo (modale e piano)'],
    'utils/prereqValidator.ts': [14, 'piano', 'prerequisiti: valutati sulla vista al livello dello slot (characterAtLevel) o come avvisi, compresa la Dedizione chiesta da un talento del Pacchetto Personale (provata in archetypeMembership.test.ts); hasVersatilePerformance (effetto) e\' gia\' passato a getEffectiveFeats'],
    'utils/rangerSimpleFeats.ts': [2, 'elenco', 'elenco e contatore dei talenti del Ranger per livello'],
    'utils/summonerEidolon.ts': [1, 'elenco', 'contatore delle evoluzioni mostrato nel modale dell\'Evocatore'],
    'utils/thaumaturgeSimpleFeats.ts': [1, 'elenco', 'elenco dei talenti di classe del Taumaturgo (slot della sua classe): vede anche le voci pianificate'],
    'utils/unmetFeatPrereqs.ts': [1, 'piano', 'avviso delle Dedizioni senza prerequisito (non un effetto)'],
    'utils/wizardSimpleFeats.ts': [2, 'elenco', 'elenco e contatore dei talenti di classe del Mago (slot della sua classe), anche per livello: vedono anche le voci pianificate'],
    'utils/wizardThesisTools.ts': [1, 'derivato', 'genera il talento Familiar concesso dalla tesi: niente filtro di livello (scritto nel modulo)'],
};

const countOf = (entry: Entry): number => entry[0];

/** Il codice di una riga senza il commento di coda; vuota per le righe di commento di blocco (`*`, `/*`) */
function codeOf(line: string): string {
    if (/^\s*(\/?\*)/.test(line)) return '';
    return line.replace(/\/\/.*$/, '');
}

interface SourceScan {
    /** occorrenze di `getActiveFeats` nel codice (chiamate E riferimenti senza parentesi, import esclusi) */
    active: number;
    /** `characterHasFeatId` presente nel codice o in un import (anche rinominato: `import { characterHasFeatId as x }`) */
    hasFeatId: boolean;
    /** `getActiveFeats as x` in un import: il nome nuovo non si vede piu' */
    aliased: boolean;
}

/**
 * Scansione di UN sorgente (pura: i test la provano con sorgenti finti). Gli import si leggono, non si saltano: un import rinominato
 * (`characterHasFeatId as hasActiveFeat`, `getActiveFeats as x`) farebbe sparire le chiamate dal conteggio per nome.
 */
export function scanSource(text: string): SourceScan {
    const code = text.split(/\r?\n/).map(codeOf).join('\n');
    // \r?\n: alcuni file del repo hanno le fine riga CRLF (con `\r` il `.*$` del commento di coda non arriva a fine riga)
    const importRe = /^\s*import\b[^;]*?\bfrom\s*['"][^'"]+['"]/gm;
    const imports = code.match(importRe) ?? [];
    const body = code.replace(importRe, '');
    const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;
    return {
        active: count(/\bgetActiveFeats\b/g, body),
        hasFeatId: /\bcharacterHasFeatId\b/.test(body) || imports.some(i => /\bcharacterHasFeatId\b/.test(i)),
        aliased: imports.some(i => /\bgetActiveFeats\s+as\b/.test(i)),
    };
}

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const rel = relative(SRC_ROOT, full).split(sep).join('/');
        if (SKIP_PREFIXES.some(p => rel === p || rel.startsWith(p.endsWith('/') ? p : `${p}/`))) continue;
        if (statSync(full).isDirectory()) sourceFiles(full, out);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !DEFINITIONS.has(rel)) out.push(full);
    }
    return out;
}

function scan(): { active: Record<string, number>; hasFeatId: string[]; aliased: string[] } {
    const active: Record<string, number> = {};
    const hasFeatId: string[] = [];
    const aliased: string[] = [];
    for (const file of sourceFiles(SRC_ROOT)) {
        const rel = relative(SRC_ROOT, file).split(sep).join('/');
        const found = scanSource(readFileSync(file, 'utf8'));
        if (found.active > 0) active[rel] = found.active;
        if (found.hasFeatId) hasFeatId.push(rel);
        if (found.aliased) aliased.push(rel);
    }
    return { active, hasFeatId, aliased };
}

describe('scanSource: i modi di aggirare il cricchetto (sorgenti finti)', () => {
    it('import rinominato di characterHasFeatId (anche su piu\' righe) e chiamata col nome nuovo', () => {
        expect(scanSource("import { characterHasFeatId as hasActiveFeat } from './featIdMatch';\nconst x = hasActiveFeat(c, 'a');").hasFeatId).toBe(true);
        expect(scanSource("import {\n    featIdMatches,\n    characterHasFeatId as hasActiveFeat,\n} from './featIdMatch';\n").hasFeatId).toBe(true);
        expect(scanSource("import { characterHasEffectiveFeatId as hasActiveFeat } from './featIdMatch';\nhasActiveFeat(c, 'a');").hasFeatId).toBe(false);
    });

    it('getActiveFeats rinominato in un import', () => {
        expect(scanSource("import { getActiveFeats as feats } from './featSlotUsage';\nfeats(c);").aliased).toBe(true);
        expect(scanSource("import {\n    getActiveFeats as feats,\n} from './featSlotUsage';").aliased).toBe(true);
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';").aliased).toBe(false);
    });

    it('getActiveFeats passato o salvato senza parentesi conta come lettura; l\'import e i commenti no', () => {
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';\nconst list = chars.map(getActiveFeats);").active).toBe(1);
        expect(scanSource("import { getActiveFeats } from './featSlotUsage';\nconst read = getActiveFeats;\nread(c);").active).toBe(1);
        expect(scanSource("import {\n    getActiveFeats,\n} from './featSlotUsage';\n// getActiveFeats(c) nel commento\n/**\n * getActiveFeats(c)\n */\nconst a = getActiveFeats(c) && getActiveFeats(d);").active).toBe(2);
        expect(scanSource("import { getEffectiveFeats } from './featSlotUsage';\nconst a = getEffectiveFeats(c);").active).toBe(0);
    });

    it('fine riga CRLF: il commento di coda non nasconde la riga dopo', () => {
        expect(scanSource("const a = 1; // nota\r\nconst b = getActiveFeats(c);\r\n").active).toBe(1);
    });
});

describe('lettori di talento senza filtro di livello (getActiveFeats)', () => {
    const { active, hasFeatId, aliased } = scan();

    it('anche nei moduli che definiscono gli helper non sfuggono nuovi lettori', () => {
        expect(scanSource(readFileSync(join(SRC_ROOT, 'utils/featSlotUsage.ts'), 'utf8')).active).toBe(2);
        expect(scanSource(readFileSync(join(SRC_ROOT, 'utils/featIdMatch.ts'), 'utf8')).active).toBe(0);
    });

    it('getActiveFeats non si importa con un altro nome (il nome nuovo non si vedrebbe piu\')', () => {
        expect(aliased).toEqual([]);
    });

    it('ogni file che chiama getActiveFeats e\' in READERS con il numero esatto di chiamate', () => {
        const fresh = Object.keys(active).filter(f => !(f in READERS))
            .map(f => `${f} (${active[f]} chiamate): usa getEffectiveFeats se rilevi un talento per dargli un effetto; altrimenti scrivi la ragione in READERS`);
        const wrong = Object.keys(active).filter(f => f in READERS && active[f] !== countOf(READERS[f]))
            .map(f => `${f}: ${active[f]} chiamate, in READERS ne risultano ${countOf(READERS[f])}: la chiamata nuova filtra il livello o e' un elenco? Aggiorna la riga solo dopo averlo deciso`);
        expect([...fresh, ...wrong]).toEqual([]);
    });

    it('nessuna riga di READERS e\' vecchia (file migrato o sparito)', () => {
        const stale = Object.keys(READERS).filter(f => !(f in active)).map(f => `${f}: nessuna chiamata a getActiveFeats, togli la riga`);
        expect(stale).toEqual([]);
    });

    it('ogni lettura del piano ha un motivo esplicito', () => {
        const noReason = Object.entries(READERS).filter(([, e]) => e[2].trim().length < 15).map(([f]) => f);
        expect(noReason).toEqual([]);
    });

    it('characterHasFeatId (possesso senza livello) non si usa fuori da featIdMatch.ts: i rilevatori usano characterHasEffectiveFeatId', () => {
        expect(hasFeatId).toEqual([]);
    });
});
