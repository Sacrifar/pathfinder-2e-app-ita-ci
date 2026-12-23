# Revisione delta PR #631 (tiri di guarigione 2)

Branch `origin/claude/fix-tiri-guarigione-2`, delta `431c7c427` → `4311eefc0`. Il merge della base (`14bd89ca2`, che contiene il fix «Dai oggetto» del GM già rivisto nella #630) è escluso.

**Esito: 0 alte, 0 medie, 0 basse.** M1 della revisione-631 chiusa.

## M1: k9 confronta di nuovo i pulsanti di guarigione

`k9Spells.audit.test.ts`:
- **Esclusioni tolte.** Le due condizioni `!isHealingButton` (righe 190 e 204) e `!HEALING_TITLE.test(...)` in `compareTicked` (riga 234) non ci sono più. Per i pulsanti di guarigione valgono di nuovo due controlli:
  - finestra↔tiro;
  - titolo↔tiro (con spunte).
- **riga↔finestra.** Confronta il ramo della cella che corrisponde al pulsante, con `damageCellBranch` (`k9ParityLib.ts:299-306`):
  - pulsante di guarigione: il ramo prima del «·»;
  - pulsante di danno: il ramo dopo il «·»;
  - cella con un solo ramo: la cella intera.
  L'etichetta («Guarigione:», «Danni:») viene tolta solo se compare prima di una parentesi. Così «1d8 vitalità (+8: guarigione)» resta intera, e il test lo verifica.
- **Ruolo di `HEALING_TITLE`.** Ora serve solo a scegliere il ramo, non a escludere controlli. Il commento alla riga 102 lo dice.
- **Conteggi.** Il riferimento giusto è il lancio fatto col codice della #629, che non escludeva le guarigioni:
  - riga↔finestra: 55 → 55;
  - finestra↔tiro: 55 → 55;
  - titolo↔tiro (con spunte): 17 → 17;
  - totale: 306 → 306.

  Nessun controllo perso, e l'audit è verde con 0 rilievi.
- **Caso limite.** Se un pulsante di guarigione trova una cella che ha solo il danno, il confronto fallisce e lo segnala. Questo va bene: è un difetto vero.

## Nuova eccezione in tipiDanno.known.ts: è vera, non un indebolimento

- **Cosa è l'elenco.** `spellDescriptionDamage.ts:83` (`rollOfTag`) è un filtro: salta le categorie di un tag `@Damage[…[categorie]]` per trovare il tipo del danno. Non è un elenco da cui si sceglie un tipo.
  - Contiene `healing persistent splash precision untyped`. Le voci nell'eccezione sono le quattro che l'audit riconosce come «non tipi».
  - Niente viene offerto all'utente come scelta. È lo stesso caso dell'eccezione già presente per `ALIGNMENT_TRAITS` («è il filtro che li toglie»).
- **Ambito ristretto.** L'eccezione vale solo per la chiave `spellDescriptionDamage.ts#rollOfTag` e solo per quelle voci esatte. Una voce in più o in meno riporta l'audit al rosso, quindi non copre altri elenchi.
- **Effetti delle categorie saltate, già noti dalla revisione-631:**
  - `persistent` torna nel testo del tiro e `healing` diventa il flag `healing`;
  - `precision` e `splash` non compaiono nel tiro;
  - nessuna di queste è un errore di tipo, e non le introduce questo delta.

## Nota di Faro Vitale (QA n267, fuori lista)

- **Componente.** In `GlobalDiceDisplay.tsx:1130` la nota diventa `<small className="healing-steps-note">` ed è figlia diretta di `.weapon-actions-grid`.
- **CSS.** La regola nuova è `components.css:3126`: `:where(.weapon-actions-grid) > .healing-steps-note { grid-column: 1 / -1; text-align: center; }`.
  - Specificità 0,1,0.
  - Nessun'altra regola posiziona i figli della griglia, salvo `.attack-btn` dentro `:has(> .spell-map-group)`, che con Faro Vitale non c'è.
  - La griglia a 2 colonne del telefono (riga 3990) non la contraddice: `1 / -1` copre tutte le colonne.
- **Test.** `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx` verifica:
  - la posizione nel DOM, dopo «Guarigione 4»;
  - la regola, letta dal foglio di stile.

  Il delegato dichiara il test rosso prima del fix.

## Da ricontrollare nel browser

1. Fixture TG3 (Faro Vitale), a 1440 e a 375, in IT.
   - La nota è sotto i quattro pulsanti, larga quanto la griglia e centrata.
   - «Guarigione 4» è alto come gli altri pulsanti.
2. Fixture TG2 → «Imposizione delle Mani» e «Schiera Sacra».
   - I numeri della cella, del titolo del pulsante e del registro coincidono anche per i pulsanti «Guarigione».
   - Queste sono le coppie che k9 è tornato a confrontare.

## Comandi

Solo lettura: `git fetch`, `git log`, `git diff`, `git show`, `git grep`. Non ho lanciato test né audit; gli esiti di k9, k10, tipiDanno e guardie sono quelli del report del delegato.
