# Revisione #794: bug-banco-1, rimozione dei concessi e caselle «Scelta N» (claude/fix-bug-banco-1)

Punta `8e90c8ed4`, merge-base con `origin/lavoro/migliorie-6`: `fa03252e4`. Due commit (`96f39fab8`, `8e90c8ed4`).

Revisione in sola lettura. Prima il diff, il report del delegato solo alla fine. Per provare gli scenari ho usato due worktree staccati nello scratchpad: uno alla punta della PR e uno al merge-base. Ho fatto girare lo stesso file di prova su tutti e due, per separare le regressioni dai difetti preesistenti. Nessun file del repo è cambiato, tranne questo report.

## Esito: 0 bloccanti, 0 alte, 0 medie, 3 basse (1 regressione su schede vecchie, 2 preesistenti o di documentazione)

La regola unica in `grantOwnership.ts` regge gli scenari richiesti: ordine di presa, livello abbassato e rialzato, riapertura (slug e `_id`), Doppia Classe, archetipo libero, slot in più, concessi di eredità e background. Il test cambiato in `planChoices.test.ts` è corretto, non piegato per avere il verde. I lettori di `manualSkillTraining` reggono `''`. **Si può unire dopo la CI.** B1 va deciso (accettarlo o fare un piccolo correttivo); B2 e B3 possono andare in un lotto dopo.

## Rilievi

### B1 (bassa, regressione solo su schede vecchie): un concesso senza `grantedBy` resta orfano quando si toglie la Dedizione
- **Prima:** `removeDedicationAndArchetypeFeats` toglieva anche per nome del `GrantItem`.
- **Ora:** toglie solo per `grantedBy`.
- **Prova (R1)** con Alchemist Dedication più `alchemical-crafting|bonus` senza `grantedBy`, sulla scheda riaperta:
  - sul merge-base, dopo la rimozione della Dedizione: `[]`;
  - sulla PR: `['alchemical-crafting|bonus|2|-']`, cioè il talento resta con i suoi effetti (le formule).
- **Quante schede tocca:** queste voci esistono, lo dice il commento di `alchemicalCraftingFormulas.ts:60`, «Legacy bonus entries can lack grantedBy».
- **Il delegato lo sa:** è nella sezione «Decisioni» («restano rimovibili a mano»). L'ho verificato (prova R1 estesa): la voce rimasta è `{"featId":"alchemical-crafting","level":2,"source":"bonus","slotType":"archetype"}`, `isGrantedFeatEntry` e `hasOnlyGrantedCopies` sono `false`, e «Rimuovi» la toglie.
- **Effetto a schermo:** senza `grantedBy`, `occupiesFeatSlot` (`featSlotUsage.ts:115`) la conta come voce che occupa uno slot. Lo slot di archetipo del 2°, liberato dalla Dedizione, dovrebbe quindi mostrare Alchemical Crafting (dedotto dal codice, non visto nel browser). È visibile e si toglie a mano: il prezzo è un talento in più, non uno perso, quindi la gravità resta bassa.
- **Se si vuole chiudere**, un ripiego stretto nella sola rimozione della Dedizione. Si tolgono per nome del `GrantItem` solo le voci che hanno insieme:
  - `source === 'bonus'`;
  - nessun `grantedBy`;
  - `!isGrantedFeatEntry` (cioè non le voci del background, che `backgroundItemFeats.ts:82` crea con `source: 'bonus'` e senza `grantedBy`).
- **Il ripiego non rompe le copie prese a mano.** Il selettore (`FEAT_PICKER_SLOT`, `CharacterSheetPage`) non crea mai voci con `source: 'bonus'`. Tutti gli altri produttori di `bonus` che ho guardato scrivono `grantedBy` (anche `kineticistJunctionSelection.ts:124`). Quindi D5 e D8 resterebbero verdi. Non ho controllato a fondo le strade di importazione. **Decisione del coordinatore.**

### B2 (bassa, preesistente e non peggiorata): «Rimuovi» non passa la concessione condivisa all'altro concedente; «Svuota» invece sì
Prove R2 e R3, identiche sul merge-base e sulla PR:
- **R2:** due AGT, al 13° e al 17°, scelgono tutte e due Robustezza (non ripetibile: la seconda concessione salta). Tolgo l'AGT del 13° e Robustezza sparisce, anche se l'AGT del 17° la sceglie ancora. Riaprire la scheda non la rimette.
- **R3:** Alchemist Dedication più un AGT che sceglie Alchemical Crafting. Tolgo la Dedizione e Alchemical Crafting sparisce. Con «Svuota» sull'archetipo, invece, il talento passa all'AGT (`alchemical-crafting|bonus|13|advanced-general-training`, `rescueGrants`).

È il secondo «visto di passaggio» del delegato: **è vero**. La causa è che `grantsLeavingWith` non passa per `rescueGrants`/`featsGrantedBy`.

