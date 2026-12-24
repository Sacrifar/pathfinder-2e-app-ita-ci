// I collegamenti tra le note del vault: doppioni, bug del registro e zone. Le corrispondenze sono DICHIARATE qui, con la prova
// (dove il repo lo dice): niente è indovinato per somiglianza. Funzioni pure sui testi; i file li legge esporta.mjs.
// Un nome di queste tabelle che non esiste più è un avviso nell'esportazione e fa diventare rosso il suo test.

export const REGISTER = 'docs/BUG-REGISTRO.md';
export const COMPARISON = 'docs/report/confronto-audit-bug.md';

/**
 * Lo stesso difetto visto da più audit (o da un audit e da un altro controllo). Un membro è un difetto (`audit` + `key`, la
 * chiave della nota) oppure un documento del repo (`file` + `quote`, un pezzo di testo che ci deve essere, e `label`).
 */
export const DUPLICATES = [
    // Oggi nessuno: l'ultimo, «status» al posto di «stato», è corretto (lotto 2K). Un gruppo lega note INTERE, quindi con più
    // regole nella stessa nota va dichiarata con `everyRow` la parola che ogni riga deve avere, altrimenti c'è un avviso.
];

/**
 * Bug del registro che un audit VEDE, con la riga del confronto che lo prova (esito «sì» o «probabile»): il testo dell'esito e
 * della prova si legge da lì. Un bug citato in un report non basta per stare qui.
 */
export const SEEN = [
    { bug: 'B732', audit: 'K14 flussi', row: 'A1' },
    { bug: 'B733', audit: 'Testo italiano', row: 'A4' },
    { bug: 'B733', audit: 'Testo italiano', row: 'A5' },
    { bug: 'B735', audit: 'K9 parità', row: 'A9' },
    { bug: 'B737', audit: 'K9 parità', row: 'A12' },
    { bug: 'B739', audit: 'Campi delle regole', row: 'A16' },
    { bug: 'B739', audit: 'K14 flussi', row: 'A16' },
    { bug: 'B739', audit: 'K14 flussi', row: 'A17' },
    { bug: 'B740', audit: 'Campi delle regole', row: 'A19' },
    { bug: 'B740', audit: 'Campi delle regole', row: 'A21' },
];

/** La parola con cui il confronto nomina un audit nella colonna «Audit, chiave o cella»: la riga di una voce di SEEN deve averla */
export const COMPARISON_NAMES = {
    'K14 flussi': 'K14',
    'Testo italiano': 'testo-it',
    'Campi delle regole': 'campi',
    'K9 parità': 'K9',
};

/** Un difetto ancora aperto che un report lega a un bug del registro: `quote` è la frase del report che lo dice */
export const DEFECT_BUGS = [];

/** Le celle di una riga di tabella: «\|» resta dentro la cella */
export function tableCells(line) {
    const cells = [];
    let current = '';
    for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && line[i + 1] === '|') { current += '\\|'; i++; continue; }
        if (line[i] === '|') { cells.push(current.trim()); current = ''; } else current += line[i];
    }
    cells.push(current.trim());
    return cells.slice(1, -1);
}

/**
 * Lo stato non è una colonna del registro: si ricava da «Fix», che si mostra sempre per intero. «Chiuso» solo se il Fix comincia
 * dicendolo (corretto, risolto, PR, commit) o con l'hash di un commit (7-40 caratteri esadecimali, con almeno una cifra: anche
 * «accadde» è esadecimale); un Fix che comincia con altro (un ramo, un lotto) è «vedi Fix».
 */
