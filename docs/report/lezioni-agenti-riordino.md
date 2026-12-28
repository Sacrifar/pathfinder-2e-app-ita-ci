# Riordino di LEZIONI-AGENTI.md e hook sugli errori ripetuti

Data: 2026-11-17. Branch: `claude/k16-grantitem-lettori` (partito da `origin/lavoro/k16-seguiti`). Solo docs e `.claude/`; niente `src/`.

## Esito

- `docs/LEZIONI-AGENTI.md`: da 410 righe / 234 KB a **50 righe / 6,6 KB**, una sola lettura con Read. Righe di voce ≤ 200 caratteri (restano 2 righe di intestazione più lunghe).
- Tutto il contenuto precedente è in `docs/lezioni/*.md` (11 file, testo invariato). Verifica con script: 390 righe non vuote originali, 389 ritrovate identiche nei nuovi file; l'unica "mancante" è il titolo `# Lezioni operative…`, volutamente sostituito.
- 3 script hook nuovi/rivisti, registrati in `.claude/settings.json`, **66/66 casi di test ok** (`node .claude/hooks/hooks.test.cjs`).
- Rimandi aggiornati: `.claude/agents/pf2e-implementer.md` (le regole più violate nel prompt), `docs/DELEGA.md`, `AGENTS.md` (la riga già presente in «Se sei un agente delegato»).

## Analisi: errori già documentati che si ripetono

Fonte: i file JSONL dei transcript in `~/.claude/projects/*pathbuilder2e-ita*` modificati dal 2026-11-13 (815 file: sessioni, riserve, QA, subagenti; 4 giorni). Gli strumenti `list_events`/`search_session_transcripts` non mostrano comandi né risultati, quindi ho scritto uno script Node di sola lettura (nel scratchpad). Conto solo risultati con errore/rifiuto, escludendo le volte in cui il testo compare perché la sessione ha letto LEZIONI. «File» = sessioni diverse in cui compare.

