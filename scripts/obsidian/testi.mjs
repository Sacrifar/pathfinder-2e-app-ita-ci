// Le letture dei documenti (HANDOFF, glossario, inventario) per esporta.mjs: funzioni pure, TOLLERANTI. Sono testi scritti a
// mano che cambiano forma: una sezione che manca diventa un avviso (nella nota e nell'uscita), non un errore. I numeri degli
// audit invece non passano di qui: i file dei noti e la scrittura nel vault restano severi (fonti.mjs, esporta.mjs).

/** Il riquadro che nella nota prende il posto di ciò che non si è trovato */
export const warningBlock = message => `> [!warning] Non trovato nelle fonti\n> ${message}`;

function missing(message, warnings) {
    warnings.push(message);
    return warningBlock(message);
}

const sectionLines = (markdown, title) => {
    const lines = markdown.split(/\r?\n/);
    const start = lines.findIndex(line => line.trim() === `## ${title}`);
    if (start < 0) return undefined;
    const end = lines.findIndex((line, i) => i > start && /^## /.test(line));
    return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').replace(/<!--[\s\S]*?-->/g, '').trim();
};

/** La sezione `## titolo` di un documento (fino alla successiva dello stesso livello); se non c'è, un avviso al suo posto */
export function section(markdown, title, file, warnings) {
    return sectionLines(markdown, title) ?? missing(`${file}: manca la sezione «## ${title}».`, warnings);
}

/**
 * Zone, classifica e riga del registro dal file generato dall'inventario. Senza la tabella delle zone `zones` è vuoto: le note
 * escono lo stesso, ma le zone dei difetti non si possono controllare.
 */
export function parseInventory(markdown, warnings) {
    const file = 'docs/audit/INVENTARIO-COPERTURA.md';
    const risk = section(markdown, 'Zone per rischio', file, warnings);
    const rows = risk.split('\n').map(line => /^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|.*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*$/.exec(line)).filter(Boolean);
    // la prima tabella (con «Rischio») ha più colonne della seconda classifica: di ogni zona si prende la prima riga
    const seen = new Set();
    const zones = rows.filter(r => !seen.has(r[2]) && seen.add(r[2])).map(r => ({ position: Number(r[1]), zone: r[2], bugs: Number(r[3]), uncovered: Number(r[4]), risk: Number(r[5]) }));
    const zonesWarning = zones.length ? undefined : missing(`${file}: la tabella delle zone per rischio non si legge: le zone dei difetti non sono controllate.`, warnings);
    // del registro serve la prima riga (il riepilogo); se la sezione manca, il riquadro di avviso resta intero
    const registrySection = section(markdown, '(d) Registro dei bug', file, warnings);
    const registry = registrySection.startsWith('> [!warning]') ? registrySection : registrySection.split('\n')[0];
    return { zones, zonesWarning, risk, registry };
}

/** Parole che nominano l'utente per dire che la decisione NON è sua (ancora) */
const NOT_THE_USERS = /modificabile dall['’]utente|da confermare dall['’]utente|richiesta utente/gi;
/** Il titolo o la riga attribuisce la decisione all'utente */
export const namesTheUser = text => /\butente\b/i.test(text.replace(NOT_THE_USERS, ''));

/** I punti di un testo: una riga con le sue righe rientrate è un punto solo */
const points = text => text.split(/\n(?![ \t]+\S)/);

/** Il punto nomina un altro decisore */
const NAMES_ANOTHER = /\b(coordinatore|delegat[oi])\b/i;

/**
 * La sezione delle decisioni di HANDOFF con la regola del glossario: restano solo i punti che attribuiscono la decisione
 * all'utente. Il riquadro della sezione mancante passa com'è.
 */
export function userDecisionsOnly(text, warnings) {
    if (text.startsWith('> [!warning]')) return text;
    const kept = points(text).filter(namesTheUser);
    return kept.length ? kept.join('\n') : missing('docs/HANDOFF.md: nessuna decisione da riportare attribuita all’utente.', warnings);
}

/**
 * Le decisioni dell'utente nel glossario: le sezioni con l'utente nel titolo, tolti i punti che nominano un altro decisore
 * senza nominare l'utente, e, altrove, le sole righe che nominano l'utente
 */
export function glossaryDecisions(markdown, warnings) {
    const sections = [];
    let current = { title: undefined, lines: [] };
    for (const line of markdown.split(/\r?\n/)) {
        if (/^## /.test(line)) { sections.push(current); current = { title: line.slice(3).trim(), lines: [] }; continue; }
        current.lines.push(line);
    }
    sections.push(current);
    const separator = line => /^\|[\s|:-]+\|\s*$/.test(line ?? '');
    const out = [];
    for (const { title, lines } of sections) {
        if (title === undefined) continue;
        if (namesTheUser(title)) {
            const kept = points(lines.join('\n')).filter(point => !NAMES_ANOTHER.test(point) || namesTheUser(point));
            out.push(`### ${title}\n\n${kept.join('\n').trim()}`);
            continue;
        }
        const picked = [];
        let header = [];
        let headerWritten = false;
        lines.forEach((line, i) => {
            const isRow = line.startsWith('|');
            if (isRow && separator(lines[i + 1])) { header = [line, lines[i + 1]]; headerWritten = false; return; }
            if (separator(line) || !namesTheUser(line)) { if (!isRow) headerWritten = false; return; }
            // una riga di tabella si porta l'intestazione della sua tabella; le altre restano come sono
            if (isRow && !headerWritten) { picked.push('', ...header); headerWritten = true; }
            if (!isRow) picked.push('');
            picked.push(line.replace(/^#{3,} /, '#### '));
        });
        if (picked.length) out.push(`### ${title}\n${picked.join('\n')}`);
    }
    return out.length ? out.join('\n\n') : missing('docs/GLOSSARIO-IT.md: nessuna voce attribuita all’utente.', warnings);
}
