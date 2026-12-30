# SF-L6 flussi UI (B533, B534, B538)

## Esito
Fatto per B533 e B534 (test scritti, mutazione verificata per B533); B538 analizzato, **nessuna modifica** (comportamento voluto, vedi sotto).
Branch `lavoro/sf-ui` (da `lavoro/strumenti-test` 3163d3c69). Commit: `9b426245f` (B533), `fa89cf19e` (B534) + commit di rifinitura dei tipi del test e di questo report (ultimo commit del branch). Nessun push.

## File e comportamento

### B533: focus nel selettore aperto da una card del planner
- Causa: la riga del planner (`LevelSidebar`: `role="button"`, Invio/Spazio) apre il modale ma nessuno spostava il focus. Molti selettori hanno `autoFocus` sul campo di ricerca (disattivato su touch), ma non tutti i modali ne hanno uno. Il ritorno alla card con Esc **esisteva gia'** (`useEscapeToClose`: `restoreFocusAfterClose`).
- Fix generale (non per singolo modale) in [useEscapeToClose.ts](../../src/hooks/useEscapeToClose.ts): `focusIntoOverlay(overlay, doc, focusFields)` + un `MutationObserver` su `document.body` nel hook globale. Un nuovo `.modal-overlay` riceve il focus (timeout 0, dopo il commit di React, cosi' un `autoFocus` proprio vince): prima il campo ricerca/testo, poi il primo controllo che non e' la «x», poi la «x». Non fa nulla se il focus e' gia' dentro, per i veli `data-focus-transient` (GameDataGate) e su touch non porta il focus su un campo (niente tastiera a schermo): in quel caso sceglie il primo pulsante.
- Test: [useEscapeToClose.dom.test.tsx](../../src/hooks/useEscapeToClose.dom.test.tsx) (happy-dom): card con focus → Invio → `document.activeElement` dentro il modale (campo ricerca) → Esc → di nuovo la card; senza campo → primo controllo non-«x»; modale con `autoFocus` proprio non toccato; casi limite di `focusIntoOverlay` (vuoto, velo transitorio, touch). Mutazione: con l'`observe` commentato i due test principali diventano rossi.

### B534: durata di Ascend
- Frase dalla `description` / dati di `effect-ascend.json`: la descrizione dice solo «Your fly speed becomes equal to double your Speed.»; la durata sta in `system.duration` = `{ "value": 5, "unit": "rounds", "expiry": "turn-start" }` (5 round). `EffectDef.duration` la teneva gia' come testo grezzo «5 rounds», ma nessuna UI la leggeva.
- [effectDuration.ts](../../src/utils/effectDuration.ts) `formatEffectDuration` localizza «N <unita'>» (round, minuti, ore, giorni, scontro; singolare/plurale). Unita' presenti nei dati: days, encounter, hours, minutes, rounds. Testo non riconosciuto torna invariato.
- Picker ([EffectLibraryPicker.tsx](../../src/components/desktop/EffectLibraryPicker.tsx)): riga «Durata: 5 round» / «Duration: 5 rounds» sotto il nome nel dettaglio dell'effetto scelto. Carta attiva ([ActiveConditions.tsx](../../src/components/desktop/ActiveConditions.tsx)): stessa riga dopo i numeri dell'effetto (classi gia' esistenti `effect-source`/`effect-library-note`, nessun CSS).
- Chiavi i18n nuove in en/it: `effects.duration` e `effects.duration.{round,rounds,minute,minutes,hour,hours,day,days,encounter}`. Italiano: «round» invariabile (gia' usato da `effects.roundsUnit`), minuti/ore/giorni, «Fino alla fine dello scontro»: termini comuni, nessuna terminologia nuova di gioco.
- Test: [effectDuration.test.ts](../../src/utils/effectDuration.test.ts) (unita', 1 vs N, assente, sconosciuto); [EffectLibraryUi.test.tsx](../../src/components/desktop/EffectLibraryUi.test.tsx) (carta attiva Ascend: «Duration: 5 rounds» / «Durata: 5 round»); [EffectLibraryPickerDuration.dom.test.tsx](../../src/components/desktop/EffectLibraryPickerDuration.dom.test.tsx) (happy-dom: selezione di Ascend nel picker → riga durata in en e it).
- Nota: la durata e' mostrata, non scalata (il `roundsRemaining` dell'effetto resta com'e').

### B538: «Svuota» su un talento generale rimuove tutti i talenti generali — ANALISI, NON MODIFICATO
- Cosa fa: il pulsante «Svuota» del selettore di talenti ([FeatBrowser.tsx](../../src/components/desktop/FeatBrowser.tsx) ~1027) chiama `handleClearSlotFeats` (CharacterSheetPage) → `clearFeatSlotType(character, slotType)` ([featSelection.ts](../../src/utils/featSelection.ts) 402-414): rimuove **tutti** i talenti con quel `slotType` a ogni livello, piu' i bonus che hanno concesso, e riallinea il tracking delle Dedizioni.
- E' voluto: il commento della funzione lo dichiara («Removes every feat stored in slots of `slotType` (all levels)… the "Clear" button of a feat picker»). Il commit `3bb6e20ce` (2026-11-10, PR #63) ha aggiunto la **conferma** apposta per dire il vero ambito (`feats.clearConfirm`: «Clear does not free just this slot: it removes all {count} feats of this type, at every level…»), con elenco dei talenti, livelli e avviso Dedizione; `clearFeatSlotConfirm.ts` + test lo pinnano. Il 2026-11-12 l'utente ha chiesto «avviso di "Svuota" più chiaro» (HANDOFF `2026-11-12-passaggio-coordinatore-custom.md`, B134): ha tenuto l'ambito e chiesto solo un avviso migliore.
- Per togliere UN solo talento esiste gia' il pulsante «Rimuovi» (`canRemoveSelectedFeat` → `handleRemoveFeat`) nello stesso modale.
- **Raccomandazione**: non cambiare l'ambito. Chiudere B538 come «voluto, gia' mitigato dalla conferma» (se l'utente preferisce uno slot solo, e' una decisione di design da prendere: `clearFeatSlotType` dovrebbe ricevere un indice di slot, e i test di `clearFeatSlotConfirm`/`featSelection` cambierebbero). Possibile ritocco a basso costo, solo se lo si vuole: rinominare il pulsante in «Svuota tutti (generali)» invece di «Svuota», per far leggere l'ambito prima del confirm (richiede una decisione sulla terminologia italiana, non fatta qui).

## Comandi eseguiti (con risultato)
- `npx vitest run src/hooks/useEscapeToClose` → 13/13 verdi; mutazione (observer disattivato) → 2 rossi, poi ripristinato.
- `npx vitest run src/utils/effectDuration src/components/desktop/EffectLibraryPickerDuration src/components/desktop/EffectLibraryUi` → verdi (dopo aver corretto la chiave lingua `pf2e-language`).
- `npx tsc -b` pulito (dopo aver corretto il tipo `onActivate` nel test DOM); `npx eslint <file toccati>` pulito.
- `npm run check:delegato -- --base lavoro/strumenti-test --allow …`: vedi il messaggio finale al coordinatore.

## Misure CSS
nessun CSS toccato (classi esistenti riusate).

## Da ricontrollare nel browser
- Planner (livello futuro e corrente), Tab fino a una card «Talento di classe» → Invio: il focus deve stare nel campo di ricerca del selettore; Esc: il focus torna alla card (1440 px).
- Planner su viewport touch/375 px: aprendo un selettore NON deve comparire la tastiera a schermo per il solo effetto di questo fix.
- Effetti → «Aggiungi effetto» → cerca «Ascend»/«Ascendere»: il dettaglio mostra «Durata: 5 round» e dopo l'attivazione la carta mostra la stessa riga (1440 e 375).
- Altri modali che si aprono con focus gia' dentro (Impostazioni, selettore lingue): il focus non deve saltare.

## Non verificato
- Nessun browser e nessun dev server (da brief). Il comportamento su touch reale e il confronto con tutti i modali (~40 `.modal-overlay`) non sono provati: il fix e' generale e si fida del controllo «focus gia' dentro».
- Suite completa non lanciata (solo il coordinatore).

## Correttivo (branch lavoro/sf-ui-2)
- **Modali impilati** ([useEscapeToClose.ts](../../src/hooks/useEscapeToClose.ts)): chiudendo il modale in cima il focus tornava alla card dietro entrambi. Ora l'hook tiene l'ultimo elemento focalizzato per ogni `.modal-overlay` (`WeakMap`) e `openerForTopOverlay` restituisce quello dell'overlay sotto (ripiego: l'opener fuori da ogni overlay). Test DOM «modali impilati» in `useEscapeToClose.dom.test.tsx`: card → Invio → selettore → click sulla voce → dettaglio; Esc → focus sulla voce; Esc → card.
- **Durata effetti** ([effectDuration.ts](../../src/utils/effectDuration.ts)): `0 rounds` → «Fino alla fine del turno» (nuova chiave `effects.duration.endOfTurn`, en+it); valore negativo / `encounter` → chiave esistente «Fino alla fine dello scontro» (tenuto «scontro», termine gia' in uso); unita' `sustained` → `effects.duration.sustained` («Sostenuta»). Test: 0, -1, sostenuta, 5 round (en+it).
- **Limite**: `durationText` in `src/data/effectLibrary.ts` (fuori ambito) scarta ancora i valori < 0 e non emette «sustained», quindi `-1 encounter` e le sostenute non arrivano al formatter finche' non lo si cambia (seguito). Il caso `0 rounds` invece arriva (17 effetti Foundry).
- Comandi: `npx vitest run src/utils/effectDuration src/hooks/useEscapeToClose` → 18/18 verdi. Non verificato che il nuovo test DOM fallisca senza il fix (non provato a rosso).

## Seguito durate (branch lavoro/sf-ui-3)
- **Limite chiuso** ([effectLibrary.ts](../../src/data/effectLibrary.ts) `durationText`, ora esportata): un valore < 0 con unita' `encounter` emette `-1 encounter`; un valore < 0 con `sustained: true` emette `-1 sustained`; `unlimited` semplice resta senza testo (48 effetti); positivi e 0 invariati, comprese le 16 sostenute con massimo `1 minutes` (tenute numeriche: sono «sostenute fino a 1 minuto», non illimitate). `RawEffect.duration` ha ora `sustained?`.
- **Effetti che cambiano testo: 5** (conteggio dal test sulla libreria, 378 voci): 3 encounter (Inspiring Marshal Stance, Steam Knight, Masquerade of Seasons Stance → «Fino alla fine dello scontro») e 2 sostenuti illimitati (Protector's Sphere, Private Workshop (Using for Crafting) → «Sostenuta»). Gli altri 373 restano uguali.
- Test: `src/data/effectLibraryDuration.test.ts` (5 test: `durationText` su tutti i casi, effetto encounter → testo it/en, sostenuto → «Sostenuta», 5 round → «5 round», nessun testo negativo fuori dai due casi). `npx vitest run` su questo file + `effectDuration` + `effectLibraryPickerOrder` → 12/12 verdi.

### Aggiunta alla revisione (stesso branch)
- **a) «incontro»**: `effects.duration.encounter` in it.ts ora «Fino alla fine dell'incontro» (era «scontro»; in it.ts «incontro» e' il termine usato). Aggiornati i test (`effectDuration`, `effectLibraryDuration`). Il glossario lo aggiorna il coordinatore.
- **b) `0 rounds` con expiry**: `durationText` legge `expiry`: `0 rounds` + `turn-start` → `0 turn-start` → nuova chiave `effects.duration.nextTurnStart` («Until the start of your next turn» / «Fino all'inizio del prossimo turno», en+it); turn-end, `null` o assente restano `0 rounds` → «Fino alla fine del turno». `formatEffectDuration`: regex dell'unita' ora `[a-z-]+`, ramo `turn-start`. Nella libreria (378 voci) i `0 rounds` sono 10: 1 turn-start (Bottle the Storm) e 9 turn-end (invariati); gli altri file turn-start citati dal coordinatore (es. effect-divine-rebuttal) non sono tra le voci di `effect-library.json` (non verificato altrove nel dataset). Test: `durationText` (turn-start/turn-end/null/positivo con turn-start invariato), libreria (Bottle the Storm, Agile Feet), formatter en+it.
- **c) useEscapeToClose**: `openerForTopOverlay` — se l'elemento salvato nel modale sotto non esiste piu' ma il modale sotto e' aperto, ripiego sul primo controllo focalizzabile di quell'overlay (non la «x», poi la «x», poi l'opener esterno). Due test DOM (`useEscapeToClose.dom.test.tsx`, harness `StackedManaged`, overlay in cima `data-escape-managed` che gestisce Esc da solo): (1) Esc → focus sulla voce del modale sotto (ramo `restoreFocusIfOverlayClosed`); (2) voce sparita → focus sul primo controllo del modale sotto, non sulla card.
- Comandi: `npx vitest run` su effectLibraryDuration, effectDuration, useEscapeToClose, EffectLibraryPickerDuration, EffectLibraryUi, src/i18n → 12 file / 76 test verdi. Non provato a rosso il test (2) senza il fix; suite completa e browser non provati.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — chiave `pf2e-language` per `LanguageProvider` nei test DOM, setter nativo per l'input controllato, tipo di `onActivate` con argomento (tsc controlla i `.dom.test.tsx`).
- Candidato strumento: i modali si aprono senza che nulla garantisca il focus dentro (B533 era l'ennesimo «ui-flusso»); un test DOM generico che monta ogni `*Modal`/`*Browser` e verifica `activeElement` dentro l'overlay vedrebbe i prossimi.
