// Codice che l'app non raggiunge partendo da src/main.tsx, incrociato con ciò che nessuna prova esegue. Segnala soltanto.
// Uso: node scripts/copertura/morto.mjs <copertura.json dell'artefatto esito-copertura> [--tutte]
// Prudente: un nome usato in qualunque punto raggiunto tiene viva la dichiarazione, un namespace tiene vivo tutto il modulo e il codice
// che gira al caricamento di un modulo conta come raggiunto. Non vede i nomi costruiti a stringa. Per i file lo stesso: import statici e dinamici.
// L'asterisco segna le funzioni che una prova, un audit, il banco o uno script importa per nome: toglierle rompe quelli.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';
import { daContare } from './aree.mjs';

const [fileCopertura, opzione] = process.argv.slice(2);
const copertura = JSON.parse(readFileSync(fileCopertura, 'utf8')).file;
const contati = Object.keys(copertura);
const sorgenti = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', 'src', 'scripts'], { maxBuffer: 1e9 }).toString().split('\n')
    .filter(f => /\.(tsx?|mts|[cm]?js|jsx)$/.test(f) && !/^src\/data\/(pf2e|module|scripts|util)\//.test(f));
const noti = new Set(sorgenti);

function risolvi(da, testo) {
    const base = testo.startsWith('@/') ? 'src/' + testo.slice(2) : testo.startsWith('.') ? posix.normalize(posix.dirname(da) + '/' + testo) : null;
    if (!base) return null;
    return [base, base + '.ts', base + '.tsx', base + '.js', base + '.mjs', base + '/index.ts', base + '/index.tsx', base.replace(/\.js$/, '.ts')]
        .find(c => noti.has(c)) ?? null;
}
const eImport = n => ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]);
const eLazy = n => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'lazy';

/** Nomi e import dinamici usati dentro un nodo, senza i tipi */
function usi(file, nodo) {
    const nomi = new Set(), dinamici = [];
    (function visita(n) {
        if (ts.isTypeNode(n) && !ts.isExpressionWithTypeArguments(n)) return;
        if (ts.isIdentifier(n)) {
            const p = n.parent;
            if (!(ts.isPropertyAccessExpression(p) && p.name === n) && !(ts.isPropertyAssignment(p) && p.name === n)) nomi.add(n.text);
        }
        if (eImport(n)) {
            const r = risolvi(file, n.arguments[0].text);
            if (r) dinamici.push(r);
        }
        ts.forEachChild(n, visita);
    })(nodo);
    return { nomi: [...nomi], dinamici };
}

