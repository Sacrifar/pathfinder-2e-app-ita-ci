/**
 * Elenchi di tipi di danno scritti nel codice dell'app (confronto audit↔bug, gruppo G5: A3 e C5). Lettura statica dei sorgenti, senza
 * caricare i dati di gioco: trova ogni elenco che nomina tipi di danno e dice quali voci non sono tipi di danno del Remaster.
 *
 * Perché tutti gli elenchi e non le sole tendine: molte scelte ricevono l'elenco da una funzione, e un elenco pulito non costa niente.
 * Chiede una riga (difetto o eccezione col motivo) solo un elenco che contiene un intruso.
 */
import ts from 'typescript';
import { DAMAGE_TYPE_SLUGS, PERSISTENT_DAMAGE_SLUGS, SPELL_DAMAGE_SLUGS, WEAPON_BASE_DAMAGE_SLUGS, damageTypeSlugOfWord, damageTypeSlugsExcept } from '../data/damageTypes';

/**
 * I tipi di danno del Remaster, scritti a mano dal manuale e non presi dalla tabella dell'app: Player Core, «Damage Types» (p. 409).
 * Fisici (contundente, perforante, tagliente, sanguinamento), energia (acido, freddo, elettricità, fuoco, sonoro, più vitalità e vuoto),
 * forza, spirituale, mentale, veleno. La precisione non è un tipo («using the same damage type»), «fisico» è una categoria, sacro ed
 * sacrilego sono tratti.
 */
export const TIPI_REMASTER: ReadonlySet<string> = new Set([
    'bludgeoning', 'piercing', 'slashing', 'bleed', 'acid', 'cold', 'electricity', 'fire', 'sonic', 'vitality', 'void', 'force', 'spirit', 'mental', 'poison',
]);

/** Voci che in un elenco non indicano un tipo: valgono ovunque. */
export const SENTINELLE: Readonly<Record<string, string>> = {
    '': 'voce vuota della tendina',
    none: '«nessuno»',
    custom: '«altro»: apre il campo libero',
    'weapon-damage': '«il tipo di danno dell\'arma» (Magus)',
    untyped: '«senza tipo»: l\'assenza di un tipo, non un tipo in più',
};

/** Parole che fanno riconoscere un elenco come elenco di tipi di danno: i tipi, quelli di prima del Remaster e ciò che vi si mescola. */
const SPIE: ReadonlySet<string> = new Set([
    ...TIPI_REMASTER, 'precision', 'untyped', 'holy', 'unholy', 'physical', 'nonlethal', 'positive', 'negative', 'good', 'evil', 'lawful', 'chaotic',
]);

const TABELLE: Readonly<Record<string, readonly string[]>> = {
    DAMAGE_TYPE_SLUGS, SPELL_DAMAGE_SLUGS, WEAPON_BASE_DAMAGE_SLUGS, PERSISTENT_DAMAGE_SLUGS,
};

/** Lo slug di una voce: le parole italiane (editor del GM) e le maiuscole (tendina delle resistenze) tornano allo slug inglese. */
export const slugDi = (voce: string): string => {
    const v = voce.trim().toLowerCase();
    return damageTypeSlugOfWord(v) ?? v;
};

export interface Elenco {
    /** `file#dichiarazione di primo livello` (per le `<select>` scritte a mano: `file#<select> valori`). */
    id: string;
    /** Tutte le voci, unite quando la stessa dichiarazione contiene più elenchi. */
    valori: string[];
}

