/**
 * Eccezioni del banco (fase 9, lotto L4), a cricchetto: ogni voce di eccezioni.json ha un motivo e una prova positiva, il loro
 * numero è quello scritto qui e una classe certificata non ne ha. Che ogni voce sia ancora vera lo dice lo strato che la usa,
 * con `confrontaEccezioni` (progetto del banco, §2.4).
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
        return chiave !== null && ['timeout', 'retry', 'repeats'].includes(chiave);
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
            if (parametro.name.elements.some((e) => e.dotDotDotToken || (e.propertyName ?? e.name).getText() === 'skip')) altro = true;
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
 * Il titolo di un caso come lo scrive vitest (`formatTitle` di @vitest/runner), solo per i segnaposto che qui si riproducono
 * (`%s %d %i %f %j %# %%`); un modello con `$campo` o `%o %O %p` non si legge (vitest cita i testi dei campi).
 */
function titoloDelCaso(modello: string, riga: Riga, indice: number): string | null {
    if (/\$[$\w.]/.test(modello)) return null;
    let letti = 0;
    let giusto = true;
    const titolo = modello.replace(/%([sdifjoOp#%])/g, (_trovato, tipo: string) => {
        if (tipo === '%') return '%';
        if (tipo === '#') return String(indice);
        const valore = riga.argomenti[letti++];
        if (!'sdifj'.includes(tipo) || letti > riga.argomenti.length) giusto = false;
        if (tipo === 'j') return JSON.stringify(valore);
        if (tipo === 's') return String(valore);
        return String(tipo === 'f' ? Number(valore) : Math.trunc(Number(valore)));
    });
    return giusto ? titolo : null;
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

/** Un `.only` (o `['only']`) in qualunque punto: gli altri test del file si saltano. */
function haUnSoloQuesto(file: ts.SourceFile): boolean {
    let trovato = false;
    const visita = (n: ts.Node): void => {
        if (ts.isPropertyAccessExpression(n) && n.name.text === 'only') trovato = true;
        if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && n.argumentExpression.text === 'only') trovato = true;
        ts.forEachChild(n, visita);
    };
    visita(file);
    return trovato;
}

/** Si raccoglie dall'alto fino al primo `return` o `throw`: quello che segue non si registra. */
function raccogli(istruzioni: ts.NodeArray<ts.Statement>, titoli: string[], vitest: Set<string>): void {
    const e = (n: ts.Expression, ...nomi: string[]) => eIdentificatore(n, ...nomi) && vitest.has((n as ts.Identifier).text);
    for (const istruzione of istruzioni) {
        if (ts.isReturnStatement(istruzione) || ts.isThrowStatement(istruzione)) return;
        if (!ts.isExpressionStatement(istruzione) || !ts.isCallExpression(istruzione.expression)) continue;
        const chiamata = istruzione.expression;
        const chiamato = chiamata.expression;
        if (e(chiamato, 'describe')) {
            const semplice = chiamataSemplice(chiamata.arguments, true);
            if (semplice && ts.isBlock(semplice.funzione.body)) raccogli(semplice.funzione.body.statements, titoli, vitest);
        } else if (e(chiamato, 'it', 'test')) {
            const semplice = chiamataSemplice(chiamata.arguments);
            if (semplice && !usaIlContestoPerAltro(semplice.funzione)) titoli.push((semplice.titolo as ts.StringLiteralLike).text);
        } else if (ts.isCallExpression(chiamato) && eEach(chiamato.expression) && vitest.has((chiamato.expression as ts.PropertyAccessExpression).expression.getText())) {
            // In una tabella i parametri sono i valori della riga, non il contesto.
            const semplice = chiamataSemplice(chiamata.arguments);
            if (semplice) titoli.push(...titoliDellaTabella((semplice.titolo as ts.StringLiteralLike).text, chiamato.arguments[0]));
        }
    }
}

/**
 * Titoli dei test che girano in un sorgente (`nomeFile` decide `.ts` o `.tsx`). Commenti, stringhe, `skip`, `todo`, `.only`,
 * opzioni che spengono o che non si leggono, tabelle vuote, gruppi condizionati, nomi che non sono quelli di vitest e
 * quello che segue un `return` o un `throw` non danno titoli; una tabella dà un titolo per caso.
 */
function titoliDiTest(sorgente: string, nomeFile: string): string[] {
    const sintassi = ts.transpileModule(sorgente, {
        fileName: nomeFile, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve },
    }).diagnostics ?? [];
    if (sintassi.length) return [];
    const file = ts.createSourceFile(nomeFile, sorgente, ts.ScriptTarget.Latest, true, nomeFile.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    if (haUnSoloQuesto(file)) return [];
    const titoli: string[] = [];
    raccogli(file.statements, titoli, nomiDiVitest(file));
    return titoli;
}

/** La prova positiva è un test che gira: il file esiste e `prova.test` è esattamente il titolo di un suo test. */
function provaMancante({ prova }: Eccezione): string | null {
    // Minuscole: su Windows il file si trova anche scritto con un'altra maiuscola.
    if (prova.file.toLowerCase() === 'src/certificazione/eccezioni.test.ts') return `non vale come prova: ${prova.file}`;
    const percorso = join(radice, prova.file);
    if (!existsSync(percorso)) return `file assente: ${prova.file}`;
    const titoli = titoliDiTest(readFileSync(percorso, 'utf8'), prova.file);
    return titoli.includes(prova.test) ? null : `test assente in ${prova.file}: ${prova.test}`;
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
        ['percorso con «.»',file(voce({ prova: { file: 'src/certificazione/./eccezioni.test.ts', test: 'due parole' } })), 'eccezioni[0].prova.file'],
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
        ['un throw prima di un test', 'it(\'prima\', () => {});\nthrow new Error(\'x\');\nit(\'dopo il throw\', () => {});', ['prima']],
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
        ['numeri','it.each([1, -3])(\'caso %d\', () => {});', ['caso 1', 'caso -3']],
        ['righe a più valori', 'it.each([[1, \'a\'], [2, \'b\']])(\'n %i %s\', () => {});', ['n 1 a', 'n 2 b']],
        // vitest cita i testi dei campi (`caso 'x'`): non si riproduce, una tabella a oggetti non dà titoli.
        ['righe a oggetto', 'it.each([{ n: \'x\' }, { n: \'y\' }])(\'caso $n\', () => {});', []],
        ['indice e percentuale', 'it.each([\'a\'])(\'riga %# al 100%%, %s\', () => {});', ['riga 0 al 100%, a']],
        ['json', 'it.each([[\'a\']])(\'riga %j\', () => {});', ['riga "a"']],
        ['tabella in una variabile', 'it.each(CASI)(\'verifica %s\', () => {});', []],
        ['una riga che non si legge sul posto', 'it.each([\'a\', x])(\'verifica %s\', () => {});', []],
        ['segnaposto senza valore', 'it.each([\'a\'])(\'verifica %s e %s\', () => {});', []],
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
