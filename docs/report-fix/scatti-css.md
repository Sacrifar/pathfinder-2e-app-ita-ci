# Scatti prima/dopo per modifiche CSS

Esito: fatto. File nuovo `scripts/qa/scatti.mjs`; sezione "Scatti prima/dopo" in `docs/QA-PLAYBOOK.md`; due righe in `docs/LEZIONI-AGENTI.md`. Nessun altro file toccato (kit esistente, `src/`, `package.json` invariati; riusa `launch/ready/seed/sheet/done` di `lib.mjs`).

## Sintassi
```bash
export QA_PORT=<porta> QA_PLAYWRIGHT_DIR=<cartella con playwright@1.64.1 e pngjs@7.0.0>   # QA_OUT_DIR opzionale (default <tmp>/pf2e-scatti)
node scripts/qa/scatti.mjs salva --nome prima [--solo difesa,riposo] [--vp desktop|mobile]
node scripts/qa/scatti.mjs confronta --da prima --a dopo [--solo ...]
```
Confronta: `uguale` / `DIVERSA x% pixel` (immagine in `diff_<da>_<a>/`) / `OVERFLOW ORIZZONTALE: ...`; exit 1 se differenze o nuovo overflow. `salva` stampa l'overflow. Dipendenza extra rispetto al kit: `pngjs` accanto a Playwright (fuori dal repo).

Schermate (11 x 2 viewport 1440x900 / 375x812 = 22 scatti): home, personaggi, difesa, attacchi, incantesimi, talenti, equipaggiamento, selettore-talenti, dettaglio-oggetto, riposo, browse-equip. Fixture: `A-guerriero-rune-incorporate-L5` e `Cbis-goblin-dokkaebi-mago-innato`.

## Prova di stabilità (dev server 5210, stato del worktree condiviso)
- Primi giri senza accorgimenti: 21/22 uguali, `incantesimi@375` diverso (1,8% e 2,3% pixel, solo antialiasing del testo, non spostamenti).
- Cause scartate: font (forzato `f.load()`), scatto ripetuto fino a due uguali. Risolta con `text-rendering: geometricPrecision` + `will-change: auto` (solo `incantesimi@375` solo-mobile: 3 giri identici).
- Versione finale, tre `salva` completi consecutivi (f1, f2, f3): **f1 vs f2 = 22/22 uguali, f2 vs f3 = 22/22 uguali, 0 differenze**.
- Rilevamento: CSS iniettato con `page.addStyleTag` (variabile `QA_CSS_EXTRA`, nessun file toccato) su difesa e riposo: 4/4 DIVERSE (0,18-1,19% pixel) con immagini di differenza.
- Overflow: nessun overflow orizzontale rilevato in nessuno dei 22 scatti sullo stato attuale.

## Tempi
Con dev server a caldo ~4-6 min per `salva` completo (22 scatti, 7-30 s l'uno: dominato dal caricamento dev di Vite); il primo giro a freddo 9 min. `confronta` pochi secondi. `--solo` riduce proporzionalmente.

## Schermate escluse / limiti
- Non ci sono schermate escluse dall'elenco; "Riposo" sul mobile si apre dalla tab Difesa.
- Non coperti: scroll oltre la finestra, hover/focus/tooltip, altre classi, tema, altri modali; scatti confrontabili solo sulla stessa macchina; con le modifiche di altre sessioni in `src/` tra i due scatti le differenze le includono.
- Le animazioni sono disattivate e i canvas (dadi 3D) nascosti: un difetto che dipende da animazioni/transizioni non si vede.

## Da ricontrollare nel browser
Nessuno (strumento).

## Stato
Dev server 5210 fermato a fine lavoro (vedi ultimo messaggio); nessun Chromium aperto (`done()` chiude il contesto).
