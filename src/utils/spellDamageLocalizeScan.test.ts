import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Controllo automatico: ogni uso di `localizeSpellDamage(` su un dato di INCANTESIMO passa dal filtro delle cure
 * (`stripHealingUntyped`, utils/spellHealingLabel.ts). Una cura non ha un tipo di danno: «Cura: 9d10+36 senza tipo» deve diventare
 * «9d10+36». `localizeSpellDamage` traduce soltanto («untyped» -> «senza tipo») e non conosce il tratto `healing`: chi la chiama sul
 * danno di un incantesimo senza filtrare mostra «senza tipo» accanto a una cura (schema ripetuto in 3 punti: B-basse G, L-e, SpellRow).
 *
 * Regola (sorgenti `.ts`/`.tsx` di `src`, test esclusi, commenti ignorati): ogni chiamata a `localizeSpellDamage(...)` deve stare
 * DENTRO le parentesi di una chiamata `stripHealingUntyped(...)` (come in SpellRow e SpellsPanel), oppure essere coperta da una
 * eccezione dell'elenco qui sotto, con file, numero ESATTO di chiamate, tipo e motivo.
 *  - 'non-incantesimo': armi, impulsi, mostri, posture: il dato non e' un incantesimo e «senza tipo» non e' una cura. Per queste
 *    l'argomento della chiamata non deve nominare un incantesimo (`spell…`): un incantesimo infilato in un file di eccezione fa fallire il test.
 *  - 'helper': l'helper che filtra (GlobalDiceDisplay.spellTitle.ts: localizza e poi filtra nella riga dopo).
 *  - 'TODO': un chiamante di incantesimi non filtrato, ancora da correggere (nessuno oggi).
 * Sono errori anche un riferimento a `localizeSpellDamage` che non e' una chiamata (passata come callback, importata con alias, ri-esportata):
 * il filtro non si puo' verificare, quindi la chiamata va scritta per esteso. Un import con alias (`import { localizeSpellDamage as lsd }`)
 * e' esso stesso il riferimento (le chiamate `lsd(...)` non si vedono).
 * Stesso controllo per gli inoltri che passano l'argomento invariato a `localizeSpellDamage`: `localizeStanceDamageType` (monkStances.ts)
 * e `qiDamageTypeLabel` (qiSpellDamageTypes.ts). Un nuovo inoltro dello stesso tipo si aggiunge a DAMAGE_LOCALIZERS. I chiamanti attuali
 * (MonkModal, SpellRow) sono nell'elenco eccezioni: passano una parola di tipo di danno, mai la formula di un incantesimo.
 *
 * Come si aggiunge un uso nuovo: su un dato di incantesimo, avvolgilo in `stripHealingUntyped(spell, localizeSpellDamage(...))` (o usa
 * `spellRollTitleFormula`); su un dato che non e' un incantesimo, aggiungi una eccezione 'non-incantesimo' con il motivo.
 *
 * Limiti: il rilevatore e' testuale (non segue la formula in una variabile passata a un'altra funzione: `const t = localizeSpellDamage(x);
 * return strip(t)` va in eccezione 'helper' come l'helper di GlobalDiceDisplay) e le parentesi dentro le stringhe non si contano.
 * Stringhe e commenti si riconoscono in un unico passaggio (stripComments): un `/*` in una stringa non nasconde il codice che segue.
 */

type ExceptionKind = 'non-incantesimo' | 'helper' | 'TODO';

interface LocalizeDamageException {
    /** Percorso relativo a `src`, con `/`. */
    file: string;
    /** Numero ESATTO di chiamate attese nel file: una chiamata in piu' (o in meno) fa fallire il test. */
    count: number;
    kind: ExceptionKind;
    reason: string;
}

