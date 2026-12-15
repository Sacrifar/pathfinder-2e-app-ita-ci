/**
 * Eccezioni del banco (fase 9, lotto L4), a cricchetto: ogni voce di eccezioni.json ha un motivo e una prova positiva, il loro
 * numero è quello scritto qui e una classe certificata non ne ha. Che ogni voce sia ancora vera lo dice lo strato che la usa,
 * con `confrontaEccezioni` (progetto del banco, §2.4).
 *
 * LIMITE DELLA PROVA POSITIVA (modello di minaccia): la lettura dei titoli protegge dagli ERRORI ONESTI di chi scrive una
 * prova (un test spento, un titolo che non esiste, un file che non gira, un titolo ambiguo). NON protegge da chi vuole
 * aggirarla di proposito: forme come `arguments[0].skip()`, `ctx.task.context.skip()`, `task.pending = true`,
 * `const { only } = it`, una funzione generatrice o un `it` ridichiarato in un'espressione di funzione nominata non sono
 * inseguite una per una. Chi vuole davvero un verde falso lo ottiene; che la
 * prova provi l'eccezione resta alla revisione.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { caricaEccezioni, confrontaEccezioni, validaEccezioni, type Classe, type Eccezione } from './atteso.schema';

/**
 * Regola del cricchetto: si alza solo nella stessa modifica che aggiunge la voce (lotti L5 e L9), ogni voce nuova con il suo
 * test positivo; si abbassa quando una voce si chiude.
 */
const NUMERO_VOCI = 0;
const CERTIFICATE: Classe[] = [];

const radice = fileURLToPath(new URL('../..', import.meta.url));
/** I sorgenti d'esempio dei test sono scritti come un file vero: con l'import di vitest, se non ne hanno già uno. */
const completo = (sorgente: string): string => (/^import /m.test(sorgente) ? sorgente : `import { describe, it, test } from 'vitest';\n${sorgente}`);

/*
 * Lettura dei titoli dei test: una LISTA BIANCA. Un titolo conta solo se il test si registra di sicuro: istruzione che sta
 * direttamente nel file o nel corpo di un `describe` semplice, chiamata `it`/`test` scritta per esteso con il titolo scritto sul
 * posto e la funzione scritta sul posto. Ogni altra forma (if, cicli, funzioni, tabelle che non si leggono, opzioni che non si
 * leggono, `skip` chiamato dal contesto, file che non si legge) non dà titoli: l'errore va sempre verso il rosso. Non si
 * inseguono le forme che spengono un test: si riconoscono le poche che lo accendono.
 */
type Funzione = ts.ArrowFunction | ts.FunctionExpression;
const eFunzione = (n: ts.Expression | undefined): n is Funzione => !!n && (ts.isArrowFunction(n) || ts.isFunctionExpression(n));
const nomeDiProprieta = (n: ts.PropertyName): string | null => (ts.isIdentifier(n) || ts.isStringLiteralLike(n) ? n.text : null);

/** Opzioni scritte sul posto che non spengono nulla: `skip`/`todo` solo se `false`, nessuna chiave che non si conosca. */
function opzioniSemplici(n: ts.Expression | undefined): boolean {
    if (!n || !ts.isObjectLiteralExpression(n)) return false;
    return n.properties.every((p) => {
        if (!ts.isPropertyAssignment(p)) return false;
        const chiave = nomeDiProprieta(p.name);
        if (chiave === 'skip' || chiave === 'todo') return p.initializer.kind === ts.SyntaxKind.FalseKeyword;
        // `retry`/`repeats` solo come numero scritto senza segno: con -1 il test non gira (rilievo 7).
        if (chiave === 'retry' || chiave === 'repeats') return ts.isNumericLiteral(p.initializer);
        return chiave === 'timeout';
    });
}

/** `(titolo, funzione)`, con in più opzioni semplici prima o dopo la funzione o un tempo massimo dopo. */
function chiamataSemplice(argomenti: ts.NodeArray<ts.Expression>, titoloLibero = false) {
    const [titolo, secondo, terzo] = argomenti;
    if (!titolo || argomenti.length > 3 || (!titoloLibero && !ts.isStringLiteralLike(titolo))) return null;
    const funzione = eFunzione(secondo) ? secondo : eFunzione(terzo) && opzioniSemplici(secondo) ? terzo : null;
    if (!funzione) return null;
    const resto = funzione === secondo ? terzo : secondo;
    if (resto && !opzioniSemplici(resto) && !(resto === terzo && ts.isNumericLiteral(resto))) return null;
    return { titolo, funzione };
}

/**
 * Il contesto del test (`ctx`) si può usare solo come `ctx.<qualcosa che non sia skip>` o destrutturato senza `skip` né `...`:
 * ogni altro uso (passarlo, assegnarlo a un altro nome, `ctx['skip']`) può chiamare `skip` e il test si salta da solo.
 */
function usaIlContestoPerAltro(funzione: Funzione): boolean {
    let altro = false;
    for (const parametro of funzione.parameters) {
        if (ts.isObjectBindingPattern(parametro.name)) {
            // Il nome si legge anche scritto fra virgolette (`{ 'skip': salta }`); una chiave calcolata non si legge: pericolosa (rilievo 2).
            const pericoloso = (e: ts.BindingElement) => {
                if (e.dotDotDotToken || ts.isComputedPropertyName(e.propertyName ?? e.name) || ts.isObjectBindingPattern(e.name) || ts.isArrayBindingPattern(e.name)) return true;
                return nomeDiProprieta((e.propertyName ?? e.name) as ts.PropertyName) === 'skip';
            };
            if (parametro.name.elements.some(pericoloso)) altro = true;
            continue;
        }
        if (!ts.isIdentifier(parametro.name)) {
            altro = true;
            continue;
        }
        const nome = parametro.name.text;
        const visita = (n: ts.Node): void => {
            const padre = n.parent;
            if (ts.isIdentifier(n) && n.text === nome) {
                const comeCampoAltrui = ts.isPropertyAccessExpression(padre) && padre.name === n;
                const comeChiave = ts.isPropertyAssignment(padre) && padre.name === n;
                const usoSicuro = ts.isPropertyAccessExpression(padre) && padre.expression === n && padre.name.text !== 'skip';
                if (!comeCampoAltrui && !comeChiave && !usoSicuro) altro = true;
            }
            ts.forEachChild(n, visita);
        };
        visita(funzione.body);
    }
    return altro;
}

