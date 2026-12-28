# Modificare i file

Parte dell'archivio delle lezioni operative (indice: [LEZIONI-AGENTI.md](../LEZIONI-AGENTI.md)). Testo invariato rispetto all'elenco unico precedente.

## Modificare i file
- `sed`, `awk`, `perl -i` da Git Bash: l'escaping fallisce spesso (apici, backslash, `$`, percorsi con spazi) e brucia tentativi. Usa sempre lo strumento Edit/Write.
- Riscrivere file da PowerShell (`Set-Content`, `Out-File`, here-string) rischia encoding e fine riga diversi: stesso rimedio, Edit/Write.
- Il percorso del repo contiene uno spazio (`C:\Pathbuilder2e Ita\…`): sempre tra virgolette nei comandi.
- `src/i18n/en.ts` e `it.ts` sono lunghi e toccati da più sessioni: solo piccoli Edit di inserimento, rileggendo la zona prima.
- Per cambiare una stringa lunga dentro un JSON i18n (`*.it.json`, righe da migliaia di caratteri) non fare Edit a mano: script Node nello scratchpad che cerca la chiave con regex su testo grezzo e sostituisce il valore con `JSON.stringify(nuovo)` (poi `JSON.parse` per validare). Nel regex usa `String.raw` per `\s` e `\\`: in una stringa JS normale `'\s'` diventa `s` e il RegExp è sbagliato.

- `python3 - <<'EOF' … EOF || node -e …` in Git Bash: il fallback non parte e il comando termina senza output né errore, quindi il file NON viene modificato (verificalo con grep). Per aggiungere codice in coda a un file usa `cat >> file <<'EOF'` o, meglio, Edit/Write.
- Controlli `aria-label`/import ripetuti su molti punti dello stesso file: uno script `node -e` con una sola regex va bene solo se stampi il numero di sostituzioni e rileggi il risultato con grep; altrimenti Edit uno per uno.
- `Write` su un percorso che esiste già lo sovrascrive senza avviso (il risultato dice "updated", non "created"): prima di creare un modulo nuovo controlla con Glob/`ls` che il nome sia libero (2026-11-17: `weaponRange.ts` esisteva, ripristinato con `git checkout -- <file>`).
- Mutazione temporanea su un file CRLF (2026-11-18, basse L-a, `browseData.ts`): aggiungere una riga con un Edit e toglierla con un secondo Edit il cui `old_string` inizia con `\n` ha fuso due righe (`…save]);                return mk({`) e lasciato il file sporco senza che il test lo notasse. Per una mutazione usa sostituzioni sulla STESSA riga (cambia il testo, poi rimettilo) e dopo il ripristino controlla `git status`/`git diff` sul file (o `git checkout <commit> -- <file>`).
- Edit che finisce con uno spazio significativo (2026-11-26, `SessionPanel.tsx`): inserendo un attributo prima di un `className` con template, con `old_string`/`new_string` troncati allo spazio finale, lo spazio è andato perso e due classi si sono incollate (`gm-combatant-rowgm-combatant-current`), a test verdi. Chiudi `old_string` e `new_string` su un carattere che non sia uno spazio e rileggi la riga con grep. Ripetuto dal coordinatore il 2026-12-06 con `replace_all` su « i redcap » → « i berretti rossi » (spazi in coda tolti: «rossisono»): stesso rimedio.
- Script che riscrive file di traduzione (2026-12-06, 4c `Father Skinsaw`): una sostituzione sul testo grezzo del JSON cambia anche `name` ed `en`. Parsa il JSON e tocca solo il campo `it`, poi controlla con `git diff --word-diff` che non cambi altro.
- Lo strumento Edit può togliere lo SPAZIO FINALE di `new_string` (2026-12-08, `eidolon fata ` → «fatatoha»; test verdi e lint non lo vedono): non chiudere `old_string`/`new_string` con uno spazio, includi la parola successiva, e controlla con `git diff --word-diff`.

