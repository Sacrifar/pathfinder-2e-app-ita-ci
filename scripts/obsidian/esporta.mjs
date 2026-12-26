// `npm run obsidian:esporta`: una vista Obsidian dello stato del progetto, generata dal repo e rigenerabile. Le fonti ufficiali
// restano i file del repo; le note scritte qui si perdono alla corsa successiva. Sola lettura del repo, nessuna rete.
// È l'unico punto che scrive fuori dal repo, e solo dentro la cartella di destinazione.
//
// Uso: node scripts/obsidian/esporta.mjs [--vault <cartella del progetto nel vault>] [--data AAAA-MM-GG]
//
// Tollerante sui documenti scritti a mano (testi.mjs: una sezione che manca è un avviso nella nota e nell'uscita), severo sui
// file dei noti degli audit e sulla scrittura.
//
// Sicurezza della scrittura:
//  - rifiuta come destinazione la radice di un vault (contiene .obsidian), un repository (.git) e ogni percorso dentro quelli;
//  - cancella SOLO i file del manifest precedente (.esportato.json) che non servono più, mai cartelle piene, mai in modo ricorsivo;
//  - un manifest può nominare solo i file della forma che lo script genera, dentro la destinazione;
//  - se un file da scrivere esiste già e non è nel manifest (è di qualcun altro), si ferma prima di toccare qualsiasi cosa;
//  - il manifest viene scritto prima dei file (vecchi e nuovi insieme): una corsa interrotta non lascia file «di nessuno».
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRANCH, REPO_URL, SEVERITIES, readAudits, readDocument } from './fonti.mjs';
import { glossaryDecisions, section, userDecisionsOnly } from './testi.mjs';
import { COMPARISON, REGISTER, bugIds, linesNaming, parseRegister, resolveLinks } from './collegamenti.mjs';

const REPO = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const DEFAULT_VAULT = 'E:\\Cervello\\Pathfinder 2e';
const MANIFEST = '.esportato.json';
const GENERATOR = 'scripts/obsidian/esporta.mjs';
/** I soli percorsi che lo script genera (e quindi i soli che un manifest può far cancellare) */
const OWN_PATH = /^(?:(?:Indice|Copertura|Decisioni)\.md|Difetti\.base|(?:Audit|Difetti|Zone|Bug)\/[^/\\]+\.md)$/;
/** Le cartelle che lo script riempie: nessuna dev'essere un collegamento, e quelle rimaste vuote si tolgono */
const OWN_FOLDERS = ['Audit', 'Difetti', 'Zone', 'Bug'];
/** Quante righe di un report si ricopiano, al massimo, nella nota di un bug, e quanto lunghe */
const QUOTED_LINES = 2;
const QUOTED_LENGTH = 320;
const NATURE_LABEL = { difetto: 'difetto', 'da-verificare': 'da verificare' };

function fail(message) {
    throw new Error(`obsidian:esporta — ${message}`);
}

// ---------------------------------------------------------------------------
// testo
// ---------------------------------------------------------------------------