/** Valore di un letterale scritto sul posto (testo, numero, vero, falso, nullo); `undefined` se non lo è. */
function letterale(n: ts.Expression): { valore: string | number | boolean | null } | undefined {
    if (ts.isStringLiteralLike(n)) return { valore: n.text };
    if (ts.isNumericLiteral(n)) return { valore: Number(n.text) };
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(n.operand)) return { valore: -Number(n.operand.text) };
    if (n.kind === ts.SyntaxKind.TrueKeyword) return { valore: true };
    if (n.kind === ts.SyntaxKind.FalseKeyword) return { valore: false };
    if (n.kind === ts.SyntaxKind.NullKeyword) return { valore: null };
    return undefined;
}

/** Una riga di tabella: un valore o un elenco di valori scritti sul posto. Le righe a oggetto non si leggono. */
type Riga = { argomenti: unknown[] };

function leggiRiga(n: ts.Expression): Riga | null {
    const semplice = letterale(n);
    if (semplice) return { argomenti: [semplice.valore] };
    if (ts.isArrayLiteralExpression(n)) {
        const valori = n.elements.map(letterale);
        return valori.every(Boolean) ? { argomenti: valori.map((v) => v!.valore) } : null;
    }
    return null;
}

/**
 * Il titolo di un caso come lo scrive vitest 2.1.9 (`formatTitle` di @vitest/runner e `format` di @vitest/utils): `%#` è
 * l'indice, si leggono tanti valori quanti `%` ci sono nel modello, `%s %d %i %f %j %c %%` si formattano, i valori che avanzano
 * si accodano separati da uno spazio, un `-0` davanti a un `%f` lo fa scrivere «-0» come fa il runner. `%o` e `%O` non si riproducono: nessun titolo.
 */
function titoloDelCaso(modello: string, riga: Riga, indice: number): string | null {
    let t = modello;
    if (t.includes('%#')) t = t.replace(/%%/g, '__vitest_escaped_%__').replace(/%#/g, String(indice)).replace(/__vitest_escaped_%__/g, '%%');
    const conteggio = t.split('%').length - 1;
    // Come `formatTitle`: l'i-esimo `%f` prende un «-» se l'i-esimo VALORE della riga (non quello che il segnaposto consuma) è -0.
    let volteF = 0;
    t = t.replace(/%f/g, () => (Object.is(riga.argomenti[volteF++], -0) ? '-%f' : '%f'));
    const valori = riga.argomenti.slice(0, conteggio);
    let i = 0;
    let illeggibile = false;
    let titolo = t.replace(/%[sdjifoOc%]/g, (x) => {
        if (x === '%%') return '%';
        if (i >= valori.length) return x;
        const valore = valori[i++];
        switch (x) {
            case '%s': return Object.is(valore, -0) ? '-0' : String(valore);
            case '%d': return Number(valore).toString();
            case '%i': return Number.parseInt(String(valore)).toString();
            case '%f': return Number.parseFloat(String(valore)).toString();
            case '%j': return JSON.stringify(valore);
            case '%c': return '';
            default: illeggibile = true; return x;
        }
    });
    for (; i < valori.length; i++) titolo += ` ${valori[i]}`;
    return illeggibile ? null : titolo;
}

/** Un titolo per caso di una tabella scritta sul posto; se una riga non si legge, nessuno. */
function titoliDellaTabella(modello: string, tabella: ts.Expression | undefined): string[] {
    if (!tabella || !ts.isArrayLiteralExpression(tabella)) return [];
    const righe = tabella.elements.map(leggiRiga);
    if (righe.some((r) => r === null)) return [];
    const titoli = righe.map((r, i) => titoloDelCaso(modello, r!, i));
    return titoli.some((t) => t === null) ? [] : (titoli as string[]);
}

const eIdentificatore = (n: ts.Expression, ...nomi: string[]): boolean => ts.isIdentifier(n) && nomi.includes(n.text);
const eEach = (n: ts.Expression): boolean =>
    ts.isPropertyAccessExpression(n) && eIdentificatore(n.expression, 'it', 'test') && n.name.text === 'each';

/** `it`, `test` e `describe` sono quelli di vitest solo se importati da lì con il loro nome e mai ridichiarati nel file. */
function nomiDiVitest(file: ts.SourceFile): Set<string> {
    const nomi = new Set<string>();
    for (const istruzione of file.statements) {
        if (!ts.isImportDeclaration(istruzione) || !ts.isStringLiteral(istruzione.moduleSpecifier) || istruzione.moduleSpecifier.text !== 'vitest') continue;
        const legami = istruzione.importClause?.namedBindings;
        if (istruzione.importClause?.isTypeOnly || !legami || !ts.isNamedImports(legami)) continue;
        for (const e of legami.elements) if (!e.isTypeOnly && !e.propertyName) nomi.add(e.name.text);
    }
    const ridichiara = (nome: ts.Node | undefined) => {
        if (nome && ts.isIdentifier(nome)) nomi.delete(nome.text);
        else if (nome && (ts.isObjectBindingPattern(nome) || ts.isArrayBindingPattern(nome))) {
            nome.elements.forEach((e) => ts.isBindingElement(e) && ridichiara(e.name));
        }
    };
    const visita = (n: ts.Node): void => {
        if (ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) ridichiara(n.name);
        ts.forEachChild(n, visita);
    };
    visita(file);
    return nomi;
}

/** L'identificatore da cui parte una catena `it.concurrent.only(...)`, `describe['only'](...)`, `it.each(x)(...)`. */
function radiceDellaCatena(n: ts.Expression): string | null {
    let corrente: ts.Expression = n;
    for (;;) {
        if (ts.isIdentifier(corrente)) return corrente.text;
        if (ts.isPropertyAccessExpression(corrente) || ts.isElementAccessExpression(corrente)) corrente = corrente.expression;
        else if (ts.isCallExpression(corrente)) corrente = corrente.expression;
        else return null;
    }
}
const DEL_TEST = ['it', 'test', 'describe', 'suite'];
const GANCI = ['beforeAll', 'beforeEach', 'afterAll', 'afterEach'];

/**
 * I nomi con cui il file usa quelli di vitest in `base`: il nome stesso, quello con cui è importato da 'vitest' (`import { test as
 * spec }`) e quello di un import «tutto» (`import * as v`, usato come `v.it`). Più nomi del dovuto: l'errore va verso il rosso.
 */
function nomiLocaliDi(file: ts.SourceFile, base: string[]): { nomi: Set<string>; spazi: Set<string> } {
    const nomi = new Set(base);
    const spazi = new Set<string>();
    for (const istruzione of file.statements) {
        if (!ts.isImportDeclaration(istruzione) || !ts.isStringLiteral(istruzione.moduleSpecifier) || istruzione.moduleSpecifier.text !== 'vitest') continue;
        const legami = istruzione.importClause?.namedBindings;
        if (!legami) continue;
        if (ts.isNamespaceImport(legami)) spazi.add(legami.name.text);
        else for (const e of legami.elements) if (base.includes((e.propertyName ?? e.name).text)) nomi.add(e.name.text);
    }
    return { nomi, spazi };
}

/**
 * Un `.only` (o `['only']`) di `it`, `test`, `describe` o `suite` (anche importati con un altro nome), oppure l'opzione
 * `{ only: true }` passata a una loro chiamata, scritta sul posto o in una `const` del file: gli altri test del file si saltano.
 * Un campo `only` di un dato qualunque non conta.
 */
function haUnSoloQuesto(file: ts.SourceFile): boolean {
    const { nomi, spazi } = nomiLocaliDi(file, DEL_TEST);
    const delTest = (n: ts.Expression) => {
        const radice = radiceDellaCatena(n) ?? '';
        return nomi.has(radice) || spazi.has(radice);
    };
    // Le `const` del file scritte come oggetto: `const opts = { only: true }; it('x', opts, ...)`.
    const oggetti = new Map<string, ts.ObjectLiteralExpression>();
    const raccoglie = (n: ts.Node): void => {
        if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && ts.isObjectLiteralExpression(n.initializer)) oggetti.set(n.name.text, n.initializer);
        ts.forEachChild(n, raccoglie);
    };
    raccoglie(file);
    const acceso = (oggetto: ts.ObjectLiteralExpression) => oggetto.properties.some((p) => {
        const nome = p.name ? nomeDiProprieta(p.name as ts.PropertyName) : null;
        return nome === 'only' && !(ts.isPropertyAssignment(p) && p.initializer.kind === ts.SyntaxKind.FalseKeyword);
    });
    let trovato = false;
    const visita = (n: ts.Node): void => {
        if (ts.isPropertyAccessExpression(n) && n.name.text === 'only' && delTest(n.expression)) trovato = true;
        if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && n.argumentExpression.text === 'only' && delTest(n.expression)) trovato = true;
        if (ts.isCallExpression(n) && delTest(n.expression)) {
            for (const a of n.arguments) {
                const oggetto = ts.isObjectLiteralExpression(a) ? a : ts.isIdentifier(a) ? oggetti.get(a.text) : undefined;
                if (oggetto && acceso(oggetto)) trovato = true;
            }
        }
        ts.forEachChild(n, visita);
    };
    visita(file);
    return trovato;
}

