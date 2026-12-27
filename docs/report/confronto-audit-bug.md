# Confronto audit ↔ bug (QA E1-8, E1-9 e Coda di HANDOFF)

Analisi di sola lettura sulla base `origin/lavoro/migliorie-6` (`0bd6f0b22`), che contiene gli audit uniti con #345, #346 e #348. Domanda: per ogni bug, uno dei **nuovi** audit l'avrebbe visto? Nessun codice cambiato e **nessun test lanciato** (sul PC girava `qa:lingua-layout`): le prove vengono dai report degli audit, dal loro codice e dai loro elenchi noti.

## Esito

| Gruppo | Difetti | Sì | Probabile | No |
|---|---|---|---|---|
| (a) QA E1-8 / E1-9 (B732-B740 e i difetti nei report dei fix) | 25 | **8** (6 con rosso visto, 2 letti dal codice) | **1** | **16** |
| (b) voci aperte della Coda che sono difetti | 23 | **4** (3 con riga in un elenco noto, 1 dal report dell'audit) | **0** | **19** |
| **Totale** | **48** | **12** | **1** | **35** |

Per numero del registro, B732-B740: **visto per intero 1** (B735), **in parte 5** (B732, B733, B737, B739, B740), **per niente 3** (B734, B736, B738).

**Dopo l'analisi:** la riga C20 è aggiornata con l'estensione ai talenti (#354): **parziale (153/257)**. I totali di questa tabella restano quelli dell'analisi (C20 vi è contata tra i «no»).

Nessuno dei «sì» sarebbe scattato con `test:guardie`: servono `audit:effects` (a volte con `AUDIT_FULL=1`) o `qa:flussi` lanciato a mano. In `test:guardie` c'è solo lo scanner del testo italiano sulle stringhe di prova (`testoItLib.audit.test.ts`), che non monta schermate.

## Criterio e unità di conto

- **Una riga è un difetto**, non un numero B: molte righe del registro ne contengono tre o quattro.
- **Sì**: l'audit ha una prova di rosso su quel difetto (*rosso visto*), oppure ha una riga in un elenco noto o il suo report dice di averlo ritrovato (*riga nota*, *report*), oppure verifica il valore esatto, o applica la regola che lo riconosce, in uno stato che il suo codice raggiunge di certo (*letto*).
- **Probabile**: la regola c'è e la superficie è montata, ma arrivare allo stato che mostra il difetto dipende dal campione o dall'esplorazione, e non è dimostrato.
- **No**: tutto il resto, compresi i casi in cui la regola lo riconoscerebbe ma nessuno scenario produce quello stato.
- «Quando gira»: `effects` = `audit:effects` in modo normale; `FULL` = solo con `AUDIT_FULL=1`; `flussi` = `npm run qa:flussi` a mano (circa 10 minuti, Playwright).

I «sì» *letti* non sono stati visti rossi su quel difetto: valgono meno degli altri.

## (a) Bug dei QA E1-8 e E1-9

Oltre ai numeri B ho incluso i difetti dell'app che i quattro report dei fix descrivono anche senza un numero proprio. Non sono nel registro come difetti a sé le righe A6, A22, A24, A25 e parte di A2 (da `fix-qa-e1-8-scudi.md`, `fix-qa-e1-8-mutaforma.md` e `fix-qa-e1-8-inventore.md`).

| ID | Bug | Audit, chiave o cella | Esito | Prova | Quando gira | Motivo |
|---|---|---|---|---|---|---|
| A1 | B732: «Scambia» perde i danni dello scudo che esce | K14, `flussi/inventario.mjs`, passo «"Scambia" dallo zaino (B732)» | **sì** | rosso visto (`audit-k14-flussi.md`, B732 reintrodotto: «ottenuto undefined, atteso 10») | flussi | |
| A2 | B732: scudo o armatura **senza voce** nello slot: «Equipaggia» gratis, «Togli» e «Aggiungi gratis» di un oggetto mai posseduto perdono l'oggetto o non creano la voce | nessuno | no | | | `inventario.mjs` parte sempre da uno scudo comprato, quindi con la voce; non clicca «Togli», non fa «Aggiungi gratis» di uno scudo mai posseduto e **non ha nessun passo sulle armature**. Lo stesso vale per le due copie senza copia fissata |
| A3 | B733: «Danno extra» con i tipi pre-Remaster (Malvagio, Buono, Negativo, Positivo) | nessuno | no | | | sono parole italiane: né testo-it né lingua e layout hanno una regola; nessun audit confronta l'elenco con i tipi del Remaster |
| A4 | B733: suggerimento inglese («slashing») in «Tipo danno personalizzato» | testo-it, regola `inglese` sull'attributo `placeholder` | **sì** | letto: il campo è sempre disegnato; «slashing», «piercing», «bludgeoning» sono «parole solo inglesi» per il lessico (17-20 usi in `en.ts`, 1 in `it.ts`, sotto la soglia); il percorso registrato «WeaponsPanel … Opzioni arma» apre la finestra nel campione | effects | `qa:lingua-layout` legge il segnaposto ma una parola inglese isolata gli passa |
| A5 | B733: «Compra (0.2 mo)» col punto | testo-it, regola `decimale` | **probabile** | la regola è provata sulla stringa (`testoItLib.audit.test.ts` › B733 «Prezzo: 0.2 mo») | effects o FULL | cataloghi e finestre sono montati, ma serve che l'esplorazione scelga un oggetto con prezzo decimale. K14 preme quel pulsante sul Pugnale e controlla solo le monete. `lingua-regole` non ha una regola sui decimali |
| A6 | B732 (fix): la barriera di Luce Solida torna piena allo scambio con uno scudo vero | nessuno | no | | | nessun percorso e nessuna coppia usa la barriera attiva con uno scambio (K9 scudo confronta valori fermi) |
| A7 | B733: materiali senza prezzo indicati «(Standard)» | nessuno | no | | | «standard» è anche italiano (10 usi in `it.ts`); l'etichetta è sbagliata nel significato, non nella lingua |
| A8 | B734: tipo di danno scritto in italiano («tagliente») non riconosciuto al tiro | nessuno (K9 si ferma prima) | no | | | la variante `tipo-personalizzato` (`k9Variants.ts`) scrive solo `slashing`/`piercing`; inoltre `canonicalType` (`k9ParityLib.ts`) traduce le parole italiane nel tipo inglese **su entrambi i lati**, quindi anche con la parola italiana il confronto la nasconderebbe |
| A9 | B735: carta e stampa «contundente» col tipo «Tagliente» | K9, coppia `colpi:tipo di danno carta↔tiro` | **sì** | rosso visto (B735 reintrodotto, 24 differenze) | effects | |
| A10 | B736: Potenziamento Offensivo non applicato con un nome salvato composto, vecchio o scelto a mano | nessuno | no | | | carta, finestra dei dadi e spunta sbagliavano **allo stesso modo**: la parità di K9 è cieca (K9-09 è un altro difetto, il tipo dei dadi). Nessun audit cambia il nome salvato dell'arma scelta |
| A11 | B736: tendina «—» e «Shortsword» in inglese dopo una runa | nessuno | no | | | testo-it riconoscerebbe «Shortsword» (nome con resa italiana), ma nessuno scenario aggiunge una runa all'arma già scelta; il «—» non ha regola |
| A12 | B737: «Copia blocco statistiche» con CA 10 e PF «28/19» (CA, PF massimi, Percezione, TS) | K9, `statistiche:stampa↔blocco statistiche` e `…desktop↔blocco statistiche` | **sì** | rosso visto per la CA (386 differenze); PF massimi, Percezione e TS letti in `compareExports` | effects | |
| A13 | B737: il blocco riporta solo i primi 10 oggetti | nessuno | no | | | K9 non confronta l'elenco degli oggetti |
| A14 | B737: ingombro «0.1» nel blocco | nessuno | no | | | K9 non legge l'ingombro; testo-it non legge il testo copiato negli appunti |
| A15 | B738: carte e stampa delle armi specifiche con le rune di serie | nessuno | no | | | `colpi:carta↔stampa` confronta anche il nome, ma i due lati usavano la stessa funzione; attivazioni ed esportazione, che scrivevano il nome giusto, non sono confrontate. K14 `rune` usa solo armatura e scudo |
| A16 | B739: squalo in forma animale, Velocità di terra 7,5 m invece di 0 | campi delle regole, `BaseSpeed.force`; K14 `mutaforma`, «Velocità in forma animale: terra 0, nuoto 35» | **sì** | rosso visto nei campi (`ruleFields.audit.test.ts` › «B739: il calcolo delle Velocità non legge più `force`»); K14 letto | effects; flussi | K9 non lo vede: scheda, telefono e stampa mostravano lo stesso numero sbagliato |
| A17 | B739: finestra e spunta non allineate sulla forma | K14 `mutaforma`, `attesaForma` (finestra, spunta, Velocità, «Fauci») nei passi «forma dalla finestra» e «spunta» | **sì** | letto: il percorso passa per le due direzioni | flussi | |
| A18 | B739: il menù della forma nelle «Opzioni dei talenti» non allineato | nessuno | no | | | il percorso non cerca un secondo comando per la stessa scelta |
| A19 | B740: le sedie con `force` potevano abbassare la Velocità | campi, fonti con Velocità forzata | **sì** | rosso visto (`ruleFields.audit.test.ts` › «B740: le due sedie tornano con `force`») | effects | l'elenco delle fonti ammesse è chiuso: le due sedie andavano lette una per una |
| A20 | B740: la formula usava il Nuoto del ricalcolo precedente | nessuno | no | | | nessun audit confronta due ricalcoli di una scheda con oggetti (K9 non confronta due stati; `k16OccorrenzeStabile` guarda stirpi e classi; il ricalcolo stabile dei background conta i talenti) |
| A21 | B740: spunta della sedia non accesa di partenza | campi, `DEFAULT_ON_KNOWN`, chiavi `equipment/…chair…\|in-the-chair` | **sì** | rosso visto (› «B740: la spunta delle sedie non più accesa di partenza») | effects | |
| A22 | Fix di B739: con la forma ibrida accesa la spunta «Forma animale» spariva (per esempio il lupo) | nessuno | no | | | K14 `mutaforma` usa solo lo squalo, che ha regole solo animali: il difetto non si vede |
| A23 | B740: riga «Chair» in inglese | nessuno (nuovo) | no | | | testo-it monta le righe degli oggetti, ma **«Chair» non sta né in `en.ts` né in `it.ts`** e non è il nome di una voce: nessuna regola la riconosce. L'aveva in elenco d'attesa la guardia che c'era già (`situationalRowNames.test.ts`) |
| A24 | Fix di B736: due copie col nome di catalogo ricevevano tutte e due il Potenziamento | nessuno | no | | | carta e tiro di ciascuna copia concordano; nessun controllo conta quante carte hanno il bonus |
| A25 | Fix di B736: la tendina offriva anche armi a distanza, che non ricevevano niente | nessuno | no | | | nessun audit confronta le voci offerte da una scelta con il loro effetto |

## (b) Voci aperte della Coda

Stesso ordine della sezione «Coda» di `docs/HANDOFF.md`; le voci che non sono difetti aperti sono dopo la tabella.

| ID | Voce | Audit, chiave | Esito | Prova | Quando gira | Motivo |
|---|---|---|---|---|---|---|
| C1 | EN: «persistent, fire» nel testo dei danni (ancora aperta secondo `qa-giro-l3.md`; non riprovata) | nessuno | no | | | testo-it, lingua e layout e K14 girano solo in italiano |
| C2 | EN: Sfoglia mostra i tratti come slug («entrench-ranged»); da decidere (R2 consigliava di lasciarli) | nessuno | no | | | come C1 |
| C3 | Punto decimale nel borsellino | testo-it, `decimale\|Totale: #.# mo` | **sì** | riga nota (6 casi, 1 nel campione) | effects | |
| C4 | Punto decimale nell'artigianato | testo-it, `decimale\|Livello: # \| Prezzo: #.# mo` | **sì** | riga nota (4 casi, 0 nel campione) | FULL | |
| C5 | «Sacro» / «Empio» tra i tipi di danno | nessuno | no | | | parole italiane lecite (sono tratti): serve un controllo sull'elenco, non sulla lingua |
| C6 | Materiali senza prezzo calcolati a 0 | nessuno | no | | | tabella scritta a mano (`weaponMaterials.ts`): i campi delle regole guardano i dati Foundry |
| C7 | Finestra del Mutaforma senza il +10 di Animal Fleetness | nessuno | no | | | K9 non confronta la finestra con la Velocità applicata; i campi dichiarano Animal Fleetness tra le fonti forzate ma non guardano la finestra |
| C8 | Le regole sul tipo dell'arma ignorano il tipo personalizzato (voluto, da rivedere) | nessuno | no | | | scelta di gioco, non un difetto che un confronto possa riconoscere |
| C9 | Campione: «runa Rinforzo minore» | nessuno | no | | | testo italiano; nessuna regola del glossario sulla forma dei gradi |
| C10 | Beastkin con la Dedizione: due forme ibride, una spunta | nessuno | no | | | K14 `mutaforma` usa un Guerriero umano; compagni e forme copre le forme di battaglia, non queste |
| C11 | «Riponi» senza voce crea la voce senza `instanceId` | nessuno | no | | | come A2 |
| C12 | «Colpitore» (app) contro «Colpo Potente» (glossario) | nessuno | no | | | decisione di terminologia |
| C13 | Rune mitiche: accordo, «Mitico», «+4» | nessuno | no | | | decisione di terminologia |
| C14 | Basi delle rune di proprietà diverse dal catalogo | nessuno | no | | | i due nomi sono entrambi italiani; nessun audit li confronta |
| C15 | Le armi salvano il nome composto nella lingua dell'interfaccia | nessuno | no | | | nessun percorso cambia lingua dopo aver salvato |
| C16 | 105 note delle armi da scrivere | nessuno (nuovo) | no | | | le conta `weaponNotes.test.ts`, che c'era già; una nota mancante non lascia testo a schermo |
| C17 | Righe del pannello in inglese, parte ritrovata (**27** di 55 voci dell'elenco d'attesa) | testo-it, righe `inglese` di `SituationalEffectsPanel` | **sì** | `audit-testo-it.md` («Seguiti di HANDOFF»: ritrovate 27 nel completo) | FULL (una parte anche nel campione) | HANDOFF ne conta 57; il giro del testo italiano ne aveva 55 |
| C18 | Righe del pannello in inglese, parte restante (28) | nessuno (nuovo) | no | | | servono scelte, armi o stati che le schede generate non hanno, oppure il testo a schermo è diverso; restano coperte da `situationalRowNames.test.ts` |
| C19 | Child of Notoriety dà sempre Genealogy Lore | background ed eredità, BE-03, `background:child-of-notoriety:concesso:conoscenza-del-testo-irraggiungibile:underworld-lore` | **sì** | riga nota (alta) | effects (il campione comprende le fonti delle righe note) | |
| C20 | 9 talenti con righe «solo se» a scelta non fatta | scelte dei talenti (#354, aggiunto dopo l'analisi), ST-01 | **parziale (153/257)** | riga nota: i 9 e Animal Swiftness (`audit-scelte-talenti.md`, rosso nei due versi) | effects (la copertura solo con `AUDIT_FULL=1`) | l'ablazione vede qualcosa solo in 153 dei 257 talenti con regole che aspettano una scelta: negli altri la scheda di prova non mostra niente nemmeno a scelta fatta |
| C21 | Talento non ripetibile già posseduto e dato dal background: manca l'avviso nel piano | nessuno | no | | | background ed eredità mette la scheda **in quello stato** ma conta solo le copie (`gia-posseduto-volte-…`); non cerca un avviso. Con lo stesso stato segnala un difetto vicino, il doppione (BE-07) |
| C22 | Incantesimi del Qi esauriti ancora offerti | nessuno | no | | | nessun audit guarda cosa offre quella scelta. **Non ho trovato la fonte della voce**: il solo cenno è il limite in `fix-qa-e1-4.md` («Incantesimi del Qi») e non lo interpreto oltre |
| C23 | QA #310 (non dimostrata): GM a 375, Esc riporta la pagina in cima | K14, solo la causa | no | | | il percorso `gm` gira a 1440 e prova Invio, non lo scorrimento. La stessa riga di codice (`closeField` → `focus()`) è già in `flussi-noti.json` per l'effetto su Invio |

### Fuori tabella

- **Non più aperte, anche se in Coda** (chiuse dal lotto R2, #252, dopo che la voce era stata scritta; ognuna ha il suo test in `pf2eAnnotationParser.test.ts`, letto e non rilanciato): il modificatore «+N» perso tra parentesi (Jaws and Claws 2d6+4); il ternary di livello reso a parole (Sbarramento Acre); «da acido da acido». Se tornassero, l'unico dei nuovi con una regola adatta è testo-it per il terzo (`doppia`, provata sulla stringa), ma non è dimostrato che apra quella voce di Sfoglia. **Da togliere dalla Coda.**
- **Non riprodotta dal codice:** punto decimale nel tesoro del GM (`GMTreasurePanel` formatta già con `it-IT`; altri punti del tesoro non cercati). `fix-qa-e1-8-scudi.md` elenca anche il prezzo in `GearPanel` (le due righe stampano ancora il numero com'è), `GearSellSection` e `BrowseItemDetailModal`: testo-it monta quelle superfici ma non ha trovato righe decimali lì.
- **Non sono difetti dell'app:** la voce che è questo compito; i report /test (principiante e pathbuilder lasciati per decisione dell'utente: non li ho confrontati); `archetype-testmatrix.md` indietro; il timeout di `SpellsPanel.innateSummon` sotto carico; la sessione GM e i dati di prova da cancellare.

## Gli audit nuovi che non vedono nessuna riga

- **K10** (modificatori × tiri): nessuna delle 48 righe riguarda quali modificatori entrano in un tiro.
- **Compagni, famigli, forme di battaglia, evocazioni:** le forme sono quelle di battaglia; il Mutaforma e le sedie non sono tra i soggetti.
- **K16 per occorrenza:** dice se una regola di classe o stirpe ha un effetto; non cambia nomi salvati né scelte dei talenti.
- **Inventario della copertura:** misura che cosa è coperto, non cerca difetti.
- **`qa:lingua-layout`:** apre molte delle superfici di testo (finestre delle opzioni, borsellino, stampa), ma le sue regole di lingua (parole funzionali, sigle, testo grezzo) non riconoscono parole inglesi isolate né decimali; i controlli di layout non toccano nessuna riga.

## Regressioni e difetti che c'erano già

- Regressioni nate da un nostro fix: **B734** (da #331) e **B740** (la parte sulla sostituzione forzata, da #333). B734 non lo vede nessun audit. Per B740 i campi delle regole avrebbero dato rosso su A19 e A21, ma solo lanciando `audit:effects`; il controllo sulle fonti forzate guarda i **dati**, quindi avrebbe chiesto di leggere le due sedie già prima di #333.
- Gli altri c'erano già: un audit nato prima dei QA li avrebbe messi **nel suo elenco noto**, non avrebbe fatto diventare rosso niente. Quanto si vedono dipende dalla lunghezza dell'elenco: testo-it ha 997 righe; i campi delle regole 74 campi non letti e 35 spunte spente, in buona parte «da verificare». Un «sì» qui vuol dire «era scritto», non «qualcuno l'avrebbe notato».

## I «no» per controllo mancante, con una proposta

| Gruppo | Righe | Che cosa manca | Proposta |
|---|---|---|---|
| G1. Stati dell'inventario non prodotti | A2, A6, C11 (3) | K14 `inventario` parte sempre da un oggetto con la voce, senza armature e senza barriera | **Estendere `flussi/inventario.mjs`:** passi sulle armature; uno slot senza voce (fixture); «Togli»; «Aggiungi gratis» di un oggetto mai posseduto; la fixture con la Luce Solida attiva. Dopo ogni passo una sola invariante: ogni oggetto uscito dallo slot ha esattamente una voce, con `instanceId` e i suoi PF |
| G2. Trasformazioni che non devono cambiare niente | A10, A11, A24, A25, C15 (5) | la parità non vede due lati sbagliati allo stesso modo; nessuno cambia il nome salvato o la lingua | **Controllo nuovo, in K9:** sulla stessa scheda cambiare il nome salvato (italiano, vecchio, scelto a mano), aggiungere una runa di proprietà o una seconda copia, cambiare lingua; i **numeri e i bonus della carta devono restare quelli di prima**. E per ogni scelta che indica un'arma: si risolve in una sola voce, il bonus sta solo lì, e ogni voce offerta lo riceve davvero |
| G3. Nomi ed elenchi nelle uscite | A13, A14, A15 (3) | K9 confronta numeri delle statistiche, non elenchi e nomi tra superfici con funzioni diverse | **Estendere K9:** coppia «oggetti: scheda ↔ blocco statistiche» (quanti, quali, ingombro formattato) e coppia «nome dell'arma: carta ↔ attivazioni ↔ blocco statistiche» |
| G4. Quello che il giocatore scrive a mano | A8 (1) | la variante usa solo il valore canonico, e la normalizzazione nasconde le parole italiane | **Estendere `k9Variants.ts`:** «tagliente», « Taglienti » e un testo libero; in più un'asserzione sul valore **grezzo** passato al tiro (deve essere un tipo canonico), prima di `canonicalType` |
| G5. Elenchi chiusi e parole che le regole non vedono | A3, A23, C5, C9 (4) | nessun controllo sull'elenco dei tipi offerti; nessuna regola per una parola fuori da tutti i lessici | (1) **Test sui dati:** i tipi offerti in «Danno extra» sono un sottoinsieme dei tipi di danno del Remaster (C5 dopo la decisione). (2) **testo-it, regola «parola sconosciuta»** sulle etichette brevi: parola che non sta in nessun lessico italiano (prende «Chair»; chiede un elenco di eccezioni, da provare prima di adottarla). (3) Per C9, deciso il formato, una regola nel glossario |
| G6. Tabelle scritte a mano | A7, C6, C7, C14 (4) | nessun audit confronta le tabelle del codice con i dati o con il ricalcolo | **Controllo nuovo «tabelle a mano»:** ogni materiale offerto ha un prezzo, oppure è dichiarato senza e non si compra a 0; le basi dei nomi delle rune coincidono col catalogo; le Velocità scritte nella finestra del Mutaforma sono quelle applicate (anche con Animal Fleetness) |
| G7. Ordine del ricalcolo | A20 (1) | nessun confronto tra primo e secondo ricalcolo sugli oggetti | **Controllo nuovo, economico:** per ogni oggetto con regole, il ricalcolo di una scheda mai calcolata e quello ripetuto danno gli stessi numeri; e cambiando il Nuoto il risultato cambia già al primo ricalcolo |
| G8. Forme del Mutaforma | A18, A22, C10 (3) | un solo tipo, un solo personaggio, nessun controllo sui doppioni | **Estendere K14 `mutaforma`** (o un test montato più rapido): i nove tipi; un Beastkin con la Dedizione; invarianti «le due spunte restano visibili con una forma accesa» e «una sola scelta, un solo comando» |
| G9. Interfaccia inglese | C1, C2 (2) | nessun audit del testo gira in inglese | **Estendere testo-it** con un giro in inglese per le sole regole `grezzo` e `slug`, più «persistent, <tipo>» (C2 dopo la decisione) |
| G10. Scelte dei talenti | C20, C21, C22 (3) | i controlli sulle scelte coprono background ed eredità | **Estendere il controllo «prima della scelta non agisce niente»** ai talenti con scelta (C20). C21: stabilire quale avviso si vuole, poi chiederlo nello stato che l'audit già costruisce. C22: prima ritrovare il caso |
| G11. Già affidate a guardie esistenti | C16, C18 (2) | niente: le contano `weaponNotes.test.ts` e `situationalRowNames.test.ts` | nessun audit nuovo; per C18, volendo vederle a schermo, schede di prova con quelle scelte |
| G12. Scorrimento nel tracker | C23 (1) | nessun controllo sulla posizione della pagina | **Estendere K14 `gm`** a 375: barra PF fuori schermo, Esc, `scrollY` invariato |
| G13. Servono decisioni, non controlli | C8, C12, C13 (3) | | dopo la decisione, per C12 e C13 una regola nel glossario |

I gruppi sommano a 35, i «no» delle due tabelle.

**Ordine che consiglio** (per bug veri presi con poco lavoro): G3 e G4 (estensioni piccole di K9, quattro difetti), G1 (K14, tre), G2 (un controllo nuovo ma generale: è la famiglia di B736, cinque righe), poi G7.

## Seguiti: cose che non tornano (non corrette)

- `docs/report/audit-k14-flussi.md` scrive che il percorso `inventario` prova «armi, armature, scudi»: `flussi/inventario.mjs` **non ha passi sulle armature**.
- `docs/report/audit-campi-regole.md` attribuisce a B739 il `force` delle sedie; nel registro B739 è il Mutaforma e le sedie sono B740 (le prove di rosso restano valide per i difetti descritti).
- `docs/HANDOFF.md`, «Coda»: tre voci già chiuse da #252; «57 righe del pannello» contro le 55 contate dal giro del testo italiano; la voce sugli Incantesimi del Qi non rimanda a un report.

## Comandi eseguiti

Solo lettura: `git` (log, diff, fetch, branch), ricerche nei file, `gh pr view`, e un piccolo script nello scratchpad che conta in `en.ts` e `it.ts` le parole di A4, A7 e A23. Ho anche riletto il grezzo salvato dell'ultimo giro completo di testo-it (stessa regola `decimale`) per le chiavi di C3 e C4.

**Saltati di proposito** (brief: niente test pesanti mentre gira `qa:lingua-layout`): ogni `vitest`, `test:guardie`, `check:delegato`, lint, `qa:flussi`, build.

## Non verificato

- Nessun «sì» è stato riprovato da me: i *rosso visto* sono quelli dichiarati nei report degli audit.
- A4 e A23 vengono dalla lettura del lessico e dei conteggi, non da una corsa dello scanner.
- I report degli audit non li ho ricontrollati riga per riga contro il codice, tranne i punti usati qui.
- Non ho aperto il browser né riprodotto i bug.

## Checklist

1-9, 11, 13-16: non applicabili (nessun codice, nessuna stringa, nessun dato cambiato). 10. Il report dice quello che fa il codice: sì per i punti citati; i limiti sono in «Non verificato». 12. Advisor: sì.

## Test visti rossi prima del fix

Nessuno: nessun fix e nessun test scritto o lanciato.

## Advisor

1. **Prima di scrivere:** fissare criterio e unità di conto (una riga per difetto, colonne «prova» e «quando gira»); non lanciare nessun test; verificare nel codice le varianti di B732, il valore usato da K9 per B734, se B736 e B738 sbagliavano uguale sui due lati; confermare con i test le voci della Coda già chiuse; non interpretare la voce sul Qi; separare le decisioni dai controlli mancanti.
2. **Dopo il primo commit:** controllare che il campo di A4 sia davvero sempre disegnato (sì: fra l'inizio della finestra e il campo ci sono due soli blocchi condizionali, chiusi prima); aggiungere i due difetti di `fix-qa-e1-8-inventore.md` rimasti fuori (A24, A25); rileggere sulla base i numeri citati (997 righe in `testoIt.known.ts`, 74 `UNREAD_FIELDS` e 35 `DEFAULT_ON_KNOWN` in `ruleFields.known.ts`: confermati).

## Candidato hook

Candidato hook: `node -e "…"` con una regex tra doppi apici in Git Bash (due volte in questo compito, il comando fallisce e ferma la catena `&&`) → scrivere uno script `.cjs` con Write. La lezione c'è già in `docs/lezioni/qa-browser-1.md`.
