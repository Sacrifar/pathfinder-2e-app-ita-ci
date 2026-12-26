# Revisione #673: layout a 768, terne dei tiri, impulsi e persistente sul telefono (claude/fix-layout-768)

Base c4cd61506 (merge-base con `origin/lavoro/migliorie-6`), punta 9626fca66, 6 commit, 27 file. Report del delegato: `docs/report/fix-layout-768.md`.

**Verdetto: approvata. 0 alte, 0 medie, 0 basse.**

## Che cosa cambia a 1440
Gli unici cambiamenti a 1440 sono voluti, dichiarati nel report e confermati dal coordinatore:
- i colori corretti delle finestre di classe;
- il «Chiudi» del Fabbro delle Rune, che passa a `class-modal-close` (48×20 → 86×44, come le altre finestre);
- `.empty-state-hint` senza `opacity: .7`, nella regola globale di `desktop.css` e in Alchimista, Barbaro e Stregone (era sotto 4,5:1).

Tutto il resto vale solo in tre casi:
- `@media (max-width: 767.98px)`: terne dei tiri, impulsi, parola del persistente, tasti persistenti dei Colpi;
- `@media screen and (pointer: coarse) and (min-width: 768px)`: barra dei PF, «Investibile», riga «Innovazione guasta»;
- il markup in più (`is-persistent`, `persistent-strike-btn`): a 1440 la parola resta in `.sidebar-sr-only`, che è la regola globale di `layout.css:585`, quindi a vista non cambia nulla.

## Regole globali e CSS-MAPPA
- **Mappa:** la riga dei breakpoint in `CSS-MAPPA.md` aggiunge la regola dei bersagli di tocco su tablet e la sua guardia (`tabletTouch.css.test.ts`, aggiunta a `test-guardie.mjs`). La forma `767.98` / `min-width: 768px` rispetta `soglieMedia`.
- **Specificità e ordine:**
  - `.damage-type-icon.is-persistent > .sidebar-sr-only` (0,3,0) vince su `.sidebar-sr-only` (0,1,0). `white-space: nowrap` resta, e va bene perché la parola è una sola («sanguinamento», «bleed»).
  - `.dice-box-panel .weapon-actions-grid:has(> .text-roll-triple)` (0,3,0) vince su `:where(.weapon-actions-grid):has(> .text-roll)` (0,1,0). Le righe della finestra dei dadi passano a `auto` solo con le terne, e a 1440 resta `1fr`.
  - `.impulse-panel` sul telefono: `height`/`overflow` vengono solo da `impulse-panel.css:8`. La regola di `desktop.css:9919` non li tocca e non esistono regole mobili concorrenti, quindi il blocco nuovo nello stesso file vince per ordine.
  - Avviso di archiviazione piena: la spaziatura resta sull'`.impulse-panel` e `.mobile-sheet-content` la salta. Ultimo nella linguetta Attacco, il pannello chiude comunque lo scorrimento della pagina (commento aggiornato in `storage-error-notice.css`).
- **Tasti persistenti:** la radice di `PersistentStrikeButtons` è `.optional-ticks`, quindi il selettore `.optional-ticks > .weapon-action-btn.persistent-strike-btn` colpisce solo quei tasti. I tasti splash non ricevono la classe e restano con la sola icona.
- **`DamageFormula persistentWords`:** l'icona diventa `is-persistent` solo se il tipo è seguito da «persistente» (IT) o preceduto da «persistent» (EN), con confini di lettera Unicode. In «1d6 fuoco + 2 fuoco persistente» marca solo il secondo. I lettori sono le celle Danni di `SpellRow` e `InnateSpellsTab` (innati e da oggetto) e la fonte nei tasti dei Colpi.

## Contrasti (calcolati a mano)
- Chierico: `#0d0d0d` su oro `#D4AF37` ≈ 9:1, anche su `.domain-badge`.
- Druido: bianco su `#1e7e46` (token nuovo) ≈ 5,1:1.
- Psionico: bianco su `#1a6fd0` (token esistente).
- Inventore: bianco su `#a85800` (token esistente).
- Barbaro: `#f87171` sul fondo scuro della linguetta.
- Comandante: `#475569` su `#f9f9f9` ≈ 7:1. È il fondo chiaro della finestra, lo stesso che il test usa nella sua riga.

