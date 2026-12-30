# Profili per la skill /test

## Esito
Fatto. Due commit sul branch del worktree: «skill /test versionata così com'è» (copia identica, verificata con `cmp`) e quello dei profili. Nessun push.

## File e comportamento
- `.claude/skills/test/SKILL.md` (prima non versionata, esisteva solo nel checkout principale).
- Nuova sezione «Profili» (prima di «Come eseguire l'app»): giocatore (default), principiante, pathbuilder, telefono, al tavolo. Per ciascuno: chi è, cosa sa e non sa, obiettivo tipico se l'area è vuota, cosa annotare, viewport.
- Uso `/test [profilo:] <area>`; senza profilo vale «giocatore» (= la persona precedente, invariata).
- La riga «Persona» delle regole di ingaggio ora rimanda al profilo; descrizione e riga «Argomento» citano il profilo.
- Report: nome `UX-<data>-<profilo>-<area-slug>.md` e profilo/viewport nell'intestazione.
- Non toccati: resto delle regole di ingaggio, struttura del report, «Dopo il report», Fase 2.
- Aggiustamenti miei ai profili proposti: «pathbuilder» confronta dalla memoria d'uso (niente file di riferimento) e classifica le differenze «che rallenta» / «neutra»; «telefono» chiede di riverificare il caricamento dopo il resize.

## Comandi eseguiti
- `cmp` copia vs originale: IDENTICAL.
- `npm run check:delegato -- --base origin/lavoro/k16-seguiti --allow ".claude/skills/test/SKILL.md,docs/report/test-profili.md"`: vedi messaggio finale al coordinatore.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Nulla (solo documenti). Prova d'uso consigliata: un `/test principiante: creare un guerriero` e un `/test telefono: ...` per vedere se i profili producono report diversi.

## Non verificato
Che i profili producano davvero problemi diversi: richiede almeno due giri di `/test`.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
