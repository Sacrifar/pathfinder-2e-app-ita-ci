# Revisione PR #685 — `claude/fix-contrasti-2` (1c94db1a1 su 49c708b65)

Contrasti sotto 4,5:1: cataloghi, finestre di classe, rossi su scuro.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — `design-tokens.css`: `--color-error` passa da `#ef4444` a `#f87171` e peggiora il distintivo «Esperto» delle Regole varianti, che ha testo bianco su quel colore.**
- `VariantRulesPanel.tsx:160` restituisce `var(--color-error, #ef4444)` per il livello `expert`, e alla riga 391 lo usa come `background` con `color: 'white'`.
- Contrasto del bianco: su `#ef4444` è 3,76:1, su `#f87171` è 2,77:1. La PR quindi abbassa un testo già sotto soglia.
- Il report dice il contrario: «tutti testo o bordo, nessun fondo con testo sopra» (sezione «Altri lettori controllati»).
- Correzione: nel pannello usare un fondo pensato per il testo bianco (per esempio `--desktop-accent-red`, oppure un rosso scuro da ≥4,5:1) invece del token del testo d'errore. In alternativa, testo scuro sul fondo chiaro. Poi correggere la riga del report.

## Controllato
- I token nuovi esistono: `--color-primary-400`, `--desktop-accent-purple-light`, `--desktop-accent-green-strong`, `--desktop-accent-blue-strong`, `--color-neutral-800`, `--desktop-bg`.
- Gli altri lettori di `--color-error` lo usano come testo o bordo su fondo scuro, quindi migliorano:
  - `components.css` (`.tag-error`, avatar);
  - `critical-deck.css` (bordi);
  - `custom-pack-modal.css`;
  - `desktop.css` (PF bassi, `.insufficient-funds`);
  - `mobile-character-sheet.css`;
  - i tre `<p>` d'errore in Psichico e IntBonus.
- `.browser-item.prereq-unmet`: l'opacità passa dalla riga ai figli, escluso il distintivo «Manca», che resta leggibile. Il bordo arancio resta, attenuato.
- Variabili ridefinite solo localmente su `.item-category`, `.feat-item-category`, `.detail-category` e `.detail-prereqs-unmet`: il token globale non cambia.
- «Compra» spento sul telefono a opacità piena (K1): limitato a `.buy-weapon-btn` e `.buy-btn`.
- Polimata `.spell-rank`: lo stile in linea è tolto e ora vale il CSS (bianco su `--desktop-accent-blue-strong`).
- Fusione con #682 su `WeaponOptionsModal.tsx`: righe diverse, `merge-tree` pulito. Il `<span>` di «Fondi insufficienti» resta sotto il tasto reso spento dalla #682.
- Conflitti CSS con #683: nessuno testuale né di proprietà (dettaglio in `revisione-683.md`).

## Fuori lista (da assegnare subito)
- Dal report: pannelli `#34495e` sotto soglia anche nelle finestre di Comandante, Pistolero, Evocatore, Spadaccino e d'archetipo; molti testi sotto soglia nella finestra del Monaco; regole globali `.feat-name`, `.cantrip-item` e `.implement-card` dei fogli d'archetipo che sconfinano nelle altre finestre.
- Visto in revisione: in `VariantRulesPanel.tsx` anche i distintivi «Base» (bianco su `#22c55e`, circa 2,3:1) e «Avanzato» (bianco su `#f59e0b`, circa 2,1:1) sono sotto soglia. Sono preesistenti, ma vanno corretti insieme a B1.

## Da ricontrollare nel browser
- Regole varianti (Opzioni → Regole varianti): i tre distintivi del livello, dopo B1.
- Le righe del report: cataloghi con prerequisito mancante, Druido, Inventore, Investigatore, Oracolo, Psichico, Taumaturgo, «Compra» spento a 375, Fondi insufficienti.

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-contrasti-2`; `git show` del report.
- `git grep` su `color-error` in tutto `src` (19 occorrenze, una per una); `git show` di `VariantRulesPanel.tsx` (righe 150-175 e 380-400).
- `git grep` sulle definizioni dei token in `design-tokens.css`.
- Contrasti calcolati a mano con la luminanza relativa WCAG.
- Nessun test lanciato.

## Delta 3547f1e84 (f6930f308, unione con la base 95317ecad, d0031f802, 3547f1e84)

**Verdetto: approvata, 0 alte, 0 medie, 0 basse.** Il commit su `.badge.skill` del catalogo dei background, ancora in arrivo, non è compreso: va rivisto a parte.

### B1: chiusa
- `getLevelColor` restituisce `--desktop-accent-green-strong` (#1e7e46), `--desktop-accent-orange-strong` (#a85800), `--desktop-accent-red` (#c42b2b) e `--color-neutral-700`. Per «Esperto» il bianco va a circa 5,6:1, e anche gli altri reggono il bianco.
- Il tasto Chiudi usa `--desktop-accent-blue-strong`.
- La sotto-opzione attiva ha il testo `#60a5fa` su fondo scuro, circa 5,8:1. Il rosso `--color-primary` alla riga 467 resta solo sul binario dell'interruttore, senza testo sopra.
- I fondi sono controllati da una guardia nuova in `contrastoCss.test.ts`, che legge `getLevelColor`, `getTierColor`, `getIkonTypeColor` e i fondi in linea sotto `color: 'white'`.

