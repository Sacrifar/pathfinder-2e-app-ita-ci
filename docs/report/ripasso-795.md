# Ripasso PR #795

## Quarto correttivo #801

Base `979e4d55b` su `claude/codex-ripasso-794`. Le due regole sono in `archetypeDedication.ts` prima di `legacyGrants`. Per N1 e N2 si veda anche [il report #794](ripasso-794.md).

### Test visti rossi prima del fix

- `featSelection.test.ts` ha riprodotto i quattro casi N1 con il Ladro e gli otto N2. Il grado di Politica, la stabilità alla riapertura e le due rimozioni sono descritti nel report #794.
- `archetypeDedication.test.ts` ha riprodotto N3 nei due ordini salvati. Dedizione del Mago al 2°, Basic Wizard Spellcasting al 4°, Arcane School Spell al 6°, sostituzione con Double Slice al 2° e nuova Dedizione del Mago all'8°. Selezionando la Dedizione del Ladro al 10° mancava l'avviso. Il conteggio era tre e la rimozione cancellava i due talenti precedenti.
- `featLevelReaders.audit.test.ts` ha riprodotto N4, sei letture contro le quattro previste. Il registro è invariato.

### File e comportamento

`evaluateDedications` calcola per livello i conteggi della scheda e gli avvisi di `findIrregularDedications`. Per gli avvisi prova anche gli ordini possibili allo stesso livello. La verifica del selettore riusa le voci attive per le due simulazioni. `owningArchetype` esclude le Dedizioni future anche in rimozione. Il selettore e il piano indicano entrambi due talenti mancanti nel caso N3. Player Core 2 p. 173 richiede due altri talenti dell'archetipo dopo la Dedizione. Nessuna modifica ai dati.

Altri lettori controllati: `recalculateCharacter`, `reconcileDedicationTracking`, `canSelectFeatWithDedicationConstraint`, `sameLevelReorderingResult`, `applyFeatSelection`, `applyFeatInnateSpellSelection`, `removeDedicationAndArchetypeFeats`, `featActions`, `customSlotRemoval` e quelli del report #794.

Primo giro N3 e N4 dopo la correzione, 207/207 su 12 file. Comprende le Dedizioni duplicate, inattive, mitiche, le eccezioni al vincolo, le rimozioni e le nove prove della guardia sulle letture.

La controprova N4 con il Guerriero e Tiro di Supporto nel posto gratuito ha rilevato un conteggio di uno invece di due nell'anteprima intermedia. Ora l'anteprima passa a `evaluateDedications` il piano attivo se il talento è già presente. Per la sola simulazione senza voce salvata usa il conteggio iniziale. Il selettore reale lascia a `recalculateCharacter` il ricalcolo dopo la sostituzione. Le quattro letture residue riguardano destini mitici, preparazione del piano, anteprima e verifica a pari livello.

### Griglia e matrice

| Gruppo | Celle |
|---|---:|
| Terzo correttivo, Tiro di Supporto, Carica Calpestante e Basic Wizard Spellcasting | 56 |
| N1, Aquila con Ladro o Duellante, due posti e due ordini | 8 |
| N2, Rampollo e Ladro, due posti, due ordini e due sequenze di rimozione | 8 |
| N3, Mago ripreso all'8°, elenco in entrambi gli ordini | 2 |
| N4, anteprima nel posto gratuito | 1 |
| **Totale** | **75** |

Il totale comprende 59 prove in `archetypeDedication.test.ts` e 16 in `featSelection.test.ts`. Le 12 combinazioni R7e preesistenti restano separate. La matrice mantiene il caso senza le offerte di classe e tutte le prove individuali. Aggiunge sullo stesso Mago di 8° con Archetipo Gratuito tutti i talenti aggiuntivi di classe al livello stampato, insieme alla Dedizione, ai membri dell'archetipo e alle altre scelte. Per l'Archeologo sono presenti insieme Trap Finder e Delay Trap. Il controllo distingue le copie native del Mago e quelle sotto soglia dalle copie dell'archetipo. `KNOWN_BUGS` invariato.

### Comandi eseguiti

```text
npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent src/utils/archetypeDedication dedicationRule customSlotRemoval itemArchetypeRemoval dedicationTrackingStale featAvailabilityMythic src/utils/featSelection.test.ts rimozioneConcessi repeatableGrantsOnOpen backgroundRepeatableFeats featActions importCycles archetypeActiveReaders classArchetypeDedication.test.ts FeatBrowserDedicationFollowUp src/utils/__reference__/dedications.test.ts src/utils/featAvailability.test.ts itemArchetypeSelection mythicDestiny.test.ts dedicationSpellcastingList prereqValidatorFeatNames dormantSlots src/utils/featSlotUsage.test.ts src/utils/clearFeatSlotConfirm.test.ts src/utils/concessioniCoppie.test.ts src/utils/featLevelReaders.audit.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/grantedFeatLevels.audit.test.ts featPlanChoices.onlyEntry repeatableGrantedFeats repeatableChoiceCopies dedizioniLoreFisse grantedLoreLevel loreGrantedDedication ancestryBackgroundEffects.test.ts concessioniPreesistenti dedizioniGiaAddestrate originDuplicateFeats classFeatureGrantedFeats heritageFeatPick innateSpellRemovalReset featPlanCache.test.ts repeatableFeat.test.ts
npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent --config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts
```

Il giro integrato principale ha superato **1.499/1.499** prove in 50 file in 126,43 s, inclusi i 7 casi di `concessioniCoppie`, gli 8 di `importCycles`, i 9 di `featLevelReaders` e i 21 DOM della pagina. I giri parziali e le ripetizioni dei controlli non si sommano.

La matrice finale ha superato **12/12** prove in 191,77 s, con 237 Dedizioni, 2.211 talenti e zero rilievi. Totale mirato **1.511/1.511** su 51 file. Per preservare la modifica preesistente in `docs/audit/archetype-testmatrix.md`, durante le due esecuzioni ho indirizzato il solo Markdown allo scratchpad e poi ripristinato il percorso normale. Entrambe le uscite e il file originale hanno lo stesso hash Git `b08ca66a6e89980165c9b1b422e00384340fcd6b`.

```text
npx tsc -b --noEmit
npx eslint src/utils/archetypeDedication.ts src/utils/featSelection.ts src/utils/archetypeDedication.test.ts src/utils/featSelection.test.ts src/audit/archetype-testmatrix.audit.test.ts
git diff --check
npm run test:guardie
$env:VITEST_MIN_FORKS='1'; $env:VITEST_MAX_FORKS='2'
npm run check:delegato -- --shared --no-tsc --allow "src/utils/archetypeDedication.ts,src/utils/featSelection.ts,src/utils/archetypeDedication.test.ts,src/utils/featSelection.test.ts,src/audit/archetype-testmatrix.audit.test.ts,docs/report/ripasso-794.md,docs/report/ripasso-795.md"
```

TypeScript, ESLint e controllo del diff superati. `tsconfig.json` esclude `src/audit`, quindi per la matrice valgono ESLint e Vitest con la configurazione dedicata. Prima delle guardie, CIM ha negato l'accesso e la richiesta di autorizzazione è fallita. `Get-Process` mostrava solo Node del runtime avviato il 13 dicembre.

test:guardie: verde in 707 s. Principale 6.038 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14 superati. Totale 6.247/6.247 eseguiti e 35 saltati. Il rosso del terzo correttivo è chiuso con il registro originale.

`check:delegato` verde sui sette file assegnati modificati, comprese le fixture QA e cinque file di test vicini. Un avviso per il report della matrice già modificato all'avvio, rimasto identico. Il limite di due fork è imposto anche ai test interni con `VITEST_MAX_FORKS`. TypeScript eseguito separatamente.

### Non verificato e decisioni

Nessun browser reale, suite completa, build, audit completo, CI o deploy. Nessuna modifica di interfaccia. Nessuna operazione Git di scrittura. Nessuna decisione richiesta.

Candidato strumento: estendere la verifica automatica delle riaperture con due concedenti dello stesso ripetibile, controllando anche il grado e le copie rimaste dopo ogni rimozione.

### Checklist

1. Sì, prove rosse N1–N4 e controprove successive indicate sopra.
2. N.a., nessun nuovo testo dell'interfaccia.
3. N.a., nomi e unità invariati.
4. Sì, slug e identificativi Foundry in migrazione, selezione e rimozione.
5. Sì, soglie, voci future, discesa e risalita di livello.
6. N.a., nessuna voce situazionale.
7. N.a., nessuna modifica all'inventario.
8. Logica condivisa, test DOM della pagina, nessuna modifica di aspetto.
9. Sì, due riaperture, numero di copie e grado effettivo.
10. Sì, giri distinti e conteggi della griglia separati dalla matrice.
11. Sì, Player Core p. 252 e Player Core 2 p. 173, descrizioni delle concessioni nel report #794.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna nuova regola specifica per un talento.
14. Sì, file del brief e controlli collegati riportati sopra.
15. Sì, lettori elencati nei due report.
16. Sì, parità, ordine inverso, chiavi del piano e doppia rimozione.

## Esito

Verifica sul worktree `claude/codex-ripasso-794` con il correttivo #794 già presente. 14 rilievi corretti, 4 falsi sullo stato ricevuto, nessuno fuori ambito. Nessun commit.

| Rilievo | Esito | Intervento e motivo | Prova |
|---|---|---|---|
| 1 | Falso nello stato iniziale | `withoutRemovedFeat` usa già `grantsLeavingWith`. | Due General Training, Fleet resta al 1° togliendo il 5°. |
| 2 | Falso nello stato iniziale | La #794 ricostruisce solo i legami dei bonus senza fonte. | Titan Wrestler personale della Q09 resta dopo Wrestler Dedication. |
| 3 | Vero | `removeFeat` usa `findOpenSlotFeatIndex` per ignorare la concessione gratuita. | Con Quick Identification prima del posto, Academia Lore al 2° resta. |
| 4 | Vero | Anche il cambio di retaggio passa per il piano di rimozione prima del ricalcolo. | Elfo Antico Q22e, Inventor resta solo confermando lo stesso retaggio. |
| 5 | Falso nello stato iniziale | La rimozione in `grantOwnership.ts` è già transitiva. | Ancestral Paragon → General Training → Incredible Initiative, rimosso anche il +2. |
| 6 | Vero | `applyGrantedFeats` segue tutti i discendenti della copia sostituita e dei figli non riusati. | Via il +2 sia scegliendo Toughness sia cambiando la risposta nel piano. |
| 7 | Vero | `getFeatById` accetta anche l'ID salvato da `pickFeat`. | Cat Fall appena scelto, rimosso tramite ID Foundry. |
| 8 | Vero | Origini di Cat Fall corrette e confrontate con `getPickedFeatSource`. | DOM, general al 3° e skill al 1°. |
| 9 | Vero | Inserito Double Slice nel posto di prima classe vuoto in DC2. | Reach Spell in `secondClass`, Double Slice presente prima e dopo la rimozione. |
| 10 | Vero | Confronto di tutti gli ID rimasti e verifica delle premesse. | Q19b, Wizard Dedication, Incredible Initiative, tre talenti Eldritch Archer fino al 18°. |
| 11 | Vero | Ora lo stub verifica le opzioni. Nessuno dei sei retaggi dell'automa offre Diehard. | Q09, Toughness automatico al 1° e personale al 3°. Diehard su Umano Versatile. |
| 12 | Vero | Stub estesi a `choices` e `grantedItems`. | DOM, General Training con Fleet e Inventor Dedication con innovazione e Inventor. |
| 13 | Vero | Sostituita l'assegnazione diretta con `vi.stubGlobal` in beforeEach. | Confronto del flag React dopo ogni smontaggio con il valore iniziale. |
| 14 | Vero | Azzerati i comandi della finestra prima di riaprirla, tutti i riferimenti dopo il test. | Verifica del nuovo montaggio anche per la seconda apertura della riga concessa. |
| 15 | Vero | Asserzioni su ID, livello, posto e concedente oltre al conteggio. | Diehard al 1° da Versatile Human, test unitario e DOM. |
| 16 | Vero | Verifica del rango 4 mancante prima e con due slot inutilizzati dopo in entrambe le classi. | DC1 al 5° e 7°. |
| 17 | Vero | Scansione delle scritture in pick*, caso reale in CASES e classificazione dei file di assegnazione e trasferimento. | Falso scrittore con livello 99 intercettato, Dedizione e Inventor al 1° anche con PG al 20°. |
| 18 | Falso | Il commento usa già il carattere di ellissi `…`. | `featActions.ts`, documentazione di `selectionType`. |

## Test visti rossi prima del fix

`featActions.test.ts` sul codice iniziale, cinque rossi su 19 per i punti 3, 4, 6 (due percorsi) e 7. I punti 1, 2 e 5 erano già verdi. `grantedFeatLevels.audit.test.ts` iniziale, due rossi su 200 per `archetypeDedication.ts` assente in WRITER_FILES.

- DOM, punti 8 e 11. Le origini iniziali hanno fallito il confronto con la funzione del browser. I due vecchi casi con Diehard fallivano verificando le opzioni del retaggio. Sia il retaggio dell'automa sia quello dell'umano scelto per ordine di catalogo erano inadeguati.
- DOM, punti 13 e 14. Dopo lo smontaggio restavano il flag React a true, il personaggio e le callback. La verifica temporanea a fine prova era rossa nei 18 casi.
- Prove con guasti temporanei. Al punto 9 ho indirizzato Reach Spell alla prima classe. Al punto 10 ho lasciato sulla scheda a turno Wizard Dedication, Master Eldritch Archer Spellcasting e Incredible Initiative. Tutti e quattro i confronti indipendenti sono falliti.
- Al punto 12 ho escluso `grantedItems` dalle due selezioni, perdendo Fleet e Inventor. Al punto 15 ho sostituito Diehard con Toughness e usato il livello del personaggio. Rossi sia il test DOM sia quello unitario. Al punto 16 un massimo simulato di 99 per il Mago è stato rifiutato.
- Al punto 17 la scansione iniziale restituiva zero funzioni per le due dichiarazioni simulate. Il nuovo caso dell'Elfo Antico ha segnalato anche la concessione omessa.
- Secondo giro di guasti, cinque rossi mirati. Senza `choices` mancavano entrambe le risposte. Il Chierico con massimo 99 è stato rifiutato. Usando il livello del PG per il retaggio, il test del cavaliere ha trovato Diehard al 2° e l'audit ha trovato Inventor Dedication al 20° invece del 1°. Rimossi tutti i guasti.

## File e comportamento

`featActions.ts` usa il posto restituito da `findOpenSlotFeatIndex`, risolve slug e ID Foundry con `getFeatById` e rimuove le scelte del retaggio con lo stesso piano di «Svuota». `applyGrantedFeats` usa `grantsLeavingWith` sull'elenco prima della sostituzione. Le scelte riusate restano, quelle scartate portano via anche i figli. `rescueGrants` riassegna i bonus condivisi. Nessuna cancellazione in base al livello.

Il primo giro integrato ha dato 555/556. `importCycles.test.ts` ha rilevato un ciclo di 14 moduli dovuto all'import da `featSelection` in `archetypeDedication` della #794. Ho spostato le funzioni condivise di applicazione e rimozione in `grantOwnership.ts`, conservando le esportazioni da `featSelection.ts`. Anche `archetypeDedication.ts` usa ora lo stesso piano e lo stesso trasferimento di «Svuota» senza importare il ricalcolo. Le modifiche precedenti della #794 restano nel worktree.

Altri lettori controllati: `CharacterSheetPage`, `FeatBrowser`, `HeritageFeatModal`, `featOffers`, `featPlanChoices`, `backgroundItemFeats`, `archetypeDedication`, `clearFeatSlotConfirm`, `originGrants`, `heritageFeatChoices`, `featSlotUsage`, `recalcModifiers`, `characterUpdate`, `spellcastingInitializer` e `secondaryClassSpellcasting`.

## Riscontri nei dati

| Fonte | Frase della description Foundry e verifica |
|---|---|
| Player Core p. 64, General Training | «You can select this feat multiple times, choosing a different feat each time.» Una scelta per copia. |
| Player Core 2 p. 222, Wrestler Dedication | «gain the @UUID[Compendium.pf2e.feats-srd.Item.Titan Wrestler] skill feat». La copia personale precede la Dedizione. |
| Player Core p. 252, Additional Lore | «Each time you must select a new subcategory of Lore». Due scelte in posti distinti. |
| Player Core p. 47, Ancient Elf | «You gain the multiclass dedication feat for that class, even though you don't meet its level prerequisite.» La voce è del 1° livello. |
| Guns & Gears Remastered p. 49, Inventor Dedication | «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Inventor] skill feat». La concessione segue la Dedizione. |
| Player Core pp. 252 e 256 | Ancestral Paragon «You gain a 1st-level ancestry feat.» General Training «You gain a 1st-level general feat.» Incredible Initiative «You gain a +2 circumstance bonus to initiative rolls.» Il +2 scompare con la catena. |
| Retaggi nel catalogo | Defensive Automaton «You also gain the Toughness feat.» Versatile Human «Select a general feat of your choice for which you meet the prerequisites». |
| Player Core pp. 111 e 195 | Le tabelle del Chierico e del Mago non danno slot ordinari di rango 4 al 5° livello e ne danno due al 7°. |