Gli stessi casi sono fissati in `classiCondiviseModali.test.ts`, compresa la guardia che vieta di sbiadire gli `.empty-state-hint`.

## Bersagli su tablet
- Barra dei PF: due bordi trasparenti (14 + 4 px), annullati dai margini, con `background-clip: padding-box`. La barra visibile resta di 6 px nello stesso posto, e le misure prima/dopo sono nel report.
- «Investibile» e la riga dell'Inventore: `min-height: 28px` solo col dito.
- Whitelist: una voce sola, i Punti Eroe solo `@768`, con un motivo verificabile (area `::after` di 28×28 misurata da `touchTargets.dom.test.tsx`).

## Note (non bloccanti)
- **Terna 2 + 1 sotto i 768:** è un conflitto dichiarato con il QA n271 («tre in una riga, righe uguali») e il coordinatore l'ha deciso. Coi testi veri di Raggio Cromatico a 375 restano tre per riga.
- **`e'` / `perche'` nel commento del blocco tablet di `desktop.css`:** la forma c'è già 7 volte nella base, quindi non è un refuso nuovo.
- **Candidato strumento del delegato:** una guardia su `var(--x)` senza ripiego non definite. Oggi `--desktop-text-primary` e `--desktop-panel-bg` non esistono, e il controllo del contrasto non se ne accorge. Lo consiglio come compito a parte.

## Comandi eseguiti
- `git fetch origin claude/fix-layout-768 lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff --stat`.
- `git diff` di tutti i CSS, di `CSS-MAPPA.md`, `DamageFormula.tsx`, `PersistentStrikeButtons.tsx`, `SpellRow.tsx`, `InnateSpellsTab.tsx`, `RunesmithModal.tsx`, `layout-whitelist.json`, `test-guardie.mjs`.
- `git show` del report del delegato, di `design-tokens.css`, `layout.css:583-596`, `commander-modal.css:150-235`, `impulse-panel.css:1-22`, `desktop.css:9915-9930`, `components.css:3136-3150`.
- `git grep` su `.impulse-panel`, `no-tactics`, `text-roll-triple`, `damage-type-icon` e su `e'` nella base.
- Nessun test lanciato (solo lettura). L'ultimo `test:guardie` del delegato è verde sulla punta 49e290400; il commit successivo, 9626fca66, cambia solo il report.

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT ed EN | `TG2-tiri-dal-testo-L14`, Raggio Cromatico, finestra dei dadi | tre tasti per riga, righe della stessa altezza, tutto come prima |
| 375 e 320, IT ed EN | stessa finestra; poi Esercito Empio | nessuna parola spezzata («elettricità», «sanguinamento»); un'eventuale terna 2 + 1 senza vuoti nelle altre righe |
| 375 | `G-cineta-scudi-frantumati-L12`, Attacco | un solo scorrimento (la pagina), ultimo impulso raggiungibile, anche con l'avviso di archiviazione piena |
| 1440 | stessa scheda | il pannello degli impulsi scorre da solo come prima |
| 375 IT ed EN | cella Danni di Sangue Fiorente / Infusione di Sangue | «10 [icona] sanguinamento persistente» / «10 persistent [icona] bleed» |
| 1440 | stessa cella | «10 [icona] persistente», senza parola visibile |
| 375 e 320, IT ed EN | Barbaro Furia di Sangue in Ira, carta dell'arma e finestra dei dadi, tasto «Danno persistente» | parola del tipo visibile, «persistente» intero; tasto splash con la sola icona |
| 768 col dito | `A-guerriero-rune-incorporate-L5` | tocco poco sopra la barra dei PF → gestione PF; barra di 6 px; «Investibile» alto 28 px |
| 1440 col mouse | stessa scheda | testata e «Investibile» identici a prima |
| 1440 e 768 | finestre di Chierico, Druido, Psionico, Inventore, Barbaro, Comandante, Fabbro delle Rune | linguette attive leggibili; distintivo scuro su oro; «Chiudi» del Fabbro delle Rune come le altre finestre |
