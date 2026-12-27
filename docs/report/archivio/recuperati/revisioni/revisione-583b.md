# Revisione PR #583, secondo giro (c500e2c02..d2f8834ac)

Ho fatto solo lettura. La PR si unisce a `lavoro/migliorie-6` senza conflitti (tree 79521c839).

## Esito

**1 alta, 0 medie, 0 basse.**

## Domande del coordinatore

### La stampa può mostrare due volte un talento scelto da una casella di piano non-feat?

No. Le caselle di piano che scelgono un talento salvano sempre la voce con `grantedBy` oppure con `slotType`, quindi `isAddedOutsideSlots` le scarta prima ancora del confronto con `slotRows`:

| Casella di piano | Come salva la voce | Dove |
|---|---|---|
| Talento sperimentale del Mago | `grantedBy: EXPERIMENTAL_SPELLSHAPING_ID` | `featurePlanChoices.ts:201-202` |
| Teoria Magica Unificata | `grantedBy: UMT_SCHOOL_ID` | `wizardUnifiedTheory.ts:44` |
| Flessibilità in Combattimento | `grantedBy` | `COMBAT_FLEXIBILITY_SOURCE` |
| Impulsi del Cineticista | `slotType: 'impulse'` | `kineticistPlanChoices.ts:93,165` |
| Talenti di giunzione del Cineticista | `grantedBy: kineticist-junction-N` | `kineticistPlanChoices.ts:98` |

Il controllo su `featPlanChoices` in `levelSections.ts:676` è quindi una seconda difesa. Che la stampa non lo abbia non provoca doppioni.

Limiti di questa risposta:
- vale solo con il predicato attuale, perché la correzione proposta in A1 toglie `slotType` come criterio;
- il caso di Flessibilità in Combattimento l'ho dedotto dal filtro, non dalla funzione che scrive la voce;
- non ho letto le scelte delle origini che concedono un talento (`featurePlanChoices.ts:341`).

### B1, «Mutamento Mentale»

È chiuso. Il termine è lo stesso in `it.ts:2218`, in `psychic.ts:97`, sia nel titolo sia in «tratto Mutamento Mentale», e nel test.

### Nota su `slot.level === level`

È applicata in `levelSections.ts:676` ed è corretta.

## Rilievi

### Alte

**A1. Il talento aggiunto perde la sua riga appena il personaggio viene ricaricato, e la stampa non lo mostra mai.**

L'ho ricavato leggendo il codice, non eseguendolo: dal mio worktree non posso far girare il branch. Il difetto c'era già nel primo giro e allora non l'avevo visto. Non è una regressione: dopo il caricamento il comportamento torna quello di prima della PR. Vuol dire che la correzione dei punti 1 e M1 non funziona nei percorsi reali.

Come si arriva al problema:
- `isAddedOutsideSlots` (`featSlotRows.ts:50-52`) riconosce il talento aggiunto solo dalla mancanza di `slotType`.
- Il pulsante «Sfoglia talenti» della linguetta Talenti salva il talento proprio con `slotType: undefined` (`SheetTabContent.tsx:173`, in `applyFeatSelection`, `featSelection.ts:162-170`). Una volta salvato in JSON, il campo non c'è più.
- `migrateCharacter`, in `types/character.ts:2760-2768`, scrive `slotType = source` su ogni voce che non ce l'ha. Nessun passo successivo lo annulla.
- `migrateCharacter` gira dentro `prepareStoredCharacter.ts:9`, che è chiamata:
  - **dalla stampa stessa**, `PrintSheet.tsx:262`, che rilegge il personaggio salvato: quindi nella stampa reale il talento aggiunto ha **sempre** `slotType` e non compare mai;
  - dalla scheda a ogni caricamento, `CharacterSheetPage.tsx:114` (apertura di `/sheet/:id`, ricarica, ritorno da un'altra pagina) e `:94` (adozione di una copia salvata più recente);
  - all'import, dai link di condivisione e dal cloud.

Il risultato, con il caso del report (talento di classe a un livello con lo slot già occupato):
- il talento ha `slotType: 'class'`, `isAddedOutsideSlots` restituisce false e la riga «Talento aggiunto» sparisce;
- le sue scelte tornano sotto l'ultima riga, cioè il difetto QA di partenza;
- `getFeatSlotRows` lo mette secondo fra i talenti di classe di un livello che ha un solo slot, quindi resta fuori anche dalla stampa.

I test non se ne accorgono. `levelSections.test.ts`, `LevelSidebar.addedFeat.dom.test.tsx` e `printLevels.test.ts` costruiscono il personaggio senza passare da `migrateCharacter`. Anche la ricetta QA 5 (stampa) e la 1 a 375 («stesso personaggio salvato») fallirebbero.

**Correzione proposta.** Non riconoscere il talento aggiunto dalla mancanza di `slotType`: va riconosciuto dal fatto che nessuna casella lo prende. In `featSlotRows.ts` serve un predicato che riceva anche le righe del livello. Una voce del giocatore va considerata «aggiunta» se è al livello, se `getFeatSlotRows` non l'assegna a nessuna casella, e se non è nessuna di queste:
- una voce con `grantedBy`;
- una voce `heritage`;
- la copia del background (`isBackgroundOwnEntry`: `source: 'bonus'`, senza `grantedBy`, con la sua riga al livello 1);
- un impulso (`slotType: 'impulse'`).

Questa strada sistema anche i salvataggi già migrati. L'alternativa è un campo esplicito scritto da «Sfoglia talenti», che la migrazione non tocca; non coprirebbe però i talenti aggiunti in passato.

Effetto collaterale da decidere. Il criterio «nessuna casella lo prende» prende anche i talenti che hanno ancora uno `slotType` ma hanno perso la casella: archetipo gratuito spento, casella personalizzata tolta, cambio di classe. Oggi l'invariante li conserva ma non li mostra da nessuna parte. Se debbano diventare righe «Talento aggiunto», con un'etichetta diversa o restare nascosti è una scelta di design del coordinatore, e la sonda sulle fixture deve coprire questi casi.

Con il nuovo criterio va rifatta anche la verifica sui doppioni in stampa: oggi regge perché `slotType` o `grantedBy` scartano le voci delle caselle di piano.

Servono anche due test:
- uno che passi da `migrateCharacter` o da `prepareStoredCharacter` e controlli piano e stampa dopo la migrazione, visto rosso prima della correzione;
- la sonda sulle fixture QA ripetuta con il nuovo predicato, per escludere righe «Talento aggiunto» indesiderate, per esempio voci `bonus` senza `grantedBy` diverse dal background.

### Medie
Nessuno.

### Basse
Nessuno.

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 1 |
| Medie | 0 |
| Basse | 0 |

- **Doppioni in stampa:** nessuno. Le caselle di piano che scelgono un talento hanno sempre `grantedBy` o `slotType`.
- **B1 e la nota su `slot.level`:** chiusi.
- **A1:** `isAddedOutsideSlots` si basa sulla mancanza di `slotType`, che `migrateCharacter` riempie a ogni caricamento. La stampa rilegge il personaggio salvato (`PrintSheet.tsx:262`), quindi il talento aggiunto non vi compare mai. La scheda perde la riga a ogni ricarica, e torna il difetto QA. È ricavato dalla lettura del codice e non è una regressione. Va riconosciuto da «nessuna casella lo prende», con un test che passi dalla migrazione; resta da decidere cosa fare dei talenti rimasti senza casella.
