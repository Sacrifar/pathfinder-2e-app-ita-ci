# Revisione PR #683 — `claude/fix-layout-qa` (69a00d1bf su 49c708b65)

Otto difetti di layout e forma dal QA di ricontrollo 49c708b65: filtri del Polimata a 375, amp dello Psichico, tasti di Prosciugare, carte del Magus, rune hover/selected, 768, «Intensificato», Riposo spento.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Controllato
- **Polimata (m):** le regole nuove stanno nel blocco ≤767,98 px. `.spell-browser-overlay`, `.spell-browser-panel` e `.browser-spell-list` sono usate solo da `EsotericPolymathModal`; `deep-lore.css` le definisce ma nessun componente le monta. Il selettore lungo serve a battere `mobile-character-sheet.css` (motivo scritto nel commento).
- **Psichico (FL-A3):** lo `span` diventa un `div` con `.amp-numeric`, ma resta dentro due `div` (`state-details` e il contenitore della carta), quindi l'annidamento è valido. La chiave React non cambia. Il CSS è nella cartella `:where(.psychic-modal-content)`.
- **Mago (FL-A5 e tesi):** `wizard-tab` diventa `btn-secondary`. Lo stato spento è chiuso in `:where(.wizard-modal-content)` e non tocca gli altri `btn-secondary` dell'app.
- **Magus (FL-A6):** i fondi chiari passano ai token scuri.
  - Le classi globali toccate (`.feat-level-group`, `.feat-level-title`, `.feat-card-name`, `.study-card*`) sono usate solo in `MagusModal.tsx`.
  - `.ability-level` non è usata da nessun componente; `sorcerer-modal.css` ne ha una propria.
  - Tolte le regole `#2b2b2b`/`#333`: ora erano scure su scuro. Il tetto `classiCondiviseModali` scende da 85 a 83, coerente con i due selettori tolti.
  - Il tema chiaro non c'è (il chiaro è solo la stampa).
- **Rune (FL-A8):** `:hover:not(.disabled, .selected)` in `components.css` e `desktop.css`.
- **768 (FL-A11):** la regola di `.persistent-strike-btn` esce dal blocco del telefono. Il test aggiornato richiede la regola di base e la sua assenza nel blocco del telefono, quindi controlla di più e non è stato riscritto per avere verde. A 1440 l'altezza misurata non cambia (331×24 → 327×24).
- **Intensificato (FL-A13)** e **Riposo (l):** regole circoscritte (`.mobile-sheet-content .heightened-badge`; `transform: none` sullo stato spento del Riposo).

## Conflitti CSS con #685
- `git merge-tree --write-tree origin/claude/fix-layout-qa origin/claude/fix-contrasti-2`: pulito.
- Fogli in comune: `desktop.css`, `esoteric-polymath.css`, `psychic-modal.css`, `mobile-character-sheet.css`. Le regole stanno in punti diversi, su proprietà diverse:
  - `desktop.css`: qui il tasto persistente e il passaggio sulle rune; la #685 cambia colori di catalogo, `.weapon-item-damage` e `.insufficient-funds`.
  - `esoteric-polymath.css`: qui l'altezza del pannello sul telefono; la #685 cambia colore e fondo di `.spell-rank`.
  - `psychic-modal.css`: qui `.amp-numeric`; la #685 cambia il colore di `.cantrip-item` e i fondi. Le righe dell'amp stanno dentro `.cantrip-item` ed ereditano `#ecf0f1`: leggibile sul fondo della carta.
  - `mobile-character-sheet.css`: qui `.heightened-badge`; la #685 cambia l'opacità di «Compra» spento.
- Nessuna regola dell'una annulla l'altra. Il Magus lo tocca solo la #683.

## Fuori lista dal report (da assegnare subito)
- A 768 il tasto dei dadi accanto a «Portata», nella carta dell'arma, esce dal bordo (preesistente).
- `button:hover` di `index.css` solleva di 1 px ogni tasto spento dell'app; qui è corretto solo il Riposo.
- FL-A7 è corretto nella #684.

## Da ricontrollare nel browser
Le sette righe del report (Polimata 375, Intensificato 375, Psichico 375/1440, Mago, Magus tutte le schede, rune e Riposo 1440, Danno persistente 768), più una: **Psichico a 1440 con la #685 unita**, per vedere il colore dei numeri dell'amp dentro `.cantrip-item`.

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-layout-qa`; `git show` di `PsychicAmpPanel.tsx` e del report.
- `git grep` sugli usi di `.feat-level-group`, `.feat-level-title`, `.feat-card-name`, `.ability-level`, `.study-card-stat`, `.spell-browser-*`, `.feat-effect` e sui temi.
- `git merge-tree --write-tree` a coppie fra le quattro PR: nessun conflitto.
- Nessun test lanciato.

## Delta c7a5706e5 + c2ec586c5 (i due fuori lista)
**Approvata: 0 alte, 0 medie, 0 basse.**
- **Regola globale** `button:is(:disabled, [aria-disabled="true"]):hover { transform: none }` in `index.css`.
  - Specificità 0,2,1: batte i `:hover` di classe da 0,2,0 (`.btn-primary`, `.btn-unleash`…).
  - I tre `:hover` più specifici (`.give-btn`, `.restore-btn`, `.swap-btn`, 0,3,0) escludono da sé i tasti spenti con `:where(:not(…))`, che non aggiunge specificità.
  - Tocca solo i tasti spenti, che non devono reagire. Nessun tasto ha una trasformazione di base che il passaggio del mouse azzererebbe: i `translate(-50%)` e `rotate` trovati stanno su pseudo-elementi (`button::after` non è toccato) o su elementi che non sono tasti (`.search-icon`, `.language-toggle-container`, `.crit-effect`, `.action-notice`, chevron in `span`).
  - Tolti i `transform: none` locali di Riposo e Mago, ora coperti dalla regola globale.
- **Carta dell'arma sotto 1024 px:** tasto dei dadi sulla prima riga accanto all'attacco, portata, gittata e note a capo. Lo `span` della riga `display: contents` diventa un elemento flessibile, quindi `order` funziona.
- **Con la #685:** `merge-tree` pulito. La #685 non tocca `index.css`. I suoi `:hover` con `transform` (`.btn-unleash`, `.btn-unleash-large`) restano attivi sui tasti accesi e fermi su quelli spenti, che è l'effetto voluto.
- Da ricontrollare nel browser: carta dell'arma a 768 e a 375 (portata e note sotto, tasto dei dadi dentro la carta); un tasto spento qualsiasi (Riposo, Mago, «Compra») fermo al passaggio del mouse.
- Comandi: `git fetch -q origin`; `git show c7a5706e5 c2ec586c5`; `git grep` delle trasformazioni di base nei fogli; `git merge-tree` con `fix-contrasti-2`. Nessun test lanciato.