| Errore (già in LEZIONI?) | Ricorrenze | File | Esempio tipico | Rimedio adottato |
|---|---|---|---|---|
| Hook blocca `sed -i` / `perl -i` (sì) | 86 | 69 | `printf '%s' "…sed -i…"` e `sed -i … /dev/null` come prova | hook reso consapevole degli apici (il testo non blocca più); resta blocco del comando vero |
| `sleep N; cat …` rifiutato dall'harness (no) | 73 | 69 | `sleep 100; cat "$SP/check.txt" \| tail` | hook B1 con rimedio in italiano; riga in lista |
| Grep/Glob in timeout 20 s su `src` (parziale) | 104 | 71 | Grep path `…\src`, pattern `GMSessionManager` | hook avviso `slow-search-warn`; riga in lista |
| Grep con path inesistente (no) | 70 | 45 | `…\src\components\desktop\GlobalDiceDisplay.tsx` (sta in `components/`) | riga in lista (Glob prima) |
| `clear_session` rifiutato (parziale, AGENTS) | 80 | 37 | messaggio utente in coda / sessione ancora al lavoro / id non valido | riga in lista |
| `update_plan`: subagente o senza `scope` (no) | 56 | 29 | «you are a subagent… do not call update_plan» | riga in lista + implementer |
| Read oltre il tetto di token (sì, ma era il file stesso) | 47 | 29 | `File content (31442 tokens) exceeds…` su LEZIONI-AGENTI.md | risolto dal riordino; riga in lista |
| Tool deferred chiamato senza ToolSearch (Monitor) (no) | 24 | 24 | «required parameter `description` is missing… schema was not sent» | riga in lista |
| Porta già occupata (sì) | 26 | 22 | `Port 5211 is already in use` | riga in lista (già coperto) |
| Edit «old_string = new_string» / non unica / non trovata (no) | 27 / 18 / 57 | 16 / 11 / 28 | `Found 2 matches…` | riga in lista |
| Edit/Write/Bash su un altro worktree (sì) | 29 | 15 | «belongs to a different worktree» | già in lista; nessun hook possibile (lo fa già l'harness) |
| Heredoc/python/node su file del repo negati dal classifier (sì) | 14 | 11 | `cat >> src/utils/x.test.ts <<'EOF'` | hook B5 (blocco) + W4 (avviso) |
| Altre negazioni del classifier su Bash (kill, ecc.) (sì) | 8 | 8 | `Stop-Process -Id …` | già in lista |
| Bash con `&` finale (sì) | 25 | 16 | `(npm install > log 2>&1 &)` | hook W1 solo avviso: nei dati l'harness spesso lo mette in background lo stesso |
| `npm test` senza `--run` / `vitest related` (sì) | ≈0 reali | — | solo `vitest list`/`--run` legittimi | hook B2/W2 per sicurezza, nessun caso reale visto |
| Cmdlet PowerShell in Bash / `/dev/null` in PowerShell (sì) | 1 (falso positivo) / 0 | 1 / 0 | testo in `printf` | hook B3/P1 con test; mai scattati nei dati |
| `npx eslint` con percorso inesistente (sì) | non confermato | — | le corrispondenze erano letture di LEZIONI | hook B4 (controlla l'esistenza dei percorsi) |
| `cd` che sposta la cwd (sì) | 2741 messaggi «Shell cwd was reset» | 197 | `cd "<worktree>" && …` | NON è un errore ripetuto (l'harness riporta la cwd); niente hook, riga in lista |

Letture dell'analisi: (1) il problema principale non è che gli agenti "ignorino" la lista: il file era illeggibile con Read (47 fallimenti in 29 sessioni su LEZIONI stessa) e quindi non veniva letto. (2) Molti errori sono già bloccati dall'harness (sleep, worktree, classifier); un hook non li evita ma sposta il rimedio in italiano nel messaggio. (3) Gli hook fanno davvero la differenza su: timeout Grep/Glob (preventivo), falsi blocchi di `sed -i` nel testo, heredoc sui file del repo, comandi in watch mode.

## Hook (`.claude/hooks/`, registrati in `.claude/settings.json`)

Tre script PreToolUse, logica in funzioni pure; test: `node .claude/hooks/hooks.test.cjs` → **66/66 ok**.

| Hook | Tool | Cosa fa | Prova (esito) |
|---|---|---|---|
| `block-shell-edits.cjs` (rivisto) | Bash | blocca `sed -i`/`perl -i`/`awk -i inplace` come comando, anche in `bash -c`/`xargs`/`cd x && …`; il testo tra apici non conta più | `sed -i 's/a/b/' f` bloccato; `bash -c "sed -i …"` bloccato; `printf '%s' "…sed -i…" >> note` permesso; `sed -n 1,10p` permesso |
| `shell-pitfalls.cjs` B1 | Bash | blocca `sleep N` con N≥2 | `sleep 100; cat x` bloccato; `sleep 1; ls` permesso; `grep "sleep 100" f` permesso |
| B2 | Bash | blocca `npm test`, `npm run test`, `vitest`, `npx vitest` senza `--run`/`run` | `npm test` bloccato; `npm test -- --run src/utils/x.test.ts` permesso; `npm run test:all` permesso; `npx vitest list` permesso |
| B3 | Bash | blocca cmdlet PowerShell, `$env:X`, `2>$null` come comando | `Get-ChildItem src` bloccato; `grep -rn "Get-ChildItem" src` permesso; `pwsh -Command "Get-Item"` permesso |
| B4 | Bash | blocca `eslint` con un percorso che non esiste | `npx eslint src/utils/nonesiste.ts` bloccato; `npx eslint package.json src/utils` e `"src/**/*.ts"` permessi |
| B5 | Bash | blocca `cat >/>> file <<EOF` e `tee file <<EOF` verso il repo | `cat >> src/utils/a.test.ts <<'EOF'` bloccato; stesso comando su percorso scratchpad o `/tmp` permesso; `git commit -m "$(cat <<'EOF'…)"` permesso |
| P1 | PowerShell | blocca `/dev/null`, heredoc `<<EOF`, `export X=` | `ls 2>/dev/null` bloccato; `Get-ChildItem src 2>$null` permesso |
| W1–W4 (avvisi, exit 0 + `additionalContext`) | Bash/PS | `&` finale; `vitest related`; `Set-Content` su file del repo; python/node che scrive nel repo | `npm run dev > f 2>&1 &` → avviso, non blocca |
| `slow-search-warn.cjs` | Grep, Glob | avviso su `src`/radice senza esclusione di `pf2e`/senza type; Glob `**/*.json` su `src` | Grep su `src` → avviso; su `src/utils` o con `glob "!**/pf2e/**"` → nessun avviso |

Nessun falso positivo sui comandi legittimi provati (`npm test -- --run x`, `npx vitest run`, `npm run test:isolated`, `npx eslint package.json src/utils`, heredoc su scratchpad, commit con heredoc, `grep` di cmdlet, `pwsh -Command …`). Lo splitter dei comandi è consapevole di apici e heredoc.

## Cosa NON è verificato

- Gli hook NON sono stati provati «dal vivo» nella sessione: le impostazioni vengono lette all'avvio e questa sessione era già partita (un `sleep 3` di prova è passato). Provati solo via script con JSON dell'harness, con gli stessi input/uscite (exit 2 + stderr per il blocco, `hookSpecificOutput.additionalContext` su stdout per l'avviso). Da confermare nella prima sessione nuova; in particolare che `additionalContext` degli avvisi arrivi davvero al modello.
- L'analisi conta i risultati con errore nei JSONL, non l'«efficacia» futura: il vero test è se le ricorrenze calano nei prossimi giorni.
- Le sessioni ripulite con `clear_session` non hanno transcript: i conteggi sono dei file ancora presenti (815).
- Nessun test dell'app (`src/` non toccato), né tsc/lint (non pertinenti).

## Decisioni / da riportare all'utente

1. Gli hook bloccanti sono solo quelli "sempre sbagliati"; il resto avvisa. W1 (`&` finale) è solo avviso perché i dati mostrano che l'harness a volte lo gestisce.
2. `.gitattributes` ha `docs/LEZIONI-AGENTI.md merge=union`: le sessioni che hanno ancora in corso branch con righe aggiunte al vecchio file unico le vedranno unirsi alla lista breve (più lunga del previsto). Suggerito (file fuori dal mio elenco, non toccato): aggiungere `docs/lezioni/*.md merge=union` e chiedere alle sessioni di aggiungere i dettagli lì.
3. Le nuove voci nella lista breve le scrive chi scopre un errore NUOVO; un errore già in lista che si ripete va segnalato al coordinatore (candidato hook), come richiesto.
4. Candidati hook non fatti: `clear_session` (dipende dallo stato dell'app), Edit non unico (serve il contenuto del file), Monitor senza ToolSearch (non riconoscibile dal comando).