/** Nome di file valido su Windows e usabile in un wikilink */
export function fileName(name) {
    const clean = name.replace(/[\u0000-\u001f]/g, ' ').replace(/[\\/:*?"<>|#^[\]`]/g, ' ').replace(/\.{2,}/g, '.').replace(/\s+/g, ' ').trim().slice(0, 100).replace(/[. ]+$/, '');
    if (!clean) fail(`nome di nota vuoto da «${name}»`);
    return clean;
}

/** Al massimo quanti caratteri ha il nome della nota di un bug («B004 · sintesi del sintomo») */
export const BUG_NAME_LENGTH = 60;

/**
 * Il nome della nota di un bug: «B004 · <sintesi del sintomo>», così il bug si capisce senza aprirla. La sintesi è il sintomo
 * del registro senza markdown, senza le parentesi e fino al primo «;»; senza i caratteri vietati nei nomi di Windows e nei
 * wikilink di Obsidian; tagliata su una parola con «…» oltre BUG_NAME_LENGTH. Con il sintomo vuoto resta il solo numero.
 */
export function bugNoteName(id, symptom) {
    const flat = String(symptom ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`+|\*\*|__/g, '').replace(/\s+/g, ' ').trim();
    let short = flat;
    for (let previous; previous !== short;) { previous = short; short = short.replace(/\s*\([^()]*\)/g, ''); }
    short = short.split(/;\s/)[0].trim();
    const clean = (short || flat).replace(/:\s/g, ' - ').replace(/[\\/]/g, '-').replace(/[\u0000-\u001f:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    const room = BUG_NAME_LENGTH - `${id} · `.length;
    let summary = clean;
    if (summary.length > room) {
        const cut = summary.slice(0, room - 1);
        const space = cut.lastIndexOf(' ');
        summary = `${(space > room / 2 ? cut.slice(0, space) : cut).replace(/[\s.,;-]+$/, '')}…`;
    }
    summary = summary.replace(/[. ]+$/, '');
    return fileName(summary ? `${id} · ${summary}` : id);
}

/** Applica `change` solo fuori dai pezzi di codice `…` */
const outsideCode = (text, change) => text.split(/(`+[^`]*`+)/g).map((part, i) => (i % 2 ? part : change(part))).join('');

/** Testo copiato dalle fonti: niente wikilink, tag o HTML per sbaglio. Per Obsidian è un tag ogni «#» con almeno un carattere non numerico dopo: anche «#331-#335» */
const plain = text => outsideCode(String(text), part => part.replace(/\[\[/g, '\\[\\[').replace(/<(?=[A-Za-z!/])/g, '\\<').replace(/(^|[\s([{«"'>])#(?=\p{N}*[\p{L}_/-])/gmu, '$1\\#'));

/** Un valore delle fonti come codice in una cella di tabella: lì Obsidian non legge link né tag */
function code(text) {
    const value = String(text).replace(/\r?\n/g, ' ');
    const longest = Math.max(0, ...[...value.matchAll(/`+/g)].map(m => m[0].length));
    const fence = '`'.repeat(longest + 1);
    const pad = value.startsWith('`') || value.endsWith('`') || value === '' ? ' ' : '';
    return `${fence}${pad}${value}${pad}${fence}`.replace(/\|/g, '\\|');
}

/** I link relativi dei documenti del repo puntano al repo su GitHub: nel vault sarebbero rotti */
function repoLinks(markdown, fromDir) {
    return markdown.replace(/\[([^\]\n]*)\]\(([^)\s]+)\)/g, (whole, label, target) => {
        if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return whole;
        if (target.startsWith('#')) return label;
        const resolved = path.posix.normalize(path.posix.join(fromDir, target));
        return `[${label}](${REPO_URL}/blob/${BRANCH}/${resolved})`;
    });
}

const document = (markdown, fromDir = 'docs') => plain(repoLinks(markdown, fromDir));
const repoFile = file => `[${file}](${REPO_URL}/blob/${BRANCH}/${file})`;
const prLink = pr => `[PR #${pr}](${REPO_URL}/pull/${pr})`;

/** Frontmatter: ogni stringa scritta come stringa JSON, che è YAML valido */
function frontmatter(values) {
    const line = ([key, value]) => `${key}: ${Array.isArray(value) ? `[${value.map(v => JSON.stringify(v)).join(', ')}]` : typeof value === 'string' ? JSON.stringify(value) : String(value)}`;
    return `---\n${Object.entries(values).map(line).join('\n')}\n---\n`;
}

const table = (header, rows) => [`| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const sum = list => list.reduce((n, d) => n + d.cases, 0);
const bySeverity = (a, b) => SEVERITIES.indexOf(a.gravity) - SEVERITIES.indexOf(b.gravity) || b.cases - a.cases || a.name.localeCompare(b.name, 'it');

// ---------------------------------------------------------------------------
// note
// ---------------------------------------------------------------------------

/** `Difetti.base`: filtra su una proprietà delle note (non sulla cartella), così vale ovunque stia la cartella nel vault */
function baseView(audits) {
    const columns = ['      - file.name', '      - note.gravita', '      - note.audit', '      - note.zona', '      - note.casi', '      - note.natura', '      - note.stato'];
    const view = (name, extra = []) => [
        '  - type: table', `    name: ${JSON.stringify(name)}`, ...extra,
        '    order:', ...columns,
        '    sort:', '      - property: formula.ordine', '        direction: ASC', '      - property: note.casi', '        direction: DESC', '      - property: file.name', '        direction: ASC',
    ].join('\n');
    const where = expression => ['    filters:', '      and:', `        - ${JSON.stringify(expression)}`];
    const grouped = property => ['    groupBy:', `      property: ${property}`, '      direction: ASC'];
    return [
        '# Generato da scripts/obsidian/esporta.mjs: le modifiche si perdono alla corsa successiva',
        'filters:', '  and:', '    - \'file.hasTag("pf2e-difetto")\'',
        'formulas:', '  ordine: \'if(gravita == "alta", 1, if(gravita == "media", 2, 3))\'', '  gravita_ordinata: \'if(gravita == "alta", "1 · alta", if(gravita == "media", "2 · media", "3 · bassa"))\'',
        'properties:',
        ...[['gravita', 'Gravità'], ['audit', 'Audit'], ['zona', 'Zona'], ['casi', 'Casi'], ['natura', 'Natura'], ['stato', 'Stato']].flatMap(([key, label]) => [`  note.${key}:`, `    displayName: ${JSON.stringify(label)}`]),
        '  formula.ordine:', '    displayName: "Ordine"', '  formula.gravita_ordinata:', '    displayName: "Gravità"',
        'views:',
        view('Per gravità', grouped('formula.gravita_ordinata')),
        view('Solo difetti provati', where('natura == "difetto"')),
        view('Alte', where('gravita == "alta"')),
        view('Per audit', grouped('note.audit')),
        view('Per zona', grouped('note.zona')),
        ...audits.filter(a => a.defects.length).map(a => view(a.note, where(`audit == "${a.note}"`))),
        '',
    ].join('\n');
}

/** L'identificatore di blocco della riga di una zona in Copertura: lettere, numeri e trattini */
export const zoneBlock = zone => `zona-${zone.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** Tutte le note, in memoria: percorso relativo → contenuto. `link(rel, alias, inTable)` dà il wikilink dalla radice del vault */
function render({ audits, inventory }, date, prefix, warnings, tables) {
    const files = new Map();
    const link = (rel, alias, inTable = false) => `[[${prefix}${rel.replace(/\.md$/, '')}${inTable ? '\\|' : '|'}${alias.replace(/[[\]|]/g, ' ')}]]`;
    const generated = '> [!info] Vista generata\n> Le fonti ufficiali sono i file del repo. Questa nota è riscritta da `npm run obsidian:esporta`: le modifiche fatte qui si perdono.\n';
    const names = new Map();
    const reserve = (rel, owner) => {
        const key = rel.toLowerCase();
        if (names.has(key)) fail(`due note con lo stesso nome «${rel}»: ${names.get(key)} e ${owner}`);
        names.set(key, owner);
        return rel;
    };

    const notes = audits.map(audit => ({
        ...audit,
        rel: reserve(`Audit/${fileName(audit.note)}.md`, audit.note),
        defects: audit.defects.map(d => ({ ...d, rel: reserve(`Difetti/${fileName(d.name)}.md`, d.key) })).sort(bySeverity),
    }));

    // zone: quelle della tabella dell'inventario, anche senza difetti, e quelle dei difetti («trasversale»)
    const defectList = notes.flatMap(a => a.defects.map(d => Object.assign(d, { audit: a.note })));
    const zoneNames = [...new Set([...inventory.zones.map(z => z.zone), ...defectList.map(d => d.zone)])];
    const zones = new Map(zoneNames.map(zone => [zone, {
        zone, inventory: inventory.zones.find(z => z.zone === zone), list: defectList.filter(d => d.zone === zone).sort(bySeverity),
        rel: reserve(`Zone/${fileName(zone)}.md`, zone), block: zoneBlock(zone),
    }]));
    const defectLink = d => link(d.rel, path.posix.basename(d.rel, '.md'));
    const auditNote = new Map(notes.map(a => [a.note, a]));

    // collegamenti dichiarati (collegamenti.mjs) e bug del registro nominati dai report di audit o dai difetti
    const read = file => (fs.existsSync(path.join(REPO, file)) ? fs.readFileSync(path.join(REPO, file), 'utf8') : undefined);
    const bugs = parseRegister(readDocument(REPO, REGISTER, warnings), warnings);
    const links = resolveLinks({ defects: defectList, bugs, audits: new Set(auditNote.keys()), read }, warnings, tables);
    const reports = [...notes.map(a => ({ audit: a, file: a.report, text: read(a.report) ?? '' })), { audit: undefined, file: COMPARISON, text: read(COMPARISON) ?? '' }];
    const mentioned = new Map(defectList.map(d => [d, bugIds([d.key, d.text, ...d.rows.flatMap(r => [r.key, r.extra ?? ''])].join(' '))]));
    const wanted = [...new Set([...reports.flatMap(r => bugIds(r.text)), ...[...mentioned.values()].flat(), ...links.seen.map(s => s.bug), ...links.defectBugs.map(s => s.bug)])].sort();
    const unknownBugs = wanted.filter(id => !bugs.has(id));
    if (unknownBugs.length && bugs.size) warnings.push(`${REGISTER}: nominati dai report ma non nel registro: ${unknownBugs.join(', ')}.`);
    const bugNotes = new Map(wanted.filter(id => bugs.has(id)).map(id => [id, { ...bugs.get(id), rel: reserve(`Bug/${bugNoteName(id, bugs.get(id).symptom)}.md`, id) }]));
    // l'alias è il nome della nota: numero e sintesi del sintomo
    const bugLink = (id, inTable = false) => link(bugNotes.get(id).rel, path.posix.basename(bugNotes.get(id).rel, '.md'), inTable);
    /** Un elenco puntato di bug: l'alias contiene già « · », quindi non si mettono in fila su una riga */
    const bugList = ids => ids.map(id => `- ${bugLink(id)}`).join('\n');
    /** I bug di un difetto: quelli che un report lega a lui, e quelli che il suo testo nomina */
    const bugsOf = d => [
        ...links.defectBugs.filter(l => l.defect === d).map(l => ({ id: l.bug, why: `${repoFile(l.file)}: «${plain(l.quote)}»` })),
        ...mentioned.get(d).filter(id => bugNotes.has(id) && !links.defectBugs.some(l => l.defect === d && l.bug === id)).map(id => ({ id, why: 'nominato nel testo del difetto' })),
    ];
    /** «Visto anche da»: gli altri membri dei doppioni dichiarati in cui il difetto sta, nei due sensi */
    const alsoSeen = d => links.duplicates.filter(group => group.members.some(m => m.defect === d) && group.members.length > 1).flatMap(group => [
        `Stesso difetto: ${plain(group.title)}.`, '',
        ...group.members.filter(m => m.defect !== d).map(m => (m.defect ? `- ${defectLink(m.defect)} — audit ${link(auditNote.get(m.defect.audit).rel, m.defect.audit)}` : `- ${plain(m.label)}: ${repoFile(m.file)}`)),
        '',
    ]);

    for (const audit of notes) {
        for (const d of audit.defects) {
            const rows = d.rows.length
                ? `\n## Righe dell’audit (${d.rows.length})\n\n${table(['Riga', 'Casi', ...(d.rows.some(r => r.extra) ? ['Dove'] : [])], d.rows.map(r => [code(r.key), r.cases, ...(r.extra ? [plain(r.extra)] : [])]))}\n`
                : '';
            const warning = d.nature === 'da-verificare' ? '> [!question] Da verificare\n> Non è un difetto provato: la gravità è una stima sul campo.\n\n' : '';
            const again = alsoSeen(d);
            const related = bugsOf(d);
            const connections = `${again.length ? `\n## Visto anche da\n\n${again.join('\n')}` : ''}${related.length ? `\n## Bug del registro\n\n${related.map(b => `- ${bugLink(b.id)} — ${b.why}`).join('\n')}\n` : ''}`;
            files.set(d.rel, `${frontmatter({
                tags: ['pf2e-difetto'], audit: audit.note, chiave: d.key, gravita: d.gravity, zona: d.zone, casi: d.cases, stato: 'aperto', natura: NATURE_LABEL[d.nature],
            })}\n${warning}${plain(d.text)}\n\nAudit: ${link(audit.rel, audit.note)} · ${prLink(d.pr ?? audit.pr)} · casi = ${plain(audit.unit)}\nZona: ${link(zones.get(d.zone).rel, d.zone)}\n${connections}${rows}`);
        }

        const proven = audit.defects.filter(d => d.nature === 'difetto');
        const open = audit.defects.filter(d => d.nature === 'da-verificare');
        const counts = list => SEVERITIES.map(g => [g, list.filter(d => d.gravity === g)]);
        const numberRows = [
            ...(audit.defects.length ? [
                ...(proven.length ? [['Difetti provati (note)', proven.length], ...counts(proven).map(([g, list]) => [`— di gravità ${g}`, `${list.length} (${sum(list)} casi)`]), ['Casi dei difetti', sum(proven)]] : []),
                ...(open.length ? [['Da verificare (note)', open.length], ...counts(open).filter(([, list]) => list.length).map(([g, list]) => [`— di gravità stimata ${g}`, `${list.length} (${sum(list)} casi)`]), ['Casi da verificare', sum(open)]] : []),
            ] : []),
            ...audit.numbers.map(([name, value]) => [plain(name), value]),
        ];
        const lists = counts(audit.defects).filter(([, list]) => list.length).map(([g, list]) =>
            `### ${g[0].toUpperCase()}${g.slice(1)} (${list.length})\n\n${list.map(d => `- ${link(d.rel, path.posix.basename(d.rel, '.md'))} — ${d.cases} casi${d.nature === 'da-verificare' ? ', da verificare' : ''}`).join('\n')}`).join('\n\n');
        const body = audit.inventory
            ? `## Numeri\n\n${plain(inventory.registry)}\n\n${inventory.zonesWarning ?? table(['#', 'Zona', 'Bug', 'Rischio'], inventory.zones.map(z => [z.position, plain(z.zone), z.bugs, z.risk]))}\n\nClassifica completa: ${link('Copertura.md', 'Copertura')}.\n`
            : `## Numeri\n\n${table(['Che cosa', 'Quanto'], numberRows)}\n\n${audit.defects.length ? `Casi = ${plain(audit.unit)}.\n\n` : ''}## Difetti per gravità\n\n${lists || 'Nessun difetto nell’elenco dei noti.'}\n`;
        const sighted = [...new Set(links.seen.filter(s => s.audit === audit.note && bugNotes.has(s.bug)).map(s => s.bug))];
        const quoted = bugIds(reports.find(r => r.audit === audit).text).filter(id => bugNotes.has(id));
        const registry = sighted.length || quoted.length
            ? `\n## Bug del registro\n\n${sighted.length ? `Visti da questo audit (prova nel confronto audit ↔ bug):\n\n${bugList(sighted)}\n\n` : ''}${quoted.length ? `Nominati nel suo report (${quoted.length}; nominare non vuol dire vedere):\n\n${bugList(quoted)}\n` : ''}`
            : '';
        files.set(audit.rel, `${frontmatter({ tags: ['pf2e-audit'], audit: audit.note, pr: `${REPO_URL}/pull/${audit.pr}`, note_di_difetto: audit.defects.length })}\n${generated}\n## Cosa controlla\n\n${plain(audit.checks)}\n\n${body}${registry}\n## Collegamenti\n\n- ${prLink(audit.pr)}\n- Report: ${repoFile(audit.report)}\n- Numeri letti da: ${audit.known.map(repoFile).join(', ')}\n`);
    }

    const countsRow = list => [list.length, ...SEVERITIES.map(g => list.filter(d => d.gravity === g).length), list.filter(d => d.nature === 'da-verificare').length];
    const countsHeader = ['Note', 'Alte', 'Medie', 'Basse', 'Di cui da verificare'];
    for (const z of zones.values()) {
        const [total, high, medium, low] = countsRow(z.list);
        const byGravity = SEVERITIES.map(g => [g, z.list.filter(d => d.gravity === g)]).filter(([, list]) => list.length)
            .map(([g, list]) => `### ${g[0].toUpperCase()}${g.slice(1)} (${list.length})\n\n${list.map(d => `- ${defectLink(d)} — ${link(auditNote.get(d.audit).rel, d.audit)} — ${d.cases} casi${d.nature === 'da-verificare' ? ', da verificare' : ''}`).join('\n')}`).join('\n\n');
        const risk = z.inventory ? `Posto per rischio nell’inventario: ${z.inventory.position} (bug del registro nella zona: ${z.inventory.bugs}).\n\n` : '';
        files.set(z.rel, `${frontmatter({ tags: ['pf2e-zona'], zona: z.zone, note: total, alte: high, medie: medium, basse: low })}\n${generated}\n${risk}[[${prefix}Copertura#^${z.block}|Riga in Copertura]]\n\n${table(countsHeader, [countsRow(z.list)])}\n\n## Difetti (${total})\n\n${byGravity || 'Nessuna nota di difetto in questa zona.'}\n`);
    }

    const perZone = [...zones.values()].sort((a, b) => (a.inventory?.position ?? Number.MAX_SAFE_INTEGER) - (b.inventory?.position ?? Number.MAX_SAFE_INTEGER));
    // un identificatore di blocco in coda a ogni voce: le note di zona puntano alla loro riga (nelle celle di tabella Obsidian non lo regge)
    const zoneLines = perZone.map(z => {
        const [total, high, medium, low] = countsRow(z.list);
        return `- ${link(z.rel, z.zone)} — ${total} note (alte ${high}, medie ${medium}, basse ${low}) ^${z.block}`;
    }).join('\n');
    files.set(reserve('Copertura.md', 'Copertura'), `${frontmatter({ tags: ['pf2e-copertura'] })}\n${generated}\nDa ${repoFile('docs/audit/INVENTARIO-COPERTURA.md')}.\n\n## Zone\n\n${zoneLines}\n\n## Note di difetto aperte per zona\n\nNell’ordine della classifica per rischio. «Trasversale» = un difetto che gli audit non collocano in una zona sola.\n\n${table(['Zona', 'Posto per rischio', ...countsHeader], perZone.filter(z => z.list.length).map(z => [
        plain(z.zone), z.inventory?.position ?? '—', ...countsRow(z.list),
    ]))}\n\nVista filtrabile: ${link('Difetti.base', 'Difetti.base')}\n\n## Zone per rischio\n\n${document(inventory.risk, 'docs/audit')}\n`);

    for (const bug of bugNotes.values()) {
        const sighted = links.seen.filter(s => s.bug === bug.id);
        const attached = defectList.flatMap(d => bugsOf(d).filter(b => b.id === bug.id).map(b => `- ${defectLink(d)} — ${link(auditNote.get(d.audit).rel, d.audit)} — ${b.why}`));
        const quotes = reports.flatMap(r => {
            const lines = linesNaming(r.text, bug.id);
            if (!lines.length) return [];
            const where = r.audit ? link(r.audit.rel, r.audit.note) : 'Confronto audit ↔ bug';
            const shown = lines.slice(0, QUOTED_LINES).map(line => `  - ${code(line.trim().length > QUOTED_LENGTH ? `${line.trim().slice(0, QUOTED_LENGTH)}…` : line.trim())}`);
            return [`- ${where} · ${repoFile(r.file)}${lines.length > QUOTED_LINES ? ` (${lines.length} righe, qui ${QUOTED_LINES})` : ''}`, ...shown];
        });
        const sections = [
            `## Sintomo\n\n${plain(bug.symptom)}`, `## Causa\n\n${plain(bug.cause)}`, `## Fix\n\n${plain(bug.fix)}`,
            `Stato: **${bug.state}** (ricavato dalla colonna «Fix»). Scoperto il ${bug.date} da «${plain(bug.source)}», area «${plain(bug.area)}», classe «${plain(bug.kind)}». Giudizio sugli audit di allora nel registro: «${plain(bug.auditVerdict)}». Fonte: ${repoFile(REGISTER)}.`,
            `## Visto da\n\n${sighted.length ? sighted.map(s => `- ${link(auditNote.get(s.audit).rel, s.audit)} — riga ${s.row} del confronto, esito «${s.verdict}» — dove: ${plain(s.where)}${s.proof ? ` — prova: ${plain(s.proof)}` : ''}`).join('\n') : 'Nessun audit risulta vederlo con una prova dichiarata.'}`,
            ...(attached.length ? [`## Difetti collegati\n\n${attached.join('\n')}`] : []),
            ...(quotes.length ? [`## Dove se ne parla nei report\n\nNominare un bug non vuol dire vederlo.\n\n${quotes.join('\n')}`] : []),
        ];
        files.set(bug.rel, `${frontmatter({ tags: ['pf2e-bug'], bug: bug.id, stato_bug: bug.state, area: bug.area, fonte: bug.source, sintomo: bug.symptom })}\n# ${bug.id} · ${plain(bug.symptom)}\n\n${generated}\n${sections.join('\n\n')}\n`);
    }

    const handoff = readDocument(REPO, 'docs/HANDOFF.md', warnings);
    const glossary = readDocument(REPO, 'docs/GLOSSARIO-IT.md', warnings);
    // Comportamenti voluti e regole di design decise dall'utente (2026-12-21): il file intero, senza il titolo.
    const design = readDocument(REPO, 'docs/DECISIONI-UTENTE.md', warnings).replace(/^# .*\n+/, '').replace(/^## /gm, '### ');
    files.set(reserve('Decisioni.md', 'Decisioni'), `${frontmatter({ tags: ['pf2e-decisioni'] })}\n${generated}\n## Design dell'app\n\nDa ${repoFile('docs/DECISIONI-UTENTE.md')}.\n\n${document(design)}\n\n## Da HANDOFF: «Decisioni da riportare all’utente»\n\nSolo i punti che attribuiscono la decisione all’utente, con la stessa regola del glossario.\n\n${document(userDecisionsOnly(section(handoff, 'Decisioni da riportare all\'utente', 'docs/HANDOFF.md', warnings), warnings))}\n\n## Dal glossario: le decisioni dell’utente\n\nDa ${repoFile('docs/GLOSSARIO-IT.md')}: le sezioni con l’utente nel titolo (tolti i punti che nominano il coordinatore o un delegato senza nominare l’utente) e altrove le sole righe che gli attribuiscono la decisione. «Modificabile dall’utente», «da confermare dall’utente» e «richiesta utente» da sole non bastano.\n\n${document(glossaryDecisions(glossary, warnings))}\n`);

    files.set(reserve('Difetti.base', 'Difetti.base'), baseView(notes));

    const state = ['Testata', 'Avanzamento', 'Al lavoro', 'Coda'].map(title => `## ${title}\n\n${document(section(handoff, title, 'docs/HANDOFF.md', warnings))}`).join('\n\n');
    /** L'elenco dei bug dell'indice: un riquadro per stato (aperti spiegati, gli altri chiusi), un bug per riga con l'area */
    const bugGroups = () => {
        const order = ['aperto', 'chiuso in parte', 'vedi Fix', 'non riprodotto', 'voluto', 'chiuso'];
        const states = [...new Set([...order, ...[...bugNotes.values()].map(b => b.state)])];
        return states.flatMap(state => {
            const list = [...bugNotes.values()].filter(b => b.state === state);
            if (!list.length) return [];
            return ['', `> [!bug]${state === 'aperto' ? '+' : '-'} Stato «${state}» (${list.length})`, ...list.map(b => `> - ${bugLink(b.id)} — area ${plain(b.area)}`)];
        });
    };
    const handEdits = '> [!warning] Quello che cambi qui si perde\n> I campi modificati a mano nel vault (anche `stato` di un difetto) vengono riscritti alla corsa successiva: le fonti sono nel repo. Per appunti tuoi usa una nota nuova.\n';
    const index = [
        `- ${link('Copertura.md', 'Copertura')}`, `- ${link('Decisioni.md', 'Decisioni')}`, `- ${link('Difetti.base', 'Difetti.base')} (vista filtrabile per audit, gravità e zona)`,
        '', '### Audit', '', table(['Audit', 'Note di difetto', 'Alte', 'Medie', 'Basse', 'PR'], notes.map(a => [
            link(a.rel, a.note, true), a.defects.length, ...SEVERITIES.map(g => a.defects.filter(d => d.gravity === g).length), prLink(a.pr),
        ])),
        ...notes.filter(a => a.defects.length).flatMap(a => ['', `> [!example]- Difetti: ${plain(a.note)} (${a.defects.length})`, ...a.defects.map(d => `> - ${link(d.rel, path.posix.basename(d.rel, '.md'))} (${d.gravity})`)]),
        '', '### Zone', '', ...perZone.map(z => `- ${link(z.rel, z.zone)} (${z.list.length})`),
        ...(bugNotes.size ? ['', `### Bug del registro nominati dai report (${bugNotes.size})`, '', 'Raggruppati per stato (ricavato dalla colonna «Fix» del registro), uno per riga con la sua area. Aperti in cima e già spiegati; gli altri gruppi si aprono con un clic.', ...bugGroups()] : []),
    ].join('\n');
    files.set(reserve('Indice.md', 'Indice'), `${frontmatter({ tags: ['pf2e-indice'], generato: date })}\n# Pathfinder 2e — stato del progetto\n\nGenerato il ${date} da ${repoFile('docs/HANDOFF.md')}.\n\n${generated}\n${handEdits}\n${state}\n\n## Note\n\n${index}\n`);
    return files;
}

// ---------------------------------------------------------------------------
// scrittura
// ---------------------------------------------------------------------------

/** La radice del vault sopra la destinazione (la cartella con `.obsidian`), se c'è */
function vaultRoot(destination) {
    for (let dir = path.dirname(destination); ; dir = path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, '.obsidian'))) return dir;
        if (dir === path.dirname(dir)) return undefined;
    }
}

/** La cartella l'ha già usata lo script: ha un manifest leggibile con il nostro `generatore` */
function alreadyOurs(destination) {
    if (!fs.existsSync(path.join(destination, MANIFEST))) return false;
    try { previousFiles(destination); return true; } catch { return false; }
}

/**
 * La destinazione dev'essere una cartella dedicata. Prima i divieti: radice del disco, cartella personale, dentro
 * `.obsidian` o `.git`, radice di un vault o di un repository, dentro un repository, sopra un repository (un figlio diretto lo è).
 * `.git` può essere un file (un worktree): si controlla che esista, non che sia una cartella. Risalendo, un vault trovato prima
 * di un repository va bene: un vault può stare sotto git. Poi, fuori da un vault (nessun antenato con `.obsidian`), la cartella
 * dev'essere nuova, vuota o già nostra: lì i divieti da soli non bastano (un Desktop non ne viola nessuno).
 */
export function checkDestination(destination, home = os.homedir()) {
    const folder = 'indica una cartella dedicata al progetto';
    // un percorso relativo va risolto subito: risalendo i suoi pezzi non si arriverebbe agli antenati veri
    destination = path.resolve(destination);
    if (destination === path.parse(destination).root) fail(`la destinazione «${destination}» è la radice del disco: ${folder}`);
    if (destination.toLowerCase() === path.resolve(home).toLowerCase()) fail(`la destinazione «${destination}» è la tua cartella personale: ${folder}`);
    const segments = destination.split(path.sep);
    if (segments.some(s => s.toLowerCase() === '.obsidian' || s.toLowerCase() === '.git')) fail(`la destinazione «${destination}» sta dentro .obsidian o .git`);
    for (const forbidden of ['.obsidian', '.git']) {
        if (fs.existsSync(path.join(destination, forbidden))) fail(`la destinazione «${destination}» contiene ${forbidden}: ${folder}, non la radice del vault o un repository`);
    }
    let inVault = false;
    for (let dir = path.dirname(destination); ; dir = path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, '.obsidian'))) { inVault = true; break; }
        if (fs.existsSync(path.join(dir, '.git'))) fail(`la destinazione «${destination}» sta dentro un repository («${dir}»): ${folder}, nel vault`);
        if (dir === path.dirname(dir)) break;
    }
    if (!fs.statSync(destination, { throwIfNoEntry: false })?.isDirectory()) return;
    const entries = fs.readdirSync(destination, { withFileTypes: true });
    const repository = entries.find(e => e.isDirectory() && fs.existsSync(path.join(destination, e.name, '.git')));
    if (repository) fail(`la destinazione «${destination}» contiene un repository («${repository.name}»): ${folder}`);
    if (!inVault && entries.length && !alreadyOurs(destination)) {
        fail(`la destinazione «${destination}» è fuori da un vault e contiene cose non esportate da qui (non c'è un ${MANIFEST} nostro e leggibile): indica una cartella nuova, vuota o già esportata, oppure una cartella dentro il vault`);
    }
}

/** Il percorso di un file del manifest, che deve avere la forma di quelli generati e restare nella destinazione */
function insideDestination(destination, rel) {
    if (typeof rel !== 'string' || !OWN_PATH.test(rel) || rel.split(/[\\/]/).includes('..')) fail(`il manifest nomina «${rel}», che lo script non genera: non tocco niente. Controlla ${MANIFEST}`);
    const full = path.resolve(destination, rel);
    if (!full.startsWith(destination + path.sep)) fail(`«${rel}» esce dalla destinazione`);
    return full;
}

const lstat = file => fs.lstatSync(file, { throwIfNoEntry: false });

function previousFiles(destination) {
    const file = path.join(destination, MANIFEST);
    if (!fs.existsSync(file)) return [];
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (manifest.generatore !== GENERATOR || !Array.isArray(manifest.file)) fail(`${file} non è un manifest di questo script: non tocco niente`);
    return manifest.file;
}

export function writeNotes(destination, files, date) {
    const old = previousFiles(destination);
    old.forEach(rel => insideDestination(destination, rel));
    // il filesystem di Windows non distingue maiuscole e minuscole: i confronti nemmeno
    const oldKeys = new Set(old.map(rel => rel.toLowerCase()));
    const newKeys = new Set([...files.keys()].map(rel => rel.toLowerCase()));
    for (const folder of ['', ...OWN_FOLDERS]) {
        const stat = lstat(path.join(destination, folder));
        if (stat && (stat.isSymbolicLink() || !stat.isDirectory())) fail(`«${path.join(destination, folder)}» non è una cartella normale: non scrivo attraverso un collegamento`);
    }
    const foreign = [...files.keys()].filter(rel => !oldKeys.has(rel.toLowerCase()) && lstat(insideDestination(destination, rel)));
    if (foreign.length) fail(`questi file esistono già e non li ha scritti lo script (non sono nel manifest): non tocco niente.\n  ${foreign.join('\n  ')}`);

    const manifest = list => `${JSON.stringify({ generatore: GENERATOR, data: date, file: [...list].sort() }, null, 1)}\n`;
    const writeIfChanged = (full, content) => {
        const stat = lstat(full);
        if (stat?.isSymbolicLink()) fail(`«${full}» è un collegamento: non lo seguo`);
        if (stat && fs.readFileSync(full, 'utf8') === content) return false;
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content);
        return true;
    };
    fs.mkdirSync(destination, { recursive: true });
    // prima il manifest con vecchi e nuovi: se la corsa si interrompe, la prossima sa che sono tutti suoi
    writeIfChanged(path.join(destination, MANIFEST), manifest(new Set([...files.keys(), ...old.filter(rel => !newKeys.has(rel.toLowerCase()))])));
    let written = 0;
    for (const [rel, content] of files) if (writeIfChanged(insideDestination(destination, rel), content)) written++;
    let removed = 0;
    for (const rel of old) {
        if (newKeys.has(rel.toLowerCase())) continue;
        const full = insideDestination(destination, rel);
        if (lstat(full)?.isFile()) { fs.rmSync(full); removed++; }
    }
    for (const folder of OWN_FOLDERS) {
        const full = path.join(destination, folder);
        if (lstat(full)?.isDirectory() && fs.readdirSync(full).length === 0) fs.rmdirSync(full);
    }
    writeIfChanged(path.join(destination, MANIFEST), manifest(files.keys()));
    return { total: files.size, written, removed };
}

function argument(args, name) {
    const at = args.indexOf(name);
    if (at < 0) return undefined;
    const value = args[at + 1];
    if (value === undefined || value.startsWith('--')) fail(`manca il valore di ${name}`);
    return value;
}

/** `tables`: i collegamenti dichiarati; senza, quelli di collegamenti.mjs (il test ne passa di finti) */
export async function exportToVault({ vault, date, tables }) {
    const destination = path.resolve(vault);
    checkDestination(destination);
    const root = vaultRoot(destination);
    const prefix = root ? `${path.relative(root, destination).split(path.sep).join('/')}/` : '';
    const warnings = [];
    const sources = await readAudits(REPO, warnings);
    const files = render(sources, date, prefix, warnings, tables);
    return { destination, warnings, ...writeNotes(destination, files, date) };
}

async function main(args) {
    const unknown = args.filter((a, i) => a.startsWith('--') ? !['--vault', '--data'].includes(a) : !['--vault', '--data'].includes(args[i - 1]));
    if (unknown.length) fail(`argomenti non riconosciuti: ${unknown.join(' ')}`);
    const today = new Date();
    const date = argument(args, '--data') ?? `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('--data vuole AAAA-MM-GG');
    const result = await exportToVault({ vault: argument(args, '--vault') ?? DEFAULT_VAULT, date });
    for (const warning of result.warnings) process.stderr.write(`avviso: ${warning}\n`);
    process.stdout.write(`obsidian:esporta — ${result.total} file in ${result.destination} (scritti ${result.written}, invariati ${result.total - result.written}, tolti ${result.removed}; avvisi: ${result.warnings.length})\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => { process.stderr.write(`${error.message}\n`); process.exit(1); });
}
