# Revisione #678: contrasti bassi preesistenti (claude/fix-contrasti)

Base b109c99f8 (merge-base con `origin/lavoro/migliorie-6`), punta 115a93c0f, 4 commit, 24 file. Report del delegato: `docs/report/fix-contrasti.md`.

**Verdetto: da correggere. 0 alte, 0 medie, 2 basse (B1, B2).** Colori, significati, calcoli e guardia vanno bene.

## Colori coerenti con l'area e con il significato
- **Fondi pieni con testo bianco:** passano alle varianti `-strong` già usate nelle #673 e #675 (`--desktop-accent-blue-strong`, `-green-strong`, `-orange-strong`), oppure ad `--desktop-accent-red` e `--desktop-accent-purple`. La tinta resta la stessa: blu resta blu, verde resta verde. Seguono la mappa (palette `--desktop-*` nella scheda e nelle finestre).
- **Significati conservati:**
  - errori e pericolo restano rossi: `.btn-danger`, `.wand-depleted-badge`, `.dice-log-result.min`, `.tier-badge.intensify`, `.exploitation-type.mortal`, maledizione dell'Oracolo; linguetta attiva ed «elimina contenitore» con `--color-primary-400`;
  - le sigle di grado mantengono i loro colori (`--prof-*` invariati); cambia solo il testo, che diventa nero su grigio, smeraldo, blu e ambra. «Leggendario» resta viola (`-purple-light`);
  - i colori delle rarità non sono toccati;
  - gli stati restano riconoscibili: attivo verde, spento grigio, risultato massimo oro e minimo rosso nel registro.
- **Discepolo del Drago:** `.feat-item` circoscritta con `:where(.dragon-disciple-modal)`. È una correzione vera: prima il fondo chiaro sconfinava nelle altre finestre.
- `.dice-result-modifier`: da `--accent` (rosso scuro `#8B0000`, illeggibile sul fondo scuro) a `--accent-text` (oro, definito alla riga 128 di `design-tokens.css`). La classe non è disegnata da nessun componente.
- `.advance-round-btn`: tolti i tre `!important`, il peso viene ora da `.header-btn.advance-round-btn`.

## Contrasti ricalcolati a mano (campione)
| Coppia | Mio calcolo | Report |
|---|---|---|
| bianco su `--desktop-accent-blue-strong` `#1a6fd0` | 4,96 | 4,97 |
| bianco su `--desktop-accent-orange-strong` `#a85800` (Oracolo) | 5,17 | 5,17 |
| bianco su `--desktop-accent-green-strong` `#1e7e46` | 5,09 | 5,09 |
| nero su `#f39c12` («Paragone») | 9,57 | 9,58 |
| `#9a9a9a` su `--desktop-card` `#2d2d2d` (tasti spenti, opacità 1) | 4,89 | 4,89 |
| bianco su `--desktop-accent-red` `#c42b2b` | 5,63 | 5,63 |
| bianco su `--desktop-accent-purple` `#9b59b6` | 4,67 | — (≥ 4,5) |
| nero su `--prof-master` `#3b82f6` | 5,7 (il bianco era 3,68) | — |

## La guardia (`contrastoCss.test.ts`, in `test:guardie`)
Calcola la luminanza WCAG come si deve, con la soglia 0,03928. Prende i token da tutti i `:root`, compreso `:root, .modal-overlay` di `desktop.css`. Le regole annidate in `@media` sono comprese, quelle di stampa escluse. Il testo grande vale solo se è dichiarato nella stessa regola. C'è il controllo che la scansione veda davvero i file (più di 50 token, più di 200 coppie). `NOTI` è vuoto con tetto 0, e c'è il controllo che le voci corrette vengano tolte dall'elenco. Per le `SPEZZATE`, se un selettore sparisce il test fallisce.

Buchi, tutti dichiarati nel report o minori:
- coppie divise fra regole non elencate in `SPEZZATE`, fondi `rgba`/trasparenti/sfumati, opacità, filtri, stili in linea, cascata reale. Il delegato li ha coperti nel browser con la sonda;
- i token ridefiniti su un contenitore (per esempio `--degree-*` su `.modal-overlay`, `--threat-*`) si risolvono sempre con il valore di `:root`, e conta il **primo** `:root` letto, non l'ultimo. Oggi non ci sono ridefinizioni in conflitto;
- legge solo i file in cima a `src/styles` (non le sottocartelle), ma oggi tutti i CSS di `src` sono lì.

Nessun buco evidente per lo scopo dichiarato.

