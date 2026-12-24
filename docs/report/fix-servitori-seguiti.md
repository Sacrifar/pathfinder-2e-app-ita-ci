# Seguiti dei tirapiedi: tasti dei round e doppione dell'evocazione

## Esito

1. **Tasti dei round: non c'era il difetto, nessuna modifica.** La segnalazione in «Visto di passaggio» della PR #749 era mia ed era sbagliata.
2. **Doppione dell'evocazione: non esiste un legame affidabile** fra il mostro aggiunto dal GM e l'evocazione del PG, quindi **lo dice il GM**: «Nascondi (è già tra i mostri)» sulla riga sotto il PG, annullabile. Fatto.

## File cambiati e comportamento

Solo il GM di una sessione col GM, nei tre tracciati (tabella di `/gm/monsters` e `/gm/session`, pannello della scheda, linguetta Iniziativa del telefono):

- sotto il PG, ogni riga di evocazione, compagno, famiglio e costrutto ha «Nascondi (è già tra i mostri)» (EN «Hide (already among monsters)»);
- la riga sparisce e sotto il PG compare «Mostra nascosti (1)» (EN «Show hidden (1)»), che le riporta tutte per quel PG;
- «Svuota iniziativa» le rimostra (i mostri che le doppiavano spariscono con lo scontro);
- **il giocatore non vede nessuna differenza**: tutte le righe, nessun tasto;
- niente tasto sugli incantesimi spirituali (non sono creature) né sulla riga «+N».

Lo stato è `hiddenMinions` sul documento della sessione, con chiavi `<uid>:<kind>:<id>` (`minionKey`), scritto con `arrayUnion` / `arrayRemove`.

| file | cosa |
|---|---|
| `utils/sessionMinionsRead.ts` | `minionKey`, tipo `MinionHiding` |
| `utils/gmMinionHiding.ts` (nuovo) | quando c'è il comando: solo GM, mai senza GM |
| `services/gmSession.ts` | campo `Session.hiddenMinions`, `setSessionMinionsHidden`, pulizia in `clearSessionInitiative` |
| `components/desktop/InitiativeMinions.tsx` | filtro, i due tasti |
| `SessionPanel.tsx`, `GMSessionManager.tsx`, `SheetInitiativePanel.tsx`, `mobile/MobileInitiativePanel.tsx` | collegamento; nel pannello della scheda l'avviso «errore di sessione» vale anche per questo comando |
| `styles/initiative-minions.css` | stile del tasto, 44×44 al telefono e al tocco |
| `i18n/it.ts`, `i18n/en.ts` | `gm.minion.hide`, `gm.minion.showHidden` |
| `i18n/condizioniMaiuscoleUi.test.ts` | «nascosti» di «Mostra nascosti» nella lista chiusa del senso comune |

### Regole Firestore: non toccate

L'aggiornamento del GM (`firestore.rules`, riga 42) non elenca i campi: `hiddenMinions` è già ammesso. Le sessioni **senza GM** hanno invece un elenco chiuso (riga 44) che non lo contiene: lì il comando non c'è, e «Svuota iniziativa» non scrive il campo (altrimenti la regola rifiuterebbe tutto lo svuotamento).

## Perché non si riconosce da soli

**Cosa salva un mostro del GM** (`InitiativeEntry`, `gmSessionLogic.ts:7`): `id`, `name`, `total`, `dex`, `order`, `monsterId?`, `hp?`, `ac?`, `conditions?`, `isNpc?` e campi di vista. Nessun campo dice di chi è o da quale evocazione viene.

| come il GM lo aggiunge | cosa resta |
|---|---|
| nome scritto a mano (`addSessionMonster`) | solo nome e iniziativa: nessun `monsterId` |
| dal bestiario (`addSessionMonsterCopies`, `addSessionMonsterBatch`) | nome nella lingua del GM, `monsterId`, PF, CA |

Il giocatore pubblica l'uuid del pet (che il GM non ha) e il nome inglese. Confrontare creatura o nome nasconderebbe la riga sbagliata quando un nemico è la stessa creatura o due PG la evocano.

## Tasti dei round (`.duration-control button`)

La scheda del telefono sta dentro `.mobile-sheet-host`, e `mobile-character-sheet.css` dà a tutti i suoi pulsanti `min-width: 44px; min-height: 44px`: i `width/height: 20px` di `desktop.css` perdono. Misurato nel browser (porta 5196, 375×812, `/sheet/:id` con `D-strega-famiglio-L5`, inserendo nella scheda un `.duration-control` come quello delle carte): 44×44.

## Comandi eseguiti (con risultato)

