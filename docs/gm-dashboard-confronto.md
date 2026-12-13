# Confronto: Pathfinder Dashboard (PD) e il nostro pannello GM

Data: 2026-11-15. Fase 6 di `docs/OBIETTIVI.md`. Analisi sulla carta: nessun codice dell'app è stato toccato.

**Fonti PD** (già nel repo): `docs/gm-dashboard/ricognizione.md`, `area-A.md` (elenco creature), `area-B.md` (tracker), `area-C.md` (statblock e tiri), `area-D.md` (ricerca rapida e cheat sheet), `area-E.md` (impostazioni, PG, custom, dati). Le cinque aree sono tutte integrate.

**Fonti nostre** (lette e verificate sul codice, riga per riga): `src/services/gmSession.ts`, `gmSessionLogic.ts`, `gmSessionCharacter.ts`, `gmSessionMonsterRolls.ts`, `gmGroupInitiative.ts`, `gmStealthDetection.ts`, `gmRollSecrets.ts`, `gmMonstersCloud.ts`, `gmItemLibraryCloud.ts`; componenti `GMSessionManager.tsx`, `SessionPanel.tsx`, `GMMonsterStatBlock.tsx`, `GMMonsterEditor.tsx`, `GMItemLibrary.tsx`, `SharedInitiativeTable.tsx`, pagine `GMMonstersPage.tsx`, `GMSessionPage.tsx`; `src/data/gmMonsters.ts`; `firestore.rules`. I numeri di riga sono quelli di oggi (HEAD `d7bc8a30`).

Legenda colonna «Da noi»: **sì** = c'è e fa la stessa cosa; **parziale** = c'è in forma diversa o ridotta; **no** = manca; **n/a** = non ha senso da noi (la ragione è nelle note).

## 0. In una pagina

