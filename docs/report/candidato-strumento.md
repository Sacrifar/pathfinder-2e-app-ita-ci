# Candidato strumento: voce di segnalazione per i delegati

## Esito
Fatto. Branch del worktree, commit unico (vedi git log). Nessun push.

## File e comportamento
- `docs/DELEGA.md`: nelle regole comuni, accanto a «Lezione nuova» / «Candidato hook», la riga «Candidato strumento: <cosa non torna> → <che controllo lo vedrebbe>» (il delegato segnala, non costruisce; va scritta anche a compito finito bene se qualcosa sembrava ripetersi); intestazione del modello di report aggiornata.
- `AGENTS.md`, «Stato condiviso», punto (5) della chiusura fase: il coordinatore rilegge anche i «Candidato strumento» insieme ai bug nuovi del registro; se lo schema si ripete (≥2 bug o ≥2 segnalazioni) delega lo strumento senza aspettare l'utente e lo riporta a fine tornata.
- `.claude/agents/pf2e-implementer.md`: stessa riga nel punto «Report finale» della Chiusura (conteneva il modello di report).

## Comandi eseguiti
- `git fetch && git merge origin/lavoro/k16-seguiti`: ok (punta 4f36f4e76).
- `npm run check:delegato -- --base origin/lavoro/k16-seguiti`: vedi messaggio finale al coordinatore.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Nulla (solo documenti).

## Non verificato
Che i delegati usino davvero la voce: si vede al prossimo giro di report.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