## Voci non viste a schermo
- **Classi che nessun componente disegna** (`.mutagen-status`, `.cause-alignment`, `.damage-roll-btn`, `.dice-log-result`, `.dice-result-modifier`, `.blast-mode-btn`, `.utility-btn*`, `.modal-tab.accent-green/gold`, `.advance-round-btn`): ho controllato i colori e sono coerenti. Non c'è nessun rischio a schermo.
- **Animista** `.relinquish-status.inactive`: `#475569` su `#f0f0f0` ≈ 6,9:1. Lo stato non viene mai disegnato.
- **Magus** `.study-level-badge`: nero su `#9E9E9E` ≈ 7,9:1.
- **Aumenti di abilità:** «Leggendario» viola chiaro su un fondo viola trasparente al 10%. Il valore è alto, ma va visto nel browser perché la guardia non vede i fondi trasparenti.
- **Discepolo del Drago:** l'unico cambio è l'ambito; i colori sono quelli di prima.
- `.home-user-avatar-placeholder`: il blu Google `#4285F4` diventa il blu del tema. Va bene: non è un marchio, è un segnaposto.

## Rilievi

### B1 (bassa): manca lo spazio dopo `;` in `runesmith-modal.css:51`
`.runesmith-modal-content .btn-primary:hover:not(:disabled) { background: var(--desktop-accent-blue-strong);border-color: … }`. Le altre dichiarazioni della riga e del file hanno `; `.

Rimedio: `…-blue-strong); border-color: …`.

### B2 (bassa): colore esadecimale nuovo in `desktop.css` (`.investment-notice button:hover`)
`background: #8f4a00`. La mappa CSS dice «Evita colori esadecimali nuovi», e nello stesso caso (passaggio su un fondo `-strong`) la PR usa altrove `filter: brightness(0.9)` (`.spell-cast-btn:hover`, `.utility-btn:hover`, `.advance-round-btn:hover`).

Rimedio: `background: var(--desktop-accent-orange-strong); filter: brightness(0.9);`, oppure un token se si vuole il colore fisso.

## Note
- **Bordi più chiari del fondo nuovo:** alcuni bordi restano della tinta chiara mentre il fondo diventa più scuro (`.dice-log-result.min` bordo `#ef4444` su `#c42b2b`; Druido `.feat-item.has` e `.stage.active` bordo `#27ae60`; `.filter-btn.active`, `.two-hand-toggle.active`, `.daily-uses button:hover` bordo `--desktop-accent-blue`). Il risultato è un'orlatura più chiara. Non è un difetto di contrasto; è da guardare nel browser.
- **Passaggio del mouse più debole:** in `.runesmith .btn-primary:hover`, `.resource-btn:hover`, `.rte-btn:hover` e `.spell-cast-btn:hover` il fondo è uguale a quello a riposo, e cambiano solo il bordo, il filtro o lo spostamento. Il delegato lo mette già fra le righe da ricontrollare.
- `test:guardie` completo non è ancora stato lanciato (aspetta il via del coordinatore). `check:delegato` è verde.
- Visto dal delegato e non toccato: altri controlli spenti con l'opacità a metà, non censiti. Va proposto come compito a parte.

## Comandi eseguiti
- `git fetch origin claude/fix-contrasti lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff --stat`.
- `git diff` di tutti i CSS (con `desktop.css` a parte), `git show` di `contrastoCss.test.ts`, del report del delegato, di `design-tokens.css` (`--prof-*`, `--color-secondary-500`, `--accent-text`), `components.css:1618-1634`, `druid-modal.css`, `desktop.css:8270-8306`.
- `git grep`: CSS fuori da `src/styles`, ridefinizioni di `:root`, `prof-badge` nei componenti.
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375 | Equipaggiamento → acquisto con monete insufficienti; opzioni dell'arma | «Compra» spento: grigio pieno, testo grigio leggibile, si capisce che è spento |
| 1440 | Riposo con «Applica curare ferite» spento | come sopra |
| 1440 | passaggio del mouse su «Lancia», tasti delle risorse, editor di testo, «Aggiungi» del Fabbro delle Rune | si capisce che il tasto risponde |
| 1440 | finestra degli aumenti di abilità al grado leggendario | «Leggendario» viola chiaro leggibile sul fondo viola tenue |
| 1440 | Druido: talenti posseduti e stadi attivi | fondo verde scuro con il bordo verde chiaro, aspetto accettabile |
| 1440 | Taumaturgo: Iniziato / Intensificare / Paragone | blu, rosso, ambra con testo nero, leggibili |
| 1440 | Oracolo: distintivo della maledizione e fonte del mistero | rosso e arancione scuri leggibili |
| 1440 | catalogo talenti, linguetta attiva; scelta di specializzazione | rosso più chiaro, leggibile |
| 1440 | Discepolo del Drago, poi Druido nella stessa sessione | le righe talento del Druido non prendono il fondo chiaro |
| 375 | lista personaggi → Elimina → conferma | tasto rosso leggibile |