/** Un gancio che non si legge (non una funzione scritta sul posto) o che usa il contesto per altro che `ctx.<non skip>`: può saltare i test. */
function haGanciPericolosi(file: ts.SourceFile): boolean {
    const { nomi, spazi } = nomiLocaliDi(file, GANCI);
    let trovato = false;
    const visita = (n: ts.Node): void => {
        const chiamato = ts.isCallExpression(n) ? n.expression : null;
        const eGancio = !!chiamato && (
            (ts.isIdentifier(chiamato) && nomi.has(chiamato.text))
            || (ts.isPropertyAccessExpression(chiamato) && ts.isIdentifier(chiamato.expression) && spazi.has(chiamato.expression.text) && GANCI.includes(chiamato.name.text)));
        if (eGancio) {
            const [funzione] = (n as ts.CallExpression).arguments;
            if (!eFunzione(funzione) || usaIlContestoPerAltro(funzione)) trovato = true;
        }
        ts.forEachChild(n, visita);
    };
    visita(file);
    return trovato;
}

/** Un `return` dentro l'istruzione (non in una funzione annidata): se la condizione è vera, quello che segue non si registra. */
function haUnReturn(n: ts.Node): boolean {
    if (ts.isReturnStatement(n)) return true;
    if (ts.isFunctionLike(n)) return false;
    return ts.forEachChild(n, (figlio) => (haUnReturn(figlio) ? true : undefined)) ?? false;
}

/**
 * Si raccoglie dall'alto fino al primo `return`, anche se sta in un `if` (la condizione può essere vera): quello che segue non
 * si registra. Un `throw` al livello del file o del corpo di
 * un gruppo fa fallire la raccolta di vitest, anche per i test che lo precedono: `false` = nessun titolo vale.
 */
function raccogli(istruzioni: ts.NodeArray<ts.Statement>, titoli: string[], vitest: Set<string>): boolean {
    const e = (n: ts.Expression, ...nomi: string[]) => eIdentificatore(n, ...nomi) && vitest.has((n as ts.Identifier).text);
    for (const istruzione of istruzioni) {
        if (ts.isThrowStatement(istruzione)) return false;
        if (ts.isReturnStatement(istruzione) || (ts.isIfStatement(istruzione) && haUnReturn(istruzione))) return true;
        if (!ts.isExpressionStatement(istruzione) || !ts.isCallExpression(istruzione.expression)) continue;
        const chiamata = istruzione.expression;
        const chiamato = chiamata.expression;
        if (e(chiamato, 'describe')) {
            const semplice = chiamataSemplice(chiamata.arguments, true);
            if (semplice && ts.isBlock(semplice.funzione.body) && !raccogli(semplice.funzione.body.statements, titoli, vitest)) return false;
        } else if (e(chiamato, 'it', 'test')) {
            const semplice = chiamataSemplice(chiamata.arguments);
            if (semplice && !usaIlContestoPerAltro(semplice.funzione)) titoli.push((semplice.titolo as ts.StringLiteralLike).text);
        } else if (ts.isCallExpression(chiamato) && eEach(chiamato.expression) && vitest.has((chiamato.expression as ts.PropertyAccessExpression).expression.getText())) {
            // In una tabella i parametri sono i valori della riga, non il contesto.
            const semplice = chiamataSemplice(chiamata.arguments);
            if (semplice) titoli.push(...titoliDellaTabella((semplice.titolo as ts.StringLiteralLike).text, chiamato.arguments[0]));
        }
    }
    return true;
}