export function bugState(fix) {
    if (/^aperto/i.test(fix)) return 'aperto';
    if (/^non riprodotto/i.test(fix)) return 'non riprodotto';
    if (/^voluto\b/i.test(fix)) return 'voluto';
    if (/parzial|in gran parte|in parte|\baperto\)?\s*$/i.test(fix)) return 'chiuso in parte';
    return/^(corretto|risolto|PR|commit)\b/i.test(fix) || /^`?(?=[a-f]*\d)[0-9a-f]{7,40}\b/.test(fix) ? 'chiuso' : 'vedi Fix';
}

/** La parola sta nella riga; se la riga è tagliata («…») basta che stia nel testo intero che comincia così, in uno dei file dati */
function rowHasWord(row, { word, fullTexts = [] }, read) {
    const has = text => text.toLowerCase().includes(word);
    if (has(row)) return true;
    if (!row.endsWith('…')) return false;
    // «#» nelle chiavi sta per un numero
    const start = new RegExp(row.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/#/g, '\\d+'));
    const lines = fullTexts.flatMap(file => (read(file) ?? '').split('\n').filter(line => start.test(line)));
    return lines.length > 0 && lines.every(has);
}

/** id → riga del registro. Le righe che non hanno le dieci celle sono un avviso, non un errore */
export function parseRegister(markdown, warnings) {
    const bugs = new Map();
    for (const line of markdown.split(/\r?\n/)) {
        if (!/^\|\s*B\d{3}\s*\|/.test(line)) continue;
        const cells = tableCells(line);
        if (cells.length !== 10) { warnings.push(`${REGISTER}: la riga di ${cells[0]} ha ${cells.length} celle invece di 10: saltata.`); continue; }
        const [id, date, source, area, symptom, cause, fix, auditVerdict, kind] = cells;
        bugs.set(id, { id, date, source, area, symptom, cause, fix, auditVerdict, kind, state: bugState(fix) });
    }
    if (!bugs.size) warnings.push(`${REGISTER}: nessuna riga di bug letta.`);
    return bugs;
}

/** I numeri di bug nominati in un testo, senza doppioni, in ordine */
export const bugIds = text => [...new Set(String(text).match(/\bB\d{3}\b/g) ?? [])].sort();

/** Le righe di un testo che nominano il bug (una riga di tabella o un paragrafo) */
export const linesNaming = (text, id) => text.split(/\r?\n/).filter(line => new RegExp(`\\b${id}\\b`).test(line));

/** Una riga della tabella del confronto: | ID | Bug | Audit, chiave o cella | Esito | Prova | … */
export function comparisonRow(markdown, id) {
    const line = markdown.split(/\r?\n/).find(l => new RegExp(`^\\|\\s*${id}\\s*\\|`).test(l));
    if (!line) return undefined;
    const [, bug, audit, verdict, proof] = tableCells(line);
    return { bug, audit, verdict, proof, seen: /^\*\*(sì|probabile)\*\*$/.test(verdict ?? '') };
}

/**
 * Risolve le tre tabelle contro le fonti. `defects`: tutti i difetti ({audit, key}); `bugs`: il registro; `read(file)`: il testo
 * di un file del repo, o undefined. Ciò che non si trova più diventa un avviso e resta fuori dalle note.
 */
export function resolveLinks({ defects, bugs, audits, read }, warnings, tables = { duplicates: DUPLICATES, seen: SEEN, defectBugs: DEFECT_BUGS }) {
    const known = new Map(defects.map(d => [`${d.audit}\n${d.key}`, d]));
    const missing = what => { warnings.push(`scripts/obsidian/collegamenti.mjs: ${what}.`); return undefined; };
    const defect = (audit, key, where) => known.get(`${audit}\n${key}`) ?? missing(`${where}: il difetto «${key}» di «${audit}» non c'è più`);

    const duplicates = tables.duplicates.map(group => {
        const members = group.members.map(member => {
            if (member.audit) {
                const found = defect(member.audit, member.key, `doppione «${group.id}»`);
                return found ? { defect: found } : undefined;
            }
            const text = read(member.file);
            return text?.includes(member.quote) ? member : missing(`doppione «${group.id}»: in ${member.file} non c'è più «${member.quote}»`);
        }).filter(Boolean);
        for (const found of group.everyRow ? members.flatMap(m => (m.defect ? [m.defect] : [])) : []) {
            for (const row of found.rows ?? []) {
                if (!rowHasWord(row.key, group.everyRow, read)) missing(`doppione «${group.id}»: la nota «${found.key}» ha una riga senza «${group.everyRow.word}», che il doppione coprirebbe: «${row.key}»`);
            }
        }
        return { ...group, members };
    });

    const comparison = read(COMPARISON) ?? '';
    const seen = tables.seen.flatMap(entry => {
        if (!bugs.has(entry.bug)) return missing(`${entry.bug} non è più nel registro`) ?? [];
        if (!audits.has(entry.audit)) return missing(`l'audit «${entry.audit}» non c'è più`) ?? [];
        const row = comparisonRow(comparison, entry.row);
        if (!row || !row.seen || !new RegExp(`\\b${entry.bug}\\b`).test(row.bug)) return missing(`la riga ${entry.row} del confronto non dice più che «${entry.audit}» vede ${entry.bug}`) ?? [];
        // la riga esiste e dice «sì», ma di un altro audit: scriverlo nel vault direbbe una cosa falsa, quindi ci si ferma
        const word = COMPARISON_NAMES[entry.audit];
        if (!word) throw new Error(`obsidian:esporta — collegamenti.mjs: «${entry.audit}» non ha la parola con cui il confronto lo nomina (COMPARISON_NAMES)`);
        if (!row.audit?.includes(word)) throw new Error(`obsidian:esporta — collegamenti.mjs: la riga ${entry.row} del confronto non nomina «${entry.audit}» (colonna «${row.audit}»): la coppia in SEEN è sbagliata`);
        return [{ ...entry, verdict: row.verdict.replace(/\*/g, ''), where: row.audit, proof: row.proof }];
    });

    const defectBugs = tables.defectBugs.flatMap(entry => {
        const found = defect(entry.audit, entry.key, `legame di ${entry.bug}`);
        if (!found) return [];
        if (!bugs.has(entry.bug)) return missing(`${entry.bug} non è più nel registro`) ?? [];
        if (!read(entry.file)?.includes(entry.quote)) return missing(`in ${entry.file} non c'è più la frase che lega ${entry.bug} a «${entry.key}»`) ?? [];
        return [{ ...entry, defect: found }];
    });

    return { duplicates, seen, defectBugs };
}
