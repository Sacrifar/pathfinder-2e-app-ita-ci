# Revisione fix-soglia-1024, secondo giro (#669)

Delta a964028c7..c4cd61506: 3477b7fd4 (CSS e guardia), c5e33d62e e c4cd61506 (report, commenti del kit QA). Prima revisione: `revisione-fix-soglia-1024.md`.

**Esito: approvato, 0 rilievi.**

## B1 del primo giro: risolto
Le quattro righe delle lezioni ora dicono `767.98px`:
- `qa-browser-2.md:18`, con la nota «dal 2026-12-09»;
- `qa-browser-3.md:61`;
- `qa-browser-5.md:14` e `:33`.

In `docs/lezioni`, `docs/CSS-MAPPA.md` e nei CSS/TS non resta nessuna istruzione con `767px` o `max-width: 768px`. Le occorrenze rimaste sono di due tipi:
- un racconto storico datato, in `qa-browser-2.md:19` (fix del 2026-11-14);
- spiegazioni del perché, nel commento di `useMediaQuery.ts:6` e nel caso di prova di `delegateCheck.test.ts:92`.

## 1. Le 28 `max-width: 768px` erano tutte regole del telefono: sì
Le ho lette una per una, con il blocco intero e il commento sopra. I file sono 24, con 28 blocchi:
- **finestre di classe**: Alchimista, Animista, Barbaro, Campione, Comandante, Esemplare, Guardiano, Investigatore, Magus, Monaco, Psichico, Ranger, Stregone, Taumaturgo, Strega, Mago, e la regola comune di `desktop.css:11476` per Ladro, Guerriero, Strega, Pistolero e Spadaccino. Sono tutti blocchi «Responsive / Responsive Design» che mettono le griglie su una colonna, mandano a capo le linguette e tolgono `max-height`. È la convenzione vecchia «≤ 768 = telefono»;
- **`components.css`** (4 blocchi): bastoni e bacchette, pannello dei dadi 3D, profilo, overlay del Dice Box a tutto schermo. Il blocco dei dadi è citato da `qaOndata2.css.test.ts:56`, il cui test si chiama «su telefono occupa tutta la riga»;
- **bersagli da 44 px**:
  - `free-dice-roller.css`, con il commento «cella stretta del telefono»;
  - `situational-effects.css`, due blocchi;
  - `guardian-modal.css`, pulsante di Provocazione;
  - `gm-session.css:890`, promemoria persistenti. Il blocco L01 subito sotto dice esplicitamente «Da 768 px in su non cambia niente»;
- **`rest-modal.css`**, con il commento «Mobile: the shared full-screen overlay…», e **`condition-browser.css`**, con «shared mobile dialog overrides»;
- **`tactics-panel.css`**: la griglia delle tattiche su una colonna.

Nessun commento e nessun test chiede che valgano anche a 768 px. Quello è layout desktop sia per `ResponsiveLayout` (`min-width: 768px`) sia per la scheda (`SHEET_MOBILE_MEDIA_QUERY` a 767.98).

L'unico effetto da sapere, già dichiarato da T: un tablet verticale largo esattamente 768 px perde i bersagli da 44 px di quei blocchi, come succedeva già da 769 px in su. T ha confrontato `layout.mjs --vp 768 --tutte-classi`, che fa il controllo dei bersagli in touch, prima e dopo: 36 voci identiche, nessuna nuova.

## 2. Nessuna larghezza intera diversa da 768 cambia: sì
- Il diff dei CSS, a numeri tolti, ha solo 28 righe `@media (max-width: 768px)` → `767.98px` e nient'altro: niente regole spostate, niente selettori cambiati.
- Per un intero K ≠ 768, `K ≤ 768` e `K ≤ 767.98` danno lo stesso esito. Le larghezze fra 767,98 e 768 non sono raggiungibili con gli zoom reali (conto del primo giro).
- Gli altri file del delta sono documentazione, due commenti di `scripts/qa` e una stringa in `qaOndata2.css.test.ts`, allineata alla soglia nuova.
- Le misure di T a 375, 767 e 1440 sono identiche prima e dopo. Le uniche differenze stanno nel pannello dei dadi e dipendono dal risultato casuale del tiro.

## 3. Guardia delle sovrapposizioni: nessun falso positivo oggi
- `sovrapposizioni()` segnala `max-width: N` insieme a `min-width: N` in tre casi:
  - N è una soglia del layout (768 o 1024), anche fra file diversi;
  - le due regole stanno nello stesso file;
  - le due regole hanno un selettore identico.
- Sul repo è verde: 480, 1100 e 1200 stanno in file diversi e non hanno selettori in comune. T ha lanciato `test:guardie` completo: verde.
- Ha i casi di prova giusti: positivo a 768 fra file diversi, positivo nello stesso file, positivo con un selettore in comune dentro una lista; negativo con file e selettori diversi a 1100, negativo con 767.98/768.
- Come estrae i selettori: graffe bilanciate dopo la condizione, commenti già tolti, split sulle virgole fuori dalle parentesi (quindi `:is(.a, .b)` resta intero), indici calcolati sullo stesso testo ripulito. Per le query scritte nel codice non ci sono selettori, ma lì vale comunque la regola delle soglie del layout (`ResponsiveLayout` a 768 è coperto).
- Due casi limite, nessuno dei due presente oggi:
  - la regola «stesso file» segnala anche due regole di selettori diversi che si toccano a N px. In senso stretto è un falso positivo, ma il rimedio (N − 0,02) cambia solo la larghezza N, quindi è innocuo;
  - una `{` o una `}` dentro una stringa CSS (`content: "{"`) sbilancerebbe l'estrazione. Il risultato sarebbero selettori sbagliati per quel blocco, quindi al massimo un confronto mancato o uno in più fra file diversi.
- Il confronto fra selettori è per stringa esatta: `.a` e `.modal .a` non coincidono. Questo può far perdere una sovrapposizione, ma non crea falsi positivi.

## Note (non bloccanti)
- T segnala fuori ambito 35 voci di `layout.mjs` a 768 che la baseline non contiene, uguali prima e dopo il fix: 23 bersagli, 12 contrasti, di cui 4 alte. Sono preesistenti e da decidere a parte.

## Comandi eseguiti
- `git fetch origin claude/fix-soglia-1024`, `git log`/`git diff a964028c7..origin/claude/fix-soglia-1024` (stat, diff dei CSS con 10 righe di contesto per ognuno dei 28 blocchi, guardia, lezioni, `scripts/qa`, report di T), `git show` di `qaOndata2.css.test.ts`, `layout.mjs`, `layout-baseline.json`.
- `git grep` sulla punta: `767px` e `max-width: 768px` residui; i riferimenti a 768 nel kit QA.
- Nessun test, build o tsc lanciato: lettura del codice, senza checkout. Mi affido al `test:guardie` verde di T e al `check:delegato` riportato.

## Da ricontrollare nel browser
- Scheda `DC2-guerriero-mago-L5` a 768×1024, IT: layout desktop (colonna dei livelli, tre colonne). «+Condiz.» apre le Condizioni su due colonne; «Riposo» e la finestra del Mago sono centrati, senza scorrimento orizzontale.
- Stessa scheda a 767×1024: layout del telefono; le Condizioni si aprono su una colonna e le finestre di classe hanno le linguette a capo.
- A 768: pannello dei dadi 3D e tiro libero dei dadi impaginati come a 800 px, senza tagli.
- A 768: `/gm/session` con un promemoria persistente: pulsanti in riga come a 800 px.
- 375 e 1440: invariate rispetto alla versione online.
