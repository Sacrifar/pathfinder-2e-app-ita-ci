# Fix dei rilievi del QA E1-7

Base: `origin/lavoro/migliorie-6` dopo l'unione di #328. Branch `claude/fix-qa-e1-7`. Rilievi in [qa-e1-7.md](qa-e1-7.md), parte «Fuori lista».

## 1. «Compra» su un oggetto già posseduto (alta, B731)

**Armi.** Con una copia già in inventario, «Compra» la impugnava e basta: monete scalate, nessuna copia in più.

**Armature e scudi (stesso difetto).** Dalla Difesa «Compra» indossava la copia posseduta. Senza copie era peggio: l'oggetto andava nello slot **senza una voce nello zaino**, anche al primo acquisto.

**Equipaggiamento e oggetti personalizzati:** non avevano il difetto (aggiungono sempre una voce), come l'acquisto di armature e scudi dalla tab Equipaggiamento. Gli altri punti che scalano monete sono gli acquisti di rune, che modificano la copia scelta.

**Regola ora:** dopo «Compra» le copie sono una in più, oppure non si paga niente.
- **Arma:** la copia nuova arriva **in mano**, come al primo acquisto, che non controlla quante mani sono già occupate. Le copie di prima restano com'erano.
- **Armatura e scudo:** la copia nuova va nello zaino ed è quella indossata o imbracciata. Lo scudo nuovo è intero.
- **Oggetto nello slot senza voce nello zaino** (dato gratis dalla Difesa, o comprato prima di questa correzione): prima di cambiare prende una voce, così non sparisce. I danni dello scudo di prima restano sulla sua voce. La barriera di Luce Solida non diventa un oggetto.
- Con la sola copia concessa e inattiva, prima l'armatura e lo scudo non si potevano comprare (avviso «inattivo»); ora si compra la copia nuova.

«Aggiungi gratis» (Armi) e «Equipaggia» (Difesa) non sono cambiati: usano la copia che c'è.

La logica è in `sheetCharacterActions.ts` (`buyWeaponForCharacter`, `buyDefenseCopy`), accanto agli altri acquisti. Il ramo «impugna la copia che c'è» esisteva già nella prima versione di `handleBuyWeapon`; serve ad «Aggiungi gratis», dove resta.

**Schede già colpite:** le monete scalate a vuoto non si recuperano da sole; si correggono a mano dal borsellino.

## 2. «Cold Iron» diventava «Freddo»

**Causa:** un errore di scrittura nella tabella dei materiali (`weaponMaterials.ts`, `nameIt: 'Freddo'`, presente dalla prima versione della tabella). Non c'è nessun passaggio che scambi il materiale per il tipo di danno. Ora è **«Ferro Freddo»**: vale per le tre finestre delle opzioni e per i nomi composti.

**Guardia** (`weaponMaterialNames.test.ts`, aggiunta a `test:guardie`): nessun materiale si chiama come un tipo di danno diverso da sé; il nome sta nei nomi italiani dei suoi pezzi e lingotti; coincide con `materials.*` e `damage.*` del dizionario. Nessuna eccezione (le due differenze trovate sono state decise dall'utente).

## 3. «Nome personalizzato» in inglese

Il suggerimento del campo mostra il nome italiano nelle finestre di scudo, armatura e **arma** (stesso difetto, finestra non aperta dal QA).

## 4. Nomi composti con le rune

- **«Runa Grande Resiliente Catena Lunare»:** il nome composto toglieva solo la parola inglese «Rune». Ora toglie anche «Runa», come i nomi delle armi; dopo la revisione, con il grado tra parentesi (sotto, B1), il nome è «Resiliente (Superiore) Catena Lunare».
- **Il «+1» della Catena Lunare:** è voluto. La Catena Lunare è un'armatura specifica, «+1» di suo (descrizione e rune del catalogo), e le rune di base fanno parte del suo nome (`armorRunesBeyondBase`, fissato in `baseRunes.test.ts`). Non cambiato.
- **«+3 Steel Shield»:** cambiato dopo la decisione dell'utente (vedi «Decisioni dell'utente»). Il nome salvato usa la base inglese; Difesa e inventario lo ricompongono nella lingua della scheda.