## Comandi eseguiti

Primo giro dopo le correzioni di logica, 195/195 verdi in sette file. Le prove con guasti temporanei sono separate dal conteggio finale.

Stato integrato dopo la rimozione del ciclo, **595/595 verdi in 23 file** in 82,91 s. I due audit mirati sono in `src/utils` e usano la configurazione principale.

```text
npx vitest --run src/utils/featActions.test.ts src/utils/featSelection.test.ts src/utils/clearFeatSlotConfirm.test.ts src/utils/rimozioneConcessi.test.ts src/utils/planChoices.test.ts src/utils/heritageFeatPick.test.ts src/utils/originGrants.test.ts src/pages/CharacterSheetPage.featActions.dom.test.tsx src/utils/grantedFeatLevels.audit.test.ts src/utils/characterUpdate.test.ts src/utils/importCycles.test.ts src/utils/monkQiTradition.test.ts src/utils/repeatableGrantedFeats.test.ts src/utils/secondaryClassFeatSlots.test.ts src/utils/featSlotUsage.test.ts src/utils/customSlotRemoval.test.ts src/utils/backgroundRepeatableFeats.test.ts src/utils/characterAtLevel.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/concessioniCoppie.test.ts src/utils/archetypeDedication.test.ts src/utils/archetypeDedication.singleRemoval.test.ts src/utils/archetypeDedication.removal.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent
```

