# fix-qa265-a — popup dei servitori tagliati e composizione dal «Lancia»

## Esito

- **Voce 1 (alta): corretta.** «+ Condizione» e «+ Effetto» di famiglio e compagno animale si aprono a tutto schermo anche a 1440.
- **Voce 2: non è un difetto, ricetta imprecisa.** Nessun codice cambiato.
- Branch `claude/fix-qa265-a`, base `origin/lavoro/migliorie-6` @19f08b2a3.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/components/desktop/MinionEffects.tsx` | le due finestre (browser condizioni, scelta effetto) sono disegnate sul `body` con `createPortal` |
| `src/components/desktop/MinionEffects.test.tsx` | 2 casi (`it.each`), ognuno sulla sua finestra (`.condition-browser-modal`, `.buff-browser-modal`): titolo con «Lupo», velo figlio del `body`, la «×» chiude. Assorbono il vecchio caso del browser condizioni. La pila «Indietro» (`useBackToClose`) si azzera in `afterEach` e si controlla vuota in `beforeEach` |
| `docs/CSS-MAPPA.md` | una riga: `.card:hover` taglia le finestre `position: fixed` disegnate dentro una carta |

Causa: `.card:hover { transform: translateY(-2px) }` (`src/styles/index.css:274-277`) fa della carta il riferimento di un `position: fixed`. La finestra stava dentro la carta del pet.

Altri lettori controllati: `MinionEffects` è montato in `PetsPanel` (carta `.card`, il solo caso rotto), `ClassCompanionPanel` (finestra del Ranger, provata), `InventorModal` e `SummonCard`. Le altre `.card` dell'app (`ContentBrowser`, `BrowsePage`, `CharacterListPage`) non montano `MinionEffects`.

### Voce 2: «Lancia» di un trucchetto di composizione

«Lancia» non accende carte di effetto per **nessun** incantesimo: `handleConsumeSpellSlot` (un trucchetto applica solo la modifica all'incantesimo armata) e `handleConsumeFocusPoint` (`SpellsPanel.tsx`) spendono la risorsa e basta. La testata di `src/utils/compositionDuration.ts` elenca chi mette la carta di una composizione (a mano da «+Bonus → Effetti», oppure l'offerta agli alleati, `allyOffers.ts`): il lancio non c'è. Il QA l'ha accesa da «+Bonus → Effetti» e i numeri attesi tornano (riga 7: OK). È sbagliata la ricetta in `docs/report/feat-servitori-buff.md:49` («Lanciare Inno Coraggioso»).

Ricetta corretta: `G-bardo-composizioni-L5` con il talento Familiar (la fixture non ce l'ha: nel giro n265 è stato aggiunto in memoria) → «Compagni» → aggiungi il famiglio scegliendo un'abilità (es. Fiuto, senza abilità «Aggiungi» resta spento) → «+Bonus» → «Effetti» → «Inno Coraggioso» → «Attiva». Atteso sul famiglio: partenza CA 17, TS +7 / +9 / +9; dopo, «Inno Coraggioso · da te» con la spunta «+1 … solo se: Paura»; spuntata, TS +8 / +10 / +10.

## Comandi eseguiti

- `npx vitest run src/components/desktop/MinionEffects.test.tsx` prima del fix: 2 rossi, 3 verdi; dopo: 5 verdi.
- Test di area (`MinionEffects`, `classiCondiviseModali`, `PetsPanel*`, `ClassCompanionPanel*`, `SummonCard*`, `SummonModifiers`, `InventorModal*`, `PetAttackRolls*`, `PetAreaDamage`): 30 file, 354 test verdi.
- `npx eslint` sui due file: pulito.
- `npx tsc -b`: pulito.
- test:guardie: non lanciato (il brief lo lascia alla CI).

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, provato a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola di gioco toccata.
12. Advisor: vedi «Advisor».
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i file che montano `MinionEffects` e le carte che lo ospitano (vedi «Comandi eseguiti»).
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `MinionEffects.test.tsx` › «+ Condizione» opens its window for this minion on the page body, outside the card of the pet
- `MinionEffects.test.tsx` › «+ Effetto» opens its window for this minion on the page body, outside the card of the pet

Prima del fix sono stati visti rossi nella forma iniziale (sul primo `.modal-overlay`). Nel giro di revisione, prove di guasto: con i rami «condizione» ed «effetto» scambiati nel componente i due casi sono rossi; senza la pulizia in `afterEach` il controllo in `beforeEach` è rosso (2 voci rimaste).

## Provato nel browser (porta 5195, italiano)

- 1440×900, compagno di `Q18-ranger-gittata-L8`: «+ Condizione» e «+ Effetto» col mouse, velo 1440×900 figlio del `body`, «×» cliccabile, misure stabili muovendo il mouse.
- 1440×900, famiglio di `D-strega-famiglio-L5`: «+ Effetto», velo 1440×900.
- 1440×900, finestra del Ranger → Compagno: «+ Effetto» davanti alla finestra, ricerca scrivibile, «Eroismo» → «Attiva», carta «Eroismo · round rimasti: 100», la finestra del Ranger resta aperta.
- 375×812, famiglio: le due finestre a tutto schermo, «×» 44×44, nessuno scorrimento orizzontale; «Indietro» chiude solo la finestra.
- 375×812, finestra del Ranger → Compagno: le due finestre davanti, «×» chiude solo quella.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Le ricette sono quelle delle righe 3, 4 e 14 di `qa-n265-U.md`, a 1440 IT ed EN (375 per conferma):

1. `D-strega-famiglio-L5` → «Compagni» → sulla carta del famiglio «+ Condizione», poi «+ Effetto» (EN «+ Condition», «+ Effect»). Atteso: finestra centrata a tutto schermo, titolo e «×» visibili, nessuno sfarfallio muovendo il mouse.
2. `Q18-ranger-gittata-L8` → «Compagni» → stessi due tasti sulla carta del compagno. Atteso come sopra.
3. `Q18-ranger-gittata-L8` → tocca «Ranger» sotto il nome → «Ranger» → linguetta «Compagno» → «+ Condizione» / «+ Effetto». Atteso: finestra davanti a quella del Ranger; «×» e «Indietro» chiudono solo la finestra nuova.
4. Fixture dell'Inventore con costrutto (quella della riga 5 del QA) → finestra Inventore → costrutto → stessi tasti. Atteso come al punto 3.
5. Numeri delle righe 3, 4 e 14 del QA: invariati. Riprovare a 1440 anche le righe 9, 11, 12, 20, 21 e 22, che usano lo stesso selettore.

## Non verificato

- Inglese nel browser (la correzione non tocca testi).
- Finestra dell'Inventore → costrutto: non aperta nel browser. Usa lo stesso `DetailModal` della finestra del Ranger (`InventorModal.tsx:184`, `RangerModal.tsx:192`; velo `.modal-overlay` in `DetailModal.tsx:61`), quindi stesso ordine di sovrapposizione.
- Carte delle evocazioni: non riaperte (non sono `.card`, il QA le aveva già OK).

## Visto di passaggio

- Candidato strumento: una finestra `.modal-overlay` disegnata dentro una `.card` è tagliata al passaggio del mouse → una prova di layout (o una scansione) che la veda. Gli script QA non l'hanno vista perché scorrono da soli fino ai tasti.

## Decisioni

- **Portale sul `body`, non `transform: none` con `:has`.** Vale per qualunque antenato con `transform` o `filter`, è già l'uso di `CombatantConditions` per lo stesso browser, e l'effetto al passaggio della carta resta com'è. Con la regola CSS la transizione di 0,2 s avrebbe comunque tagliato la finestra per un istante.
- **«Lancia» non cambiato.** Accendere la carta dal lancio cambierebbe numeri su ogni scheda di Bardo: è una funzione nuova, non questa correzione. Proposta da valutare: un trucchetto di composizione include sempre chi lo lancia, quindi «Lancia» potrebbe accendere la sua carta (con la stessa strada di «+Bonus → Effetti», `activateLibraryEffect`).

## Advisor

Una consultazione: ha fatto controllare nel codice che Inventore e Ranger usino lo stesso velo, precisare le prove della voce 2 e scrivere per intero la ricetta corretta.
