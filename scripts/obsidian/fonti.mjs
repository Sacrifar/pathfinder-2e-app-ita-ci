// Le fonti dell'esportazione verso Obsidian (esporta.mjs): il registro degli audit e, per ognuno, un adattatore che legge i
// SUOI file dei noti e li porta in una forma sola. Sola lettura del repo, nessuna rete.
//
// I file dei noti vengono ESEGUITI (transpilati con il TypeScript del repo in una cartella temporanea), non letti a regex: cosi'
// i numeri sono quelli che gli audit confrontano. Un file che cambia forma fa fallire l'esportazione con un messaggio, non
// scrive numeri sbagliati.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { parseInventory } from './testi.mjs';

export const REPO_URL = 'https://github.com/Sacrifar/pathfinder-2e-app-ita';
export const BRANCH = 'lavoro/migliorie-6';

/** Le zone sono quelle della tabella «Zone per rischio» di docs/audit/INVENTARIO-COPERTURA.md (controllato alla lettura) */
const Z = {
    difese: 'Difese, condizioni, buff ed effetti',
    testo: 'Testo italiano a schermo',
    privilegi: 'Privilegi e sistemi di classe',
    talenti: 'Talenti e archetipi',
    layout: 'Layout desktop e mobile',
    origini: 'Background, eredità, stirpi',
    incantesimi: 'Incantesimi',
    compagni: 'Compagni, famigli, eidolon, forme di battaglia',
    armi: 'Armi, danni, dadi, impulsi',
    builder: 'Builder, livelli, ricalcolo, abilità',
    salvataggio: 'Salvataggio, importazione, cloud',
    oggetti: 'Equipaggiamento e oggetti',
    gm: 'Lato GM (bestiario, editor, difese, sessione)',
};
/** Un difetto che non sta in una zona sola (o che l'audit non permette di collocare) */
export const CROSS_ZONE = 'trasversale';
export const SEVERITIES = ['alta', 'media', 'bassa'];

function fail(message) {
    throw new Error(`obsidian:esporta — ${message}`);
}

function severity(value, where) {
    if (!SEVERITIES.includes(value)) fail(`gravità «${value}» non riconosciuta in ${where}`);
    return value;
}

function mapped(table, key, where) {
    if (!(key in table)) fail(`«${key}» non ha una zona in ${where}: aggiungila alla mappa di scripts/obsidian/fonti.mjs`);
    return table[key];
}

/** Il valore esportato, o un errore che dice quale manca */
function pick(module, name, file) {
    if (module[name] === undefined) fail(`${file} non esporta più ${name}`);
    return module[name];
}

/**
 * Transpila i file TS richiesti in una cartella temporanea e li importa. `stubs`: import da sostituire con un modulo finto (le
 * funzioni di confronto di K9 servono solo dentro `matches`, che qui non si chiama; caricarle vorrebbe dire caricare l'app).
 */