Collegato: la riga nuova di `MAPPA-APP.md` dice «Una strada di rimozione nuova passa di lì», ma le altre strade che tolgono per identificativo del concedente restano fuori dalla regola:
- «Svuota»: `planGrantedFeatRemoval` → `collectGrantedFeats` (`featSelection.ts:680`), che poi salva le concessioni con `rescueGrants`;
- la sostituzione di un talento: `isReplacedGrant` in `applyGrantedFeats` (`featSelection.ts:82`, guarda solo id, livello e `choiceParentId`);
- il cambio di scelta dell'eredità (`heritageFeatChoices.ts:51`);
- gli orfani degli archetipi di classe (`classArchetypeDedication.ts:210`).

La mappa dovrebbe nominarle, altrimenti la riga si legge come «regola unica».

Correttivo consigliato, in un lotto a parte: in `withoutRemovedFeat` e `removeDedicationAndArchetypeFeats` far passare il risultato di `grantsLeavingWith` per `rescueGrants`, come fa «Svuota».

Rispetto al merge-base la PR **migliora** due casi:
- R2, togliendo l'AGT del 17°: prima spariva la Robustezza del 13°, ora resta;
- R4, con il livello abbassato a 15, la rimozione dell'AGT del 17° e il rialzo: prima si perdeva Robustezza, ora resta.

### B3 (bassa, preesistente, non della PR): concessi persi quando si aggiunge un'altra copia allo stesso livello
Primo «visto di passaggio»: **è vero, riprodotto (R5)**. AGT al 13° nello slot di stirpe con Robustezza, poi un secondo AGT al 13° in uno slot generale in più, con Additional Lore scelto dal selettore. Risultato: `['advanced-general-training|ancestry|13', 'advanced-general-training|general|13', 'additional-lore|bonus|13|advanced-general-training']`, cioè **Robustezza è persa**.
- **Causa:** l'aggiunta, non la rimozione. In `applyGrantedFeats` (`featSelection.ts:81`), `isOwnGrant` riconosce le concessioni di un talento ripetibile da `grantedBy` più il livello, più `choiceParentId` solo se c'è. Così la seconda copia prende come proprie le concessioni della prima e le scarta.
- **Rapporto con il fix:** è la stessa famiglia di cause (proprietà della concessione dedotta da id e livello), ma la regola nuova copre solo la rimozione.
- **Uso reale:** servono due slot dello stesso livello, quindi è raro.

### Finestra «Lingue» (terzo «visto di passaggio»)
**Vero, ma cosmetico e con una causa diversa.** `CharacterChoiceModal.tsx:263` salva `values.filter(Boolean)`, quindi una lingua messa nella casella 3 con la 1 e la 2 vuote torna nella casella 1 alla riapertura. Tutte le caselle hanno le stesse opzioni (`availableLanguages(fixed, …)`), quindi lo spostamento non cambia nulla nelle regole né nelle lingue conosciute. È lo stesso schema delle «Scelta N», ma in un altro codice.

## Le domande del brief

