# Seconda classe (Dual Class), PR 4: privilegi, talenti, stampa e finestre di classe

**Report in corso: si completa pezzo per pezzo.** La PR sta **sopra la #628** (PR 3), che sta sopra la #625 e la #623: va unita dopo le tre.

## 1. Riserva di Focalizzazione senza incantesimi di focalizzazione (anche per la prima classe)
Commit `fix: la Riserva di Focalizzazione nasce con il primo incantesimo di focalizzazione`.

### Regola
Player Core p. 298 (Focus Spells), in sintesi: la Riserva arriva la prima volta che una capacità concede un incantesimo di focalizzazione. Le classi lo dicono con «Domain spells are a type of focus spell… you start with a focus pool of 1», detto dei loro incantesimi, non della classe in sé.

### Difetto
`classGrantsFocusPoints` dava 1 punto a ogni classe della lista, tranne il Mago senza scuola. Così avevano 1 punto senza nessun incantesimo di focalizzazione:
- il Chierico senza dominio (anche il sacerdote guerriero, che non ha Domain Initiate);
- il Druido senza ordine;
- lo Stregone senza stirpe;
- l'Oracolo senza mistero;
- l'Animista senza apparizione principale (al 16 arrivava a 3 punti);
- il Magus senza studio ibrido (`getMagusFocusPoolMax` aveva un minimo di 1).

### Correzione
- `focusCalculator.ts`: `classHasOwnFocusSpell` controlla che la classe abbia davvero il suo incantesimo, con le stesse funzioni che lo aggiungono:
  - `getDomainSpells`, `getDruidOrder`, `getSorcererBloodlineFocusSpells` (stirpe e mistero), `getWitchSpells`;
  - l'incantesimo del vaso dell'apparizione principale.

  I punti dell'Animista al 7 e al 15 valgono solo se la Riserva esiste. Bardo, Campione, Psichico ed Evocatore restano com'erano: il loro primo incantesimo arriva con la classe.
