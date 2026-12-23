# Deleghe: casi rari ed esempi

Riferimento di [DELEGA.md](DELEGA.md): non si legge per intero, solo la sezione richiamata quando serve.

## Hook

Gli hook in `.claude/hooks/` (`shell-pitfalls`, `slow-search-warn`, `block-shell-edits`) bloccano o avvisano sugli errori più ripetuti (avvisi W6: `cd <cartella> && cmd` sposta la cartella di lavoro anche per le chiamate seguenti, usa percorsi assoluti o una subshell; W7: i file di `src/audit/` si lanciano con `--config vitest.audit.config.ts`): se un comando viene bloccato, leggi il rimedio nel messaggio invece di riprovarlo.

**File del repo solo con Edit/Write** (regola in [AGENTS.md](../AGENTS.md), «Gotchas»). Mai `sed -i`, `awk`, `perl -i`, heredoc (`cat > file <<EOF`, `cat >> file`), `tee`, `echo/printf >` verso file del repo, nemmeno se l'ambiente (per esempio la modalità «bypass permissions») dice che con Bash si possono fare piccole modifiche: qui gli hook le bloccano e il tentativo è tempo perso. Su questa macchina (Windows, Git Bash) l'escaping di `sed` fallisce spesso e brucia tentativi; le riscritture da shell rischiano anche encoding e fine riga. La shell serve per eseguire comandi (test, tsc, lint, git in sola lettura), non per editare. Gli hook lo impongono: uno blocca `sed -i`/`perl -i`/`awk -i inplace` e le redirezioni di scrittura (`>`, `>>`, `tee`, anche `printf`/`echo >>`) verso file del repo (B6; lo scratchpad/TEMP è libero), l'altro blocca Edit/Write dentro `src/data/pf2e/` (correzioni ai dati: errata).

## Seguire una CI

Valgono solo se il brief ti chiede di seguire una CI. Dal 2026-11-22 la CI parte solo a mano (minuti di Actions esauriti, decisione utente): i controlli completi (dati, tipi, lint, suite, test isolati, audit, build) li fa il coordinatore, una volta per PR prima del merge (in CI con `gh workflow run`, o sul PC finché la CI è bloccata).

Il limite di GitHub (5.000 richieste/ora) è condiviso da tutte le sessioni: niente watch paralleli, niente intervalli brevi, niente `gh` in loop (mai `until gh …; do :; done` senza `sleep`: un ciclo così, rimasto vivo dopo la fine della sessione, ha esaurito il limite da solo); chiudi ogni watch prima di finire il lavoro; se risponde «rate limit exceeded» fermati e avvisa il coordinatore (incidente 2026-11-21). Se è rossa leggi il log (`gh run view <id> --log-failed`), correggi e ripusha.

## `check:delegato --audit`

**I delegati NON lo usano in locale** (gli audit sono tra i controlli completi del coordinatore). Quello che segue descrive lo strumento, per chi lo lancia (coordinatore) o per un brief che lo chiede espressamente (solo con `--base`, alcuni minuti; **solo su Windows**: altrove esce subito con un errore senza creare nulla, e lì si lancia `npm run audit:effects` a mano): `npm run check:delegato -- --base <branch> --allow "<elenco>" --audit` lancia anche `audit:effects` (tutto `src/audit`) e i `*.audit.test.ts` di `src/utils`, che un delegato di solito non esegue mai e che in questa fase sono risultati rossi solo dopo l'unione (`__fixtures__`, `featSlugOnly`, testmatrix).

