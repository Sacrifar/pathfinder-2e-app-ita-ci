# Durate, terzo giro (branch `claude/fix-durate-3`)

## Esito

Fatti i quattro compiti. Base `origin/lavoro/migliorie-6` (10d37c822), PR in bozza verso quel branch.

| Commit | Contenuto |
| --- | --- |
| 1ec14cf25 | punto 1: i PF temporanei di un effetto finiscono con l'effetto |
| 3144b1958 | punto 2: via la lista degli sfruttamenti (codice morto) |
| d3551de07 | punto 3: via tre funzioni di Composizione Persistente che nessuno chiamava |
| d82ab2a4d | punto 4: fixture del chierico con Acquazzone, ricette premute sui componenti |

## File e comportamento

**Punto 1.** Testo: «Most temporary Hit Points last for a limited duration» e «You can have temporary Hit Points from only one source at a time» (Player Core, Temporary Hit Points). Delle 31 voci di libreria che danno PF temporanei, in nessuna i PF sopravvivono all'effetto (Enter Spirit Trance: «When the trance ends, you lose any remaining temporary Hit Points»; le altre valgono «for the duration»).

- `utils/tempHpFromEffect.ts` (nuovo), campo `Character.tempHpFromEffect` (carta, effetto, quanti ne restano): la scheda ricorda da quale carta vengono i PF temporanei. Quando quella carta non c'è più, comunque sia finita (inizio o fine turno, fine combattimento, riposo, X sulla carta, offerta ritirata dall'alleato), si tolgono quelli che restano.
- Se nel frattempo il valore è salito (un'altra fonte, o scritto a mano nella finestra dei PF), la scheda non li attribuisce più all'effetto e non li tocca. Lo stesso per i PF già spesi tutti.
- `effectActivation.ts`, `allyEffects.ts` (`renewAllyTempHp`), `characterRecalculator.ts`, `turnEffects.ts`: registrano la fonte e riconciliano.
- `en.ts`, `it.ts` (`effects.tempHpNote`): «Quando l'effetto finisce o lo togli, se ne va anche quello che ne resta.»
- `docs/MAPPA-APP.md`: riga «PF temporanei di un effetto».

**Punto 2.** La finestra del Taumaturgo mostrava una lista di sfruttamenti che niente scriveva: via la lista, il distintivo sulla linguetta, la sezione «Active Exploitations», le funzioni che la leggevano e il campo `thaumaturgeExploitVulnerability`. Non è una funzione mancante: l'Antitesi Personale si usa già come spunta situazionale (`exploit-vulnerability`), e l'app non tiene lo stato dei nemici.

**Punto 3.** `utils/activeCompositions.ts` e il campo `activeCompositions` erano già usciti nel giro scorso (restano solo `"activeCompositions": []` in salvataggi di prova, ignorati). Era morto, e tolto, in `lingeringComposition.ts`: `shouldHaveLingeringCompositionFocusSpell`, `getLingeringCompositionSpellId`, `addLingeringCompositionFocusSpell` (l'incantesimo lo dà `devotionSpellSources.ts`).

**Punto 4.** `qaFixturesDurate.ts` e `scripts/qa/fixtures/DUR1-chierico-acquazzone-L9.json`: chierico di 9°, Gozreh, dominio Acqua, Dominio Avanzato. Il 12 viene dalla description di Downpour: «gain fire resistance 10», «Heightened (+1) The fire resistance increases by 2» (rango 4 → 10, rango 5 → 12). `strikeDamage.json`: solo la voce nuova (38 righe aggiunte). `qaDurateRicette.dom.test.tsx`: le quattro ricette (Acquazzone, PF temporanei, forma col riposo, postura) premute sui componenti veri.

## Comandi eseguiti

- `npm run generate:pf2e-data`: una volta, a inizio lavoro.
- `npx vitest run <file pertinenti> --poolOptions.forks.maxForks=2`: per ogni punto, verdi.
- File di test dell'area e guardie mirate, giro finale: 93 file, 1761 test, tutti verdi; dopo, `qaDurateRicette.dom.test.tsx` con la quarta ricetta (4 test verdi).
- `qaFixtures`, `recalcIdempotent`, `strikeDamageCaratterizzazione`: verdi.
- Audit che leggono tutte le fixture, con la nuova (`vitest.audit.config.ts`: `k9Stats`, `k9Strikes`, `k9Shield`, `k9Typed`, `k9ParityLib`): 5 file verdi.
- `npx eslint` sui file toccati: 0 errori.
- `test:guardie`, `check:delegato`, `tsc -b`, suite intera: **non eseguiti** (il brief li esclude: la suite completa la fa la CI pubblica).

## Checklist

1. Test rosso prima del fix: sì per il punto 1; n.a. per le rimozioni e per la fixture (non sono correzioni).
2. EN e IT: sì; nessuna chiave nuova, `effects.tempHpNote` aggiornata in tutte e due.
3. Nomi inglesi in italiano: nessun nome nuovo a schermo.
4. Slug e `_id`: n.a., i PF temporanei si legano all'id della carta e dell'effetto di libreria.
5. Livello: n.a., nessuna soglia nuova.
6. Righe inerti: n.a., nessuna riga situazionale nuova.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: la logica è condivisa; ricette a 1440 e 375.
9. Doppia applicazione: sì; una sola fonte per volta, la stessa carta riaccesa non somma.
10. Report e codice: sì.
11. Regola dal manuale: sì (punto 1); il libro è indicato, la pagina no.
12. Advisor: sì.
13. Estensione ad altri oggetti: il punto 1 vale per tutte le carte della libreria e le offerte degli alleati; i PF temporanei della Furia e delle forme hanno già la loro gestione, non toccata.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: accensione a mano, offerta accettata, rinnovo di inizio turno, ricalcolo, turni, riposo, fine combattimento.
16. Collisioni e doppioni: sì; due carte uguali, vale la più nuova.

Altri lettori controllati: `reconcileRageTempHp`, finestra dei PF (`HPManageModal`), `applyTurnStartEffects`, `tickTurnEffects`, `endTimedEffectsOnRest`, `removeLibraryEffect`, `reconcileAllyEffects`, `migrateCharacter`.

## Test visti rossi prima del fix

`tempHpFromEffect.test.ts`: 12 rossi su 16 prima del fix (i 4 sulle altre fonti erano già verdi, prove di non regressione):

- «a inizio turno…», «a fine turno…», «allo spegnimento a mano…», «col riposo lungo…», «a fine combattimento…», «quando l'alleato ritira l'offerta»
- «di un secondo effetto più alto…», «una trance rinnovata…», «due carte uguali…», «salvata e ricaricata…», i due dell'aura del Legno

Test cambiati o tolti perché si aspettavano la vecchia regola o leggevano il codice tolto:

| File | Prima | Ora |
| --- | --- | --- |
| `activeEffects.test.ts` | spegnendo l'effetto restavano 4 PF temporanei | 0 |
| `turnEffects.test.ts` | «an exploited vulnerability has no round duration» | tolto (il campo non c'è più) |
| `__reference__/thaumaturgeExtras.test.ts` | asserzione su `getExploitVulnerabilityState` | tolta |

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano (la frase della ricetta 4 anche in inglese). Tutte e quattro sono già premute sui componenti in `qaDurateRicette.dom.test.tsx`.

1. `DUR1-chierico-acquazzone-L9` → «+Bonus» → linguetta «Effetti» → cercare «Acquazzone» e sceglierlo: «Rango dell'incantesimo» parte da **Rango 5**, l'anteprima dice «Resistenza: Fuoco 12». «Attiva»: la carta dice «rango 5», «Resistenza: Fuoco 12», «1 minuto rimasto».
2. `Q16-druido-forme-ordini-L12` → linguetta «Forma» → «Presa da: Forma Selvaggia» → attivare: «Rango 6 · Durata: 10 round (1 min) · Forma Selvaggia». Poi «Riposo» → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)»: la forma non è più attiva.
3. `Q08-cinetista-body-of-air-L14` → linguetta «Impulsi» → sulla carta «Ascesa Ciclonica» premere «Attiva effetto»: il tasto diventa «Disattiva effetto» e la carta dell'effetto dice «10 minuti rimasti» (sono i 100 round: nel report del giro scorso c'era scritto «100 round», ma a schermo sono minuti).
4. `DUR1-chierico-acquazzone-L9` → «+Bonus» → «Effetti» → «Richiamo degli Eroi»: l'anteprima dice «PF temporanei 18» e «I PF temporanei vengono impostati una volta sola, all'attivazione (vale il valore più alto, non si sommano). Quando l'effetto finisce o lo togli, se ne va anche quello che ne resta.» (in inglese: «Temporary HP are set once, when the effect is switched on (the highest value wins, they do not stack). When the effect ends or you remove it, whatever is left of them goes too.»). «Attiva»: 18 PF temporanei. Portarli a 9 dalla finestra dei PF e togliere la carta con la X: vanno a 0. Rifare, scrivendo 40 prima di togliere la carta: resta 40.

## Non verificato

- Nulla nel browser.
- Suite intera, `test:isolated`, `audit:effects` completo, build, `tsc -b`, `test:guardie`.

Limiti noti del punto 1:

- Se dalla finestra dei PF si annulla una spesa e il valore torna sopra quello ricordato, la scheda non li attribuisce più all'effetto (come già per la Furia).
- Aura del Legno ritirata: i PF temporanei se ne vanno subito; il testo li tiene fino all'inizio del tuo turno successivo.
- Effetti senza contatore (Cat Nap, Falsa Vitalità): la carta resta dopo il riposo lungo, e con lei i PF temporanei, finché non si toglie.
- Trasformazione in Drago sommata sopra un effetto (senza Furia): l'effetto perde il legame e spegnendolo non toglie nulla.
- I PF temporanei che non vengono dalla libreria degli effetti (oggetti, talenti) non sono cambiati.

## Visto di passaggio (non toccato)

- `styles/thaumaturge-modal.css` ha regole della lista tolta, alcune senza ambito (`.creature-name`, `.detail-item`): toglierle chiede le misure nel browser.
- `thaumaturgeExploitVulnerability.ts`: `hasIntensifyVulnerability`, `getIntensifyVulnerabilityBonus` e le `canUse*` non hanno chiamanti.
- Catena dei mutageni senza chi la scrive (già nel giro scorso).

## Decisioni (scelta consigliata, senza fermarsi)

- Punto 1: i PF temporanei si tolgono comunque finisca l'effetto, anche a mano (il report `fix-contatori-durate.md` segnalava «a mano o col contatore»).
- Punto 1: a parità di valore da un'altra fonte resta la fonte di prima; a parità dallo stesso effetto vale la carta più nuova.
- Punto 2: codice morto, tolto.

## Lezione nuova / Candidato

Nessuna.

## Advisor

Due consultazioni. Prima del punto 1: un solo punto di riconciliazione nel ricalcolo, la fonte registrata fuori dalla carta, riconciliare prima di confrontare all'accensione, provare le ricette sui componenti. A lavoro fatto: quarta ricetta premuta sul componente con testi e numeri veri (anche in inglese), ricerca dei nomi tolti in tutto `src`, audit che leggono tutte le fixture, description di Downpour nel report.