- `npx vitest run` su `src/i18n`, `InitiativeMinions*`, `initiativeMinionsTouch`, `gmSession*`, `SheetInitiativePanel*`, `MobileInitiativePanel*`, `SessionPanel*`, `GMSessionManager*`, `GMSessionPage*`, `sessionMinions*`, dopo l'unione di `lavoro/migliorie-6`: 57 file, 546 test verdi.
- Poi aggiunti 3 test (`gmSession.test.ts`, `gmMinionHiding.test.ts`): i due file, 85 test verdi.
- `gmSessionRemoved` e `gmSessionCoinGifts` con `vitest.isolated.config.ts`: 11 test verdi.
- `npx tsc -b`: pulito. ESLint: 0 errori.
- test:guardie, suite, audit, build: non lanciati (li fa la CI).
- Unito `origin/lavoro/migliorie-6` (fino a `57cf9f6e9`), senza conflitti.

## Checklist

1-9, 11, 13-16: n.a. (nessun dato di gioco, regola o effetto toccato).
10. Il report dice quello che fa il codice: sì.
12. Advisor: a lavoro chiuso.

## Test visti rossi prima del fix

- `InitiativeMinionsHide.dom.test.tsx`: GM nei tre tracciati (tasto, chiave salvata, riga nascosta, «Mostra») e giocatore senza differenze.
- `gmSession.test.ts`: «Svuota iniziativa» rimostra le righe, in gmless non scrive il campo; `setSessionMinionsHidden` scrive `arrayUnion` / `arrayRemove` con `updatedAt` (visto rosso togliendo `updatedAt`).
- `gmMinionHiding.test.ts`: niente comando senza GM o per un giocatore (visto rosso togliendo il controllo `gmless`).
- `initiativeMinionsTouch.css.test.ts`: tasto 44×44.

## Da ricontrollare nel browser

Con login (GM sulla 5181, giocatore sulla 5182), 1440 e 375, IT ed EN.

1. **Tabella del GM.** Il giocatore entra con `AR1-guerriero-cavalcatura-apocalisse-L16` (due compagni). Il GM apre `/gm/monsters`, tracciato della sessione: sotto il PG due righe, ognuna con «Nascondi (è già tra i mostri)». Toccarne una: la riga sparisce, resta l'altra, compare «Mostra nascosti (1)». Ricaricare la pagina: resta nascosta. A 375 i due tasti sono alti almeno 44 px e la riga non esce dallo schermo.
2. **Giocatore, stesso momento** (pannello della scheda a 1440, linguetta Iniziativa a 375): due righe, nessun tasto.
3. **GM negli altri due posti** (GM che apre una sua scheda: pannello a 1440, linguetta a 375): la riga nascosta non c'è; «Mostra nascosti (1)» la riporta ovunque.
4. **Doppione vero.** Il giocatore evoca una creatura, il GM la aggiunge anche fra i mostri e tocca «Nascondi» sotto il PG: resta la sola riga fra i mostri, con PF e turno.
5. **«Svuota iniziativa»** con una riga nascosta: dopo lo svuotamento il compagno ricompare sotto il PG col suo tasto.
6. **Guardiano Spirituale** acceso sul giocatore: la sua riga non ha il tasto.
7. **Senza GM** (`/gm/session`, sessione senza GM): nessun tasto, e «Svuota iniziativa» funziona senza errori.
8. **Senza login, 375.** Una carta a round (per esempio una composizione prolungata del Bardo): i «−/+» dei round sono alti almeno 44 px.

## Non verificato

- Nessuna scrittura vera su Firestore: servizio e regole letti e provati con mock.
- Aspetto del tasto nel browser (1440 e 375): solo il test sul CSS.
- La misura dei tasti dei round è su un elemento inserito nella scheda, non su una carta accesa dal gioco.

## Visto di passaggio

- La regola da 44 px aggiunta nella #749 per i PF del Guardiano serve (`.spirit-hp-control` abbassa `min-width` a 32): resta com'è.

## Decisioni

- «Mostra nascosti (N)» invece di «Mostra N nascosti»: così con 1 non viene «1 nascosti».
- Il comando c'è su evocazioni, compagni, famiglio e costrutto (il GM può aver aggiunto anche il compagno), non sull'incantesimo spirituale.
- Nelle sessioni senza GM non c'è: le regole non ammettono il campo e non le ho modificate.
- «Svuota iniziativa» rimostra le righe nascoste.
- Nessun riconoscimento automatico: non c'è un legame sicuro.
- Ho aggiunto `'gm.minion.showHidden': ['nascosti']` alla lista chiusa della guardia `condizioniMaiuscoleUi.test.ts`: lì «nascosti» sono righe dell'elenco, non la condizione Nascosto.
- Gli id delle righe sono stabili: quelli dei pet e delle evocazioni sono salvati sul personaggio (`generateId`), i compagni dati dalla classe hanno `class-companion-<fonte>`, il costrutto `construct`.
- `InitiativeMinions` ora richiede `ownerId` (conta per il lotto c).

## Lezione nuova

`docs/lezioni/qa-browser-5.md`: un bersaglio piccolo letto in `desktop.css` va misurato a 375 prima di segnalarlo, perché `.mobile-sheet-host button` dà a tutti i pulsanti della scheda un minimo di 44×44.
