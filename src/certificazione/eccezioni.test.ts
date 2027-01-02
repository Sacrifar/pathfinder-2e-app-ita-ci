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
import { caricaEccezioni, confrontaEccezioni, validaEccezioni, type ClasseAttesa as Classe, type Eccezione } from './atteso.schema';

/**
 * Il cricchetto si alza solo nella stessa modifica che aggiunge la voce e il suo test positivo.
 * Si abbassa quando una voce si chiude.
 */
// 55 talenti senza copione e 9 voci di apertura, inclusi i due Pet da Familiar manuale.
const NUMERO_VOCI = 64;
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

/** In `{ it: valore }` e `nome.it` la chiave non legge la variabile `it`. In `{ it }` invece sì. */
function eChiaveDiProprieta(n: ts.Identifier): boolean {
    const padre = n.parent;
    return (ts.isPropertyAssignment(padre) || ts.isPropertyAccessExpression(padre)) && padre.name === n;
}

/**
 * Il contesto si usa solo come `ctx.<qualcosa che non sia skip>`. Non si risolvono destrutturazioni o alias.
 */
function usaIlContestoPerAltro(funzione: Funzione): boolean {
    let altro = false;
    for (const parametro of funzione.parameters) {
        if (!ts.isIdentifier(parametro.name) || parametro.dotDotDotToken) return true;
        const nome = parametro.name.text;
        const visita = (n: ts.Node): void => {
            const padre = n.parent;
            if (ts.isIdentifier(n) && n.text === nome && !eChiaveDiProprieta(n)) {
                const usoSicuro = ts.isPropertyAccessExpression(padre) && padre.expression === n && padre.name.text !== 'skip';
                if (!usoSicuro) altro = true;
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

/** Una tabella vuota è leggibile. Una tabella non leggibile potrebbe nascondere un omonimo. */
function titoliDellaTabella(modello: string, tabella: ts.Expression | undefined): string[] | null {
    if (!tabella || !ts.isArrayLiteralExpression(tabella)) return null;
    const righe = tabella.elements.map(leggiRiga);
    if (righe.some((r) => r === null)) return null;
    const titoli = righe.map((r, i) => titoloDelCaso(modello, r!, i));
    return titoli.some((t) => t === null) ? null : (titoli as string[]);
}

type Lettura = { titoli: string[]; scritti: string[]; errore?: string };
const DEL_TEST = ['it', 'test', 'describe', 'suite'];
const GANCI = ['beforeAll', 'beforeEach', 'afterAll', 'afterEach'];

/** Un'uscita in un ramo rende incerta la registrazione. Le funzioni annidate hanno un proprio flusso. */
function haUscita(n: ts.Node): boolean {
    if (ts.isReturnStatement(n) || ts.isThrowStatement(n)) return true;
    if (ts.isFunctionLike(n)) return false;
    return ts.forEachChild(n, (figlio) => haUscita(figlio) || undefined) ?? false;
}

/** Solo le chiamate dirette della lista bianca possono usare i nomi di Vitest. Un uso dubbio invalida anche i titoli precedenti. */
function leggiTest(sorgente: string, nomeFile: string, uso: 'prova' | 'elenco' = 'prova'): Lettura {
    const invalido = (errore: string): Lettura => ({ titoli: [], scritti: [], errore });
    const sintassi = ts.transpileModule(sorgente, {
        fileName: nomeFile, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve },
    }).diagnostics ?? [];
    if (sintassi.length) return invalido('errore di sintassi');
    const file = ts.createSourceFile(nomeFile, sorgente, ts.ScriptTarget.Latest, true);
    const importati = new Set<string>();
    const ganci = new Set(GANCI);
    for (const istruzione of file.statements) {
        if (!ts.isImportDeclaration(istruzione) || !ts.isStringLiteral(istruzione.moduleSpecifier) || istruzione.moduleSpecifier.text !== 'vitest') continue;
        const legami = istruzione.importClause?.namedBindings;
        if (!legami || istruzione.importClause?.isTypeOnly) continue;
        if (ts.isNamespaceImport(legami)) return invalido('import * da vitest');
        for (const e of legami.elements) {
            if (e.isTypeOnly) continue;
            const nome = (e.propertyName ?? e.name).text;
            if (GANCI.includes(nome)) ganci.add(e.name.text);
            if (e.propertyName && DEL_TEST.includes(nome)) return invalido(`alias di ${nome}`);
            if (!e.propertyName) importati.add(nome);
        }
    }

    const titoli: string[] = [];
    const scritti: string[] = [];
    const ammessi = new Set<ts.Node>();
    function raccogli(istruzioni: ts.NodeArray<ts.Statement>, raggiungibile: boolean): string | undefined {
        for (const istruzione of istruzioni) {
            if (ts.isReturnStatement(istruzione)) {
                raggiungibile = false;
                continue;
            }
            if (haUscita(istruzione)) return 'return condizionale o throw durante la registrazione';
            if (!ts.isExpressionStatement(istruzione) || !ts.isCallExpression(istruzione.expression)) continue;
            const chiamata = istruzione.expression;
            const fn = chiamata.expression;
            const each = ts.isCallExpression(fn) && ts.isPropertyAccessExpression(fn.expression) && fn.expression.name.text === 'each';
            const nome = each ? fn.expression.expression : fn;
            if (!ts.isIdentifier(nome) || !DEL_TEST.includes(nome.text)) continue;
            if (!importati.has(nome.text) || nome.text === 'suite') return `nome non verificabile: ${nome.text}`;
            ammessi.add(nome);
            const gruppo = nome.text === 'describe';
            const semplice = chiamataSemplice(chiamata.arguments, gruppo);
            if (!semplice) return `titolo, funzione o opzioni non verificabili per ${nome.text}`;
            const { titolo, funzione } = semplice;
            // §2.4: anche una tabella di una sola riga con titolo fisso invalida l'intero file di prova.
            if (each && uso === 'prova') return `tabella non verificabile: ${ts.isStringLiteralLike(titolo) ? titolo.text : titolo.getText()}`;
            if (!each && usaIlContestoPerAltro(funzione)) return 'uso del contesto non verificabile';
            if (gruppo) {
                if (each || !ts.isBlock(funzione.body)) return 'describe non semplice';
                const errore = raccogli(funzione.body.statements, raggiungibile);
                if (errore) return errore;
            } else {
                const testo = (titolo as ts.StringLiteralLike).text;
                const casi = each ? titoliDellaTabella(testo, fn.arguments[0]) : [testo];
                if (!casi) return `tabella non verificabile: ${testo}`;
                scritti.push(testo);
                if (raggiungibile) titoli.push(...casi);
            }
        }
    }

    // Qualunque altro uso di it/test/describe (inclusi i modificatori) resta fuori dalla lista bianca.
    function controlla(n: ts.Node): string | undefined {
        if (ts.isImportDeclaration(n)) return;
        if (ts.isIdentifier(n) && DEL_TEST.includes(n.text) && !ammessi.has(n) && !eChiaveDiProprieta(n)) {
            return `uso non supportato: ${n.parent.getText().slice(0, 60)}`;
        }
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ganci.has(n.expression.text)) {
            const [funzione] = n.arguments;
            if (!eFunzione(funzione) || usaIlContestoPerAltro(funzione)) return `gancio non verificabile: ${n.expression.text}`;
        }
        return ts.forEachChild(n, controlla);
    }
    const errore = raccogli(file.statements, true) ?? controlla(file);
    return errore ? invalido(errore) : { titoli, scritti };
}

function titoliDiTest(sorgente: string, nomeFile: string): string[] {
    return leggiTest(sorgente, nomeFile, 'elenco').titoli;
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
 * solo dei suoi test. I titoli scritti possono segnalare un omonimo, mai dimostrare che il test gira.
 */
function esitoDellaProva({ titoli, scritti, errore }: Lettura, { prova }: Eccezione): string | null {
    if (errore) return `file non verificabile ${prova.file}: ${errore}`;
    const eseguibili = titoli.filter((t) => t === prova.test).length;
    if (!eseguibili) return `test assente in ${prova.file}: ${prova.test}`;
    if (eseguibili > 1 || scritti.filter((t) => t === prova.test).length > 1) return `test ambiguo in ${prova.file}: ${prova.test}`;
    return null;
}

function provaMancante(eccezione: Eccezione): string | null {
    const { prova } = eccezione;
    // Minuscole: su Windows il file si trova anche scritto con un'altra maiuscola.
    if (prova.file.toLowerCase() === 'src/certificazione/eccezioni.test.ts') return `non vale come prova: ${prova.file}`;
    const percorso = join(radice, prova.file);
    if (!existsSync(percorso)) return `file assente: ${prova.file}`;
    if (!giraInUnaConfigurazione(prova.file)) return `il file non gira in nessuna configurazione di vitest: ${prova.file}`;
    const sorgente = readFileSync(percorso, 'utf8');
    return esitoDellaProva(leggiTest(sorgente, prova.file), eccezione);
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

    it('i file delle prove positive si leggono per intero', () => {
        const percorsi = new Set(['src/certificazione/talenti.test.ts', ...eccezioni.map((e) => e.prova.file)]);
        for (const percorso of percorsi) {
            const { titoli, scritti, errore } = leggiTest(readFileSync(join(radice, percorso), 'utf8'), percorso);
            expect(errore, percorso).toBeUndefined();
            expect(titoli.length, percorso).toBeGreaterThan(0);
            expect(titoli, percorso).toEqual(scritti);
        }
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
        ['classe inventata', file({ ...voce(), classe: 'classe-inventata' }), 'eccezioni[0].classe: valore non ammesso'],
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
        ['scenario sotto un altro controllo', file(voce({ controllo: 'stato', voce: 'scenario x', casi: ['a'] })), 'eccezioni[0].controllo: una voce «scenario »'],
        ['scenario senza casi', file(voce({ controllo: 'rimozione', voce: 'scenario x' })), 'eccezioni[0].casi: manca'],
        ['casi senza scenario', file(voce({ controllo: 'rimozione', casi: ['a'] })), 'eccezioni[0].casi: ammesso solo'],
        ['casi sotto un altro controllo', file(voce({ controllo: 'stato', casi: ['a'] })), 'eccezioni[0].casi: ammesso solo'],
    ])('%s', (_nome, dati, errore) => {
        expect(validaEccezioni(dati)).toContainEqual(expect.stringContaining(errore));
    });

    it('uno scenario di «rimozione» con i suoi casi passa', () => {
        expect(validaEccezioni(file(voce({ controllo: 'rimozione', voce: 'scenario x', casi: ['a'] })))).toEqual([]);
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

    const positiva = "it('prova positiva', () => {});";
    const tabella = "it.each(['positiva'])('prova %s', () => {});";
    it.each([
        ['1', "describe('g', () => { if (!disponibile) return; " + positiva + " });"],
        ['2', "it('prova positiva', ({ 'skip': salta }) => salta());"],
        ['6', "import { beforeEach as setup, it } from 'vitest'; setup(ctx => ctx.skip()); " + positiva],
        ['7 retry', "it('prova positiva', { retry: -1 }, () => {});"],
        ['7 repeats', "it('prova positiva', { repeats: -1 }, () => {});"],
        ['8', "const opts = { only: true }; it('altro', opts, () => {}); " + positiva],
        ['12', positiva + " throw new Error('x');"],
        ['16', tabella + " it.concurrent('prova positiva', () => {});"],
        ['D2', "import { test as spec, it } from 'vitest'; spec.only('altro', () => {}); " + positiva],
        ['N1 skip', "it.skip('prova positiva', () => {});"],
        ['N1 todo', "it.todo('prova positiva');"],
        ['N1 gruppo', "describe.skip('g', () => { " + positiva + " });"],
        ['skipIf', positiva + " it.skipIf(true)('altro', () => {});"],
        ['gruppo skipIf', positiva + " describe.skipIf(x)('g', () => {});"],
        ['omonimo concorrente', positiva + " it.concurrent('prova positiva', () => {});"],
        ['omonimo saltato', positiva + " it.skip('prova positiva', () => {});"],
        ['N2', "import * as v from 'vitest'; import { it } from 'vitest'; it('prova positiva', () => { v.expect('prova positiva').toHaveLength(14); });"],
        ['N3', "const opts = { timeout: 100 }; it('altro', opts, () => {}); " + tabella
            + " it('dato', () => { const opts = { only: true }; expect(opts.only).toBe(true); });"],
        ['N4', "const configOk = false; describe('g', () => { " + tabella + " if (configOk) return; throw new Error('x'); });"],
        ['throw condizionale', "describe('g', () => { " + positiva + " if (x) throw new Error('x'); });"],
        ['retry calcolato', positiva + " it('altro', { retry: n }, () => {});"],
        ['repeats calcolato', positiva + " it('altro', { repeats: n }, () => {});"],
        ['contesto destrutturato', positiva + " it('altro', ({ expect }) => expect(1).toBe(1));"],
        ['modificatore calcolato', positiva + " it[modo]('altro', () => {});"],
        ['tabella non leggibile', positiva + " it.each(casi)('prova %s', () => {});"],
        ['riga non leggibile', positiva + " it.each([[valore]])('prova %s', () => {});"],
        ['formato non supportato', positiva + " it.each([1])('prova %o', () => {});"],
    ])('quarto correttivo %s invalida il file intero', (_caso, codice) => {
        const sorgente = completo(codice);
        const eccezione = voce({ prova: { file: 'prova.test.ts', test: 'prova positiva' } });
        const lettura = leggiTest(sorgente, eccezione.prova.file);
        expect(esitoDellaProva(lettura, eccezione)).toContain('file non verificabile');
        expect(lettura.titoli).toEqual([]);
    });

    const provaPositiva = voce({ prova: { file: 'prova.test.ts', test: 'prova positiva' } });

    it('N5 ammette le chiavi it e test e gli accessi alle proprietà', () => {
        const sorgente = `
            import { it, expect } from 'vitest';
            it('prova positiva', () => {
                const nome = { it: 'Ladro', en: 'Rogue', test: 'esempio' };
                expect(nome.it).toBe('Ladro');
                expect(nome.test).toBe('esempio');
            });
        `;
        expect(esitoDellaProva(leggiTest(sorgente, provaPositiva.prova.file), provaPositiva)).toBeNull();
    });

    it('N6 ammette un namespace di Vitest importato solo per i tipi', () => {
        const sorgente = `
            import type * as V from 'vitest';
            import { it } from 'vitest';
            it('prova positiva', (ctx: V.TestContext) => { ctx.expect(1).toBe(1); });
        `;
        expect(esitoDellaProva(leggiTest(sorgente, provaPositiva.prova.file), provaPositiva)).toBeNull();
    });

    it.each([
        ['it.each senza segnaposto', "import { it, expect } from 'vitest'; it.each([1])('prova positiva', n => { expect(n).toBe(1); });"],
        ['test.each con un altro titolo', positiva + " test.each([1])('altro %d', () => {});"],
        ['describe.each con un altro titolo', positiva + " describe.each([1])('gruppo', () => {});"],
    ])('N7 %s invalida il file di prova', (_caso, codice) => {
        const lettura = leggiTest(completo(codice), provaPositiva.prova.file);
        expect(esitoDellaProva(lettura, provaPositiva)).toContain('file non verificabile');
        expect(lettura.titoli).toEqual([]);
        expect(lettura.scritti).toEqual([]);
    });

    it('un titolo soltanto scritto non certifica la prova', () => {
        const eccezione = voce();
        expect(esitoDellaProva({ titoli: [], scritti: [eccezione.prova.test] }, eccezione)).toContain('test assente');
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
            '});',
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
        ['una variabile con only spento', "const opts = { only: false }; it('unico caso', opts, () => {}); " + positiva, []],
        ['una funzione con il nome di una variabile', "const prova = () => {}; it('a', prova); " + positiva, []],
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
        ['un return in un if (la condizione può essere vera)', "describe('g', () => { it('caso valido', () => {}); if (!DISPONIBILE) return; it('mai eseguito', () => {}); });", []],
        ['un return in un if annidato', "describe('g', () => { it('prima', () => {}); if (x) { if (y) { return; } } it('dopo', () => {}); });", []],
        ['un return di una funzione annidata non conta', 'describe(\'g\', () => { if (x) { const f = () => { return 1; }; f(); } it(\'resta\', () => {}); });', ['resta']],
        ['skip con la chiave fra virgolette', 'it(\'e\', ({ \'skip\': salta }) => salta());', []],
        ['skip con la chiave calcolata', 'it(\'f\', ({ [\'skip\']: salta }) => salta());', []],
        ['una chiave fra virgolette che non è skip', "it('g', ({ 'expect': aspetta }) => { aspetta(1); });", []],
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
        ['il contesto usato per altro', "it('quattro', (ctx) => { ctx.expect(1).toBe(1); });", ['quattro']],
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
            "describe('c', () => { it('omonimo scritto', () => {}); return; it('omonimo scritto', () => {}); });",
        ].join('\n'));
        const lettura = leggiTest(sorgente, 'prova.test.ts', 'elenco');
        const prova = (test: string) => esitoDellaProva(lettura, voce({ prova: { file: 'prova.test.ts', test } }));
        expect(prova('stesso titolo')).toContain('ambiguo');
        expect(prova('riga 1')).toContain('ambiguo');
        expect(prova('unico titolo')).toBeNull();
        expect(prova('omonimo scritto')).toContain('ambiguo');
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

    const fileSchema = 'src/certificazione/atteso.schema.test.ts';
    const motivo = 'tabella non verificabile: %s: quello che atteso.test non guarda nel JSON della classe';

    it('la tabella non verificabile di atteso.schema.test.ts invalida tutto il file', () => {
        const sorgente = readFileSync(join(radice, fileSchema), 'utf8');
        expect(leggiTest(sorgente, fileSchema)).toEqual({ titoli: [], scritti: [], errore: motivo });
    });

    it('una voce che cita un test prima della tabella di atteso.schema.test.ts resta senza prova', () => {
        const eccezione = voce({ prova: { file: fileSchema, test: 'caricano senza errori e sono intere' } });
        expect(provaMancante(eccezione)).toBe(`file non verificabile ${fileSchema}: ${motivo}`);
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