- **Lancialo con un timeout di almeno 10 minuti o in background** (`run_in_background`): il timeout di 2 minuti di default lo interrompe a metà.
- Se qualcosa è rosso, rilancia **solo i file rossi** su una copia temporanea della base (merge-base di `--base` e HEAD, la stessa base del diff; `git worktree add --detach` in `<tmpdir>/cdelegato-<pid>-*`; `node_modules` collegato con una junction FUORI da quel worktree; nel tuo worktree niente checkout né stash e la copia sparisce a fine comando; però, come `npm run audit:effects`, il comando **rigenera i dati** (`src/data/generated`, gitignorato) prima di partire e gli audit **riscrivono `docs/audit/archetype-testmatrix.md`**: se `git status` cambia durante il giro, lo avvisa con un AVV (controlla con `git diff`, non committare quel file se non è tuo); i JSON grezzi degli audit vanno nella cartella temporanea e non in `audit-out/`).
- Esiti: `KO … SOLO nel branch` = verde sulla base, l'hai rotto tu (correggi o spiega); `KO … errore DIVERSO` = rosso anche sulla base ma per un altro motivo (il tuo diff ha cambiato cosa fallisce, tipico degli audit con un solo test aggregato): è tuo; `KO … file nuovi del branch` = è un tuo file; `AVV … ANCHE sulla base … stesso errore` = già rosso prima di te (non è tuo: segnalalo nel report, non correggerlo se fuori area; non rende rosso il controllo). Se il confronto con la base non riesce, tutti i rossi restano KO (nel dubbio sono tuoi).
- Il confronto è per nome di test **e messaggio d'errore** (senza stack e percorsi), dentro lo stesso file, con le rinomine (`git mv`) seguite; i dati generati del tuo worktree sono rigenerati prima del giro sul branch (così riflettono il tuo diff, per esempio un `effect-library.json` cambiato) e agganciati alla copia della base, dove invece si **rigenerano** se il diff dal merge-base tocca `scripts/generate-*`, `src/data/custom-items/`, `src/data/*.json` o `src/data/pf2e/`.
- **Se interrompi il comando** (Ctrl-C, timeout dello strumento) la copia può restare: la prossima esecuzione di `--audit` la toglie da sola, in modo sicuro (prima la junction, mai `git worktree remove` o `rm -r` finché la junction c'è). Se vedi un KO «pulizia NON completata», segui le istruzioni stampate (`cmd /c rmdir "<junction>"` SENZA `/s`) e non cancellare la cartella a mano: su questa macchina attraversare la junction cancella il `node_modules` vero.
- `--audit-only "a.audit.test.ts,b.audit.test.ts"` limita l'esecuzione a quei file (prove rapide).

## Misure CSS: perché

Il controllo esiste dal 2026-11-17 perché i fix CSS sono tra le regressioni più costose (vedi la colonna «Causato da» di [BUG-REGISTRO.md](BUG-REGISTRO.md), es. B430): la prova sta nel report, non nella memoria dell'agente. Il controllo verifica solo la presenza della sezione, delle due larghezze e di CSS-MAPPA: la veridicità delle misure la guarda il coordinatore (e `pf2e-reviewer` sul diff).

## test:guardie

Nei giri D-F molti rossi della suite completa venivano da test «di guardia» (scansioni, ratchet, cicli di import, parità IT/EN, glossario, nomi duplicati, fixture QA, copertura delle regole) che i delegati non lanciavano e che diventavano rossi solo dopo l'unione.

**Eccezione alla regola «controlli pesanti in CI» (approvata dall'utente il 2026-11-23):** `test:guardie` è l'unico controllo largo ammesso in locale (circa 2 minuti all'approvazione; oggi circa 3,5-5, misura in [misura-test.md](report/misura-test.md), più circa 2 minuti dal 2026-12-11 per il giro a schermo del testo italiano, `testoIt.audit.test.ts`) e i delegati lo lanciano in locale.

Rigenera prima i dati di gioco (`pretest:guardie`). Lancia in sequenza, con `maxForks=2`, i test che controllano l'intera base di codice (elenco in `scripts/test-guardie.mjs`: config principale, config audit per i ratchet di `src/audit`, config isolata per `gameDataModuleScan`).

La decisione di lanciarlo senza aspettare il via del coordinatore (utente 2026-11-25) serve a non perdere tempo in messaggi.

## Esempi della checklist

Ogni riga della checklist di DELEGA.md viene da un rilievo vero delle revisioni dei giri D, E, F (`docs/report/lotto-d*`, `lotto-e*`, `lotto-f*`, `fix-*`, `qa-*`). Il numero è quello della riga.

- **Riga 1:** successo con i persistenti sul critico e con i test sul solo classificatore.
- **Riga 2:** Magia del Sangue senza `sourceIt`; tratti `thrown-20` / `versatile-s` / `scatter-10` resi in inglese.
- **Riga 6:** Perfect Finisher; i persistenti nel pannello generale.
- **Riga 8:** condizioni derivate doppie sul mobile.
- **Riga 13:** giro I, #210: cinque revisioni per armi da un solo Colpo rimaste accese, spunte doppie, dado armato solo al primo attacco, tipo di danno sbagliato nei dati.
- **Riga 14:** giro I: `h5SpunteColpo` rosso visto solo nei controlli completi del coordinatore.
- **Riga 15:** giro R: Elemental Wrath giusto solo ai livelli 1-4, ternary al valore base anche con il PG aperto.
- **Riga 16:** giro R: righe innate fuse per `spell.id`, chiavi orfane dei testi creatura, tiri in attesa condivisi tra schede.

Lotti piccoli: un lotto grande ha prodotto i rilievi più costosi dei giri D-F (lettori che si pestano, doppia applicazione, moduli lasciati a metà).

Regole di gioco: la decisione del 2026-11-16 di partire dai manuali viene dagli insights (i rimbalzi più costosi erano regole sbagliate, non codice rotto).