- `npx tsc -b --noEmit` e `npx eslint` sugli otto file TypeScript interessati, zero errori. `git diff --check` pulito.
- `check:delegato` verde sui 15 file del worktree, inclusi quelli della #794. Area, residui, tipi, lint su 13 file, fixture QA e 12 file di test vicini superati.

```text
npm run check:delegato -- --base lavoro/migliorie-6 --allow "docs/report/ripasso-794.md,docs/report/ripasso-795.md,src/components/desktop/SkillTrainingModal.positions.dom.test.tsx,src/components/desktop/SkillTrainingModal.tsx,src/utils/archetypeDedication.ts,src/utils/caselleAddestramento.test.ts,src/utils/rimozioneConcessi.test.ts,src/utils/skillTrainingSlots.ts,src/pages/CharacterSheetPage.featActions.dom.test.tsx,src/utils/characterUpdate.test.ts,src/utils/featActions.test.ts,src/utils/featActions.ts,src/utils/featSelection.ts,src/utils/grantedFeatLevels.audit.test.ts,src/utils/grantOwnership.ts"
```

test:guardie: verde in 525 s. `npm run test:guardie` ha eseguito le tre fasi in sequenza con due processi di test. Principale 95 file, 5.876 superati e 32 saltati. Audit con `vitest.audit.config.ts` 14 file, 195 superati e 3 saltati. Isolati 3 file, 14 superati. Totale 6.085 superati, 35 saltati, nessun fallimento. I conteggi si sovrappongono a quelli mirati e non vanno sommati. Il sandbox ha negato la lettura CIM dei processi e la richiesta di autorizzazione non è andata a buon fine. Prima dell'avvio `Get-Process` mostrava solo un processo Node inattivo da due giorni.