/**
 * Titoli dei test che girano in un sorgente (`nomeFile` decide `.ts` o `.tsx`). Commenti, stringhe, `skip`, `todo`, `.only`,
 * opzioni che spengono o che non si leggono, tabelle vuote, gruppi condizionati, nomi che non sono quelli di vitest, ganci che
 * possono saltare i test, un `throw` e quello che segue un `return` non danno titoli; una tabella dà un titolo per caso.
 */
function titoliDiTest(sorgente: string, nomeFile: string): string[] {
    const sintassi = ts.transpileModule(sorgente, {
        fileName: nomeFile, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve },
    }).diagnostics ?? [];
    if (sintassi.length) return [];
    const file = ts.createSourceFile(nomeFile, sorgente, ts.ScriptTarget.Latest, true, nomeFile.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    if (haUnSoloQuesto(file) || haGanciPericolosi(file)) return [];
    const titoli: string[] = [];
    return raccogli(file.statements, titoli, nomiDiVitest(file)) ? titoli : [];
}

/**
 * Ogni titolo scritto come primo argomento di una chiamata di `it`/`test` in QUALUNQUE forma (`it.concurrent`, `it.skip`,
 * `it.each(...)`, importati con un altro nome), anche se la lista bianca non la legge: serve solo a contare i titoli uguali.
 */
