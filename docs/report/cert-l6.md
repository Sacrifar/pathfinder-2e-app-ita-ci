# L6 — Sessione del banco di certificazione

L’[ultimo correttivo della #802](#pr-802--scelte-dipendenti-di-kreighton-e-della-dedizione-dellanimista) chiude i tre rilievi su A2 e R6 e conferma i risultati del seme 1.

## Seme 1 dopo la #801

Su `claude/cert-l6` alla base `4fd921d84`, **0 rifiuti cambiati** rispetto alla tabella dopo la #804. Con il registro vuoto la prova del seme 1 è risultata rossa (418,02 s). Coincidono tutti i 16 primi rifiuti per personaggio, livello, talento, casella e variante. Completano il 20° con riapertura **39 su 55** (25 Ladri e 14 Bardi). Il Ladro 25 si ferma durante il 20°.

Registrate **16 eccezioni** in `eccezioni.json` (Secret Speech 6, Pet 6, Quah Bond 4) e portato `NUMERO_VOCI` a 16. Le tre prove positive di `sessione.cert.test.ts` verificano su ciascun copione la richiesta, la frase della descrizione e l'assenza di caselle sul talento acquisito. I percorsi oltre il primo rifiuto restano da verificare dopo la PR «bug del banco 3». Nessuna modifica all'app.

Altri lettori controllati: `getFeatPlanChoices`, `caricaEccezioni`, `confrontaEccezioni` e `provaMancante`. Con `vitest.cert.config.ts` la sessione supera **65/65** prove in 436,85 s, senza rifiuti non dichiarati né voci superate.

Con la configurazione ordinaria passano registro (165), cicli di importazione (8), piano (171) e fixture QA (3.479, altre 32 saltate) in 75,12 s. Verdi `npx tsc -b --noEmit` e `git diff --check`. ESLint senza errori sui due TypeScript, con due avvisi per JSON e Markdown privi di configurazione. Vitest sempre con al massimo due fork. Nessuna apertura di PR, quindi `test:guardie` non eseguito. Omesso `check:delegato` perché imposta tre fork in `scripts/check-delegato.mjs:202`.

## Riallineamento L6 dopo la #804

Base `58b785f4e`, branch `claude/cert-l6`. Il file di verifica allegato conferma i quattro rilievi chiusi nella revisione precedente. Le sezioni successive al riallineamento documentano i giri storici.

**Esito parziale.** Al 20° con riapertura arrivano **39 su 55** (25 Ladri su 35, 14 Bardi su 20), 24 in più. Superate tutte le 40 voci precedenti, 26 del Ladro e 14 del Bardo. Rimosse da `eccezioni.json` e abbassato `NUMERO_VOCI` a 0 in `eccezioni.test.ts`. I 16 rifiuti nuovi restano visibili nel test del seme 1, fuori dal registro. Nessuna modifica dell'app.

### Test visti rossi prima del fix

Riprodotti 11 rossi su 61 in `sessione.cert.test.ts` (76,00 s). Il primo controllo della chiave su rogue-06 aspettava Des fissa. La #804 offre ora Des e l'alternativa del racket. Il copione del Truffatore deve inoltre soddisfare i requisiti della Dedizione quando la chiede a `getEldritchArchetypeOptions`. In `azioni.ts` gli aumenti iniziali partono da Des e la chiave mentale, se prevista, si sceglie dopo la concessione.

La classificazione riguarda lo scopo di ciascuna prova. Dove il copione si fermava prima dell'asserzione, ho distinto il problema di preparazione dall'attesa finale. Dopo il solo riordino e la correzione della prova della chiave, sono passate 5 prove mirate su 7. Le due rimanenti hanno raggiunto il selettore dell'Animista e il libro.

| Prova inizialmente rossa | Classe | Riscontro |
|---|---|---|
| Chiave per racket e archetipo | a | La #804 corregge la lista statica del Ladro. Controllo Des proposta, alternativa presente e valore scelto dopo Applica. |
| Due abilità di Kreighton | a | La #804 aggiunge le due caselle che la prova pretendeva assenti. Il banco rilegge l'offerta dopo la prima risposta e compila la specialità se una delle due è Conoscenza. |
| Apparizione di Animist Dedication, rogue-07 | a | Dopo aver anticipato gli aumenti, il vecchio confronto con la lista vuota falliva su `apparition`. La #804 separa il legame dalla sintonia giornaliera, lasciata spenta dal copione. |
| Formule visibili e selezionabili | a | La #804 elimina il taglio alle prime 50. La prova passa dalle vecchie disponibilità 0, 0 e 2 a quattro ID distinti e compatibili per ognuna delle tre fonti, anche oltre pagina 1. |
| Terza formula di rogue-22 | a | Il limite delle 50 generava il rifiuto reale. Ora la prova simula il rifiuto alla terza conferma dopo due riuscite e controlla memoria e salvataggio. |
| R1, sovrascrittura dell'addestramento di rogue-10 | b | Mancava Car al momento di richiedere Bard Dedication. Resta obbligatoria la risposta precedente. |
| R3, sostituzione errata di rogue-10 | b | Stessa causa. Resta il guasto concorde in mappa e array. |
| Due addestramenti sostitutivi di rogue-10 | b | Stessa causa. Restano obbligatori due addestramenti distinti ed effettivi. |
| Nessuna sostituzione per rogue-09 | b | Stessa causa. Senza sovrapposizione il copione non assegna sostituzioni. |
| Lingua dopo il rifiuto di una formula | b | Il vecchio lettore del DOM falliva prima del rifiuto simulato. Ora il libro senza opzioni genera il rifiuto e la chiave di lingua resta assente. |
| Seme 1 e registro | b | L'interpretazione del nuovo DOM del libro interrompeva l'intera prova su una riga senza nome. La sessione usa gli ID delle pagine esposte dall'app. |

**Classificazione delle 11 prove iniziali** — 5 attese obsolete (a), 6 disallineamenti del banco (b), 0 regressioni della #804 (c). Il test del seme 1, inizialmente bloccato dal DOM, ora termina e segnala i tre difetti descritti sotto.

### File e comportamento

`sessione.ts` usa `hasCraftingTab`, `getFormulaBookPage` e `confirmFormulaBookChoice`. Il banco scorre le pagine fino alla variante richiesta o alla fine dell'offerta e riparte dal libro aggiornato per ogni formula. Rimane il percorso dedicato per Alchemical Crafting. Eliminato il montaggio di CraftingPanel e chiuso il rilievo 16. Le risposte di Kreighton e dell'Animista passano da `getFeatPlanChoices` e dalla funzione `select` di ogni casella. La prova del Ladro con Bard Dedication usa il copione originale anche per la chiave.

Altri lettori controllati: `RogueModal`, `getBoostSources`, `toggleBoostSource`, `chooseEldritchArchetype`, `CraftingPanel`, `setFeatPlanChoice`, `crossoverPicks`, `getDedicationApparition`, `campiSalvati` e `prepareStoredCharacter`. Le fonti di gioco sono nelle sezioni storiche e nel [rapporto della #804](bug-banco-2.md). Per l'ordine del Truffatore vale «you must meet its other prerequisites» in `class-features/eldritch-trickster.json`.

### Nuovi primi rifiuti del seme 1

Il primo giro completo dopo il riallineamento ha dato 60/61 verdi in 393,31 s. Il confronto con le 40 voci originarie ha segnalato tutti e 40 gli ID come superati e i 16 rifiuti sotto come nuovi. Il piano contiene le tre richieste in `scelteTesto.ts:64–71`. Le schede hanno acquisito il talento e si fermano quando `sessione.ts:557–558` cerca la casella sulla sua copia. Il confronto in `sessione.cert.test.ts:935–955` continua a visitare entrambe le classi e mostra anche i dettagli dei rifiuti nuovi.

| Fonte e casella | Ladri, livello e variante | Bardi, livello e variante |
|---|---|---|
| Secret Speech, `testo:altro` | 09 L14 v0, 10 L3 v1, 25 L20 v2, 34 L5 v3 | 13 L16 v0, 14 L3 v1 |
| Pet, `testo:altro:tipo` | 11 L5 v0, 12 L3 v1, 27 L11 v2, 35 L15 v3 | 15 L7 v0, 16 L5 v1 |
| Quah Bond, `testo:abilita` | 22 L17 v2, 29 L17 v3 | 09 L17 v0, 10 L9 v1 |

Sono tre lacune dell'offerta dell'app emerse dopo il superamento dei blocchi precedenti. Nessuna delle tre scelte rientra nelle quattro correzioni della #804. I percorsi di seguito sono relativi a `src/data/pf2e/feats/`. Il piano dell'app combina le scelte lette dai dati e le aggiunte dedicate in `src/utils/featPlanChoices.ts:283–301`.

- **Secret Speech** — `skill/level-1/secret-speech.json:15`, «Choose a secret society». Ogni copia richiede una società diversa. Nessuna regola strutturata nel JSON. Fonte *Pathfinder #147, Tomorrow Must Burn*, testo non trovato nei manuali locali.
- **Pet** — `general/level-1/pet.json:15`, «a Tiny animal of a type you choose» (*Player Core* p. 259). La linguetta può aprirsi ma la finestra offre famiglio, compagno animale ed eidolon (`PetAddModal.tsx:102` e seguenti, `PetsPanel.tsx:243–263`, `types/character.ts:784`). Nessuno rappresenta l'animale del talento. Il rifiuto sul tipo precede la variante acquatica e le due capacità.
- **Quah Bond** — `ancestry/human/level-1/quah-bond.json:15`, «the skill listed for your quah» (*Lost Omens Character Guide* p. 12). Occorre l'abilità della quah o un'altra se già addestrati. Il JSON concede Assurance, che deve usare la stessa abilità. La scelta sulla copia di Quah Bond manca prima di arrivare alla verifica del vincolo con Assurance.

### Verifiche dopo la #804

Tutti i comandi Vitest sono stati eseguiti in sequenza con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts src/certificazione/eccezioni.test.ts --silent` comprende solo la sessione perché il filtro del progetto ammette esclusivamente `*.cert.test.ts(x)`. Risultato finale **61/62** in 430,94 s. Il seme 1 impiega 370,52 s. Unico rosso il confronto con il registro, con 10 nuovi rifiuti del Ladro, 6 del Bardo e 0 voci superate. Confermata l'offerta vuota in tutti i 16 casi. I risultati positivi richiedono anche la riapertura, quindi rogue-25, fermo durante il 20°, resta escluso.
- Ripetute anche le sette prove di Kreighton e degli addestramenti del Bardo, 7/7 in 32,01 s. La prova in più sulla specialità di Conoscenza di rogue-04 è stata aggiunta dopo il primo giro completo.
- `npx vitest run src/certificazione/eccezioni.test.ts src/utils/importCycles.test.ts src/certificazione/banco/piano.test.ts src/utils/qaFixtures.test.ts --silent` con configurazione ordinaria, 3.823 verdi e 32 saltati in 74,86 s. Registro 165/165, cicli 8/8, piano 171/171 e fixture QA 3.479 verdi con 32 saltate.
- `npx tsc -b --noEmit`, `npx eslint` sui quattro file TypeScript modificati e `git diff --check` superati.

### Checklist dopo la #804

1. **Rossi** — Sì per le 11 prove iniziali. La prova aggiuntiva sulla specialità è nata dopo il fix.
2. **Stringhe bilingui** — N.a. Solo diagnostica interna.
3. **Interfaccia italiana** — N.a. Nessun testo a schermo.
4. **Identificativi** — Sì. Talenti risolti con il loader e formule selezionate per ID.
5. **Livello** — Sì. Aumenti al 1°, progressione e prove esistenti di discesa e risalita.
6. **Pannello situazionale** — N.a. Nessuna modifica.
7. **Inventario** — N.a. Nessun derivato aggiunto.
8. **Desktop e mobile** — N.a. Nessuna modifica visiva.
9. **Doppia applicazione** — Sì. Quattro formule distinte, nessuna scrittura parziale al rifiuto.
10. **Report** — Sì. Confrontati i 40 ID superati e i 16 rifiuti delle due corse.
11. **Manuali** — Nessuna regola di gioco modificata. Fonti e limiti sopra.
12. **Advisor** — Nessuna consultazione, strumento assente.
13. **Altri oggetti** — N.a. Nessuna estensione di regole.
14. **Test dell'area** — Verifiche mirate sopra. Nessuna apertura di PR.
15. **Lettori** — Sì. Offerte, conferme, salvataggio e riapertura.
16. **Collisioni** — Sì. Abilità distinte, duplicati nel libro e terza conferma rifiutata.

### Non verificato dopo la #804

I 16 percorsi restano da verificare oltre il primo rifiuto. Nessun altro seme, browser, suite completa, build, audit, CI o deploy. `test:guardie` non eseguito, con il seme 1 ancora rosso e nessuna PR da aprire. `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` impone tre fork contro il limite di due del brief. Nessun commit, push o cambio di branch.

## Esito storico precedente alla #804

**PR #802, conservazione per dichiarazione** — [Implementazione e verifiche](#pr-802--implementazione-della-conservazione-per-dichiarazione) su `claude/cert-l6`, senza commit. Coperte 11 voci su 11 e 9 casi storici su 9. **426/426 test verdi** nei cinque file richiesti. Raggiungono il 20° con riapertura 15 personaggi su 55, con le stesse 40 eccezioni.

**Aggiornamento dopo la #803** — Il [quinto correttivo](#quinto-correttivo-della-pr-802) conferma **15 su 55** personaggi del seme 1 al 20° con riapertura riuscita. I 40 primi rifiuti restano gli stessi. Le sezioni seguenti documentano anche i giri precedenti.

### Giro iniziale

Parziale sul branch `claude/cert-l6`, senza commit. Tutti i 53 copioni del seme 1 sono stati avviati. Arrivano al 20° e si riaprono **9 Ladri su 35** (01, 02, 13, 15, 17, 19, 24, 26, 31) e **4 Bardi su 18** (01, 02, 03, 06). I 40 primi rifiuti osservati dipendono dall'app. Nessuna regola mancante del piano accertata. Una sessione si ferma al primo rifiuto, perciò le azioni successive di quei 40 personaggi restano da verificare.

## File e comportamento

- `src/certificazione/banco/azioni.ts` produce dati serializzabili ordinati per livello. Ho scelto Human, Versatile Human, Fast Recovery e Sign Bound (Des da The Thrush e Cos libera). Questa combinazione lascia libere le abilità richieste dal piano. L'algoritmo riserva Cos +2 e i minimi della Dedizione, le abilità degli addestramenti futuri e i talenti già programmati. La variante indicizza l'offerta disponibile, a rotazione. Ogni copia ha le proprie caselle. Gli addestramenti richiesti prima di una concessione precedono la scelta e le formule di grado maestro aspettano il grado previsto.
- `src/certificazione/banco/sessione.ts` verifica ogni offerta prima della trasformazione e salva via `commitCharacterUpdate`. Una scelta non disponibile produce `NonOfferta` con personaggio, livello, posto e voce. Gli errori tecnici si propagano. Il posto di classe occupato dalla Dedizione obbligatoria di Avenger si considera soddisfatto solo se fonte e talento coincidono (`src/utils/classArchetypeDedication.ts:132`, `featSlotRows.ts:104`). La sessione usa l'offerta dei trucchetti della Dedizione, riempie il repertorio del Bardo con incantesimi comuni, esclude i rituali e controlla le firme.
- Le formule alchemiche usano le funzioni dedicate. Per le altre, il filtro finale e la conferma sono ancora interni a `CraftingPanel`. La sessione monta il componente reale in un nodo isolato, confronta i nomi con `getCraftingFormulaItems()` e clicca la riga. Servirebbe estrarre quelle due operazioni da `src/components/desktop/CraftingPanel.tsx` per poter togliere il vincolo del DOM. Il livello e la divinità riprendono gli aggiornamenti diretti della scheda.
- `src/certificazione/banco/sessione.cert.test.ts` usa Node per risolvere l'URL del registro, poi attiva e smonta happy-dom con Vitest. Nessuna modifica alla configurazione. Il confronto dei sei racket parte dalla stessa scheda, clicca davvero `RogueModal` (anche Mente e Truffatore Mistico), scarica lo storage, riapre e confronta i due oggetti senza le date di creazione e modifica. Il test negativo richiede Hidden Paragon (20°) al 1° e verifica anche che il salvataggio resti invariato.
- `src/certificazione/eccezioni.json` aggiunge **40** voci `sessione`, una per personaggio, con motivo e titolo di una delle quattro prove positive. Il confronto per classe segnala sia ogni rifiuto nuovo sia ogni voce superata. Una correzione che consenta di proseguire richiede di togliere la vecchia voce e verificare l'eventuale rifiuto successivo.

Altri lettori controllati: `FeatBrowser`, `getFeatSlotRows`, `getFeaturePlanChoices`, `getFeatPlanChoices`, `RogueModal`, `CraftingPanel`, le offerte di abilità, aumenti e incantesimi, il salvataggio e la prima riapertura.

## Voci non offerte

I numeri nella tabella sono i suffissi degli identificativi nel registro. Ogni riga è un difetto dell'app. I percorsi JSON sono relativi a `src/data/pf2e/`. Le citazioni sono dalla `description` del JSON.

| Posto | Personaggi e livello | Prova della richiesta |
|---|---|---|
| Avenger, For | Ladri 06, 35 al 1° | `class-features/avenger.json:14` «You can choose Strength as your key attribute modifier.» |
| Eldritch Trickster, Sag | Ladri 08, 12, 14 al 1° | `class-features/eldritch-trickster.json:14` «You can choose the spellcasting ability score for the multiclass archetype you chose as your key ability score.» |
| Eldritch Trickster, Car | Ladri 10, 18, 21, 23, 25 al 1° | Stessa frase, stessa fonte, con Dedizioni che permettono Car. |
| Eldritch Trickster, Int | Ladri 16, 20, 27, 29 al 1° | Stessa frase, stessa fonte, con Dedizioni che permettono Int. |
| Mastermind, Int | Ladri 30, 32 al 1° | `class-features/mastermind.json:14` «You can choose Intelligence as your key attribute.» |
| Ruffian, For | Ladro 33 al 1° | `class-features/ruffian.json:14` «You can choose Strength as your key attribute.» |
| Scoundrel, Car | Ladro 34 al 1° | `class-features/scoundrel.json:14` «You can choose Charisma as your key attribute.» |
| Animist Dedication, apparizione | Ladro 07 al 1° | `feats/archetype/animist/level-2/animist-dedication.json:15` «Choose a single apparition from those available to the animist.» |
| Kreighton's Cognitive Crossover, due abilità | Ladri 03, 04, 28 e Bardo 05 al 4°, Bardo 04 al 6° | `feats/skill/level-4/kreightons-cognitive-crossover.json:15` «When you gain this feat, choose two of the following skills» |
| Graft Technician, prima formula | Ladro 05 al 3°, Bardi 07 e 08 al 4° | `feats/skill/level-3/graft-technician.json:15` «you gain the formulas for four common grafts of 3rd level or lower.» |
| Tattoo Artist, prima formula | Ladro 09 al 3°, 11 al 2°. Bardi 09 al 10°, 10–12 al 3°, 13–18 al 2° | `feats/skill/level-2/tattoo-artist.json:15` «you gain the formulas for four common magical tattoos of 2nd level or lower.» |
| Magical Crafting, terza formula | Ladro 22 al 7° | `feats/skill/level-2/magical-crafting.json:15` «you gain formulas for four common magic items of 2nd level or lower.» |

### Riscontri e file per il lotto di correzione

1. **Chiave, 18 casi.** `src/utils/boostActions.ts:98–125` passa a `src/utils/classKeyAbility.ts:11–16` soltanto classe e lista statica. `classes/rogue.json:181–184` contiene solo Des. La prova applica prima ogni racket e il relativo archetipo e trova Des come unica chiave. Servono questi due moduli per esporre le alternative. Riscontro in *Player Core* p. 166 e *War of Immortals* p. 58. Per il Truffatore Mistico legacy la fonte disponibile è il JSON.
2. **Kreighton, 5 casi.** `src/utils/featPlanChoices.ts:249–260` restituisce zero caselle sulla voce appena acquisita. La prova verifica il testo e l'assenza delle scelte sulla scheda. Serve supportare qui le due abilità distinte di *Pathfinder Society Guide* p. 119.
3. **Animista, 1 caso.** Stessa assenza in `featPlanChoices.ts:249`, con un catalogo di apparizioni popolato. `src/utils/animistApparitions.ts:770–773` riconosce solo la classe principale o secondaria. Serve una scelta per il legame della Dedizione, distinto dalla preparazione giornaliera (*War of Immortals* p. 56).
4. **Formule, 16 casi.** `src/components/desktop/CraftingPanel.tsx:215,236,239–245,939` limita la lista alle prime 50 formule non possedute. La prova confronta le righe con il catalogo, che contiene almeno quattro opzioni valide per ciascuna fonte. All'apertura sono visibili zero innesti, zero tatuaggi compatibili e due opzioni per Magical Crafting. Anche dopo aver preso le due disponibili non se ne vede una terza. Serve rendere raggiungibile il resto dell'elenco. Riscontri in *Howl of the Wild* p. 97, *Impossible Magic* p. 241 e *Player Core* p. 258.

## Comandi eseguiti

Alla chiusura di L6, con `NUMERO_VOCI` portato a 40 in `src/certificazione/eccezioni.test.ts`, passano **327 test su 327** nei due file rieseguiti.

- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts --poolOptions.forks.maxForks=2` — 165/165 per le eccezioni e 162/162 per il piano in 47,67 s. Il piano segnala che `localStorage` non è disponibile in Node.
- `npx eslint src/certificazione/eccezioni.test.ts` — verde.

Prima dell'aggiornamento del contatore erano passati **352 test su 353** sui cinque file del brief iniziale. Il controllo delegato è conteggiato separatamente.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 7/7 verdi in 85,74 s totali. Le prove impiegano 65,46 s di cui 51,02 s per il seme 1. Il tempo include 40 interruzioni anticipate. Non è una misura del costo di 53 percorsi completi. Nessuna divisione aggiuntiva suggerita rispetto al §2.8 (14–16 s stimati per singola costruzione completa).
- `npx vitest run src/certificazione/banco/piano.test.ts src/certificazione/eccezioni.test.ts src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — **345/346 verdi** in 46,91 s. Verdi piano (162), cicli (8) e letture grezze (11). Per `eccezioni.test.ts` passano 164 test su 165, compresa la verifica delle prove positive delle 40 voci. Dopo aver reso esplicite le due funzioni di pulizia, l'unico rosso rimasto è `eccezioni.json > ha esattamente il numero di voci scritto nel test` (attese 0, presenti 40).
- `npx eslint src/certificazione/banco/azioni.ts src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` — verde.
- `npx tsc -b --noEmit` — verde, 50,53 s.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/certificazione/banco/azioni.ts,src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,src/certificazione/eccezioni.json,docs/report/cert-l6.md"` — rosso in 110,48 s. Area, residui, sezioni, stili, dati, i18n, TypeScript, ESLint e fixture QA verdi. L'unico errore è `No test files found` per `sessione.cert.test.ts`. `scripts/check-delegato-lib.mjs:381` lo raccoglie e `scripts/check-delegato.mjs:191–203` usa la configurazione principale che lo esclude (`vitest.config.ts:17`). È eseguito esplicitamente sopra con la configurazione del banco.
- test:guardie: non eseguito. Nessuna PR prevista nel brief, controlli mirati ancora rossi per il contatore esterno all'area.

## Checklist

1. **Test rosso prima del fix** — Parziale. Visti i rifiuti prima delle correzioni del banco e del registro. Le prove positive sono nuove.
2. **Stringhe nelle due lingue** — N.a. Solo diagnostica del banco.
3. **Inglese nella UI italiana** — N.a. Nessuna UI modificata.
4. **Slug e identificativi Foundry** — Sì per i percorsi attraversati. Si usa il resolver del loader anche sulle concessioni. Nessun nuovo registro di gioco.
5. **Livello** — Sì per salita, soglie e rifiuto al 1°. Discesa e ripristino restano fuori L6.
6. **Pannello situazionale** — N.a. Nessuna riga aggiunta.
7. **Dati calcolati nell'inventario** — N.a. Nessuna regola d'inventario aggiunta.
8. **Desktop e mobile** — N.a. Solo i componenti desktop necessari al banco, nessun cambio di interfaccia.
9. **Doppia applicazione** — Sì per le concessioni. Le scelte dei genitori non spendono un secondo posto e la Dedizione imposta non viene ripresa.
10. **Report e codice** — Sì. Conteggi del giro completo dei copioni e confronto esatto per classe.
11. **Manuali** — Sì per le fonti sopra disponibili. Nessuna nuova regola di gioco implementata.
12. **Advisor** — N.a. Strumento assente.
13. **Estensioni ad altri oggetti** — N.a. Nessuna correzione di oggetti.
14. **Test dell'area** — Verifiche mirate del brief. Nessuna PR.
15. **Lettori del dato** — Sì per offerta, trasformazione e salvataggio. Nessun valore dell'app modificato.
16. **Collisioni e doppioni** — Sì. Prove sullo storage azzerato tra i personaggi e tra le due strade del racket, indici di copia, abilità e talenti riservati.

## Test visti rossi prima del fix

`sessione.cert.test.ts`, costruzione dei personaggi del seme 1, con elenco dei rifiuti confrontato inizialmente con il vuoto. Nel banco ho corretto l'ordine delle scelte delle Dedizioni, il riconoscimento del posto di Avenger, i percorsi dei trucchetti e delle formule, e le scelte libere che anticipavano talenti o addestramenti del piano. In particolare i Ladri 15 e 26 e il Bardo 06 fallivano sul grado richiesto. Sono rimasti 40 rifiuti prima del registro. Nessuna modifica dell'app.

Il primo tentativo di importare lo schema sotto happy-dom falliva con `The URL must be of scheme file`. L'ambiente Node con DOM attivato per il test risolve l'importazione. Le prove di parità, di rifiuto intenzionale e di motivazione delle eccezioni sono nate insieme al banco e sono passate alla prima esecuzione utile.

## Advisor

Strumento non disponibile. Nessuna ulteriore delega.

## Da ricontrollare nel browser

Dopo i fix dell'app, controllare a 1440 e 375 la chiave del Ladro, il legame della Dedizione da Animista, le due abilità di Kreighton e l'accesso a tutte le formule. In L6 solo DOM simulato, senza browser esterno.

## Non verificato

- `check:delegato` usa la configurazione principale, che esclude `sessione.cert.test.ts`. Il test va lanciato separatamente con `--config vitest.cert.config.ts`, come nel comando sopra.
- Dopo il primo rifiuto le scelte residue, comprese le caselle di solo testo non raggiunte, non sono certificate. I percorsi senza un controllo riconosciuto falliscono esplicitamente. Il conteggio è per prima voce non offerta, non per difetto indipendente.
- Le varianti ruotano nell'offerta disponibile. L6 non dimostra l'unicità globale delle risposte a elenchi variabili, la completezza di eventuali ulteriori scelte generate dall'app né le proprietà di ritorno di livello. La costellazione di Sign Bound è un criterio per il bonus, senza scrittura di un campo separato.
- Nessun altro seme, suite completa, build, audit generale, CI o deploy. Nessuna modifica ai dati, al piano o alle estrazioni.

## Decisioni richieste

Nessuna. Il coordinatore ha approvato le 40 voci nello stesso lotto e ha confermato di lasciare invariati gli script.

## Correttivo della revisione

Base `7efc3b7ca` su `claude/cert-l6`. Le righe dei rilievi si riferiscono a questa base. La sezione precedente descrive il giro storico. Nessuna modifica dell'app, del piano o dei dati di gioco.

### Verifica dei rilievi

| N. | Esito | Riscontro e correzione |
|---|---|---|
| 1 | Vero | `sessione.ts:50–52,245` scartava «fonte assente». Togliendo Kreighton a bard-05 al 4° la selezione riusciva. Controllo dell'acquisizione e della permanenza delle copie e delle risposte, con rifiuto distinto dalla casella assente. |
| 2 | Vero | `sessione.ts:225,256,264,308,320`. Dopo il rifiuto della terza formula di rogue-22 ne ho trovate due salvate. I passaggi interni ora usano `prepareCharacterUpdate`, le risposte sono provvisorie e la conferma avviene una volta per azione. |
| 3 | Vero | `azioni.ts:92,101–106`. Senza Lingering Composition il primo livello del Maestro terminava comunque. Ogni concessione e posto coperto da un talento genitore ha una verifica esplicita, anche senza caselle. `class-features/maestro.json` indica «Muse Feat … Lingering Composition» e «Muse Spell … Soothe» (*Player Core* p. 98). |
| 4 | Vero | `azioni.ts:62,69–82`. Con chiave Des per raggiungere la prova di sovrapposizione, Bard Dedication mostrava due caselle vuote. La sessione rilegge l'offerta dopo ogni risposta e verifica il grado. `bard-dedication.json` «for each of these skills in which you were already trained, you instead become trained in a skill of your choice» (*Player Core* p. 216). |
| 5 | Vero | `sessione.ts:246–248`. Tagliando l'offerta alla sola casella umana il banco accettava Multilingual. Confronto della capacità con e senza le copie e verifica delle lingue scelte. `multilingual.json` «You learn two new languages» e «You learn an additional language if you are or become a master in Society and again if you are or become legendary» (*Player Core* p. 258). |
| 6 | Vero | `sessione.cert.test.ts:192–193`. Una riapertura senza repertorio conservava tutti e tre i campi confrontati. Ora si confrontano le decisioni, risolvendo slug e identificativi Foundry. |
| 7 | Vero | `backgrounds/sign-bound.json` «choose a specific constellation». Il pilota richiede un background neutro (§2.3). Ho scelto Tomb Born con Des e Cos libera, senza ulteriori scelte e senza interferire con le abilità. `backgrounds/tomb-born.json` «You're trained in the Undead Lore skill. You gain the … Final Spite … reaction» (*Book of the Dead* p. 17). Verifica su `getCharacterActions`. |
| 8 | Vero | `sessione.ts:73–91`. Eliminando la concessione al 2° il banco prendeva Avenger Dedication manualmente. Verifico fonte e posto dell'archetipo obbligatorio, come in `classArchetypeDedication.ts:132` e `avenger.json` «You must select … Avenger Dedication … as your 2nd-level class feat». |
| 9 | Vero | `piano.ts:622` emette `arma`, `featChoiceParsing.ts:394–399` espone `weapon`. Provata la selezione di Dogslicer. `unconventional-weaponry.json` «Choose an uncommon simple or martial weapon with a trait corresponding to an ancestry». |
| 10 | Vero | `boostActions.ts:181–183`. Des/Cos → Des/Sag lasciava Cos/Sag. Tolgo prima le opzioni obsolete e controllo i valori finali e la posizione dei due aumenti di background. |
| 11 | Vero | `spellListData.ts:38–46`. Soothe era accettato due volte dal Maestro. Il filtro considera il repertorio effettivo e verifica l'apprendimento. |
| 12 | Vero | `sessione.ts:314–322`. Due scelte di rango 1 e una di rango 2 superavano il controllo al 5°. Controllo dei ranghi con slot e delle scelte attive del Bardo. `signature-spells.json` «For each spell rank you have access to, choose one spell of that rank» (*Player Core* p. 99). |
| 13 | Vero | `sessione.cert.test.ts:51–56`. Hidden Paragon ha anche «legendary in Stealth». Uso Mobility senza altri prerequisiti, rifiutato al 1° e acquisito al 2°. |
| 14 | Vero | `sessione.cert.test.ts:77,104–110`. Controllo indipendente degli identificativi dei sei racket e dei dettagli Arcana e Bardo, oltre alla parità con la finestra. |
| 15 | Vero | `sessione.cert.test.ts:36–40`. La base aveva Car 10. Ora arriva a 14 prima della scelta. `eldritch-trickster.json` «you must meet its other prerequisites», `bard-dedication.json` «Charisma +2». |
| 16 | Vero | `sessione.cert.test.ts:163–175`. Un Ladro senza i talenti non poteva vedere un selettore riservato. La prova apre il pannello sui possessori, verifica anche le caselle del piano e i controlli disponibili. |
| 17 | Vero | `characterStorage.ts:425–427,754`. Nella seconda finestra non si registravano ascoltatori. Invalido la cache dei moduli alla chiusura del DOM e provo la nuova registrazione. |
| 18 | Vero | `sessione.ts:187–215`. Dopo il rifiuto la chiave assente valeva `en`. Ripristino il valore originale anche in caso di errore. |
| 19 | Vero | `sessione.ts:320,322`. Il rifiuto ora usa «Incantesimo Distintivo» come in `GLOSSARIO-IT.md:450`. |
| 20 | Vero | `eccezioni.test.ts:21–24`. Il commento ometteva L6. Aggiunto il lotto alla regola del contatore. |

### Controlli generali e registro

Per ogni azione la sessione confronta le decisioni precedenti con quelle ottenute dalla trasformazione della UI, poi con la scheda ricalcolata alla conferma. La chiave provvisoria della scheda vuota e le sostituzioni esplicite degli aumenti iniziali sono escluse dal confronto con la scelta precedente. Le copie di un talento si distinguono per livello, posto, fonte, concedente e indice. Si conservano anche i collegamenti genitore/figlio una volta assegnati. In particolare `featPlanChoices.ts:97–118` aggiunge `choiceParentId` a Shield Block quando si risponde a Viking Shieldbearer. L'aggiunta del collegamento lascia intatta la concessione.

Dopo lo scaricamento della cache si confronta tutto il contenuto JSON salvato, compresa la data di modifica. La scheda ancora vuota segue `characterUpdate.ts:28–31` e non viene scritta. Se il controllo fallisce dopo la scrittura, si ripristina la lista precedente con `saveCharacters` immediato. Alla riapertura si confrontano livello e decisioni persistenti, senza imporre che i derivati siano identici. La prova copre anche il repertorio e gli Incantesimi Distintivi.

Per le sostituzioni fa fede la sovrapposizione programmata. Su rogue-09 le due abilità sono inizialmente senza addestramento. La vista del piano può comunque presentare caselle aggiuntive, perché `featPlanChoices.ts:280` ricalcola senza la voce e `characterRecalculator.ts:126` ricrea la Dedizione del Truffatore dalla scelta ancora presente. In prova una risposta ad Acrobatics in quel caso non dava addestramento. Ho escluso queste risposte indebite dal copione e lasciato invariata l'app. Per rogue-10 la prova specifica sceglie Des al posto di Car per superare il rifiuto precedente e verifica le due abilità sostitutive distinte sulla scheda. Il copione ufficiale continua a richiedere Car.

Altri lettori controllati: `getFeatPlanChoices`, `setFeatPlanChoice`, `getFeatSlotRows`, `getCharacterClassArchetype`, `getChoiceSlots`, `getLanguageChoices`, `getValidKnownSpellIds`, `getSignatureSpellState`, `RogueModal`, `CraftingPanel`, `prepareStoredCharacter` e `characterStorage`.

### Test visti rossi prima del fix

In `sessione.cert.test.ts`, i numeri rimandano alla tabella. I guasti simulati sono circoscritti ai test e ripristinati alla fine di ciascuno.

- **1–3, 6, 8** — Rossi con Kreighton o Lingering Composition eliminati, Dedizione imposta mancante, risposta della Mente persa subito o al salvataggio, repertorio perso alla riapertura. Rosso reale sul salvataggio di rogue-22. Anche il ripristino dopo perdita della Mente nell'ultimo ricalcolo è stato visto fallire. La prova aggiuntiva di una scrittura incompleta controlla il confronto dell'intera scheda.
- **4–5** — Zero risposte su due per Bard Dedication. Con offerta ridotta alla sola casella umana Multilingual veniva accettato. Rosso anche con una lingua scelta assente dai risultati del ricalcolo. Aggiunti i controlli positivi dei gradi esperto, maestro e leggendario e della variante senza sovrapposizione.
- **7, 9–12, 19** — Reazione fissa assente, `arma` rifiutata benché esistesse `weapon`, Des sostituita da Cos, Soothe imparato due volte, terzo rango scoperto con tre scelte salvate, diagnostica `[firma]`.
- **13–16** — La vecchia prova aveva il prerequisito supplementare di Furtività. Ho visto fallire il confronto indipendente con un identificativo simulato sbagliato, il controllo di Car 14 sulla vecchia base e la prova delle formule con un campo di ricerca aggiunto temporaneamente. Rimossi i due guasti temporanei. Le prove del registro mantengono i titoli esistenti.
- **17–18** — Seconda finestra senza ascoltatori e `pf2e-language` passato da assente a `en` dopo un rifiuto.
- **20** — Controllo testuale mirato con `Select-String` su «lotti L5, L6 e L9» fallito prima e passato dopo. Nessun test permanente sulla formulazione del commento.

### Esito del registro e verifiche

Nessuna voce cambiata. Seme 1, 53 copioni. I primi rifiuti restano 26 per il Ladro e 14 per il Bardo, senza voci nuove o superate. `eccezioni.json` invariato e `NUMERO_VOCI = 40`. Nove Ladri e quattro Bardi arrivano al 20° e superano il confronto delle decisioni dopo la riapertura. Le prove positive di Kreighton e dell'Animista restano controlli mirati, mentre il controllo di acquisizione e permanenza si applica a tutti i copioni.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.maxForks=2` — 27/27 in 76,25 s. Il giro dei 53 copioni impiega 47,90 s.
- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.maxForks=2` — 335/335 in 44,44 s (165 registro, 162 piano, 8 cicli). Avvisi di storage assente nei test Node del piano. Al giro precedente il lettore statico del registro rifiutava il riferimento diretto a `chiudiDom` in `afterAll`. Corretto il gancio nel test, senza modificare il lettore.
- `npx tsc -b --noEmit` — verde dopo aver corretto i tipi delle azioni, della scheda riletta senza date e del valore di ritorno della sessione.
- `npx eslint src/certificazione/banco/azioni.ts src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts src/certificazione/eccezioni.test.ts` — verde.
- `npm run check:delegato -- --base 7efc3b7ca --allow "src/certificazione/banco/azioni.ts,src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,src/certificazione/eccezioni.test.ts,src/certificazione/eccezioni.json,docs/report/cert-l6.md"` — verde in 108,97 s, incluse fixture QA, tipi e lint finali. Resta il limite «No test files found» quando il solo file raccolto è quello del banco. In questo giro il gruppo comprende anche `eccezioni.test.ts`, perciò il comando termina verde pur usando la configurazione principale che esclude il banco. Gli script sono invariati. Il conteggio di **362/362** comprende solo le due esecuzioni Vitest esplicite.

### Checklist del correttivo

1. **Rossi** — Sì, riscontri sopra. Le prove positive supplementari non sono conteggiate come riproduzioni di guasti.
2. **Stringhe bilingui** — N.a. Nessuna stringa dell'interfaccia aggiunta.
3. **Interfaccia italiana** — N.a. Diagnostica del banco corretta secondo glossario.
4. **Identificativi** — Sì, risoluzione dei talenti prima e dopo la migrazione della scheda.
5. **Livello** — Sì per la soglia di Mobility e la progressione fino al 20°. Il ritorno di livello resta fuori dal pilota.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a. Nessun derivato aggiunto.
8. **Desktop e mobile** — N.a. Nessuna modifica dell'interfaccia.
9. **Doppioni** — Sì, concessioni imposte e Soothe.
10. **Report** — Sì, confronto delle voci con il registro.
11. **Fonti** — Sì, vedi tabella. Nessuna nuova regola implementata nell'app.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — Mirati del brief. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, copie, scelte, persistenza, seconda finestra, lingua.

Non verificato nel correttivo quanto segue al primo rifiuto di ogni copione, salvo prove dedicate. Nessun altro seme, browser esterno, suite completa, build, audit, CI o deploy. La prova del pannello rileva cambiamenti dei controlli, delle caselle dei talenti o delle righe esposte. Un percorso nuovo in un'altra schermata richiederebbe una prova propria. Nessun commit, push o cambio di branch.

## Secondo correttivo della PR #802

Base `adf7f5f37` su `claude/cert-l6`. La verifica del primo correttivo ha chiuso 19 rilievi su 20 e individuato due falsi rifiuti del banco.

### Test visti rossi prima del fix

- `sessione.cert.test.ts` › «conserva lingua, talento e scelta del 5° livello scendendo al 4° e risalendo» falliva con `Prova L4 [lingue] non offerta: Dwarven`. Il confronto delle decisioni conserva tutte le `chosenLanguages` e tutte le copie dei talenti con le risposte, anche sopra il livello. Il controllo separato di attivazione usa solo le scelte nei posti disponibili secondo `getLanguageChoices`. Verificati la riapertura al 4° con la scelta di Unconventional Weaponry ancora salvata e il ritorno al 5° con la lingua di nuovo attiva. Verdi le tre prove mirate sulle lingue.
- `sessione.cert.test.ts` › «sostituisce esplicitamente Arcana con Nature per la Mente» falliva con `Prova L1 [decisione persa] non offerta: mastermindSkill=arcana`.
- Nello stesso file ho visto fallire anche le prove di sostituzione della casella di Unconventional Weaponry, della Dedizione del Truffatore Mistico e dell'aumento di abilità al 3°. Nella prova con perdita simulata di `chosenLanguages` il primo errore riguardava ancora Arcana. Dopo la correzione il banco segnala la lingua persa e conserva la scheda precedente. Le dieci prove mirate sono passate.

### File e comportamento

`azioni.ts` dichiara per ogni comando i campi che può sostituire. Gli aumenti successivi al 1° riguardano il solo livello richiesto. Le azioni che riempiono posti vuoti conservano le decisioni già prese. In `sessione.ts` una sostituzione richiede che il campo abbia ancora un valore. Per le caselle dei talenti la sessione identifica la copia, aggiorna il valore atteso per indice e per chiave della mappa e tiene conto della concessione legata alla risposta precedente. Alla conferma tutte le decisioni risultanti tornano obbligatorie. In `sessione.cert.test.ts` le sei prove nuove includono la riapertura dallo storage.

Altri lettori controllati: `getLanguageChoices`, `computeLanguages`, `getChoiceSlots`, `chooseMastermindSkill`, `ensureEldritchTricksterDedication`, `setFeatPlanChoice`, `applySkillIncrease`, `applyLevelUpBoosts`, `commitCharacterUpdate` e `prepareStoredCharacter`.

### Esito e verifiche del secondo correttivo

Corretti entrambi i difetti. **198/198 test verdi** nelle due esecuzioni richieste. Registro invariato, senza rifiuti nuovi o superati per i 53 copioni del seme 1.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 33/33 in 94,32 s, di cui 60,86 s per i copioni.
- `npx vitest --run src/certificazione/eccezioni.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 165/165 in 13,54 s.
- `npx tsc -b --noEmit` e `npx eslint src/certificazione/banco/azioni.ts src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` — verdi.
- `npm run check:delegato -- --base adf7f5f37 --allow "src/certificazione/banco/azioni.ts,src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,docs/report/cert-l6.md" --no-tsc` — rosso solo per `No test files found`. La configurazione principale esclude proprio l'unico file di test modificato (`vitest.config.ts:17`). La configurazione del banco lo esegue nel primo comando. Verdi area, residui, sezioni, stili, dati, i18n, lint e fixture QA. Tipi già verificati separatamente.

### Checklist del secondo correttivo

1. **Rossi** — Sì, sei prove viste fallire prima delle correzioni.
2. **Stringhe bilingui** — N.a. Nessuna stringa UI.
3. **Interfaccia italiana** — N.a. Nessuna modifica.
4. **Identificativi** — Sì, confronto delle copie prima e dopo la migrazione alla riapertura con il resolver del loader.
5. **Livello** — Sì, 5° → 4° → 5° con lingua, talento e risposta.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Solo banco.
9. **Doppioni** — Sì, la vecchia Dedizione non resta dopo il cambio.
10. **Report** — Sì, conteggi delle due esecuzioni esplicite.
11. **Manuali** — N.a. Nessuna modifica a regole di gioco.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — Sì, entrambi i file richiesti. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, il cambio di una risposta non autorizza la perdita di una lingua o la modifica di un altro livello.

Non verificati tutti gli incroci tra cambi di origine, classe e scelte dipendenti. Nessun altro seme, browser esterno, suite completa, build, audit, CI o deploy. Nessun commit, push o cambio di branch.

### Seguito

Il **rilievo 16 resta aperto**. Un elenco dedicato di formule con righe `div` cliccabili potrebbe sfuggire alla prova sul DOM. Nel lotto `bug-banco-2` il selettore passerà a una funzione pura e la sessione userà quella funzione al posto del DOM. Nessun intervento sulle formule in questo correttivo.

## Terzo correttivo della PR #802

Base `b801ce77b` su `claude/cert-l6`, dopo l'integrazione della #803. Il piano del seme 1 comprende 35 Ladri e 20 Bardi. Nessuna modifica all'app o al piano.

### Test visti rossi prima del fix

In `src/certificazione/banco/sessione.cert.test.ts` ho riprodotto i tre rilievi della seconda verifica.

- «sceglie Psychic lasciando vuota la chiave provvisoria incompatibile» falliva su `abilityBoosts.class=str`. La scelta di classe ora attende l'identificativo offerto e la chiave calcolata da `getClassKeyAbilityOptions` e `sanitizeClassBoost`. Per Psychic la chiave resta vuota anche dopo la riapertura.
- «rifiuta Medicine al posto di Religion già al primo ricalcolo della sostituzione» non sollevava errori. Con Nature al 3° il guasto sostituiva Religion con Medicine. Ora il banco pretende `skillIncreases.3=Religion` e la scheda precedente resta intatta in memoria e nello storage.
- «sostituisce l’esemplare draconico anche se la casella e il dato hanno nomi diversi» pretendeva ancora `choiceMap.draconicExemplar=arcane` dopo la scelta di `primal`. La prova usa Sorcerer Dedication su un Truffatore Mistico umano e controlla l'esemplare tramite `getDedicationExemplar`.

La prova del seme 1 si fermava al conteggio dei Bardi (20 contro 18). Aggiornato il conteggio, entrambi i nuovi Bardi fallivano su `Beastmaster Dedication/companionType` al 2°. Anche la prova «sceglie due compagni di Zoofonia diversi e li ritrova maturi con Chorus Companion» falliva su quella casella. Le quattro prove mirate sono poi passate.

### File e comportamento

`azioni.ts` non concede più permessi generici di sostituzione. In `sessione.ts` il valore atteso viene dall'opzione scelta prima del ricalcolo. Aumenti e abilità conservano la posizione e il livello. Il banco identifica la risposta con la copia del talento e la casella del piano. Ne legge il valore tramite `getFeatPlanChoices`, che usa `getFeatChoiceValue` per le ChoiceSet e i lettori specifici per le altre caselle. Lo stesso confronto vale dopo la trasformazione, alla conferma e alla riapertura.

Per il compagno il banco controlla l'accesso alla linguetta, filtra i tipi come `PetAddModal` e usa `createAnimalCompanion` e `markCompanionsSeparate` come `PetsPanel`. Come nome obbligatorio usa quello del tipo scelto. Conserva identificativo, nome e tipo. La prova dedicata segue i due copioni fino a Chorus Companion e controlla i tre posti di classe alla riapertura. Il giro generale prosegue fino al 20°.

| Livello | Fonte e riscontro | Controllo della sessione |
|---|---|---|
| 2° | `beastmaster-dedication.json` «You gain the service of a young animal companion» (*Player Core 2* p. 188). *Player Core* p. 206 prevede la scelta della specie. | Con Natura addestrata, Dedizione nel posto di classe. I primi due tipi disponibili sono lupo e orso. Compagno giovane, uno per Bardo. |
| 4° | `mature-beastmaster-companion.json` «All of your animal companions grow up, becoming mature animal companions» (*Player Core 2* p. 188). | La carta ricava lo stadio maturo dal talento. Il tipo scelto resta salvato. |
| 12° | `chorus-companion.json`, prerequisiti «zoophonia muse» e «mature animal companion» (*Howl of the Wild* p. 65). | Chorus Companion viene offerto e acquisito nel posto di classe. |

Altri lettori controllati: `clearPreviousClassState`, `applyClassSelection`, `boostsFromSources`, `applySkillIncrease`, `normalizeIntBonusPick`, `setFeatPlanChoice`, `getDedicationExemplar`, `hasCompanionSource`, `PetAddModal`, `PetsPanel`, `resolveCompanionStage`, `calculateCompanionStats`, `commitCharacterUpdate` e `prepareStoredCharacter`.

### Esito del registro e verifiche del terzo correttivo

Al 20° con riapertura arrivano **9 Ladri su 35** (01, 02, 13, 15, 17, 19, 24, 26, 31) e **6 Bardi su 20** (01, 02, 03, 06, 19, 20). Le 26 eccezioni del Ladro e le 14 del Bardo coincidono con i primi rifiuti osservati. Nessun rifiuto nuovo o superato. Restano valide le quattro prove positive. `eccezioni.json` e `NUMERO_VOCI = 40` in `eccezioni.test.ts` sono già allineati.

**381/381 test verdi** nelle due esecuzioni esplicite del brief.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 37/37 in 174,08 s. I 55 copioni impiegano 134,94 s contro 157,72 s alla prima esecuzione verde. La sessione conserva le decisioni confermate e passa alla conferma quelle appena lette, evitando di ricostruire gli stessi menu due volte.
- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 344/344 in 50,54 s (165 registro, 171 piano, 8 cicli). Avvisi di `localStorage` assente in Node nelle prove del piano.
- `npx tsc -b --noEmit`, `npx eslint src/certificazione/banco/azioni.ts src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` e `git diff --check` — verdi.
- `npm run check:delegato -- --base b801ce77b --allow "src/certificazione/banco/azioni.ts,src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,src/certificazione/eccezioni.json,src/certificazione/eccezioni.test.ts,docs/report/cert-l6.md" --no-tsc` — rosso solo per `No test files found`. L'unico file di test modificato è escluso da `vitest.config.ts:17`. Eseguito sopra con la configurazione dedicata. Verdi area, residui, sezioni, stili, dati, i18n, lint e fixture QA. Tipi verificati separatamente.
- **PR #802, ripristino della lingua** — `dalPannello()` in `sessione.ts` ripristina `pf2e-language` con `safeSetItem` se la chiave esisteva e la rimuove altrimenti. `storageWritesScan.test.ts` passa da 23/24 a 24/24 senza nuove eccezioni. `sessione.cert.test.ts` 37/37 con `vitest.cert.config.ts`, ESLint verde. `check:delegato --no-tsc` resta rosso solo perché la configurazione principale esclude il banco.

**Candidato strumento** — Smistare i file `*.cert.test.ts` di `check:delegato` a `vitest.cert.config.ts`, come già avviene per i test isolati.

### Checklist del terzo correttivo

1. **Rossi** — Sì per i tre difetti e la scelta dell'animale. Le verifiche supplementari del formato storico delle risposte e dello stadio al 4° sono state aggiunte dopo.
2. **Stringhe bilingui** — N.a. Nessuna stringa UI.
3. **Interfaccia italiana** — N.a. Nessun testo a schermo modificato.
4. **Identificativi** — Sì, risoluzione dei talenti con `getFeatById` anche dopo la migrazione.
5. **Livello** — Sì, compagno al 2°, 4° e 12°, copioni fino al 20° e prova preesistente 5° → 4° → 5°.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Nessun componente modificato.
9. **Doppioni** — Sì, un solo compagno dopo la Dedizione per ciascun Bardo.
10. **Report** — Sì, confronto per classe e verifica degli identificativi nel registro.
11. **Manuali** — Sì, fonti del percorso Beastmaster indicate sopra. Nessuna regola dell'app modificata.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — I quattro file del brief. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, due varianti del compagno, risposte per copia, confronto delle risposte salvate con e senza prefisso e controllo degli altri livelli.

### Non verificato nel terzo correttivo

Il **rilievo 16 resta rinviato a `bug-banco-2`**. Nessuna modifica al selettore delle formule. Per i 40 copioni interrotti resta fuori la parte successiva al primo rifiuto. La prova di Chorus Companion riguarda l'acquisizione, senza verificare il grado di Intrattenere del compagno o l'origine della composizione. Nessun altro seme della sessione, browser esterno, suite completa, build, audit, CI o deploy. Nessun commit, push o cambio di branch.

## Quarto correttivo della PR #802

Base `43efc7aac` su `claude/cert-l6`. Ho mantenuto le modifiche già presenti in `sessione.ts` e in questo report per il ripristino della lingua con `safeSetItem`.

### Test visti rossi prima del fix

Le quattro prove nuove in `src/certificazione/banco/sessione.cert.test.ts` sono fallite nella stessa esecuzione mirata prima delle modifiche a `sessione.ts`.

1. «accetta il cambio di stirpe e ritrova l’esemplare quando la casella torna attiva» falliva con `decisione persa` per `risposta.exemplar=primal` al passaggio da draconica a imperiale.
2. «rifiuta una stirpe diversa fra array e mappa e ripristina la scheda» e «rifiuta una risposta diversa fra array e mappa anche per una scelta ordinaria» non sollevavano errori. `guasto()` cambiava solo l'array restituito dal ricalcolo, rispettivamente da `imperial` ad `angelic` e da `Dogslicer` a `Horsechopper`.
3. «sostituisce il compagno di Zoofonia sulla stessa copia della Dedizione al 2°» trovava `[wolf, bear]` invece di `[bear]` dopo le varianti 0 e 1 sullo stesso Bardo.

### File e comportamento

In `sessione.ts`, se manca una risposta attesa, `conserva()` verifica se il piano offre ancora la casella sulla stessa copia. Una casella presente e vuota resta un errore. Una casella inattiva può scomparire dal confronto. La prova controlla che l'esemplare resti salvato durante la stirpe imperiale e torni disponibile con quella draconica, come in `concessioniPreesistenti.test.ts`.

`leggiRisposta()` usa i lettori della scheda per stirpe ed esemplare e il valore del piano per le altre risposte. Per le caselle indicizzate legge la mappa separatamente, senza ripiegare sull'array. Se entrambe le rappresentazioni forniscono un valore, una discordanza fa fallire la conferma e ripristina il salvataggio. Le schede con una sola rappresentazione restano leggibili.

La sessione associa alla copia di Beastmaster Dedication l'identificativo dell'animale. Una nuova risposta sostituisce quel solo animale mantenendone l'identificativo. La prova verifica il tipo anche alla riapertura. Il collegamento resta interno alla sessione e non cambia il formato della scheda.

Altri lettori controllati: `getFeatPlanChoices`, `setFeatPlanChoice`, `getFeatChoiceValue`, `getDedicationBloodlineKey`, `getDedicationExemplar`, `createAnimalCompanion`, `markCompanionsSeparate` e `prepareStoredCharacter`.

### Esito e verifiche del quarto correttivo

Corretti **3 difetti su 3**. Al 20° con riapertura arrivano **9 Ladri su 35** e **6 Bardi su 20**. I primi rifiuti coincidono con le 26 voci del Ladro e le 14 del Bardo. Nessuna modifica ad `azioni.ts`, al registro o a `NUMERO_VOCI = 40`.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --reporter=verbose` — 41/41 in 263,74 s, di cui 204,49 s per i copioni del seme 1.
- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 344/344 in 80,39 s.
- `npx vitest --run src/utils/storageWritesScan.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 24/24 in 21,04 s.
- `npx tsc -b --noEmit`, `npx eslint src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` e `git diff --check` — verdi.
- `npm run check:delegato -- --base 43efc7aac --allow "src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,src/certificazione/banco/azioni.ts,src/certificazione/eccezioni.json,src/certificazione/eccezioni.test.ts,docs/report/cert-l6.md" --no-tsc` — rosso solo per `No test files found`. La configurazione principale esclude `*.cert.test.ts` e il solo test modificato è quello del banco, eseguito sopra con la configurazione dedicata. Verdi gli altri controlli, incluse le fixture QA. Tipi verificati separatamente.

Le tre esecuzioni Vitest del brief totalizzano **409/409 test verdi**.

### Checklist del quarto correttivo

1. **Rossi** — Sì, quattro prove viste fallire prima dei tre interventi.
2. **Stringhe bilingui** — N.a. Solo diagnostica del banco.
3. **Interfaccia italiana** — N.a. Nessun testo a schermo.
4. **Identificativi** — Sì, risoluzione tramite `getFeatById` anche alla riapertura.
5. **Livello** — Sì, cambio di stirpe al 1°, compagno al 2°, prove preesistenti di discesa e risalita e copioni fino al 20°.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Nessun componente modificato.
9. **Doppioni** — Sì, alla seconda risposta resta solo l'orso.
10. **Report** — Sì, verificati conteggi e corrispondenza dei rifiuti per classe.
11. **Manuali** — N.a. Solo controlli della sessione, senza cambi alle regole di gioco.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — Sì, tutti e cinque i file del brief. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, varianti successive sulla stessa copia e controllo dei due formati di risposta.

### Non verificato nel quarto correttivo

Il **rilievo 16 sul selettore delle formule resta rinviato a `bug-banco-2`**. Per i 40 copioni interrotti resta fuori la parte successiva al primo rifiuto. Nessun altro seme della sessione, browser esterno, suite completa, build, audit, CI o deploy. Nessun commit, push o cambio di branch.

## Quinto correttivo della PR #802

Base `956266dbc` su `claude/cert-l6`. Il correttivo riguarda solo il controllo di conservazione del banco. Il rilievo 16 sul selettore delle formule resta alla #804 (`bug-banco-2`).

### Test visti rossi prima del fix

In `src/certificazione/banco/sessione.cert.test.ts` tutte e tre le prove fallivano perché la sessione accettava il guasto.

- «rifiuta la perdita dell’esemplare salvato al cambio di stirpe» elimina `choiceMap.draconicExemplar` insieme alla scomparsa della casella nel passaggio da draconica a imperiale.
- «rifiuta la perdita dell’esemplare salvato al salvataggio successivo» lascia riuscire il cambio e perde `primal` solo al salvataggio seguente. La prova verifica che l'attesa sopravviva alla conferma.
- «rifiuta la stirpe nella posizione sbagliata anche se il lettore la ritrova» lascia solo `choices: ['', 'imperial']`. Il lettore trova `imperial`, ma la casella del piano è vuota.

Le prime due prove erano inizialmente due casi di `it.each`. Per consentire la lettura statica dell'intero file da parte di `eccezioni.test.ts` hanno ora titoli espliciti e condividono la funzione che simula la perdita. Tutte e tre controllano la scheda in memoria e la riapertura dopo il rifiuto.

### File e comportamento

In `sessione.ts` la regola sopra `conserva()` richiede che il valore del piano, il lettore dell'app e il dato salvato concordino con la risposta attesa. `rileva()` conserva per ogni copia i nomi e gli eventuali indici delle risposte. A ogni azione e alla conferma li unisce alle caselle offerte dal piano. Per una casella assente restano obbligatorie le altre due letture. Una casella presente e vuota non giustifica la perdita di una risposta. `leggiRisposta()` confronta separatamente array e mappa quando entrambi contengono la risposta. Restano leggibili le voci storiche con una sola rappresentazione.

Altri lettori controllati: `getFeatPlanChoices`, `setFeatPlanChoice`, `getFeatChoiceValue`, `getDedicationBloodlineKey`, `getDedicationExemplar`, `getArchetypeConsciousMind`, `getArchetypePsiCantrips` e `migrateFeatPlanChoices`. Per il ritorno alla stirpe draconica vale la prova R3 in `concessioniPreesistenti.test.ts:346–359`.

### Esito e verifiche del quinto correttivo

Corretti **2 difetti su 2**. Al 20° con riapertura arrivano **9 Ladri su 35** e **6 Bardi su 20**. I primi rifiuti coincidono con le 26 eccezioni del Ladro e le 14 del Bardo. Registro e piano invariati. **388/388 test verdi** nei quattro file richiesti, contando una sola volta le ripetizioni.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --reporter=verbose` — 44/44 in 279,64 s, di cui 212,87 s per i copioni del seme 1. Dopo aver separato i titoli, rieseguite le tre prove nuove con `-t "esemplare salvato|posizione sbagliata"` — 3/3 in 31,92 s.
- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 344/344 in 98,52 s (165 registro, 171 piano, 8 cicli). Avvisi di `localStorage` assente in Node nelle prove del piano.
- `npx tsc -b --noEmit`, `npx eslint src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` e `git diff --check` — verdi.
- `npm run check:delegato -- --base 956266dbc --allow "src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,docs/report/cert-l6.md" --no-tsc` — rosso solo per `No test files found`. La configurazione principale esclude `*.cert.test.ts` (`vitest.config.ts:17`). Il file è passato con la configurazione dedicata. Verdi gli altri controlli, incluse le fixture QA. Tipi verificati separatamente.

### Checklist del quinto correttivo

1. **Rossi** — Sì, tre prove sui due difetti.
2. **Stringhe bilingui** — N.a. Solo diagnostica del banco.
3. **Interfaccia italiana** — N.a. Nessun testo a schermo modificato.
4. **Identificativi** — Sì, `getFeatById` riconosce le copie anche dopo la riapertura.
5. **Livello** — Sì, discesa e risalita 5° → 4° → 5°, copioni fino al 20°.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Nessuna modifica dell'interfaccia.
9. **Doppioni** — Sì, resta verde la sostituzione del compagno di Zoofonia.
10. **Report** — Sì, conteggi verificati per classe.
11. **Manuali** — N.a. Nessuna modifica alle regole di gioco.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — Sì, quattro file del brief. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, confronto per copia, divergenza tra array e mappa, sostituzioni esplicite e formati storici.

### Non verificato nel quinto correttivo

Per i 40 copioni interrotti resta fuori la parte successiva al primo rifiuto. Nessun altro seme della sessione, browser esterno, suite completa, build, audit, CI o deploy. Nessun commit, push o cambio di branch.

## PR #802 — Conservazione per dichiarazione, passo 0

**Passo 0 sbloccato** su `claude/cert-l6`, base `b9265e913`. Decisione del coordinatore delle 23:15 sugli identificativi generati, applicata alle tabelle prima delle modifiche al banco.

### 1. Campi di decisione

Elenco chiuso per i comandi del pilota L6 e le prove della sessione. Le posizioni degli array di risposte, le copie ripetute e le scelte sopra il livello fanno parte del dato conservato. La colonna di destra distingue le decisioni dai riferimenti necessari a riconoscerle e dai risultati del ricalcolo.

| Area | Campi di `Character` | Significato e limite |
|---|---|---|
| Personaggio | `name`, `level`, `id` | Nome e livello sono dati del copione. `id` identifica la scheda nei salvataggi. Lo genera la creazione, come descritto sotto. |
| Origini | `ancestryId`, `heritageId`, `heritageChoice`, `heritageChoices`, `heritageSkillChoice`, `heritageGrantPicks`, `backgroundId`, `backgroundChoices`, `backgroundLoreChoice`, `backgroundSkillChoice` | Identificativi, risposte e posti dell'origine. Per Human, Versatile Human e Tomb Born alcuni restano vuoti. |
| Classe e opzioni | `classId`, `classSpecializationId`, `mastermindSkill`, `eldritchTricksterArchetype`, `deityId` | Comprendono le scelte del racket. Il conteggio delle Dedizioni viene ricostruito dai talenti. |
| Attributi | `abilityBoosts.ancestry`, `.background`, `.class`, `.free`, `.levelUp[livello]`, `alternateAncestryBoosts`, `voluntaryFlaws` | La chiave vuota è significativa. I punteggi finali sono derivati. |
| Abilità e lingue | `manualSkillTraining`, `classSkillChoice`, `skillIncreases[livello]` compreso 0, `intBonusSkills[livello]`, `chosenLanguages` | Restano tutte le posizioni salvate. Gradi in `skills`, lingue attive in `languages` e posti liberi sono derivati. |
| Talenti | Per ogni `feats[]`, `featId`, `level`, `slotType`, `source`, `grantedBy`, `choices`, `choiceMap`, `planChoiceId`, `choiceParentId` | Le risposte comprendono anche chiavi senza indice e caselle nascoste. Fonte, posto e parentela identificano la copia. Anche le copie concesse possono contenere scelte del giocatore. |
| Risposte delle Dedizioni con un secondo salvataggio | `psychicArchetype.selectedConsciousMind`, `psychicArchetype.selectedPsiCantrips`, `gunslingerArchetype.selectedWay`, `swashbucklerArchetype.selectedStyle`, `thaumaturgeArchetype.selectedImplement`, `werecreatureArchetype.selectedType` | Campi scritti insieme alla risposta sul talento da `setFeatPlanChoice` e riletti da `migrateFeatPlanChoices` per le vecchie schede. |
| Magia | `spellcasting.knownSpells`, `spellcasting.signatureSpells` | Incantesimi appresi e firme salvate, anche quando il rango non è attivo. Per il Bardo la vista aggiunge l'incantesimo della musa in `spellListData.ts:38–46`. Slot e lista effettiva non misurano il dato salvato. |
| Formule | `formulas`, più `feats[].choiceMap.alchemicalCraftingFormula1` fino a `alchemicalCraftingFormula4` | Libro e quattro risposte quando la fonte è Alchemical Crafting. |
| Compagni | Per ogni `pets[]`, `id`, `type`, `name`, `data.companionType` per l'animale | Tipo scelto e nome del modello. L'ID tecnico lega il compagno alla copia nel banco dalla prima assegnazione. Statistiche e stadio effettivo sono derivati. |

Alla riapertura `prepareStoredCharacter.ts:10–14` esegue separatamente `migrateCharacter` e `migrateFeatIds`. La sola prima funzione non converte gli ID Foundry in slug. Inoltre `featChoiceMigration.ts` può riallineare una risposta posizionale alla mappa durante il ricalcolo. La discordanza R4 è osservabile sull'uscita guasta prima di un altro ricalcolo.

### 2. Impronte dei comandi

Le 12 alternative di `Comando` in `azioni.ts:6–17` comprendono 22 valori di `a`. Le righe 1 e 10 esplicitano tutti i comandi raggruppati dal tipo. I valori indicati sono quelli richiesti dal copione e dalle opzioni disponibili prima della trasformazione. Per una sequenza di scelte si tengono in conto le risposte già dichiarate nella sequenza.

| N. | Comando | Campi interessati e valore atteso |
|---|---|---|
| 1 | `nuovo` | `name = nome`, `level = 1`, `abilityBoosts.class = 'str'`, altre scelte vuote. L'ID della scheda viene generato alla creazione. |
| 1 | `stirpe` | `ancestryId` dell'opzione nominata, retaggio vuoto, azzerati `heritageSkillChoice`, `heritageGrantPicks` e `heritageChoices`. Al cambio, aumenti di stirpe azzerati e difetti limitati a quelli compatibili. |
| 1 | `background` | `backgroundId` del nome, `backgroundLoreChoice` e `backgroundSkillChoice` vuoti, `backgroundChoices` azzerato al cambio. Aumenti del background vuoti o unico aumento imposto. Copie del nuovo background al posto di quelle del precedente e rimozione dell'eventuale bonus 0 privo di sovrapposizione. |
| 1 | `classe` | `classId` dal catalogo, `abilityBoosts.class` pari all'unica opzione, alla precedente ancora valida o alla chiave vuota per Psychic con For provvisoria. Al cambio escono specializzazione e sue concessioni, oltre all'eventuale bonus 0 incompatibile. Concessioni della classe secondo dati e livello. |
| 1 | `retaggio` | `heritageId` del nome fra i retaggi ammessi. Al cambio si azzerano le quattro risposte del retaggio e si aggiornano le copie dell'origine. |
| 1 | `talento retaggio` | `heritageChoice` uguale allo slug scelto e copia al 1° con fonte `heritage`, posto `ancestry`, concedente `heritageId`. Sostituisce la precedente scelta del retaggio e le relative concessioni. |
| 1 | `specializzazione` | `classSpecializationId` dell'opzione nominata. Per la vecchia fonte si usa `specializationGrantTag` sull'ID precedente. Per la nuova, copie, livelli, fonti e posti da `getGrantedFeatsForSpecialization`, tenendo conto delle copie già attive al livello di concessione e del racket scelto. |
| 2 | `aumenti iniziali` | `abilityBoosts` per le quattro fonti indicate, background in posizione, `levelUp` intatto. Opzioni alternative e difetti disattivati. In caso di modifica di Int, restano le scelte `intBonusSkills` coperte dai nuovi posti. |
| 3 | `aumenti` | `abilityBoosts.levelUp[livello]` con i nomi richiesti. Se si riducono i posti bonus di Int, rimane il prefisso coperto di `intBonusSkills` di quel livello. |
| 4 | `addestramento` | `manualSkillTraining` con scelte precedenti, nomi richiesti e, se `completa`, prime abilità libere non riservate fino al limite. `classSkillChoice` è la scelta esistente se prevista, altrimenti assente. |
| 5 | `abilità` | Solo `skillIncreases[livello]` con il nome dell'abilità richiesta o della prima aumentabile non riservata. Il grado richiesto vincola l'offerta. |
| 6 | `talento` | Copia richiesta con ID risolto, livello, posto e fonte dell'offerta. Figli da `parseGrantedItems`, predicati, preselezioni e copie già presenti. Per Avenger Dedication già imposta si controlla la voce esistente. |
| 7 | `concessione` | Nessuna scrittura. Verifica nome, copia, livello e presenza del concedente. |
| 8 | `sostituzioni` | Sulla sola copia indicata, per ciascuna casella vuota `conditionalSkill_*` o `grantPick_*`, prima abilità non addestrata e non riservata, escludendo quelle già dichiarate. Valore dell'opzione all'indice di `choices` e nella chiave corrispondente di `choiceMap`. Almeno `minime` caselle. |
| 9 | `scelta` di classe o divinità | `mastermindSkill` con l'opzione richiesta, `deityId` dal nome oppure `eldritchTricksterArchetype` con l'ID scelto e relativa Dedizione bonus al 1°, posto `archetype`, fonte della concessione `eldritch-trickster`. |
| 9 | `scelta` su talento | Sulla copia e sul flag richiesti, valore esplicito, vincolo `stessaDi` o variante tra opzioni non riservate. Per indice, `choices[i]` e chiave della mappa. Per flag senza indice, relativa chiave, fra cui `draconicExemplar` per `exemplar`. Collegamenti di parentela e copie figlie dai dati del talento e dalle risposte vecchia e nuova. Per Psychic, il cambio di mente azzera il trucchetto dipendente. |
| 9 | `scelta` di lingua, formula o incantesimo | Lingue come riga 10 con la variante richiesta. Quattro ID di formule compatibili dalla selezione progressiva, anche nelle quattro chiavi per Alchemical Crafting. Per le Dedizioni da incantatore, due trucchetti nel repertorio, quattro per Magus e Wizard. Per Psychic la risposta è `psiCantrip`, per Minor Magic sono `cantrip1` e `cantrip2` sulla copia. |
| 9 | `scelta` di `companionType` | Un animale della copia di Beastmaster Dedication, `type = 'animal-companion'`, nome e `data.companionType` dal modello scelto. Prima risposta con un solo ID nuovo rispetto a tutti i `pets` precedenti. Le risposte successive sostituiscono il compagno della copia con lo stesso ID. |
| 10 | `intelligenza` | `intBonusSkills[livello]` con le prime Conoscenze disponibili normalizzate, tante quanti i posti bonus. Nessuna scrittura con zero posti. |
| 10 | `lingue` | In `chosenLanguages` completamento dei soli posti vuoti con la prima opzione distinta disponibile. Restano le risposte oltre il limite attivo. |
| 10 | `repertorio` | In `spellcasting.knownSpells` aggiunta per rango dei primi incantesimi comuni offerti, esclusi rituali e già noti, fino al numero di posti liberi. |
| 10 | `livello` | `level = livello` richiesto. Concessioni automatiche alla soglia prevista dai dati, per esempio Avenger Dedication al 2°. Nessuna cancellazione delle decisioni sopra il livello, comprese lingue e repertorio. |
| 10 | `salva` | Impronta vuota. Tutti i dati di decisione devono restare identici dopo la normalizzazione. |
| 11 | `firma` | In `spellcasting.signatureSpells` aggiunta dell'ID indicato dalla variante fra i candidati ammessi per ciascun rango ancora da coprire. |
| 12 | `incantesimo` | In `spellcasting.knownSpells` aggiunta del solo ID offerto per nome e rango richiesti, con posto disponibile. |

Per i tre rami di `concessioniSostituite` si possono confrontare gli ID precedenti con quelli risolti dal nome richiesto per archetipo, specializzazione o talento del retaggio. Non serve leggere il personaggio trasformato per identificare la vecchia fonte.

### 3. Nove casi delle verifiche 1–4

| Verifica | Caso storico | Voce e risultato atteso |
|---|---|---|
| 1 | Lingua supplementare del 5° inattiva al 4° | **A1, A3**. Accettare se resta in `chosenLanguages` e torna attiva al 5°. |
| 1 | Mente da Arcana a Nature | **A2**. Accettare la sostituzione esplicita nella stessa casella. Vale anche per il seguito su `draconicExemplar` da arcane a primal. |
| 2 | Prima selezione di Psychic | **A5**. Accettare la classe scelta nella scheda vuota con chiave risultante `''` al posto di For provvisoria. |
| 2 | Medicine al posto di Religion dopo Nature al 3° | **R3**. Rifiutare il valore diverso da quello richiesto già al primo ricalcolo. |
| 3 | Stirpe imperiale con esemplare primal conservato | **A1**. Accettare la scomparsa della casella e ritrovare la scelta al ritorno alla draconica. |
| 3 | Angelic nell'array, imperial nella mappa | **R4**. Rifiutare la discordanza anche se una lettura trova imperial. |
| 3 | Secondo compagno sulla stessa copia | **R5, A2**. Rifiutare lupo e orso insieme. Accettare l'orso che sostituisce il lupo. |
| 4 | Perdita di `choiceMap.draconicExemplar` | **R2**. Rifiutare sia al cambio di stirpe sia al salvataggio successivo. |
| 4 | `choices = ['', 'imperial']` senza mappa | **R6, R2**. Il piano mostra la posizione 0 vuota, il lettore trova imperial in posizione 1 e il valore precedente manca dalla posizione 0. |

### Motivo dello stop e verifiche del passo 0

La prima risposta a `companionType` contiene fonte, copia, flag, valore o variante e riserve. A parità di tali dati, copione e personaggio iniziale, due esecuzioni possono produrre UUID diversi. In `sessione.ts:356–363` il banco usa `precedente ?? animale.id`. Il primo ID nasce in `src/data/pets.ts:1903` tramite `generateId()` di `src/utils/uuid.ts:5–12`, che usa casualità crittografica. Nessun ID è già associato alla copia. Il tipo previsto è determinabile prima della scelta, ma leggere `animale.id` come valore atteso userebbe il risultato della funzione dell'app. La stessa generazione avviene per l'ID tecnico della scheda in `src/types/character.ts:2210` al comando `nuovo`.

Il coordinatore ha stabilito che gli ID generati sono riferimenti tecnici. Dopo la prima assegnazione restano invariati, anche per la scheda. I collegamenti `planChoiceId` e `choiceParentId` si ricavano invece dalla copia precedente, dal suo indice e dai dati delle concessioni.

Altri lettori controllati: `prepareStoredCharacter`, `migrateCharacter`, `migrateFeatIds`, `migrateFeatPlanChoices`, `getFeatPlanChoices`, `getLanguageChoices`, `getValidKnownSpellIds`, `getSignatureSpellState` e il collegamento copia–compagno in `Sessione`.

Solo lettura di brief, report, verifiche e sorgenti e controllo del diff del report. Nessuna modifica a codice o registro. Vitest, TypeScript, ESLint, `test:guardie` e `check:delegato` non eseguiti per lo stop al passo 0. Advisor non disponibile.

## PR #802 — Implementazione della conservazione per dichiarazione

Base `b9265e913`. Il passo 0 era già nel worktree. Ho aggiornato le due righe sul compagno secondo la decisione del coordinatore.

### Test visti rossi prima del fix

In `sessione.cert.test.ts` ho eseguito 11 prove aggiuntive sulla base. Il banco ha accettato quattro guasti che doveva rifiutare.

- R1, aggiunta di una risposta estranea alla mappa.
- R2, perdita della sola mappa con array intatto.
- R5, due compagni alla prima risposta e un compagno in più al salvataggio successivo.

È fallita anche la prova R3 sulla prima lingua. Il vecchio controllo rifiutava già il guasto con la diagnostica generica «scelte distinte». Le altre sei prove erano verdi, compreso il passaggio 5° → 4° → 5° del Bardo con repertorio e firme. I nove casi storici hanno già prove distinte nella base, elencate nei correttivi precedenti.

### File e comportamento

`sessione.ts` separa l'impronta dall'esecuzione. Ogni ramo prepara i valori previsti e rimanda la trasformazione della UI. I comandi multipli compongono le previsioni prima di applicare la prima risposta. Le concessioni si ricavano dai dati e dai legami della copia precedente. Il confronto esamina anche le aggiunte e usa il medesimo stato atteso fino alla conferma. La verifica del piano resta separata. Il registro è invariato.

Altri lettori controllati: `migrateCharacter`, `migrateFeatIds`, `migrateFeatPlanChoices`, `getFeaturePlanChoices`, `getFeatPlanChoices`, `getFeatChoiceValue`, lettori dello Stregone e dello Psichico, `getLanguageChoices`, repertorio, firme, `prepareStoredCharacter` e `commitCharacterUpdate`.

### Corrispondenza delle prove

| Voce | Prove in `sessione.cert.test.ts` |
|---|---|
| R1 | Risposta sopra livello modificata, chiave estranea aggiunta alla mappa. |
| R2 | Perdita della sola mappa, dell'esemplare al cambio o al salvataggio successivo, di una lingua durante un'altra scelta. |
| R3 | Religion sostituita da Medicine, prima lingua errata, fonte della musa errata, addestramento sostitutivo errato in entrambi i formati, Dedizione di Avenger assente. |
| R4 | Array e mappa in disaccordo sia per la stirpe sia per Unconventional Weaponry. |
| R5 | Secondo compagno, aggiunta e rimozione fuori dalla scelta, cambio di ID alla seconda risposta. |
| R6 | Valore errato solo nel piano a dati salvati intatti, stirpe in posizione 1. |
| A1 | Esemplare inattivo e ritorno alla draconica, lingua inattiva. |
| A2 | Cambio della musa e della concessione, Dedizione del Truffatore, Mente, esemplare, lupo sostituito da orso con lo stesso ID. |
| A3 | Discesa e risalita di Ladro e Bardo, con riapertura, per lingue, talenti, risposte, repertorio e firme. |
| A4 | Riscrittura in slug e riordino di due concessioni, riapertura con il vecchio flag senza prefisso. |
| A5 | Prima classe Psychic con chiave vuota, prima risposta della Mente. |

Il primo giro dell'implementazione ha dato 53/55 test verdi. Il vecchio flag `weapon` senza prefisso restava diverso dal nome indicizzato anche dopo la riapertura. La proiezione riconosce il flag univoco senza ricostruire una mappa persa. Per `rogue-24` mancava nell'impronta il segnaposto vuoto di `eidolonTradition`, casella subordinata a `eidolonType` nei dati di `parseFeatChoices`. Se la casella ha già una risposta, questa rimane obbligatoria. La prova di Avenger ora pretende il rifiuto già al 2° livello, prima della successiva selezione del talento. La prova dei due formati storici passa da `prepareStoredCharacter` per distinguere una scheda da migrare da una perdita durante un'azione.

Dopo questi riscontri sono state aggiunte le prove sul concedente, sulla sostituzione errata in entrambi i formati e sul cambio di ID. Verdi 9/9 prove mirate inclusi i formati storici. Queste tre prove aggiuntive non sono state eseguite sulla base.

### Esito del seme 1

`npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — **58/58 verdi** in 264,62 s sull'ultima versione. Il giro dei 55 copioni impiega 185,50 s. Raggiungono il 20° e superano la riapertura 9 Ladri su 35 e 6 Bardi su 20. I rifiuti coincidono con le 26 voci del Ladro e le 14 del Bardo. Nessuna eccezione nuova o superata. Invariati `azioni.ts`, il registro e `NUMERO_VOCI = 40`.

### Verifiche integrate

- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts src/utils/storageWritesScan.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — **368/368 verdi** in 107,75 s (165 registro, 171 piano, 8 cicli, 24 storage). Alla prima esecuzione la guardia di indipendenza del piano segnalava l'import di `featAvailability` in `sessione.ts`. Il limite delle copie ora viene da `maxTakable` come in `inventario.ts`. Nessuna modifica alla guardia. Il piano emette gli avvisi già noti su `localStorage` assente in Node.
- `npx tsc -b --noEmit` — verde dopo aver rimosso la proprietà in eccesso `character` dal contesto passato a `addBrowserSpellTo`.
- `npx eslint src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` e `git diff --check` — verdi.
- `npm run check:delegato -- --base b9265e913 --allow "src/certificazione/banco/sessione.ts,src/certificazione/banco/sessione.cert.test.ts,docs/report/cert-l6.md" --no-tsc` — rosso solo per `No test files found`. Lo script passa l'unico test modificato alla configurazione principale che esclude `*.cert.test.ts`. Con `vitest.cert.config.ts` sono passati tutti i 58 test di quel file. Verdi gli altri controlli, incluse le fixture QA. TypeScript eseguito separatamente. Resta valido il candidato strumento del terzo correttivo.

### Checklist per la conservazione per dichiarazione

1. **Rossi** — Parziale. Quattro guasti accettati sulla base e un messaggio diagnostico diverso. Dettagli sopra.
2. **Stringhe bilingui** — N.a. Solo diagnostica del banco.
3. **Interfaccia italiana** — N.a. Nessun testo a schermo.
4. **Identificativi** — Sì, prova A4 su slug, ID Foundry e ordine delle concessioni.
5. **Livello** — Sì, soglia al 2°, 5° → 4° → 5° e copioni fino al 20°.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Nessun componente modificato.
9. **Doppioni** — Sì, prove sulla Dedizione, sulla musa e sul compagno.
10. **Report** — Sì, confronto dei primi rifiuti per classe e verifica del diff.
11. **Manuali** — N.a. Nessuna modifica delle regole di gioco.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a.
14. **Test dell'area** — Configurazione dedicata per il banco. `test:guardie` non eseguito, nessuna apertura di PR in questa sessione.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, ID del compagno, risposte sulla stessa copia, legami tra copie e concessioni.

### Non verificato

La verifica riguarda i comandi e i campi del pilota L6. Per i 40 copioni interrotti resta fuori la parte successiva al primo rifiuto. Rimane il rinvio del selettore delle formule alla #804. Nessun altro seme, browser esterno, suite completa, build, audit, CI o deploy. Nessun commit, push o cambio di branch.

## PR #802 — Correttivo della conservazione per dichiarazione

Base `346898e5b` sul branch `claude/cert-l6`. Le modifiche riguardano il banco e le sue prove. La specifica R/A resta invariata.

### Test visti rossi prima del fix

In `sessione.cert.test.ts` le tre prove nuove sono fallite sulla base nello stesso giro con `vitest.cert.config.ts`.

- **R1** — Il Ladro aveva già entrambe le risposte di Bard Dedication. Il piano mostrava vuota la prima solo alla lettura iniziale. Il banco ha accettato la sovrascrittura.
- **R6** — Al salvataggio del Ladro il piano mostrava Nature in `class-training-0`, mentre in `manualSkillTraining[0]` era rimasta Arcana. Il banco ha accettato la scheda.
- **A2** — Unconventional Weaponry aveva Dogslicer sia nell'array sia in `choiceMap.weapon`. Il banco ha rifiutato Horsechopper durante la proiezione dell'attesa per la discordanza con il vecchio flag.

### File e comportamento

In `sessione.ts`, `sostituzioni` legge il dato sulla copia iniziale con `getFeatChoiceValue`. La risposta già salvata resta vincolante anche se il piano induce a selezionare un'altra opzione. Il confronto rifiuta la sovrascrittura prima della conferma. In `risposta` l'attesa elimina gli alias della casella sostituita e conserva le altre posizioni dei flag ripetuti. Il controllo R4 resta invariato. Verdi le cinque prove mirate su R1, A2, sostituzione errata e compilazione ordinaria.

Per R6 `verificaPiano` visita tutte le caselle di `getFeaturePlanChoices` presenti al livello corrente. `leggiPrivilegio` distingue gli ID fissi, gli indici di posizione e copia, i flag delle origini e le scelte dei compagni. Per `class-training-N` usa `getSkillTrainingSlotPicks`, che legge `manualSkillTraining` tenendo conto di posti liberi, duplicati e risposte oltre il limite. Per i selettori di talenti del Guerriero e del Mago confronta anche le forme equivalenti slug e ID Foundry.

**Elenco chiuso delle caselle senza lettore** — Vuoto. Per tutte le famiglie attuali è identificabile il campo salvato o il lettore dell'app. Un ID sconosciuto al livello corrente interrompe la prova con il nome della casella. Le caselle assenti o sopra il livello restano fuori da R6.

Altri lettori controllati: `getFeatPlanChoices`, `setFeatPlanChoice`, `getFeatChoiceValue`, `verificaMappa`, `mappaSalvata`, `getSkillTrainingSlotPicks`, `getHeritageSkillPick`, `getBackgroundLorePick`, `getOriginChoices`, `getClassExemplar`, `getSecondaryExemplar`, `getDragonDiscipleType`, `getGhostSummary` e `getUnitedCompanion`.

### Esito e verifiche

**R1, R6 e A2 chiusi.** Tutte e tre le regressioni sono verdi dopo la correzione. Restano verdi i nove casi storici. Nel seme 1 raggiungono il 20° e superano la riapertura 9 Ladri su 35 e 6 Bardi su 20. I primi rifiuti coincidono con le 26 voci del Ladro e le 14 del Bardo. Nessuna modifica a `eccezioni.json` o a `NUMERO_VOCI = 40`.

Comandi eseguiti in sequenza sullo stato finale del codice, **226/226 test verdi**.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 61/61 in 186,94 s, inclusi i 55 copioni in 135,53 s.
- `npx vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 165/165 in 16,97 s. Configurazione ordinaria come nella specifica originale perché `vitest.cert.config.ts` include solo i file `*.cert.test.ts(x)`.
- `npx tsc -b --noEmit`, `npx eslint src/certificazione/banco/sessione.ts src/certificazione/banco/sessione.cert.test.ts` e `git diff --check` — verdi.

### Checklist del correttivo

1. **Rossi** — Sì, tre prove fallite sulla base per i tre motivi indicati.
2. **Stringhe bilingui** — N.a. Solo diagnostica interna.
3. **Interfaccia italiana** — N.a. Nessuna modifica alla UI.
4. **Identificativi** — Sì, resta verde A4 sulla normalizzazione degli ID.
5. **Livello** — Sì, discesa, risalita e riapertura nei test della sessione.
6. **Pannello situazionale** — N.a.
7. **Inventario** — N.a.
8. **Desktop e mobile** — N.a. Nessuna schermata modificata.
9. **Doppia applicazione** — N.a. Nessun effetto di gioco aggiunto.
10. **Report** — Sì, conteggi verificati sul registro e sui due file di test.
11. **Manuali** — N.a. Nessuna regola di gioco modificata.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Estensioni ad altri oggetti** — N.a.
14. **Test dell'area** — Sì per i due file del brief. Nessuna apertura di PR, `test:guardie` non eseguito.
15. **Lettori** — Sì, confronto con i produttori delle caselle fisse e dinamiche.
16. **Collisioni** — Sì, la prova A2 verifica che resti solo la chiave canonica e R4 continua a rifiutare i valori discordanti.

### Non verificato

Le famiglie di caselle esterne ai copioni sono state controllate sui sorgenti. Il guasto nuovo per R6 riguarda `class-training-0`. Nessun altro seme, browser, suite completa, build, audit o CI. `check:delegato` non eseguito perché il comando interno per i test vicini imposta `maxForks=3` e usa la configurazione che esclude il test di sessione. Nessuna decisione richiesta.

## PR #802 — Scelte dipendenti di Kreighton e della Dedizione dell’Animista

Base `d4bb720cd` sul branch `claude/cert-l6`. Nessun commit.

### Test visti rossi prima del fix

In `src/certificazione/banco/sessione.cert.test.ts` le tre prove nuove sono fallite insieme prima di modificare app e banco.

- **A2 accetta la variante 0 di Kreighton dopo Conoscenza con specialità** — Su `rogue-04` al 4° il banco attendeva ancora `crossoverLore=Abyssal Lore` dopo il passaggio da Artigianato e Conoscenza ad Arcano e Artigianato.
- **A2 accetta il cambio di apparizione con la sintonia attiva** — Su `rogue-07` al 1° il banco attendeva ancora `apparitionAttunement=crafter-in-the-vault` dopo il nuovo legame con `custodian-of-groves`.
- **R6 rifiuta la sintonia mostrata come attiva senza averla scelta** — Su `rogue-07` il salvataggio riusciva anche alterando il solo valore mostrato della sintonia da `none` a `crafter-in-the-vault`.

### File e comportamento

`src/utils/featPlanChoices.ts` esporta `FEAT_CHOICE_CLEANUPS`. Le due voci indicano talento, flag, condizione sul valore precedente e sul nuovo, chiavi da rimuovere. `setFeatPlanChoice` mantiene le validazioni e applica le regole alla copia di `choiceMap` prima di sostituire la risposta. Il cambio di apparizione elimina la sintonia. Lasciare `lore` in una delle due abilità di Kreighton elimina la specialità.

In `src/certificazione/banco/sessione.ts`, `risposta` usa la stessa tabella per l’attesa. Le prove A2 controllano le chiavi rimosse e le nuove scelte anche alla riapertura. Per R6, `verificaPiano` legge il legame con `getDedicationApparition(c)` e la sintonia con `getDedicationApparition(c, true)`. Quando manca la sintonia attiva, verifica che la casella mostri `none`.

Altri lettori controllati: `getFeatPlanChoices`, `getFeatChoiceValue`, `crossoverPicks`, `featChoiceDisplay`, `characterActions`, `getDedicationApparition`, `recalcAbilitiesSkills` e `campiSalvati`.

### Esito e verifiche

**Tre difetti chiusi su tre.** Il seme 1 conserva 0 rossi, 16 eccezioni e 39 personaggi su 55 al 20° con riapertura (25 Ladri e 14 Bardi). I primi rifiuti coincidono con il registro, senza voci nuove o superate. Restano 6 Secret Speech, 6 Pet e 4 Quah Bond. Invariati `eccezioni.json` e `NUMERO_VOCI = 16`.

### Comandi eseguiti

**259/259 test verdi.** Un comando alla volta. Ogni `npx vitest run` con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

| File o comando | Esito |
|---|---|
| `src/utils/featPlanChoices.test.ts` invariato | 18/18 in 26,31 s |
| `--config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts src/certificazione/eccezioni.test.ts --reporter=verbose` | Solo sessione, 68/68 in 619,57 s. Il seme 1 ha richiesto 479,59 s |
| `src/certificazione/eccezioni.test.ts --silent` | 165/165 in 18,05 s con la configurazione ordinaria. Quella di certificazione include solo `*.cert.test.ts(x)` |
| `src/utils/importCycles.test.ts --silent` | 8/8 in 27,85 s |
| `npx tsc -b --noEmit` e `git diff --check` | Verdi |
| `npx eslint` sui quattro file modificati | Nessun errore. Un avviso per il Markdown privo di configurazione |

### Checklist del correttivo

1. **Rossi** — Sì, tre fallimenti sulla base, poi tre prove verdi.
2. **Stringhe bilingui** — N.a. Nessun testo nuovo nell’app.
3. **Interfaccia italiana** — N.a. Nessun cambiamento visibile.
4. **Identificativi** — Sì, `getFeatById` risolve slug e ID Foundry. Entrambe le forme sono coperte dai test dell’app.
5. **Livello** — Sì, restano verdi discesa, risalita e riapertura.
6. **Pannello situazionale** — N.a. Nessuna riga aggiunta.
7. **Inventario** — N.a. Nessun dato modificato.
8. **Desktop e mobile** — N.a. Nessuna schermata modificata.
9. **Doppia applicazione** — Sì, rimosse le due cancellazioni precedenti. App e banco lavorano su copie distinte.
10. **Report** — Sì, conteggi verificati sui risultati di Vitest e sul registro.
11. **Regole di gioco** — N.a. L’app conserva il comportamento precedente. Lette entrambe le descrizioni JSON.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Altri oggetti** — N.a. Estrazione limitata alle due regole richieste.
14. **Test dell’area** — Sì, eseguiti i quattro file del brief.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, restano verdi le prove sugli alias e sulla conservazione delle altre risposte.

### Non verificato

Nessun altro seme o tratto di copione oltre il primo rifiuto. Nessuna verifica nel browser, suite completa, build, audit o CI. `test:guardie` non eseguito, nessuna apertura di PR. Omesso `check:delegato` perché `scripts/check-delegato.mjs:202` imposta tre fork, oltre il limite di due del brief. Nessuna decisione richiesta.