- `magusSpellcasting.ts`: niente minimo di 1, perché senza incantesimi di confluenza non c'è Riserva.
- `witchSpells.ts`: Hex Spells (Patron's Puppet o Phase Familiar) è un privilegio della Strega, non del patrono. Ora l'hex c'è anche prima che il patrono sia scelto, e con lui la Riserva di 1. Prima la Riserva c'era ma l'incantesimo no. Cackle e le lezioni non aspettano più il patrono: sono talenti.

### Test
- `focusPoolFromClassChoice.test.ts` (nuovo, 9 test):
  - Chierico, Druido, Stregone, Oracolo, Magus e Animista: senza la scelta Riserva 0; con la scelta Riserva 1 e il loro incantesimo;
  - Strega senza patrono: Riserva 1 con Patron's Puppet;
  - Animista al 7 senza apparizione: Riserva 0;
  - Bardo e Campione: Riserva 1.
- Prove rosse:
  - col calcolo vecchio 7 test falliscono;
  - spostando l'hex di nuovo dietro il patrono fallisce il test della Strega.
- Test aggiornati, con la stessa intenzione e un'apparizione principale nel personaggio di prova:
  - `focusCalculator.test.ts`: «Animist starts with 1» diventa 0 senza apparizione, più un caso con l'apparizione che dà 1;
  - `animistAudit.test.ts`: i punti al 7 e al 15.

### Fixture QA rigenerate
18 fixture senza la scelta passano da Riserva 1 (Q15 e Q262 Animista da 3) a 0. Tutte avevano `focusSpells: []`.
- DC1, GC1, O3S3, Q13, Q13c, Q15, Q21c, Q262, QFA-05, QFA-15, QFA-17, QID-03 (+slug), QID-06 (+slug), QID-08 (+slug), QLV-03.
- Nessuna è usata dalle schermate di `qa:lingua-layout` né dai flussi: cercati i nomi e i codici in `scripts/qa` e in `docs/audit`.
- **Decisione richiesta (non bloccante):** in alternativa si può aggiungere la scelta mancante alle specifiche di queste fixture. Esempi: Q13 è un Chierico di clausura senza dominio, Q15 un Animista di livello 16 senza apparizione principale.
- **Fatto per Q13 e Q15** (consiglio del revisore, revisione-633):
  - Q13: il Domain Initiate della clausura ha il dominio «guarigione» (di Sarenrae); Riserva 1 con l'incantesimo del dominio. La voce resta al suo posto nella lista.
  - Q15: apparizioni legate Crafter in the Vault e Impostor in Hidden Places, principale Crafter in the Vault. Riserva 3 con l'incantesimo del vaso, voce degli incantesimi dell'apparizione e lore dell'apparizione.
  - Rigenerate con `QA_FIXTURES_WRITE=1`. Nel diff cambiano solo questi campi; poi `qaFixtures.test.ts` in lettura: 2425 verdi, 30 saltati.
  - Le altre 16 restano a 0: non sono usate da schermate né da flussi.

### Comandi
- tsc: pulito.
- eslint sui file toccati: pulito.
- Test dell'area con `maxForks=2`:
  - 64 file, 3456 verdi: focus*, witch*, magus*, cleric*, druid*, sorcerer*, oracle*, animist*, classSpells, classFeatFocusSpells, secondaryClass*, spellSources*, spellcastingInitializer, qaFixtures, finestre di Animista, Oracolo, Stregone e Strega, pannello della seconda classe;
  - altri 37 file che leggono la Riserva, 1525 verdi: stampa, riposo, archetipi, Psichico, Evocatore, Mago, personaggi di riferimento…
- **Non eseguito:** `audit:effects`. Le sue baseline possono cambiare con la Riserva e girano in CI.

### Dopo l'unione di `lavoro/migliorie-6` (apparizioni per posizione, #621)
Decisione del coordinatore: la nascita della Riserva dell'Animista legge la principale come il resto dell'app.
- `focusCalculator.ts`: `getActivePrimaryApparition` invece del campo grezzo. Una principale salvata senza apparizioni legate in vigore non dà l'incantesimo del vaso né la Riserva (caso nuovo in `focusCalculator.test.ts`, visto rosso con la lettura grezza).
- `animistApparitions.ts`: nuovo `getSavedPrimaryApparition`, il valore salvato anche parcheggiato, solo per la finestra dell'Animista (che modifica la scelta e mostra la principale parcheggiata). `AnimistModal.tsx` lo usa nelle quattro letture che prima erano grezze: comportamento uguale.
- Guardia `animistBoundReadsScan.test.ts` allargata a `primaryApparition` (punto, parentesi, destrutturazione), con quattro casi nuovi del rilevatore. Vista rossa con la lettura grezza rimessa in `focusCalculator.ts` (segnaposto, poi tolto).
- Revisione 633d, B1 (`getSavedPrimaryApparition` era una scappatoia della guardia): la guardia ha un elenco ammesso dei file che possono nominarla (`utils/animistApparitions.ts`, `components/desktop/AnimistModal.tsx`; import compreso, commenti esclusi). Esempio negativo: la stessa chiamata da `utils/focusCalculator.ts` fa rossa la guardia; la finestra ammessa resta vietata per il campo grezzo. Prova sul codice vero: tolta la finestra dall'elenco, la guardia segnala le sue cinque righe (segnaposto, poi tolto).
- Test che costruivano un Animista con la sola principale: ora la principale sta tra le legate, come nei personaggi reali (`focusCalculator.test.ts`, `animistAudit.test.ts`, `focusPoolFromClassChoice.test.ts`).
- tsc ed eslint puliti; area Animista, Riserva, seconda classe, incantesimi, archetipi, fixture, finestre: 84 file, 3456 verdi, 30 saltati.

### Guardie dopo l'unione di `lavoro/migliorie-6` (4d74a5749)
Prima corsa di `test:guardie`: principale rossa, audit e isolati verdi. Correzioni approvate dal coordinatore:
- fixture REA1 (Rianimatore Stregone, nuova su migliorie-6) rigenerata: Punti Focalizzazione da 1 a 0, perché lo Stregone senza stirpe non ha ancora un incantesimo di focalizzazione (regola della sezione 1);
- `rawFeatsReads.audit.test.ts`: `utils/secondaryClassGrantedFeats.ts` in ALLOWED (riconcilia le voci concesse sulla lista completa, come `specializationGrantedFeats.ts`);
- `grantedFeatLevels.audit.test.ts`: `ensureSecondaryClassGrantedFeats` in UNCOVERED con il motivo (gli stessi meccanismi della prima classe, già in tabella, sulla vista della seconda) e `secondaryClassGrantedFeats.ts` in WRITER_FILES.
Test mirati delle due guardie e delle fixture: 3 file, 2689 verdi, 30 saltati.
Seconda corsa su dea91b273, a checkout pulito: `test:guardie` tutta verde in 692 s (principale 82 file, 4715 verdi e 30 saltati; audit 12 file, 160; isolati 2 file, 7). `check:delegato` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, fixture QA verdi, chiavi i18n allineate, dati intatti).

