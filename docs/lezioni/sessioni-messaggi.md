# Sessioni e messaggi

Parte dell'archivio delle lezioni operative (indice: [LEZIONI-AGENTI.md](../LEZIONI-AGENTI.md)). Testo invariato rispetto all'elenco unico precedente.

## Sessioni e messaggi
- I report automatici di fine turno arrivano a chi ha AVVIATO la sessione, non a chi le ha assegnato il compito: manda sempre anche un SendMessage esplicito all'id del coordinatore scritto nel brief, e salva il report su file.
- SendMessage verso una sessione al lavoro resta in coda finché non finisce l'operazione in corso: non aspettare la risposta, prosegui.
- Tieni aggiornata la lista dei passi dell'app (`update_plan`): l'utente segue lo stato da lì.
- Cartella del proprio worktree rimasta vuota, senza `.git` (2026-11-28, rimozione fermata a metà): i comandi git da lì agiscono sul repo PRINCIPALE senza avvisare (un `git checkout -B` ha cambiato il branch del checkout principale). Prima del primo comando git di un turno controlla che `git rev-parse --show-toplevel` sia il tuo worktree; se non lo è, niente git: ricrealo con `git worktree add`.
- Brief che ti manda a lavorare in un ALTRO worktree (2026-11-16): un hook PreToolUse rifiuta Edit/Write su file di un worktree diverso da quello della sessione ("belongs to a different worktree"). Non aggirarlo con la shell: `EnterWorktree` con `path` = la cartella del worktree (deve stare in `git worktree list`) sposta la sessione lì e dopo gli Edit funzionano; i tool vanno poi chiamati con i path di quel worktree.
- Il budget di sessione finisce senza preavviso lungo: salva il report a ogni tappa e fermati su uno stato compilabile.
- Una sessione avviata a effort più alto di quello di chi la avvia parte comunque all'effort di chi la avvia: il coordinatore (effort low) deve alzarlo con `set_session_effort` al momento dell'assegnazione.
- `archive_session` viene respinta la prima volta da un hook che aggiunge il campo `session`: ripeti la chiamata identica con quel campo, da sola nel messaggio. Se la sessione ha appena mandato il report può risultare "still working": riprova dopo la sua nota di fine turno.

- `pf2e-reviewer` ha solo Read/Grep/Glob (niente `git diff`) e il worktree di un delegato cambia branch appena riparte: prima di lanciare la revisione salva il diff e le versioni dei file del branch in una cartella dello scratchpad (`git diff base...branch > DIFF.patch` + `git show branch:file`) e passa quel percorso nel prompt.

- Sessione entrata in un worktree con `EnterWorktree path`: `git worktree add` verso un'altra cartella del repo (anche da dentro il worktree, anche con `cd` al checkout principale) viene rifiutato («isolated in the worktree»). Per aprirne uno nuovo: `ExitWorktree` con `action: "keep"`, poi `git worktree add -b <branch> <cartella> <base>` dal checkout principale, poi `EnterWorktree` con `path`. Un comando git con più operazioni concatenate in un solo Bash viene rifiutato: un comando git per chiamata.

- Lavori su centinaia di voci con subagenti (2026-12-07, PNG unici): ogni subagente scrive parti da ~36 righe in una cartella del repo con Write (un solo file per volta, mai unione via shell), il delegato verifica dopo ogni consegna con uno script di sola lettura nello scratchpad (colonne, classi, slug unici e uguali all'indice) e committa; le prove «web» dei subagenti vanno richieste come «pagina davvero aperta in sessione», altrimenti compaiono URL a memoria. Pilota su un blocco prima di lanciare gli altri.
- Comandi in coda «quando il PC è libero» (2026-11-28, estensione testo): con quattro o cinque sessioni al lavoro un'attesa di «nessun vitest, tsc, eslint o Playwright» non si libera mai (rinuncia dopo 40 minuti). Segui la regola del giro: un comando pesante alla volta per sessione, e l'attesa solo per ciò che la chiede (`test:guardie` e comandi browser: nessun altro vitest o Playwright), con un tetto lungo.
