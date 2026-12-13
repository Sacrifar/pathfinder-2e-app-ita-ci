# Shell e comandi

Parte dell'archivio delle lezioni operative (indice: [LEZIONI-AGENTI.md](../LEZIONI-AGENTI.md)). Testo invariato rispetto all'elenco unico precedente.

## Shell e comandi
- Lo strumento Bash è Git Bash (sintassi POSIX, `/dev/null`); PowerShell è un altro strumento con la sua sintassi. Non mescolarle (niente `&&` con cmdlet in Bash, niente `2>/dev/null` in PowerShell).
- Un processo lanciato con `&` dentro un comando Bash viene ucciso quando il comando finisce: i processi lunghi vanno avviati come task in background dello strumento.
- `Get-NetTCPConnection -State Listen` può non mostrare i dev server Vite (ascoltano su `[::1]`): per trovarli cerca i processi `node.exe` con `vite --port N` nella riga di comando (`Get-CimInstance Win32_Process`).
- Terminare processi (`Stop-Process`, `taskkill`) può essere negato dal classifier alle sessioni delegate: non aggirarlo, segnala porta e PID al coordinatore.
- Un `cd` dentro un comando Bash sposta la cartella di lavoro principale della sessione anche per le chiamate dopo (es. finisci in `src/data/pf2e/equipment` e `npm test` non parte): usa percorsi assoluti o una subshell `( cd dir && comando )`, e rifai `cd` alla radice del repo se te ne accorgi.
- (I5) Una redirezione verso `$S/file` (variabile dello scratchpad) fa leggere all'hook B6 un percorso del repo e blocca: scrivi il percorso letterale dello scratchpad. Anche `> npm-ci.log` nel worktree è bloccato: lascia l'output a video (`| tail`).
- `npx eslint` si ferma con "No files matching the pattern" se UN solo percorso dell'elenco non esiste (nessun file viene controllato): verifica prima i percorsi (es. `find src -name "X.tsx"`), i componenti non stanno sempre dove ti aspetti (`components/common`, `components/browse`).
- In PowerShell `git commit -F - @'…'@` passa il messaggio come percorso («pathspec … did not match») e non committa: manda la here-string in pipe, `@'…'@ | git commit -F -` (la chiusura `'@` in colonna 0).
- Censimento con `grep -oE ".{60}<modello>"` (2026-11-26): il contesto richiesto ESATTO salta in silenzio le righe con meno di 60 caratteri prima della corrispondenza (nomi nei JSON i18n), e un censimento sembra vuoto. Usa `.{0,60}`. Allo stesso modo un `Grep` con `glob` a graffe che risponde «No matches» può non aver cercato nei file voluti: riprova senza glob.
- Hook B5 (2026-11-26): non segue il `cd`, quindi `cd <scratchpad> && cat > script.cjs <<EOF` (percorso relativo) è bloccato anche se il file finirebbe nello scratchpad: scrivi lo script con Write, o usa il percorso assoluto.
- Molti file di test in un solo comando (`npx vitest run $(grep -rl …)`, 2026-11-30): con ~200 percorsi Windows risponde «La riga di comando è troppo lunga» e non gira nulla; passali a blocchi con `xargs -n 75`. E `*>` di PowerShell può lasciare nel log byte nulli o UTF-16: da Bash leggi con `tr -d '\000' < file | grep -a`.
- Attesa del PC libero con lo strumento Monitor (2026-12-01): l'hook B1 rifiuta anche in Monitor un ciclo `while true; … sleep 45; done`; passa invece la forma `until [ "$(<conteggio dei processi>)" = "0" ]; do sleep 45; done; echo "PC libero"`.
- Conteggio dei vitest in corso (2026-12-04, creature T10-T12): `Get-CimInstance Win32_Process | ? CommandLine -match 'vitest'` conta anche le shell (bash.exe, powershell.exe) con «vitest» nella riga di comando, compreso il comando che conta, e non scende mai a 0; filtra `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? CommandLine -match 'vitest'`.
- Ripristinare un file durante un'unione (2026-12-13, seguiti #754): `git checkout HEAD -- <file>` riporta la versione di prima dell'unione, senza le modifiche dell'altro ramo; usa `git checkout MERGE_HEAD -- <file>` solo se il tuo ramo non lo aveva cambiato rispetto alla base, e controlla con `git hash-object`.
- Hook B6 e tag HTML nei pattern (2026-12-04, fix-fl-t05-t15): un `>` dentro le virgolette di `grep` (`"</span> …"`, `<span[^>]*>`) è letto come redirezione verso il repo e il comando è bloccato; per cercare tag HTML usa lo strumento Grep o uno script node nello scratchpad.
- Esito di un ciclo di comandi (2026-12-13, fix-dedizioni-santificazione): `echo "… $(basename "$b"): $?"` stampa 0 anche se i test sono falliti, perché `$?` è quello di `basename`; salva prima `rc=$?` e poi stampa `$rc`.

