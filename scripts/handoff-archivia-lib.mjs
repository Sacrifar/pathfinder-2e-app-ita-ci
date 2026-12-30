// Archiviazione e controllo di docs/HANDOFF.md (specifica: sezione «Archivio» in HANDOFF.md e §8 di docs/COORDINATORE.md).
// Funzioni pure sul testo (testate in src/utils/handoffArchivio.test.ts) + due funzioni che toccano il disco.
// Nessuna dipendenza esterna.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const MAX_DIARIO = 15;
export const MAX_BYTES = 10 * 1024;
export const MAX_RIGA = 300;
export const SEZIONI = [
  'Testata',
  'Avanzamento',
  'Al lavoro',
  'Coda',
  "Decisioni da riportare all'utente",
  'Diario',
  'Archivio',
];

/** Fine riga usata dal testo: CRLF se ne contiene, altrimenti LF. */
export function detectEol(text) {
  return text.includes('\r\n') ? '\r\n' : '\n';
}

/** Slug da un nome di fase: minuscolo, senza accenti, solo [a-z0-9-]. */
export function slugify(nome) {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Nome della fase dalla riga «**Fase**: «...»» della Testata (null se manca). */
export function extractFase(text) {
  const riga = text.split(/\r?\n/).find(l => /\*\*Fase\*\*/.test(l));
  if (!riga) return null;
  const dopo = riga.slice(riga.indexOf('**Fase**') + '**Fase**'.length).replace(/^\*{0,2}\s*:?\s*\*{0,2}\s*/, '');
  const guillemets = dopo.match(/«([^»]+)»/);
  if (guillemets) return guillemets[1].trim();
  const fino = dopo.split(/[.;]/)[0].trim();
  return fino || null;
}

/** Intervallo [inizio, fine) delle righe della sezione «## Diario» (corpo, titolo escluso), o null. */
function intervalloDiario(righe) {
  const i = righe.findIndex(l => /^##\s+Diario\s*$/.test(l));
  if (i < 0) return null;
  let fine = righe.length;
  for (let j = i + 1; j < righe.length; j++) {
    if (/^##\s/.test(righe[j])) { fine = j; break; }
  }
  return { inizio: i + 1, fine };
}

/**
 * Tiene le `max` righe-evento più recenti del Diario (le prime, la più recente è in alto) e sposta le altre.
 * Ritorna { text, spostate } con `spostate` nell'ordine in cui erano nel file (dalla più recente alla più vecchia).
 * Testo, fine riga e newline finale restano invariati salvo le righe tolte.
 */
export function archiviaDiario(text, max = MAX_DIARIO) {
  const eol = detectEol(text);
  const righe = text.split(/\r?\n/);
  const sez = intervalloDiario(righe);
  if (!sez) return { text, spostate: [] };
  const eventi = [];
  for (let k = sez.inizio; k < sez.fine; k++) {
    if (/^-\s/.test(righe[k])) eventi.push(k);
  }
  if (eventi.length <= max) return { text, spostate: [] };
  const daTogliere = new Set(eventi.slice(max));
  const spostate = eventi.slice(max).map(k => righe[k]);
  const resto = righe.filter((_, k) => !daTogliere.has(k));
  return { text: resto.join(eol), spostate };
}

/** Testo da accodare al file di diario: le righe spostate dalla più vecchia alla più recente (file cronologico). */
export function bloccoDiario(spostate, eol = '\n') {
  return [...spostate].reverse().join(eol) + eol;
}

function titoloDiario(fase) {
  return `# Diario — ${fase}`;
}

/**
 * Archivia il Diario di `file` in `<dir di file>/handoff/diario/<slug fase>.md`.
 * Ritorna { moved, diarioPath }; moved = 0 se non c'era niente da spostare (nessun file toccato).
 */
export function archiviaFile(file) {
  const abs = resolve(file);
  const text = readFileSync(abs, 'utf8');
  const { text: nuovo, spostate } = archiviaDiario(text);
  if (spostate.length === 0) return { moved: 0, diarioPath: null };
  const fase = extractFase(text);
  const slug = fase ? slugify(fase) : '';
  if (!slug) throw new Error('Riga «**Fase**» della Testata mancante o vuota: impossibile ricavare il nome del file di diario.');
  const dir = join(dirname(abs), 'handoff', 'diario');
  const diarioPath = join(dir, `${slug}.md`);
  mkdirSync(dir, { recursive: true });
  const eolHandoff = detectEol(text);
  let esistente = existsSync(diarioPath) ? readFileSync(diarioPath, 'utf8') : null;
  const eolDiario = esistente ? detectEol(esistente) : eolHandoff;
  const blocco = bloccoDiario(spostate, eolDiario);
  if (esistente === null) {
    esistente = `${titoloDiario(fase)}${eolDiario}${eolDiario}Righe spostate da docs/HANDOFF.md, dalla più vecchia alla più recente.${eolDiario}${eolDiario}`;
  } else if (!esistente.endsWith('\n')) {
    esistente += eolDiario;
  }
  // Ripresa dopo un'interruzione (diario scritto, HANDOFF no): se il blocco è già in coda non lo si accoda due volte.
  if (!esistente.endsWith(blocco)) writeFileSync(diarioPath, esistente + blocco, 'utf8');
  writeFileSync(abs, nuovo, 'utf8');
  return { moved: spostate.length, diarioPath };
}

/** Controlla il formato di HANDOFF. Ritorna l'elenco dei problemi (vuoto = verde). */
export function controllaHandoff(text) {
  const problemi = [];
  const byte = Buffer.byteLength(text, 'utf8');
  if (byte > MAX_BYTES) {
    problemi.push(`File troppo grande: ${byte} byte (massimo ${MAX_BYTES}). Sposta i dettagli in docs/report/ e lascia una riga di rimando.`);
  }

  const righe = text.split(/\r?\n/);
  // Sezioni: intestazioni «## » fuori dai blocchi di codice.
  const titoli = [];
  let inCodice = false;
  righe.forEach((l, i) => {
    if (/^```/.test(l)) inCodice = !inCodice;
    else if (!inCodice && /^##\s/.test(l)) titoli.push({ nome: l.replace(/^##\s+/, '').trim(), riga: i + 1 });
  });
  const nomi = titoli.map(t => t.nome);
  if (nomi.join('|') !== SEZIONI.join('|')) {
    const mancanti = SEZIONI.filter(s => !nomi.includes(s));
    const extra = nomi.filter(n => !SEZIONI.includes(n));
    const parti = [];
    if (mancanti.length) parti.push(`mancano: ${mancanti.join(', ')}`);
    if (extra.length) parti.push(`non previste: ${extra.join(', ')}`);
    if (!mancanti.length && !extra.length) parti.push(`fuori ordine (trovato: ${nomi.join(' → ')})`);
    problemi.push(`Sezioni non conformi (${parti.join('; ')}). Ordine richiesto: ${SEZIONI.join(' → ')}.`);
  }

  // Righe lunghe: i commenti HTML (anche su più righe) non contano.
  let inCommento = false;
  righe.forEach((l, i) => {
    let visibile = '';
    let resto = l;
    while (resto.length) {
      if (inCommento) {
        const fine = resto.indexOf('-->');
        if (fine < 0) { resto = ''; } else { inCommento = false; resto = resto.slice(fine + 3); }
      } else {
        const inizio = resto.indexOf('<!--');
        if (inizio < 0) { visibile += resto; resto = ''; } else { visibile += resto.slice(0, inizio); inCommento = true; resto = resto.slice(inizio + 4); }
      }
    }
    if (visibile.length > MAX_RIGA) {
      problemi.push(`Riga ${i + 1} troppo lunga: ${visibile.length} caratteri (massimo ${MAX_RIGA}). Accorciala e rimanda a un report in docs/report/.`);
    }
  });

  const sez = intervalloDiario(righe);
  if (sez) {
    let n = 0;
    for (let k = sez.inizio; k < sez.fine; k++) if (/^-\s/.test(righe[k])) n++;
    if (n > MAX_DIARIO) {
      problemi.push(`Diario con ${n} righe (massimo ${MAX_DIARIO}): esegui «npm run handoff:archivia» per spostare le più vecchie in docs/handoff/diario/.`);
    }
  }
  return problemi;
}
