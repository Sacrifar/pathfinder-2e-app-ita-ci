# Seguiti in attesa (dopo il banco delle classi singole)

Spostati da HANDOFF il 2026-12-15 su richiesta dell'utente («fare ordine»). Testo invariato. Non si toccano finché il banco delle classi singole non è chiuso (ordine in HANDOFF, «Coda»). Qui finiscono anche i rilievi fuori ambito delle revisioni.

## Dalla coda di HANDOFF
- Dopo il deploy (utente 2026-12-14): lotto «guardie dai rilievi» delle ultime ~60 PR, una guardia per classe, provata rossa su un caso storico.
- Seguiti fino al 2026-12-07, da verificare: incantesimi minuscoli in equipment.it.json e flag di «Talenti concessi» (residui-ui-2.md); altezza delle finestre di classe; Special Rules del mazzo; nomi inglesi nel danno; errori di tipo in src/audit.
- In EN Sfoglia mostra i tratti come slug grezzi («entrench-ranged»): da decidere (prerequisiti a 5 voluti dopo T2, Occhio Onniveggente tradotto in R2).
- Seguiti E1 (C12/C13 nel lotto da fare): «Colpitore» → «Colpo Potente»; rune «Colpo Potente (Mitico)», «+4»; basi delle rune di proprietà diverse dal catalogo; armi salvano il nome composto nella lingua dell'interfaccia.
- Seguiti E1: 105 note delle armi da scrivere (weaponNotes.test.ts a cricchetto); 55 righe del pannello in inglese (situationalRowNames.test.ts, elenco d'attesa); Child of Notoriety dà sempre Genealogy Lore; 9 talenti con righe «solo se» a scelta non fatta.
- Seguiti E1: talento non ripetibile già posseduto dato dal background (avviso nel piano); Incantesimi del Qi esauriti ancora offerti; SpellsPanel.innateSummon timeout di resolveId sotto carico (2 volte).
- Revisione #361: descrizione di Grievous in weaponRunes.ts (~r.350) è pre-Remaster («persistent bleed…»), nel GM Core dà un beneficio alla specializzazione critica per gruppo; nota «Compra» spento senza classi, da vedere nel browser.
- Da 1D (#362) a un lotto dopo: N21 Qi Spells (talento offerto a opzioni finite, Ki Cutting Sight sì/no); Sprite's Spark con eredità versatile o non scelta resta «senza tipo»; Mortal Possibility mostra il bersaglio grezzo {item|…}.
- Da 1C (#363): Breath Control (1I/1J) ed Energized Spark restano aperti; 1K toglie Rogue|Avenger#2 ed Exemplar|Divine Spark and Ikons#0 da KNOWN_MISSING; il fix del limite del famiglio riconosca incredible-familiar-animist; Relinquish Control con interruttore in due posti.
- Da 1G (#366): forme fuori lista con dadi, tipi o tratti sbagliati (Coarti, Levaloch, Meladaemon, Vloriak, Aberrant/Ofalth; report fix-1g-forme.md); cave worm e sea serpent del vaso non controllano talento e apparizione; rangeRules.known.ts:118 «LACUNA VERA» forse superata.
- Da 1H/1I: Bone Magic con la scelta «occulto» resta primale (serve una casella sul talento, letta anche da Bone Caller e Bone Investiture; col Makari vince divino); morso del Kholo; nomi IT delle evoluzioni di Grande Metamorfosi (oggi slug); Talon delle creature evocate.
- Fuori lista QA ondata 1 (qa-ondata1.md FL-2…FL-6): nomi abilità spezzati a 375; Versatile-Force, Alchemical Crafting, Relinquish Control in inglese; Morente in stampa a 4 caselle con Tenace.
- Seguiti ondata 1 (report fix-1k, fix-avviso-primo-livello): Pistolero con le gesta di tutte le Vie (FL-1); Dedizione Esemplare senza Spostare l'Immanenza; passive «1 azione»; Breath Control, Energized Spark.
- Seguiti ondata 2: «incantesimo psico» in translations.ts:1086-1090 (forse «psichico»); Elementally Infused non assegna il trucchetto; «Tutto (eccetto mentale)» da verificare (PC p. 408); check:delegato non vede avvisi lint nuovi.
- Seguiti ondata 2: etichetta MAP su armi e impulsi; rituali (descrizioni vuote, costi); artigli e posture negli ikon; «Olfatto» dei compagni.
- Candidato hook (1F): avviso quando un Edit ha old_string che finisce con uno spazio (lezione in docs/lezioni/modificare-file.md).
- Layout: stampa a 375, `.ps-act-head` ad altezza fissa taglia 2 px (voce nota da #363, lotto di layout dell'ondata 3).
- Nota QA #310 (non dimostrata): GM a 375, Esc con la barra PF fuori schermo riporta la pagina in cima (closeField → barRef.focus()).

## Rilievi fuori ambito delle revisioni (dal 2026-12-15)
- Archetipo Gratuito (#801, D1): una copia storica di un talento concesso, senza `grantedBy`, con due concedenti allo stesso livello. Regola proposta in [analisi-801.md](analisi-801.md) §4: vince B, con il solo salvataggio come prova. Contraddice l'atteso R7e di featSelection.test.ts: da decidere con l'utente.
- Doppia Classe (#804, rilievo Codex 4): il Ladro come seconda classe usa sempre Destrezza. Manca una scelta propria della chiave (Forza col teppista, Intelligenza col genio criminale), indipendente dall'aumento della prima classe. Il correttivo 1 l'aveva fatta con un campo `secondaryRogueKey`, tolto perché fuori ambito (commit 51fb746ca, da riprendere).
- Pet (#805, rilievi 9, 11, 12): le capacità in più di Friend of the Sea (Scurovisione e Resistente fisse) e di Pirate's Pet (una terza capacità da una lista ampliata) non sono chieste. Il tipo di animale è testo libero, quindi non si controlla che un animale con una capacità naturale la scelga (gufo senza Volante). Movimento Rapido non registra quale Velocità aumenta.
- Secret Speech (#805, rilievo 16): due copie non possono scambiarsi la società direttamente (lo scambio è stato tolto perché apriva casi nuovi); serve svuotare una copia prima.
- Banco L7 (#806, verifica 2, residui dell'ultimo giro): Infiacchito non controlla attacco e danno di Forza (12); il cricchetto dipende da richieste incomplete, per esempio `magia/trucchetti` e la penalità alla CA di Spaventato (18); una `NonOfferta` dichiarata può cancellare scarti già raccolti (4, latente); falso errore di copertura con lo Psichico qualificato da due caratteristiche pari (nuovo 1); Incredible Initiative sommato a un bonus di circostanza già incluso (nuovo 2). Da chiudere con L11.
- Banco L8 (#807, verifica 1 del correttivo 2, residui dell'ultimo giro): le due copie efficaci di un non ripetibile (Shield Block, Bardic Lore, 62 occorrenze) sono solo informative, mentre il progetto le vuole illegali: l'app (`redundantFeatCopies.ts`) va corretta in bug-banco-4 e poi il banco torna bloccante; varianti insufficienti nell'aggregazione per Quah Bond e Tattoo Artist; eccezioni senza filtro per classe; l'eccezione di Shield Block assorbe variazioni di abilità estranee; confronto delle scelte perso fra copie non ripetibili; eccezione `ordine-innati` troppo ampia. Da chiudere con L11.
- Banco L9 (#808, residui dell'ultimo giro): molti comandi ricavati solo dal DOM, quindi un pulsante sempre disabilitato (es. `.name-edit-btn`) esce dalla visita senza scarto (R6); per gli incantesimi la finestra di tiro è confrontata solo nel titolo, non formula e rango (R12). Da chiudere con L11.
- Bug del banco 4 (#810), rifiuti e note: R27 Deep Lore (decisione di design); R23 Lottatore all'8° e N1 (slot del 2° sostituito dalla Dedizione di classe e perso al cambio di racket: proposta `dedicationSlotConflict`), preesistenti; commento in wizardSimpleFeats.ts:41; `redundantFeatCopies` non preferisce la copia con le scelte.
- Bug del banco 4 (#810), altre note: N2, la finestra del Guardiano non chiama clearStrikeStances; «Tradizione profonda» minuscola (it.ts deepLore.title); Witch Dedication usa l'abilità del patrono (Foundry) ma il manuale dice quella della tradizione: verificare su AoN; R8, possibile doppia Robustezza nella lista (browser).
- Scheda da telefono (#817): la nuova è predefinita, la «classica» resta nel menu come riserva. Dopo un periodo d'uso al tavolo: togliere la classica, poi portare alla nuova scheda il banco di certificazione e i controlli QA ancora fissati sulla classica (elenco in `docs/report/telefono-nuova.md`, sezione «Predefinita»). Fino ad allora la nuova scheda non è certificata dal banco.
- B828 (#816), fuori ambito: in Classe Doppia Chierico + Campione l'abilità divina conta una volta sola (dovrebbe contare per ogni classe, R1); Guerriero Leggendario entra nel conteggio solo come seconda classe, quindi dipende dall'ordine (R3, Irori + Atletica); preesistente: una Conoscenza doppia va sostituita solo con un'altra Conoscenza, `getSkillOverlapSlots` non distingue.
- Banco buchi (#818), residui. Una dichiarazione con clausola avversativa («…, but your …») estende il bonus oltre la clausola (R16, oggi non presente nel banco). «You and an ally gain» al singolare viene saltato senza scarto (C2). Lo strato non gestisce le situazioni che cambiano i Colpi disponibili (B2): oggi danno un rosso esplicito. Le forme non sono coperte (N3).
- Tre regole (#821), residui.
  - Bug preesistente da lotto: la penalità d'armatura non vale nelle prove con tratto attacco (PC righe 20846-20847), ma le manovre di Atletica con For la contano ancora.
  - Improvvisazione Non Addestrata conta anche sulle abilità addestrate e assorbe Aiutare (preesistente).
  - Spunta Int a +0 inutile su un'arma che attacca già con Int senza Stratagemma Certo (C1).
  - Stratagemma Certo, su un'arma con danno proprio, dà metà danno anche senza spunta Int (preesistente).
  - Il banco può perdere la misura della penalità di stato senza segnalarlo (R6).
  - Le armi senza danno diretto conservano nella finestra i dettagli dei dadi esclusi (R14).
  - Maldestro sul danno con Des è una lettura interpretativa di AoN Clumsy («Dexterity-based rolls»); Foundry non lo applica.
- Oracolo (#819), residui dell'ultimo giro. Commander Dedication e Multitalented coprono ancora tutto, perché le tattiche non arrivano all'oracolo (R22). Le scelte con prefisso `_id` Foundry si perdono (R24). Alcuni talenti situazionali coprono anche gradi e modificatori ordinari: Acrobatic Performer, Forager, Crystal Healing (R25). La guardia di cecità non vede le letture fatte tramite una variabile (R15). Il confronto è spento nel giro: va acceso solo dopo questi residui e una decisione.
- Rilievi di L2 (#824): R18 e V5-1 chiusi nella prova 10. Il secondo lotto è in [rilievi-l2.md](rilievi-l2.md).
- Prova 10, trovato fuori elenco dal revisore, basso e preesistente. `IntBonusSkillModal` legge le scelte salvate solo all'apertura. Se la scheda cambia da un altro dispositivo a finestra aperta, «Applica» sovrascrive la scelta fatta altrove, oppure salva un'abilità diventata gratuita. Collegato: con un'abilità già salvata nel posto da Intelligenza e poi resa gratuita dal background, anche la finestra appena aperta la tiene selezionata e la riconferma.
- Banco, trovato verificando la prova 10 e preesistente: il comando che sceglie l'origine è rosso per otto origini che il copione non usa. Per Archaeologist, Kartaji Epicurean, Library Dweller, Newcomer, Pathfinder Hopeful, Pillar e Returned riguarda la Conoscenza di Additional Lore, per il retaggio Anvil Dwarf riguarda Specialty Crafting. Non si sa ancora se sbaglia il banco o l'app: da chiarire prima di usare altri background o retaggi nei copioni (Chierico e Guerriero).
- Prova 10, estensione possibile. Le scelte di Intelligenza di un livello più alto sono riservate solo nelle caselle «Addestramento». Le altre caselle del 1° che addestrano (classe, seconda classe, divinità, retaggio, background, talenti come Weight of Experience) offrono ancora la stessa abilità, e la scelta di Intelligenza va persa. La versione scartata di Codex (`265695fae`) lo faceva, con due difetti da evitare: una Conoscenza scritta a mano rifiutata in silenzio e una casella obbligatoria rimasta senza opzioni.
- Oracolo degli oggetti (#823), residui della verifica 3 di Codex: con Deadly Simplicity il pugno prediletto di Irori maschera anche le altre armi (R18); il calcolo con Infiacchito 2 delle rune holy/unholy perde l'eccezione di Nimble Crawl su Prono (R19). Entrambi mascherano troppo: possono nascondere un errore, mai crearne uno falso. Con R17, la maschera di un Colpo creato dal talento guarda solo i prerequisiti diretti.
- Bug del banco 4 (#810), banco: la valutazione al livello del genitore vale solo per Muse Multiple (N2 di verifica9); nel giro l'expect sul leggendario di Legendary Tattoo Artist scatta solo con l'aumento di Artigianato nello stesso livello (nota della verifica 11); `check:delegato` non sa lanciare i soli `*.cert.test.ts`.

## Dal lotto 2b (2026-12-25)
- Libro del Bardo in Classe Doppia col Bardo come seconda classe: un libro aperto prima dell'8 dicembre tiene le copie degli incantesimi della prima classe (`readBook` in `esotericPolymath.ts`). Rimandato perché riguarda solo la variante.
- Colpo Magico del Magus (`magusSpellstrikeStrike.ts`, letto): ignora gli slot della Dedizione tenuta in una voce separata.
- Eclectic Polymath: lo scambio ai preparativi del giorno, che tiene nel repertorio il prestito del giorno prima, non è gestito.
- Finestra del Guardiano, scheda Talenti: `getGuardianFeatsByLevel` non elenca nove talenti condivisi con altre classi: Reactive Shield, Reactive Strike, Defensive Advance, Aggressive Block, Paragon's Guard, Opening Stance, Reflexive Shield, Improved Reflexive Shield, Boundless Reprisals.
- Libro del Bardo: un trucchetto conosciuto si può scegliere come preparato del giorno e non cambia niente (provato con Frastornare). La scelta del giorno va sprecata.
- Repertorio, solo salvataggi vecchi: un incantesimo salvato soltanto come versione potenziata, senza la base fra i conosciuti, si vede sulla scheda ma non nel libro del Bardo. Dall'app di oggi non ci si arriva.

## Dal gruppo 4 (2026-12-25)
Difetti preesistenti, ricontrollati sul codice di `35ddaab74`. «Letto» vuol dire visto nel codice o nei dati, senza una prova.

- Scudi, Resolute Shield: quello nuovo nasce 96/96, ma uno già salvato a 92 resta 92/96. Non si distingue da 4 danni veri; si rimedia con «Ripara».
- Incantesimi, oggetti con innati non registrati (letto): Heartstone, Skarja's Heartstone, Luck Blade (Wishing), Orb of Dragonkind, Pact of the Herald and Host. Heartstone è fra i «Not modelled» di `spellGrantingItemsFixed.ts` («hags only»): decidere se lasciarla fuori.
- Incantesimi, Words of Unraveling ed Entities From Afar (letto): a chi lancia già incantesimi occulti il testo porta la competenza a esperto. Nessun lettore lo fa.
- Talenti, Weight of Experience: Assurance può restare salvata col testo-modello `{item|flags.system.rulesSelections.skill}` e nessuna abilità la riceve. Si rimedia scegliendo l'abilità nella casella.
- Talenti, Seasong e Web Weaver: nelle schede vecchie in cui la copia concessa è sola e vuota, resta vuota anche alla riapertura. La presa nuova è giusta.
- Talenti, Gnome Obsession: Assurance finisce su «lore» generico, quindi nessuna abilità la riceve; Additional Lore è concessa senza scelta.
- Talenti, presa che crea un gemello (Covet Hoard): con un talento preso due volte e un Covet Hoard dall'11° in su, sostituire una delle due copie con un secondo Covet Hoard dà due Incredible Investiture con lo stesso legame. Rarissimo: il doppione è spento e la riapertura lo toglie. La voce nuova eredita la chiave del piano di quella sostituita.
- Talenti, rango «o inferiore» che manca nelle caselle: offrono solo il rango esatto, mentre il testo ammette anche i ranghi più bassi per Core Attunement (caselle di 2°, 5° e 6°), Transcendent Realization e Virtue-Forged Tattoos (3°).
- Talenti, Axuma's Awakening (letto): non chiede nulla e non concede nulla. Il testo dà due trucchetti, un incantesimo di 1° rango e uno di 2°, tutti arcani, ma le sue `rules` sono vuote e nessun codice lo legge.
- Talenti, Esoteric Spellcasting e Greater Esoteric Spellcasting: la casella Tradizione di una copia successiva ancora vuota offre solo la tradizione rimasta, anche se fra gli incantesimi se ne può prendere uno dell'altra. Scelto l'incantesimo, la tradizione lo segue da sola. Da decidere se allargarla.
- Talenti, `withGrantParent` (`grantOwnership.ts:340`, letto): un talento ripetibile di focalizzazione concesso, che passa a un altro genitore a un altro livello, conta come fonte nuova e il punto arriva pieno. La chiave di `focusCalculator.ts:313` contiene livello e posto.
- Incantesimi, Root in Place (letto): l'effetto che azzera la Velocità (`effect-root-in-place`) non è in `effect-library.json`.
- Talenti, Twisting Tree con l'Esemplare (Classe Doppia): il bastone fa 1d8 a una mano e 1d10 a due, mentre il testo parla di dado aumentato a 1d6. Da decidere sulla regola prima di correggere.
- Armi, Boastful Hunter (letto): manca la nota sulla mancata accensione; è ancora nell'elenco d'attesa di `weaponNotes.test.ts`.
- Talenti, Cut From the Air: la spunta +4 alla CA c'è anche senza una mano libera né un'arma da mischia (provato con un arco lungo).
- Oggetti, Pick of Arcane Accuracy (letto): l'1d4 di forza persistente dell'attivazione è solo nel testo, senza una spunta.
- Talenti, posture senza numeri (letto): Assume Earth's Mantle, Cenotaph, Six Pillars, Sky and Heaven, Stunt Performer e Whirlwind mancano da `effect-library.json`; di Vitality-Manipulating manca il Colpo a distanza (1d4 da vuoto) in `STANCE_STRIKES`.
- Talenti, Spectral Dagger: impugnato, sceso di livello, presa un'arma a due mani e risalito, restano impugnati tutti e due (tre mani). Vale per le armi concesse da `grantedItems.ts`; in `druidGaps.ts` il controllo c'è già (`seedFitsHands`).
- Riposo, Hunt Prey (letto): la spunta della preda resta accesa dopo il riposo lungo, mentre il testo la fa durare fino alle preparazioni giornaliere successive. In `situationalDuration.ts` è dichiarata `daily` e `endsOnLongRest` spegne solo turno, minuti e scontro.
- Risorse, «Reset giornaliero» (`ResourcesPanel.tsx:148`, letto): resta spento se l'unica spesa è su una risorsa nascosta, perché guarda solo quelle visibili.
- Risorse, oggetto personale con un punto di focalizzazione: speso il punto, togliere e rimettere l'oggetto lo ridà (0/1, 0/0, 1/1). Succede anche solo smettendo di indossarlo.
- Risorse, PF nascosti (`drainedHitPoints.ts`): se al livello più basso Risucchiato porta il massimo a 1 e i PF a 0, il ricalcolo successivo o la riapertura dimentica i PF nascosti del livello più alto. Provato con un Mago con Cos 4: 12° con Risucchiato 1, poi 8° con Risucchiato 4.
- Testi, Slither con Toppling Tentacles (letto): il riquadro del tiro salvezza sparisce, ma la descrizione lo cita ancora.
- Filtri, «Classe» delle azioni (`characterActions.ts`, letto): guarda solo la categoria `class`, quindi un talento personale di tipo «archetipo» resta fuori.
- Pacchetto personale, selettore lento con molti talenti in catena: `archetypesForPick` (`dedicationRequirements.ts:337`) rilegge e ordina i talenti in gioco per ogni archetipo. Misure della verifica 4h2, con 150 talenti nel pacchetto: 6 sulla scheda e 15 in catena, 118-193 ms contro i 39-67 di `5f2f1941b`; con tutti i 150 in catena, da 326 a 1.303 ms.
- Banco, `scripts/giro-banco/costi.json`: numeri-difetti 45, scheda-difetti 63 e rimozione-difetti 137, contro 76, 104 e 108 misurati nel giro 51769452582. Da rifare con `costi.mjs` sull'`esito.json` di un giro della stessa revisione.
- Banco, K5 su un Campione: segnala «ripresa comando fallito» e «ripresa talento mai tolto» per Shield Block, con «rimozione rifiutata». Visto in una prova del gruppo e non indagato; da guardare quando il Campione entra nel banco.
- Test, guardia delle durate (`situationalRowNames.test.ts`, letto): `writtenAtoms` segue solo i `const` e i valori scritti direttamente. Non vede le spunte che passano da `let`, `concat`, `new Set`, `Set.add` o da un parametro di funzione.

## Dalla vendita divisa e dalla prima zona di test (2026-12-25)
Limiti noti rimasti dopo la correzione, con le righe ricontrollate su `8e262122b`. «Letto» vuol dire visto nel codice, senza una prova.

- Vendita, doppio «Vendi»: premuto nello stesso istante in due schede del browser, prima che la seconda sappia della prima, fa partire due vendite. I compagni sono pagati due volte (41 + 41 mr ripetuti su 125), mentre oggetti e quota del venditore si contano una volta sola. Ogni clic crea il suo `saleId` (`GearSellSection.tsx:275`) e il lock è per vendita (`sessionSale.ts:28`). C'era già prima della correzione.
- Vendita, avviso di sessione cambiata: resta a video se poi tutti gli oggetti in lista spariscono dall'inventario, per esempio con una copia arrivata da un altro dispositivo. «Scegli di nuovo come dividere il ricavato» non ha allora nessuna scelta da mostrare. `GearSellSection.tsx:456` mostra il messaggio anche a lista vuota, le scelte no (righe 404 e 411). Non tocca le monete.
- Doni, ricevuta cercata in tutti i personaggi del browser (`sessionGiftDelivery.ts:31` e `:33`): se un compagno importa la scheda del venditore, salvata dopo la vendita, prima di ritirare la sua quota, il dono risulta già preso e la quota si perde. Provato sulla funzione (0 mr invece di 41), senza trovare una sequenza realistica. File, link e «Duplica» tolgono `pendingSale` ma tengono `receivedSessionGiftIds` (`characterExport.ts:76` e `:90`, `shareLink.ts:159` e `:288`, `CharacterListPage.tsx:118`). Si chiude togliendo le ricevute lì, o cercandole solo nel destinatario.
- Doni, cancellazione rifiutata dal server: il dono torna nell'ascolto e viene ritentato subito, senza pausa (`SessionQueue.tsx:124-132` e `:140`). Visto con il Firestore finto; con le regole di oggi non succede, perché il destinatario può sempre cancellare (`firestore.rules:115`).
- Vendita, Cassa comune con i compagni tutti usciti o fermi da oltre 90 secondi: scelta e anteprima spariscono (`GearSellSection.tsx:411`) e «Vendi» dà tutto al venditore senza avvisare che non si divide più (`:255`). C'era già prima della correzione.
- Test, larghezze rimaste nel Firestore finto (`firestoreFintoTestUtils.ts`, righe ricontrollate dopo l'unione del tavolo), nessuna usata dalle prove di oggi:
  - dei doni del GM non controlla la forma: `item` può non essere una mappa ed `effect` può avere qualsiasi campo (riga 257, contro `firestore.rules:77-85`);
  - ignora `maxAttempts` (riga 485): se si togliesse `maxAttempts: 1` dall'invio delle monete, usato da vendita e Tesoro (`gmSession.ts:703`), queste prove non lo vedrebbero;
  - ignora `orderBy` (riga 450): ordina sempre per `createdAt` (righe 166-169) e tiene anche i documenti senza quel campo.

## Dal lotto Bardo, account, cloud e stampa (2026-12-26)
Limiti noti, riletti sul codice unito (`4ae878191`) senza una prova nuova.

- Evoluzione Arcana: con un incantesimo fuori dal repertorio l'app dà la stella. Il testo dice invece che si aggiunge al repertorio, senza diventare distintivo. `isArcaneEvolutionSignature` (`sorcererEvolutions.ts:237`) guarda solo la scelta del giorno.
- Stampa, facciate successive degli incantesimi: il titolo della sezione («Rituali», «Grado 5») non si ripete (`flowSpellColumns`, `printSpellPage.ts:317`).
- Stampa, forma compatta: il conteggio accanto al grado («Repertorio 4/3») comprende anche l'incantesimo imparato a quel grado ma stampato altrove (`printSpellPage.ts:169`).
- QA, `scripts/qa/print-pdf.mjs`: `stampa-molte-righe-L5` dà KO (4 pagine, attese 3) perché manca da `WITH_SPELLS` (riga 148).
- QA, stesso script: cerca «inventario» e «azioni e attività» anche con l'interfaccia in inglese (righe 317 e 323), quindi in inglese fallisce sempre. Cerca per intero anche i titoli che la stampa accorcia con «…» (Animista).
- Test, `unstubGlobalsRule.test.ts`: 2 prove rosse su 7 se si mescolano i test dentro il file (seme 90210), perché ognuna dipende da quella prima. Nell'ordine normale è verde.
- Cloud, classe personalizzata cancellata su un'app vecchia: può ricomparire nella libreria dell'app nuova, perché `mergePack` (`firestoreArrays.ts:45`) conserva le voci mancanti. Il personaggio resta corretto. Finisce al primo salvataggio con l'app nuova; se è ricomparsa si cancella a mano.

## Dal tavolo del GM (2026-12-26)
Limiti noti che valgono ancora dopo il dodicesimo giro (`46ff9dc96`). Le sequenze vengono dalle sonde dei revisori sui giri precedenti; qui sono state rilette sul codice unito (`gmSession.ts`, `gmRollTime.ts`), non riprovate.

- «Svuota iniziativa» e tiro di un altro: un tiro fatto dopo il clic, ma prima che il server riceva lo svuotamento, si perde dalla tabella e resta nel registro. Con «Pulisci tiri» si perde solo dal registro. Col GM in rete dura il viaggio della richiesta; col GM fuori rete o col PC sospeso, fino al ritorno.
- Due dispositivi del GM: il primo preme «Svuota» senza rete, il secondo svuota dopo e un giocatore tira. Quando il primo torna in rete il tavolo si svuota di nuovo e il tiro si perde dalla tabella.
- «Svuota» senza risposta: tiri dei mostri e modifiche ai mostri restano in attesa sul dispositivo del GM, che è il solo a vederli, con l'avviso. Chiudendo la pagina (chiede conferma) le modifiche si perdono; il tiro parte alla riapertura.
- Modifiche ai mostri in attesa: uscendo dal tavolo si perdono, come dice l'avviso. Cambiando account si perdono senza avviso (`session-changed` in `waitForTable` e `queueMonsterEdit`).
- Mostro aggiunto e risposta persa: se intanto un altro dispositivo lo toglie, il nuovo tentativo lo rimette. Le ricevute `statsEdits` coprono solo i PF.
- Danni e risposta persa: se intanto un dispositivo con l'app vecchia riscrive `gmState/monsterSkills`, la ricevuta sparisce e i danni si applicano due volte.
- App vecchia con l'orologio indietro di più di due minuti: per quei minuti dopo «Svuota» i suoi tiri restano nel registro ma non entrano in tabella.
- Tavolo senza GM: con un tiro rifiutato dal server, o già sparito, «Svuota» può mostrare un «Operazione fallita» in più (`markQueuedRolls`, `gmSession.ts:1455`). Il resto funziona.
- Test, `riapri()` (`schedaVeraTestUtils.tsx:226`): non azzera la mappa `sending` di `gmSession.ts`, quindi un tiro partito prima della ricarica risulta ancora in invio.

## Dalla terza unione (2026-12-26)
Ricontrollati sul codice unito (`c86605923`). «Letto» vuol dire visto nel codice, senza una prova.

- Incontri del GM, nota di una creatura («di guardia»): si legge nell'incontro preparato ma all'avvio non arriva sulla riga in tabella (letto). `planEncounterStart` la passa, `GMEncounterLibrary.tsx:170` non la usa.
- Raccolte del GM illeggibili (letto): il recupero (dal cloud o «Ricomincia da vuoto») mette da parte il testo rovinato in una chiave `pf2e-damaged:…` (`gmArchiveRecovery.ts:6`). Nessuna pagina mostra quelle copie né permette di eliminarle, e occupano lo spazio del browser.
- Danno di un Colpo scritto a mano (`monsterDisplay.ts`, provato sulla funzione): «1d8+4 tagliente con 1d4 round» somma l'1d4 al tiro. «1d8+4 slashing with 1d6 bleed» diventa tutto persistente, e dopo un danno persistente «ed altri 1d6» lo diventa anche lui. Con «plus», «più», «and», «con» o una virgola prima del sanguinamento i due tiri sono giusti: manca «with».
- Compagni Privi di sensi con PF positivi (provato sulla scheda): «+1 PF» non li sveglia, né l'animale manuale, né il famiglio, né il compagno di classe. Da 0 PF si svegliano. `PetsPanel.tsx:175` e `healCompanion` (`animalCompanion.ts:177`) guardano le condizioni solo partendo da 0.
- Banco, modelli di bonus e fabbricazione (letto): `customBuffs` e `crafting` stanno fra le `DECISIONI` di `contratti/stato.ts`, ma ora hanno round che scendono e saldi da pagare. Vanno in `SPESI`, con un copione che usi un modello a durata e un progetto pagato a metà.

## Dalla quarta unione (2026-12-26)
Ricontrollati sul codice unito (`69074739a`). «Letto» vuol dire visto nel codice, senza una prova; «provato» vuol dire provato sulle funzioni, non sulla scheda.

- Classe Doppia, stessa classe due volte (provato): la finestra della prima classe offre anche quella già scelta come seconda. `CharacterSheetPage.tsx:476` non passa `excludeClassId`, la finestra della seconda classe sì (`:487`), e `applyClassSelection` (`characterSelections.ts:128`) non controlla.
- Classe Doppia, seconda classe personalizzata mancante (provato): conta ancora 8 PF per livello. Un Mago di 5° passa da 30 a 40 PF (`recalcDefenses.ts:170`, `classProgressions.ts:1231`); con la prima classe mancante invece non si conta niente. L'intestazione mostra solo la prima classe, senza avviso (`DesktopCharacterLayout.tsx:209`). La mancanza si legge solo nella finestra del pacchetto (`MissingCustomChoices.tsx:21`).
- Spazio extradimensionale dentro un altro (provato): continua ad alleggerire. Per il tratto (GM Core) quello interno smette di funzionare finché non lo si toglie. `encumbrance.ts:129` guarda solo il tratto, non il contenitore di fuori.
- Importazione di un file scritto a mano (provato): i livelli 99, -3 e 2,5 restano così (`types/character.ts:2858`) e il ricalcolo li usa, per esempio 990 PF al 99°. Resta anche una quantità di -4 (`:2998`).
- Danno di un Colpo scritto a mano (`monsterDisplay.ts:47-63`, provato): «2d6+3 slashing (bleed)» diventa tutto persistente. «più 1d6 fuoco (persistente CD 15)» si somma al Colpo, perché fra parentesi manca la virgola: con «(persistente, CD 15)» o «fuoco persistente (CD 15)» i due tiri sono giusti.
- Due finestre sullo stesso personaggio (letto): se la seconda cambia qualcosa prima di ricevere l'avviso della prima, vince l'ultima scrittura e l'altro gesto si perde. La copia si adotta solo all'evento `storage` (`CharacterSheetPage.tsx:128`) e il salvataggio sostituisce il personaggio intero (`characterStorage.ts:667`).
- Bozza di un mostro eliminato altrove (letto): l'avviso c'è (`GMMonstersPage.tsx:518`), ma scegliendo un altro mostro o cambiando scheda la bozza si butta senza chiedere conferma (`:296`, `:104`).
- Limiti dei campi personalizzati: «Forza» dell'armatura accetta fino a 30 e non dice che è il modificatore (letto, `CustomGearModal.tsx:236`). «Volte selezionabile» accetta 9999 (provato, `customPack.ts:380`; il campo `CustomPackModal.tsx:239` non ha un massimo).
- Talento aggiunto a mano senza origine, uguale a quello del background personalizzato (provato): viene preso per la copia concessa e segnato con `customBackgroundGrant`. Cambiando il talento del background resta sospeso (`backgroundItemFeats.ts:32`, `backgroundOwnEntry.ts:21`).
- Fasciature, o altro oggetto con rune comprese nel prezzo: se si abbassa una runa e la si ricompra, si paga di nuovo (letto, `WeaponOptionsModal.tsx:138`). La vendita non lo riconosce: le Fasciature valgono 35 mo sia senza la runa sia con la runa ricomprata (provato, `sellItems.ts:95`).
- Armatura indossata senza voce nello zaino e con la definizione mancante (provato): se la togli sparisce, e reimportare la definizione non la riporta. `keepEquippedDefenseItem` cerca nome e Volume solo nel catalogo (`defenseEquip.ts:49`, `DefensePanel.tsx:208`).
- Sapienza scritta fra le abilità di una classe o di un background personalizzati (provato): non ha effetto (`customTerms.ts:18`, usato in `customClassLoaded.ts:75` e `customPackLoaded.ts:135`). Dall'editor non si salva più, perché l'abilità non è riconosciuta (`customTerms.ts:17`); resta muta nei pacchetti importati o già salvati. Il background ha un campo Sapienza a parte, la classe no.
- Andata e ritorno dal livello 20 all'1 (`sweep.audit.test.ts`, rilanciato su questi 11 casi): 19 differenze, nessuna scelta persa al ritorno al 20°. La causa è nel confronto o in dati equivalenti, ed è da decidere se allineare.
  - Sette background che danno Additional Lore: la voce nasce con `choices` e senza `choiceMap`, che arriva al primo cambio di livello.
  - Battle Creed: Reactive Strike si toglie sotto il 9° e torna in fondo all'elenco. Cambia l'ordine, non il contenuto.
  - Bloodrager e Way of the Spellshot: `spellcasting` ha gli stessi valori, in un ordine diverso.
  - Order Explorer con un Druido umano, solo al 1°: manca il talento concesso, che torna al 20°.
- `gm-elimina-sessione.md:78` e `:166` dicono ancora che le prove dell'emulatore non girano in CI (letto): dal lotto 4b le lancia il lavoro `emulatore` di `ci.yml`.

## Dai lotti dei nomi e dei testi del Ladro (2026-12-27)

- 38 punti segnalati da uno script (alcuni per errore) in `equipment-combat.it.json` ed `equipment.it.json` col materiale prima delle rune: «spada d'arme di adamantio poderosa superiore +2». La forma scelta è rune, cifra, materiale (`nomi-ricerca.md`).
- Greater cover ha due rese, «copertura maggiore» (circa 40 punti) e «copertura superiore» (circa 21): manca una riga nel glossario. `equipment.it.json:8404` dice ancora «riparo standard».
- La ricerca coi nomi vecchi non c'è negli elenchi con un filtro loro: azioni della scheda, finestra delle condizioni, tattiche, stirpi, eredità, background, classi, divinità, creature, lingue.
- In italiano 11 nomi inglesi con accento o apostrofo curvo non si trovano scrivendoli in modo semplice («appraiser's» non trova «Appraiser’s Eye»); lo stesso nell'interfaccia inglese. Era così anche prima.
- Dal banco di Chierico e Guerriero in pausa (visti una volta, da riprodurre): Battle Creed tiene i privilegi che sostituisce e riceve Maker of Miracles senza avviso; Splinter Faith non ha la casella dei quattro domini; cambio di classe da Risucchiato, PF finali diversi secondo il percorso; Chierico che cambia background, quantità di un oggetto diversa alla riapertura (causa ignota).

## Scudo implemento del Taumaturgo (2026-12-27)

Vale il lotto 4g1: rotto, lo scudo implemento dà il suo bonus meno 1. Il ramo `claude/codex-scudo` (de3b31d7d, **non unire**) prova una lettura più stretta e contiene lavoro che può servire:
- scelta della copia che fa da implemento: oggi vale ogni scudo impugnato di Ingombro 1 o meno (limite noto, `difetti-4g1-codex.md`);
- un comando che applica al personaggio e allo scudo il danno di Parare con lo Scudo;
- da ricontrollare sulla base (scritto nel report di quel ramo, non riprodotto da altri): con Campione e Taumaturgo, scendendo e risalendo di livello la perdita della runa dello Scudo Benedetto porta lo scudo a 0 PF; la Dedizione usa la scelta vecchia della finestra invece di quella del talento.

## Dal QA 28 (2026-12-27)
Difetti minori trovati per strada, quasi tutti già presenti prima. Dove c'è un file, il punto è stato riletto sul codice di `08ae806c8`; il resto viene dai report del QA, senza una prova nuova.

Scheda e finestre:
- Elenchi Stirpe, Background e Talento di stirpe: le voci non si raggiungono con Tab, perché sono `div` col solo clic (`AncestryBrowser.tsx:73`, `BackgroundBrowser.tsx:104`, `FeatBrowser.tsx:680`).
- Finestra dei dadi: il Tab esce verso la scheda. Alcuni dadi si fermano tagliati dal bordo della tela (17 d4 su 60, come prima delle correzioni).
- Tiri recenti: il contrasto dell'orario è 3,07 (`.history-time`, `components.css:3294`).
- Vendita: dopo «Aggiungi» di un oggetto che non è l'ultimo, il fuoco passa al corpo della pagina. `GearSellSection.tsx:176` lo sposta solo per l'ultimo.
- Editor con la barra fissa in basso: cliccando col mouse in un'area di testo mezza coperta dalla barra, se la mano si muove di 1 px il cursore finisce una o due righe sotto.
- Creazione a 360 e 320 px in italiano: «+ Aggiungi formula» va su due righe, a contatto col titolo.
- Azioni, filtro Movimento: mancano One-Toed Hop, Perfect Dive e Scampering Sabotage. Non hanno il tratto `move` e il filtro (`ActionsPanel.tsx:85`) guarda quello o `performsMove`.
- «Usa la tua copia»: la copia migliore si decide solo dalle rune, non da materiali o personalizzazioni (`compareCopyRunes`, `grantedItemsLabels.ts:110`).

Dal QA fisso prima del deploy (report `qa-fisso-28-a/b/c.md`), per il prossimo lotto:
- Stato, riquadro Armatura fino a 412 px: la riga delle penalità si divide in colonne strette e spezza le parole («Penal/ità»). `.item-details.armor-penalties`, `DefensePanel.tsx:645`.
- Iniziativa nella scheda del giocatore, 375 e 1440: il testo della condizione tocca i bordi della pillola. `.sheet-initiative li` vince su `.gm-condition-chip`.
- «Attribute Boosts» in inglese: resta un «selected ability», e nella scelta della classe «KEY ABILITY», invece di «attribute».
- Fixture `stampa-incantesimi-L9.json`: Iniziato del Dominio senza divinità né dominio, quindi non prova le caselle dei punti focus in stampa.
- Aprendo la finestra dei dadi 16 volte la console avvisa di troppi contesti WebGL. Da indagare.

Home e tavolo:
- Home su finestre piccole (375×667 in inglese, 360×640, 320×568, 812×375): il pulsante della lingua copre «Pacchetto personalizzato». A 812×375 in inglese copre anche il pannello GM.
- Avviso di ingresso in ritardo: sul telefono la home si sposta quando arriva e quando scade. A 812×375 e 1280×600 copre dei pulsanti per 8 secondi.
- Ingresso rifiutato dopo aver lasciato la schermata: nessun messaggio, solo un errore in console.
- Il GM rimuove un giocatore già scollegato mentre il suo nuovo ingresso aspetta la rete: al ritorno della rete entra lo stesso.
- Tavolo del GM a 1440: un nome molto lungo si riduce a «Crea...».
- Personaggio rinominato a scontro in corso, con una pagina vecchia aperta: la sua iniziativa va a 0.

Varianti:
- Esemplare come seconda classe: mancano le caselle di icone ed epiteti. L'icona impressa si sceglie due volte, nel piano e nella Scintilla.

Codice e prove:
- `KineticistImpulseBrowser` e `ClassSpecializationBrowser` non sono usati dall'app. Il primo è montato solo da `FeatsPanel.frequencyDetail.dom.test.tsx`; tutti e due stanno in `NON_MONTATI` di `lingua-layout-schermate.mjs`.
- `MinionEffects.windows.dom.test.tsx` è instabile, per un `popstate` che arriva tardi.
- `testSetup.ts`: il reset dei moduli rivaluta anche `src/data`, mentre il commento del file dice che non deve.
- Classi `custom:` orfane (la definizione non c'è più): manca un controllo.
