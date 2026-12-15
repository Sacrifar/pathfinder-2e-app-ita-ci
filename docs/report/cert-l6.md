# L6 — Sessione del banco di certificazione

## Esito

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
