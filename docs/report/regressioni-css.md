# Regressioni misurate e prova CSS obbligatoria

Coordinatore: Coord-A `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Branch `claude/k16-gradi-ts-2`, base `origin/lavoro/k16-seguiti`.

## Esito

Fatto (4 punti su 4), un commit sul branch, nessun push.

1. `docs/BUG-REGISTRO.md`: colonna finale «Causato da» su tutte le 503 righe, legenda aggiornata, modello grep in «Conteggi».
2. `AGENTS.md` (solo «Stato condiviso»): nuovo punto (4) nella chiusura di fase, il vecchio (4) sulle lezioni è diventato (5).
3. `docs/DELEGA.md`: nuova sezione «Modello di report» con la sottosezione fissa «Misure CSS»; `check:delegato` ha il controllo `misure CSS` (logica in `scripts/check-delegato-lib.mjs`, test in `src/utils/delegateCheck.test.ts`).
4. `docs/LEZIONI-AGENTI.md`: una riga di voce sulla prova CSS (30 → 31 voci, sotto il tetto di 40).

## Attribuzione «Causato da»: 8 righe su 503

Finestra: tutte le righe del registro (dal 2026-11-13, quindi dentro i 30 giorni). Fonti: righe del registro stesso, `docs/handoff/*.md`, `docs/report*/`, `git log` (messaggi e `--grep` sull'ID del bug). Criterio: una fonte dice che una nostra modifica ha rotto qualcosa che prima funzionava (anche se visto in revisione prima del merge). Nel dubbio `-`.

| Bug | Area | Fonte del bug | Causato da | Prova |
|---|---|---|---|---|
| B182 | ricalcolo | test | `fix:ccd25c86` (feat «bonus condizionali negli effetti situazionali») | riga del registro: «Regressione della velocità (causa `ccd25c86`)»; `git show -s ccd25c86` |
| B258 | dadi | qa | `fix:?` | registro e handoff 2026-11-09: «Regressione: i dadi spariscono in italiano (H1)»; il commit che l'ha introdotta non è nominato |
| B353 | traduzioni | qa | `fix:cbf69bfb` (fix-nomi, rinomine B315) | registro: «la rinomina di B315 non controllava i nomi curati di `translations.ts`» → duplicati «Protezione Duratura» |
| B395 | abilità | revisione | `fix:5ac4a393f` (B384) | registro: Taumaturgo «salvato prima di B384»: il nuovo calcolo conta un doppione sui salvataggi vecchi |
| B401 | armi-danni | revisione | `fix:c3eac3f64` (B400) | registro: «Dopo B400 il bonus `system.bonus` vale per ogni arma»; `git log --grep B400` |
| B402 | armi-danni | revisione | `fix:f4af468aa` (B397-B399) | registro: «dopo B399 con scoppio del tipo maggiore di Int…»; `git log --grep B399` |
| B430 | layout-mobile | qa | `fix:a4bbe62b0` (CR12, fix di B213) | registro e `docs/report-fix/qa-cr-ricontrollo.md`: «regressione di CR12» |
| B441 | build-tooling | test | `fix:35db88c4` (SR19) | registro: ciclo di import «introdotto da SR19 `35db88c4`» |

Per area: ricalcolo 1, dadi 1, traduzioni 1, abilità 1, armi-danni 2, layout-mobile 1, build-tooling 1. Per fonte: qa 3, revisione 3, test 2. Nessuna area arriva a ≥2 con questo conteggio tranne **armi-danni (2: B401, B402, entrambe viste in revisione del lotto bombe dell'Alchimista)**: è il primo caso in cui la regola del punto (4) di AGENTS.md scatterebbe.

Limiti dichiarati:
- È un **minimo**: il registro non ha mai avuto un campo «introdotto da», quindi molte righe `revisione` possono essere difetti del codice nuovo (non regressioni di cose già funzionanti) senza che la fonte lo dica. Non le ho attribuite a tentativi.
- Casi di confine lasciati a `-`: B195/B309 (accenti corrotti da un job di traduzione con Codex via CLI: nostro strumento, non un «fix»), B355 e B388 (fix incompleti che lasciano fuori un caso, non regressioni), B470-B472 e B495-B503 (difetti nel codice nuovo trovati in revisione/QA o già presenti).
- Il commit di B182 è una funzionalità (`feat(buff)`), non un fix: il prefisso `fix:` nella colonna vale per «nostra modifica» (scritto in legenda).
- Il valore di B213 (commit del fix originale) non è stato cercato: B430 punta a CR12 che ha introdotto la regressione.

## Regressioni non registrate (candidate righe nuove, le aggiunge il coordinatore alla chiusura di fase)

Trovate nei report ma senza riga nel registro; non le ho aggiunte (il registro lo aggiorna il coordinatore e rischiavo conflitti di numerazione B504+):
- Tradizione del Bardo con Perfect Ki: `rebuildBaseSlots` del fix B378 (`cd23cc8f`) popolava un blocco segnaposto; corretto in `classSpellExtras.ts` (`docs/report-fix/regressione-tradizione-bardo.md`), area incantesimi, vista dai test integrati prima del merge → `fix:cd23cc8f`.
- Ciclo di import `types/character.ts -> data/battleForms -> … -> pf2e-loader` con `cleanDescriptionForDisplay` `undefined`: «con ogni probabilità» introdotto dai commit L3 delle forme di battaglia `a476ebe0d` / `edd40ca2a` (`docs/report/ciclo-import-summon.md`), area build-tooling.
- Suite rossa per dipendenza d'ordine «introdotta con L-E1» (`activeEffects.test.ts`, `effectSuggestions.test.ts`, handoff 2026-11-16 effetti-stampa-forme, riga 77), area buff/build-tooling.

## File cambiati

`docs/BUG-REGISTRO.md`, `AGENTS.md`, `docs/DELEGA.md`, `docs/LEZIONI-AGENTI.md`, `scripts/check-delegato.mjs`, `scripts/check-delegato-lib.mjs`, `scripts/check-delegato-lib.d.mts`, `src/utils/delegateCheck.test.ts`, questo report.

La colonna è stata aggiunta con uno script Node nello scratchpad (503 righe, CRLF conservato, header e separatore toccati una volta, 495 `-` + 8 `fix:` = 503, verificato con grep): con Edit a mano sarebbero state 503 modifiche (AGENTS.md vieta `sed`, non gli script con conteggio e verifica, vedi `docs/lezioni/modificare-file.md`).

## Il controllo `check:delegato` (misure CSS)

`cssMeasuresCheck(changedPaths, readReport)` in `scripts/check-delegato-lib.mjs`: se tra i file cambiati dell'area (`mine`) c'è un `.css`, serve almeno un `docs/report/*.md` nel diff con intestazione `Misure CSS` (qualunque livello) la cui sezione contenga `1440`, `375` e `CSS-MAPPA`. Altrimenti KO con il testo che spiega cosa aggiungere (e cosa manca). Test (`delegateCheck.test.ts`, 8 nuovi): diff senza css → verde; css + report senza sezione → rosso; css + sezione completa → verde; css senza report → rosso; report in `docs/report-fix/` non vale; sezione vuota / senza 375 / senza CSS-MAPPA → rosso con il manca; sotto-intestazioni dentro la sezione; estrazione della sezione.

Un `.css` toccato da un delegato con `--shared` o `--allow` conta solo se è nella sua area (stessa logica degli altri controlli).

## Misure CSS

Nessun CSS toccato (questo lavoro è solo docs + script + test): sezione non applicabile.

## Comandi eseguiti

- `git fetch && git merge origin/lavoro/k16-seguiti`, `npm install` (ok).
- Script Node nello scratchpad per la colonna: `{ rows: 503, attributed: 8 }`; `grep -c '| - |$'` 495, `grep -c '| fix:[^|]* |$'` 8.
- `npx vitest run src/utils/delegateCheck.test.ts`: 22/22 verdi (1 errore mio nell'attesa di un test, corretto).
- `npx eslint src/utils/delegateCheck.test.ts`: pulito.
- `npm run check:delegato -- --base origin/lavoro/k16-seguiti --allow "..."`: vedi sotto.

## Da ricontrollare nel browser

Niente (nessun lavoro visibile).

## Non verificato

- Suite completa, `audit:effects` e browser: non lanciati (non richiesti).
- Prova end-to-end a mano (file di prova poi cancellati): con un `.css` non committato nel diff e il report senza sezione → «KO misure CSS … manca misure a 1440 px, misure a 375 px, conferma di lettura di CSS-MAPPA.md»; con un secondo report con la sezione completa → «OK misure CSS». Il 100% verde finale (`check:delegato` sul commit reale, 9 file, tsc 0, eslint 0) è sopra. `scripts/check-delegato.mjs` resta senza test propri (solo la logica in lib).
- Veridicità delle misure: il controllo vede solo la presenza della sezione.
- I numeri di attribuzione dipendono dalle fonti scritte; il registro non conserva la data/commit di introduzione per il resto delle righe.
- Un solo hook/lezione nuova: nessuna (la lezione è stata aggiunta in lista breve per autorizzazione esplicita del brief).
