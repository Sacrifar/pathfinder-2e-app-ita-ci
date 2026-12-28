# Seguiti in attesa (dopo il banco delle classi singole)

Spostati da HANDOFF il 2026-12-15 su richiesta dell'utente («fare ordine»). Qui finiscono anche i rilievi fuori ambito delle revisioni.

Verificati voce per voce il 2026-12-28 sul codice di `5802bcf2b` e riordinati in quattro gruppi. Le voci chiuse dai lotti dei seguiti sono state tolte: stanno nel [registro](../BUG-REGISTRO.md) da B1299 in su. «Letto» vuol dire visto nel codice o nei dati, senza una prova; «provato» vuol dire provato sulle funzioni vere dell'app.

## Errori dell'app da correggere

Azioni:
- Passive concesse da talenti, privilegi o eredità ancora «1 azione» (quelle di abilità sono chiuse, B1529). Provato: sono 12.
  - Assumere un Ruolo (Alter Ego Dedication), Chiamare il Compagno (Beastmaster e Mammoth Lord), Calmare le Emozioni (Cathartic Mage), Influenzare una Diceria (Dandy), Diffondere Propaganda (Field Propagandist), Seguire una Pista (classe Investigatore e la sua Dedizione), Legarsi allo Spirito (Rivethun Emissary), Arrangiare alla Meglio (Scrounger), Grazia Regale (Prophesied Monarch), Entrare nella Sede del Potere (Seat of Power), Entrare nel Pozzo Runico (Craft Runewell), Sussurro Incitante (eredità Palace Echoes Kitsune).
  - Passi: Investigatore di 1°, Azioni, Seguire una Pista. Mostra l'icona di un'azione e risponde al filtro «1 azione». Il testo dice 1 minuto di esame.
  - Punto: `characterActions.ts:452`, il segno «passiva» vale solo per `actions/background/`. In Sfoglia il costo è già giusto (`browseData.ts:198`).

Forme di battaglia:
- Repertorio dell'apparizione dell'Animista (nuova, trovata in questa verifica, provato): le forme che stanno nel repertorio dell'apparizione non arrivano alla linguetta Forma.
  - Passi: Animista di 16° con lo Stalker in Darkened Boughs. Forma di Mostruosità è fra gli incantesimi dell'apparizione, ma la linguetta Forma non c'è. Con il Lurker in Devouring Dark c'è, ma offre solo Devouring Dark Form anche con Monstrous Inclinations (Monstrosity Form), Walk the Wilds (Animal Form) o Wind Seeker (Aerial Form). Gli stessi incantesimi fra i conosciuti aprono la forma.
  - Punto: `characterSpellIds.ts:22`, `storedSpellIds` non legge `spellcasting.apparitionEntry`. `battleFormFeatCoverage.test.ts:17` dà per scontato che lo faccia.
- Monstrous Inclinations e Darkened Forest Form (provato): con l'apparizione «stalker in darkened boughs», dall'8° grado il talento aggiunge la fenice di Monstrosity Form a Darkened Forest Form. `battleFormTab.ts:326` legge il talento solo per Devouring Dark Form (B1385) e Darkened Forest Form non ha forme proprie nella finestra.
  - Passi: Animista di 16°, Stalker in Darkened Boughs come apparizione primaria, Monstrous Inclinations al 16°. Darkened Forest Form è fra gli incantesimi focalizzati, ma non porta nessuna forma: né la fenice né quelle di Pest, Animal ed Elemental Form che il testo elenca.
  - Punto: `battleFormTab.ts:326` e la famiglia assente nel catalogo delle forme. Da fare insieme alla voce sopra.

Colpi:
- Affondo (Lunge, `fighterStrikeModifiers.ts:157`): la nota sul tiro calcola 5 o 10 piedi più 5, senza guardare la taglia né una portata numerica. C'era già prima. Provato.
  - Passi: Guerriero di 17° con Affondo e Jotun's Heart, spada lunga. La carta dice 3 m e la nota sul tiro «portata 3 m per questo Colpo», invece di 4,5 m. Con un'arma con Portata la carta dice 4,5 m e la nota pure, invece di 6 m.
  - Punto: usare la portata già calcolata da `getStrikeReach` (`strikeReach.ts`), più 5 piedi.
