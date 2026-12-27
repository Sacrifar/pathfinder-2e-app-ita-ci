# Revisione PR #583, terzo giro: A1 (d2f8834ac..778a5b357)

Revisione in sola lettura. La PR si unisce senza conflitti alla base attuale (tree 56f31e628).

## Esito

**0 alte, 0 medie, 0 basse.** A1 è chiuso.

## Il fix

`isFeatWithoutSlot` (`featSlotRows.ts:52-56`) non guarda più se manca `slotType`. Un talento conta come «Talento aggiunto» quando valgono tutte queste condizioni:
- non ha `grantedBy`;
- non viene dall'eredità e non è un impulso;
- non è la copia del background;
- nessuna casella del suo livello lo prende.

Piano (`levelSections.ts:673-675`) e stampa (`printLevels.ts:91-92`) usano lo stesso predicato, con le caselle del livello. Il nuovo test `printLevels.test.ts` › «after a reload…» passa davvero da `migrateCharacter` (controlla `slotType === 'class'`) e verifica sia la tabella sia le righe del piano. C'è anche un test per l'archetipo rimasto senza casella.

## Domande del coordinatore

### 1. Un salvataggio vero può avere talenti concessi senza `grantedBy`?

No, con i flussi attuali dell'app. Ho controllato tutti i punti che scrivono una voce di talento: ogni concessione mette `grantedBy` oppure `slotType: 'impulse'`.

| Concessione | Dove | Campo |
|---|---|---|
| Talenti concessi da un talento | `featSelection.ts:118-124` | `grantedBy: feat.id` |
| Specializzazione | `characterSelections.ts:220-226`, `specializationGrantedFeats.ts:47-49` | `grantedBy: specialization:…`, già dal primo commit (7377c5b88, gennaio 2026) |
| Flessibilità in Combattimento | `fighterCombatFlexibility.ts:278-285` | `grantedBy` |
| Mago: talento sperimentale e Teoria Unificata | — | `grantedBy` |
| Cineticista, giunzioni | `kineticistJunctionSelection.ts:121-126` | `grantedBy` |
| Cineticista, impulsi | `KineticistImpulseBrowser.tsx:180-185`, `impulsePanelState.ts`, `kineticistJunctionSelection.ts:94-98`, `kineticistPlanChoices.ts` | `slotType: 'impulse'` |

C'è una sola voce `bonus` senza `grantedBy`: la copia del background (`backgroundItemFeats.ts:80`), che il predicato esclude.

Esiste però un caso vero, e coincide con la decisione già presa: **i talenti rimasti senza casella perché la casella non c'è più**.
- Fino al commit a3925f7c4 del 22 ottobre 2026, `getAllFeatSlotsUpToLevel` dava a ogni classe una casella di classe al 1° livello (`LEVEL_FEATURES[1].classFeat: true`).
- Un druido, chierico, strega, bardo, stregone o animista salvato prima di quella data può quindi avere un talento di classe al 1° livello, scelto in una casella che oggi non esiste.
- Non è una concessione senza `grantedBy`: è un talento che ha perso la sua casella. Per la tua decisione si mostra come «Talento aggiunto», e la riga è corretta.

### Come distinguerli, se si vuole

Dopo il caricamento non si possono più distinguere. `migrateCharacter` scrive `slotType = source`, quindi un talento aggiunto da «Sfoglia talenti» e uno rimasto senza casella hanno gli stessi campi. Le strade possibili:
- **Etichetta unica più neutra:** per esempio «Talento senza casella» al posto di «Talento aggiunto». Va bene per tutti e due i casi. È un termine nuovo, da approvare.
- **Campo esplicito:** «Sfoglia talenti» (`SheetTabContent.tsx:173`) scrive per esempio `addedOutsideSlots: true`, che la migrazione non tocca. Varrebbe solo per i talenti aggiunti da qui in avanti; i salvataggi vecchi resterebbero senza.

Il mio consiglio è la prima, oppure lasciare tutto com'è. Non la segnalo come rilievo, perché la riga c'è e il talento è davvero fuori da ogni casella.

### 2. Gli altri 16 casi sono artefatti delle fixture?

Sì, tutti e 16. I 13 talenti di classe al 1° livello e le voci `bonus` sono creati dagli strumenti delle fixture:
- **Talenti di classe al 1° livello:** `qaFixtureBuilder.ts:130-137` (`slotLevels`) mette i talenti di classe secondo lo schema generico `l === 1 || l % 2 === 0`, non secondo la progressione della classe. Per druido, chierico, strega, bardo, stregone e animista finiscono al 1° livello, dove la classe non ha una casella. È un artefatto, coerente con le versioni dell'app precedenti al 22 ottobre.
- **Voci `bonus` dell'automa e dello shadow:** le aggiunge a mano la ricetta (`scripts/qa/fixtures/recipes/automa-L10.json`: `arcane-propulsion` e `fledgling-flight` come `source: 'bonus'` senza `grantedBy`; `recipes/shadow-L18.json`: `fly-on-shadowed-wings`).
- **Il file vero del giocatore** (`utente-taren-voss-kineticist-L5.json`): ha una sola voce `bonus` senza `grantedBy`, `natural-medicine`, che è la copia del background ed è esclusa.
- **Secondo talento di classe allo stesso livello** (G-campione-aura, G-cineta): sono fixture scritte a mano. Non ho trovato nessun flusso dell'app che lo produca: «Sfoglia talenti» con la casella piena è esattamente il caso «Talento aggiunto».

Va bene così. Se si vuole tenere pulita la sonda, si possono correggere le ricette e il generatore, con `grantedBy` e le caselle della progressione della classe; non è necessario per questa PR.

### 3. Il fix funziona anche in stampa (PrintSheet → prepareStoredCharacter)?

Sì. `isFeatWithoutSlot` dipende da `slotType` solo per `'impulse'`, che la migrazione non crea. Dopo `migrateCharacter`, il talento aggiunto ha `slotType: 'class'`. `getFeatSlotRows` lo mette secondo fra i talenti di classe di un livello che ha una sola casella, quindi nessuna casella lo prende e compare fra i talenti gratuiti della tabella. È proprio il caso del test «after a reload».

## Note, non rilievi

- **Casella vuota:** se «Sfoglia talenti» aggiunge un talento mentre la casella del suo livello è vuota, il talento la occupa, prima e dopo la ricarica (con il ripiego su `source`). È un comportamento coerente.
- **Ordine nell'array:** con due talenti dello stesso tipo allo stesso livello, la casella va al primo nell'array e l'altro diventa «Talento aggiunto». Questo dipende dall'ordine nell'array, non dalla scelta fatta dal piano. È così già prima della PR.

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 0 |
| Basse | 0 |

- **A1:** chiuso. Il predicato si basa sulle caselle e non su `slotType`, ed è condiviso da piano e stampa. Il test passa da `migrateCharacter`.
- **Domanda 1:** nessun flusso dell'app crea concessioni senza `grantedBy`. I salvataggi veri con righe «Talento aggiunto» sono i talenti rimasti senza casella, per esempio un talento di classe al 1° livello di prima del 22 ottobre 2026, come da tua decisione. Se si vogliono distinguere, propongo un'etichetta più neutra («Talento senza casella», termine da approvare).
- **Domanda 2:** i 16 casi della sonda sono artefatti del generatore delle fixture e delle ricette.
- **Domanda 3:** la stampa funziona anche dopo `prepareStoredCharacter`.
