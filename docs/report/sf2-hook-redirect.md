# Report sf2-hook-redirect (hook: blocco delle redirezioni di scrittura verso file del repo)

Branch `lavoro/sf2-hook-redirect` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
Estesa la logica degli hook esistenti (nessun hook nuovo, **nessuna modifica a `.claude/settings.json`**: `shell-pitfalls.cjs` è già registrato per Bash e PowerShell). Un comando Bash con una redirezione di scrittura (`>`, `>>`, `tee`) verso un file del repo viene bloccato con un messaggio «usa Edit/Write»; vale anche senza heredoc (`printf/echo ... >> docs/x.md`), il caso ripetuto in due sessioni.

## Hook esistenti (letti)
- `block-shell-edits.cjs`: blocca `sed -i` / `perl -i` / `awk -i inplace` (quote-aware, segue `bash -c`, `xargs`).
- `shell-pitfalls.cjs`: B1 `sleep`, B2 vitest in watch, B3 cmdlet in Bash, B4 eslint con percorsi inesistenti, **B5 heredoc di scrittura su file del repo** (`cat > / >> file <<EOF`, `tee file <<EOF`), P1 (PowerShell), W1-W4 (avvisi).
- Registrazione: `.claude/settings.json`, `PreToolUse` su `Bash` (entrambi) e `PowerShell` (solo `shell-pitfalls`).
- B5 copriva solo l'heredoc: `printf`/`echo >> file` senza heredoc passava (ed è così che è stato appeso a `docs/EFFECTS-AUDIT.md`).

## Modifiche (`.claude/hooks/`)
- `shell-pitfalls.cjs`:
  - **B6 (blocca, Bash)**: `redirectTargets(part)` trova, in un comando semplice, i bersagli di `>`/`>>`/`>|`/`&>`/`N>` fuori da apici e commenti e gli argomenti file di `tee`; `findRepoWrites(command, cwd, root)` scorre i comandi (stessa divisione quote-aware di B1-B5, corpi di heredoc esclusi), **segue i `cd`** per risolvere i percorsi relativi e tiene i bersagli che cadono dentro il repo (`CLAUDE_PROJECT_DIR`, altrimenti `cwd`). Se B5 ha già bloccato lo stesso comando B6 non si ripete.
  - **Cosa conta come «file del repo»**: qualunque percorso risolto dentro la radice, **tranne** le cartelle di output (`audit-out`, `dist`, `node_modules`, `coverage`, `test-results`, `playwright-report`, `.vite`, `.git`) e, **a livello di radice, i file che non sono sorgenti/configurazione**: sono bloccati i radice `.md .ts .tsx .js .jsx .cjs .mjs .json .css .html .yml .yaml .toml` (es. `AGENTS.md`, `package.json`), mentre `out.txt`, `errors.log`, `*.patch` (uscite di comandi, vedi AGENTS «scratch output») restano ammessi.
  - **Ammessi sempre**: scratchpad/TEMP/`/tmp` (stessa `isScratch` di B5), `/dev/*`, `2>&1`, `>&2`, `&>`, `>(...)`, la lettura (`<`, `<(...)`), `=>` e `->`, variabili non risolvibili (`> $OUT`), percorsi fuori dal repo, un `>` dentro apici, commenti o corpi di heredoc, `tee` senza file.
  - **W5 (avviso, PowerShell)**: stessa rilevazione per `>`/`>>`, **solo avviso**: le here-string `@'...'@` con apostrofi interni rendono il parsing meno affidabile (rischio di falsi positivi).
  - Esportate `redirectTargets` e `findRepoWrites` per i test; intestazione del file aggiornata (B6, W5).
- `hooks.test.cjs`: 45 nuovi casi (119/119 ok in totale).

## Test (simulano l'input JSON dell'harness: `node .claude/hooks/hooks.test.cjs`)
- **Positivi (blocco)**: `printf >> docs/…`, `echo >> docs/…`, `echo > src/…`, `>file` senza spazio, `cat a > src/…` (senza heredoc), `>> AGENTS.md`, `> package.json`, `>> .claude/…`, `>> scripts/…`, `| tee docs/…`, `tee -a`, `tee` con un file scratch e uno del repo, `2>&1 >> docs/…`, relativo dopo `cd src/utils`, percorso assoluto nel repo, dopo `&&`.
- **Negativi (ammesso)**: `$SP`, scratchpad assoluto, `/tmp`, `$TEMP`, `$OUT`, `/dev/null`+`2>&1`, `2>/dev/null`, `>&2`, `&>/dev/null`, `> out.txt` e `> build.log` in radice, `audit-out/`, `dist/`, fuori dal repo (assoluto e relativo dopo `cd` fuori), `>` dentro apici doppi e singoli, messaggio di commit, `git log --format='%h > %s'`, `grep "=>"`, `node -e "a=>a"`, lettura con `<`, `tee "$SP/…"`, `>` in un commento, `>>` nel corpo di un heredoc su scratchpad, process substitution, `tee --help`. PowerShell: `'x' > docs/a.md` avvisa, `2>$null > $null` e `> "$env:TEMP\a.txt"` passano.
- Casi preesistenti (B1-B5, sed -i, Grep/Glob, tra cui i falsi positivi di eslint su `> out.txt`, `2>&1`, `2> file`): tutti ancora ok.
- Prova end-to-end con JSON su stdin: `printf x >> docs/a.md` → exit 2 con il messaggio B6; `block-shell-edits.cjs` sullo stesso comando → exit 0 (non lo riguarda).

## Comandi eseguiti
- `node .claude/hooks/hooks.test.cjs`: 119/119 ok.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori; nessun .ts/.tsx cambiato, eslint non applicabile; 3 file cambiati; area saltata, nessun `--allow`).

## Limiti e rischi noti
- Euristica: non conosce la shell vera. Non vede redirezioni costruite da variabili (`> "$DIR/x"` con `DIR` nel repo) né da `eval`/script esterni; `cp`/`mv`/`dd of=` verso il repo non sono coperti.
- Un `cd` dentro `( … )` o `pushd` non è seguito: il relativo si risolve rispetto alla cartella di partenza.
- Falso positivo possibile: una redirezione voluta verso un file di radice con estensione da sorgente (es. rigenerare `docs/x.json` con `node script > docs/x.json`): in quel caso si usa lo script con scrittura propria o si scrive in scratchpad e poi si copia con Write.
- Non ho scandito i transcript passati per misurare i falsi positivi reali: i casi negativi vengono dalle lezioni note (eslint e redirezioni) e dai comandi tipici delle sessioni.
- L'hook è già registrato: diventa attivo nelle sessioni che partono dal branch unito (lo script è letto a ogni chiamata).

## Da fare (decisione del coordinatore, non toccato)
- Aggiornare la riga «Modifiche ai file» di AGENTS.md (Gotchas) e la lista breve di LEZIONI-AGENTS: «`cat >> / printf >> / echo >> / tee` verso file del repo: bloccati (B6)».

## Non verificato
Uso reale in una sessione dopo il merge; suite completa.

Lezione nuova: nessuna.