- Oro Compiacente (Compliant Gold, `exemplarSpark.ts:334`): aggiunge «Portata» anche a un'arma che ha già una portata numerica. Si leggono due etichette («Portata 3 m, Portata») e la portata resta quella fissa. Basta il controllo già usato per Portata Senza Sforzo (`fixedReachFt`). Provato.
  - Passi: Esemplare di 12° con Oro Compiacente e la Lama Scintillante, legata a una spada personale col tratto `reach-10` (Pacchetto personalizzato, Armi). Nessuna arma del catalogo ha una portata numerica, quindi senza armi personali non si vede.

Talenti:
- Fuse Stance del Monaco, 16° (letto): non è gestita. Il talento non chiede quali due posizioni fondere né il nome della nuova, e non esiste una posizione fusa da accendere. `hasFuseStance` c'è (`monkStances.ts:644`, `monkSimpleFeats.ts:327`) ma nessuno lo usa.
  - Passi: Monaco di 16° con due posizioni, prendere Fuse Stance. Nessuna casella da compilare e nessuna spunta nuova fra le posizioni.

Testi:
- Creature, `creatures-tranche-texts/l48.it.json:110` (Manifest Silver Blade di Argyrzei): «spada bastarda d'argento poderosa di ferimento +1» ha il materiale prima delle rune. La forma scelta è rune, cifra, materiale (`nomi-ricerca.md`). B1461 ha corretto solo gli oggetti.
  - Passi: aprire la scheda di Argyrzei in italiano e leggere quella capacità.
- High-grade ha più rese nei testi italiani, soprattutto «alta qualità» (circa 65 punti) e «grado alto» (circa 41), poi «grado elevato», «qualità alta» e «alto grado». Anche low-grade e standard-grade oscillano fra «qualità» e «grado». Manca una riga nel glossario.
  - Passi: cercare le due forme in `src/data/i18n/equipment*.it.json`. Prima va scelta la resa, poi scritta in `GLOSSARIO-IT.md`.

## Vendita, doni, sessione, compagni e due finestre

Corretti sul ramo dei seguiti L7 e delle due finestre (`75985ede8`), non ancora unito. Su `5802bcf2b` sono ancora veri. Si chiudono con quell'unione.

- Vendita, doppio «Vendi»: premuto nello stesso istante in due schede del browser, prima che la seconda sappia della prima, fa partire due vendite. I compagni sono pagati due volte (41 + 41 mr ripetuti su 125), mentre oggetti e quota del venditore si contano una volta sola. Ogni clic crea il suo `saleId` (`GearSellSection.tsx:275`) e il lock è per vendita (`sessionSale.ts:28`). C'era già prima della correzione.
- Vendita, avviso di sessione cambiata: resta a video se poi tutti gli oggetti in lista spariscono dall'inventario, per esempio con una copia arrivata da un altro dispositivo. «Scegli di nuovo come dividere il ricavato» non ha allora nessuna scelta da mostrare. `GearSellSection.tsx:456` mostra il messaggio anche a lista vuota, le scelte no (righe 404 e 411). Non tocca le monete.
- Doni, ricevuta cercata in tutti i personaggi del browser (`sessionGiftDelivery.ts:31` e `:33`): se un compagno importa la scheda del venditore, salvata dopo la vendita, prima di ritirare la sua quota, il dono risulta già preso e la quota si perde. Provato sulla funzione (0 mr invece di 41), senza trovare una sequenza realistica. File, link e «Duplica» tolgono `pendingSale` ma tengono `receivedSessionGiftIds` (`characterExport.ts:76` e `:90`, `shareLink.ts:159` e `:288`, `CharacterListPage.tsx:118`). Si chiude togliendo le ricevute lì, o cercandole solo nel destinatario.
- Doni, cancellazione rifiutata dal server: il dono torna nell'ascolto e viene ritentato subito, senza pausa (`SessionQueue.tsx:124-132` e `:140`). Visto con il Firestore finto; con le regole di oggi non succede, perché il destinatario può sempre cancellare (`firestore.rules:115`).
- Vendita, Cassa comune con i compagni tutti usciti o fermi da oltre 90 secondi: scelta e anteprima spariscono (`GearSellSection.tsx:411`) e «Vendi» dà tutto al venditore senza avvisare che non si divide più (`:255`). C'era già prima della correzione.
- Modifiche ai mostri in attesa: uscendo dal tavolo si perdono, come dice l'avviso. Cambiando account si perdono senza avviso (`session-changed` in `waitForTable` e `queueMonsterEdit`).
- Tavolo senza GM: con un tiro rifiutato dal server, o già sparito, «Svuota» può mostrare un «Operazione fallita» in più (`markQueuedRolls`, `gmSession.ts:1455`). Il resto funziona.
- Compagni Privi di sensi con PF positivi (provato sulla scheda): «+1 PF» non li sveglia, né l'animale manuale, né il famiglio, né il compagno di classe. Da 0 PF si svegliano. `PetsPanel.tsx:175` e `healCompanion` (`animalCompanion.ts:177`) guardano le condizioni solo partendo da 0.
- Due finestre sullo stesso personaggio (letto): se la seconda cambia qualcosa prima di ricevere l'avviso della prima, vince l'ultima scrittura e l'altro gesto si perde. La copia si adotta solo all'evento `storage` (`CharacterSheetPage.tsx:128`) e il salvataggio sostituisce il personaggio intero (`characterStorage.ts:667`).

