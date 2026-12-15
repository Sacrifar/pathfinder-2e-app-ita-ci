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

/**
 * Le opzioni di vitest (dopo il titolo: secondo argomento, o in coda) possono spegnere un test o un gruppo: `skip`/`todo`
 * che non siano `false` scritto, opzioni sparse con `...`, o non scritte sul posto. Nel dubbio è spento.
 */
function spentoDalleOpzioni([, ...resto]: ts.NodeArray<ts.Expression>): boolean {
    const [primo, poi] = resto;
    // `it(titolo, opzioni, funzione)` con le opzioni in una variabile: non si sa che cosa dicano.
    if (poi && (ts.isArrowFunction(poi) || ts.isFunctionExpression(poi)) && !ts.isObjectLiteralExpression(primo)) return true;
    return resto.filter(ts.isObjectLiteralExpression).some((opzioni) => opzioni.properties.some((p) => {
        if (ts.isSpreadAssignment(p)) return true;
        const chiave = p.name && (ts.isIdentifier(p.name) || ts.isStringLiteralLike(p.name)) ? p.name.text : null;
        if (chiave !== null && chiave !== 'skip' && chiave !== 'todo') return false;
        return !(ts.isPropertyAssignment(p) && p.initializer.kind === ts.SyntaxKind.FalseKeyword);
    }));
}

/**
 * Titoli dei test che girano in un sorgente: primo argomento testuale di `it`/`test` (anche `.each`), fuori dai gruppi
 * `describe` spenti o condizionati. Commenti, stringhe, `it.skip`/`it.todo` e le opzioni che spengono non contano.
 */
function titoliDiTest(sorgente: string): string[] {
    const file = ts.createSourceFile('prova.test.tsx', sorgente, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const titoli: string[] = [];
    const visita = (nodo: ts.Node): void => {
        if (ts.isCallExpression(nodo)) {
            const chiamato = nodo.expression.getText(file);
            const gruppo = /^(describe|suite)\b/.test(chiamato);
            if (/^(describe|suite)(\.\w+)*\.(skip|todo|skipIf|runIf)\b/.test(chiamato)) return;
            if (gruppo && spentoDalleOpzioni(nodo.arguments)) return;
            const titolo = nodo.arguments[0];
            const diTest = /^(it|test)(\.each\b.*)?$/s.test(chiamato) && !spentoDalleOpzioni(nodo.arguments);
            if (diTest && titolo && ts.isStringLiteralLike(titolo)) titoli.push(titolo.text);
        }
        ts.forEachChild(nodo, visita);
    };
    visita(file);
    return titoli;
}

/** La prova positiva è un test che gira: il file esiste e `prova.test` è esattamente il titolo di un suo test. */
function provaMancante({ prova }: Eccezione): string | null {
    // Minuscole: su Windows il file si trova anche scritto con un'altra maiuscola.
    if (prova.file.toLowerCase() === 'src/certificazione/eccezioni.test.ts') return `non vale come prova: ${prova.file}`;
    const percorso = join(radice, prova.file);
    if (!existsSync(percorso)) return `file assente: ${prova.file}`;
    return titoliDiTest(readFileSync(percorso, 'utf8')).includes(prova.test) ? null : `test assente in ${prova.file}: ${prova.test}`;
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
        ['il file delle eccezioni stesso', 'src/certificazione/eccezioni.test.ts', 'una prova che esiste passa', 'non vale'],
        ['lo stesso file con un\'altra maiuscola', 'src/certificazione/Eccezioni.test.ts', 'una prova che esiste passa', 'non vale'],
    ])('%s', (_nome, file, test, errore) => {
        expect(provaMancante(voce({ prova: { file, test } }))).toContain(errore);
    });

    it('contano solo i titoli di test che girano', () => {
        const sorgente = [
            '// it(\'commentato\', f);',
            'const s = \'it("in una stringa", f)\';',
            'describe(\'un gruppo\', () => {',
            '    it(\'vero\', f);',
            '    test(\'anche questo\', f);',
            '    it.each([1])(\'a tabella %s\', f);',
            '    it.skip(\'saltato\', f);',
            '    it.todo(\'da fare\');',
            '    it.skipIf(true)(\'forse saltato\', f);',
            '});',
            'describe.skip(\'spento\', () => { it(\'dentro un gruppo spento\', f); });',
            'describe.skipIf(x)(\'forse spento\', () => { it(\'dentro un gruppo forse spento\', f); });',
            'it(\'saltato con opzioni\', { skip: true }, f);',
            'it(\'da fare con opzioni\', { todo: true }, f);',
            'it(\'forse saltato con opzioni\', { skip: cond }, f);',
            'it(\'forse saltato, abbreviato\', { skip }, f);',
            'it(\'opzioni sparse\', { ...opzioni }, f);',
            'it(\'opzioni in una variabile\', opzioni, () => {});',
            'it(\'opzioni in coda\', f, { skip: true });',
            'it.each([1])(\'a tabella spenta\', { skip: true }, f);',
            'describe(\'spento con opzioni\', { skip: true }, () => { it(\'dentro un gruppo con skip\', f); });',
            'describe(\'da fare con opzioni\', { todo: true }, () => { it(\'dentro un gruppo con todo\', f); });',
            'suite.skip(\'alias di describe\', () => { it(\'dentro una suite spenta\', f); });',
            'it(\'acceso con opzioni\', { skip: false, timeout: 10 }, f);',
        ].join('\n');
        expect(titoliDiTest(sorgente)).toEqual(['vero', 'anche questo', 'a tabella %s', 'acceso con opzioni']);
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