const moduli = {};
const importatoDa = {};
for (const f of sorgenti) {
    const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : undefined);
    const vuoto = () => Object.create(null);
    const m = moduli[f] = { dichiarazioni: vuoto(), importa: vuoto(), esporta: vuoto(), stelle: [], avvio: [], moduliImportati: [], dinamici: [] };
    const riga = pos => sf.getLineAndCharacterOfPosition(pos).line + 1;
    const dichiara = (nome, n) => { m.dichiarazioni[nome] = { ...usi(f, n), da: riga(n.getStart()), a: riga(n.end) }; };
    (function visita(n) {
        const testo = (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier ? n.moduleSpecifier.text
            : eImport(n) ? n.arguments[0].text
                : ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) ? n.argument.literal.text : null;
        const r = testo && risolvi(f, testo);
        if (r) (importatoDa[r] ??= new Set()).add(f);
        if (r && eImport(n)) m.dinamici.push(r);
        ts.forEachChild(n, visita);
    })(sf);
    for (const s of sf.statements) {
        const modificatori = ts.canHaveModifiers(s) ? ts.getModifiers(s) ?? [] : [];
        const esportata = modificatori.some(x => x.kind === ts.SyntaxKind.ExportKeyword);
        const predefinita = modificatori.some(x => x.kind === ts.SyntaxKind.DefaultKeyword);
        if (ts.isImportDeclaration(s)) {
            const r = risolvi(f, s.moduleSpecifier.text), c = s.importClause;
            if (!r || c?.isTypeOnly) continue;
            const legami = c?.namedBindings;
            const soloTipi = legami && !c.name && ts.isNamedImports(legami) && legami.elements.length > 0 && legami.elements.every(e => e.isTypeOnly);
            if (!soloTipi) m.moduliImportati.push(r);
            if (c?.name) m.importa[c.name.text] = [r, 'default'];
            if (legami && ts.isNamespaceImport(legami)) m.importa[legami.name.text] = [r, '*'];
            else if (legami) for (const e of legami.elements) m.importa[e.name.text] = [r, (e.propertyName ?? e.name).text];
        } else if (ts.isExportDeclaration(s)) {
            const r = s.moduleSpecifier && risolvi(f, s.moduleSpecifier.text);
            if (r && !s.isTypeOnly) m.moduliImportati.push(r);
            if (!s.exportClause) { if (r) m.stelle.push(r); }
            else if (ts.isNamedExports(s.exportClause)) {
                for (const e of s.exportClause.elements) m.esporta[e.name.text] = [r || f, (e.propertyName ?? e.name).text, !r];
            }
        } else if (ts.isExportAssignment(s)) {
            dichiara('default', s);
            m.esporta.default = [f, 'default', true];
        } else if (ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s)) {
            const nome = s.name?.text ?? 'default';
            dichiara(nome, s);
            if (esportata) m.esporta[predefinita ? 'default' : nome] = [f, nome, true];
        } else if (ts.isVariableStatement(s)) {
            for (const d of s.declarationList.declarations) {
                const nomi = [];
                (function raccogli(n) { if (ts.isIdentifier(n)) nomi.push(n.text); else n.elements.forEach(e => e.name && raccogli(e.name)); })(d.name);
                for (const nome of nomi) {
                    dichiara(nome, d);
                    if (esportata) m.esporta[nome] = [f, nome, true];
                }
                // Un valore calcolato gira al caricamento. `lazy(() => import(…))` no: il componente arriva solo se qualcuno lo monta.
                const valore = d.initializer;
                if (valore && !ts.isArrowFunction(valore) && !ts.isFunctionExpression(valore) && !eLazy(valore)) m.avvio.push(usi(f, valore));
            }
        } else if (!ts.isInterfaceDeclaration(s) && !ts.isTypeAliasDeclaration(s)) m.avvio.push(usi(f, s));
    }
}

const vive = new Set(), caricati = new Set(), coda = [];
function carica(f) {
    if (caricati.has(f) || !moduli[f]) return;
    caricati.add(f);
    moduli[f].avvio.forEach(u => coda.push([f, u]));
    moduli[f].moduliImportati.forEach(carica);
}
function esportazione(f, nome, visti = new Set()) {
    const chiave = f + '#' + nome, m = moduli[f];
    if (!m || visti.has(chiave)) return;
    visti.add(chiave);
    if (nome === '*') {
        for (const e in m.esporta) esportazione(f, e, visti);
        m.stelle.forEach(s => esportazione(s, '*', visti));
    } else if (m.esporta[nome]) {
        const [dove, quale, qui] = m.esporta[nome];
        if (qui) locale(dove, quale); else esportazione(dove, quale, visti);
    } else m.stelle.forEach(s => esportazione(s, nome, visti));
}
function locale(f, nome) {
    const m = moduli[f];
    if (m.dichiarazioni[nome]) {
        if (vive.has(f + '#' + nome)) return;
        vive.add(f + '#' + nome);
        coda.push([f, m.dichiarazioni[nome]]);
    } else if (m.importa[nome]) esportazione(...m.importa[nome]);
}
carica('src/main.tsx');
while (coda.length) {
    const [f, u] = coda.pop();
    u.nomi.forEach(nome => locale(f, nome));
    u.dinamici.forEach(d => { carica(d); esportazione(d, '*'); });
}

