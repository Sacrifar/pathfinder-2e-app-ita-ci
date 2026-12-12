# sf2-handoff-archivio: archiviazione automatica di HANDOFF.md

Branch `lavoro/sf2-handoff-archivio` (da `lavoro/seguiti-finali-2`, 63213b2de). Nessun push.

## Cosa c'è
- `scripts/handoff-archivia-lib.mjs` (+ `.d.mts`): funzioni pure (`archiviaDiario`, `controllaHandoff`, `extractFase`, `slugify`) e `archiviaFile` (disco).
- `scripts/handoff-archivia.mjs`: CLI. `npm run handoff:archivia` sposta; `npm run handoff:check` (= `--check`) esce 1 con un messaggio per problema. Opzione `--file <percorso>`.
- `.claude/hooks/handoff-archivia.cjs`, registrato in `.claude/settings.json` come PostToolUse su `Edit|Write|MultiEdit`: se il file modificato è `docs/HANDOFF.md` archivia e poi controlla; se sposta righe o il check è rosso rimanda il testo all'agente in `additionalContext`, exit 0 (non blocca).
- Test: `src/utils/handoffArchivio.test.ts` (16 casi; la suite include solo `src/**`, per questo sta lì come `delegateCheck.test.ts`).

## Comportamento
- Diario: restano le 15 righe-evento (`- ...`) più in alto; le altre vanno in `docs/handoff/diario/<slug fase>.md`. Slug dalla riga «**Fase**» (testo tra «»; es. «Seguiti finali 2» → `seguiti-finali-2`). Senza riga Fase lo script fallisce senza toccare nulla.
- **Ordine nel file di diario (scelta mia, da confermare)**: cronologico, dalla più vecchia alla più recente (le righe spostate vengono invertite, perché in HANDOFF la più recente è in alto). Così il file resta ordinato anche dopo più archiviazioni. Il titolo del file creato è `# Diario — <fase>` più una riga di spiegazione.
- Idempotente; testo, CRLF/LF e newline finale invariati (HANDOFF attuale è CRLF: verificato). Se il diario è già stato scritto ma HANDOFF no (interruzione) il blocco non viene accodato due volte.
- Check: file > 10 KB; sezioni diverse/fuori ordine rispetto alle 7 richieste (`##` fuori dai blocchi di codice); riga > 300 caratteri con i commenti HTML (anche multilinea) esclusi, con numero di riga; Diario > 15 righe.

## Modifica a docs/HANDOFF.md
La riga 11 (Avanzamento) era di 354 caratteri e il check la avrebbe rifiutata; l'ho accorciata togliendo l'elenco dei lotti uniti (già nel Diario e nel file parte1). Nient'altro toccato. La riga «Coda: Strumento archivio HANDOFF: da delegare» resta da togliere al coordinatore.

## Verifiche
- `npm test -- --run src/utils/handoffArchivio.test.ts`: 16/16 (18 righe → 15 + 3; seconda esecuzione nulla; 350 caratteri → «Riga 7 troppo lunga: 350»; HANDOFF reale verde; hook su file temporanei).
- `npm run handoff:check` sul repo: verde; `npm run handoff:archivia`: niente da spostare.
- Non verificato: l'hook dentro una sessione reale (le impostazioni si caricano all'avvio della sessione): provato solo via spawn con JSON simulato.
