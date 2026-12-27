# Fix QA n259: oggetti, materiali e vendita

## Esito

Fatti i sei punti del brief. Branch `claude/fix-qa-n259-oggetti`, base `lavoro/migliorie-6` (`e01c5dd1e`).

## File e comportamento

1. **Livello nel dettaglio** (`utils/sellItems.ts` `getItemLevel`, `utils/materialCost.ts` `getMaterialItemLevel`, `GearPanel.tsx`): per armi, armature e scudi il livello è il più alto tra base, grado del materiale e rune oltre quelle incorporate. Il campo «Livello dell'oggetto» delle opzioni dell'arma, che finora non aveva lettori, se compilato vince. La rarità resta quella di base (Foundry alza anche quella: non richiesto).
2. **Prezzi dell'arma Grande** (`WeaponOptionsModal.tsx`, `CustomMaterialGradePicker.tsx`): tendina del materiale e del grado passano da `getMaterialItemPrice` con il ×2 della spunta viva. Il sovrapprezzo dei materiali di casa non raddoppia, come nella vendita.
3. **«Grande» nel nome** (`utils/weaponName.ts`): «Spada Lunga Grande +2 (Colpo Potente)». In inglese ho tenuto l'ordine dell'app e del GM Core: **«+2 Striking Large Longsword»**, non «Large Longsword +2 (Striking)» del brief (confermato dal coordinatore: l'esempio inglese del brief era sbagliato). Vale anche per la carta del Colpo, il titolo delle opzioni, zaino, dettaglio e stampa.
4. **Rune di proprietà dello scudo** (`ShieldOptionsModal.tsx`): tolta la sezione con ricerca ed elenco; una runa salvata in passato resta in un riquadro a sinistra, solo da togliere. «Personalizzazione avanzata» passa nella colonna destra.
5. **«+ Aggiungi» della vendita** (`styles/desktop.css`): il pulsante non si restringe e non va a capo.
6. **Salvataggio senza grado** (`weaponName.ts` `namedMaterialGrade`, `armorName.ts`, `shieldName.ts`): il nome segue il grado a cui l'oggetto è valutato («di grado basso»; l'adamantio non ha il basso, resta senza suffisso). Per i materiali di casa vale lo stesso grado del prezzo.

Fixture nuova: `scripts/qa/fixtures/N259-guerriero-materiale-senza-grado-L8.json` (specifica in `qaFixturesO3S3.ts`). `MAPPA-APP.md` §2.8 aggiornata.

## Regole usate

- GM Core, «Runes» (txt riga 12739): lo scudo non può avere rune di proprietà, solo la runa di rinforzo.
- GM Core, stesso paragrafo (riga 12741): il livello di un oggetto con rune è il più alto tra oggetto base e rune; esempio: mazza +1 Colpo Potente (4°) con runa del gelo (8°) = 8°.
- GM Core, tabelle dei materiali preziosi (pp. 228, 233, 240, già in `materialPrices.ts`): il livello viene dal grado.
- Foundry `computeLevelRarityPrice`: `max(rune, materiale, base)`.

Casi limite coperti da test: nessun materiale né rune, grado alto, salvataggio senza grado, oggetto specifico con rune incorporate, livello scritto dal giocatore, oggetto che non è arma/armatura/scudo.

Altri lettori controllati: `getInventoryItemName` (zaino, dettaglio, stampa, blocco statistiche, tendine, Esemplare, Inventore), carta del Colpo (`strikeData.ts`), `WeaponsPanel` (nome salvato), `getItemUnitPriceGp` e vendita.

## Comandi eseguiti

- 83 file di test dell'area (nomi, finestre opzioni, zaino, vendita, Grande), `maxForks=2`: 972 passati, 1 rosso atteso (`shieldName.test.ts`, materiale senza grado), riscritto sulla decisione del punto 6 e poi verde (15/15).
- `tabelleMano.audit.test.ts` e `k9Names.audit.test.ts` (config audit): 33/33.
- `qaFixtures.test.ts`: 2348 passati, 30 saltati.
- `k9Shield`, `testoItLib` (config audit): 72/72; `k9Invariants` da solo: 19/19.
- `testoIt.audit` e `testoItEn.audit`: **non conclusi** (il worker di vitest va in timeout `onTaskUpdate`, 8 errori, nessun test rosso): li copre il giro completo del coordinatore.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (`tsc -b` 0 errori, eslint 0 problemi).
- `scripts/qa` e `lingua-layout-noti.json`: nessun flusso dipende dalle rune dello scudo o dal pulsante; la schermata `scudo-opzioni` di `lingua-layout-schermate.mjs` resta valida, con il nuovo contenuto.
- test:guardie: VERDE in 504 s (config principale 75 file, 4380 passati e 30 saltati; audit 12 file, 160; isolata 2 file, 7), sullo stato `b1468bb15` con `origin/lavoro/migliorie-6` a `e01c5dd1e` (già unita).