function titoliScrittiInQualunqueForma(sorgente: string, nomeFile: string): string[] {
    const file = ts.createSourceFile(nomeFile, sorgente, ts.ScriptTarget.Latest, true, nomeFile.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const { nomi, spazi } = nomiLocaliDi(file, ['it', 'test']);
    const titoli: string[] = [];
    const visita = (n: ts.Node): void => {
        if (ts.isCallExpression(n)) {
            const radice = radiceDellaCatena(n.expression) ?? '';
            const [titolo] = n.arguments;
            if ((nomi.has(radice) || spazi.has(radice)) && titolo && ts.isStringLiteralLike(titolo)) titoli.push(titolo.text);
        }
        ts.forEachChild(n, visita);
    };
    visita(file);
    return titoli;
}

/** Un glob delle configurazioni di vitest (`**`, `*`, `{a,b}`, il resto è testo) come espressione regolare; `null` se ha altro. */
function globInRegex(glob: string): RegExp | null {
    if (/[?[\]()!+@]/.test(glob)) return null;
    const corpo = glob
        .replace(/[.^$|\\]/g, '\\$&')
        .replace(/\*\*\//g, '').replace(/\*\*/g, '').replace(/\*/g, '[^/]*')
        .replace(//g, '(?:.*/)?').replace(//g, '.*')
        .replace(/\{([^{}]*)\}/g, (_t, alternative: string) => `(?:${alternative.split(',').join('|')})`);
    return new RegExp(`^${corpo}$`);
}

/** `include` ed `exclude` di una configurazione di vitest, letti dal sorgente (soltanto elenchi di testi scritti sul posto). */
function elenchiDellaConfigurazione(sorgente: string): { include: string[]; exclude: string[] } {
    const file = ts.createSourceFile('vitest.config.ts', sorgente, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const trovati: Record<'include' | 'exclude', string[]> = { include: [], exclude: [] };
    const visita = (n: ts.Node): void => {
        if (ts.isPropertyAssignment(n) && ts.isArrayLiteralExpression(n.initializer)) {
            const nome = nomeDiProprieta(n.name);
            if (nome === 'include' || nome === 'exclude') trovati[nome].push(...n.initializer.elements.filter(ts.isStringLiteralLike).map((x) => x.text));
        }
        ts.forEachChild(n, visita);
    };
    visita(file);
    return trovati;
}

/** Le configurazioni che eseguono test senza servizi esterni (quella dell'emulatore di Firestore no). */
const CONFIGURAZIONI = ['vitest.config.ts', 'vitest.isolated.config.ts', 'vitest.cert.config.ts', 'vitest.audit.config.ts'];

/** Il file di una prova gira davvero: è fra gli `include` di una configurazione di vitest e non fra i suoi `exclude`. */
function giraInUnaConfigurazione(file: string): boolean {
    return CONFIGURAZIONI.some((nome) => {
        const { include, exclude } = elenchiDellaConfigurazione(readFileSync(join(radice, nome), 'utf8'));
        const dentro = (elenco: string[]) => elenco.map(globInRegex).some((r) => r?.test(file));
        return dentro(include) && !dentro(exclude);
    });
}

/**
 * La prova positiva è un test che gira: il file esiste, gira in una configurazione di vitest e `prova.test` è il titolo di UNO
 * solo dei suoi test (con due titoli uguali, togliere quello giusto lascerebbe valida l'eccezione). Le volte sono il più alto
 * fra i titoli che girano di sicuro e i titoli scritti in qualunque forma (un omonimo `it.concurrent` conta).
 */
function esitoDellaProva(titoli: string[], { prova }: Eccezione, scritti: string[] = []): string | null {
    const volte = Math.max(titoli.filter((t) => t === prova.test).length, scritti.filter((t) => t === prova.test).length);
    if (volte === 0) return `test assente in ${prova.file}: ${prova.test}`;
    return volte === 1 ? null : `test ambiguo in ${prova.file} (${volte} volte): ${prova.test}`;
}

function provaMancante(eccezione: Eccezione): string | null {
    const { prova } = eccezione;
    // Minuscole: su Windows il file si trova anche scritto con un'altra maiuscola.
    if (prova.file.toLowerCase() === 'src/certificazione/eccezioni.test.ts') return `non vale come prova: ${prova.file}`;
    const percorso = join(radice, prova.file);
    if (!existsSync(percorso)) return `file assente: ${prova.file}`;
    if (!giraInUnaConfigurazione(prova.file)) return `il file non gira in nessuna configurazione di vitest: ${prova.file}`;
    const sorgente = readFileSync(percorso, 'utf8');
    return esitoDellaProva(titoliDiTest(sorgente, prova.file), eccezione, titoliScrittiInQualunqueForma(sorgente, prova.file));
}

const voce = (cambi: Partial<Eccezione> = {}): Eccezione => ({
    id: 'prova-uno',
    classe: 'rogue',
    controllo: 'inventario',
    voce: 'talento:nimble-dodge',
    motivo: 'Voce finta per provare il cricchetto.',
    prova: { file: 'src/certificazione/talenti.test.ts', test: 'una voce, e una sola, per ogni talento nel perimetro' },
    ...cambi,
});
const file = (...eccezioni: unknown[]) => ({ schemaVersion: 1, eccezioni });

describe('eccezioni.json', () => {
    const eccezioni = caricaEccezioni();

    it('ha esattamente il numero di voci scritto nel test', () => {
        expect(eccezioni).toHaveLength(NUMERO_VOCI);
    });

    it('nessuna voce per una classe certificata', () => {
        expect(eccezioni.filter((e) => CERTIFICATE.includes(e.classe))).toEqual([]);
    });

    it('ogni voce ha la sua prova positiva', () => {
        expect(eccezioni.map(provaMancante).filter(Boolean)).toEqual([]);
    });
});

describe('forma di una eccezione', () => {
    it('una voce completa passa', () => {
        expect(validaEccezioni(file(voce()))).toEqual([]);
    });

    it.each<[string, unknown, string]>([
        ['senza motivo', file({ ...voce(), motivo: undefined }), 'eccezioni[0].motivo: atteso un testo'],
        ['motivo di una parola', file(voce({ motivo: 'dopo' })), 'eccezioni[0].motivo: atteso un testo'],
        ['senza prova', file(((v) => { delete (v as Partial<Eccezione>).prova; return v; })(voce())), 'eccezioni[0].prova: manca'],
        ['prova che non è un test', file(voce({ prova: { file: 'src/a.ts', test: 'x' } })), 'eccezioni[0].prova.file: atteso un testo'],
        ['controllo inventato', file({ ...voce(), controllo: 'tutto' }), 'eccezioni[0].controllo: valore non ammesso'],
        ['classe inventata', file({ ...voce(), classe: 'wizard' }), 'eccezioni[0].classe: valore non ammesso'],
        ['prova che è solo un segnaposto', file(voce({ prova: { file: 'src/a.test.ts', test: '%s' } })), 'eccezioni[0].prova.test'],
        ['segnaposto e una parola', file(voce({ prova: { file: 'src/a.test.ts', test: '%s passa $nome' } })), 'eccezioni[0].prova.test'],
        ['titolo di soli segnaposto e punteggiatura', file(voce({ prova: { file: 'src/a.test.ts', test: '[%s] %s: %s' } })), 'eccezioni[0].prova.test'],
        ['titolo di segnaposto e trattini', file(voce({ prova: { file: 'src/a.test.ts', test: '%s - %s / %s' } })), 'eccezioni[0].prova.test'],
        ['titolo di una parola sola', file(voce({ prova: { file: 'src/a.test.ts', test: 'rogue' } })), 'eccezioni[0].prova.test'],
        ['percorso con «.»', file(voce({ prova: { file: 'src/certificazione/./eccezioni.test.ts', test: 'due parole' } })), 'eccezioni[0].prova.file'],
        ['percorso con «..»', file(voce({ prova: { file: 'src/utils/../certificazione/eccezioni.test.ts', test: 'due parole' } })), 'eccezioni[0].prova.file'],
        ['chiave in più', file({ ...voce(), note: 'x' }), 'eccezioni[0].note: chiave sconosciuta'],
        ['id ripetuto', file(voce(), voce({ voce: 'talento:altro' })), 'eccezioni[1].id: ripetuto'],
        ['voce ripetuta', file(voce(), voce({ id: 'prova-due' })), 'eccezioni[1].voce: ripetuto'],
    ])('%s', (_nome, dati, errore) => {
        expect(validaEccezioni(dati)).toContainEqual(expect.stringContaining(errore));
    });

});

describe('la prova positiva è un test vero', () => {
    it('una prova che esiste passa', () => {
        expect(provaMancante(voce())).toBeNull();
    });

    it.each<[string, string, string, string]>([
        ['file che non c\'è', 'src/non-esiste.test.ts', 'un test qualunque', 'file assente'],
        ['nome mai scritto', 'src/certificazione/talenti.test.ts', 'mai scritto', 'test assente'],
        ['una parola del codice', 'src/certificazione/talenti.test.ts', 'expect', 'test assente'],
        ['una frase di un commento', 'src/certificazione/talenti.test.ts', 'Copertura e forma dell\'atteso', 'test assente'],
        ['un pezzo di un nome', 'src/certificazione/talenti.test.ts', 'per ogni talento nel perimetro', 'test assente'],
        ['un file che non gira in nessuna configurazione', 'src/audit/setup.ts', 'un test qualunque', 'non gira'],
        ['il file delle eccezioni stesso', 'src/certificazione/eccezioni.test.ts', 'una prova che esiste passa', 'non vale'],
        ['lo stesso file con un\'altra maiuscola', 'src/certificazione/Eccezioni.test.ts', 'una prova che esiste passa', 'non vale'],
    ])('%s', (_nome, file, test, errore) => {
        expect(provaMancante(voce({ prova: { file, test } }))).toContain(errore);
    });

    it('contano solo i titoli di test che girano', () => {
        const sorgente = [
            '// it(\'commentato\', () => {});',
            'const s = \'it("in una stringa", () => {})\';',
            'describe(\'un gruppo\', () => {',
            '    it(\'vero\', () => {});',
            '    test(\'anche questo\', async () => {});',
            '    it(\'con un tempo massimo\', () => {}, 1000);',
            '    it(\'con opzioni accese\', { skip: false, timeout: 10 }, () => {});',
            '    it.skip(\'saltato\', () => {});',
            '    it.todo(\'da fare\');',
            '    it.skipIf(true)(\'forse saltato\', () => {});',
            '});',
            'describe.skip(\'spento\', () => { it(\'dentro un gruppo spento\', () => {}); });',
            'describe.skipIf(x)(\'forse spento\', () => { it(\'dentro un gruppo forse spento\', () => {}); });',
        ].join('\n');
        expect(titoliDiTest(completo(sorgente), 'prova.test.ts')).toEqual(['vero', 'anche questo', 'con un tempo massimo', 'con opzioni accese']);
    });

    // Rilievi dell'advisor sulla lista bianca: quello che ancora passava.
    it.each<[string, string, string[]]>([
        ['un return prima di un test', 'describe(\'g\', () => { it(\'prima\', () => {}); return; it(\'dopo il return\', () => {}); });', ['prima']],
        // Un throw al livello del file (o di un gruppo) fa fallire la raccolta: nemmeno i test prima di lui si registrano (rilievo 12).
        ['un throw al livello del file', 'it(\'prima\', () => {});\nthrow new Error(\'x\');\nit(\'dopo il throw\', () => {});', []],
        ['un throw nel corpo di un gruppo', 'describe(\'g\', () => { it(\'prima\', () => {}); throw new Error(\'x\'); });\nit(\'fuori\', () => {});', []],
        ['`describe` importato con il nome di `it`', 'import { describe as it } from \'vitest\';\nit(\'finto test\', () => {});', []],
        ['opzioni in una variabile, funzione scritta sul posto', 'const opts = { skip: true };\nit(\'con opzioni\', opts, () => {});', []],
        ['funzioni classiche', 'it(\'classica\', function () {});\nit(\'asincrona\', async function () {});', ['classica', 'asincrona']],
        // Ganci che possono saltare i test (rilievo 6)
        ['un gancio che salta i test', 'beforeEach((ctx) => ctx.skip());\nit(\'saltato\', () => {});', []],
        ['un gancio con skip destrutturato', 'beforeAll(({ skip }) => { skip(); });\nit(\'saltato\', () => {});', []],
        ['un gancio che non si legge', 'beforeEach(prepara);\nit(\'forse saltato\', () => {});', []],
        ['un gancio che non usa il contesto', 'beforeEach(() => { x = 1; });\nit(\'normale\', () => {});', ['normale']],
        // Ganci importati con un altro nome o dall'import «tutto» (rilievo 6)
        ['un gancio rinominato che salta i test', 'import { beforeEach as setup, it } from \'vitest\';\nsetup((ctx) => ctx.skip());\nit(\'saltato\', () => {});', []],
        ['un gancio rinominato innocuo', 'import { beforeEach as setup, it } from \'vitest\';\nsetup(() => { x = 1; });\nit(\'normale\', () => {});', ['normale']],
        ['un gancio dell\'import «tutto»', 'import * as v from \'vitest\';\nimport { it } from \'vitest\';\nv.beforeEach((ctx) => ctx.skip());\nit(\'saltato\', () => {});', []],
        // `only` con un altro nome o in una variabile (rilievi 8 e D2)
        ['only in una variabile, funzione scritta sul posto', 'const opts = { only: true };\nit(\'unico caso\', opts, () => {});\nit(\'prova positiva\', () => {});', []],
        ['only in una variabile, in coda', 'const opts = { only: true };\nit(\'unico caso\', () => {}, opts);\nit(\'prova positiva\', () => {});', []],
        ['una variabile con only spento', 'const opts = { only: false };\nit(\'unico caso\', opts, () => {});\nit(\'prova positiva\', () => {});', ['prova positiva']],
        ['una funzione con il nome di una variabile', 'const prova = () => {};\nit(\'a\', prova);\nit(\'prova positiva\', () => {});', ['prova positiva']],
        ['.only di un test importato con un altro nome', 'import { test as spec, it } from \'vitest\';\nspec.only(\'unico caso\', () => {});\nit(\'prova positiva\', () => {});', []],
        ['.only dell\'import «tutto»', 'import * as v from \'vitest\';\nimport { it } from \'vitest\';\nv.it.only(\'unico caso\', () => {});\nit(\'prova positiva\', () => {});', []],
        // `only` (rilievi 8 e 18)
        ['l\'opzione only di un altro test', 'it(\'unico\', { only: true }, () => {});\nit(\'altra\', () => {});', []],
        ['l\'opzione only di un gruppo', 'describe(\'g\', { only: true }, () => { it(\'dentro\', () => {}); });\nit(\'fuori\', () => {});', []],
        ['un campo only che non è di un test', 'expect(record.only).toBe(true);\nconst dato = { only: true };\nit(\'normale\', () => {});', ['normale']],
        ['`it` che è un altro nome', 'const it = test.skip;\nit(\'alias\', () => {});', []],
        ['`it` importato da un altro file', 'import { it } from \'./aiuti\';\nit(\'di un altro\', () => {});', []],
        ['`it` importato con un altro nome', 'import { it as prova } from \'vitest\';\nprova(\'rinominato\', () => {});', []],
        ['`it` non importato', 'import { describe } from \'vitest\';\nit(\'senza import\', () => {});', []],
        ['`it` ridichiarato in una funzione', 'function f(it) { return it; }\nit(\'dopo una funzione\', () => {});', []],
        ['un .only in un gruppo', 'describe.only(\'solo\', () => { it(\'solo questo\', () => {}); });\nit(\'questo no\', () => {});', []],
        ['un .only in un test', 'it.only(\'solo\', () => {});\nit(\'questo no\', () => {});', []],
        ['un [\'only\']', 'it[\'only\'](\'solo\', () => {});\nit(\'questo no\', () => {});', []],
        ['skip preso dal contesto', 'it(\'a\', (ctx) => { const { skip } = ctx; skip(); });', []],
        ['il contesto con un altro nome', 'it(\'b\', (ctx) => { const c = ctx; c.skip(); });', []],
        ['il contesto passato a una funzione', 'it(\'c\', (ctx) => { aiuto(ctx); });', []],
        ['il resto del contesto', 'it(\'d\', ({ ...altro }) => { altro.skip(); });', []],
        // Rilievi 1, 2 e 7 del secondo giro: un errore in buona fede può produrli (configurazione, formattazione, calcolo).
        ['un return in un if (la condizione può essere vera)', 'describe(\'g\', () => { it(\'caso valido\', () => {}); if (!DISPONIBILE) return; it(\'mai eseguito\', () => {}); });', ['caso valido']],
        ['un return in un if annidato', 'describe(\'g\', () => { it(\'prima\', () => {}); if (x) { if (y) { return; } } it(\'dopo\', () => {}); });', ['prima']],
        ['un return di una funzione annidata non conta', 'describe(\'g\', () => { if (x) { const f = () => { return 1; }; f(); } it(\'resta\', () => {}); });', ['resta']],
        ['skip con la chiave fra virgolette', 'it(\'e\', ({ \'skip\': salta }) => salta());', []],
        ['skip con la chiave calcolata', 'it(\'f\', ({ [\'skip\']: salta }) => salta());', []],
        ['una chiave fra virgolette che non è skip', 'it(\'g\', ({ \'expect\': aspetta }) => { aspetta(1); });', ['g']],
        ['destrutturazione annidata del contesto', 'it(\'h\', ({ task: { context } }) => { context.skip(); });', []],
        ['retry negativo', 'it(\'i\', { retry: -1 }, () => {});\nit(\'l\', { repeats: -1 }, () => {});', []],
        ['retry e repeats numerici', 'it(\'m\', { retry: 2, repeats: 1 }, () => {});', ['m']],
    ])('%s', (_nome, sorgente, titoli) => {
        expect(titoliDiTest(completo(sorgente), 'prova.test.ts')).toEqual(titoli);
    });

    // Rilievi 1-6 di Codex: ogni forma che non è «titolo, funzione scritta sul posto» in un posto dove il test si registra
    // di sicuro non vale come prova (si riconosce la lista bianca, non si inseguono le forme che spengono).
    it.each<[string, string, string[]]>([
        ['opzioni in una variabile, funzione nominata', 'const opts = { skip: true };\nit(\'prima prova\', opts, verifica);', []],
        ['opzioni in una variabile, in coda', 'const opts = { skip: true };\nit(\'seconda prova\', () => {}, opts);', []],
        ['la funzione nominata, senza funzione scritta', 'it(\'terza prova\', verifica);', []],
        ['skip e todo accesi o dubbi', [
            'it(\'a\', { skip: true }, () => {});', 'it(\'b\', { todo: true }, () => {});', 'it(\'c\', { skip: cond }, () => {});',
            'it(\'d\', { skip }, () => {});', 'it(\'e\', { ...opzioni }, () => {});', 'it(\'f\', () => {}, { skip: true });',
            'it(\'g\', { fails: true }, () => {});',
        ].join('\n'), []],
        ['dentro un if', 'if (false) it(\'prova positiva\', () => {});\nif (x) { it(\'altra prova\', () => {}); }', []],
        ['dentro una funzione mai chiamata', 'function registra() { it(\'dentro una funzione\', () => {}); }\nconst altra = () => { it(\'dentro una freccia\', () => {}); };', []],
        ['dentro un ciclo o un gancio', 'for (const x of xs) it(\'nel ciclo\', () => {});\nbeforeAll(() => { it(\'nel gancio\', () => {}); });', []],
        ['tabella vuota', 'it.each([])(\'verifica talento %s\', () => {});', []],
        ['gruppo con tabella', 'describe.each([1])(\'gruppo %s\', () => { it(\'dentro la tabella\', () => {}); });\ndescribe.each([])(\'vuoto\', () => { it(\'dentro la vuota\', () => {}); });', []],
        ['gruppo spento con un punto a capo', 'describe\n    .skip(\'gruppo\', () => { it(\'prova positiva\', () => {}); });', []],
        ['gruppo spento con spazio prima del punto', 'describe .skip(\'gruppo\', () => { it(\'prova positiva\', () => {}); });', []],
        ['gruppo spento dalle opzioni', 'describe(\'spento\', { skip: true }, () => { it(\'dentro un gruppo con skip\', () => {}); });\ndescribe(\'da fare\', { todo: true }, () => { it(\'dentro un gruppo con todo\', () => {}); });', []],
        ['alias di describe', 'suite.skip(\'alias\', () => { it(\'dentro una suite spenta\', () => {}); });', []],
        ['skip chiamato subito', 'it(\'uno\', (ctx) => { ctx.skip(); });\nit(\'due\', ({ skip }) => { skip(); });\nit(\'tre\', (ctx) => { ctx[\'skip\'](); });', []],
        ['il contesto usato per altro', 'it(\'quattro\', (ctx) => { ctx.expect(1).toBe(1); });\nit(\'cinque\', ({ expect }) => { expect(1).toBe(1); });', ['quattro', 'cinque']],
        ['un gruppo con titolo calcolato resta un gruppo', 'describe(NOME, () => { it(\'dentro il gruppo\', () => {}); });', ['dentro il gruppo']],
        ['gruppi dentro gruppi', 'describe(\'a\', () => { describe(\'b\', () => { it(\'in fondo\', () => {}); }); });', ['in fondo']],
    ])('%s', (_nome, sorgente, titoli) => {
        expect(titoliDiTest(completo(sorgente), 'prova.test.ts')).toEqual(titoli);
    });

    // Rilievi 3 e 8: il titolo di una tabella è quello del singolo caso, e una tabella che non si legge sul posto non conta.
    it.each<[string, string, string[]]>([
        ['una riga per caso', 'it.each([\'rogue\', \'bard\'])(\'verifica %s\', () => {});', ['verifica rogue', 'verifica bard']],
        ['una riga tolta, il titolo sparisce', 'it.each([\'bard\'])(\'verifica %s\', () => {});', ['verifica bard']],
        ['numeri', 'it.each([1, -3])(\'caso %d\', () => {});', ['caso 1', 'caso -3']],
        ['righe a più valori', 'it.each([[1, \'a\'], [2, \'b\']])(\'n %i %s\', () => {});', ['n 1 a', 'n 2 b']],
        // vitest cita i testi dei campi (`caso 'x'`): non si riproduce, una tabella a oggetti non dà titoli.
        ['righe a oggetto', 'it.each([{ n: \'x\' }, { n: \'y\' }])(\'caso $n\', () => {});', []],
        ['indice e percentuale', 'it.each([\'a\'])(\'riga %# al 100%%, %s\', () => {});', ['riga 0 al 100%, a']],
        ['json', 'it.each([[\'a\']])(\'riga %j\', () => {});', ['riga "a"']],
        ['tabella in una variabile', 'it.each(CASI)(\'verifica %s\', () => {});', []],
        ['una riga che non si legge sul posto', 'it.each([\'a\', x])(\'verifica %s\', () => {});', []],
        // Formattazione di vitest 2.1.9 (rilievi 13-15)
        ['segnaposto senza valore resta com\'è', 'it.each([\'a\'])(\'verifica %s e %s\', () => {});', ['verifica a e %s']],
        ['%d con un decimale', 'it.each([1.5])(\'v %d\', () => {});', ['v 1.5']],
        ['%i e %f con un testo', 'it.each([[\'1.5s\', \'1.5s\']])(\'v %i %f\', () => {});', ['v 1 1.5']],
        ['%f', 'it.each([1.5, 2])(\'f %f\', () => {});', ['f 1.5', 'f 2']],
        ['valori che avanzano', 'it.each([[1, 2]])(\'test 100%% %s\', () => {});', ['test 100% 1 2']],
        ['%c consuma un valore', 'it.each([[\'a\', \'b\']])(\'v %c%s\', () => {});', ['v b']],
        ['-0 con %s', 'it.each([-0])(\'v %s\', () => {});', ['v -0']],
        // Il «-» del `%f` guarda il valore con lo stesso numero d'ordine, non quello che il segnaposto consuma (rilievo D3).
        ['-0 con %f', 'it.each([-0])(\'v %f\', () => {});', ['v -0']],
        ['-0 che non appartiene al %f', 'it.each([[1, -0]])(\'prova numeri %f %d\', () => {});', ['prova numeri 1 0']],
        ['-0 al posto del primo valore, %d poi %f', 'it.each([[-0, -0]])(\'n %d %f\', () => {});', ['n 0 -0']],
        ['indice dei casi', 'it.each([\'a\', \'b\', \'c\'])(\'i %# %s\', () => {});', ['i 0 a', 'i 1 b', 'i 2 c']],
        ['$campo con valori semplici resta com\'è', 'it.each([\'a\'])(\'v $x %s\', () => {});', ['v $x a']],
        ['segnaposto che non si sa formattare', 'it.each([\'a\'])(\'verifica %o\', () => {});', []],
        ['nome di proprietà che non c\'è', 'it.each([{ n: \'x\' }])(\'caso $m\', () => {});', []],
        ['tabella spenta', 'it.each([1])(\'spenta %s\', { skip: true }, () => {});', []],
    ])('tabelle: %s', (_nome, sorgente, titoli) => {
        expect(titoliDiTest(completo(sorgente), 'prova.test.ts')).toEqual(titoli);
    });

    // Rilievo 4: un `.ts` non è TSX (`<T>(x) =>` non è JSX); un file che non si legge non dà titoli.
    it('un file .ts con una funzione generica si legge per intero', () => {
        const sorgente = 'const across = <T>(x: T): T => x;\nit(\'dopo il generico\', () => {});';
        expect(titoliDiTest(completo(sorgente), 'prova.test.ts')).toEqual(['dopo il generico']);
        expect(titoliDiTest(completo(sorgente), 'prova.test.tsx')).toEqual([]);
    });

    it('un file rotto non dà titoli', () => {
        expect(titoliDiTest(completo('it(\'prima\', () => {});\nit(\'seconda\', () => {'), 'prova.test.ts')).toEqual([]);
    });

    // Rilievo 16: due test con lo stesso titolo non si distinguono, quindi non certificano nulla.
    it('un titolo che compare due volte non vale', () => {
        const sorgente = completo([
            'describe(\'a\', () => { it(\'stesso titolo\', () => {}); });',
            'describe(\'b\', () => { it(\'stesso titolo\', () => {}); });',
            'it.each([1, 1])(\'riga %s\', () => {});',
            'it(\'unico titolo\', () => {});',
            // Rilievo 16: un omonimo che la lista bianca non legge conta lo stesso.
            'it(\'con un omonimo\', () => {});',
            'it.concurrent(\'con un omonimo\', () => {});',
            'it(\'con un omonimo saltato\', () => {});',
            'it.skip(\'con un omonimo saltato\', () => {});',
        ].join('\n'));
        const titoli = titoliDiTest(sorgente, 'prova.test.ts');
        const scritti = titoliScrittiInQualunqueForma(sorgente, 'prova.test.ts');
        const prova = (test: string) => esitoDellaProva(titoli, voce({ prova: { file: 'src/certificazione/talenti.test.ts', test } }), scritti);
        expect(prova('stesso titolo')).toContain('ambiguo');
        expect(prova('riga 1')).toContain('ambiguo');
        expect(prova('unico titolo')).toBeNull();
        expect(prova('con un omonimo')).toContain('ambiguo');
        expect(prova('con un omonimo saltato')).toContain('ambiguo');
        expect(prova('mai scritto')).toContain('test assente');
    });

    // Rilievo 17: il file della prova deve girare in una configurazione di vitest.
    it.each<[string, string, boolean]>([
        ['un test normale', 'src/certificazione/talenti.test.ts', true],
        ['un test del banco', 'src/certificazione/personaggi.cert.test.ts', true],
        ['un test dell\'audit', 'src/audit/effetti.audit.test.ts', true],
        ['un test isolato', 'src/services/gmSessionRemoved.test.ts', true],
        ['un test dell\'audit con il nome sbagliato', 'src/audit/prova.test.ts', false],
        ['un test dell\'emulatore', 'src/services/prova.emulator.test.ts', false],
        ['un file che non è un test', 'src/certificazione/atteso.schema.ts', false],
        ['un test fuori da src', 'scripts/prova.test.ts', false],
    ])('il file gira in una configurazione: %s', (_nome, file, gira) => {
        expect(giraInUnaConfigurazione(file)).toBe(gira);
    });

    it('i file veri del banco si leggono per intero', () => {
        const titoli = titoliDiTest(readFileSync(join(radice, 'src/certificazione/atteso.schema.test.ts'), 'utf8'), 'atteso.schema.test.ts');
        expect(titoli).toContain('un tipo di radice sbagliato non fa esplodere il controllo');
        expect(titoli).toContain('caricano senza errori e sono intere');
    });
});

describe('cricchetto: rilievi osservati contro eccezioni', () => {
    const dichiarate = [
        voce(),
        voce({ id: 'prova-due', voce: 'talento:mug' }),
        voce({ id: 'prova-bardo', classe: 'bard' }),
        voce({ id: 'prova-scheda', controllo: 'scheda' }),
    ];
    const confronta = (rilievi: string[]) => {
        const { nonDichiarati, superate } = confrontaEccezioni(dichiarate, 'inventario', 'rogue', rilievi);
        return { nonDichiarati, superate: superate.map((e) => e.id) };
    };

    it.each<[string, string[], string[], string[]]>([
        ['tutto dichiarato e ancora vero', ['talento:nimble-dodge', 'talento:mug'], [], []],
        ['un rilievo nuovo', ['talento:nimble-dodge', 'talento:mug', 'talento:nuovo'], ['talento:nuovo'], []],
        ['una voce non più vera', ['talento:mug'], [], ['prova-uno']],
        ['nessun rilievo: ogni voce è superata', [], [], ['prova-uno', 'prova-due']],
    ])('%s', (_nome, rilievi, nonDichiarati, superate) => {
        expect(confronta(rilievi)).toEqual({ nonDichiarati, superate });
    });
});