### Lettori di `--color-error` sullo stato finale
Sono 18 righe fuori dai test, e nessuna lo usa più come fondo sotto un testo. Il solo uso come fondo era in `VariantRulesPanel`, ora tolto. Le altre righe lo usano come testo o bordo su fondo scuro:
- i `<p>` d'errore di IntBonus, Psiche e Amplificazione;
- `components.css` 212 e 2342-2343;
- `critical-deck.css` 25 e 69 (bordi);
- `custom-pack-modal.css` (4 righe);
- `desktop.css` 2039, 2044 e 10837;
- `mobile-character-sheet.css` 246 e 686.

### Fuori lista del report precedente: chiusi
- **Base e Avanzato:** passano ai toni scuri visti sopra.
- **Pannelli `#34495e`:** in Pistolero, Psichico, Spadaccino, Taumaturgo, Mutaforma ed Evocatore ora usano `--color-neutral-800` (#1e293b), e i testi sopra sono schiariti. La guardia sulle carte controlla le coppie testo/fondo.
- **Comandante:** colori dei gradi più scuri. Il riquadro dello stendardo ha ora testo scuro, e il suo campo ha fondo bianco con testo scuro.
- **Esemplare e Guardiano:** sfumature più scure, coperte da `classiCondiviseModali`.
- **Monaco:** opacità delle posizioni non disponibili da 0,5 a 0,75.
- **Regole che sconfinavano:**
  - `.feat-name` e `.feat-level` senza contenitore hanno perso il colore. Dentro la finestra vincono `.feat-card .feat-name` di `desktop.css` e le `.x-archetype-modal-content .feat-level` già presenti.
  - `.cantrip-item`, `.implement-card` e `.prof-value` hanno ora il colore nel contenitore, con una guardia per archetipo.
- `.feat-card` degli archetipi resta senza contenitore, ma il report lo dichiara (riga 145) e cambia solo il valore del fondo, ancora scuro. Le finestre di classe che disegnano `.feat-card` hanno una regola propria; Guerriero usa `temp-feat-card`. Peggioramenti di contrasto: nessuno.

### Da ricontrollare nel browser
- Regole varianti: i tre distintivi, il tasto Chiudi e una sotto-opzione attiva.
- Comandante: il riquadro dello stendardo con il campo di testo.
- Esemplare (linguette, distintivo dell'icona attiva) e Guardiano (linguetta attiva, tasto secondario al passaggio).
- Finestre d'archetipo di Pistolero e Psichico; poi una finestra di classe aperta dopo (Druido o Magus), per vedere che carte e nomi dei talenti non cambiano colore.
- Monaco: una posizione non disponibile.

### Comandi
- `git fetch`; `git log` e `git show --stat` dei commit nuovi; `git diff 1c94db1a1 f6930f308 -- src`.
- `git grep` su `color-error`, `.feat-card`, `.feat-name` e `.feat-level` sulla punta del branch; lettura di `design-tokens.css`, di `VariantRulesPanel.tsx` e del report del delegato.
- Contrasti calcolati a mano. Nessun test lanciato.

## Delta dc855a554 (`.badge.skill`)

**Verdetto: approvata, 0 alte, 0 medie, 0 basse.**
- In `desktop.css` `.badge.skill` passa dall'azzurro del tema a `#85c1e9`, sullo stesso velo `rgba(74,158,255,0.2)`. Sul velo sopra `#1a1a1a` fa circa 6,5:1, e sopra fondi più scuri fa di più.
- È una regola sola e la disegna solo `BackgroundBrowser.tsx` (righe 109 e 132): non va a finire altrove.
- Guardia nuova in `contrastoCss.test.ts`: compone il velo su ognuno dei sei `FONDI_SCURI` e richiede almeno 4,5:1.
- Il report del delegato spiega il 3,67 a 375 con l'ombra di scorrimento, misurata sui pixel. La spiegazione è plausibile e non ci sono modifiche al codice.
- Da ricontrollare nel browser: il catalogo dei background a 1440 e a 375, con i distintivi delle abilità di una voce.
- Comandi: `git fetch`, `git show dc855a554`, `git grep` su `badge.skill` / `badge skill` e su `FONDI_SCURI`. Nessun test lanciato.