## Decisi o rimandati

Ogni voce ha il motivo in corsivo.

### Varianti (Classe Doppia, Archetipo Gratuito)
*Fuori dal lavoro prima del deploy: riguardano solo le varianti.*

- Archetipo Gratuito (#801, D1): una copia storica di un talento concesso, senza `grantedBy`, con due concedenti allo stesso livello. Regola proposta in [analisi-801.md](analisi-801.md) §4: vince B, con il solo salvataggio come prova. Contraddice l'atteso R7e di featSelection.test.ts: da decidere con l'utente.
- Doppia Classe (#804, rilievo Codex 4): il Ladro come seconda classe usa sempre Destrezza. Manca una scelta propria della chiave (Forza col teppista, Intelligenza col genio criminale), indipendente dall'aumento della prima classe. Il correttivo 1 l'aveva fatta con un campo `secondaryRogueKey`, tolto perché fuori ambito (commit 51fb746ca, da riprendere).
- B828 (#816), R1: in Classe Doppia Chierico + Campione l'abilità divina conta una volta sola (dovrebbe contare per ogni classe).
- B828 (#816), R3: Guerriero Leggendario entra nel conteggio solo come seconda classe, quindi dipende dall'ordine (Irori + Atletica).
- Libro del Bardo in Classe Doppia col Bardo come seconda classe: un libro aperto prima dell'8 dicembre tiene le copie degli incantesimi della prima classe (`readBook` in `esotericPolymath.ts`).
- Twisting Tree con l'Esemplare (Classe Doppia): il bastone fa 1d8 a una mano e 1d10 a due, mentre il testo parla di dado aumentato a 1d6. Da decidere sulla regola prima di correggere.
- Classe Doppia, stessa classe due volte (provato): la finestra della prima classe offre anche quella già scelta come seconda. `CharacterSheetPage.tsx:476` non passa `excludeClassId`, la finestra della seconda classe sì (`:487`), e `applyClassSelection` (`characterSelections.ts:128`) non controlla.
- Classe Doppia, seconda classe personalizzata mancante (provato): conta ancora 8 PF per livello. Un Mago di 5° passa da 30 a 40 PF (`recalcDefenses.ts:170`, `classProgressions.ts:1231`); con la prima classe mancante invece non si conta niente. L'intestazione mostra solo la prima classe, senza avviso (`DesktopCharacterLayout.tsx:209`). La mancanza si legge solo nella finestra del pacchetto (`MissingCustomChoices.tsx:21`).
- Campione e Taumaturgo (scritto nel report del ramo `claude/codex-scudo`, non riprodotto da altri): scendendo e risalendo di livello la perdita della runa dello Scudo Benedetto porta lo scudo a 0 PF.
- Esemplare come seconda classe: mancano le caselle di icone ed epiteti. L'icona impressa si sceglie due volte, nel piano e nella Scintilla.

### Regole e contenuti
- N21 Qi Spells: Ki Cutting Sight non è fra le opzioni. *Deciso (D1): raro e pre-Remaster. Il talento non si offre più a opzioni finite (B1414).*
- Secret Speech (#805, rilievo 16): due copie non possono scambiarsi la società direttamente (lo scambio è stato tolto perché apriva casi nuovi); serve svuotare una copia prima. *Deciso (D2): si lascia.*
- Pet (#805): il tipo di animale è testo libero, quindi non si controlla che un animale con una capacità naturale la scelga (gufo senza Volante). *Deciso (D3): si lascia.*
- Scheda da telefono (#817): la nuova è predefinita, la «classica» resta nel menu come riserva. Dopo un periodo d'uso al tavolo: togliere la classica, poi portare alla nuova scheda il banco di certificazione e i controlli QA ancora fissati sulla classica (elenco in `docs/report/telefono-nuova.md`, sezione «Predefinita»). Fino ad allora la nuova scheda non è certificata dal banco. *Rimandato (D4): dopo l'uso al tavolo, non blocca il deploy.*
- B828 (#816), Conoscenza doppia: `getSkillOverlapSlots` non chiede di sostituirla con un'altra Conoscenza. *Deciso (D5): l'app è giusta, il Player Core dice «un'altra abilità» senza quel vincolo.*
- Maldestro sul danno con Des è una lettura interpretativa di AoN Clumsy («Dexterity-based rolls»); Foundry non lo applica. *Deciso (D6): non si applica.*
- Heartstone e Skarja's Heartstone non registrate fra gli oggetti con innati. Sono fra i «Not modelled» di `spellGrantingItemsFixed.ts` («hags only»). *Deciso (D7): fuori, sono riservate alle megere.*
- Esoteric Spellcasting e Greater Esoteric Spellcasting: la casella Tradizione di una copia successiva ancora vuota offre solo la tradizione rimasta, anche se fra gli incantesimi se ne può prendere uno dell'altra. Scelto l'incantesimo, la tradizione lo segue da sola. *Deciso (D8): si lascia.*
- Presa che crea un gemello (Covet Hoard): con un talento preso due volte e un Covet Hoard dall'11° in su, sostituire una delle due copie con un secondo Covet Hoard dà due Incredible Investiture con lo stesso legame. Rarissimo: il doppione è spento e la riapertura lo toglie. La voce nuova eredita la chiave del piano di quella sostituita. *Deciso (D13): si lascia.*
- Rituali senza descrizione: Mindscape Shift, Open the Wall of Ghosts, Transmigrate. Il testo esiste nei dati di Foundry, ma solo nel campo riservato al GM (`description.gm`), che `pf2e-json-slim` toglie. *Rimandato: sono i rituali dell'avventura Season of Ghosts e mostrarli svelerebbe la trama.*
- Scudo implemento del Taumaturgo, scelta della copia che fa da implemento: oggi vale ogni scudo impugnato di Ingombro 1 o meno (limite noto, `difetti-4g1-codex.md`). Il ramo `claude/codex-scudo` (de3b31d7d, **non unire**) contiene lavoro che può servire. *Rimandato (D11): funzione nuova, dopo il deploy.*
- Scudo implemento del Taumaturgo, un comando che applica al personaggio e allo scudo il danno di Parare con lo Scudo (stesso ramo). *Rimandato (D12): funzione nuova, dopo il deploy.*

### Limiti dei salvataggi vecchi
*Non ci si arriva dall'app di oggi, o si rimedia a mano.*

- Repertorio: un incantesimo salvato soltanto come versione potenziata, senza la base fra i conosciuti, si vede sulla scheda ma non nel libro del Bardo.
- Scudi, Resolute Shield: quello nuovo nasce 96/96, ma uno già salvato a 92 resta 92/96. Non si distingue da 4 danni veri; si rimedia con «Ripara».
- Cloud, classe personalizzata cancellata su un'app vecchia: può ricomparire nella libreria dell'app nuova, perché `mergePack` (`firestoreArrays.ts:45`) conserva le voci mancanti. Il personaggio resta corretto. Finisce al primo salvataggio con l'app nuova; se è ricomparsa si cancella a mano.

### Limiti del tavolo del GM
*Limiti noti: servirebbe un ordine deciso dal server, o una ricevuta in più.* Le sequenze vengono dalle sonde dei revisori, rilette sul codice (`gmSession.ts`, `gmRollTime.ts`).

- «Svuota iniziativa» e tiro di un altro: un tiro fatto dopo il clic, ma prima che il server riceva lo svuotamento, si perde dalla tabella e resta nel registro. Con «Pulisci tiri» si perde solo dal registro. Col GM in rete dura il viaggio della richiesta; col GM fuori rete o col PC sospeso, fino al ritorno.
- Due dispositivi del GM: il primo preme «Svuota» senza rete, il secondo svuota dopo e un giocatore tira. Quando il primo torna in rete il tavolo si svuota di nuovo e il tiro si perde dalla tabella.
- «Svuota» senza risposta: tiri dei mostri e modifiche ai mostri restano in attesa sul dispositivo del GM, che è il solo a vederli, con l'avviso. Chiudendo la pagina (chiede conferma) le modifiche si perdono; il tiro parte alla riapertura.
- Mostro aggiunto e risposta persa: se intanto un altro dispositivo lo toglie, il nuovo tentativo lo rimette. Le ricevute `statsEdits` coprono solo i PF.
- Danni e risposta persa: se intanto un dispositivo con l'app vecchia riscrive `gmState/monsterSkills`, la ricevuta sparisce e i danni si applicano due volte.
- App vecchia con l'orologio indietro di più di due minuti: per quei minuti dopo «Svuota» i suoi tiri restano nel registro ma non entrano in tabella.

## Strumenti e banco

Non cambiano l'app.

### Banco
- Banco L7 (#806, verifica 2, residui dell'ultimo giro): Infiacchito non controlla attacco e danno di Forza (12); il cricchetto dipende da richieste incomplete, per esempio `magia/trucchetti` e la penalità alla CA di Spaventato (18); una `NonOfferta` dichiarata può cancellare scarti già raccolti (4, latente); falso errore di copertura con lo Psichico qualificato da due caratteristiche pari (nuovo 1); Incredible Initiative sommato a un bonus di circostanza già incluso (nuovo 2). Da chiudere con L11.
- Banco L8 (#807, verifica 1 del correttivo 2, residui dell'ultimo giro): le due copie efficaci di un non ripetibile (Shield Block, Bardic Lore, 62 occorrenze) sono solo informative, mentre il progetto le vuole illegali: l'app (`redundantFeatCopies.ts`) va corretta in bug-banco-4 e poi il banco torna bloccante; varianti insufficienti nell'aggregazione per Quah Bond e Tattoo Artist; eccezioni senza filtro per classe; l'eccezione di Shield Block assorbe variazioni di abilità estranee; confronto delle scelte perso fra copie non ripetibili; eccezione `ordine-innati` troppo ampia. Da chiudere con L11.
- Banco L9 (#808, residui dell'ultimo giro): molti comandi ricavati solo dal DOM, quindi un pulsante sempre disabilitato (es. `.name-edit-btn`) esce dalla visita senza scarto (R6); per gli incantesimi la finestra di tiro è confrontata solo nel titolo, non formula e rango (R12). Da chiudere con L11.
- Banco buchi (#818), residui. Una dichiarazione con clausola avversativa («…, but your …») estende il bonus oltre la clausola (R16, oggi non presente nel banco). «You and an ally gain» al singolare viene saltato senza scarto (C2). Lo strato non gestisce le situazioni che cambiano i Colpi disponibili (B2): oggi danno un rosso esplicito. Le forme non sono coperte (N3).
- Tre regole (#821): il banco può perdere la misura della penalità di stato senza segnalarlo (R6).
- Oracolo (#819), residui dell'ultimo giro. Commander Dedication e Multitalented coprono ancora tutto, perché le tattiche non arrivano all'oracolo (R22). Le scelte con prefisso `_id` Foundry si perdono (R24). Alcuni talenti situazionali coprono anche gradi e modificatori ordinari: Acrobatic Performer, Forager, Crystal Healing (R25). La guardia di cecità non vede le letture fatte tramite una variabile (R15). Il confronto è spento nel giro: va acceso solo dopo questi residui e una decisione.
- Oracolo degli oggetti (#823), residui della verifica 3 di Codex: con Deadly Simplicity il pugno prediletto di Irori maschera anche le altre armi (R18); il calcolo con Infiacchito 2 delle rune holy/unholy perde l'eccezione di Nimble Crawl su Prono (R19). Entrambi mascherano troppo: possono nascondere un errore, mai crearne uno falso. Con R17, la maschera di un Colpo creato dal talento guarda solo i prerequisiti diretti.
- Bug del banco 4 (#810), banco: la valutazione al livello del genitore vale solo per Muse Multiple (N2 di verifica9); nel giro l'expect sul leggendario di Legendary Tattoo Artist scatta solo con l'aumento di Artigianato nello stesso livello (nota della verifica 11).
- Banco, comando che sceglie l'origine: è ancora rosso per otto origini che il copione non usa (riprovato il 2026-12-28 con Ladro e Guerriero). L'app è corretta (B1413, B1431, B1432), è vecchio l'atteso in `origine` (`banco/sessione.ts`). Da allineare prima di usare altri background o retaggi nei copioni.
  - Archaeologist, Kartaji Epicurean, Library Dweller, Newcomer, Pathfinder Hopeful, Pillar: l'atteso mette in Additional Lore la prima Sapienza del background (riga 1169), l'app lascia la scelta vuota.
  - Returned: l'app salva Boneyard Lore anche in `choiceMap`, l'atteso solo in `choices`.
  - Anvil Dwarf: l'app dà due Specialty Crafting, come dice il testo; l'atteso ne ammette una.
- Banco, comando `classe` del Chierico (visto il 2026-12-28): rosso perché l'atteso non prevede Domain Initiate concesso dalla dottrina del Chierico Claustrale (`doctrine:cloistered`). L'app è corretta.
- Banco, K5 su un Campione: segnala «ripresa comando fallito» e «ripresa talento mai tolto» per Shield Block, con «rimozione rifiutata». Visto in una prova del gruppo e non indagato; da guardare quando il Campione entra nel banco.
- Banco, modelli di bonus e fabbricazione (letto): `customBuffs` e `crafting` stanno fra le `DECISIONI` di `contratti/stato.ts`, ma ora hanno round che scendono e saldi da pagare. Vanno in `SPESI`, con un copione che usi un modello a durata e un progetto pagato a metà.

### Prove, script e codice morto
- Dopo il deploy (utente 2026-12-14): lotto «guardie dai rilievi» delle ultime ~60 PR, una guardia per classe, provata rossa su un caso storico.
- Candidato hook (1F): avviso quando un Edit ha old_string che finisce con uno spazio (lezione in docs/lezioni/modificare-file.md).
- Fixture `stampa-incantesimi-L9.json`: Iniziato del Dominio senza divinità né dominio, quindi non prova le caselle dei punti focus in stampa.
- `KineticistImpulseBrowser` e `ClassSpecializationBrowser` non sono usati dall'app. Il primo è montato solo da `FeatsPanel.frequencyDetail.dom.test.tsx`; tutti e due stanno in `NON_MONTATI` di `lingua-layout-schermate.mjs`.
- `testSetup.ts`: il reset dei moduli rivaluta anche una parte di `src/data` (29 moduli), perché `customPack.ts` importa `services/firestoreArrays.ts`. Commento e guardia sono già a posto; resta da spostare quel file in `utils/`, in un lotto suo con la suite in CI.
- Classi `custom:` orfane (la definizione non c'è più): manca un controllo. L'avviso esiste solo nella finestra del pacchetto (`MissingCustomChoices.tsx`).
- Lettori dei commenti nelle prove (`seguiti-strumenti.md`): `src/audit/featSlugOnlyLib.ts` scambia per commento la fine di espressioni come `/^image\//` e perde un pezzo di 16 righe in 11 file; `spellDamageLocalizeScan` ne perde una, in `MyAllyOffersSection.tsx`.