## Checklist

1. Test rosso prima del fix: sì (12 su 14 nuovi rossi).
2. Stringhe EN e IT: sì (nomi provati nelle due lingue; nessuna chiave nuova).
3. Nomi inglesi nell'interfaccia italiana: no, nessuno introdotto.
4. Slug e `_id`: n.a. (si cerca per id dell'oggetto).
5. Livello: sì per il livello dell'oggetto; n.a. per il livello del personaggio.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, il livello è solo letto; il nome salvato era già calcolato da `WeaponsPanel` e ora contiene anche «Grande».
8. Desktop e mobile: stesso `GearPanel` e stesse finestre; da provare a 1440 e 375.
9. Doppia applicazione: sì, il ×2 è uno solo (`getMaterialItemPrice`).
10. Report come il codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (83 file).
15. Tutte le strade del dato: sì (lettori sopra).
16. Collisioni e doppioni: sì; unico caso «Grande Clava Grande» (sotto).

## Test visti rossi prima del fix

- `src/utils/qaN259Items.test.ts` › nome «Grande» (3), grado senza salvataggio (arma, armatura, scudo), livello (4).
- `src/components/desktop/qaN259Items.dom.test.tsx` › «Livello 4», riga e titolo «Grande», prezzo 88, niente sezione di rune dello scudo.
- Verdi già prima (proteggono il comportamento): adamantio senza suffisso, runa salvata rimovibile.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola in `desktop.css` accanto a `.gear-sell-add select`, perché lì stanno le regole della vendita; rimedio della §2 per `.mobile-sheet-host * { min-width: 0 }`.
- Elementi toccati: `.gear-sell-add button` (Inventario → Vendita).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.gear-sell-add button` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser

Fixture **O3** = `O3S3-guerriero-rune-armatura-scudo-L8`; **N259** = `N259-guerriero-materiale-senza-grado-L8`. Larghezze 1440 e 375.

1. O3. Armi → «+ Aggiungi arma» → Spada Lunga → Opzioni arma → Materiale «Ferro Freddo», grado basso → Colpo Potente → «Compra» → «Riponi». Equipaggiamento → clic sulla spada: «Comune • Livello 4».
2. O3. «+ Aggiungi arma» → Spada Lunga → Opzioni arma, spunta «Arma grande»: tendina «Ferro Freddo (Liv. 2, 88 mo)» (se il personaggio fosse di livello 10+ partirebbe dallo standard); scegli Ferro Freddo: al livello 8 il grado parte da Basso, «Grado basso (Liv. 2, 88 mo)», titolo «Spada Lunga Grande (Ferro Freddo di grado basso) - …».
3. Continuando dalla riga 2: Potenza +2, Colpo Potente, «Salva senza pagare», «Riponi»: zaino, titolo del dettaglio e stampa (`/sheet/:id/print`) «Spada Lunga Grande +2 (Colpo Potente, Ferro Freddo di grado basso)»; lo stesso nome sulla carta in Armi se, prima di «Riponi», la si guarda impugnata; in inglese «+2 Striking Cold Iron (Low Grade) Large Longsword».
4. O3. Difesa → opzioni dello Scudo d'Acciaio: a sinistra «Rune di proprietà» con la sola «Animata» (salvata in passato) e la X; clic sulla X: il riquadro sparisce, nessun elenco né ricerca; «Salva senza pagare», riapri: nessuna sezione. A destra «Personalizzazione avanzata».
5. O3, 375. Equipaggiamento → «Vendita»: «+ Aggiungi» su una riga.
6. N259. Equipaggiamento: «Spada Lunga (Ferro Freddo di grado basso)»; dettaglio «Comune • Livello 2», «Prezzo: 44 mo».

## Non verificato

- Niente browser né dev server (non richiesti dal brief): aspetto della finestra dello scudo e del pulsante della vendita.
- `tsc -b` completo, lint completo, suite e build: al coordinatore.
- «Grande Clava» e «Grande Piccone» Grandi diventano «Grande Clava Grande» / «Grande Piccone Grande»: il coordinatore conferma di lasciarlo (corretto e non si confonde).
- La ricetta dell'ondata 3 che toglieva la runa dello scudo anche da casella e da carta ora ha solo la X.

## Advisor

2 consultazioni: la prima prima del codice (runa salvata dello scudo da conservare, spunta «Arma grande» viva, nome nelle tre utilità); la seconda a lavoro committato (controllo degli script QA e degli audit collegati, pagina del manuale non verificata tolta).