Non eseguiti suite completa, build, audit completo degli effetti, CI o deploy. Nessuna operazione Git di scrittura.

## Checklist

1. Sì, rossi indicati sopra. Le tre controprove di difetti già risolti erano verdi in partenza.
2. N.a., nessun nuovo testo per il giocatore.
3. N.a., nessun nome o unità a schermo cambiati.
4. Sì, slug e ID Foundry, con le risoluzioni del loader.
5. Sì, concessioni di livello 1 a PG 1 e 20 e rimozione esplicita di una fonte con talenti futuri.
6. N.a., nessuna nuova opzione situazionale.
7. N.a., inventario invariato.
8. Test DOM sulla pagina della scheda e funzioni condivise. Nessuna modifica di layout.
9. Sì, bonus all'iniziativa singolo prima della rimozione e assente dopo.
10. Conteggi dell'esecuzione integrata separati dai guasti provocati.
11. Sì, verifiche sopra. Nessun nuovo effetto di gioco.
12. N.a., advisor non disponibile.
13. N.a., nessun ampliamento di regole di singoli talenti.
14. Test mirati sul percorso dei talenti e sul salvataggio, come da brief.
15. Sì, lettori elencati sopra.
16. Sì, copie a livelli diversi, posti della seconda classe, tag e chiavi del piano.

## Da ricontrollare nel browser e limiti

Nessun intervento di aspetto. Pagina provata con happy-dom e finestre simulate, senza browser reale. I casi che valorizzano `choices` provano il contratto della callback. Oggi `FeatBrowser` passa `undefined` per quel parametro, mentre il piano salva le risposte. La catena di Ancestral Paragon è costruita con il vero `setFeatPlanChoice`. Il cambio di retaggio è verificato tramite `selectHeritage`, senza riparare retroattivamente vecchie schede che abbiano già perso la fonte.

Fuori dai file assegnati, `docs/MAPPA-APP.md` §2.9 e l'elenco `where` di GrantItem in `src/audit/ruleCoverage.json` possono indicare anche `grantOwnership.ts` per l'applicazione delle concessioni. `featSelection.ts` resta il punto d'ingresso. Nessun dato di gioco modificato.

## Advisor e decisioni richieste

Nessuna consultazione, strumento non disponibile. Nessuna decisione richiesta.

Candidato strumento: mutazioni che interrompono l'inoltro delle scelte o lasciano una concessione orfana nei test che confrontano pagina e funzioni.

## Secondo correttivo

Base `c7696e9a4` sul branch `claude/codex-ripasso-794`, senza commit.

### A. Rimozione dal piano (#795.3)

Il piano, la ricerca dell'indice e la sostituzione usano `featsForSlots` in `featSlotRows.ts`. Conservano la precedenza della Dedizione imposta e il riconoscimento delle voci vecchie dalla fonte. `occupiesFeatSlot` in `featSlotUsage.ts` esclude retaggio, bonus anche senza etichetta e specializzazione.