const parseDi = (file: string, testo: string) => ts.createSourceFile(file, testo, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

function dichiarazioneAlta(nodo: ts.Node, sf: ts.SourceFile): string {
    for (let su: ts.Node | undefined = nodo; su; su = su.parent) {
        if (su.parent && ts.isSourceFile(su.parent)) {
            if (ts.isVariableStatement(su)) return su.declarationList.declarations[0].name.getText(sf);
            if ((ts.isFunctionDeclaration(su) || ts.isClassDeclaration(su)) && su.name) return su.name.text;
        }
    }
    return '(fuori da una dichiarazione)';
}

/** La stringa di una voce di elenco: scritta da sola, o nel campo `value`/`slug`/`id`/`key`/`type` di un oggetto. */
function voceDi(el: ts.Expression): string | undefined {
    if (ts.isStringLiteralLike(el)) return el.text;
    if (!ts.isObjectLiteralExpression(el)) return undefined;
    for (const p of el.properties) {
        if (ts.isPropertyAssignment(p) && /^(value|slug|id|key|type)$/.test(p.name.getText()) && ts.isStringLiteralLike(p.initializer)) return p.initializer.text;
    }
    return undefined;
}

const FILE_DELLE_TABELLE = 'src/data/damageTypes.ts';

/** Le voci di una tabella unica, solo per i nomi che sono davvero suoi (non `constructor` e simili). */
const tabella = (nome: string): readonly string[] | undefined => (Object.hasOwn(TABELLE, nome) ? TABELLE[nome] : undefined);

/** Le voci che uno `...qualcosa` porta dentro l'elenco quando viene dalla tabella unica. */
function vociDiTabella(espressione: ts.Expression): readonly string[] | undefined {
    if (ts.isIdentifier(espressione)) return tabella(espressione.text);
    if (ts.isCallExpression(espressione) && espressione.expression.getText() === 'damageTypeSlugsExcept') {
        return damageTypeSlugsExcept(...espressione.arguments.flatMap(a => (ts.isStringLiteralLike(a) ? [a.text] : [])));
    }
    return undefined;
}

/** Vero dentro una riga di import: nominare lì la tabella non vuol dire usarla. */
const eImport = (nodo: ts.Node): boolean => {
    for (let su: ts.Node | undefined = nodo; su; su = su.parent) if (ts.isImportDeclaration(su)) return true;
    return false;
};

/** Gli elenchi di un sorgente che nominano almeno due tipi di danno (o parole che vi si mescolano). */
export function elenchiDelSorgente(file: string, testo: string): Elenco[] {
    const sf = parseDi(file, testo);
    const trovati = new Map<string, string[]>();
    const aggiungi = (id: string, valori: readonly string[]) => {
        trovati.set(id, [...(trovati.get(id) ?? []), ...valori]);
    };
    const visita = (nodo: ts.Node): void => {
        if (ts.isArrayLiteralExpression(nodo)) {
            const valori: string[] = [];
            let daTabella = false;
            for (const el of nodo.elements) {
                if (ts.isSpreadElement(el)) {
                    const voci = vociDiTabella(el.expression);
                    if (voci) { daTabella = true; valori.push(...voci); }
                    continue;
                }
                const v = voceDi(el);
                if (v !== undefined) valori.push(v);
            }
            if (daTabella || valori.filter(v => SPIE.has(slugDi(v))).length >= 2) aggiungi(`${file}#${dichiarazioneAlta(nodo, sf)}`, valori);
        }
        if (ts.isJsxElement(nodo) && nodo.openingElement.tagName.getText(sf) === 'select') {
            const valori: string[] = [];
            const dentro = (n: ts.Node): void => {
                if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && n.tagName.getText(sf) === 'option') {
                    for (const a of n.attributes.properties) {
                        if (ts.isJsxAttribute(a) && a.name.getText(sf) === 'value' && a.initializer && ts.isStringLiteral(a.initializer)) valori.push(a.initializer.text);
                    }
                }
                ts.forEachChild(n, dentro);
            };
            dentro(nodo);
            if (valori.some(v => SPIE.has(slugDi(v)) && slugDi(v) !== 'untyped')) aggiungi(`${file}#<select> ${[...valori].sort().join(',')}`, valori);
        }
        // una tabella usata così com'è (da un componente, o con un altro nome in un modulo) è una tendina; il file che la definisce no
        if (file !== FILE_DELLE_TABELLE) {
            if (ts.isIdentifier(nodo) && !eImport(nodo) && !ts.isSpreadElement(nodo.parent)) {
                const voci = tabella(nodo.text);
                // più riferimenti alla stessa tabella nello stesso file sono lo stesso elenco: non si sommano
                if (voci) trovati.set(`${file}#tabella ${nodo.text}`, [...voci]);
            }
            if (ts.isCallExpression(nodo) && !ts.isSpreadElement(nodo.parent)) {
                const voci = vociDiTabella(nodo);
                if (voci) trovati.set(`${file}#${nodo.getText(sf)}`, [...voci]);
            }
        }
        ts.forEachChild(nodo, visita);
    };
    visita(sf);
    return [...trovati].map(([id, valori]) => ({ id, valori }));
}

/** Le voci di un elenco che non sono tipi di danno del Remaster né sentinelle: slug → quante volte è scritto. */
export function intrusi(elenco: Elenco): Map<string, number> {
    const fuori = new Map<string, number>();
    for (const v of elenco.valori.map(slugDi)) {
        if (!TIPI_REMASTER.has(v) && !Object.hasOwn(SENTINELLE, v)) fuori.set(v, (fuori.get(v) ?? 0) + 1);
    }
    return fuori;
}

/**
 * Il controllo inverso, per gli elenchi in cui si SCEGLIE il tipo di una resistenza (dichiarati uno per uno): i tipi del Remaster che
 * mancano, come `file#elenco|manca tipo` → 1. Un elenco dichiarato che la lettura non trova più va segnalato, non saltato.
 */
