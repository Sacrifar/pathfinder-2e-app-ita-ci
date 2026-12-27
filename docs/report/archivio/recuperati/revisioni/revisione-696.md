# Revisione PR #696 — `claude/fix-avviso-375` (b1a5877a0)

Merge-base f89320fa3. 10 file. `git merge-tree` con `origin/lavoro/migliorie-6`: pulito.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### CSS (docs/CSS-MAPPA.md)
- **Il file nuovo, `bottom-notices.css`.** Lo importa `App.tsx` e la mappa lo registra con la regola «Una finestra nuova con una classe di sfondo propria … va aggiunta lì».
- **Regole che valgono per tutta l'app.** Ogni regola di layout scatta solo mentre c'è un avviso fisso (`html[data-storage-notice]` oppure `body:has(.pwa-notice-stack > .pwa-update-notice)`) o una finestra aperta (`body:has(.modal-overlay, .hp-modal-overlay)`). Le variabili su `body` valgono 0 di partenza.
  - `--bottom-bar-h` vale solo sotto i 768 px, con `.mobile-nav` o `.gm-mobile-bar`, e torna a 0 con una finestra aperta.
  - Senza avvisi, a 1440 non cambia niente: lo spostamento `body .storage-error-notice` / `body .pwa-notice-stack` dà lo stesso `bottom` di prima (1rem + area sicura) quando la barra vale 0.
- **Variabili.** `--mobile-nav-height` viene da `design-tokens.css` (72px), `--gm-mobile-bar-height` e `--gm-mobile-header-height` da `gm-mobile.css` (60 e 44, con lo stesso ripiego qui). `--storage-notice-h` e l'attributo `data-storage-notice` li scrive già `StorageErrorNotice.tsx`; `--pwa-notice-h` lo scrive ora `noticeClearance.ts`, che lo toglie anche allo smontaggio (test aggiornato).
- **z-index, invariati.** Avviso di azione 100000, errore di salvataggio 100001, stack degli aggiornamenti 100000, `.modal-overlay` 1000.
  - L'avviso di azione spostato in alto durante una finestra resta sopra lo sfondo, quindi si vede.
  - Con `pointer-events: none` non blocca la × e la sua `max-width: 100vw - 10rem` lascia liberi gli angoli.
- **Finestre.** Il margine interno è sullo sfondo, non uno sfondo più corto: la scheda sotto resta coperta. Il pannello ha `max-height: 100%` e `overflow-y: auto`.
  - Con un avviso fisso il tetto del pannello sostituisce il `max-height` proprio della finestra (per esempio 85vh): a 1440 una finestra può diventare un po' più alta, fino all'altezza libera sopra l'avviso.
  - Il report misura 624-810 px a 1440×900. È solo un effetto di aspetto mentre l'avviso c'è, non un difetto.
- **Pannelli che scorrono.** Lo spaziatore `::after` dell'avviso di aggiornamento usa la stessa lista di `storage-error-notice.css`, e il test lo controlla. Il menu principale e la barra laterale da 768 px in su hanno il loro spazio.

### La guardia (`scripts/qa/avvisi.mjs`) controlla davvero la sovrapposizione
- Per ogni comando cliccabile che interseca il riquadro di un avviso visibile, la guardia nasconde gli avvisi (`visibility: hidden`). Poi chiede `elementFromPoint` al centro dell'intersezione. Il comando conta come coperto solo se senza avvisi sarebbe proprio lui il primo piano, cioè toccabile davvero: si scartano i comandi già sotto lo sfondo di una finestra.
- Controlla anche i pulsanti dentro gli avvisi (raggiungibili anche scorrendo l'avviso accorciato), la × e i pulsanti del piede della finestra, e l'altezza minima della finestra sul telefono (340 px).
- Combinazioni provate:
  - 4 finestre (selettore vuoto e pieno, riposo, condizioni);
  - 5 avvisi (azione, errore, errore ridotto, contenuti, errore più contenuti);
  - fondo di ogni linguetta della scheda e di 4 pagine;
  - 4 misure (375×812, 375×667, 768×1024, 1440×900), in IT ed EN.
- La guardia esce con 1 se un caso fallisce; una finestra che non si apre è segnata «--», non «OK».
- Lo stack `.pwa-notice-stack`, non nascosto dalla guardia, lascia passare i tocchi dove è vuoto, quindi `elementFromPoint` lo salta: non crea falsi negativi.
- **Limite, nota non bloccante:** è uno script a mano col dev server, non agganciato a `qa:lingua-layout` né a `qa:flussi`. Il test vitest `bottomNotices.test.ts` controlla solo il testo del CSS.

### `GrantItem.allowDuplicate` nell'audit ruleFields
Lasciarlo in `UNREAD_FIELDS` con un lettore parziale in `PARTIAL_READERS` è giusto.
- **Dove conta.** Il campo serve solo dove la destinazione accetterebbe un doppione, cioè i talenti ripetibili concessi: lì lo legge `parseGrantedItems` (dalla #687).
- **Le altre destinazioni** (privilegi, effetti, condizioni) evitano già i doppioni da sole (N19): `false` non cambierebbe nulla, e un lettore in più sarebbe codice morto.
- **Schema.** È lo stesso di `GrantItem.onDeleteActions`: riga nel file del lettore come prova, motivo con `partly(...)`.
- **Residuo.** Resta il caso non verificato fonte per fonte (privilegi di classe uno per uno, Read the Land → Commune), già scritto nella voce.

### Regressioni a 1440
- Senza avvisi fissi nessuna regola nuova si applica, tranne l'avviso di azione in alto durante le finestre, voluto anche a 1440.
- Con gli avvisi il report e la guardia coprono 1440×900: finestre sopra l'avviso, «Svuota» e «Seleziona» liberi, e la barra laterale in fondo libera con l'errore di salvataggio.

## Da ricontrollare nel browser
- Le righe del report del delegato (1440 e 375, IT ed EN), in particolare il selettore dei talenti con l'avviso «Contenuti non caricati» a 1440.
- Una finestra con il proprio scorrimento interno (incantesimi, oggetti) con un avviso fisso a 1440: niente doppia barra di scorrimento.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e `git diff` dal merge-base, con la lettura completa (535 righe).
- `git merge-tree` con `lavoro/migliorie-6`: pulito.
- `git show` di `pwa-update-notice.css`, `storage-error-notice.css` e `action-notice.css` (posizioni e z-index) e di `.modal-overlay` in `desktop.css` (z-index 1000).
- `git grep` delle variabili `--mobile-nav-height`, `--gm-mobile-*` e `--storage-notice-h`.
- Lettura del report del delegato (tabella dei casi, `allowDuplicate`, prove).
- Nessun test e nessuna guardia lanciati.