- **Il nostro pannello GM e PD sono due strumenti diversi con poca sovrapposizione.** PD è un costruttore d'incontri + tracker + libro di statblock per un GM da solo, tutto in locale. Il nostro pannello è un **tavolo condiviso in tempo reale** (sessione remota Firebase): i giocatori vedono iniziativa e turno, tirano dalla scheda, il GM vede le difese reali dei PG, i tiri segreti e il registro persistente. Questa parte è molto più avanti di PD (§2).
- **Il buco grosso è dal lato mostri.** Da noi un mostro in iniziativa è solo `{id, nome, totale, dex, ordine, abilità}` (`gmSessionLogic.ts:3`): **niente PF, CA, condizioni, commenti, numerazione degli omonimi**. Il bestiario parte **vuoto** (`gmMonsters.ts:24`) e contiene solo creature scritte a mano; i ~7 200 file creatura/pericolo di Foundry sono nel repo (`src/data/pf2e/*-bestiary`, `pathfinder-monster-core*`, `npc-gallery`, `hazards`, 213 MB grezzi) ma **non sono caricati da nessuna parte** (`pf2e-loader.ts` non li cita). PD ha 8 077 creature pronte, ricerca, filtri e barra di difficoltà.
- **Conclusione per la fase 6**: le mancanze «alte» sono quattro e si risolvono in quest'ordine: (1) righe del tracker utilizzabili (numerazione, rinomina, turno precedente); (2) PF/CA/commento per combattente, solo GM; (3) condizioni sui combattenti; (4) archivio creature Foundry con ricerca e conversione in statblock. Il resto (salute visibile ai giocatori, élite/debole, incontri preparati, difficoltà/XP, ricerca rapida, cheat sheet, tiri avanzati) è «media».
- **Area D (ricerca rapida e cheat sheet)**: la ricerca è il punto dove siamo **già avanti nel contenuto** (nomi italiani, alias pre-remaster, meta dell'incantesimo con gittata/area/TS/durata, lista virtualizzata) ma **fuori posto**: sta in `/browse`, per categoria, non nel pannello GM. Il cheat sheet invece **non esiste** da noi: nessuna tabella di CD, danni o reddito (D14-D21, D29) e nessuna prova semplice cliccabile (D30). PD lo dà come tabelle statiche in inglese, riassunti non ufficiali, senza confronto con la CD; da noi sono lavori piccoli e a basso rischio (dati e test puri), con valori verificati sul manuale.
- **Non copiare**: i difetti di PD elencati nei suoi report (iniziativa NaN, `0 PF` non «a terra», XP negativi, `undefined gp` a PL 20, ripiego fuzzy che ignora i filtri, clear senza conferma, `prompt` del browser, drag a ±0,01, Player view solo sullo stesso browser, ecc.). Dall'area D: pannello che non riappare dopo aver svuotato il campo e ridigitare la stessa ricerca, nessun messaggio «nessun risultato», lista senza limite (17 691 righe), dettaglio senza gittata/area/TS/durata, pannello di ~130 px illeggibile a 390 px, prove semplici senza CD, «Massive» 16d6 in una sezione e 18d6 in un'altra, rimando a «Core 471» pre-remaster, «Flat-footed/Off-guard» mescolati, asterischi degli XP senza nota. Il §3 ne richiama solo i più utili come «da non fare».

## 1. Confronto funzione per funzione

Ogni riga: funzione PD | da noi | note. Le sigle (A1, B12, …) sono richiamate nei §3 e §4.

### 1.A Elenco creature, ricerca, filtri (colonna sinistra di PD)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| A1 | Database precaricato (8 077 creature e pericoli, con tratti, livello, fonte) | **no** | Bestiario vuoto (`gmMonsters.ts:24`, `GMMonstersPage.tsx:275-286` elenca solo creature scritte a mano). Dati Foundry già nel repo e inutilizzati (7 215 JSON). Vedi M4 |
| A2 | Ricerca per nome **e** tratti, parole in AND, senza maiuscole | **no** | Nostro elenco: nessun campo di ricerca (`GMSessionManager.tsx:602-686`, `GMMonstersPage.tsx:193-209`, `275-286`) |
| A3 | Esclusione con `-parola` | **no** | Idea riusabile; il bug PD (seconda esclusione rompe tutto) va evitato |
| A4 | Ripiego fuzzy (fuse.js) che mostra 1 creatura «vicina» ignorando i filtri | **no / non lo vogliamo** | Inganna (mostra come risultato ciò che non lo è). Meglio un messaggio «nessun risultato» |
| A5 | Ricerca mentre si digita o solo con Invio (impostazione) | **no** | Basta «mentre si digita» con debounce |
| A6 | Suggerimenti del browser (`datalist`) | **no / bassa** | Poco utile |
| A7 | Scorciatoie `[` `]` `\` (non si possono digitare nei campi) | **no / bassa** | Se mai, scorciatoie diverse da caratteri di testo |
| A8 | Ordine fisso: livello poi alfabetico | **no** | Il nostro elenco è nell'ordine del salvataggio (`loadGMMonsters`, `gmMonsterStorage.ts:18`) |
| A9 | Clic sulla riga mostra lo statblock | **sì** | `GMSessionManager.tsx:626-636` («vedi statblock»), selettore in `GMMonstersPage.tsx:193-209`; statblock in colonna a parte (`GMMonstersPage.tsx:186-230`) |
| A10 | «+» aggiunge all'iniziativa (tira d20 + Percezione, ordina) | **parziale** | Da noi il bestiario ha «Tira» pubblico/segreto per mostro (`GMSessionManager.tsx:664-682`, `rollSessionMonster` `gmSession.ts:377-391`) e il GM sceglie se mettere il tiro in tabella (`SessionPanel.tsx:487-512`). Manca «aggiungi N copie» (vedi B8) |
| A11 | Pallino colorato del livello rispetto al livello del gruppo (e variante daltonici con frecce) | **no** | Dipende da Party Level (A12) |
| A12 | Party Size (1-10) e Party Level (0-20) | **no** | Il livello dei PG collegati non è nemmeno pubblicato: `SessionCharacterStats` non ha `level` (`gmSessionCharacter.ts:7-17`). Vedi M10 |
| A13 | Barra difficoltà con XP e tesoro | **no** | Vedi B19 e M10 |
| A14 | Filtri: rarità (4), taglie (6), ambienti (3), tipi (18) a interruttore | **no** | `GMMonster` ha già `rarity` e `size` (`gmMonsters.ts:11-12`) ma nessun filtro. Vedi M4 |
| A15 | Filtro livelli (Auto = gruppo ±4, min, max, «Tutti») | **no** | Da non copiare: range invertito senza avviso, valori fuori scala accettati, campo vuoto = 0 |
| A16 | Filtro per fonte: 9 gruppi, 342 libri, casella tri-stato di gruppo | **no** | I nostri JSON hanno la cartella (= pack) come fonte; servono i nomi dei libri (esistono in Foundry `system.details.publication`) |
| A17 | «Old versions»: nasconde le creature pre-remaster con omonimo remaster | **no** | I dati sono la 8.6.1 (memoria `pf2e-data-version`): da verificare se i pack contengono doppioni legacy; in caso, regola analoga |
| A18 | Reset filtri + persistenza in `localStorage` | **no** | Da fare insieme ai filtri; il reset di PD cancella anche la ricerca (da non copiare) |
| A19 | «Aggiungi come élite o debole» (livello esatto, scalatura automatica) | **no** | Vedi M8. PD scala a ±2 per livello con un `prompt` nativo, fa errore a livello invariato, prefissa «elite elite elite…», non funziona sui pericoli |
| A20 | Nascondi colonna creature / layout a tre colonne | **parziale** | Da noi due colonne (sessione e statblock, `GMMonstersPage.tsx:178-239`). Layout GM su telefono: **non verificato** (c'è solo il pannello iniziativa dei giocatori, `MobileInitiativePanel.tsx`); PD non è responsive (390 px = 130 px per colonna) |

### 1.B Tracker d'iniziativa e incontro (colonna centrale di PD)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| B1 | Aggiunta PG da testo `nome,iniziativa` | **parziale** | I PG entrano dalla sessione (collegati, `watchMembers` `gmSession.ts:79-81`). Un PG **non collegato** (giocatore senza app) non si può aggiungere come PG: il form rapido crea sempre un «mostro» (`GMSessionManager.tsx:156-172`, `isMonster: true`) |
| B2 | PG salvati / «aggiungi tutti» / auto-salvataggio | **n/a** | Nostro modello diverso: ogni giocatore porta la scheda completa (`getSessionCharacterStats`, `gmSessionCharacter.ts:19-31`) e le difese si aggiornano da sole (`publishSessionCharacter` `gmSession.ts:400-408`) |
| B3 | Iniziativa tirata in automatico (d20 + bonus) | **sì** | Mostri: `handleMonsterRollInit` (`GMSessionManager.tsx:183-187`) e dallo statblock con scelta abilità (`GMMonsterStatBlock.tsx:92-123`); giocatori: tirano loro (`GMSessionPage.tsx:371-385`) |
| B4 | Ordinamento per iniziativa decrescente a ogni modifica | **sì** | `sortInitiative` (`gmSessionLogic.ts:9-11`; a pari totale: mostri prima, poi Destrezza, poi ordine di arrivo) |
| B5 | Modifica iniziativa (doppio clic / menu) | **sì** | Clic sul totale in riga (`SessionPanel.tsx:239-297`); mostro `updateSessionMonsterInitiative` (`gmSession.ts:168-187`), giocatore override `manualPlayerInitiatives` (`gmSession.ts:202-212`) |
| B6 | Riordino a trascinamento (±0,01 sull'iniziativa) | **parziale** | Da noi frecce su/giù (`InitiativeMoveButtons`, `SessionPanel.tsx:299`) e ordine manuale condiviso (`saveManualOrder` `gmSession.ts:78`, `moveInitiativeEntry` `gmSessionLogic.ts:39-45`, `applyManualOrder` `:32-37`), con «Ripristina ordine» (`SessionPanel.tsx:145-154`). Il drag a ±0,01 di PD è un trucco da non copiare |
| B7 | Rinomina combattente (menu, doppio clic sul nome) | **no** | Nessuna UI: il nome si fissa al tiro (`monsterInitiativeEntry` `gmSessionLogic.ts:61-63`). Vedi M7 |
| B8 | Duplica combattente (copia con PF e condizioni) | **no** | Per avere 5 goblin si tira 5 volte dalla stessa riga del bestiario: 5 voci con **lo stesso nome**, indistinguibili. Vedi M2 |
| B9 | Numero progressivo + colore per gli omonimi (Goblin 1, 2, 3) | **no** | Il nome base si riconosce già per l'iniziativa di gruppo (`baseCombatantName` `gmGroupInitiative.ts:13-17`, suffisso « A», « 2», « #3») ma nessuno lo assegna. Vedi M2 |
| B10 | PF per combattente: campo, espressioni (`30-4`), colore a soglie, «a terra» | **no** | `InitiativeEntry` non ha PF (`gmSessionLogic.ts:3`). Il più grosso buco del tracker. Vedi M1. Da non copiare: `-4` che imposta invece di sottrarre; 0 PF che non è «a terra»; PF massimo mai impostato per i PG |
| B11 | CA nella riga | **no** | La CA del mostro sta solo nello statblock (`GMMonsterStatBlock.tsx:194-197`), non in tabella. Per i PG il GM ha già CA e CD nel riquadro giocatori (`GMSessionManager.tsx:440-461`) |
| B12 | Commenti per riga (testo libero) | **no** | Vedi M1 |
| B13 | Condizioni sui combattenti: griglia di 74 icone con ricerca, valore, tooltip col testo | **no** | Sulle schede dei PG le condizioni esistono (`getEffectiveConditions`, `gmSessionCharacter.ts:20`) ma il GM non può assegnarle a un mostro. **C'è già il selettore pronto**: `ConditionBrowser.tsx` (ricerca per nome EN/IT, flag `isValued`, valore numerico, `onAdd(condition, value)`, righe 13-43), usato oggi per le schede. Vedi M3 |
| B14 | Valore libero della condizione (anche `2d6`), rimozione con clic centrale/destro/pressione lunga | **no** | Da non copiare: input libero che spegne l'effetto con `abc`, rimozioni nascoste. Vedi M3 |
| B15 | Effetti numerici delle condizioni sulle creature (CA, TS, Percezione, abilità, attacchi, PF max per Drained) | **no** | Regola utente: gli effetti situazionali sono attivabili, mai solo testo né sempre attivi. Vedi M15 |
| B16 | Fine turno: nessun automatismo (PD non scala Frightened né applica danno persistente) | **parziale (più avanti)** | Sulla **scheda del giocatore** `useTurnEffects` fa scorrere condizioni, buff e timer di classe a fine turno (`useTurnEffects.ts:20-40`). Sui mostri nulla (come PD) |
| B17 | Schede d'incontro multiple (nuova, rinomina, duplica, elimina, cambia) | **no** | Da noi esiste **una sola** tabella per sessione (`Session.monsters`, `gmSession.ts:16`). Vedi M9 |
| B18 | Persistenza degli incontri | **parziale** | La tabella è nel documento Firestore della sessione e sopravvive (`createSession` `gmSession.ts:28-44`, `clearSessionInitiative` `:213-227`); ma è una sola e legata alla sessione, non alla libreria del GM |
| B19 | Barra difficoltà (5 fasce da XP), tesoro per livello | **no** | Vedi M10 |
| B20 | Tre modi di calcolo XP (grezzi / scalati per dimensione / per minaccia) | **no / bassa** | I tre modi di PD sono un punto di scelta, non una regola: da noi le soglie ufficiali con aggiustamento per numero di PG (vedi M10) |
| B21 | Tracker del turno e del round (avanza, imposta, round per scheda) | **sì (più ricco)** | `Session.currentTurn`/`round` condivisi coi giocatori (`gmSession.ts:16`); `nextTurn` (`gmSessionLogic.ts:91-98`); «Turno successivo» col nome del prossimo (`SessionPanel.tsx:67-70`, `128-144`), round −/+/reset (`:86-125`), imposta turno su una riga (`:312-322`), evidenziazione (`:205`). **Manca «turno precedente»**: `prevTurn` esiste ma non è usato da nessuna UI (`gmSessionLogic.ts:101-108`). Manca «salta i combattenti a terra» (PD non lo fa) |
| B22 | Player view (finestra a sola lettura, 8 spunte: iniziativa, PF a banda senza numero, CA, TS, condizioni, commenti) | **sì (diverso e più ricco) + parziale** | Vista condivisa in tempo reale, non «solo stesso browser»: giocatori in `SharedInitiativeTable.tsx` (`GMSessionPage.tsx:397-410`), telefono in `MobileInitiativePanel.tsx`; il GM sceglie cosa vedono: tiri pubblici (`showRolls`, `GMSessionManager.tsx:403-411`) e singoli giocatori (`hiddenPlayers`, `:478-489`). **Mancano** lo stato di salute dei mostri (banda colorata senza numero) e le condizioni dei mostri, perché non esistono PF/condizioni (B10, B13). Vedi M6 |
| B23 | Note dell'incontro (textarea per scheda) | **no** | Vedi M14 |
| B24 | «Svuota incontro» (senza conferma, non azzera il round) | **sì (meglio)** | `clearSessionInitiative` azzera tabella, turno, round, ordine manuale (`gmSession.ts:213-227`) con conferma in riga (`SessionPanel.tsx:155-190`) |
| B25 | Colonne opzionali del tracker (Init., CA, Salvezze, CD Percezione, Commenti, Condizioni) | **parziale** | Il GM vede per ogni PG CA, CD Percezione, CD Tempra/Riflessi/Volontà, CD di classe (`GMSessionManager.tsx:440-461`: PD non ha niente di simile per i PG). Per i mostri niente colonne (nessun dato in riga); nessuna impostazione di colonne |
| B26 | Salvezze cliccabili in tabella (1d20 + bonus, fumetto 2,5 s) | **parziale** | Non in tabella; i tiri di Percezione/TS/abilità/attacchi sono nello statblock (`GMMonsterStatBlock.tsx:128-166`, `223-254`), con dadi 3D e voce nel registro |
| B27 | Menu della riga (Rinomina, Modifica iniziativa, Duplica, Cambia livello, Colore, Elimina) | **parziale** | Da noi pulsanti in riga: imposta turno, rimuovi (`SessionPanel.tsx:301-334`), modifica iniziativa (clic sul totale). Mancano rinomina, duplica, cambia livello. Da non copiare: `prompt` nativi e clic centrale che elimina |
| B28 | «Cambia livello» sulla riga | **no** | Vedi M8 (PD: nessun limite, nome che accumula «elite», PF max negativi) |
| B29 | Elimina riga | **sì** | `removeMonsterFromSession` (`GMSessionManager.tsx:150-154`, `SessionPanel.tsx:324-334`), senza conferma (la rimozione di un **giocatore** invece la chiede: `:467-477`) |
| B30 | «Stessa iniziativa per creature con lo stesso nome» (opzione, vale solo per le aggiunte successive) | **sì (più ricco)** | Iniziativa di gruppo **per tipologia**: i mostri restano separati ma condividono un solo d20; selezione per riga, un solo lancio 3D di N d20 (`gmGroupInitiative.ts:1-12`, `GMSessionManager.tsx:189-223`, `buildGroupInitiativeRoll` `:94-96`) |
| B31 | Layout a tre colonne anche a 390 px; Init. nascosta sotto 993 px | **n/a** | Da verificare nel QA il pannello GM su telefono, vedi A20 |

### 1.C Statblock e tiri (colonna destra di PD)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| C1 | Statblock al clic sulla riga (o hover, impostazione) | **sì / hover non lo vogliamo** | Clic: vedi A9. L'hover cambia il significato del clic (aggiunge): ambiguità da non replicare |
| C2 | Intestazione: nome, livello, tratti con tooltip, taglia, rarità, **fonte** | **parziale** | Nome, livello, rarità, taglia, tratti (`GMMonsterStatBlock.tsx:51-78`); niente tooltip dei tratti, niente fonte |
| C3 | Percezione + sensi, Velocità, CA, TS, abilità, lingue, caratteristiche | **sì** | `GMMonsterStatBlock.tsx:126-185` (percezione e sensi, lingue, abilità cliccabili, 6 caratteristiche), `:194-254` (CA, PF, durezza, velocità, TS). Velocità: in piedi nel testo, senza conversione in **metri** (decisione utente: UI italiana in metri; oggi default «25 ft», `:211`). Vedi M7 |
| C4 | PF con barra collegata al campo PF della riga | **no** | Mostriamo solo i PF massimi (`:198-201`). Vedi M1 |
| C5 | Immunità, debolezze, resistenze | **sì** | Testo libero (`GMMonsterStatBlock.tsx:257-263`; editor `monsterTextFields` `gmMonsters.ts:3`) |
| C6 | Oggetti con tooltip (prezzo, livello, testo) | **no / bassa** | Poco usato al tavolo |
| C7 | Abilità passive, reazioni, azioni a pagamento con icone 1/2/3 azioni e colori per tipo | **parziale** | `monster.actions` con costo `one/two/three/free/reaction/passive` (`gmMonsters.ts:6,8`) in schede uniformi senza icone né colori per tipo (`:331-347`) |
| C8 | Strike con bonus e **penalità multi-attacco** `[+6, +1]` cliccabili, tratti dell'arma | **parziale** | Attacchi con bonus e un solo tiro per attacco (`:265-328`); niente MAP (−5/−10, agile −4/−8). Vedi M13 |
| C9 | Danno cliccabile + pulsante **crit** (danno ×2) | **parziale** | Pulsante «Tira danno» (`:302-310`, la formula si ricava dal testo con regex `:274-277`); **niente critico**. Vedi M13 |
| C10 | Incantesimi: voci Preparati/Innati/Spontanei, attacco e CD, chip per rango con carta di testo al passaggio | **parziale** | Testo libero senza struttura (`monster.spells`, `GMMonsterStatBlock.tsx:350-357`). Mancano CD/attacco incantesimo cliccabile e testo dell'incantesimo: vedi M5 |
| C11 | Dadi nel testo delle azioni (`15d6`, `1d4` round) cliccabili | **no** | `action.text` è testo semplice (`:342`). Vedi M13 |
| C12 | Tiro d20 con bonus a un clic (Percezione, TS, abilità, attacchi) | **sì (più ricco)** | `rollSessionMonster` (`gmSession.ts:377-391`) con dadi 3D, scelta **pubblico/segreto** (`GMMonsterStatBlock.tsx:81-89`) e voce nel registro. PD: solo un fumetto di 2,5 s senza dettaglio dei dadi |
| C13 | Nat 20 / nat 1 evidenziati | **sì** | `isCritSuccess/isCritFailure` (`GMMonsterStatBlock.tsx:139-140`, `247`, `313-316`; `SessionPanel.tsx:461-466`) |
| C14 | Flat check (d20 secco) | **no** | Da noi nessun pulsante di prova semplice nello statblock; il tiro libero d4-d20 (`FreeDiceRoller.tsx`) è montato nella barra della scheda (`TopBar.tsx:254`, `MobileCharacterSheet.tsx:337`), **non** nella pagina GM (da verificare). Vedi M13 |
| C15 | CA e CD non cliccabili, nessun «tira contro CA» | **sì (uguale)** | Neanche da noi; il GM confronta a mano. Buon candidato futuro ma fuori fase |
| C16 | Roll history: testo, recente in alto, non persistente, senza nome e tipo del tiro, senza pulsanti | **sì (molto più ricco)** | Registro **persistente** (`watchRolls` `gmSession.ts:139-148`), con chi/che cosa (`SessionPanel.tsx:425-467`), filtri tutti/pubblici/segreti (`:354-378`), cancella con conferma (`:379-414`, `clearSessionRolls` `gmSession.ts:228-245`) e coda di invio offline (`flushSessionRolls` `:339-357`). Nota: mostra gli ultimi 25 (`SessionPanel.tsx:425`) |
| C17 | Dadi standard d20/d12/d10/d8/d6/d4 con totale, **metà e doppio** | **parziale** | `FreeDiceRoller.tsx` (d4-d20) ma senza metà/doppio e non nella pagina GM. Vedi M13 |
| C18 | «Classic statblock mode» (layout cartaceo con tag rossi) | **no / non lo vogliamo** | Sperimentale anche in PD; il nostro statblock è già un'unica proiezione dell'editor |
| C19 | `description` a scomparsa e «See rules…» con esiti a gradi | **parziale** | Descrizione sempre visibile e bilingue (`descriptionIt`, `GMMonsterStatBlock.tsx:360-364`); niente «see rules» (le regole delle abilità di Foundry si risolvono con il glossario `bestiary-ability-glossary-srd`, vedi M5) |
| C20 | Conversione dei link Foundry (`@UUID`, `@Check`, `@Damage`) in testo (PD ammette ≈13% di resti) | **n/a ora** | Nessun import Foundry di mostri. Esiste già `pf2eAnnotationParser.ts` per le annotazioni (vedi `PF2E-ANNOTATIONS.md`): da riusare in M5. Difetti PD da evitare: `+null`, `{item|flags…}`, link grezzi, «Recall Knowledge» vuoto |
| C21 | Pericoli (hazard) con CD Furtività, Disable/Routine/Reset | **no** | 372 KB di JSON hazard in `src/data/pf2e/hazards` non usati. Vedi M4/M5 (fase successiva) |
| C22 | Creature custom = riga con nome, livello, PF, CA, 3 TS + **immagine** dello statblock | **sì (molto meglio)** | Editor strutturato completo: caratteristiche, abilità, attacchi con danni tipizzati e secondari, azioni, incantesimi, descrizione EN/IT (`GMMonsterEditor.tsx:550-620`, `gmMonsters.ts:2-17`), sincronizzato nel cloud con merge e lapidi (`gmMonstersCloud.ts`, `gmMonsterSync.ts`). Niente immagine, non serve |
| C23 | Forme multiple (Change Shape) solo come testo | **n/a** | Uguale anche da noi |

### 1.D Consultazione rapida e cheat sheet (area D di PD)

Fonte: `docs/gm-dashboard/area-D.md` (provata nel browser, 2026-11-15; screenshot in `docs/gm-dashboard/img/area-D/`). Il nostro lato è verificato sul codice (non a schermo, vedi §5). **Ricerca rapida PD**: un solo campo in basso a destra sotto lo statblock, indice di 18 000 voci in 17 tipi (Fuse.js, soglia 0,4), primo risultato in dettaglio + lista «Other Results». **Cheat sheet PD**: modale con 16 sezioni (tabelle statiche in inglese, riassunti non ufficiali) e 19 tabelle di azioni.

#### Ricerca rapida (D1-D12)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| D1 | Un solo campo di ricerca sempre visibile, nella colonna dello statblock | **parziale** | Da noi la ricerca esiste ma **per categoria e in un'altra pagina**: `/browse/:category` (`App.tsx:72-73`, `BrowsePage.tsx:20-25`), campo in `ContentBrowser.tsx:285-294`. Nessun accesso dal pannello GM. Vedi M11 |
| D2 | Indice trasversale: 17 tipi (talenti, incantesimi, privilegi, azioni, condizioni, equipaggiamento, armi, armature, rituali, background, eredità, …) con un'unica ricerca | **parziale** | Le categorie nostre sono 7 (`ContentBrowser.tsx:21-23`: talenti, incantesimi, equipaggiamento, condizioni, azioni, eredità, divinità) più stirpi, classi e background nella pagina (`BrowsePage.tsx:21-24`). Gli incantesimi includono già trucchetti, focus e rituali (`ContentBrowser.tsx:105-126`). **Manca la ricerca «ovunque»**; i privilegi di classe stanno solo dentro il browser delle classi |
| D3 | Ricerca solo in inglese («palla di fuoco» → 0 risultati) | **sì (meglio)** | Da noi la chiave di ricerca contiene nome inglese, **nome italiano** e **vecchi nomi pre-remaster** (`mk`, `ContentBrowser.tsx:75-78`). PD con «magic missile» mostra in testa un background (Magical Misfit) perché non conosce l'alias di Force Barrage |
| D4 | Tolleranza agli errori di battitura (Fuse): «firebal» trova Fireball; «fiyerbal» trova Herbalist | **no / non lo vogliamo** | Da noi corrispondenza per sottostringa (`ContentBrowser.tsx:268-269`). La tolleranza di PD produce primi risultati fuorvianti; per il pannello GM basta la sottostringa. Stessa famiglia di A4 |
| D5 | Ordine dei risultati: rilevanza Fuse (spesso strana: «heal» → Healer's Toolkit prima dell'incantesimo; «healing potion» → Greater prima di Lesser, alfabetico) | **no** | Da noi ordine alfabetico per nome mostrato (`sortByDisplayName`, `ContentBrowser.tsx:268`). Per una ricerca trasversale serve un ordine esplicito: nome esatto, poi inizio nome, poi contiene (vedi L13) |
| D6 | Primo risultato aperto per intero + lista «Other Results» **senza limite** («a» → 17 691 righe, ~4 s di render) | **parziale** | Da noi lista **virtualizzata** (`ROW_HEIGHT`/`LIST_HEIGHT`, `ContentBrowser.tsx:239-240`) e dettaglio a scelta, ma nessun «primo risultato in dettaglio». Per il pannello GM: limite di righe con «mostra altri» |
| D7 | Nessun risultato: **nessun messaggio**; ridigitando una ricerca con lo stesso primo risultato dopo aver svuotato il campo il pannello **non riappare** (bug provato 3 volte) | **n/a (difetti da non copiare)** | Il comportamento da noi non è verificato a schermo. Requisito per L13: messaggio «nessun risultato»; il risultato mostrato deriva dal testo cercato, non da un «ultimo percorso» memorizzato |
| D8 | Tastiera: Invio e frecce non fanno nulla, Tab esce dal campo, la lista non è navigabile; Esc o «x» svuotano | **no** | Da noi lista a clic. Requisito per L13: frecce su/giù e Invio sulla lista, Esc svuota |
| D9 | Dettaglio dell'incantesimo: **non mostra** gittata, area, tiro salvezza, durata, bersagli (esistono nei dati); dell'arma non mostra Bulk e danno, dell'armatura la CA | **sì (meglio)** | `build('spells')` mette in `meta` tempo di lancio, gittata, area, durata e TS (`ContentBrowser.tsx:114-119`); per scudi mostra bonus CA e durezza (`:147`). Tooltip dei tratti di PD (dizionario): non verificato da noi |
| D10 | Formule di dado cliccabili nel dettaglio (cerchio col totale 2,5 s + riga nella cronologia; il potenziamento tira solo la formula del potenziamento) | **parziale** | Il browser nostro segna `targetRolls` per gli incantesimi con TS (`ContentBrowser.tsx:122`); quali tiri offre il dettaglio e se finiscono nel registro: **non verificato**. Nel pannello GM non c'è |
| D11 | Ricerca a 390 px: pannello largo ~130 px, titolo e tipo incollati, righe accavallate: inutilizzabile sul telefono | **n/a (difetto da non copiare)** | Requisito per L13: a 390 px il pannello occupa la larghezza utile (≥ 320 px) e il tipo del risultato sta su una riga propria |
| D12 | Nessuna cronologia, nessun preferito, nessun pulsante «aggiungi all'incontro/commenti»; il campo non si salva tra le ricariche | **no / bassa** | Utile al massimo un «copia nelle note» dopo M14; fuori dal primo giro |

#### Cheat sheet (D13-D31)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| D13 | Modale con indice a sinistra (sticky ≥ 993 px) o pillole (sotto), scorrimento fluido, Esc e clic fuori chiudono; **senza** ricerca, senza evidenziare la sezione corrente, hash nell'URL che non riapre la modale | **no** | Nessun cheat sheet da noi. Da fare: ricerca nelle voci e sezione corrente evidenziata (due mancanze di PD che costano poco). Vedi M12 |
| D14 | CD per livello 0-25 (14…50), con rango incantesimi affiancato | **no** | Nessuna tabella nel codice dell'app (`src/data/module/dc.ts` è codice Foundry legacy escluso dal build) |
| D15 | CD semplici per competenza (10/15/20/30/40) | **no** | Idem |
| D16 | Aggiustamenti di CD (−10, −5, −2, +2, +5, +10) con etichette di difficoltà | **no** | Idem |
| D17 | XP delle imprese (minore 10, moderata 30, maggiore 80, con asterischi **senza nota**) | **no** | Idem. Se si mette, con la nota che PD omette |
| D18 | Danno da caduta (metà della distanza, prono, −6 m su acqua o superficie morbida) | **no** | Nessuna regola di caduta in `src` (solo testi tradotti dei dati). Vedi L14 (valori in metri nell'UI italiana) |
| D19 | Danni ambientali per categoria (minore/moderato/maggiore/**massiccio 16d6–24d6**) con estremi cliccabili | **no** | PD è **incoerente**: nella sezione Terreno il massiccio è 18d6–24d6. Da noi una sola costante per entrambe, valore da verificare sul manuale |
| D20 | Scalare e abbattere: porte, muri, saracinesche con CD, durezza, PF e soglia di rottura | **no** | Idem. Formato «durezza, PF (BT)» comodo al tavolo |
| D21 | Forzare: porta bloccata, bloccata eccezionalmente, saracinesche (5 righe con CD) | **no** | Idem |
| D22 | Copertura (+1/+2/+4 CA; Riflessi e Furtività con copertura piena), con rimando a «Core 471» (pagina del manuale **pre-Remaster**) | **parziale** | La copertura come modificatore di CA/TS è già gestita sulla scheda (secondo quanto scritto in L4, non riverificato qui); manca il riferimento per il GM. Da non copiare il rimando a pagine pre-remaster |
| D23 | Terreno: difficile (+1,5 m), difficile maggiore (+3 m), pericoloso (danni), superficie stretta, terreno accidentato, pendenza; usa «Flat-footed/Off-guard» insieme | **no** | Nessun riferimento. Usare solo i nomi remaster («Fuori guardia») |
| D24 | 27 condizioni riassunte in 1-2 frasi, in tabella; **mancano** Doomed, Dying, Wounded, Unconscious, le condizioni di rilevamento (Hidden, Undetected, Concealed…) e Cursed | **sì (meglio)** | Da noi le condizioni complete con **testo ufficiale e traduzione** (`ConditionBrowser.tsx`, categoria `conditions` `ContentBrowser.tsx:157-163`); nel cheat sheet basta un rimando, non una seconda copia |
| D25 | Morte e morente (stordito→morente, recupero con prova semplice CD 10 + valore morente, ferito, condannato, punti eroe) | **parziale** | Morente e punti eroe sono gestiti sulla scheda del giocatore (limite di morte e CD di recupero in `types/character.ts:1844-1849`, `heroPoints` `:859`, testo `condition.dyingInfo` «CD di recupero {dc} — muori a morente {max}», `en.ts:1103`); per il GM manca il riferimento. Il tiro di PD non confronta con la CD |
| D26 | Incoscienza: 5 modi di svegliarsi | **no** | Nessun riferimento |
| D27 | Individuare le creature: osservato, nascosto (prova CD 11), occultato (CD 5), non individuato, non notato, invisibile | **parziale** | Esiste la **logica** della Furtività contro la CD Percezione dei nemici (`gmStealthDetection.ts`, solo GM), non il testo di regola né la prova semplice |
| D28 | Azioni base e di abilità: 19 tabelle (modo C/E/D, competenza richiesta, CD, tratto, gradi di successo con icone) | **parziale** | Azioni base nel browser `actions` (testo Foundry completo, `ContentBrowser.tsx:164`) e azioni di abilità nella scheda (`SkillActionsModal.tsx:192-276`), non raggiungibili dal pannello GM. Mancano la tabella riassuntiva e le CD calcolate. PD: riassunti non ufficiali, CD spesso solo testo («?», «Perception DC») |
| D29 | Guadagnare reddito: tabella 21 righe × 7 colonne (livello del compito, CD, fallimento, addestrato/esperto/maestro/leggendario, riga critica) | **no** | Da noi solo un testo breve (`skillAct.earnIncome.*`, `it.ts:3619-3630`, usato in `SkillActionsModal.tsx:219-222`). Sul recupero c'è già Cura ferite con le sue formule (`treatWounds.ts`, `RestModal.tsx:30-64`), che PD ha solo come 8 pulsanti di dado |
| D30 | Prove semplici cliccabili (7 nelle condizioni, 1 in morte e morente, 3 in individuare) e 8 formule di Cura ferite: d20 secco, cerchio col totale per 2,5 s, **nessun confronto con la CD** né evidenziazione di 1 e 20 | **no** | Stessa lacuna di C14 (prova semplice nello statblock). Da fare **con** il confronto contro la CD (esito a testo) e voce nel registro. Vedi M13/M12 |
| D31 | A 390 px la modale scorre in orizzontale: tabella «Basic Actions» 455 px e Condizioni 422 px tagliate a destra; i `title` dei tooltip non compaiono su tocco | **n/a (difetto da non copiare)** | Requisito per L14: tabelle responsive su 390 px (scorrimento dentro la tabella o schede), definizioni visibili senza hover |

### 1.E Dati, impostazioni, PG, creature custom (area E di PD)

| # | Funzione PD | Da noi | Note |
|---|---|---|---|
| E1 | 23 impostazioni (clic/hover, auto-ricerca, colonne, XP, accessibilità…) | **no / n/a** | Il pannello GM non ha impostazioni proprie. Servirebbero solo quelle di M1/M6 (colonne, banda di salute) |
| E2 | Accessibilità: dark, dislessia, daltonici, alto contrasto | **no** | Da controllare cosa ha già l'app a livello globale (non è specifico del GM): fuori fase, `bassa` |
| E3 | Manage Player Characters (nome, bonus, PF, CA, TS, modo «pathbuilder») | **n/a** | Nostre schede complete collegate in sessione. Import Pathbuilder: **escluso** (decisione utente 2026-11-12) |
| E4 | Import/export PG `.pfdashpcs` | **n/a** | Le schede si esportano già in JSON proprio (`characterExport.ts`) e si sincronizzano (Drive, Firebase) |
| E5 | Custom Creatures: import/export file `.pfdashcustomcreatures`, «Overwrite?», indicatore memoria 5 MB | **parziale** | Sincronizzazione cloud al posto del file (`gmMonstersCloud.ts`), niente indicatore di memoria (non serve: niente immagini), **niente esporta/importa su file** del bestiario (backup e scambio tra GM). Vedi M9 |
| E6 | Import/export incontri (area di testo con `encounters`, «Apply and Refresh») | **no / n/a** | Con il cloud basta un incontro salvato in libreria (M9); un export su file va col bestiario |
| E7 | Player view: apri in un'altra scheda, si aggiorna da sola, 8 spunte non ricordate | **sì (diversa)** | Vedi B22. Le scelte del GM (`showRolls`, `hiddenPlayers`) sono salvate nella sessione |
| E8 | Persistenza in `localStorage`, controllo versione, ripristino | **n/a** | Il nostro stato condiviso è in Firestore con regole; i dati GM locali (`gmMonsterStorage.ts`) hanno lettura protetta (`ok` flag, `GMMonstersPage.tsx:25-29`) |
| E9 | Info / FAQ / Discord / Donazioni | **no / non la vogliamo** | Non pertinenti |

**Funzioni PD confrontate: 114** (A 20, B 31, C 23, D 31, E 9; le sotto-voci, come i singoli filtri o le singole impostazioni, sono raggruppate nella riga della funzione). Esito sul totale (contato dalla colonna «Da noi»): **sì** 21 (di cui 11 «più ricco/meglio/diverso»), **parziale** 25, **no** 58 (di cui 11 marcati «bassa» o «non la vogliamo»), **n/a** 10. Area D da sola (31 righe): sì 3, parziale 8, no 17 (2 «bassa/non la vogliamo»), n/a 3 (difetti di PD da non copiare).

## 2. Cosa abbiamo noi in più (PD non lo ha)

Tutto verificato sul codice.

1. **Sessione remota in tempo reale** (Firestore): codice a 8 caratteri e link d'invito (`createSession` `gmSession.ts:28-44`, `GMSessionManager.tsx:233-240`), ingresso del giocatore con la sua scheda (`joinSession` `:53-60`), rientro del GM (`joinSessionAsGM` `:45-52`), presenza con battito (`heartbeatSession` `:394-397`). PD: «Player view» sullo **stesso browser**.
2. **Sessione senza GM** (`gmless`): ogni membro gestisce la tabella (`createSession({gmless})` `gmSession.ts:28-30`, `SharedInitiativeTable.tsx:27-32`, `MobileInitiativePanel.tsx:49`).
3. **Schede complete e difese live dei PG**: il GM vede CA, CD Percezione, CD Tempra/Riflessi/Volontà e CD di classe di ogni PG, aggiornate dalla scheda (`getSessionCharacterStats` `gmSessionCharacter.ts:19-31`, `GMSessionManager.tsx:440-461`), con avviso «ultimi valori noti» se offline.
4. **Tiri pubblici e segreti** per i mostri, scelta «aggiungi alla tabella / tieni segreto» (`SessionPanel.tsx:487-512`, `keepMonsterRollSecret` `gmSessionLogic.ts:86-88`) e abilità di iniziativa **nascoste ai giocatori** (`gmRollSecrets.ts`, `gmState/monsterSkills` `gmSession.ts:61-72`, `firestore.rules:94-99`).
5. **Registro dei tiri persistente**, filtrabile, con coda di invio offline e cancellazione con conferma (`gmSession.ts:139-148, 228-245, 301-357`; `SessionPanel.tsx:344-482`).
6. **Dadi 3D condivisi**: il tiro del mostro usa gli stessi dadi fisici 3D e le correzioni a posteriori (`rollSessionMonster`, `GlobalDiceDisplay.tsx`).
7. **Iniziativa di gruppo per tipologia con un solo lancio 3D** (N d20, uno per tipologia) e scelta dell'abilità (`gmGroupInitiative.ts`, `GMSessionManager.tsx:189-223`; vedi anche `docs/INITIATIVE-SKILLS.md`).
8. **Iniziativa con Furtività e rilevamento** contro la CD Percezione dei nemici, solo GM (`gmStealthDetection.ts`, `StealthDetectionInfo.tsx`, `GMSessionManager.tsx:207-216`).
9. **Ordine manuale condiviso** salvato nella sessione (`gmSession.ts:73-78`).
10. **Turno e round condivisi con i giocatori**, e **effetti a fine turno sulla scheda del giocatore** (`useTurnEffects.ts:20-40`, `Session.currentTurn/round`).
11. **Controlli sulla sessione**: nascondere i tiri pubblici (`showRolls`), nascondere singoli giocatori (`hiddenPlayers`), rimuovere un giocatore con conferma e pulizia del suo turno/iniziativa (`removeSessionMember` `gmSession.ts:255-261`, `sessionAfterMemberRemoval` `gmSessionLogic.ts:111-122`).
12. **Libreria oggetti del GM** con sincronizzazione cloud, **regali di oggetti** e **fondo comune in monete** ai giocatori (`GMItemLibrary.tsx`, `gmItemLibraryCloud.ts`, `sendSessionGift` `gmSession.ts:82-93`, `sendSessionCoinGifts` `:105-131`).
13. **Editor di mostro strutturato** (attacchi con danno tipizzato e secondario, azioni con costo, incantesimi, descrizione bilingue EN/IT) e **bestiario nel cloud** con unione per data e lapidi (`GMMonsterEditor.tsx`, `gmMonstersCloud.ts`, `gmMonsterSync.ts:73-122`).
14. **Interfaccia bilingue** EN/IT e giocatori su telefono (`MobileInitiativePanel.tsx`, `useSessionConnection.ts`).

## 3. Mancanze, con priorità

Alta = serve a un GM al tavolo ogni sessione. Media = molto utile, si può prima aiutarsi a mano. Bassa / no = valore scarso o non la vogliamo (con il motivo). Sigle M1… sono i **temi** (un tema può diventare più lotti, vedi §4).

### Alta

| Tema | Cosa manca | Righe PD | Perché è alta |
|---|---|---|---|
| **M1** PF, CA, commento per combattente (solo GM) | Nessun dato di combattimento sulla riga del mostro | B10, B11, B12, C4 | Senza PF in tabella il GM tiene i conti a mente o su carta: è il motivo per cui si usa un tracker. Le **informazioni dei mostri non devono arrivare ai giocatori** (il documento sessione lo leggono tutti: stessa strada già fatta per le abilità, `gmState`) |
| **M2** Numerazione degli omonimi e «aggiungi N copie» | 5 goblin = 5 righe uguali | B8, B9, A10 | Impossibile dire a chi tocca e a chi si sono tolti i PF. L'iniziativa di gruppo già ragiona per nome base (`gmGroupInitiative.ts:13-17`) |
| **M3** Condizioni sui combattenti | Il GM non può marcare un mostro come Spaventato 2, Prono, Afferrato… | B13, B14 | Si usa a ogni scontro. Da noi le condizioni dei PG esistono già e i dati (con traduzioni) pure |
| **M4** Archivio creature Foundry con ricerca e filtri | 7 215 file nel repo, non caricati; ricerca e filtri assenti | A1-A3, A8, A14-A16, A18 | È il valore principale di PD: aprire un mostro e usarlo. Senza, il GM deve ricopiare ogni statblock a mano nell'editor |
| **M5** Conversione Foundry → statblock completo | Attacchi, azioni, incantesimi con CD, abilità, resistenze, descrizioni risolte | C2, C7, C10, C19, C20 | Senza conversione l'archivio è inutilizzabile; la qualità del testo (nessun `null`, nessun `@UUID` grezzo) è il difetto più visibile di PD |

### Media

| Tema | Cosa manca | Righe PD | Note |
|---|---|---|---|
| **M6** Salute dei mostri visibile ai giocatori | Banda di salute senza numero + condizioni pubbliche dei mostri | B22 | Dipende da M1/M3. La decisione sul dettaglio è nel §4 (L3) |
| **M7** Rinomina combattente; «turno precedente»; velocità in metri | Mancano `rename`, il pulsante che usa `prevTurn`; le velocità sono in «ft» | B7, B21, C3 | Piccoli, a basso rischio |
| **M8** Élite / debole | Nessuna variante né cambio livello | A19, B28 | Va fatto con la **regola ufficiale** (Monster Core / GM Core: +2/−2 a CA, attacchi, CD, TS, Percezione, abilità, e PF per fascia di livello), non con i ±2 per livello arbitrario di PD |
| **M9** Incontri preparati (più incontri salvati) ed esporta/importa il bestiario | Una sola tabella per sessione, legata alla sessione | B17, B18, E5, E6 | Si salva un incontro nella libreria del GM (cloud, come il bestiario) e lo si «avvia» nella sessione |
| **M10** Difficoltà e XP | Nessun calcolo di budget | A12, A13, B19, B20 | Va con le **soglie ufficiali** (budget 40/60/80/120/160 XP con aggiustamento per numero di PG) e **XP per differenza di livello** del manuale, non con le soglie «a metà» di PD (50/70/100/140). Serve `level` nelle statistiche dei membri |
| **M11** Ricerca rapida nel pannello GM | `/browse` esiste ma è per categoria e fuori dal pannello: manca un campo unico «cerca ovunque» (incantesimi, talenti, azioni, condizioni, equipaggiamento, eredità) con primo risultato e altri risultati | D1, D2, D5, D6, D8 | Si riusa il codice di `ContentBrowser` (`build(cat)` per categoria, chiave di ricerca con nome IT e alias remaster `:75-78`: **già meglio di PD**, D3). Dettagli scoperti: ordine esplicito (nome esatto → inizio → contiene, non l'ordine Fuse di PD), **limite di righe** con «mostra altri» (PD: 17 691), messaggio «nessun risultato» (D7), tastiera su lista (D8), 390 px utilizzabile (D11). Niente ripiego fuzzy (D4). Privilegi di classe e abilità dei mostri **fuori dal primo giro** |
| **M12** Cheat sheet delle tabelle GM | Nessuna tabella e nessuna prova semplice cliccabile: CD per livello, CD semplici, aggiustamenti di CD, XP imprese, danni da caduta/ambientali, scalare/abbattere, forzare, Guadagnare reddito; regole brevi di copertura, terreno, morte e morente, incoscienza, individuare le creature | D13-D31 | Valori numerici scritti da noi, **testi dei manuali non copiati** (`AGENTS.md`, regola «Manuali»), ognuno verificato sul .txt (PD è incoerente: massiccio 16d6 e 18d6; cita pagine pre-remaster). Le condizioni **non** si ricopiano: rimando al browser esistente (D24). Prova semplice con **confronto alla CD** (D30), tabelle leggibili a 390 px (D31), ricerca nelle voci (D13) |
| **M13** Tiri avanzati nello statblock | MAP, critico (danno ×2), dadi nel testo, prova semplice, metà/doppio | C8, C9, C11, C14, C17 | Tutto dentro `GMMonsterStatBlock.tsx` |
| **M14** Note dell'incontro/della sessione | Nessun campo note | B23 | Piccolo; da salvare come stato GM (non visibile ai giocatori) |
| **M15** Penalità delle condizioni sui tiri del mostro | Le condizioni di M3 non toccano i bottoni dei tiri | B15 | Per regola utente: **attivabili** con un interruttore sul mostro (es. «applica Spaventato 2 ai tiri»), non sempre attive |

### Bassa / non la vogliamo

| Cosa | Righe PD | Motivo |
|---|---|---|
| Modalità hover per lo statblock | C1 | Cambia il significato del clic; non usabile su tocco |
| Ripiego fuzzy che ignora i filtri; tolleranza ai refusi della ricerca rapida | A4, D4 | Mostra come risultato ciò che non lo è («fiyerbal» → Herbalist) |
| Cronologia, preferiti, «aggiungi all'incontro» della ricerca rapida | D12 | Poco usato; al massimo «copia nelle note» dopo M14 |
| Modale con hash nell'URL che non la riapre; tooltip `title` che su tocco non esistono | D13, D31 | Difetti d'uso: da noi definizioni visibili senza hover |
| Pallino/frecce di livello per daltonici | A11 | Solo se si fa M10 con Party Level; altrimenti inutile |
| Scorciatoie `[` `]` `\` | A7 | Rubano caratteri digitabili |
| `datalist` del browser | A6 | Non controllabile |
| Classic statblock | C18 | Sperimentale, nessuna richiesta |
| Statblock = immagine | C22 | Il nostro è molto meglio |
| Filtro «Old versions» | A17 | Da verificare sui dati; se i pack non hanno doppioni legacy, non serve |
| Tre modi XP | B20 | Un solo calcolo ufficiale |
| Colori per badge omonimi | B9 | Basta il numero (accessibilità) |
| `prompt` nativi, clic centrale che elimina, clear senza conferma | B7, B27, B24 | Difetti d'uso: da noi conferme in-pagina |
| Import Pathbuilder dei PG | E3 | Escluso (decisione utente 2026-11-12) |
| Player view solo sullo stesso browser | E7 | Abbiamo la sessione remota |
| Info / FAQ / Discord / Donazioni | E9 | Fuori dal progetto |
| Cambio livello libero senza limiti | B28 | Vedi M8 (solo élite/debole ufficiali) |
| Oggetti con tooltip nello statblock | C6 | Poco usato |

## 4. Lotti piccoli di implementazione (ordine consigliato)

Regole di forma: al massimo 2-3 punti per lotto, nella stessa area di file; ogni punto di logica con la **prova attesa** (ingresso → risultato di un test). Delega a sonnet (effort high) con l'agente `pf2e-implementer`; revisione `pf2e-reviewer` (opus) per i lotti che toccano ricalcolo, traduzioni o dati. Nessun lotto richiede il browser per la logica; il QA nel browser verifica solo l'aspetto del pannello GM (anche su telefono, dove oggi non so com'è).

Le **scelte di design non decise** sono segnate **DECISIONE**, con la mia raccomandazione (regola: il coordinatore decide e la registra in GLOSSARIO-IT / HANDOFF).

### L1 — Righe del tracker: omonimi, rinomina, turno precedente (M2 + M7)

- **File probabili**: `src/services/gmSessionLogic.ts`, `src/services/gmGroupInitiative.ts` (solo se serve riusare `baseCombatantName`), `src/services/gmSession.ts`, `src/components/desktop/SessionPanel.tsx`, `src/components/desktop/GMSessionManager.tsx`, `src/i18n/en.ts` e `it.ts`.
- **Punti**: (1) numerazione degli omonimi + pulsante «aggiungi N copie» sulla riga del bestiario; (2) rinomina del combattente; (3) pulsante «Turno precedente» che usa `prevTurn` (già scritto e mai usato).
- **Completo quando**: tre mostri con lo stesso nome si leggono «Goblin 1/2/3», si rinominano, il turno torna indietro e riporta anche il round.
- **Prove attese** (test puri in `gmSessionLogic.test.ts`): `numberCombatantNames(['Goblin','Goblin','Orco'])` → `['Goblin 1','Goblin 2','Orco']`; aggiungere un quarto «Goblin» a `['Goblin 1','Goblin 2']` → `Goblin 3` (non rinumera i precedenti); `baseCombatantName('Goblin 3')` → `'Goblin'` (il raggruppamento d'iniziativa continua a funzionare); `prevTurn(entries, primo, 3)` → ultimo, round 2 (già coperto dalla logica attuale, `gmSessionLogic.ts:101-108`).
- **DECISIONE**: numerazione a numeri («Goblin 1»), non lettere («Goblin A») né colori. Raccomando i numeri: il suffisso « 1» è già riconosciuto da `baseCombatantName`, i colori non sono accessibili, e le lettere sono ambigue con «Orco A».

### L2 — PF, CA e commento del combattente, solo GM (M1)

- **File probabili**: `src/services/gmSessionLogic.ts` (tipo `InitiativeEntry` e funzioni pure), un nuovo `src/services/gmCombatantStats.ts` (+ test), `src/services/gmRollSecrets.ts` (generalizzare `splitMonsterSkills/mergeMonsterSkills` a un secondo documento), `src/services/gmSession.ts` (`watchSession`, `changeSession`, `writeSessionRoll` vanno già per le abilità), `firestore.rules` (oggi `gmState/{id}` accetta solo `monsterSkills`, riga 96-99: serve `monsterStats`), `SessionPanel.tsx`, `GMSessionManager.tsx`, `src/i18n/en.ts`/`it.ts`.
- **Punti**: (1) modello e logica pura: PF corrente/massimo, danno e cura relativi (non «imposta»), PF temporanei, stato «a terra» a 0 PF, espressioni `30-4`; (2) archiviazione **solo GM** nel documento `gmState/monsterStats` (stessa strategia delle abilità) + regola Firestore; (3) UI in riga GM: campo PF con pulsanti −/+ e campo di danno/cura, CA, commento a una riga.
- **Completo quando**: il GM scrive «danno 7» su Goblin 2 e la riga mostra 5/12 PF; con 0 PF la riga è marcata «a terra»; **un giocatore non può leggere** PF/CA/commento (né dal documento sessione né dai documenti letti dai membri).
- **Prove attese**: `applyDamage({value:12,max:12,temp:0}, 7)` → `{value:5,...}`; con `temp:3` danno 7 → `{value:8, temp:0}` (prima i temporanei); `applyHeal({value:5,max:12}, 20)` → `{value:12}` (non supera il massimo); `parseHpExpression('30-4')` → 26, `'-4'` → **danno 4** (non «imposta a −4»), `'abc'` → `null` (nessuna modifica, nessun NaN); `isDowned({value:0,max:12})` → `true`; `splitMonsterStats(entries)` + `mergeMonsterStats(...)` → ritorno identico (stessa prova che c'è per le abilità); le voci pubbliche in uscita da `splitMonsterStats` **non contengono** `hp`, `ac`, `note`.
- **Attenzione**: la regola Firestore va **pubblicata** per funzionare (`npm run deploy` deploya anche `firestore.rules`): il deploy fuori dal caso autorizzato lo chiede il coordinatore all'utente. Finché non è pubblicata, le scritture su `gmState/monsterStats` falliscono (il lotto deve degradare senza errori: PF solo locali).
- **DECISIONE**: danno e cura **relativi** per default; «imposta» per scrivere un valore esatto. Raccomando entrambi: campo unico con interpretazione esplicita (`-4` = danno 4, `+4` = cura 4, `=12` = imposta), perché al tavolo si scrive il danno subito. PF temporanei: sì (regola di PF2e), un solo campo.

### L3 — Salute dei mostri visibile ai giocatori (M6, dopo L2)

- **File probabili**: `gmCombatantStats.ts` (banda), `gmSession.ts` (`changeSession` pubblica la banda), `SharedInitiativeTable.tsx`, `MobileInitiativePanel.tsx`, `SessionPanel.tsx`, i18n.
- **Punti**: (1) la funzione banda di salute dal rapporto PF/PF massimi; (2) un interruttore per combattente e uno globale «mostra stato di salute ai giocatori» (default: nascosto); (3) la resa nei pannelli giocatore, **con testo** oltre al colore.
- **Completo quando**: acceso, i giocatori vedono «Ferito», «Grave»… ma **mai** il numero di PF (né nel documento sessione).
- **Prove attese**: `healthBand({value:12,max:12})` → `'unhurt'`; `({value:6,max:12})` → `'wounded'`; `({value:1,max:12})` → `'critical'`; `({value:0,max:12})` → `'downed'`; massimo 0 o dati mancanti → `undefined` (niente banda, niente «a terra» fantasma: difetto PD con `0 == ''`). Il documento pubblico dopo la pubblicazione contiene `healthBand` ma non `hp`.
- **DECISIONE**: bande a testo + colore: Illeso / Ferito / Grave / Quasi a terra / A terra. Raccomando soglie PD (colori) ma con etichette e icone, per accessibilità. Default: nascosto (il GM sceglie caso per caso, come con i tiri segreti).

### L4 — Condizioni sui combattenti (M3)

- **File probabili**: nuovo `src/services/gmCombatantConditions.ts` (+ test), `SessionPanel.tsx`, `GMSessionManager.tsx`, i18n. Il selettore **esiste già**: si riusa `ConditionBrowser.tsx` (`onAdd(condition, value)`, ricerca EN/IT, `isValued`), senza scriverne un secondo.
- **Punti**: (1) modello: elenco `{id, value?}` per combattente, pubblico (i giocatori vedono le condizioni dei mostri, come un tavolo normale), con regole di valore (Frightened 2 vs Prone senza valore); (2) aprire `ConditionBrowser` dalla riga e salvare la condizione col valore **numerico validato**; (3) chip sulla riga con rimozione esplicita (pulsante, non clic centrale).
- **Completo quando**: dal tracker si aggiunge «Spaventato 2» a un mostro e il giocatore lo vede; riaggiungerla con un valore più alto aggiorna invece di duplicare.
- **Prove attese**: `addCondition([], 'frightened', 2)` → `[{id:'frightened',value:2}]`; di nuovo `('frightened', 3)` → una sola voce con valore 3; `addCondition([], 'prone')` → senza `value`; `addCondition([], 'frightened', 'abc')` → invariato (input rifiutato, non «spenge l'effetto» come PD); `removeCondition(...)` → lista senza l'id. Le condizioni composte di PD (`alsoGives`: Prone → Fuori guardia, Dying → …) **non** vanno replicate in silenzio: se una condizione ne implica un'altra la UI lo dice (testo).
- **DECISIONE**: usare **le condizioni ufficiali già presenti nei dati** (con le traduzioni esistenti) e non i 74 elementi di PD. Le etichette extra di PD (copertura, scudo alzato, atteggiamenti, scuole di magia) restano fuori da questo lotto: copertura e scudo sono modificatori di CA già gestiti altrove, gli atteggiamenti sono regole di sociale (non condizioni di combattimento).

### L5 — Penalità delle condizioni sui tiri del mostro (M15, dopo L4)

- **File probabili**: `GMMonsterStatBlock.tsx`, `src/utils/conditionModifiers.ts` (riuso di `calculateConditionPenalties`), `gmSession.ts` (la voce di registro dichiara le penalità applicate), i18n.
- **Punti**: (1) interruttore «applica le condizioni del combattente ai tiri» sullo statblock di un combattente in tabella (legame statblock → riga); (2) i bottoni di Percezione/TS/abilità/attacco mostrano il bonus modificato e la formula del tiro lo usa.
- **Completo quando**: con «Spaventato 2» attivo e l'interruttore acceso, un TS di +8 diventa +6 e il registro dice perché; spento, +8.
- **Prove attese**: `monsterRollBonus({bonus:8, kind:'save'}, [{id:'frightened',value:2}], true)` → `{bonus:6, applied:['frightened']}`; stessa chiamata con `false` → `{bonus:8, applied:[]}`; penalità dello stesso tipo non si sommano (regola già in `calculateConditionPenalties`): `[{frightened:2},{sickened:1}]` su un TS → −2 (non −3).
- **Attenzione**: richiede di collegare lo statblock a **una riga** della tabella (oggi lo statblock è del mostro del bestiario, non della riga: `GMMonstersPage.tsx:129-131` cerca la voce per `monsterId`). È la parte difficile, da dichiarare nel brief.

### L6 — Archivio creature: dati e indice (M4, prima parte)

- **File probabili**: nuovo script `scripts/generate-creature-index.mjs` (o estensione di `generate-pf2e-data.mjs`), nuovo `src/data/creatureIndex.ts` (loader lazy), test del loader; **non** toccare `src/data/pf2e/`.
- **Punti**: (1) indice compatto generato a build (nome, livello, tratti, rarità, taglia, fonte, tipo creatura/pericolo, perception per l'iniziativa) — **un solo file** caricato lazy, il resto (statblock completo) in chunk dinamici per pack; (2) loader asincrono con cache che restituisce l'indice e il JSON Foundry di una creatura.
- **Completo quando**: l'app **non** appesantisce il bundle iniziale (il pannello GM carica l'indice solo all'apertura), e l'indice contiene ~7 200 voci con livello, tratti e fonte.
- **Prove attese**: `getCreatureIndex()` → lunghezza > 7 000 (soglia larga: il numero esatto dipende dai pack); ogni voce ha `name`, `level` numerico (−1…25), `traits` array, `source`; nessun duplicato di `id`; `loadCreature('goblin-warrior')` → JSON con `system.attributes.hp.max`.
- **DECISIONE (grossa)**: come riferire una creatura dell'archivio in sessione. **Raccomando** `monsterId = 'db:<slug>'` e lo statblock si risolve dal loader (nessuna copia nel bestiario locale); «Copia nel mio bestiario» crea una `GMMonster` modificabile. Alternativa scartata: copiare sempre ogni creatura usata nel bestiario (gonfia il cloud). Seconda decisione: i **pericoli** (hazard) restano fuori dal primo giro (statblock con Disable/Routine/Reset che la `GMMonster` non modella): primo giro = creature; hazard in un lotto successivo.

### L7 — Archivio creature: elenco con ricerca e filtri (M4, seconda parte)

- **File probabili**: nuovo `src/components/desktop/GMCreatureBrowser.tsx` + `src/styles/gm-creatures.css`, nuovo `src/services/creatureSearch.ts` (+ test), `GMSessionManager.tsx`/`GMMonstersPage.tsx` per inserirlo, i18n.
- **Punti**: (1) ricerca pura per nome e tratti (parole in AND, `-parola` per escludere), con **messaggio** «nessun risultato» (niente ripiego); (2) filtri: livello min/max, rarità, taglia, tipo, fonte (gruppo → pack), con reset che **non** cancella la ricerca; (3) ordine livello poi nome (confronto locale, accenti inclusi) e persistenza dei filtri.
- **Completo quando**: «goblin warrior» trova i goblin guerrieri, `dragon -ancient -adult` esclude **entrambi** i termini (bug PD), filtri e ricerca persistono dopo la ricarica, la lista di ~7 000 voci scorre senza rallentare (virtualizzata o paginata).
- **Prove attese** (puri): `searchCreatures(idx, 'goblin warrior')` → solo voci con entrambe le parole in nome+tratti; `searchCreatures(idx, 'dragon -ancient -adult')` → nessuna voce con «ancient» né «adult» (PD ne mostra 1 per il difetto di esclusione multipla); `searchCreatures(idx, 'zzzzzz')` → `[]` (non una voce «vicina»); `filterCreatures(idx, {minLevel:5, maxLevel:2})` → intervallo invertito **rifiutato** (restituisce errore o inverte esplicitamente, mai silenzio); ordine: livello crescente poi nome.
- **DECISIONE**: Party Level/Size per colorare i livelli e filtrare «Auto» (PD: gruppo ±4). Raccomando di **derivarli dai PG collegati** (aggiungere `level` a `SessionCharacterStats`) con possibilità di scrivere un valore a mano; i colori dei livelli vanno **con numero** (non solo colore).

### L8 — Archivio creature: conversione in statblock (M5)

- **File probabili**: nuovo `src/utils/foundryCreatureToGMMonster.ts` (+ test), riuso di `pf2eAnnotationParser.ts`, `GMMonster` (`gmMonsters.ts`), `GMMonsterStatBlock.tsx` (resa), `src/data/i18n` se servono nomi.
- **Punti**: (1) conversione di statistiche (livello, tratti, taglia, rarità, PF, CA, TS, Percezione, abilità, caratteristiche, velocità, sensi, lingue, immunità/resistenze/debolezze); (2) attacchi e azioni: Strike con bonus e danni tipizzati, azioni/reazioni/passive con costo e testo **già risolto** (`@UUID`, `@Check`, `@Damage` convertiti, nessun `null`, nessun `{item|…}`); (3) incantesimi: voci per rango con CD e attacco.
- **Completo quando**: 20 creature a campione dai pack (almeno: un lanciatore, un mostro con reazioni, un non morto) producono uno statblock in cui **nessun testo contiene** `@UUID`, `@Check`, `@Damage`, `null`, `undefined`, `{item|`.
- **Prove attese**: la conversione di `pathfinder-monster-core/aapoph-granitescale.json` (PF 120, CA 24, livello 6 nel JSON verificato) → `hp: 120, ac: 24, level: 6, traits` contengono `serpentfolk`; un test «guardia» su 50 creature a passo regolare (come il campione di PD ma con **0 resti ammessi**): `findLeaks(text)` → `[]`; velocità in piedi → **metri** nell'UI IT (`25 ft` → `7,5 m`, decisione utente), mantenendo il piede nei dati.
- **Attenzione**: i nomi e le descrizioni dei mostri non hanno traduzione italiana ufficiale (memoria «traduzioni IT non ufficiali»): in IT si mostrano le **etichette di struttura** in italiano e il contenuto in inglese finché non c'è una traduzione nostra; da dichiarare nel brief.
- **DECISIONE**: cosa fare di incantesimi e abilità speciali complessi (Change Shape, forme multiple): **testo**, come PD; non si modellano.

### L9 — Élite/debole ufficiali (M8, dopo L8)

- **File probabili**: nuovo `src/utils/monsterAdjustments.ts` (+ test), `GMMonsterStatBlock.tsx`, `GMCreatureBrowser.tsx`, i18n.
- **Punti**: (1) funzione pura `applyAdjustment(monster, 'elite'|'weak')` secondo la regola ufficiale; (2) pulsante «Élite» / «Debole» all'aggiunta e sullo statblock, con **anteprima** dei valori prima di confermare.
- **Completo quando**: un mostro élite ha le statistiche della regola (non «elite elite…» nel nome); uno già élite non si può rendere élite due volte.
- **Prove attese**: da verificare sui manuali .txt prima di scrivere i numeri: regola GM Core/Monster Core (élite: +2 a CA, tiri e CD, +2 al danno; PF aggiuntivi per fascia di livello iniziale 10/15/20/30; debole l'opposto). Test: `applyAdjustment(goblin, 'elite')` → `ac + 2`, `fortitude + 2`, nome «Goblin (Élite)» (una volta); `applyAdjustment(applyAdjustment(g,'elite'),'elite')` → invariato (errore, non doppio).
- **DECISIONE**: solo élite/debole a **un solo passo**, non il «cambio livello libero» di PD. Raccomando così: le regole ufficiali sono quelle; per «livello +3» c'è il bestiario/editor.

### L10 — Difficoltà e XP (M10, dopo L7)

- **File probabili**: nuovo `src/utils/encounterBudget.ts` (+ test), `src/services/gmSessionCharacter.ts` (aggiungere `level`), `GMSessionManager.tsx`, i18n.
- **Punti**: (1) calcolo puro: XP della creatura per differenza di livello, budget e fascia, pericoli semplici/complessi; (2) barra di difficoltà con etichetta **testuale** e Party Size/Level dai PG collegati (con modifica manuale); (3) avvisi per creature oltre ±4 livelli (il sito dà 0 XP in silenzio).
- **Completo quando**: 2 creature di livello pari ai 4 PG danno «Moderato (80 XP)»; creatura di livello +5 → avviso «troppo forte», non 0 XP muto.
- **Prove attese** (verificare i numeri sul manuale prima): `creatureXp(partyLevel:3, level:3)` → 40; `(3, 4)` → 60; `(3, 7)` → 160 (limite ufficiale +4); `(3, 8)` → **errore/avviso** (non 0); `encounterRating(80, 4 PG)` → `'moderate'`; `(80, 5 PG)` → il budget si **aggiusta** per il numero di PG (non soglie moltiplicate a metà); `encounterRating(-1)` → non esistono XP negativi.
- **DECISIONE**: una sola modalità di calcolo (budget ufficiale con aggiustamento per numero di PG), niente tre modi di PD. Tesoro: non nel primo giro (le tabelle sono del manuale e vanno inserite a mano; PD ha il bug `undefined gp` a PL 20).

### L11 — Incontri preparati e backup del bestiario (M9, dopo L7/L8)

- **File probabili**: nuovo `src/services/gmEncounterLibrary.ts` (come `gmMonstersCloud.ts`: locale + cloud con lapidi, riuso di `mergeGMMonsters` come modello), `src/utils/gmEncounterLibrary.ts`, `GMEncounterLibrary.tsx` (nuova scheda del pannello, accanto alle schede `gm.tabSession`/`gm.tabItemLibrary`, `GMSessionManager.tsx:254-287`), `firestore.rules`, i18n.
- **Punti**: (1) salvare/duplicare/rinominare/eliminare un incontro (elenco di creature con numero e note) in libreria; (2) «Avvia nella sessione» che crea le voci della tabella (con numerazione di L1); (3) esporta/importa su file JSON nostro (bestiario + incontri).
- **Completo quando**: un incontro preparato su un computer si avvia da un altro, in una sessione nuova.
- **Prove attese**: `mergeEncounterLibrary(local, cloud)` → vince la copia più recente, la lapide di un incontro eliminato vince su una copia più vecchia (stesse prove di `gmMonsterSync.test.ts`); `importLibrary(JSON.parse('not json'))` → rifiutato con messaggio (PD: nessun avviso); l'import non sovrascrive senza conferma.
- **Attenzione**: nuova collezione Firestore: regole da pubblicare (come L2).

### L12 — Tiri avanzati dello statblock (M13)

- **File probabili**: `src/components/desktop/GMMonsterStatBlock.tsx`, `src/services/gmSessionMonsterRolls.ts`, test in `gmSessionMonsterRolls.test.ts`, i18n.
- **Punti**: (1) penalità multi-attacco (−5/−10, agile −4/−8) sui bottoni di attacco; (2) pulsante «Critico» (danno ×2) accanto a «Tira danno»; (3) prova semplice (d20 secco, CD 5 / CD 11) e dadi cliccabili nel testo delle azioni.
- **Completo quando**: un attacco +12 mostra +12 / +7 / +2 (agile: +12 / +8 / +4) e il critico raddoppia il danno **tirato**, non i dadi.
- **Prove attese**: `attackBonuses(12, {agile:false})` → `[12, 7, 2]`; `(12, {agile:true})` → `[12, 8, 4]`; `critFormula('2d8+4')` → l'espressione di tiro con moltiplicatore 2 (verificare che il motore dei dadi accetti `*2`; altrimenti si tira normale e si raddoppia il totale mostrato, **dichiarandolo**); `findDiceInText('infligge 3d6 danni e 1d4 round')` → `['3d6', '1d4']`.
- **DECISIONE**: il critico **raddoppia il totale** (regola di PF2e), non tira due volte i dadi. Raccomando: tiro normale e totale ×2 nel registro, con la formula originale visibile.

### L13 — Ricerca rapida nel pannello GM (M11)

- **File probabili**: nuovo `src/services/quickLookup.ts` (+ test), `src/components/desktop/GMQuickLookup.tsx` + `src/styles/gm-quick-lookup.css`, `GMMonstersPage.tsx` (colonna dello statblock, `gm-combat-statblock-column` `:186`), `src/components/browse/ContentBrowser.tsx` (solo per **estrarre** `build(cat)`, oggi non esportata, `:84`, e la chiave `mk` `:75-78` in un modulo condiviso, senza cambiare `/browse`), `src/i18n/en.ts`/`it.ts`. Dati dai loader esistenti (`getSpells`, `getFeats`, `getActions`, condizioni, equipaggiamento, eredità); dettaglio con i modali esistenti. **Non** si leggono i JSON Foundry direttamente.
- **Punti**: (1) ricerca pura trasversale `quickLookup(query, language)` sulle sei categorie di `ContentCategory` escluse le divinità, con tipo del risultato, **ordine esplicito** (nome esatto, poi inizio del nome, poi contiene; a parità ordine alfabetico), **limite di righe** (50) con totale, ricerca su nome EN, nome IT e vecchi nomi pre-remaster, query vuota o di soli spazi → nessun risultato; (2) casella nel pannello GM con il primo risultato aperto in dettaglio e la lista degli altri, **messaggio** «nessun risultato», «mostra altri», navigazione da tastiera (frecce su/giù, Invio, Esc che svuota); (3) layout: a 390 px il pannello occupa la larghezza utile e il tipo sta su una riga propria; la casella sta nella colonna dello statblock senza coprirlo.
- **Completo quando**: «Palla di fuoco» trova l'incantesimo, «Spaventato» la condizione, «magic missile» porta a Force Barrage; cancellando il campo e riscrivendo la stessa ricerca il pannello **riappare**; una ricerca che non trova nulla lo dice a parole; la lista non scatta con la ricerca di una sola lettera.
- **Prove attese** (pure, `quickLookup.test.ts`): `quickLookup('fireball', 'en')[0]` → `{category:'spells', name:'Fireball'}`; `quickLookup('palla di fuoco', 'it')[0]` → l'incantesimo Fireball (nome IT da `translations.ts`, da confermare sul dizionario); `quickLookup('magic missile', 'en')` contiene `Force Barrage` e **nessun background** in prima posizione (PD: Magical Misfit; l'alias sta in `getRemasterOldNames`, da confermare); `quickLookup('heal', 'en')[0].name` → `'Heal'` (nome esatto prima, non Healer's Toolkit); `quickLookup('a', 'en')` → al massimo 50 righe e `total` maggiore di 50; `quickLookup('zzzzqqq', 'en')` → `[]` con `total: 0` (nessun ripiego); `quickLookup('   ', 'en')` → `[]` (PD restituisce «Cast a Spell» e altre 146 azioni); ogni riga ha `category` e `id`. Stato: `lookupView('fireball')`, poi `lookupView('')`, poi `lookupView('fireball')` → stessa vista di prima (nessun «ultimo percorso» memorizzato: bug di PD).
- **DECISIONE**: ricerca per **sottostringa**, senza tolleranza ai refusi (D4). Raccomando così: PD con «fiyerbal» mostra Herbalist in testa; al tavolo meglio nessun risultato e un messaggio chiaro. Seconda decisione: i **tiri cliccabili nel dettaglio** (D10) restano com'è il modale esistente, nessuna nuova logica in questo lotto.
- **Nota**: **non** aggiungere in questo lotto i privilegi di classe né le abilità dei mostri (fase successiva, quando L8 avrà reso risolvibili le abilità). Il QA nel browser verifica il pannello a 390 px (D11) e la tastiera (D8), che i test puri non vedono.

### L14 — Cheat sheet GM (M12)

- **File probabili**: nuovo `src/data/gmCheatSheet.ts` (valori numerici e funzioni pure, nostri) + `gmCheatSheet.test.ts`, `src/components/desktop/GMCheatSheet.tsx` + `src/styles/gm-cheat-sheet.css`, aggancio nel pannello GM (`GMMonstersPage.tsx`, vicino alla ricerca di L13), `src/i18n/en.ts`/`it.ts`. Nessun file di dati Foundry.
- **Punti**: (1) tabelle numeriche e funzioni pure: CD per livello 0-25 con rango incantesimo, CD semplici per competenza, aggiustamenti di CD, XP delle imprese, danno da caduta, danni ambientali per categoria (**una sola costante** anche per il terreno pericoloso), scalare/abbattere (porte, muri, saracinesche: CD, durezza, PF, soglia di rottura), forzare, Guadagnare reddito (livello del compito → CD e guadagno per competenza, riga critica); (2) regole testuali **brevi, scritte da noi** (copertura, terreno, morte e morente, incoscienza, individuare le creature, prova semplice), solo nomi remaster; le condizioni e le azioni di abilità **non si ricopiano**: rimando al browser (condizioni D24, azioni D28); (3) modale con indice (laterale su desktop, pillole sotto 993 px) e sezione corrente evidenziata, ricerca nelle voci, tabelle leggibili a 390 px, e **prova semplice cliccabile con confronto alla CD** (esito a testo «successo»/«fallimento», voce nel registro tramite i dadi 3D esistenti). Distanze in **metri** nell'UI italiana (decisione utente), piedi nei dati.
- **Completo quando**: ogni valore ha una prova a campione contro il manuale (grep nei .txt, citata nel report) e nessun paragrafo è copiato dal libro; da un incontro si apre il cheat sheet senza lasciare il pannello GM; la prova semplice dice se è riuscita.
- **Prove attese** (puri, `gmCheatSheet.test.ts`; numeri **da confermare sul manuale**, non presi da PD): `dcByLevel(0)` → 14, `dcByLevel(1)` → 15, `dcByLevel(20)` → 40, `dcByLevel(25)` → 50, `dcByLevel(26)` → errore (non `undefined`); `simpleDc('untrained')` → 10, `simpleDc('expert')` → 20, `simpleDc('legendary')` → 40; `dcAdjustment('hard')` → +2, `('incrediblyEasy')` → −10; `fallingDamage(30)` → 15 contundente (metà della distanza), `fallingDamage(30, {softSurface:true})` → 5 (come 20 ft più corta), `fallingDamage(5)` → 0; `environmentalDamage('massive')` **uguale** a `hazardousTerrainDamage('massive')` (PD: 16d6 e 18d6); `earnIncome({taskLevel:10, rank:'expert'})` → CD 27 e 5 gp al giorno, `taskLevel:20` critico → 50 gp per addestrato; `flatCheck({roll:5, dc:5})` → `'success'`, `({roll:4, dc:5})` → `'failure'`; `flatCheckDc('concealed')` → 5, `('hidden')` → 11; `recoveryCheckDc({dying:2})` → 12; `fallingDamage(-1)` e `earnIncome({taskLevel:-1})` → errore (non NaN); stesse chiavi i18n in EN e IT (come gli altri test di traduzione) e **nessuna** voce di condizione duplicata dal dataset esistente.
- **Attenzione**: lotto grosso. Se il budget non basta, **spezzare**: L14a = punti (1)+(2) (solo dati, test e testi, senza UI), L14b = punto (3) (modale, tiro con CD, 390 px). Le tabelle di Guadagnare reddito e le CD vanno **lette dal manuale** (`C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt`, grep e lettura parziale), non da `area-D.md`: quelle di PD sono riassunti non ufficiali con incoerenze note (D19).
- **DECISIONE**: il cheat sheet sta **nel pannello GM** (non in una pagina a parte) e non legge il livello del gruppo nel primo giro (PD non lo fa; con L10 si potrà evidenziare la riga del livello del gruppo). Raccomando così: i valori sono di consultazione, evidenziare la riga corrente richiede `level` in `SessionCharacterStats` (L7/L10) e non vale un lotto a parte.

### L15 — Note dell'incontro e impostazioni colonne (M14)

- **File probabili**: `SessionPanel.tsx`, `GMSessionManager.tsx`, `gmSession.ts`, regole (documento `gmState/notes`, solo GM), i18n.
- **Punti**: (1) campo note (testo libero) salvato nel documento GM; (2) interruttori per le colonne del tracker GM (PF, CA, condizioni, commenti) ricordati sul dispositivo.
- **Prove attese**: `splitSessionNotes({notes:'x', ...})` → nota fuori dal documento pubblico; un giocatore non può leggerla (regola, verificabile solo con emulatore o a mano: **dichiarare** se non provata).

### Ordine consigliato e dipendenze

1. **L1** (subito, senza rischio) → 2. **L2** (PF/CA/commento, con regola Firestore) → 3. **L4** (condizioni) → 4. **L3** (salute ai giocatori) → 5. **L6** (dati e indice) → 6. **L7** (elenco con ricerca) → 7. **L8** (conversione) → 8. **L9** (élite/debole) → 9. **L5** (penalità sui tiri) → 10. **L12** (tiri avanzati) → 11. **L10** (difficoltà e XP) → 12. **L13** (ricerca rapida) → 13. **L11** (incontri preparati) → 14. **L15** (note e colonne) → 15. **L14** (cheat sheet; il report dell'area D c'è, il lotto è pronto: L14a dati e testi può partire anche prima, perché sono file nuovi).

Tre blocchi indipendenti, **non** sugli stessi file: A = tracker e combattente (L1-L5, `SessionPanel.tsx`/`gmSession*.ts`); B = archivio creature (L6-L9, file nuovi); C = statblock e consultazione (L12-L14, `GMMonsterStatBlock.tsx` e file nuovi). I blocchi A e B possono andare a due sessioni in parallelo; il blocco C aspetta L8 per ciò che tocca la resa delle creature convertite. **L13 e L14 non dipendono da L8**: toccano file nuovi (e L13 solo l'estrazione di `build(cat)` da `ContentBrowser.tsx`), quindi si possono assegnare appena un'altra sessione libera non scrive su quei file; L14a è il lotto più isolato (dati e test puri). Entrambi toccano `GMMonstersPage.tsx` per l'aggancio: **non in parallelo tra loro** né con L12/L7 se anche loro lo toccano.

### Cose da portare al QA nel browser (non si vedono con i test)

- **Pannello GM su telefono**: layout della tabella con PF, condizioni e commenti su 390 px (PD qui è inutilizzabile: 130 px per colonna).
- Tabella con 12+ combattenti: scorrimento, riga del turno evidente, numeri e chip leggibili.
- Banda di salute: testo e colore, anche con tema scuro.
- Conversione: leggere a campione 10 statblock su schermo (resti di `null`, link grezzi, unità in metri).
- Ricerca: lista di ~7 000 voci senza scatti.

## 5. Aperto

- **Area D integrata (2026-11-15)**: §1.D è il confronto funzione per funzione. Dal report di PD restano **non provati**: Invio con ricerca in corso, query con caratteri speciali o accenti, tipo «kit» (assente dai dati), tooltip dei tratti con mouse reale, testo integrale delle 27 condizioni e delle righe di dettaglio delle 19 tabelle di azioni, ordine di Tab e screen reader.
- **Non ho aperto l'app**: il confronto è su codice e test, non su schermo. Il layout del pannello GM su telefono e la presenza di `FreeDiceRoller` nella pagina GM sono da verificare a vista. Per l'area D, da vedere a schermo sul **nostro** `/browse`: se la lista dà un messaggio con zero risultati (D7), quali tiri offre il dettaglio e se vanno nel registro (D10), il tooltip dei tratti (D9), la navigazione da tastiera (D8).
- **Non verificato (area D)**: i valori numerici delle tabelle di PD (CD per livello, XP imprese, danni ambientali, scalare/forzare, Guadagnare reddito) **non** sono stati confrontati col manuale; PD stesso è incoerente sul massiccio (16d6 / 18d6). L14 li fa verificare sui .txt prima di scriverli.
- **Non verificato**: se i pack Foundry contengono creature **pre-remaster doppie** (serve per decidere «Old versions»); l'esatta regola numerica di élite/debole e la tabella XP/budget (vanno controllate sui manuali .txt prima di scrivere i numeri; qui sono richiamate dalla conoscenza della regola, non copiate dal libro).
- **Regole Firestore**: L2, L11 e L15 aggiungono documenti GM-only e richiedono di pubblicare `firestore.rules` (parte di `npm run deploy`, non di `deploy:hosting`): è un deploy fuori dal caso autorizzato in `AGENTS.md`, quindi il coordinatore lo chiede all'utente.