const EXCEPTIONS: LocalizeDamageException[] = [
    { file: 'components/common/GlobalDiceDisplay.spellTitle.ts', count: 1, kind: 'helper', reason: 'spellRollTitleFormula: localizza la formula e nella riga dopo la filtra con stripHealingUntyped (anche per il pulsante «Cura»).' },

    { file: 'components/common/GlobalDiceDisplay.tsx', count: 4, kind: 'non-incantesimo', reason: 'weaponData: note di danno tipizzato extra (nel tiro e nel titolo dei pulsanti Danno/Critico, D4) e tipo di danno dell\'arma (i titoli dei pulsanti incantesimo passano da spellRollTitleFormula); il dettaglio del tiro moltiplicato (critico ×2 / triplo ×3, «(2d6 acido persistente) ×2», QA I-3 5c) è il testo del tiro, non il dato di un incantesimo, e il moltiplicato è sempre un danno (mai una cura).' },
    { file: 'components/common/PetAreaDamageRolls.tsx', count: 2, kind: 'non-incantesimo', reason: 'danni d\'area dei compagni (soffi, scoppi, cariche): UNA parola di tipo di danno nell\'etichetta del tiro e nel select del Soffio del Drago; sono capacità dei compagni, mai una cura (fix-supporto-compagni)' },
    { file: 'components/common/PetAttackRolls.tsx', count: 1, kind: 'non-incantesimo', reason: 'Colpi dei compagni (animale, eidolon, costrutto): tipo di danno nelle parti en/it dell\'etichetta del tiro (dell\'attacco, dei dadi di un altro tipo, delle spunte); sono attacchi senz\'armi, mai una cura (fix-danni-compagni)' },
    { file: 'utils/printCompanions.ts', count: 2, kind: 'non-incantesimo', reason: 'tipo di danno del dado aggiunto ai Colpi del costrutto (Potenziamento offensivo) e dei danni d\'area dei compagni, non un dato di incantesimo' },
    { file: 'utils/petStrikeText.ts', count: 6, kind: 'non-incantesimo', reason: 'testi dei Colpi dei compagni, comuni alla carta (PetAttackRolls) e alla stampa (printCompanions): tipo dei dadi e del danno piatto di una spunta, di Dilaniare, e la riga del danno (tipo dell\'attacco, dadi di un altro tipo, danno piatto di una regola); attacchi senz\'armi, mai una cura (fix-stampa-compagni)' },
    { file: 'utils/armedDamageTitle.ts', count: 2, kind: 'non-incantesimo', reason: 'title del danno della carta di un Colpo: localizza due parole di tipo di danno (quello dell\'arma e quello armato di Dazing Blow) per sostituirle nel testo, non una formula di incantesimo (fix QA giro F, punto 10)' },
    { file: 'utils/runePersistent.ts', count: 1, kind: 'non-incantesimo', reason: 'riga stampata del danno persistente di una runa d\'arma: localizza UNA parola di tipo di danno («sanguinamento»), non un dato di incantesimo' },
    { file: 'components/common/PersistentStrikeButtons.tsx', count: 1, kind: 'non-incantesimo', reason: 'pulsanti del danno persistente dei Colpi (armi, munizioni, talenti): il dato e\' di un Colpo, localizzano UNA parola di tipo di danno («fuoco») nel testo e nel titolo del pulsante, non una formula di incantesimo (lotto F1)' },
    { file: 'components/common/DamageFormula.tsx', count: 3, kind: 'non-incantesimo', reason: 'DamageFormula/DamageTypeIcon: localizzano solo la PAROLA del tipo di danno (slug → parola, per costruire la mappa parola→icona e il title/aria dell\'icona); non toccano mai la formula di un incantesimo.' },
    { file: 'components/desktop/BattleFormTab.tsx', count: 1, kind: 'non-incantesimo', reason: 'linguetta Forma: nota dei dadi extra di un altro tipo nell\'etichetta del tiro del danno di un Colpo di forma («(+1d6 spirituale)»); sono i dadi di un Colpo, mai una cura (fix-innati-7).' },
    { file: 'components/desktop/GMMonsterStatBlock.tsx', count: 2, kind: 'non-incantesimo', reason: 'tipo di danno di un attacco di un mostro (una parola: «(fuoco)» nell\'etichetta del tiro di danno e nelle sue parti en/it), mai la formula di un incantesimo.' },
    { file: 'components/desktop/SessionPanel.tsx', count: 1, kind: 'non-incantesimo', reason: 'registro dei tiri della sessione del GM: la formula di un tiro di DANNO condiviso («5 persistent acid» → «5 acido persistente»); le cure (tiri non di danno) restano com\'erano.' },
    { file: 'components/desktop/SpellRow.tsx', count: 1, kind: 'non-incantesimo', reason: 'qiDamageTypeLabel (inoltra a localizeSpellDamage): etichetta di UNA opzione nel select del tipo di danno di un incantesimo qi (una parola, mai la formula di una cura).' },
    { file: 'components/desktop/WeaponOptionsModal.tsx', count: 4, kind: 'non-incantesimo', reason: 'modale delle opzioni dell\'arma: tipo di danno delle voci, delle rune e anteprima del danno di un attacco con arma, e il suggerimento del campo «Tipo danno personalizzato» (il tipo dell\'arma).' },
    { file: 'components/browse/browseData.ts', count: 1, kind: 'non-incantesimo', reason: 'localizeMeta, chiave «browse.damage»: la riga si produce solo per le armi (getWeapons().map(... [\'browse.damage\', ...])); gli incantesimi non hanno quella chiave.' },
    { file: 'utils/strikeData.ts', count: 1, kind: 'non-incantesimo', reason: 'testo del danno di un colpo con arma (strike), con danno condizionale.' },
    { file: 'utils/weaponDamageLabel.ts', count: 1, kind: 'non-incantesimo', reason: 'tipo di danno dell\'arma tra parentesi nella riga danno.' },
    { file: 'components/desktop/spells/WandRollButtons.tsx', count: 2, kind: 'non-incantesimo', reason: 'tiri propri di una bacchetta nominata (lotto I3): il danno scritto nell\'Effect dell\'oggetto («1d6 persistent fire»), non quello dell\'incantesimo contenuto; localizzato per il pulsante e per le parti en/it del registro.' },
    { file: 'utils/impulseDamageTitle.ts', count: 1, kind: 'non-incantesimo', reason: 'tipo di danno di un impulso del cineticista («fuoco», «fuoco persistente»): un impulso non e\' un incantesimo di cura.' },
    { file: 'utils/monkStances.ts', count: 1, kind: 'non-incantesimo', reason: 'tipo di danno di un colpo senz\'armi di una postura del monaco (una parola, non una formula).' },
    { file: 'utils/monkWeapons.ts', count: 1, kind: 'non-incantesimo', reason: 'tipo di danno di un\'arma da monaco nella carta del modale (una parola, non una formula di incantesimo; lotto 2J).' },
    { file: 'utils/monsterTextIt.ts', count: 1, kind: 'non-incantesimo', reason: 'parola di tipo di danno nei testi dei mostri (fallback della tabella propria dei mostri).' },
    { file: 'components/desktop/ItemActivationsSection.tsx', count: 1, kind: 'non-incantesimo', reason: 'danno @Damage di un\'attivazione di oggetto, non un incantesimo.' },
    { file: 'utils/wizardSpellshape.ts', count: 1, kind: 'non-incantesimo', reason: 'arrivalTypeLabel (promemoria e chip di Arrivo Esplosivo/Ostentato, sf2-qa1 P2): UNA parola di tipo di danno, la stessa del select della barra (damage.<tipo>), mai la formula di un incantesimo.' },
    { file: 'utils/summonLocalization.ts', count: 1, kind: 'non-incantesimo', reason: 'actionTextIt: una sola parola di tipo di danno nel testo di Constrict di una creatura evocata (SF2 lotto D), non un incantesimo.' },
    { file: 'utils/bestiaryFamilies.ts', count: 4, kind: 'non-incantesimo', reason: 'Inghiottire Intero e Arma a Soffio (forme A e B) di un mostro del bestiario: UNA parola di tipo di danno (in due punti per ciascuna), mai la formula di un incantesimo.' },
    { file: 'utils/qiSpellDamageTypes.ts', count: 1, kind: 'non-incantesimo', reason: 'etichetta di UN tipo di danno nel select del tipo di un incantesimo qi («forza», «vitalita\'»): una sola parola, mai la formula con «senza tipo» di una cura.' },
];