## 5. Due voci «Nessuno» e «Standard (Acciaio/Ferro)»

La tabella dei materiali ha una voce `none` e ogni tendina ne aveva già una sua con lo stesso valore. Le opzioni non ripetono più quella della tabella: resta «Nessuno», nelle tre finestre.

## 6. Mutaforma

- **«Animale:Pipistrello»:** aggiunto lo spazio, anche in «Forma Animale:».
- **Velocità di tutti i tipi senza tipo scelto:** il tipo si sceglie nel suo slot, quindi le regole di tipo non sono condizioni da confermare nel pannello. Senza scelta il tipo ora conta come «non scelto» (`buildSheetFacts`): nessuna riga di Velocità o taglia. Col tipo scelto restano le sue; lo squalo in forma animale tiene la Velocità sul terreno 0, che è la sua regola.
- Senza tipo restava anche il menù «Dedizione della Creatura Mutaforma» delle opzioni dei talenti (la forma), che non attivava più niente: ora compare solo dopo la scelta del tipo.

La correzione è limitata al Mutaforma.

## Test visti rossi prima del fix

- `BuyAddsCopy.test.tsx` (monta i pannelli veri e preme «Compra»): **10 rossi su 13**. Armi, le tre sequenze del QA (Pugnale e Arco Lungo impugnati, Scimitarra riposta): una copia invece di due. Armature e scudi: voce assente o una copia invece di due. Verdi anche prima: arma non posseduta, sola copia inattiva di un'arma, monete insufficienti. Dopo la correzione ho aggiunto il caso dell'armatura con la sola copia inattiva (non visto rosso); per lo scudo quel caso non ha un test suo.
- `weaponMaterialNames.test.ts`: **3 rossi su 5**.
- `OptionsModalsIt.test.tsx`: **11 rossi su 14** (doppio «nessuno» e suggerimento inglese nelle tre finestre, «Runa» nei quattro nomi resilienti e in quello della Catena Lunare). I tre casi del «Ferro Freddo» erano già verdi: il materiale l'avevo corretto prima di scriverli.
- `WerecreatureNoType.test.tsx`: la riga senza tipo (15 righe invece di zero), lo spazio (10 etichette) e il menù della forma, rossi ciascuno prima della sua correzione. I casi pipistrello e squalo erano verdi e controllano che le righe del tipo restino. Aggiunto dopo (non visto rosso) il caso con il tipo scelto dallo slot vero (`setFeatPlanChoice`): righe e menù compaiono.

**Audit delle spunte** (`situationalToggleCoverage.audit.test.ts`): dopo la correzione del Mutaforma segnalava la forma «senza posto nel pannello», perché la sua scheda di prova non sceglie il tipo. Il requisito è cambiato (senza tipo non si offre niente): la scheda di prova ora ha un tipo, così l'audit continua a controllare che le forme abbiano il loro gruppo. Non l'ho messa tra le eccezioni.

## Verifiche

In sequenza e a `maxForks=2`.

- **Test pertinenti:** 270 file (quelli che importano i moduli toccati, più i test del pannello situazionale), in cinque gruppi. Prima corsa: 2 rossi. Uno era l'audit delle spunte (sopra). L'altro era mio: un `focus()` aggiunto a `fakeReactRoot.ts` copriva quello che `GMAddCreaturePopover.test.tsx` mette per conto suo; in quella corsa due processi di Vitest sono anche usciti in modo inatteso. Tolto: ora lo mette solo il mio file di test, e `fakeReactRoot.ts` non cambia. Rilanciato il primo gruppo con i due file corretti: 61 file, 395 test verdi, nessun processo caduto. Gli altri quattro gruppi: il secondo 59 file (1012), il terzo 60 (1340), il quinto 30 (503) verdi; il quarto 59 file su 60, con il solo rosso dell'audit delle spunte, poi verde nel rilancio e nelle guardie.
- **test:guardie** verde: principale 62 file, 3684 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test.
- **Isolati dell'avvio** (`gameDataModuleScan`, `App.gameDataGate`): 2 file, 11 test verdi.
- **`npm run lint`** completo: 0 errori, 62 avvisi (il tetto).
- **check:delegato** `--base origin/lavoro/migliorie-6` (senza `--audit`): verde, `tsc -b` 0 errori, eslint 0 problemi su 17 file, 11 file di test cambiati verdi. La base non è avanzata.
- **Dopo la revisione dell'advisor** (due casi di test in più): i quattro file di test nuovi e `GMAddCreaturePopover.test.tsx` verdi (50 test), eslint pulito sui due file toccati, `tsc -b` 0 errori.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati. È cambiato `buildSheetFacts` (i fatti letti dalle regole): **l'audit completo degli effetti va lanciato prima dell'unione** (nelle guardie girano solo i nove file di audit).