Completamento 2b (QA E1-4 e #795.3). Dalla riga concessa «Rimuovi» senza posto (`'no-slot'`, compatibile con il vecchio `-1`) toglie le copie personali e conserva la scelta del background. Se il posto del piano è vuoto (`undefined`) o contiene un altro talento, `featActions` ferma la rimozione prima del ricalcolo e del salvataggio.

General Training dice «You can select this feat multiple times, choosing a different feat each time.» Con Fleet del retaggio, tolto il talento del 1°, restano la scelta del 5° e il +2 all'iniziativa. Provati anche background, specializzazione, Dedizione e bonus prima del posto. Primo giro dopo il fix con `featActions`, DOM, `featSlotUsage`, `featSelection` e `importCycles` verde, 66/66.

### B. Attribuzione di Additional Lore alla riapertura

In `archetypeDedication.ts` la migrazione e la rimozione diretta confrontano le corrispondenze fra copie e concessioni. Le etichette già presenti e le chiavi del piano hanno precedenza. Una Conoscenza incompatibile con quella fissa esclude l'abbinamento. A seguire contano il tipo di posto e il livello. Una parità tra fonti o troppe copie indistinguibili per la stessa concessione lasciano la scelta senza etichetta.

Le descrizioni distinguono «for Dueling Lore» del Duellante e «choosing from among Cheliax Lore, Devil Lore, Hell Lore, or a Lore associated with your house» del Rampollo. R7d verifica la casella ancora modificabile, la reintegrazione di Dueling e il grado leggendario di Devil dopo la rimozione. R7e confronta due concessioni libere anche senza il tipo di posto. `rimozioneConcessi` e `repeatableGrantsOnOpen` verdi, 75/75.

### C. Talenti aggiuntivi nel posto di classe (#800 N1)

Player Core 2, pp. 173 e 185. Un talento scelto tramite l'elenco aggiuntivo dell'archetipo conta per la Dedizione. Per l'Arciere l'elenco comprende Assisting Shot al 4° e Running Reload al 6°. La regola è nell'elenco del manuale, la descrizione Foundry di Archer Dedication rimanda alla voce Archer. Verificati anche i tratti di classe nei JSON.

`canBeAdditionalFeat` in `archetypeDedication.ts` usa il posto e i tratti insieme all'elenco della Dedizione. La scheda non memorizza quale offerta sia stata scelta. Se il talento è nativo della classe di quel posto, lo considero di classe. In un posto d'archetipo continua a contare per l'archetipo. Con il Ladro il contatore raggiunge 3, il Cavaliere all'8° è regolare e togliendo l'Arciere escono entrambi i talenti. Il Monaco tiene Crushing Grab. Primo giro con `dedicationRule` e `archetypeDedication` verde, 199/199.

### Test visti rossi prima del fix

- `featActions.test.ts` › Fleet del retaggio, background davanti alla copia personale e indice mancante. Per la specializzazione il test era già verde. Le due prove con Wrestler Dedication e Deceptive Tactics, rafforzate con i GrantItem reali, hanno rilevato che rimuovere Skill Mastery cambiava da 3 a 2 anche il conteggio sulla scheda in ingresso. Gli aggiornamenti incrementali delle Dedizioni ora copiano la mappa in aggiunta e rimozione.
- `rimozioneConcessi.test.ts` › R7d rosso nelle quattro permutazioni, con Devil al Duellante e copia vuota al Rampollo. R7e rosso in entrambi gli ordini. Aggiunti dopo il fix il confronto per solo livello e R7f sulla parità tra più copie.
- `dedicationRule.test.ts` › «counts both additional feats for the Rogue» restituiva 1, «accepts Cavalier Dedication at level 8 in the plan and picker» segnalava il Cavaliere e «removes both feats with the Dedication» lasciava due voci. La controprova del Guerriero era già verde. Aggiunta dopo il fix la seconda classe.

Altri lettori controllati: `CharacterSheetPage`, `openedFeatTarget`, `applyFeatSelection`, `customSlotRemoval`, `prepareStoredCharacter`, `addMissingRepeatableGrants`, `getFeatPlanChoices`, `grantOwnership`, `recalculateDedicationTracking`, `findIrregularDedications`, `canSelectFeatWithDedicationConstraint` e `featOffers`. Il selettore delle offerte e gli incantesimi della #800 restano fuori dai file assegnati.

La pagina passa già l'indice della riga oppure le coordinate del posto. `rimozioneConcessi.test.ts` ora usa la stessa azione della pagina. Il banco `src/certificazione/misura/costruzione.ts`, fuori area, continua a usare il valore compatibile `-1` dalla riga concessa.

### Comandi eseguiti

Nel primo giro del secondo correttivo i test indicati nel brief erano verdi, 238/238 su 11 file. `check:delegato` era verde sui dieci file di quel diff. I conteggi dei diversi giri si sovrappongono.

```
npx vitest run rimozioneConcessi src/utils/archetypeDedication dedicationRule featActions importCycles --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent
npm run check:delegato -- --base c7696e9a4 --allow "src/utils/archetypeDedication.ts,src/utils/backgroundItemFeats.ts,src/utils/dedicationRule.test.ts,src/utils/featActions.test.ts,src/utils/featActions.ts,src/utils/featSelection.ts,src/utils/featSlotRows.ts,src/utils/featSlotUsage.ts,src/utils/rimozioneConcessi.test.ts,docs/report/ripasso-795.md"
```

Prima del completamento 2b il giro integrato ha dato 744/745 su 30 file. Ho riprodotto il rosso «senza un posto» di `backgroundRepeatableFeats.test.ts` senza modificare il file. Anche la nuova prova DOM falliva perché restavano desert e forest insieme a mountain. La controprova del posto occupato da un altro talento era già verde.

```
npx vitest run featActions featSelection.test.ts featSlotUsage rimozioneConcessi archetypeDedication dedicationRule importCycles repeatableGrantsOnOpen repeatableGrantedFeats characterAtLevel.test.ts secondaryClassFeatSlots customSlotRemoval plannerFutureLevelSlots backgroundRepeatableFeats dedicationTrackingStale clearFeatSlotConfirm loreGrantedDedication grantedLoreLevel dedizioniLoreFisse itemArchetypeRemoval classFeatureGrantedFeats secondaryClassGrantedFeats --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent
```

Dopo il completamento 2b il giro integrato qui sopra è verde, **747/747 su 30 file**, inclusi i 23 test di `backgroundRepeatableFeats`, i 26 di `featActions` e i 19 DOM della pagina. Superati anche `npx tsc -b --noEmit`, `npx eslint` sui dieci file TypeScript e `git diff --check`.

`test:guardie` verde in 466 s. Superati 5.876 test nella fase principale, 195 nella fase di audit e 14 negli isolati, per 6.085 superati e 35 saltati. I conteggi si sovrappongono al giro integrato.

`check:delegato` verde sugli 11 file del diff contro `c7696e9a4`. Superati anche il controllo delle fixture QA e gli 11 file di test associati alle modifiche.

```
npm run check:delegato -- --base c7696e9a4 --allow "src/pages/CharacterSheetPage.featActions.dom.test.tsx,src/utils/archetypeDedication.ts,src/utils/backgroundItemFeats.ts,src/utils/dedicationRule.test.ts,src/utils/featActions.test.ts,src/utils/featActions.ts,src/utils/featSelection.ts,src/utils/featSlotRows.ts,src/utils/featSlotUsage.ts,src/utils/rimozioneConcessi.test.ts,docs/report/ripasso-795.md"
```

### Checklist

1. Sì, rossi iniziali di A, B e C descritti sopra. Controprove e aggiunte successive indicate separatamente.
2. N.a., nessun nuovo testo.
3. N.a., nessuna modifica ai nomi.
4. Sì, slug e identificativi Foundry in selezione, riapertura e rimozione.
5. Sì, prove con scelte a livelli diversi, discesa e risalita di livello.
6. N.a., nessuna voce situazionale.
7. N.a., inventario invariato.
8. Logica condivisa e test DOM della pagina. Nessun CSS o layout toccato.
9. Sì, bonus all'iniziativa presente una sola volta e riapertura ripetuta di Devil.
10. Sì, esiti distinti per esecuzione.
11. Sì, Player Core 2 e descrizioni controllati come indicato sopra.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna nuova regola specifica per singoli talenti.
14. Test del brief estesi ai lettori collegati, compresa la guardia del background.
15. Sì, lettori elencati sopra.
16. Sì, copie a livelli e posti diversi, ordine inverso e ambiguità tra concedenti e tra copie.

### Non verificato

Il sandbox ha negato il conteggio CIM dei processi e la richiesta di autorizzazione è fallita. Prima di `test:guardie` ho verificato con `Get-Process` che i processi Node di progetto fossero terminati.

Nessun browser reale, suite completa, build, audit completo, CI o deploy. Nessun comando Git di scrittura.

Candidato strumento: confrontare automaticamente la voce indicata da ciascuna riga del piano con quella identificata dal selettore per lo stesso posto.

## Terzo correttivo

### Esito

Parziale su `claude/codex-ripasso-794`, base `afcea86c5`. D1–D4 e le cinque regressioni del primo giro superano i test mirati. Stop richiesto dal brief per una guardia preesistente diventata rossa. Nessun atteso del QA modificato. Nessun commit.

**Blocco per il coordinatore.** `src/utils/featLevelReaders.audit.test.ts:277–282` › «ogni file che chiama getActiveFeats e' in READERS con il numero esatto di chiamate». La riga 72 di `READERS` dichiara quattro chiamate per `utils/archetypeDedication.ts`, come in `afcea86c5`. Il worktree ne contiene sei. Le due aggiunte, già nel diff del giro interrotto, sono a riga 440 in `updateDedicationTrackingOnAdd` (cerca la copia nel posto al livello di acquisto) e a riga 614 in `removeDedicationAndArchetypeFeats` (ricostruisce le Dedizioni del piano per attribuire le copie). Entrambe riguardano il piano anche sopra il livello attuale. Il registro è fuori area. Nessuna modifica alla guardia o al codice dopo il rosso. Resta da decidere se autorizzare l'aggiornamento del registro o riorganizzare le letture del piano.

### File e comportamento

In `src/utils/archetypeDedication.ts` conteggio, verifica e rimozione passano per `owningArchetype`. Prevale l'appartenenza ordinaria, anche se il livello salvato è inferiore a quello stampato. Per le offerte aggiuntive controllo classe e tratti personalizzati, livello di acquisizione e soglia dell'offerta. Vince la prima Dedizione idonea, in ordine salvato a parità di livello. Quando il posto personalizzato ha già tolto la Dedizione recupero il conteggio precedente o, se assente, uso il livello della definizione. In quest'ultimo caso il chiamante non trasmette il livello effettivo.

Griglia in `src/utils/archetypeDedication.test.ts`, 56 celle. Le 48 per Tiro di Supporto incrociano quattro classi, livelli 2/4/6, Arciere prima/dopo, una/due Dedizioni. Quattro per Carica Calpestante e quattro per Basic Wizard Spellcasting provano entrambi gli ordini. Ogni caso verifica la rimozione separata di ciascuna Dedizione. Per decisione del coordinatore nella nuova griglia Carica al 12° rimane del Cavaliere anche con il Signore dei Mammut preso prima. Basic Wizard Spellcasting richiede «Wizard Dedication», Spellshot vale per il prerequisito («This feat counts as … for the prerequisites of …»).

Player Core 2, pp. 173 e 185, distingue il livello dell'offerta aggiuntiva da quello ordinario. L'Arciere offre Tiro di Supporto al 4°. Il JSON di Carica Calpestante richiede «Cavalier Dedication» e la tabella del Signore dei Mammut la offre al 12°.

Per D2 `featSelection.ts` confronta le aggiunte proposte con le parità individuate da `linkLegacyGrants`. Ogni bonus conteso copre una sola concessione. Quando anche la copia vuota è indistinguibile, resta senza concedente e con le stesse informazioni di livello e posto del bonus originario. Un'etichetta inventata assegnerebbe Devil all'altra fonte per esclusione alla seconda apertura. I casi con posto riconoscibile mantengono le due etichette distinte.

Per D4 `CharacterSheetPage.tsx` passa ai sei selettori la rimozione soltanto se esiste una voce aperta. Su un posto occupato il giocatore può selezionare un talento diverso già acquistato. Se la rimozione è respinta, la pagina mostra il nome e l'avviso esistente `feats.lockedEntry`, poi ignora la chiusura automatica di quel clic. Il giocatore può ancora scegliere o chiudere. Nessuna modifica a `FeatBrowser.tsx` o ai dizionari.

Altri lettori controllati: `featOffers`, `featSelection`, `featActions`, `customSlotRemoval`, `findIrregularDedications`, `recalculateDedicationTracking`, `prepareStoredCharacter`, `applyGrantedFeats`, `FeatBrowser`, `hasOnlyGrantedCopies`, `findOpenSlotFeatIndex`.

### Test visti rossi prima del fix

`CharacterSheetPage.featActions.dom.test.tsx › D4` ha mostrato «Rimuovi» anche dal posto vuoto del 4° e nessun avviso da quello occupato da Medicina di Battaglia. Entrambe le prove usano il vero `FeatBrowser` con happy-dom e verificano anche la rimozione riuscita dal 2°. Dopo il fix 47/47 sui due file `featActions`.

`featSelection.test.ts › D2` ha riprodotto le tre copie in tutti e quattro i casi senza posto identificabile. Otto controlli con posto noto già verdi. Dopo il fix 122/122 su `featSelection.test.ts`, `rimozioneConcessi`, `repeatableGrantsOnOpen`, `backgroundRepeatableFeats`. Le 12 combinazioni R7e passano per `prepareStoredCharacter` due volte.

`archetypeDedication.test.ts › D1/D3: appartenenza nel posto di classe` ha dato 36 rossi e 16 controlli verdi prima della modifica. Dopo la modifica erano verdi tutte le 52 celle iniziali, ma il giro esteso ha rilevato cinque regressioni.

| Test preesistente | Atteso | Osservato |
|---|---|---|
| `archetypeDedicationInactive.test.ts:75` | Mago con 2 talenti | 1 |
| `archetypeDedicationInactive.test.ts:84` | Manca 1 talento | Ne mancano 2 |
| `archetypeDedication.duplicate.test.ts:33` | Conteggio 2 dalla Dedizione al 1° | 1 |
| `archetypeDedication.duplicate.test.ts:47` | Nessuna irregolarità | Bardo irregolare |
| `archetypeDedication.singleRemoval.test.ts:63` | Nessun talento dopo la rimozione del posto personalizzato | Rimane una voce |

Nei primi quattro casi il controllo sul livello ordinario esclude Basic Wizard Spellcasting al 2° anche per il Mago, perché appare anche nella lista aggiuntiva di Spellshot. Nel quinto `removeExtraFeatSlot` ha già tolto la Dedizione quando chiama la rimozione dell'archetipo e manca il conteggio salvato da cui recuperarla.

### Comandi eseguiti

```
npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent src/utils/archetypeDedication.test.ts -t "D1/D3"
npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent src/utils/archetypeDedication dedicationRule customSlotRemoval itemArchetypeRemoval dedicationTrackingStale featAvailabilityMythic
```

Primo giro esteso con 187/192 test verdi su 11 file. Alla ripresa, quattro celle rosse prima della correzione (Carica al 12° e tre casi del Mago), poi 196/196 verdi sugli stessi 11 file. Advisor non disponibile.

Giro integrato con 573/573 verdi in 29 file, compresi i test del brief e `importCycles`. TypeScript ed ESLint senza errori. I conteggi dei giri si sovrappongono.

```
npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent src/utils/archetypeDedication dedicationRule customSlotRemoval itemArchetypeRemoval dedicationTrackingStale featAvailabilityMythic src/utils/featSelection.test.ts rimozioneConcessi repeatableGrantsOnOpen backgroundRepeatableFeats featActions importCycles archetypeActiveReaders classArchetypeDedication.test.ts FeatBrowserDedicationFollowUp src/utils/__reference__/dedications.test.ts src/utils/featAvailability.test.ts itemArchetypeSelection mythicDestiny.test.ts dedicationSpellcastingList prereqValidatorFeatNames dormantSlots
npx tsc -b --noEmit
npx eslint src/pages/CharacterSheetPage.tsx src/pages/CharacterSheetPage.featActions.dom.test.tsx src/utils/archetypeDedication.ts src/utils/archetypeDedication.test.ts src/utils/featSelection.ts src/utils/featSelection.test.ts
```

Il sandbox ha negato l'accesso a CIM e la richiesta di autorizzazione non è andata a buon fine. Prima di `test:guardie`, `Get-Process` ha mostrato soltanto il processo Node del runtime di Codex, avviato il 13 dicembre.

test:guardie: rosso in 478 s. `npm run test:guardie` ha completato le tre fasi in sequenza. Principale con 6.037 superati, un fallimento in `featLevelReaders.audit.test.ts` e 32 saltati. Audit con 195 superati e 3 saltati. Isolati con 14 superati. Totale guardie 6.246/6.247 eseguiti verdi e 35 saltati. Il totale dei test mirati è separato.

### Checklist

1. Sì, rossi e controprove descritti sopra.
2. Sì, avviso esistente in IT e EN, nessuna nuova chiave. Il DOM controlla la chiave.
3. Sì, nome localizzato con `useLocalizedName`.
4. Sì, slug e identificativi Foundry in griglia, riapertura e rimozione.
5. Sì, prove sotto, alla soglia e sopra il livello dell'offerta e prove di discesa e risalita.
6. N.a., nessuna voce situazionale.
7. N.a., nessun dato di inventario.
8. Pagina condivisa, DOM provato e verifica visiva da fare alle due larghezze. Nessun CSS toccato.
9. Sì, seconda apertura con stesso numero di copie e stesse scelte.
10. Sì, conteggi separati per esecuzione.
11. Player Core 2 e descrizioni richiamati sopra. Le scelte di attribuzione seguono il brief aggiornato.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna nuova regola specifica per singoli talenti.
14. Sì, test richiesti e lettori collegati a conteggi, selettore e rimozione.
15. Sì, lettori elencati sopra.
16. Sì, doppie Dedizioni, sovrapposizioni di offerte e bonus indistinguibili.

### Da ricontrollare nel browser

A 1440 e 375 px aprire `QLV-16-spadaccino-L5` (Acrobazia addestrata, posti di abilità del 2° e 4° vuoti). Dal piano aprire «Talento di abilità» del 2°, cercare «Caduta del Gatto» e premere «Seleziona». Aprire il posto del 4° ed evidenziare «Caduta del Gatto». «Rimuovi» deve essere assente. Chiudere e riaprire la riga del 2° (su mobile «Modifica» dal dettaglio). «Rimuovi» deve svuotare solo il posto del 2°.

### Non verificato

`check:delegato` non avviato per lo stop al rosso. Comando previsto alla ripresa

```
npm run check:delegato -- --base afcea86c5 --allow "src/pages/CharacterSheetPage.tsx,src/pages/CharacterSheetPage.featActions.dom.test.tsx,src/utils/archetypeDedication.ts,src/utils/archetypeDedication.test.ts,src/utils/featSelection.ts,src/utils/featSelection.test.ts,docs/report/ripasso-795.md"
```

Nessun browser reale, suite completa, build, audit completo, CI o deploy. Candidato strumento: confrontare le azioni disponibili nel selettore reale con il risultato della stessa azione sulla scheda a ogni apertura da un posto o da una riga.

## Rossi della CI

PR #801, base `afcea86c5`, con il terzo correttivo già presente nel worktree.

### Test visti rossi prima del fix

- `concessioniCoppie.test.ts` › «piano e scheda concordano sulle sostitutive», 6/7 verdi nel file. Il test si fermava su `null.feats` prima del confronto. La voce scelta nel posto Archetipo Gratuito era marcata `source: 'bonus'`. Per `occupiesFeatSlot` un bonus non occupa il posto, quindi «Svuota» restituiva `null`. La fixture ora ottiene la fonte da `getPickedFeatSource(feat, 'class')`, come i due selettori. Restano invariati le coppie, gli ordini, i livelli, le rimozioni e tutti gli attesi. Dopo la correzione 7/7 verdi.
- `archetype-testmatrix.audit.test.ts` › «nessun finding non classificato», 11/12 verdi nel file. Dei 60 casi di `REMOVE_LOSES_FEATS` segnalati in CI ne restavano 9. Altri rilievi sul worktree erano `REMOVE_LEAVES_FEATS` ×7, `REMOVE_LEAVES_MEMBERS` ×2 e `REMOVE_RESIDUE` ×1.

### Verifiche sulle Dedizioni

La matrice usava sempre un Mago per provare le copie native. Per esempio, Slam Down è del Guerriero ed è offerto dal Mauler al 4°. Sul Mago del test, preso al 4°, usciva correttamente con il Mauler. Il terzo correttivo proteggeva già le copie native. Per ogni offerta di classe la matrice prova ora la conservazione con una classe presente nei tratti, al livello stampato e quando l'offerta è disponibile. Prova anche la rimozione nello stesso tipo di posto con una classe estranea. Non c'è più il limite dei primi tre talenti di classe per Dedizione.

La vecchia ricerca del primo archetipo compatibile attribuiva anche i successori di un talento aggiuntivo a chi offriva quel talento. Per esempio, Spellshot offre Expert Wizard Spellcasting ma non Master Wizard Spellcasting. I gruppi seguono ora l'appartenenza ordinaria. La prova sul Guerriero con Archetipo Gratuito verifica anche le offerte esplicite delle altre Dedizioni al livello indicato nell'elenco. Player Core 2, pp. 173 e 185, distingue il livello dell'offerta da quello ordinario. La regola è nell'elenco dell'archetipo. Nessuna modifica alle regole dei singoli talenti.

Altri lettori controllati: `FeatBrowser`, `CharacterSheetPage`, `featActions`, `featsForSlots`, `clearableSlotFeats`, `clearFeatSlotType`, `getFeatPlanChoices`, `recalculateSkills`, `isFeatOfArchetype`, `owningArchetype`, `recalculateDedicationTracking`, `removeDedicationAndArchetypeFeats`.

### Comandi eseguiti

```
npx vitest run src/utils/concessioniCoppie.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent src/utils/archetypeDedication dedicationRule customSlotRemoval itemArchetypeRemoval dedicationTrackingStale featAvailabilityMythic src/utils/featSelection.test.ts rimozioneConcessi repeatableGrantsOnOpen backgroundRepeatableFeats featActions importCycles archetypeActiveReaders classArchetypeDedication.test.ts FeatBrowserDedicationFollowUp src/utils/__reference__/dedications.test.ts src/utils/featAvailability.test.ts itemArchetypeSelection mythicDestiny.test.ts dedicationSpellcastingList prereqValidatorFeatNames dormantSlots src/utils/featSlotUsage.test.ts src/utils/clearFeatSlotConfirm.test.ts src/utils/qaFixtures.test.ts
npx vitest run --config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent
npx tsc -b --noEmit
npx eslint src/audit/archetype-testmatrix.audit.test.ts src/utils/concessioniCoppie.test.ts src/pages/CharacterSheetPage.tsx src/pages/CharacterSheetPage.featActions.dom.test.tsx src/utils/archetypeDedication.ts src/utils/archetypeDedication.test.ts src/utils/featSelection.ts src/utils/featSelection.test.ts
npm run check:delegato -- --shared --no-tsc --allow "src/audit/archetype-testmatrix.audit.test.ts,src/utils/concessioniCoppie.test.ts,docs/report/ripasso-795.md,docs/audit/archetype-testmatrix.md"
npm run test:guardie
```

- Suite mirata principale, 33 file e 4.100 test superati in 88 s. Comprende i 573 del terzo correttivo, i 7 di `concessioniCoppie`, 41 su «Svuota» e occupazione dei posti e 3.479 delle fixture QA. Altri 32 test delle fixture sono saltati.
- Matrice, 12/12 verdi anche dopo aver aggiunto la controprova sotto la soglia dell'offerta per la classe estranea. Ultimo giro in 121 s. Il risultato generato in `docs/audit/archetype-testmatrix.md` redistribuisce i talenti tra i gruppi ordinari e mantiene tutte le 237 Dedizioni e i 2.211 talenti. Zero rilievi, `KNOWN_BUGS` invariato.
- Totale dei due file della CI e dei 29 del terzo correttivo, 592/592. Compresi i tre file di controllo in più, 4.112/4.112 eseguiti. I giri ripetuti non si sommano.
- ESLint senza errori sugli otto file TypeScript e TSX, compresi i sei già modificati all'avvio.
- `npx tsc -b --noEmit` verde. Il progetto esclude `src/audit` dal controllo dei tipi. Per la matrice valgono ESLint e l'esecuzione con la sua configurazione Vitest.
- `check:delegato` verde. Controllo dei tipi eseguito separatamente. L'avviso di area riguarda i sei file preesistenti del terzo correttivo, lasciati intatti. La prova delle fixture QA e quella delle coppie sono ripetizioni dei test già contati.
- test:guardie: rosso in 528 s, 6.246/6.247 eseguiti verdi e 35 saltati. Principale 6.037 superati, 1 fallito e 32 saltati. Audit 195 superati e 3 saltati. Isolati 14 superati. L'unico rosso è quello già documentato nel terzo correttivo, `src/utils/featLevelReaders.audit.test.ts:277`. Le sei letture del piano in `archetypeDedication.ts` sono ancora quattro nel registro a riga 72. Il registro è fuori dai due interventi del brief. Nessuna modifica alla guardia. Per il controllo dei processi ho usato `Get-Process` dopo il diniego di CIM e il fallimento della richiesta di autorizzazione. Prima delle guardie era presente soltanto Node del runtime Codex.
- `git diff --check` verde. Nessun commit, push o cambio di branch. Nessuna esecuzione remota della CI, suite completa, build o prova nel browser.

### Checklist

1. Sì, entrambi i rossi riprodotti sul worktree prima di correggere le fixture.
2. N.a., nessun testo dell'interfaccia aggiunto.
3. N.a., nessun cambiamento alle etichette.
4. Sì, il selettore salva l'ID Foundry e la matrice rimuove per slug.
5. Sì, livelli dell'offerta e ordinario, oltre ai passaggi di livello della matrice.
6. N.a., nessun effetto situazionale.
7. N.a., inventario invariato.
8. N.a., nessun componente o CSS modificato in questo giro.
9. Sì, le scelte senza casella non incidono sui gradi e quelle visibili contano.
10. Sì, conteggi dei giri distinti e report della matrice rigenerato.
11. Sì, controllo sull'elenco del Player Core 2 indicato sopra. Nessun nuovo effetto da implementare.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna estensione del comportamento di un talento.
14. Sì, i due file del brief, il giro integrato precedente e i test adiacenti su posti e rimozione.
15. Sì, lettori riportati sopra.
16. Sì, entrambe le provenienze nello stesso tipo di posto e coppie con abilità in comune.

## Ultimo correttivo della #801

- D2: il test in `dedicationRule.test.ts`, rosso prima della correzione, ora conferma che la Dedizione del Detective Palatino concessa automaticamente all’Investigatore al 2° fa segnalare la Dedizione dell’Agente della Società dei Cercatori al 4° solo con `countClassArchetypeDedications` attiva. Verifiche mirate verdi, 125/125.
- D2 completato. Con `countClassArchetypeDedications` attiva, `dedicationPlan` ed `evaluateDedications` usano le stesse voci filtrate da `isTrackedEntry`. Esoteric Spellcasting al 4° e Palatine Enchantment al 6° chiudono il vincolo del Detective Palatino e l’Agente all’8° è regolare. Test rosso prima del fix, poi 165/165 verdi, anche con l’opzione spenta. Altri lettori controllati: `sameLevelReorderingResult` e `pruneGrantedDedicationTracking`.
- D1: solo con Archetipo Gratuito, rinviato alla fase delle varianti (analisi-801.md del revisore).