/** Cartelle di `src` non scansionate (legacy Foundry escluso da tsconfig, dati JSON). */
const SKIP_PATHS = new Set(['data/module', 'data/scripts', 'data/util', 'data/pf2e', 'data/custom-items']);

const SRC_DIR = path.resolve(__dirname, '..');

function listSources(dir: string, rel = ''): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || SKIP_PATHS.has(relPath)) continue;
            out.push(...listSources(path.join(dir, entry.name), relPath));
        } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
            out.push(relPath);
        }
    }
    return out;
}

/**
 * Toglie commenti di blocco e di riga lasciando invariato il numero delle righe. Un solo passaggio sul testo, che riconosce insieme
 * stringhe e commenti: un `/*` dentro una stringa (glob `'../data/*.json'`, `'image/*'`) non apre un commento, e un apice dentro un
 * commento non apre una stringa. Stringhe con apici singoli/doppi finiscono alla riga (un apice in una regex non si propaga);
 * i template possono andare su piu' righe. Il carattere dopo `\` si salta (regex come `/\//`).
 */
function stripComments(source: string): string {
    let out = '';
    let i = 0;
    const blank = (text: string) => text.replace(/[^\n]/g, ' ');
    while (i < source.length) {
        const ch = source[i];
        const next = source[i + 1];
        if (ch === '/' && next === '*') {
            const end = source.indexOf('*/', i + 2);
            const stop = end === -1 ? source.length : end + 2;
            out += blank(source.slice(i, stop));
            i = stop;
        } else if (ch === '/' && next === '/') {
            let stop = source.indexOf('\n', i);
            if (stop === -1) stop = source.length;
            out += blank(source.slice(i, stop));
            i = stop;
        } else if (ch === '"' || ch === "'" || ch === '`') {
            let j = i + 1;
            while (j < source.length && source[j] !== ch && !(ch !== '`' && source[j] === '\n')) {
                if (source[j] === '\\') j++;
                j++;
            }
            const stop = Math.min(source.length, source[j] === ch ? j + 1 : j);
            out += source.slice(i, stop);
            i = stop;
        } else if (ch === '\\') {
            out += source.slice(i, i + 2);
            i += 2;
        } else {
            out += ch;
            i++;
        }
    }
    return out;
}