**Browser** (italiano, 1440, schede di prova poi cancellate):

| Prova | Esito |
|---|---|
| Pugnale impugnato → «Compra (0.2 mo)» | da 100 mo a 99 mo e 8 ma, due Pugnali e due carte |
| Armatura di Cuoio indossata senza voce → «Compra» Cotta di Maglia | 6 mo scalate; nello zaino ci sono entrambe, indossata la Cotta |
| Scudo d'Acciaio con 7 PF → «Compra» lo stesso | 2 mo scalate; due scudi, il nuovo a 20 PF imbracciato, il vecchio con 7 |
| «Opzioni armatura» e «Opzioni scudo» | «Ferro Freddo (Liv. 2, 20 mo)», un solo «Nessuno», suggerimenti «Cotta di Maglia» e «Scudo d'Acciaio» |
| Mutaforma col pipistrello | «Forma animale» e «Forma ibrida» con le sole Velocità del pipistrello |
| Mutaforma senza tipo | nessuna riga e nessun menù nel pannello |
| Finestra del Mutaforma, carte dei tipi | «Animale: Pipistrello» e così per le nove |

## Checklist

1. **Test rosso prima del fix:** sì (vedi sopra).
2. **Stringhe in entrambe le lingue:** nessuna chiave nuova.
3. **Nomi inglesi nell'interfaccia italiana:** tolto il suggerimento inglese nelle tre finestre.
4. **Slug e `_id`:** il Mutaforma si riconosce dallo slug dei talenti attivi (`featSlugs`) e, nel menù, da `feat.id` (slug); le copie comprate da `itemKey`.
5. **Livello:** la Dedizione sopra il livello non conta; niente viene cancellato.
6. **Righe inerti nel pannello:** tolte quelle del Mutaforma senza tipo.
7. **Dati calcolati nell'inventario:** nessuno nuovo; i nomi si ricompongono alla lettura come prima.
8. **Desktop e mobile:** logica comune ai due; nessun CSS toccato. Nel browser 1440; a 375 solo il nome dello scudo nel suo riquadro.
9. **Doppia applicazione:** un solo addebito e una sola voce per acquisto; l'oggetto nello slot prende una voce solo se non ne ha.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** nessuna regola di gioco nuova. La Velocità 0 dello squalo è la regola del catalogo, non riletta sul manuale.
12. **Advisor:** prima dei test (invariante dell'acquisto, test montati, ricerca di tutti i punti d'acquisto) e a lavoro committato.
13. **Estensione ad altri casi:** acquisti di armi, armature, scudi, equipaggiamento e personalizzati; suggerimento e «nessuno» in tutte le finestre; guardia su tutti i materiali.
14. **Test di tutta l'area:** vedi «Verifiche».
15. **Tutte le strade dello stesso dato:** acquisti (due pannelli e tab Equipaggiamento); nome dei materiali (finestre, nomi composti, dizionario).
16. **Collisioni e doppioni:** ogni copia comprata ha il suo `instanceId`.

## Non verificato

- Telefono vero; interfaccia inglese nel browser; a 375 tutto tranne il nome dello scudo nel suo riquadro.
- Il nome salvato in inglese non l'ho riprovato nel browser (i test montati premono i pulsanti veri).
- Nel browser: acquisto di un Arco Lungo e di una Scimitarra riposta (coperti dai test montati); «Opzioni arma».
- Nomi composti salvati prima della correzione (con «Freddo», «Runa …» o «+3»): Difesa, inventario e stampa li ricompongono alla lettura; nei punti che mostrano il nome salvato restano com'erano fino al prossimo salvataggio.
- Le armi salvano il nome composto come prima: non le ho toccate.
- L'audit completo degli effetti, la suite completa, la build e `test:isolated` per intero: non lanciati.