### Funzioni cambiate e scenari
| Funzione | Scenari provati (miei e del delegato) | Esito |
|---|---|---|
| `grantsLeavingWith` / `givers` | ordine inverso (D3, E5); livello abbassato e rialzato (D6, E6, R4); riapertura slug/`_id` (D2, D5, E4); Doppia Classe (D9, E11); copie indistinguibili (E8); concedente doppio, giocatore più origine (D10 per l'eredità; R3) | regge; vedi B2 |
| `removeDedicationAndArchetypeFeats` | catena (Vigilante, nei test preesistenti), D11 su ogni Dedizione con concessioni fisse, concesso legacy (R1) | B1 |
| `withoutRemovedFeat` | copie del giocatore e concesse dalle origini (`removeIdx` -1), catena | regge |
| `removeExtraFeatSlot` | D7, E7b; Dedizione nello slot in più (`goneIds`, la Dedizione è già tolta da `kept`) | regge |
| `getSkillTrainingSlotPicks` / `setSkillTrainingSlotPick` | S1-S7 eseguiti; caselle che scendono da 3 a 2 con `['', '', 'Society']` **solo letto** (non eseguito, lo coprono S6 e S7): la scelta passa in vista nella casella 1 e alla prima modifica viene salvata lì. Nessuna perdita, `getSkillPicksOverLimit` non la conta in eccesso | regge |

Altre cose controllate:
- Concessi con un prefisso al posto di un talento (`background:`, `heritage:`, `doctrine:`, `class-feature:`, Combat Flexibility, Warrior of Legend): `givers` non trova nessuna copia, quindi restano, come prima. Per eredità e background c'è D10 (eseguito). Per divinità e classe ho **solo letto** il codice, senza un caso eseguito.
- Le voci di classe delle Dedizioni di archetipo di classe hanno `source: 'class'`: le gestisce `removeSingleDedicationEntry` prima della regola.
- Prima la rimozione della Dedizione toglieva per `grantedBy` anche senza `source === 'bonus'`; ora serve `bonus`. Tutti i produttori di concessioni con `grantedBy` uguale a un talento scrivono `bonus` (grep di `grantedBy:` in `src/utils`), quindi non cambia nulla.
- `recalculateDedicationTracking` ora gira ogni volta che la Dedizione aveva concessioni dirette (prima solo con la catena). È innocuo: D1 confronta il conteggio del Rampollo prima e dopo.

### Schede salvate prima del fix
- `manualSkillTraining` compatto: si legge come prima (S3). L'elenco era già compattato, quindi la posizione originale non si recupera: le scelte riempiono le prime caselle. Giusto senza migrazione: non c'è nulla da ricostruire.
- Concessi senza proprietario: B1.
- Concessi già persi per il difetto vecchio: non riparati (lo dice il report del delegato). `addMissingRepeatableGrants` rimette solo i ripetibili, e senza la scelta.

### `planChoices.test.ts` (Cinetista, «Scelta 3»)
Il test è giusto, non piegato. `'nature'` è gratuita per il Cinetista, quindi diventa `''`; Society resta nella casella 3. L'attesa vecchia `['Society']` era proprio la compattazione del difetto 3. La parte di intento del test, «niente array bucato», è ancora verificata: le caselle vuote sono stringhe `''`, non buchi.

**Da sapere:** nessuna vista chiama `select` sulle caselle `class-training-N`. `levelSections.ts:712-725` le raccoglie nella riga «Addestramento abilità», che apre la finestra, e le esclude dall'elenco delle righe. La finestra salva l'elenco compatto. Quindi oggi `''` entra in `manualSkillTraining` solo dal banco di certificazione (`getFeaturePlanChoices`) e dai test, non dalle schede reali. Il fix del difetto 3 è nei dati e non si vede a schermo, come dice anche il delegato. Mostrare le caselle singole è una scelta di design del coordinatore.

### Lettori di `manualSkillTraining`
Grep di tutto `src`, test esclusi:
- `recalcAbilitiesSkills.ts:359`: `''` → `skillMap.get('')` è `undefined`, quindi la voce viene saltata;
- `SkillTrainingModal.tsx:63,73`: legge con `getSkillTrainingPicks`, che è compatto e filtra `''`;
- `CharacterSheetPage.tsx:453`: scrive l'elenco compatto della finestra;
- `skillTrainingSlots.ts`: `getSkillPicksOverLimit` usa l'elenco compatto;
- `featurePlanChoices.ts`: legge e scrive per posizione;
- `audit/visibleSheet.ts`: la cita solo in un commento.

Nessun lettore in `firestore.rules`, `services/` o nell'esportazione. **Tutti reggono `''`.**

## Comandi eseguiti (in locale, uno alla volta, `--poolOptions.forks.maxForks=2`, nel worktree della PR nello scratchpad)
| Comando | Risultato |
|---|---|
| `rimozioneConcessi`, `caselleAddestramento`, `planChoices` | 88 verdi |
| `archetypeDedication.removal`, `archetypeDedication.singleRemoval`, `customSlotRemoval`, `concessioniPreesistenti`, `concessioniResidui`, `backgroundRepeatableFeats`, `skillTrainingOverLimit.dom`, `skillTrainingSorcererDedication.dom` | 350 verdi |
| prove R1-R5 (file di prova nello scratchpad, non nel repo), alla punta della PR e al merge-base | risultati riportati sopra |

Non eseguiti (in CI): suite completa, `test:guardie`, `test:isolated`, audit degli effetti, `tsc -b`, lint, build.

## Audit degli archetipi da guardare in CI
- `src/audit/archetype.audit.test.ts` (riga 231, rimozione della Dedizione del Chierico) e `src/audit/archetype-testmatrix.audit.test.ts`. La matrice ha i controlli `REMOVE_LOSES_FEATS`, `REMOVE_LEAVES_MEMBERS`, `REMOVE_LEAVES_FEATS` e `REMOVE_RESIDUE` alle righe 351-379, più la regressione A1 alla riga 495. `KNOWN_BUGS` è vuoto, quindi diventa rossa solo per un difetto nuovo, non per uno sparito. Costruisce i concessi con `applyFeatSelection` (con `grantedBy`), quindi B1 non dovrebbe toccarla. Non eseguita in locale.
- `src/audit/k16ConcessioniPossessori.audit.test.ts`: concessioni e possessori.
- `src/audit/k16Occorrenze.audit.test.ts`.
- La guardia `importCycles` (`grantOwnership` è un modulo nuovo, importato da `featSelection`, `archetypeDedication`, `backgroundItemFeats` e `customSlotRemoval`) e `rawFeatsReads.audit`: le copre `test:guardie`.

## Da ricontrollare nel browser
Le quattro ricette del report del delegato (fixture `bb1`). Inoltre, su `BB1-ladro-concessi-L20`, «Svuota» sugli slot di stirpe: tutte e due le copie di AGT e i loro concessi spariscono (E9), mentre restano le Conoscenze di Duellante e Rampollo.