/** Le funzioni controllate: `localizeSpellDamage` e i suoi inoltri (stesso argomento, stesso risultato) in monkStances.ts e qiSpellDamageTypes.ts. */
const DAMAGE_LOCALIZERS = ['localizeSpellDamage', 'localizeStanceDamageType', 'qiDamageTypeLabel'];
const DAMAGE_LOCALIZER_RE = new RegExp(`\\b(?:${DAMAGE_LOCALIZERS.join('|')})\\b`, 'g');
const IMPORT_RE = /\bimport\s+(?:type\s+)?[\w$*\s,{}]+?\s+from\s*['"][^'"]+['"]/g;

/** Le dichiarazioni `import ... from '...'` (anche su piu' righe) diventano spazi: il nome importato non e' un uso. */
function blankImports(code: string): string {
    return code.replace(IMPORT_RE, (m) => m.replace(/[^\n]/g, ' '));
}

/** Un import con alias (`import { localizeSpellDamage as lsd }`): le chiamate `lsd(...)` non si vedono piu', quindi l'import stesso e' un riferimento. */
function findAliasedImports(code: string): Array<{ line: number; name: string }> {
    const aliased: Array<{ line: number; name: string }> = [];
    for (const m of code.matchAll(IMPORT_RE)) {
        const alias = new RegExp(`\\b(${DAMAGE_LOCALIZERS.join('|')})\\s+as\\s+[\\w$]+`).exec(m[0]);
        if (alias) aliased.push({ line: code.slice(0, m.index ?? 0).split('\n').length, name: alias[1] });
    }
    return aliased;
}

/** Testo tra le parentesi che iniziano in `open` (indice di `(`), con parentesi bilanciate; stringhe saltate. */
function balancedArgument(code: string, open: number): string {
    let depth = 0;
    let quote: string | null = null;
    for (let i = open; i < code.length; i++) {
        const ch = code[i];
        if (quote) {
            if (ch === '\\') i++;
            else if (ch === quote) quote = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === '`') quote = ch;
        else if (ch === '(') depth++;
        else if (ch === ')') {
            depth--;
            if (depth === 0) return code.slice(open + 1, i);
        }
    }
    return code.slice(open + 1);
}