## Decisioni dell'utente (2026-11-27, riferite dal coordinatore)

Applicate in un secondo passaggio sullo stesso branch; segnate in `GLOSSARIO-IT.md`.

1. **Scudo con la runa Rinforzo:** il grado per esteso al posto di «+N», per tutti i gradi e tutti gli scudi: «Scudo d'Acciaio (Rinforzo Moderato)», in inglese «Steel Shield (Moderate Reinforcing)». Il grado sta in fondo; rune di proprietà e materiale restano davanti al nome. La runa di base di uno scudo specifico continua a non comparire. `baseRunes.test.ts` ora chiede il grado e non più «+5».
   - **Gradi:** ho preso quelli degli oggetti «Runa di Rinforzo (…)» del catalogo: Minore, Inferiore, Moderato, **Superiore** (Greater), **Maggiore** (Major), Supremo. La tendina delle opzioni dello scudo ne usava altri («Rinforzo Maggiore» per Greater, «Suprema» per Major, «Estrema» per Supreme): ora ha i nomi del catalogo, uguali al nome composto.
2. **«Abisio» ovunque:** i tre oggetti (Frammento, Lingotto, Polvere), le descrizioni del metallo e quella dell'Inventore.
3. **«Mitral» ovunque:** il dizionario, i due «Ferro da Cialde» e quattro descrizioni che scrivevano «mithral».

**Voci vietate nuove** (`glossario-vietati.json`): «abysium» (escluso «Abysium Horror», nome inglese di una creatura in un elenco di dati) e «mitrile». «mithral» non è vietato: non era tra le richieste.

**Test visti rossi prima del cambio:** 18 su 75 (i sei gradi, le sei voci della tendina, il caso con runa di proprietà e materiale, `baseRunes.test.ts`, tre casi sui materiali e le voci vietate). Dopo: 75 verdi.

**Browser** (italiano): a 1440 «Mitral Scudo d'Acciaio (Rinforzo Moderato)» nello slot, i sei gradi nella tendina, «Mitral» tra i materiali; a 375 il nome va a capo senza tagli e la pagina non scorre di lato.

### Il nome salvato (trovato dalla revisione del secondo passaggio)