async function loadTypeScript(repo, files, stubs) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pf2e-obsidian-'));
    try {
        const names = new Set(files.map(f => path.basename(f, '.ts')));
        for (const [name, source] of Object.entries(stubs)) fs.writeFileSync(path.join(dir, `${name}.mjs`), source);
        for (const file of files) {
            const source = fs.readFileSync(path.join(repo, file), 'utf8');
            const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
            const rewritten = output.replace(/(from\s+['"])\.\/([A-Za-z0-9_.]+)(['"])/g, (_m, head, name, tail) => {
                if (!names.has(name) && !(name in stubs)) fail(`${file} importa ./${name}: aggiungilo ai file da leggere in scripts/obsidian/fonti.mjs`);
                return `${head}./${name}.mjs${tail}`;
            });
            fs.writeFileSync(path.join(dir, `${path.basename(file, '.ts')}.mjs`), rewritten);
        }
        const modules = {};
        for (const file of files) {
            const name = path.basename(file, '.ts');
            modules[name] = await import(pathToFileURL(path.join(dir, `${name}.mjs`)).href);
        }
        return modules;
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

/** Voce comune: una nota di difetto. `rows` = le righe note raggruppate sotto la nota (chiave, casi, gravità); `pr` solo se non è quella dell'audit */
const defect = ({ id, key, name, gravity, zone, cases, nature = 'difetto', text, rows = [], pr }) =>
    ({ id, key, name, gravity, zone, cases, nature, text, rows, ...(pr ? { pr } : {}) });

const total = list => list.reduce((n, item) => n + item.cases, 0);

/** Raggruppa per una chiave di testo, nell'ordine di comparsa */
function groupBy(items, keyOf) {
    const groups = new Map();
    for (const item of items) {
        const key = keyOf(item);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
    }
    return groups;
}

function compagni({ 'compagni.known': known }) {
    const file = 'src/audit/compagni.known.ts';
    const bugs = pick(known, 'KNOWN_BUGS', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const zones = { pg: Z.compagni, famiglio: Z.compagni, eidolon: Z.compagni, compagno: Z.compagni, forma: Z.compagni, evocazione: Z.compagni, testo: Z.testo };
    const defects = Object.entries(bugs).map(([key, bug]) => {
        if (!(key in cases)) fail(`${file}: la riga «${key}» non ha il numero di casi`);
        return defect({
            id: key, key, name: `Compagni - ${key.replace(/:/g, ' ')}`, gravity: severity(bug.severity, file),
            zone: mapped(zones, key.split(':')[0], file), cases: cases[key], text: bug.note,
        });
    });
    return { defects, numbers: [] };
}

/** La PR dell'estensione di K9 (tipo scritto a mano, nomi ed elenchi nelle uscite, scelte d'arma): i suoi difetti puntano li' */
const K9_EXTENSION_PR = 352;

/**
 * Nella parita' la zona viene dalla famiglia; nell'estensione una famiglia tocca zone diverse (le invarianti: scelte dei privilegi e testo delle
 * tendine), quindi la zona e' del singolo difetto
 */
function k9({ 'k9Parity.known': parity, 'k9Ext.known': extension }) {
    const familyZones = { strikes: Z.armi, shield: Z.difese, physical: CROSS_ZONE, spells: Z.incantesimi, impulses: Z.armi };
    const extensionZones = { 'K9E-01': Z.oggetti, 'K9E-02': Z.privilegi, 'K9E-03': Z.privilegi, 'K9E-04': Z.testo, 'K9E-05': Z.testo, 'K9E-06': Z.privilegi, 'K9E-07': Z.talenti };
    const lists = [
        { module: parity, file: 'src/audit/k9Parity.known.ts', names: ['KNOWN_BUGS', 'KNOWN_CASES', 'K9_EXCEPTIONS'], zoneOf: (bug, file) => mapped(familyZones, bug.family, file) },
        { module: extension, file: 'src/audit/k9Ext.known.ts', names: ['EXT_KNOWN', 'EXT_KNOWN_CASES', 'EXT_EXCEPTIONS'], zoneOf: (bug, file) => mapped(extensionZones, bug.id, file), pr: K9_EXTENSION_PR },
    ].map(({ module, file, names, zoneOf, pr }) => {
        const [bugs, cases, exceptions] = names.map(name => pick(module, name, file));
        const numberOf = (id, mode) => cases[id]?.[mode] ?? fail(`${file}: ${id} non ha i casi del giro «${mode}»`);
        return {
            exceptions: exceptions.length,
            normal: bugs.reduce((n, b) => n + numberOf(b.id, 'normale'), 0),
            defects: bugs.map(bug => defect({
                id: bug.id, key: bug.id, name: bug.id, gravity: severity(bug.severity, file), zone: zoneOf(bug, file),
                cases: numberOf(bug.id, 'completa'), text: bug.description, pr,
                rows: [{ key: 'casi nel giro normale', cases: numberOf(bug.id, 'normale') }],
            })),
        };
    });
    return {
        defects: lists.flatMap(l => l.defects),
        numbers: [
            ['Casi nel giro normale (difetti)', lists.reduce((n, l) => n + l.normal, 0)],
            ['Differenze volute (eccezioni)', lists.reduce((n, l) => n + l.exceptions, 0)],
        ],
    };
}

function background({ 'backgroundHeritage.known': known }) {
    const file = 'src/audit/backgroundHeritage.known.ts';
    const bugs = pick(known, 'KNOWN_BUGS', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const exceptions = pick(known, 'EXCEPTIONS', file);
    const casesOf = key => cases[key] ?? 1;
    const defects = bugs.map(bug => defect({
        id: bug.id, key: bug.id, name: `Background ed eredità - ${bug.id}`, gravity: severity(bug.severity, file), zone: Z.origini,
        cases: bug.keys.reduce((n, key) => n + casesOf(key), 0), text: bug.title,
        rows: bug.keys.map(key => ({ key, cases: casesOf(key) })),
    }));
    const keys = exceptions.flatMap(e => e.keys);
    return {
        defects,
        numbers: [
            ['Righe del cricchetto nei difetti', bugs.reduce((n, b) => n + b.keys.length, 0)],
            ['Righe di eccezione (con motivo)', keys.length],
            ['Casi nelle eccezioni', keys.reduce((n, key) => n + casesOf(key), 0)],
        ],
    };
}

/** L'audit dei campi non ha difetti provati: le note sono i motivi «da verificare (gravità)», uno per motivo identico */
function ruleFields({ 'ruleFields.known': known }) {
    const file = 'src/audit/ruleFields.known.ts';
    const unread = pick(known, 'UNREAD_FIELDS', file);
    const defaults = pick(known, 'DEFAULT_ON_KNOWN', file);
    const presentation = pick(known, 'PRESENTATION_FIELDS', file);
    const forced = pick(known, 'FORCED_SPEED_SOURCES', file);
    const unprovable = pick(known, 'UNPROVABLE_FIELDS', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const entries = [
        ...Object.entries(unread).map(([key, reason]) => ({ list: 'campo non letto', key, reason })),
        ...Object.entries(defaults).map(([key, reason]) => ({ list: 'spunta spenta', key, reason })),
    ].map(entry => {
        if (!(entry.key in cases)) fail(`${file}: la riga «${entry.key}» non ha il numero di casi`);
        const match = /^da verificare \((alta|media|bassa)\): (.*)$/s.exec(entry.reason);
        if (!match && !entry.reason.startsWith('eccezione:')) fail(`${file}: il motivo di «${entry.key}» non comincia con «eccezione:» né con «da verificare (gravità):»`);
        return { ...entry, cases: cases[entry.key], gravity: match?.[1], why: match?.[2] };
    });
    const open = entries.filter(e => e.gravity);
    const defects = [...groupBy(open, e => `${e.list}\n${e.gravity}\n${e.why}`).values()].map(group => {
        const [first] = group;
        const label = first.key.replace('|', ' ');
        const more = group.length > 2 ? ` e altri ${group.length - 1}` : group.length === 2 ? ' e 1 altro' : '';
        return defect({
            id: `${first.list}:${first.key}`, key: `${first.list}:${first.key}${more}`, name: `Campi - ${label}${more}`,
            gravity: severity(first.gravity, file), zone: CROSS_ZONE, cases: total(group), nature: 'da-verificare', text: first.why,
            rows: group.map(e => ({ key: e.key, cases: e.cases })),
        });
    });
    return {
        defects,
        numbers: [
            ['Righe «da verificare»', open.length],
            ['Righe di eccezione tra campi e spunte', entries.length - open.length],
            ['Campi di sola presentazione', Object.keys(presentation).length],
            ['Velocità forzate, giuste dal testo', Object.keys(forced).length],
            ['Coppie che il testo non può dimostrare', unprovable.length],
        ],
    };
}

function k16({ 'k16Occorrenze.known': known, k16OccorrenzeGruppi: groups }) {
    const file = 'src/audit/k16Occorrenze.known.ts';
    const bugs = pick(known, 'KNOWN_BUGS', file);
    const split = pick(known, 'KNOWN_SPLIT', file);
    const all = pick(groups, 'GROUPS', 'src/audit/k16OccorrenzeGruppi.ts');
    const cases = pick(known, 'KNOWN_CASES', file);
    const zones = { concessione: Z.privilegi, forma: Z.compagni, stirpe: Z.origini };
    const defects = Object.entries(bugs).map(([key, bug]) => {
        if (!Number.isInteger(bug.cases)) fail(`${file}: il difetto «${key}» non ha il numero di regole`);
        return defect({
            id: key, key, name: `K16 - ${key.replace(/:/g, ' ')}`, gravity: severity(bug.severity, file),
            zone: mapped(zones, key.split(':')[0], file), cases: bug.cases, text: bug.note,
        });
    });
    const regole = kind => all.filter(g => g.kind === kind).reduce((n, g) => n + (cases[g.id] ?? 0), 0);
    return {
        defects,
        numbers: [
            ['Gruppi «eccezione» (regole)', `${all.filter(g => g.kind === 'eccezione').length} (${regole('eccezione')})`],
            ['Gruppi «non verificato» (regole)', `${all.filter(g => g.kind === 'non-verificato').length} (${regole('non-verificato')})`],
            ...Object.entries(split).map(([name, n]) => [`Non verificate: ${name}`, n]),
        ],
    };
}

/** Il componente di ogni riga del testo italiano sta solo nei commenti «// ── Componente (n) ──»: le righe lette devono coincidere con l'elenco */
function italianComponents(source, rows, file) {
    const components = [];
    let current;
    for (const line of source.split(/\r?\n/)) {
        const header = /^\s*\/\/ ── (.+?) \((\d+)\) ──/.exec(line);
        if (header) { current = header[1]; continue; }
        if (current !== undefined && /^\s*\[\s*["']/.test(line)) components.push({ component: current, line });
    }
    if (components.length !== rows.length) fail(`${file}: ${components.length} righe sotto un componente, ${rows.length} nell'elenco`);
    return components.map(({ component, line }, i) => {
        // la riga del sorgente e quella dell'elenco devono essere la stessa: si confronta la chiave, riletta dal sorgente
        const written = ts.transpileModule(`export default ${line.trim().replace(/,$/, '')};`, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
        if (!written.includes(rows[i][0].slice(0, rows[i][0].indexOf('|')))) fail(`${file}: le righe sotto «${component}» non corrispondono all'elenco`);
        return component;
    });
}

function italianText({ 'testoIt.known': known }, repo) {
    const file = 'src/audit/testoIt.known.ts';
    const rows = pick(known, 'KNOWN_BUGS', file);
    const components = italianComponents(fs.readFileSync(path.join(repo, file), 'utf8'), rows, file);
    const items = rows.map(([key, gravity, attribute, full, sample], i) => ({
        component: components[i], rule: key.slice(0, key.indexOf('|')), text: key.slice(key.indexOf('|') + 1), key, gravity: severity(gravity, file), attribute, cases: full, sample,
    }));
    const defects = [...groupBy(items, r => `${r.component}\n${r.rule}\n${r.gravity}`).values()].map(group => {
        const [first] = group;
        return defect({
            id: `${first.component}:${first.rule}:${first.gravity}`, key: `${first.component} · ${first.rule} · ${first.gravity}`,
            name: `Testo IT - ${first.component} - ${first.rule} (${first.gravity})`, gravity: first.gravity, zone: Z.testo, cases: total(group),
            text: `${group.length === 1 ? '1 testo' : `${group.length} testi`} che «${first.component}» disegna, regola «${first.rule}».`,
            rows: group.map(r => ({ key: r.text, cases: r.cases, extra: r.attribute || 'testo visibile' })),
        });
    });
    return {
        defects,
        numbers: [
            ['Testi noti (righe del cricchetto)', rows.length],
            ['Componenti coinvolti', new Set(components).size],
            ['Testi visti dal campione normale', items.filter(r => r.sample > 0).length],
        ],
    };
}

function languageLayout(_modules, repo) {
    const file = 'docs/audit/lingua-layout-noti.json';
    const voices = JSON.parse(fs.readFileSync(path.join(repo, file), 'utf8')).voci ?? fail(`${file}: manca «voci»`);
    const grades = { alta: 'alta', media: 'media', bassa: 'bassa' };
    const items = Object.entries(voices).map(([key, voice]) => {
        const [where, type, ...rest] = key.split('|');
        const [screen, width] = where.split('@');
        if (!type || !width || !Number.isInteger(voice.n)) fail(`${file}: voce «${key}» in una forma non attesa`);
        return { key, screen, width, type, element: rest.join('|'), gravity: mapped(grades, voice.g, file), cases: voice.n };
    });
    const defects = [...groupBy(items, v => `${v.type}\n${v.screen}\n${v.gravity}`).values()].map(group => {
        const [first] = group;
        return defect({
            id: `${first.type}:${first.screen}:${first.gravity}`, key: `${first.type} · ${first.screen} · ${first.gravity}`,
            name: `Lingua e layout - ${first.type} - ${first.screen} (${first.gravity})`, gravity: first.gravity,
            zone: first.type.startsWith('lingua-') ? Z.testo : Z.layout, cases: total(group),
            text: `«${first.type}» nella schermata «${first.screen}», larghezze ${[...new Set(group.map(v => v.width))].sort((a, b) => a - b).join(', ')}.`,
            rows: group.map(v => ({ key: v.element, cases: v.cases, extra: `${v.width} px` })),
        });
    });
    return {
        defects,
        numbers: [
            ['Voci note (schermata @ larghezza)', items.length],
            ['Schermate coinvolte', new Set(items.map(v => v.screen)).size],
        ],
    };
}

/** Le celle `riga|colonna` di ogni difetto: il loro valore è la differenza osservata, non un conteggio (ogni cella è un caso) */
function k10({ 'k10Matrix.known': known }) {
    const file = 'src/audit/k10Matrix.known.ts';
    const bugs = pick(known, 'KNOWN_BUGS', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const zones = { 'K10-01': Z.difese, 'K10-02': Z.incantesimi };
    const cells = bugs.flatMap(bug => Object.keys(bug.cells));
    if (new Set(cells).size !== cells.length) fail(`${file}: una cella è elencata due volte`);
    if (cells.length !== cases.completa) fail(`${file}: ${cells.length} celle nei difetti, KNOWN_CASES.completa ne dice ${cases.completa}`);
    if (!Number.isInteger(cases.normale)) fail(`${file}: KNOWN_CASES.normale non è un numero`);
    const defects = bugs.map(bug => defect({
        id: bug.id, key: bug.id, name: bug.id, gravity: severity(bug.severity, file), zone: mapped(zones, bug.id, file),
        cases: Object.keys(bug.cells).length, text: `${bug.title}\n\nDove: ${bug.file}`,
        rows: Object.entries(bug.cells).map(([cell, observed]) => ({ key: `${cell} → differenza osservata ${observed}`, cases: 1 })),
    }));
    return { defects, numbers: [['Celle che non tornano nel giro normale', cases.normale], ['Celle che non tornano nel giro completo', cases.completa]] };
}

/** La gravità di una voce dei flussi che non la dice nella nota (la nota è facoltativa e le voci le scrive `qa:flussi --aggiorna`) */
const FLOW_FALLBACK_GRAVITY = 'media';

function flows(_modules, repo, warnings) {
    const file = 'docs/audit/flussi-noti.json';
    const listed = JSON.parse(fs.readFileSync(path.join(repo, file), 'utf8'));
    const voices = listed.voci ?? fail(`${file}: manca «voci»`);
    const expected = listed.attese ?? fail(`${file}: manca «attese»`);
    // I percorso@larghezza che girano solo con AUDIT_FULL=1: senza l'elenco i numeri dei due giri si confonderebbero
    const fullOnly = Array.isArray(listed.soloCompleti) ? new Set(listed.soloCompleti) : fail(`${file}: manca «soloCompleti»`);
    /** `n` è un numero, o {normale, completa} nei percorsi che con AUDIT_FULL=1 provano più casi; null = forma non attesa */
    const flowCases = (n) => {
        if (Number.isInteger(n)) return { normale: n, completa: n };
        const modes = n && typeof n === 'object' ? Object.keys(n) : [];
        return modes.length && modes.every(m => (m === 'normale' || m === 'completa') && Number.isInteger(n[m])) ? n : null;
    };
    const zones = {
        livelli: Z.builder, json: Z.salvataggio, inventario: Z.oggetti, 'inventario-stati': Z.oggetti, rune: Z.oggetti,
        riposo: Z.privilegi, mutaforma: Z.compagni, 'mutaforma-tipi': Z.compagni, gm: Z.gm, 'gm-scorrimento': Z.gm, colpo: Z.armi,
    };
    const items = Object.entries(voices).map(([key, voice]) => {
        const [where, step, ...rest] = key.split('|');
        const [flow, width] = where.split('@');
        const counts = flowCases(voice.n);
        if (!flow || !/^\d+$/.test(width ?? '') || !step || !rest.length || !counts) fail(`${file}: voce «${key}» in una forma non attesa`);
        // Come per K9, la nota conta il giro completo; la riga dice quando il normale ne vede un numero diverso
        if (counts.completa === undefined) warnings.push(`${file}: la voce «${key}» non è registrata nel giro completo: contati i casi del giro normale.`);
        const differs = counts.completa !== undefined && counts.normale !== counts.completa;
        const modeNote = fullOnly.has(where) ? ' · solo nel giro completo' : differs ? ` · nel giro normale: ${counts.normale ?? 0}` : '';
        const written = /\((alta|media|bassa)\)/.exec(voice.nota ?? '')?.[1];
        if (!written) warnings.push(`${file}: la voce «${key}» non indica la gravità nella nota: messa ${FLOW_FALLBACK_GRAVITY}, «da verificare».`);
        return {
            flow, width, step, expectation: rest.join('|'), cases: counts.completa ?? counts.normale, modeNote,
            seen: voice.es ?? '', note: voice.nota ?? '', zone: mapped(zones, flow, file),
            gravity: written ?? FLOW_FALLBACK_GRAVITY, nature: written ? 'difetto' : 'da-verificare',
        };
    });
    const defects = [...groupBy(items, v => `${v.flow}\n${v.step}\n${v.gravity}\n${v.nature}`).values()].map(group => {
        const [first] = group;
        const unrated = first.nature === 'da-verificare';
        const observed = [...new Set(group.map(v => [`Atteso: ${v.expectation}. Osservato: ${v.seen || 'non indicato'}.`, v.note].filter(Boolean).join('\n\n')))];
        return defect({
            id: `${first.flow}:${first.step}:${first.gravity}:${first.nature}`, key: `${first.flow} · ${first.step} · ${first.gravity}${unrated ? ' · da verificare' : ''}`,
            // il passo per ultimo: il nome viene tagliato a 100 caratteri, e gravità e «da verificare» distinguono le note
            name: `Flussi - ${first.flow} (${first.gravity}${unrated ? ', da verificare' : ''}) - ${first.step}`,
            gravity: first.gravity, zone: first.zone, cases: total(group), nature: first.nature,
            text: [...(unrated ? [`L’elenco non indica la gravità: «${FLOW_FALLBACK_GRAVITY}» è messa qui, non dall’audit.`] : []), ...observed].join('\n\n'),
            rows: group.map(v => ({ key: v.expectation, cases: v.cases, extra: `${v.width} px${v.modeNote}` })),
        });
    });
    // le attese valutate sono le stesse nei due modi: cambiano solo i percorso@larghezza che girano
    const runNumbers = (widths) => `${widths.reduce((n, [, count]) => n + count, 0)} attese, ${widths.length} percorsi`;
    const everyWidth = Object.entries(expected);
    return {
        defects,
        numbers: [
            ['Giro normale: attese e percorsi per larghezza', runNumbers(everyWidth.filter(([where]) => !fullOnly.has(where)))],
            ['Giro completo (AUDIT_FULL=1): attese e percorsi per larghezza', runNumbers(everyWidth)],
            ['Voci note', items.length],
        ],
    };
}

/**
 * Tabelle scritte a mano e ordine del ricalcolo: un elenco dei noti per due audit. Una nota per elenco e motivo identico; i casi
 * stanno in KNOWN_CASES, con la chiave preceduta dal prefisso dell'elenco. Le rune con livello o prezzo diverso sono due note
 */
function tables({ 'tabelleRicalcolo.known': known }) {
    const file = 'src/audit/tabelleRicalcolo.known.ts';
    const cases = pick(known, 'KNOWN_CASES', file);
    const numbers = Object.entries(pick(known, 'RUNE_NUMERI_DIVERSI', file));
    const offered = Object.entries(pick(known, 'RUNE_OFFERTE_SENZA_CATALOGO', file));
    const exceptions = offered.filter(([, reason]) => reason.startsWith('eccezione:'));
    const lists = [
        { name: 'Materiali applicati gratis', zone: Z.oggetti, prefix: 'gratis', rows: Object.entries(pick(known, 'MATERIALI_GRATIS', file)) },
        { name: 'Prezzi delle rune diversi dal catalogo', zone: Z.oggetti, prefix: 'numero', rows: numbers.filter(([key]) => key.includes(': prezzo ')) },
        { name: 'Livelli delle rune diversi dal catalogo', zone: Z.oggetti, prefix: 'numero', rows: numbers.filter(([key]) => key.includes(': livello ')) },
        { name: 'Basi dei nomi delle rune diverse dal catalogo', zone: Z.testo, prefix: 'runa', rows: Object.entries(pick(known, 'RUNE_BASI_DIVERSE', file)) },
        // le righe senza «eccezione:» sono difetti: una scritta male si ferma sul controllo del motivo, qui sotto
        { name: 'Rune in vendita che il catalogo non ha', zone: Z.oggetti, prefix: 'offerta', rows: offered.filter(entry => !exceptions.includes(entry)) },
        { name: 'Velocità della finestra del Mutaforma', zone: Z.talenti, prefix: 'velocità', rows: Object.entries(pick(known, 'VELOCITA_DIVERSE', file)) },
        { name: 'Un ricalcolo non basta', zone: Z.builder, prefix: 'ricalcolo', rows: Object.entries(pick(known, 'RICALCOLO_NOTI', file)) },
    ];
    // gli indici 1 e 2 sono le due liste di RUNE_NUMERI_DIVERSI
    if (lists[1].rows.length + lists[2].rows.length !== numbers.length) fail(`${file}: una riga di RUNE_NUMERI_DIVERSI non è né di prezzo né di livello`);
    const defects = lists.flatMap(list => {
        const groups = [...groupBy(list.rows, ([, reason]) => reason).values()];
        return groups.map(group => {
            const [[firstKey, reason]] = group;
            const match = /^da correggere \((alta|media|bassa)\): (.*)$/s.exec(reason);
            if (!match) fail(`${file}: il motivo di «${firstKey}» non comincia con «da correggere (gravità):»`);
            const rows = group.map(([key]) => {
                const full = `${list.prefix} ${key}`;
                if (!(full in cases)) fail(`${file}: la riga «${full}» non ha il numero di casi`);
                return { key, cases: cases[full] };
            });
            const name = groups.length > 1 ? `${list.name} - ${firstKey}` : list.name;
            return defect({
                id: `${list.prefix}:${firstKey}`, key: name, name: `Tabelle - ${name}`, gravity: severity(match[1], file),
                zone: list.zone, cases: total(rows), text: match[2], rows,
            });
        });
    });
    return {
        defects,
        numbers: [
            ['Materiali offerti senza un prezzo (dichiarati)', Object.keys(pick(known, 'MATERIALI_SENZA_PREZZO', file)).length],
            ['Voci non in vendita senza una runa del catalogo', Object.keys(pick(known, 'RUNE_SENZA_CATALOGO', file)).length],
            ['Rune in vendita senza catalogo, eccezioni motivate', exceptions.length],
            ['Oggetti di cui non si prova il cambio del valore letto', Object.keys(pick(known, 'LETTURE_SENZA_VELOCITA', file)).length],
        ],
    };
}

/**
 * Una nota per difetto, con i casi del giro completo. Le righe sono le chiavi del difetto; per ST-07 (nessun avviso) i talenti di
 * KNOWN_SILENT e per ST-09 (concessione bloccata) le forme di KNOWN_BLOCKED, che nel file stanno fuori dalle chiavi.
 */
function talentChoices({ 'sceltaTalenti.known': known }) {
    const file = 'src/audit/sceltaTalenti.known.ts';
    const bugs = pick(known, 'KNOWN_BUGS', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const picker = pick(known, 'KNOWN_QI_CASES', file);
    const apart = { 'ST-07': pick(known, 'KNOWN_SILENT', file), 'ST-09': pick(known, 'KNOWN_BLOCKED', file).completa };
    const zones = {
        'ST-01': Z.talenti, 'ST-02': Z.talenti, 'ST-03': Z.talenti, 'ST-04': Z.difese, 'ST-05': Z.armi, 'ST-06': Z.difese,
        'ST-07': Z.origini, 'ST-08': Z.talenti, 'ST-09': Z.origini,
    };
    const defects = bugs.map(bug => {
        const entries = Object.entries(apart[bug.id] ?? bug.keys);
        if (!entries.length) fail(`${file}: ${bug.id} non ha righe`);
        const rows = entries.map(([key, count]) => ({ key, cases: count }));
        return defect({
            id: bug.id, key: bug.id, name: `Scelte talenti - ${bug.id}`, gravity: severity(bug.severity, file),
            zone: mapped(zones, bug.id, file), cases: total(rows), text: bug.title, rows,
        });
    });
    // il file separa i casi: quelli del selettore (ST-08) da quelli del piano e del pannello
    const selector = total(defects.filter(d => d.id === 'ST-08'));
    const others = total(defects) - selector;
    if (others !== cases.completa) fail(`${file}: ${others} casi nei difetti, KNOWN_CASES.completa ne dice ${cases.completa}`);
    if (selector !== picker) fail(`${file}: ${selector} casi nel selettore, KNOWN_QI_CASES ne dice ${picker}`);
    return {
        defects,
        numbers: [
            ['Casi del pannello e del piano, giro normale', cases.normale],
            ['Casi del pannello e del piano, giro completo', cases.completa],
            ['Casi del selettore dei talenti', picker],
        ],
    };
}

/** I tipi di danno: una nota per difetto; le righe sono le voci `file#elenco|voce` scritte nel codice */
function damageTypes({ 'tipiDanno.known': known }) {
    const file = 'src/audit/tipiDanno.known.ts';
    const bugs = pick(known, 'DIFETTI', file);
    const cases = pick(known, 'KNOWN_CASES', file);
    const exceptions = pick(known, 'ECCEZIONI', file);
    const zones = { 'TD-01': Z.armi, 'TD-02': Z.armi, 'TD-03': Z.difese, 'TD-05': Z.gm, 'TD-06': Z.difese, 'TD-07': Z.difese };
    if (Object.keys(cases).length !== bugs.length) fail(`${file}: ${bugs.length} difetti, KNOWN_CASES ne ha ${Object.keys(cases).length}`);
    const defects = bugs.map(bug => {
        const rows = Object.entries(bug.casi).map(([key, n]) => ({ key, cases: n }));
        if (total(rows) !== cases[bug.id]) fail(`${file}: ${bug.id} elenca ${total(rows)} casi, KNOWN_CASES ne dice ${cases[bug.id]}`);
        return defect({
            id: bug.id, key: bug.id, name: `Tipi di danno - ${bug.id}`, gravity: severity(bug.gravita, file), zone: mapped(zones, bug.id, file),
            cases: cases[bug.id], text: bug.titolo, rows,
        });
    });
    return { defects, numbers: [['Righe di eccezione (elenco e voci ammesse, con motivo)', exceptions.length]] };
}

/** Il giro in inglese: ogni riga nota è una causa; una nota per motivo e gravità. I casi sono quelli del giro completo */
function englishText({ 'testoItEn.known': known }) {
    const file = 'src/audit/testoItEn.known.ts';
    const rows = pick(known, 'KNOWN_EN', file);
    const cases = pick(known, 'KNOWN_CASES_EN', file);
    if (Object.keys(cases).length !== rows.length) fail(`${file}: ${rows.length} cause, KNOWN_CASES_EN ne ha ${Object.keys(cases).length}`);
    const items = rows.map(row => {
        const known_ = cases[row.chiave];
        if (!Number.isInteger(known_?.casi) || !Number.isInteger(known_.casiCampione)) fail(`${file}: la causa «${row.chiave}» non ha i casi dei due giri`);
        return {
            rule: row.chiave.slice(0, row.chiave.indexOf('|')), text: row.chiave.slice(row.chiave.indexOf('|') + 1), note: row.nota,
            gravity: severity(row.gravita, file), cases: known_.casi, sample: known_.casiCampione,
        };
    });
    const defects = [...groupBy(items, r => `${r.note}\n${r.gravity}`).values()].map(group => {
        const [first] = group;
        const rules = [...new Set(group.map(r => r.rule))].join(' + ');
        return defect({
            id: `${rules}:${first.gravity}:${first.note}`, key: `${rules} · ${first.gravity} · ${first.text}${group.length > 1 ? ` e altre ${group.length - 1}` : ''}`,
            // il motivo per ultimo: il nome viene tagliato a 100 caratteri, e distingue le note con la stessa regola e gravità
            name: `Testo EN - ${rules} (${first.gravity}) - ${first.note}`, gravity: first.gravity, zone: Z.testo, cases: total(group), text: first.note,
            rows: group.map(r => ({ key: r.text, cases: r.cases, extra: `giro normale: ${r.sample}` })),
        });
    });
    return {
        defects,
        numbers: [
            ['Cause note (righe del cricchetto)', rows.length],
            ['Casi nel giro completo', total(items)],
            ['Casi nel giro normale', items.reduce((n, r) => n + r.sample, 0)],
        ],
    };
}

/**
 * Il registro degli audit, in ordine di PR. Le PR stanno qui perché lo script non usa la rete.
 * `files` = i .ts da eseguire; `known` = i file da cui vengono i numeri; `unit` = che cosa conta un «caso».
 */
export const AUDITS = [
    {
        note: 'Compagni', pr: 337, report: 'docs/report/audit-compagni.md', known: ['src/audit/compagni.known.ts'], files: ['src/audit/compagni.known.ts'], read: compagni,
        unit: 'carte o fonti che mostrano il difetto',
        checks: 'Compagni animali, famigli, eidolon, forme di battaglia ed evocazioni: nulla cambia le statistiche del PG, le carte mostrano i numeri e le abilità delle regole, in italiano.',
    },
    {
        note: 'K9 parità', pr: 338, report: 'docs/report/audit-k9-parita.md', known: ['src/audit/k9Parity.known.ts', 'src/audit/k9Ext.known.ts'],
        files: ['src/audit/k9Parity.known.ts', 'src/audit/k9Ext.known.ts'], read: k9,
        stubs: { k9ParityLib: 'export const formulaTerms = () => []; export const parseTypedDamageText = () => ({}); export const totalOf = () => ({ dice: {}, flat: 0 });' },
        unit: 'confronti che non tornano (giro completo)',
        checks: 'Parità tra il valore mostrato (carte, titoli, strisce) e quello tirato o calcolato altrove (finestra dei dadi, stampa, telefono). L’estensione (PR #352, `docs/report/audit-k9-estensione.md`) aggiunge: il tipo di danno scritto a mano, oggetti e nomi delle armi fra scheda, attivazioni e blocco statistiche, le scelte che indicano un’arma e i cambi di nome, copia e lingua che non devono cambiare niente.',
    },
    {
        note: 'Inventario della copertura', pr: 339, report: 'docs/report/inventario-copertura.md', known: ['docs/audit/INVENTARIO-COPERTURA.md'], files: [], read: () => ({ defects: [], numbers: [] }),
        inventory: true, unit: '',
        checks: 'Non cerca difetti: misura che cosa è controllato (dati, regole, schermate, bug del registro) e diventa rosso se qualcosa di nuovo non è mappato. La classifica per rischio è in Copertura.',
    },
    {
        note: 'Testo italiano', pr: 340, report: 'docs/report/audit-testo-it.md', known: ['src/audit/testoIt.known.ts'], files: ['src/audit/testoIt.known.ts'], read: italianText,
        unit: 'occorrenze distinte (componente, attributo, testo)',
        checks: 'Il testo che i componenti disegnano in italiano: inglese rimasto, termini fuori glossario, slug e valori grezzi, decimali col punto, misure in piedi. Le note raggruppano per componente, regola e gravità.',
    },
    {
        note: 'Background ed eredità', pr: 341, report: 'docs/report/audit-background-eredita.md', known: ['src/audit/backgroundHeritage.known.ts'], files: ['src/audit/backgroundHeritage.known.ts'], read: background,
        unit: 'stati della scheda, caselle, opzioni, regole o coppie in cui il difetto si vede',
        checks: 'Tutti i background e le eredità: ogni regola ha un effetto visibile, ogni scelta ha la casella, le concessioni arrivano una volta e al livello giusto, tutto è in italiano, prima della scelta non agisce niente.',
    },
    {
        note: 'K16 per occorrenza', pr: 342, report: 'docs/report/audit-k16-occorrenze.md', known: ['src/audit/k16Occorrenze.known.ts', 'src/audit/k16OccorrenzeGruppi.ts'],
        files: ['src/audit/k16OccorrenzeGruppi.ts', 'src/audit/k16Occorrenze.known.ts'], read: k16,
        unit: 'regole del gruppo',
        checks: 'Ogni regola di privilegi di classe, privilegi di stirpe e forme di battaglia verificata una per una: ha l’effetto che deve avere sulla scheda?',
    },
    {
        note: 'Campi delle regole', pr: 343, report: 'docs/report/audit-campi-regole.md', known: ['src/audit/ruleFields.known.ts'], files: ['src/audit/ruleFields.known.ts'], read: ruleFields,
        unit: 'regole dei dati con quel campo',
        checks: 'I campi delle regole Foundry presenti nei dati che nessun lettore dell’app nomina, e le spunte accese di partenza che l’app tiene spente. NON sono difetti provati: sono righe da verificare, con gravità stimata sul campo.',
    },
    {
        note: 'Lingua e layout', pr: 344, report: 'docs/report/audit-p4-layout.md', known: ['docs/audit/lingua-layout-noti.json'], files: [], read: languageLayout,
        unit: 'elementi o punti dello schermo (sommati sulle larghezze)',
        checks: 'Le schermate aperte nel browser a più larghezze: testo inglese, bersagli piccoli, tagli, parole spezzate, scorrimenti orizzontali. Le note raggruppano per tipo, schermata e gravità.',
    },
    {
        note: 'K10 matrice', pr: 346, report: 'docs/report/audit-k10-matrice.md', known: ['src/audit/k10Matrix.known.ts'], files: ['src/audit/k10Matrix.known.ts'], read: k10,
        unit: 'celle della tabella che non tornano (giro completo)',
        checks: 'La tabella di verità tra modificatori (condizioni, buff di stato, di circostanza e d’oggetto, spunte armate, secondo attacco, malus di armatura) e tipi di tiro, misurata sui componenti montati: ogni modificatore muove i tiri che deve e di quanto deve secondo il manuale.',
    },
    {
        note: 'K14 flussi', pr: 348, report: 'docs/report/audit-k14-flussi.md', known: ['docs/audit/flussi-noti.json'], files: [], read: flows,
        unit: 'casi che violano un’attesa',
        checks: 'Flussi interi percorsi nel browser (npm run qa:flussi) con le attese scritte: livelli, esporta e importa, inventario e i suoi stati rari, rune, riposo, mutaforma e tutti i suoi tipi, tracker del GM (anche Esc al telefono) e Colpo con le spunte. Le note raggruppano per percorso, passo e gravità.',
    },
    {
        note: 'Tabelle a mano e ricalcolo', pr: 353, report: 'docs/report/audit-tabelle-ricalcolo.md', known: ['src/audit/tabelleRicalcolo.known.ts'], files: ['src/audit/tabelleRicalcolo.known.ts'], read: tables,
        unit: 'finestre, voci di tabella, tipi di Mutaforma o cambi di stato',
        checks: 'Le tabelle scritte a mano contro finestre e catalogo (materiali senza prezzo, nomi, livello e prezzo delle rune di proprietà, rune in vendita che il catalogo non ha, Velocità della finestra del Mutaforma) e l’ordine del ricalcolo negli oggetti che leggono un’altra statistica.',
    },
    {
        note: 'Scelte dei talenti', pr: 354, report: 'docs/report/audit-scelte-talenti.md', known: ['src/audit/sceltaTalenti.known.ts'], files: ['src/audit/sceltaTalenti.known.ts'], read: talentChoices,
        unit: 'righe del pannello, regole, coppie origine e talento o talenti in cui il difetto si vede (giro completo)',
        checks: 'I talenti con una scelta: prima di farla non compaiono righe sulla scelta e le sue regole non agiscono; il talento già preso e dato anche dal background si vede nel piano e non blocca la concessione al 1° livello; il selettore non offre incantesimi qi esauriti.',
    },
    {
        note: 'Testo in inglese', pr: 356, report: 'docs/report/audit-testo-estensione.md', known: ['src/audit/testoItEn.known.ts'], files: ['src/audit/testoItEn.known.ts'], read: englishText,
        unit: 'testi distinti a schermo, o voci dei dati per le righe «dati: …» (giro completo)',
        checks: 'Il testo che i componenti disegnano con l’app in inglese: slug e valori grezzi, tratti mostrati come slug, danni persistenti resi «persistent, tipo». Le note raggruppano per motivo e gravità.',
    },
    {
        note: 'Tipi di danno', pr: 356, report: 'docs/report/audit-testo-estensione.md', known: ['src/audit/tipiDanno.known.ts'], files: ['src/audit/tipiDanno.known.ts'], read: damageTypes,
        unit: 'voci di troppo scritte in un elenco del codice, o tipi che mancano in un elenco di resistenze',
        checks: 'Ogni elenco di tipi di danno scritto nel codice contro i tipi del Remaster (Player Core p. 409): nelle scelte del tipo di un danno non devono comparire tratti, categorie, «precisione» o tipi di prima del Remaster; negli elenchi di resistenze, debolezze e immunità le categorie sono ammesse, e dove si sceglie il tipo di una resistenza non deve mancare nessun tipo.',
    },
];

/**
 * Elenchi e basi che NON diventano note di difetto, con il motivo. Un `src/audit/*.known.ts`, un `docs/audit/*-noti.json` o una
 * base `*.baseline.json` (src/audit, src/utils, src/data, senza sottocartelle) che non sta né nel registro degli audit né qui fa
 * diventare rosso la guardia (src/audit/elenchiNoti.audit.test.ts): è il buco trovato da K9, un elenco nuovo che restava fuori
 * dal vault senza avvisi. Non sono elenchi di difetti da mostrare le guardie sul codice e le basi a cricchetto di soli conteggi.
 */
export const EXCLUDED_KNOWN = {
    'src/audit/classIdText.known.ts': 'guardia sul codice (id di classe scritti come testo): casi voluti o spiegati uno per uno',
    'src/audit/featLevelGate.known.ts': 'guardia sul codice (rilevatori che ignorano il livello): elenco vuoto, può solo diminuire',
    'src/audit/featSlugClassFeature.known.ts': 'guardia sul codice (slug di privilegi usati come talenti): casi voluti',
    'src/audit/featSlugConstants.known.ts': 'guardia sul codice (slug nelle costanti): casi voluti o spiegati uno per uno',
    'src/audit/featSlugOnly.known.ts': 'guardia sul codice (confronti per solo slug): casi voluti o spiegati uno per uno',
    'src/audit/featSlugUnknown.known.ts': 'guardia sul codice (slug che il loader non conosce): casi voluti, per esempio le forme storiche',
    'src/audit/rangeRules.known.ts': 'lacune dichiarate e decise, non difetti da correggere',
    'src/audit/sweep.known.ts': 'differenze giuste del giro 20-1: talenti concessi sopra il 1° livello, che tornano salendo; non difetti',
    'src/audit/formulas.baseline.json':'base a cricchetto dell’audit delle formule: conteggi per categoria che possono solo scendere, senza voci con una gravità',
    'src/audit/k16Occorrenze.baseline.json': 'base del K16 per occorrenza (inventario, impronta, occorrenze con spunte): i suoi difetti stanno in k16Occorrenze.known.ts, registrato',
    'src/audit/loader.fidelity.baseline.json': 'base a cricchetto della fedeltà del loader: conta le regole ignorate per condizione ed effetto, senza gravità',
    'src/audit/prerequisites.baseline.json': 'base a cricchetto dei prerequisiti di testo che il lettore non riconosce: frasi e conteggi, senza gravità',
    'src/utils/importCycles.baseline.json': 'guardia sul codice: i cicli di import accettati',
    'src/utils/situationalNoChange.baseline.json': 'fotografia del pannello situazionale di personaggi di prova, che deve restare uguale: non è un elenco di difetti',
    'src/data/gameRuleValidator.baseline.json': 'base a cricchetto dei validatori delle regole: conteggi di errori e avvisi per categoria, con i motivi nel file',
};

const BASELINE = /\.baseline\.json$/;
const KNOWN_LISTS = [['src/audit', /\.known\.ts$/], ['docs/audit', /-noti\.json$/], ['src/audit', BASELINE], ['src/utils', BASELINE], ['src/data', BASELINE]];

/** Gli elenchi noti del repo che l'esportazione non conosce, e le esclusioni che non hanno più un file (o sono anche registrate) */
export function unregisteredKnownFiles(repo) {
    const present = KNOWN_LISTS.flatMap(([folder, pattern]) => {
        const full = path.join(repo, folder);
        return fs.existsSync(full) ? fs.readdirSync(full).filter(name => pattern.test(name)).map(name => `${folder}/${name}`) : [];
    });
    const registered = new Set(AUDITS.flatMap(audit => audit.known));
    return {
        unregistered: present.filter(file => !registered.has(file) && !(file in EXCLUDED_KNOWN)).sort(),
        staleExclusions: Object.keys(EXCLUDED_KNOWN).filter(file => !present.includes(file) || registered.has(file)).sort(),
    };
}

/** Un documento che può mancare: al suo posto il testo vuoto e un avviso */
export function readDocument(repo, file, warnings) {
    const full = path.join(repo, file);
    if (fs.existsSync(full)) return fs.readFileSync(full, 'utf8');
    warnings.push(`nel repo non c'è ${file}.`);
    return '';
}

/**
 * Legge tutti gli audit. Severo sui file dei noti (se non si leggono come ci si aspetta, ci si ferma: meglio che numeri sbagliati
 * o note tolte dal vault in silenzio); le zone si controllano contro l'inventario solo se la sua tabella si legge.
 */
export async function readAudits(repo, warnings) {
    const inventory = parseInventory(readDocument(repo, 'docs/audit/INVENTARIO-COPERTURA.md', warnings), warnings);
    const known = inventory.zones.length ? new Set([...inventory.zones.map(z => z.zone), CROSS_ZONE]) : undefined;
    const audits = [];
    for (const audit of AUDITS) {
        // un report rinominato darebbe un link rotto in silenzio
        if (!fs.existsSync(path.join(repo, audit.report))) warnings.push(`${audit.note}: nel repo non c'è più ${audit.report} (aggiorna il registro in scripts/obsidian/fonti.mjs).`);
        const modules = audit.files.length ? await loadTypeScript(repo, audit.files, audit.stubs ?? {}) : {};
        const { defects, numbers } = audit.read(modules, repo, warnings);
        for (const d of defects) {
            if (known && !known.has(d.zone)) fail(`la zona «${d.zone}» (${audit.note}) non è nella tabella di INVENTARIO-COPERTURA.md`);
            if (!Number.isInteger(d.cases) || d.cases < 0) fail(`${audit.note}: «${d.key}» ha un numero di casi non valido (${d.cases})`);
        }
        audits.push({ ...audit, defects, numbers });
    }
    return { audits, inventory };
}