## 2. Talenti concessi dalla specializzazione della seconda classe
Commit `feat: talenti concessi dalla specializzazione della seconda classe`.

### Regola
GMG p. 192: la seconda classe dà tutto quello che dà la prima, privilegi compresi. Esempio del manuale: il Chierico/Ranger ha divinità, incantesimi divini, fonte divina e dottrina dal Chierico.

### Comportamento
`secondaryClassGrantedFeats.ts` (nuovo) ricava a ogni ricalcolo, da `secondaryClassSpecializationId`, i talenti che la specializzazione della seconda classe concede.
- Usa gli stessi produttori della prima classe, su una vista con la seconda classe come classe:
  - la tabella `classGrantedFeats.ts`: musa, metodologia, stile, ordine, innovazione;
  - le concessioni della dottrina del Chierico: Domain Initiate di clausura, Shield Block e Deadly Simplicity del sacerdote guerriero, credo di battaglia;
  - il vantaggio del Vendicatore del Ranger (`ensureWarpriestFeats`).
- Le voci hanno l'etichetta `second-class:<etichetta della prima classe>`. Senza prefisso, il passo della prima classe cancellerebbe le voci `doctrine:*` quando la prima classe non è il Chierico.
- Le voci restano al loro posto e le nuove vanno in fondo, prima del rispecchiamento: la scheda si assesta in un ricalcolo (B723).
- Una concessione nuova che il personaggio ha già (presa a mano o concessa dalla prima classe), attiva al livello della concessione, è coperta, come per la prima classe.
- Cambiando la specializzazione o la seconda classe, le concessioni vecchie se ne vanno. Con la Classe Doppia accesa ma senza seconda classe se ne vanno tutte.
- **Classe Doppia spenta:** le voci restano ma sono inattive (`isInactiveSecondClassGrant`, dentro `isInactiveArchetypeFeat`, il punto unico che già usano ricalcolo e scheda dei talenti). Il dominio scelto su Domain Initiate torna con la variante. Nella scheda dei talenti la riga è barrata con «Inattivo: Classe Doppia disattivata» (stringa nuova `feats.inactiveDualClass`, IT ed EN; il nome della variante nell'interfaccia è «Classe Doppia»).
- Nessuno slot occupato: `grantTags.ts` (nuovo, senza import) ha `isSpecializationGrantTag`, che riconosce le concessioni di specializzazione delle due classi. Lo usano i sei punti che prima leggevano `startsWith('specialization:')`:
  - `featSlotUsage.occupiesFeatSlot`;
  - `levelSections`, che le mostra come righe libere;
  - `featSelection`, due punti: una concessione non si sostituisce;
  - `printLevels`;
  - `redundantFeatCopies`.
- Il dominio si sceglie sulla voce, come per la prima classe (scelte del talento nel piano). La voce sta nel personaggio, quindi la scelta resta.

### Test
`secondaryClassGrantedFeats.test.ts` (nuovo, 5 test):
- **Guerriero + Bardo maestro:** Lingering Composition senza slot. La Riserva non conta due volte e le voci della prima classe non cambiano. Cambiando musa arriva Bardic Lore; cambiando seconda classe non resta niente.
- **Guerriero + Investigatore forense:** due talenti con una sola etichetta, nessuno slot.
- **Guerriero + Chierico di clausura:**
  - Domain Initiate senza dominio dà Riserva 0;
  - con il dominio «fire» c'è l'incantesimo di dominio, con Riserva 1;
  - con la variante spenta la voce resta con il dominio, ma è inattiva e la Riserva va a 0;
  - riaccendendo torna tutto;
  - con il sacerdote guerriero Domain Initiate se ne va e arriva Shield Block, se il Guerriero non l'ha già.
- **Ranger + Chierico sacerdote guerriero:** le voci della prima classe sono uguali a quelle del Ranger da solo.
- **Livello giù e su:** le concessioni restano.

Ogni caso controlla anche che il ricalcolo sia stabile e che il ricaricamento sia identico.

Prove rosse:
- senza il passo, 4 test falliscono; il quinto passava a vuoto ed è stato rinforzato con un controllo sulla lunghezza;
- senza l'inattività, fallisce il test della variante spenta.

Fixture: DC1 (Mago + Chierico senza dottrina) riceve Domain Initiate di clausura, come un Chierico di prima classe senza dottrina.

## 3. Stampa degli incantesimi
Commit `feat: la stampa mostra gli incantesimi della seconda classe`.
- `printSpells.ts`: con una seconda classe incantatrice c'è una voce `secondaryClass` (`id: 'secondary-class'`). È costruita da `classEntry` sulla proiezione, quindi con gli stessi numeri della sotto-linguetta del pannello. Le due voci di classe hanno `className`.
- `printSpellPage.ts` e `PrintPage4.tsx`: il titolo della voce comincia con il nome della classe, localizzato con `classTranslations` («Mago · Arcana · Preparati»). Senza Classe Doppia non cambia niente.
- Le Riserve stampate usano già le fonti della PR 1 (`getFocusStatsGroups` → `getFocusSpellSource`).
- Test `printSpells.secondaryClass.test.tsx` (4):
  - Mago + Chierico: due voci con nome, tradizione, CD della proiezione, ranghi e slot preparati;
  - Guerriero + Mago: una sola voce;
  - senza variante: niente nome;
  - pagina stampata in italiano: titoli «Mago · …» e «Chierico · …».
- Prova rossa: senza la voce, 3 test falliscono.

## 4. Finestre di classe
Commit `feat: la finestra di classe della seconda classe si apre sulla sua vista`.
- `secondaryClassView.ts`:
  - `secondaryClassModalView` vede il personaggio con la seconda classe come classe e la sua specializzazione, per qualunque seconda classe (`secondaryClassView` esiste solo per gli incantatori);
  - `applySecondaryClassModalUpdate` riporta i cambiamenti: classe e specializzazioni restano quelle del personaggio; il blocco della seconda classe torna con `applySecondaryClassViewUpdate` della PR 2; per un non incantatore il blocco del personaggio resta quello che era.
- `ClassModalHost.tsx` (desktop e mobile):
  - la voce della seconda classe è marcata `secondClass` e si apre sulla vista;
  - la seconda classe compare solo con la Classe Doppia accesa (`getActiveSecondaryClassId`); prima compariva anche a variante spenta.
- Nessuna finestra scrive `classSpecializationId` (cercato con grep), quindi riportare la specializzazione del personaggio non perde niente.
- Test DOM `ClassModalHost.secondClass.dom.test.tsx` (4), con le finestre sostituite da segnaposti che mostrano il personaggio ricevuto:
  - elenco con e senza variante;
  - Mago + Chierico: la finestra vede Chierico, dottrina e tradizione divina; il cambiamento torna con classe, specializzazioni e blocchi al loro posto;
  - Mago + Barbaro: non incantatore;
  - la finestra della prima classe è invariata.
- Prova rossa: con la finestra sul personaggio intero, 2 test falliscono.
- **Non verificato nel browser:** ogni finestra vera sulla vista. Le finestre leggono campi diversi; quelle con le scelte in cima al personaggio (patrono, scuola…) le leggono dagli stessi campi della prima classe, che è un'altra classe.

### 4b. La proiezione non si ricalcola come un personaggio (avvertenza del revisore della #628)
Le finestre ricalcolano quello che cambiano prima di restituirlo (`CharacterChoiceModal.tsx:282`: `recalculateCharacter({ ...character, ...patch })`). Sulla proiezione le classi sono scambiate, quindi il ricalcolo ricostruiva concessi e blocchi della classe sbagliata, e la riscrittura li portava al personaggio.

Esperimento: proiezione, ricalcolo dentro la finestra, riscrittura, ricalcolo dell'host. Il controllo senza il ricalcolo interno era pulito in tutti i casi. Con il ricalcolo interno, invece, anche una finestra che non cambia nulla lasciava differenze:
- Guerriero + Chierico claustrale: spariva il Domain Initiate concesso alla seconda classe;
- Bardo + Guerriero: cambiava il blocco degli incantesimi del Bardo;
- in tutti i sei casi provati compariva `itemGrantedSpells: []` nel blocco della seconda classe;
- Guerriero + Psichico, mente scelta nella finestra dello Psichico: il potenziamento di classe del Guerriero passava a Carisma (`withPsychicMindBoost` vede lo Psichico come classe).

Correzione, in due strati:
1. **`projectionMark.ts` (nuovo, senza import).** Un marcatore `Symbol` sulle proiezioni (`secondaryClassView`, `secondaryClassModalView`): lo spread lo conserva, il JSON lo perde. `recalculateCharacter` restituisce invariato un oggetto marcato: il ricalcolo vero resta quello dell'host, sul personaggio riscritto. La riscrittura (`fromProjection` in `secondaryClassView.ts`, usata da `applySecondaryClassViewUpdate` e `applySecondaryClassModalUpdate`) toglie il marcatore. Copre anche la tab Incantesimi della seconda classe, dove oggi nessun componente ricalcola.
2. **La riscrittura tiene `abilityBoosts.class` del personaggio.** Il GMG (pp. 192-193) non dice di quale classe sia il potenziamento chiave. L'app ne ha uno solo, della prima classe, e il piano della #628 già non lo tocca: finestra e piano ora fanno lo stesso.

Verifiche:
- Nelle finestre di classe nessun clone JSON o `structuredClone` del personaggio (perderebbe il marcatore) e nessuna lettura del risultato del ricalcolo prima di `onCharacterUpdate` (grep).
- Gli usi interni della proiezione (`secondaryClassSpellcasting.ts`, `focusCalculator.ts`) eseguono i singoli passi, non `recalculateCharacter`.

Test `projectionMark.test.ts` (9):
- sei coppie con una finestra che non cambia nulla: personaggio identico;
- Domain Initiate della seconda classe conservato;
- mente dalla finestra dello Psichico: Carisma per lo Psichico, potenziamento del Guerriero invariato;
- marcatore presente sulla proiezione e assente dopo la riscrittura e nel JSON, e il personaggio riscritto si ricalcola davvero.

Prova rossa: senza il passaggio invariato falliscono 9 test su 9; senza il ripristino del potenziamento fallisce 1 test.
Comandi: `vitest` (`maxForks=2`) su `projectionMark`, `secondaryClass*`, `ClassModalHost.secondClass.dom`, `SpellsPanel.secondaryClass.dom`, `printSpells.secondaryClass`, `focusPoolFromClassChoice`, `focusCalculator`, `qaFixtures`: tutti verdi (2520 più 30 saltati già presenti). `npx tsc -p tsconfig.json --noEmit` e `eslint` sui file toccati: puliti.

Da ricontrollare nel browser (DC2 con la seconda classe cambiata in Psichico, 1440 e 375, IT ed EN):
- aprire la finestra dello Psichico (seconda classe) e scegliere «Accettazione Emotiva»;
- atteso: linguetta «Psichico» su Carisma; nella finestra dei potenziamenti, quello di classe resta Forza;
- i talenti del Guerriero e quelli concessi alla seconda classe restano.

### 4c. B1 della revisione (revisione-633b): il caso esatto della A1 nei test
- `projectionMark.test.ts`, caso nuovo:
  - Chierico claustrale (Domain Initiate con un dominio scelto, prima classe) + Mago, livello 20, Spell Mastery;
  - il giro della finestra: `setSpellMasteryChoice` sulla vista, con l'incantesimo prima messo nel libro;
  - atteso: la scelta di Spell Mastery arriva, le classi restano quelle, il Domain Initiate resta con lo stesso dominio.
- `ClassModalHost.wizardSecondClass.dom.test.tsx` (nuovo):
  - lo stesso personaggio passa dalla **WizardModal vera**, senza segnaposti;
  - si apre con il bottone «Mago», poi la linguetta «Grimorio», poi si sceglie Fireball nella casella di Spell Mastery;
  - il risultato si ricalcola come fa la pagina; stesso atteso del caso sopra.
- Prova rossa: senza il passaggio invariato in `recalculateCharacter`, il caso nuovo e il test DOM falliscono; il dominio sparisce.
- Comandi: `vitest` (`maxForks=2`) su `projectionMark` e `ClassModalHost*`: 3 file, 15 verdi. `tsc` ed `eslint` sui file toccati: puliti.

## 5. Cosa resta fuori da questa PR
Il brief chiedeva anche i privilegi e i talenti della seconda classe nel piano. Per decisione del coordinatore il pezzo è diviso in tre PR, una sopra l'altra dopo questa:
- **PR 5 (#638):** slot dei talenti di classe della seconda classe, selettore, prerequisiti soddisfatti da una delle due classi;
- **PR 6:** gradi e competenze iniziali con il massimo tra le due classi, talenti di abilità e aumenti in più del Ladro come seconda classe;
- **PR 7:** privilegi della seconda classe con i loro sistemi, con un solo meccanismo generale che guarda tutte e due le classi.

Qui restano solo i talenti concessi dalla specializzazione (sezione 2), la stampa (3) e le finestre di classe (4).