«Salva», «Compra» e «Riponi» di armature e scudi scrivevano sulla voce dello zaino il nome composto con la **base inglese** e le **rune nella lingua dell'interfaccia**: con il grado per esteso sarebbe venuto «Steel Shield (Rinforzo Moderato)» (alle armature con una runa resiliente o di proprietà succedeva già: «Resistente al Fuoco Chain Mail»). Alcuni punti mostravano il nome salvato così com'è: la scheda di testo esportata (poi corretta, vedi «Ricontrollo di #329»), le attivazioni degli oggetti e il modale dell'Inventore. Avevo elencato anche un «suggerimento» in `GearPanel`: era sbagliato. Ora il nome salvato è **inglese**, come quello di ogni altra voce; Difesa, inventario e stampa lo ricompongono nella lingua della scheda. I nomi misti già salvati si sistemano al primo salvataggio.

`DefensePanelStoredName.test.tsx` (monta il pannello in italiano e preme «Salva senza pagare» e «Riponi»): **4 rossi su 4** prima della correzione.

### Verifiche del secondo passaggio

In sequenza e a `maxForks=2`.

- **Test pertinenti ai nomi:** 83 file; 82 nella configurazione principale (2085 passati, 1 saltato) e `src/data/i18n/index.test.ts` con quella isolata (1 verde).
- Dopo la correzione del nome salvato: i 25 file su Difesa, equipaggiamento e nomi di armature e scudi, 431 test verdi.
- **Sul codice finale:** `test:guardie` verde (principale 62 file, 3686 passati e 11 saltati; audit 9 file, 78 test; isolati 2); `npm run lint` 0 errori e 62 avvisi; `check:delegato` `--base origin/lavoro/migliorie-6` (senza `--audit`) verde, con `tsc -b` 0 errori, eslint 0 problemi su 25 file, 16 file di test cambiati verdi. La base non è avanzata.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati. L'audit completo lo lancia il coordinatore.

## Revisione di #329: le due basse

### B1. Gradi delle rune

Regola (decisione del coordinatore, con i gradi già approvati): il grado sta **tra parentesi**, con la stessa parola in tutte le rune: Greater = **(Superiore)**, Major = **(Maggiore)**.

- **Resiliente e Colpitore:** tendine «Runa Resiliente (Superiore)», «Runa Colpitore (Maggiore)»; nomi composti «+1 Resiliente (Superiore) Cotta di Maglia», «+2 Colpitore (Superiore) Spada Lunga», con il grado nella posizione di prima. L'inglese non cambia. `weaponName.ts` scriveva a mano «Colpitore Maggiore» e «Colpitore Supremo»: ora legge la tabella. Aggiornate anche le due chiavi `weapons.greaterStriking` e `weapons.majorStriking` di `it.ts`.
- **Altre rune fondamentali:** le rune di potenziamento sono «+N», senza gradi; quella di Rinforzo era già a posto. Resiliente e Colpitore non hanno versioni minori.
- **Rune di proprietà (oltre le due nominate):** la guardia «in tutte le rune» ha trovato **57 nomi** (27 d'arma, 30 d'armatura) con «Maggiore» per Greater o «Suprema/o» per Major: nella stessa tendina «Maggiore» avrebbe indicato due gradi diversi. Cambiata **solo la parola del grado**, ora tra parentesi («Corrosivo (Superiore)», «Ombra (Maggiore)», «Temibile (Moderata)»).
- **Testi:** quattro collegamenti a rune nella descrizione di un talento e la descrizione delle Fibbie di Ouroboros, che rendeva due volte «greater» con «maggiore». Le altre quattro descrizioni controllate con questi gradi erano già giuste.
- **Guardia** `runeGradeNamesIt.test.ts`, in `test:guardie`: per le tre tabelle, ogni rune con un grado inglese finisce con la parola di quel grado tra parentesi e non ne ha altre fuori.

**Non cambiato, da decidere:**
- **«Colpitore» o «Colpo Potente»:** il glossario (riga della coppia «potency / striking / resilient») e gli oggetti del catalogo dicono «Colpo Potente», la tabella delle rune e l'interfaccia «Colpitore». Ho lasciato la base dell'app: cambiarla tocca dizionario, scomposizione del danno e istantanee.
- **Mitiche:** le rune dicono «Resiliente Mitica» e «Colpitore Mitico», il catalogo «Resiliente Mitico» e «Colpo Potente Mitico».
- **Basi diverse dal catalogo** in diverse rune di proprietà (per esempio «Fiammante» e «Infuocata», «Impattante» e «Incisiva», «Spaventoso» e «Terrificante», «Spegnefuoco» ed «Estinzione»).
- **Posizione del grado nei nomi composti:** è rimasta quella di prima, quindi «Colpitore Corrosivo (Superiore) Spada Lunga» (Colpitore semplice e Corrosivo superiore) si può leggere come un nome solo con un grado solo.
- Le armi salvano ancora il nome composto nella lingua dell'interfaccia: nelle schede salvate prima restano le parole vecchie dove il nome salvato è mostrato così com'è. Due fixture del QA (`scripts/qa/fixtures`) hanno «+3 Colpitore Supremo …» come nome salvato; non le ho toccate.

### B2. Mutaforma: un solo lettore del tipo

`getWerecreatureType` (`werecreatureArchetype.ts`): vale la scelta del talento nel suo slot (`werecreatureDedication`); `werecreatureArchetype.selectedType` è la riserva delle schede vecchie. Lo usano il menù della forma, le regole del pannello (`buildSheetFacts`) e, tramite `getWerecreatureArchetype`, Colpi, Velocità e finestra: anche questi leggevano solo `selectedType`. `importCycles.test.ts` verde.

### Test visti rossi (revisione)

**6 rossi su 14:** cinque della guardia dei gradi (parentesi, parole fuori, catalogo, nomi composti, chiavi del dizionario) e il menù della forma con la sola scelta del talento, su una scheda costruita con `setFeatPlanChoice` togliendo `werecreatureArchetype`. Il caso del lettore (sola riserva, disaccordo, nessuna delle due) è stato scritto dopo l'helper. Ho aggiornato due miei test che chiedevano «Grande Resiliente» (`OptionsModalsIt`, `DefensePanelStoredName`): è cambiato il requisito.

### Verifiche (revisione)

In sequenza e a `maxForks=2`, sul codice finale.

- **Test pertinenti:** 370 file. 368 nella configurazione principale (6511 passati, 1 saltato) e 2 con quella isolata (6 passati).
- **`test:guardie`** verde: principale 63 file, 3693 passati e 11 saltati; audit 9 file, 78 test; isolati 2.
- **`npm run lint`:** 0 errori, 62 avvisi. **`check:delegato`** `--base origin/lavoro/migliorie-6` (senza `--audit`) verde, `tsc -b` 0 errori. La base non è avanzata.
- **Browser** (italiano, scheda di prova poi cancellata). A 1440: arma «+2 Colpitore (Superiore) Corrosivo (Superiore) Spada Lunga», armatura «+2 Resiliente (Maggiore) Cotta di Maglia», le due tendine con i gradi nuovi; su una scheda con la sola scelta del talento (squalo) il menù della forma e le quattro Velocità. A 375: il nome lungo dell'arma va su due righe, senza tagli né scorrimento laterale.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati. L'audit completo lo lancia il coordinatore.
- **Non verificato:** i nomi delle armi salvati prima con le parole vecchie, nei punti che mostrano il nome salvato così com'è.

## Ricontrollo di #329: tre basse

### Glossario

Nella voce «Gradi di tutte le rune» gli esempi sono ora solo «Resiliente (Superiore)» e «Corrosivo (Superiore)», con la nota che «Colpitore» o «Colpo Potente» è ancora aperto.

### Nomi salvati dalle schede vecchie

`getRecomposedItemName` (`inventoryData.ts`) ricompone il nome dalla voce: rune, materiale, nome scelto a mano; per le armi con `getEquippedWeaponDisplayName`, per il resto con `getInventoryItemName`.
- **Esportazione di testo** (menu della scheda): usa il nome ricomposto, in inglese come il resto del testo. Una scheda con «+2 Colpitore Maggiore Spada Lunga» e la runa Greater esporta «+2 Greater Striking Longsword».
- **`GearPanel.tsx`, riga indicata:** usa il nome ricomposto nella lingua della scheda. **Non è un suggerimento al passaggio del mouse:** è il titolo della finestra di un oggetto personalizzato, che non ha un nome composto, quindi a schermo non cambia niente. Nell'inventario le righe delle armi mostrano il nome di catalogo senza rune (come prima): lì il nome salvato non compare. Per questo il test controlla il nome ricomposto nelle due lingue e l'esportazione, non un suggerimento.
- Le attivazioni degli oggetti e il modale dell'Inventore in quel giro mostravano ancora il nome salvato: corretti nell'ultimo giro.

### Mutaforma: la Dedizione tolta

`dropRemovedWerecreatureType`, all'inizio di `migrateFeatPlanChoices`: se sulla scheda non c'è **più nessuna voce** della Dedizione, `werecreatureArchetype.selectedType` viene cancellato, prima che la migrazione possa copiarlo in una Dedizione ripresa. Sta lì perché ogni strada che toglie un talento passa dal ricalcolo. Una Dedizione sopra il livello o in uno slot inattivo ha ancora la sua voce e tiene il tipo. Le anteprime del piano, che ricalcolano senza i talenti dei livelli più alti, non vengono salvate.

### Test visti rossi (ricontrollo)

**4 rossi su 13:** i tre di `oldSavedItemName.test.ts` (nome ricomposto, nome scelto a mano, esportazione) e la sequenza «Lupo, Dedizione tolta, Dedizione ripresa» con `removeDedicationAndArchetypeFeats`, la funzione del pulsante «Rimuovi». Il caso della Dedizione sopra il livello era già verde e controlla che il tipo resti.

### Verifiche (ricontrollo)

In sequenza e a `maxForks=2`.

- **Test pertinenti:** 130 file. Un solo rosso, la scansione delle letture grezze di `character.feats`: la pulizia del tipo deve vedere tutte le voci, quindi la riga è segnata con `// feats-grezzo:` e il motivo (solo un commento).
- **Sul codice finale:** `test:guardie` verde (principale 63 file, 3693 passati e 11 saltati; audit 9 file, 78 test; isolati 2); `check:delegato` `--base origin/lavoro/migliorie-6` (senza `--audit`) verde, `tsc -b` 0 errori; `App.gameDataGate` e `gameDataModuleScan` con la configurazione isolata, 11 verdi (l'esportazione, caricata all'avvio, ora importa `inventoryData`). `npm run lint`: 0 errori, 62 avvisi. Dopo la revisione dell'advisor ho aggiunto al test dei nomi un oggetto personalizzato creato come fa l'app (mantiene il suo nome): 3 test verdi, lint di nuovo a 62, `tsc -b` 0 errori. La base non è avanzata.
- **Non provato nel browser** in questo giro: l'esportazione di testo e la sequenza della Dedizione sono coperte dai test.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati.

**Da ricontrollare nel browser:** «Copia scheda» (testo) da una scheda con armi e armature con rune; togliere la Dedizione del Mutaforma dal suo slot e riprenderla: nessun tipo scelto e nessuna riga nel pannello.

## Ultimo giro (chiesto dal coordinatore)

### Il nome ricomposto anche nelle attivazioni e nell'Inventore

- **Attivazioni degli oggetti** (`ItemActivationsSection`): il titolo di ogni oggetto è `getRecomposedItemName`, quindi rune, materiale o nome scelto a mano, come negli altri punti. Un oggetto di catalogo con un suffisso solo nel nome salvato (per esempio l'arma «(verdant)» del Druido) ora si chiama come nell'inventario, senza suffisso.
- **Modale dell'Inventore:** la tendina dell'arma del Potenziamento Offensivo e la riga dei Colpi potenziati dell'«Esplosione distraente» mostrano il nome ricomposto. Cambia **solo il testo**: il valore della scelta resta il nome salvato, come prima (sull'abbinamento vedi «Seguiti»). Le armi base dell'innovazione si scelgono dal catalogo.

Con questo, la bassa sui nomi vecchi è completa nei punti trovati: esportazione di testo, attivazioni, Inventore (e il titolo in `GearPanel`).

### Mutaforma: anche la forma

`dropRemovedWerecreatureType` è diventata `dropRemovedWerecreatureChoices`. Quando la Dedizione non c'è più, con il tipo cancella:
- `currentForm` (torna umanoide) e la trasformazione forzata;
- la spunta della forma del pannello, salvata a parte in `activeToggles`: da sola avrebbe riportato la forma. «Animale» e Dire Growth sono solo del mutaforma; «ibrida» la danno anche il retaggio Beastkin e il talento Anadi «Hybrid Shape», e con uno dei due resta accesa.

Dopo la pulizia non tocca più la scheda. Una Dedizione inattiva o sopra il livello tiene tutto.

### Test visti rossi (ultimo giro)

**6 rossi:** la sequenza di B3 con la forma animale e con quella ibrida, accese sia dalla finestra sia con la spunta del pannello; le attivazioni su una scheda vecchia; la tendina dell'Inventore. Dopo la revisione dell'advisor: la riga dell'«Esplosione distraente» e la sola spunta di Dire Growth rimasta senza Dedizione. Il caso del Beastkin (la sua forma ibrida resta) era già verde.

### Verifiche (ultimo giro)

In sequenza e a `maxForks=2`.

- **Test pertinenti:** 226 file, 5499 passati e 14 saltati. Dopo le ultime due correzioni (riga dell'«Esplosione distraente», Dire Growth): i 30 file mirati su Inventore, mutaforma, spunte, attivazioni, nomi e cicli di import, 270 test verdi.
- **Sul codice finale, `test:guardie`** verde: principale 63 file, 3693 passati e 11 saltati; audit 9 file, 78 test; isolati 2.
- **`npm run lint`:** 0 errori, 62 avvisi. **`check:delegato`** `--base origin/lavoro/migliorie-6` (senza `--audit`) verde, `tsc -b` 0 errori. `App.gameDataGate` e `gameDataModuleScan` (configurazione isolata) 11 verdi. La base non è avanzata.
- **Non provato nel browser.** Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati.

**Da ricontrollare nel browser:** nomi nel riquadro delle attivazioni; tendina dell'arma del Potenziamento Offensivo (innovazione d'armatura), scegliendo l'arma e controllando che il potenziamento si applichi; Mutaforma in forma animale, Dedizione tolta e ripresa: forma umanoide, spunte spente.

## Seguiti (visti, non chiesti)

- Con il tipo scelto, il menù della forma tra le opzioni dei talenti ripete le spunte «Forma animale» e «Forma ibrida».
- Altre scelte di talento non fatte possono elencare nel pannello le righe di tutte le varianti: non ho cercato quali; cambiare la regola per tutti i talenti chiede l'audit degli effetti.
- «Equipaggia» dalla Difesa (gratis) di un'armatura o uno scudo senza copie non crea la voce nello zaino; cambiando scudo così, i danni di quello di prima non vengono salvati sulla sua voce.
- Nelle tendine dei materiali, quelli senza prezzo nella tabella risultano «(Standard)».
- Il suggerimento «Tipo di danno personalizzato» dell'arma mostra il valore inglese.
- Il pulsante d'acquisto scrive i decimali con il punto («Compra (0.2 mo)»).
- Il pannello del Campione scrive «runa Rinforzo minore» (`championBlessingSystem.ts`) e l'etichetta della tendina è «Runa rinforzo» (`it.ts`): formulazioni diverse da «Runa di Rinforzo (…)».
- **Difetto che c'era già, dal codice e non provato:** il Potenziamento Offensivo dell'innovazione d'armatura confronta la scelta salvata (il nome sulla voce dello zaino) con il nome del Colpo, che è quello di catalogo (`armorBoostApplies`, chiamata in `classFeatureStrikes.ts`). Per un'arma con un nome salvato composto o scelto a mano i due non coincidono, quindi il potenziamento non si applicherebbe. La soluzione sarebbe abbinare per voce (`instanceId`) invece che per nome.
- La pulizia del mutaforma non parte su una scheda senza `werecreatureArchetype` in cui sia rimasta solo la spunta della forma ibrida (la dà anche altro). Scegliere il tipo dallo slot crea sempre `werecreatureArchetype`.

## Lezioni

Nessuna lezione nuova. **Candidato hook:** aggiungere `focus()` al DOM finto condiviso (`fakeReactRoot.ts`) per un test sull'`autoFocus` → definire `focus` su `Object.prototype` solo in quel test (già in `docs/lezioni/qa-browser-4.md`; l'ho ripetuto).