export function tipiMancanti(elenchi: readonly Elenco[], dichiarati: readonly string[]): { mancanti: Record<string, number>; nonTrovati: string[] } {
    const mancanti: Record<string, number> = {};
    const nonTrovati: string[] = [];
    for (const id of dichiarati) {
        const elenco = elenchi.find(e => e.id === id);
        if (!elenco) { nonTrovati.push(id); continue; }
        const presenti = new Set(elenco.valori.map(slugDi));
        for (const tipo of TIPI_REMASTER) if (!presenti.has(tipo)) mancanti[`${id}|manca ${tipo}`] = 1;
    }
    return { mancanti, nonTrovati };
}

interface Tabella { file: string; chiavi: string[]; valori: string[] }

/** Le tabelle di primo livello (`const NOME = { … }`) di un sorgente e i nomi letti con `Object.keys`, `entries` o `values`. */
function tabelleEUsi(file: string, testo: string): { tabelle: Map<string, Tabella>; usi: Array<{ nome: string; modo: string }> } {
    const sf = parseDi(file, testo);
    const tabelle = new Map<string, Tabella>();
    const usi: Array<{ nome: string; modo: string }> = [];
    for (const istruzione of sf.statements) {
        if (!ts.isVariableStatement(istruzione)) continue;
        for (const d of istruzione.declarationList.declarations) {
            if (!d.initializer || !ts.isObjectLiteralExpression(d.initializer)) continue;
            const proprieta = d.initializer.properties.filter(ts.isPropertyAssignment);
            tabelle.set(d.name.getText(sf), {
                file,
                chiavi: proprieta.map(p => (ts.isStringLiteralLike(p.name) || ts.isIdentifier(p.name) ? p.name.text : '')).filter(Boolean),
                valori: proprieta.flatMap(p => (ts.isStringLiteralLike(p.initializer) ? [p.initializer.text] : [])),
            });
        }
    }
    const visita = (nodo: ts.Node): void => {
        if (ts.isCallExpression(nodo) && ts.isPropertyAccessExpression(nodo.expression) && nodo.expression.expression.getText(sf) === 'Object'
            && /^(keys|entries|values)$/.test(nodo.expression.name.text) && nodo.arguments[0] && ts.isIdentifier(nodo.arguments[0])) {
            usi.push({ nome: nodo.arguments[0].text, modo: nodo.expression.name.text });
        }
        ts.forEachChild(nodo, visita);
    };
    visita(sf);
    return { tabelle, usi };
}

/** Un elenco nasce anche dalle chiavi (o dai valori) di una tabella letta con `Object.*`: la scelta dell'arma mentale, per esempio. */
function elenchiDalleTabelle(sorgenti: ReadonlyArray<{ file: string; testo: string }>): Elenco[] {
    const letti = sorgenti.map(s => ({ file: s.file, ...tabelleEUsi(s.file, s.testo) }));
    const perNome = new Map<string, Tabella[]>();
    for (const l of letti) for (const [nome, t] of l.tabelle) perNome.set(nome, [...(perNome.get(nome) ?? []), t]);
    const out = new Map<string, string[]>();
    // una tabella è un elenco di tipi se almeno metà delle voci lo sono: tra i domini del chierico «fire» e «void» sono nomi di dominio
    const spie = (voci: string[]) => {
        const n = voci.filter(v => SPIE.has(slugDi(v))).length;
        return n >= 2 && n * 2 >= voci.length;
    };
    for (const l of letti) {
        for (const { nome, modo } of l.usi) {
            // la tabella dello stesso file; se è importata, quella che porta quel nome (solo se è l'unica)
            const t = l.tabelle.get(nome) ?? (perNome.get(nome)?.length === 1 ? perNome.get(nome)![0] : undefined);
            if (!t) continue;
            if (modo !== 'values' && spie(t.chiavi)) out.set(`${t.file}#chiavi di ${nome}`, t.chiavi);
            if (modo !== 'keys' && spie(t.valori)) out.set(`${t.file}#valori di ${nome}`, t.valori);
        }
    }
    return [...out].map(([id, valori]) => ({ id, valori }));
}

/** `file#elenco|intruso` → quante volte, per tutti gli elenchi di un insieme di sorgenti. */
export function casiDeiSorgenti(sorgenti: Iterable<{ file: string; testo: string }>): { elenchi: Elenco[]; casi: Record<string, number> } {
    const tutti = [...sorgenti];
    const elenchi: Elenco[] = [...tutti.flatMap(s => elenchiDelSorgente(s.file, s.testo)), ...elenchiDalleTabelle(tutti)];
    const casi: Record<string, number> = {};
    for (const elenco of elenchi) {
        for (const [slug, n] of intrusi(elenco)) casi[`${elenco.id}|${slug}`] = (casi[`${elenco.id}|${slug}`] ?? 0) + n;
    }
    return { elenchi, casi };
}