/** Vero se l'indice sta dentro le parentesi di una chiamata `stripHealingUntyped(...)`. */
function isInsideStripHealing(code: string, index: number): boolean {
    let depth = 0;
    for (let i = index - 1; i >= 0; i--) {
        const ch = code[i];
        if (ch === ')') depth++;
        else if (ch === '(') {
            if (depth === 0) {
                if (/\bstripHealingUntyped\s*(?:<[^<>()]*>)?\s*$/.test(code.slice(0, i))) return true;
            } else {
                depth--;
            }
        }
    }
    return false;
}

interface DamageUse {
    line: number;
    kind: 'call' | 'reference';
    /** Quale funzione controllata e' usata. */
    name: string;
    /** Testo degli argomenti (solo per `call`). */
    argument: string;
    /** La chiamata sta dentro `stripHealingUntyped(...)`. */
    filtered: boolean;
}

function findLocalizeSpellDamageUses(source: string): DamageUse[] {
    const commentFree = stripComments(source);
    const uses: DamageUse[] = findAliasedImports(commentFree).map(({ line, name }) => ({ line, kind: 'reference' as const, name, argument: '', filtered: false }));
    const code = blankImports(commentFree);
    for (const m of code.matchAll(DAMAGE_LOCALIZER_RE)) {
        const index = m.index ?? 0;
        if (/\bfunction\s+$/.test(code.slice(0, index))) continue; // la definizione
        const line = code.slice(0, index).split('\n').length;
        const after = code.slice(index + m[0].length);
        const open = /^\s*(?:\?\.)?\s*\(/.exec(after);
        if (!open) {
            uses.push({ line, kind: 'reference', name: m[0], argument: '', filtered: false });
            continue;
        }
        const openIndex = index + m[0].length + open[0].length - 1;
        uses.push({ line, kind: 'call', name: m[0], argument: balancedArgument(code, openIndex).trim(), filtered: isInsideStripHealing(code, index) });
    }
    return uses.sort((a, b) => a.line - b.line);
}

describe('findLocalizeSpellDamageUses (il rilevatore)', () => {
    it('una chiamata dentro stripHealingUntyped e\' filtrata, anche annidata e su piu\' righe', () => {
        expect(findLocalizeSpellDamageUses('const a = stripHealingUntyped(spell, localizeSpellDamage(spell.damage, language));')).toMatchObject([{ kind: 'call', filtered: true }]);
        expect(findLocalizeSpellDamageUses('f(spell, f => stripHealingUntyped(spell, localizeSpellDamage(f, language)), t(\'x\'));')).toMatchObject([{ filtered: true }]);
        expect(findLocalizeSpellDamageUses('stripHealingUntyped(\n    spell,\n    localizeSpellDamage(g(spell.damage), language),\n)')).toMatchObject([{ filtered: true, argument: 'g(spell.damage), language' }]);
    });

    it('una chiamata diretta non filtrata e\' segnalata, con riga e argomento', () => {
        const uses = findLocalizeSpellDamageUses('const x = 1;\nconst d = localizeSpellDamage(spell.damage, language);\n');
        expect(uses).toEqual([{ line: 2, kind: 'call', name: 'localizeSpellDamage', argument: 'spell.damage, language', filtered: false }]);
        // dopo la chiusura di stripHealingUntyped la chiamata successiva non e' coperta
        expect(findLocalizeSpellDamageUses('a(stripHealingUntyped(s, x), localizeSpellDamage(y, l))')).toMatchObject([{ filtered: false }]);
        expect(findLocalizeSpellDamageUses('stripHealingUntyped(s, x); localizeSpellDamage(y, l);')).toMatchObject([{ filtered: false }]);
        // il filtro su una variabile intermedia non e' riconosciuto: va in eccezione 'helper'
        expect(findLocalizeSpellDamageUses('const t = localizeSpellDamage(f, l); return stripHealingUntyped(s, t);')).toMatchObject([{ filtered: false }]);
    });

    it('segnala come riferimento callback, alias e ri-esportazione; ignora import, definizione e commenti', () => {
        expect(findLocalizeSpellDamageUses('parts.map(localizeSpellDamage)')).toMatchObject([{ kind: 'reference' }]);
        expect(findLocalizeSpellDamageUses('const f = localizeSpellDamage;')).toMatchObject([{ kind: 'reference' }]);
        expect(findLocalizeSpellDamageUses("export { localizeSpellDamage } from './spellText';")).toMatchObject([{ kind: 'reference' }]);
        // un import con alias nasconde le chiamate `lsd(...)`: l'import stesso e' un riferimento (rosso)
        expect(findLocalizeSpellDamageUses("import { localizeSpellDamage as lsd } from '../utils/spellText';\nlsd(x);")).toMatchObject([{ line: 1, kind: 'reference', name: 'localizeSpellDamage' }]);
        expect(findLocalizeSpellDamageUses("import { a,\n    localizeSpellDamage as lsd,\n} from '../utils/spellText';")).toMatchObject([{ kind: 'reference' }]);
        expect(findLocalizeSpellDamageUses("import { qiDamageTypeLabel as label } from './qiSpellDamageTypes';\nlabel(spell.damage, l);")).toMatchObject([{ kind: 'reference', name: 'qiDamageTypeLabel' }]);
        expect(findLocalizeSpellDamageUses("export { localizeSpellDamage as lsd } from './spellText';")).toMatchObject([{ kind: 'reference' }]);
        // un import senza alias, anche su piu' righe, non e' un uso
        expect(findLocalizeSpellDamageUses("import {\n    a,\n    localizeSpellDamage,\n} from '../utils/spellText';")).toEqual([]);
        expect(findLocalizeSpellDamageUses("import { localizeSpellDamage } from '../utils/spellText';\nconst d = stripHealingUntyped(s, localizeSpellDamage(x, l));")).toMatchObject([{ kind: 'call', filtered: true }]);
        expect(findLocalizeSpellDamageUses('export function localizeSpellDamage(damage: string, language: string): string {')).toEqual([]);
        expect(findLocalizeSpellDamageUses('// localizeSpellDamage(spell.damage, l)\n/* localizeSpellDamage(x) */')).toEqual([]);
    });

    it("controlla anche gli inoltri di localizeSpellDamage (localizeStanceDamageType, qiDamageTypeLabel): senza filtro sono segnalati", () => {
        expect(findLocalizeSpellDamageUses('const l = qiDamageTypeLabel(spell.damage, language);')).toEqual([{ line: 1, kind: 'call', name: 'qiDamageTypeLabel', argument: 'spell.damage, language', filtered: false }]);
        expect(findLocalizeSpellDamageUses('x = localizeStanceDamageType(spell.damage, language);')).toMatchObject([{ kind: 'call', name: 'localizeStanceDamageType', filtered: false }]);
        expect(findLocalizeSpellDamageUses('stripHealingUntyped(spell, qiDamageTypeLabel(spell.damage, language))')).toMatchObject([{ kind: 'call', filtered: true }]);
        expect(findLocalizeSpellDamageUses('types.map(qiDamageTypeLabel)')).toMatchObject([{ kind: 'reference', name: 'qiDamageTypeLabel' }]);
        // la definizione e l'import semplice non sono usi
        expect(findLocalizeSpellDamageUses("import { qiDamageTypeLabel } from './q';\nexport function qiDamageTypeLabel(type: string) {")).toEqual([]);
    });

    it('un /* dentro una stringa non apre un commento: la chiamata diretta dopo resta visibile', () => {
        const glob = "const files = import.meta.glob('../data/pf2e/class-features/*.json');\nconst d = localizeSpellDamage(spell.damage, language);\n";
        expect(findLocalizeSpellDamageUses(glob)).toMatchObject([{ line: 2, kind: 'call', filtered: false }]);
        expect(findLocalizeSpellDamageUses("const t = 'image/*'; const d = localizeSpellDamage(spell.damage, l); /* fine */")).toMatchObject([{ kind: 'call', filtered: false }]);
        expect(findLocalizeSpellDamageUses('const t = `a/*b`;\nlocalizeSpellDamage(x, l);')).toMatchObject([{ line: 2, kind: 'call' }]);
        // un apice in un commento non apre una stringa; un commento vero resta ignorato
        expect(findLocalizeSpellDamageUses("// l'incantesimo non e'\nlocalizeSpellDamage(x, l);\n/* localizeSpellDamage(y) */ // localizeSpellDamage(z)")).toMatchObject([{ line: 2, kind: 'call' }]);
        // una regex con `\/\/` e un apice non nasconde il resto del file
        expect(findLocalizeSpellDamageUses("const re = /https?:\\/\\//; const q = /'/;\nlocalizeSpellDamage(x, l);")).toMatchObject([{ line: 2, kind: 'call' }]);
    });

    it('riconosce anche la chiamata su un namespace e quella opzionale', () => {
        expect(findLocalizeSpellDamageUses('spellText.localizeSpellDamage(spell.damage, l)')).toMatchObject([{ kind: 'call', filtered: false }]);
        expect(findLocalizeSpellDamageUses('fn?.localizeSpellDamage?.(spell.damage, l)')).toMatchObject([{ kind: 'call', filtered: false }]);
    });
});

describe('localizeSpellDamage su dati di incantesimo (filtro delle cure)', () => {
    const found = new Map<string, DamageUse[]>();
    for (const file of listSources(SRC_DIR)) {
        const uses = findLocalizeSpellDamageUses(readFileSync(path.join(SRC_DIR, file), 'utf8'));
        if (uses.length > 0) found.set(file, uses);
    }

    it('ogni chiamata e\' filtrata con stripHealingUntyped o coperta da una eccezione motivata, con il numero esatto', () => {
        const problems: string[] = [];
        for (const [file, uses] of found) {
            const exception = EXCEPTIONS.find((e) => e.file === file);
            for (const use of uses) {
                if (use.kind === 'reference') {
                    problems.push(`${file}:${use.line}  ${use.name} usata senza chiamarla (callback, import con alias o ri-esportazione): il filtro non si puo' verificare`);
                } else if (!use.filtered && !exception) {
                    problems.push(`${file}:${use.line}  ${use.name}(${use.argument.slice(0, 80)}) non filtrata e fuori dall'elenco`);
                } else if (!use.filtered && exception?.kind === 'non-incantesimo' && /\bspell/i.test(use.argument)) {
                    problems.push(`${file}:${use.line}  eccezione 'non-incantesimo' ma l'argomento nomina un incantesimo: ${use.name}(${use.argument.slice(0, 80)})`);
                }
            }
            if (exception) {
                const unfiltered = uses.filter((u) => u.kind === 'call' && !u.filtered).length;
                if (unfiltered !== exception.count) {
                    problems.push(`${file}  eccezione: attese ${exception.count} chiamate non filtrate, trovate ${unfiltered} (eccezione obsoleta o chiamata in piu')`);
                }
            }
        }
        for (const exception of EXCEPTIONS) {
            if (!found.has(exception.file)) problems.push(`${exception.file}  eccezione per un file che non usa piu' localizeSpellDamage`);
        }
        expect(problems, [
            'Su un dato di incantesimo avvolgi la chiamata: stripHealingUntyped(spell, localizeSpellDamage(formula, language)) (o usa spellRollTitleFormula).',
            'Su un dato che non e\' un incantesimo (arma, impulso, mostro) aggiungi una eccezione \'non-incantesimo\' con il motivo in questo test.',
            ...problems,
        ].join('\n')).toEqual([]);
    });

    it('le eccezioni sono motivate e nessuna e\' un chiamante di incantesimi lasciato non filtrato (TODO)', () => {
        for (const exception of EXCEPTIONS) {
            expect(exception.reason.length, exception.file).toBeGreaterThan(20);
            expect(exception.count, exception.file).toBeGreaterThan(0);
        }
        // Nessun TODO oggi: se ne serve uno, il motivo inizia con «TODO» e il tipo e' 'TODO'.
        for (const exception of EXCEPTIONS) {
            if (exception.kind === 'TODO') expect(exception.reason.startsWith('TODO')).toBe(true);
            else expect(exception.reason.startsWith('TODO')).toBe(false);
        }
    });

    it('lo stesso file non compare due volte nell\'elenco', () => {
        const files = EXCEPTIONS.map((e) => e.file);
        expect(new Set(files).size).toBe(files.length);
    });
});