## Da ricontrollare nel browser

- A 1440 e 375: «Compra» su un'arma impugnata (Pugnale, Arco Lungo) e su una riposta (Scimitarra): monete scalate una volta, una copia in più in mano, quella di prima com'era.
- A 1440 e 375: Difesa, «Compra» un'armatura e uno scudo già posseduti: due copie, la nuova indossata; lo scudo di prima conserva i danni quando lo riprendi.
- A 1440: «Compra» con monete insufficienti: nessun cambiamento.
- A 1440 e 375: le tre finestre delle opzioni in italiano: «Ferro Freddo», un solo «Nessuno», suggerimento del nome in italiano.
- A 1440: un'armatura con la runa Resiliente: nome senza «Runa», nella Difesa e nell'inventario.
- A 1440 e 375: tendine e nomi di armature e armi con le rune Superiore e Maggiore, anche di proprietà; la stampa. Mutaforma con il tipo scelto dallo slot: Colpi in forma animale.
- A 1440 e 375: scudo con una runa Rinforzo, nei sei gradi: nome in Difesa, inventario e stampa; tendina con gli stessi gradi. «Frammento di Abisio» nel catalogo.
- A 1440 e 375: Mutaforma senza tipo (nessuna riga nel pannello), poi con il tipo scelto dallo slot (le righe tornano); lo squalo; carte dei tipi con lo spazio.