/** Dichiarazione a cui porta un'esportazione, seguendo le riesportazioni */
function origine(f, nome, visti = new Set()) {
    const m = moduli[f];
    if (!m || visti.has(f + '#' + nome)) return null;
    visti.add(f + '#' + nome);
    if (m.esporta[nome]) {
        const [dove, quale, qui] = m.esporta[nome];
        if (!qui) return origine(dove, quale, visti);
        return moduli[dove].dichiarazioni[quale] ? dove + '#' + quale : m.importa[quale] ? origine(...m.importa[quale], visti) : null;
    }
    for (const s of m.stelle) {
        const o = origine(s, nome, visti);
        if (o) return o;
    }
    return null;
}
const nomiEsportati = (f, visti = new Set()) => visti.has(f) || !moduli[f] ? []
    : (visti.add(f), [...Object.keys(moduli[f].esporta), ...moduli[f].stelle.flatMap(s => nomiEsportati(s, visti))]);

const diProva = f => !daContare(f);
const usateDaProve = new Map();
for (const f of sorgenti.filter(diProva)) {
    const m = moduli[f], legami = Object.values(m.importa);
    const segna = (da, nome) => {
        const o = origine(da, nome);
        if (o) usateDaProve.set(o, [...usateDaProve.get(o) ?? [], f]);
    };
    for (const [da, nome] of legami) if (nome !== '*') segna(da, nome);
    // Modulo intero, con `* as` o import(): valgono i nomi scritti nel file.
    const interi = new Set([...legami.filter(([, nome]) => nome === '*').map(([da]) => da), ...m.dinamici]);
    if (!interi.size) continue;
    const parole = new Set(readFileSync(f, 'utf8').match(/[\w$]+/g));
    for (const da of interi) for (const nome of new Set(nomiEsportati(da))) if (parole.has(nome)) segna(da, nome);
}

const scoperte = f => copertura[f].totale.righe[1] - copertura[f].totale.righe[0];
console.log('FILE MAI CARICATI DALL\'APP (righe del file, righe eseguibili scoperte, chi li importa)');
for (const f of contati.filter(x => !caricati.has(x)).sort((a, b) => scoperte(b) - scoperte(a))) {
    const da = [...importatoDa[f] ?? []];
    // Un file caricato può importarne uno non caricato solo per i tipi.
    const app = da.filter(x => !diProva(x)).map(x => caricati.has(x) ? x + ' [solo tipi]' : x);
    console.log(`${readFileSync(f, 'utf8').split('\n').length}\t${scoperte(f)}\t${f}\t${app.join(', ') || 'nessun file dell\'app'}${da.length > app.length ? ` (+${da.length - app.length} di prova)` : ''}`);
}
const perFile = {};
let quante = 0;
for (const f of contati.filter(x => caricati.has(x))) {
    for (const [nome, d] of Object.entries(moduli[f].dichiarazioni)) {
        if (vive.has(f + '#' + nome)) continue;
        quante++;
        // Istanbul non dà il nome alle funzioni freccia e le fa cominciare dal corpo: vale la più esterna che finisce con la dichiarazione.
        const mai = copertura[f].funzioniScoperte.find(x => x.da >= d.da && x.a <= d.a && (x.nome === nome || x.a === d.a));
        if (mai) (perFile[f] ??= []).push({ nome, righe: mai.righe, prove: usateDaProve.get(f + '#' + nome) });
    }
}
const somma = l => l.reduce((s, x) => s + x.righe, 0);
const elenco = Object.entries(perFile).sort((a, b) => somma(b[1]) - somma(a[1]));
const funzioni = elenco.flatMap(([, l]) => l);
console.log(`\nNEI FILE CARICATI: ${quante} dichiarazioni che nessun punto dell'app usa; di queste ${funzioni.length} funzioni che nemmeno suite, isolati e audit eseguono, in ${elenco.length} file, ${somma(funzioni)} righe`);
for (const [f, l] of opzione === '--tutte' ? elenco : elenco.slice(0, 30)) console.log(`${somma(l)}\t${f}\t${l.length}: ${l.map(x => x.nome + (x.prove ? '*' : '')).join(' ')}`);
const segnate = elenco.flatMap(([f, l]) => l.filter(x => x.prove).map(x => ({ f, ...x })));
console.log(`\n* ${segnate.length} di quelle funzioni, ${somma(segnate)} righe, le importa una prova, un audit, il banco o uno script: non toglierle senza guardare lì`);
for (const x of segnate) console.log(`${x.nome}\t${x.f}\t${x.prove.join(', ')}`);
