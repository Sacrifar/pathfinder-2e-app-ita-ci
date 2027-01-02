# Seguiti in attesa (dopo il banco delle classi singole)

Spostati da HANDOFF il 2026-12-15 su richiesta dell'utente («fare ordine»). Qui finiscono anche i rilievi fuori ambito delle revisioni.

Verificati voce per voce il 2026-12-28 sul codice di `5802bcf2b` e riordinati in gruppi. Le nove voci su vendita, doni, sessione, compagni e due finestre sono chiuse con l'unione del ramo L7 (B1500-B1512, B1540-B1552, B1568). Azioni passive, forme dell'Animista, Affondo, Oro Compiacente, Argyrzei e qualità dei materiali sono chiuse con l'unione di U1 (B1553-B1559, B1569, B1570). Fuse Stance è chiusa con l'unione di U2 (B1563, B1571-B1574). I difetti del QA 29 nel browser sono chiusi con l'unione dei lotti aspetto, regole e dispositivi (B1575-B1622); quelli non assegnati sono qui sotto. Le voci chiuse dai lotti dei seguiti sono state tolte: stanno nel [registro](../BUG-REGISTRO.md) da B1299 in su. «Letto» vuol dire visto nel codice o nei dati, senza una prova; «provato» vuol dire provato sulle funzioni vere dell'app.

## Errori dell'app da correggere

Dal [banco Animista e Strega](difetti-animist-witch-codex.md), 2027-01-02.

- B2161 · A9. Cedere il Controllo richiede di scegliere un'apparizione col talento, garantirne la sintonizzazione giornaliera e circoscrivere il +2 a Ricordare Conoscenze con le Sapienze concesse dalle apparizioni. Oggi passa anche la Sapienza del background. Servono scelta persistente e vincolo sui legami delle vecchie schede. Tenere separato il +4 ai TS.
- B2162 · A10. Blazing Spirit, Grudge Strike, Jester's Gambol e Forest's Heart richiedono Sapienze concesse da apparizioni sintonizzate. Allineare disponibilità e ricalcolo nei percorsi di lancio, Colpo e posizioni, compresi i toggle già accesi. Rivedere col coordinatore il test di Jester senza la Sapienza in animistAudit.test.ts.
- B2163 · A11. Traveling Workshop cambia Artigianato e Ladrocinio ai gradi 1/3/5/9. Distinguere il lancio mantenuto e quello di otto ore con vincolo sui preparativi successivi. Servono durata, scadenza e sintonizzazione, senza abbassare una competenza già superiore.
- B2166 · W5. Aggiungere la capacità fissa del patrono alla scheda del famiglio e alla stampa, fuori dal limite a scelta. In attesa di autorizzazione a cambiare in printCompanions.test.ts l'elenco esatto di Mimì che oggi ammette solo Volante e Fiuto.
- R1 · Rarissimo. Guidare lo scambio dei talenti wandering dell'Animista durante i preparativi giornalieri. Oggi si sostituiscono dal piano.
- R2 · Rarissimo. Avviso per la seconda fattura nello stesso turno, tenendo conto di Hex Master. Manca il conteggio dei lanci per turno.

Dal [banco Oracolo e Psichico](difetti-oracle-psychic-codex.md#primo-ritocco), 2027-01-02. Dopo il primo ritocco restano O4 (seguito 5 della revisione) e O8.

- B2134 · O4. Gifted Power ora ammette Divine Access. Per Mysterious Repertoire serve registrare quale incantesimo viene dal talento nella scelta, nel salvataggio e nelle schede precedenti. Usare la sola tradizione includerebbe anche magie ottenute per altre vie. Verificare che cambiando l'incantesimo lo slot offra solo quello nuovo, anche dopo aver riaperto la scheda.
- B2138 · O8. Paradoxical Mystery deve offrire anche incantesimi di dominio iniziali e avanzati del Player Core, dei domini del mistero e degli altri domini accessibili. Prima occorrono fonte e accesso effettivo in `clericDomainSystem.DOMAINS`. Ammettere il catalogo intero darebbe opzioni illegali.

Rarissimi del banco, letti nel codice e da riprodurre separatamente.

- R1 · No!!! al 12° con psiche inattiva dovrebbe scatenarla fino alla fine del turno successivo. Oggi c'è solo la durata normale.
- R2 · `canUnleashPsyche` legge `character.conditions`. Provare il blocco con Sbigottito derivato.
- R3 · Scendere di livello con Vincolato dalla Maledizione sopra il nuovo limite abbassa il valore anche alla risalita. Valutare il ripristino tenendo conto che è stato di gioco.

Dal [banco Comandante e Taumaturgo](difetti-commander-thaumaturge-codex.md#seguiti), 2027-01-02.

- B2098 T7. Regalia e Lanterna, offrire le aure agli alleati con grado, stato e condizioni sul tiro. Verificare insieme mittente e destinatario.
- B2100 T8. Rivedere i riassunti IT ed EN degli implementi e dei talenti, comprese le eccezioni ai gradi superiori elencate nel report.
- B2103 C4. In stampa separare l’innesco di Defensive Swap e Turn Away Misfortune dal corpo. Per Reactive Interference scegliere anche la sezione della classe.
- R2, rarissimo. Verificare gli utilizzatori della riserva storica `esotericaPool` della Dedizione del Taumaturgo prima di ritirarla. R1 (Athamaru) è coperto dal lettore comune B2092.

Rilievi minori del QA nel browser dell'unione 36 (2027-01-02, blocchi [A](qa-36-a.md), [B](qa-36-b.md), [C](qa-36-c.md)). Visti una volta, non indagati.

- Libreria degli effetti: Coraggio Corazzato e Osso Duro hanno il titolo «Testo originale (inglese)» sopra un testo italiano.
- Browser degli incantesimi: il testo cercato resta fra un'apertura e l'altra, e l'elenco dopo può sembrare vuoto. Da decidere se è voluto.
- Telefono: nessun comando trovato per cambiare il nome del personaggio, che nel codice sta solo nella barra desktop (`TopBar.tsx`). Da decidere se è voluto ([QA fisso C](qa-fisso-36-c.md)).
- Dado 3D fermo vicino al bordo: si vede di lato e mette in evidenza una faccia non tirata. Totale e registro giusti.
- Il 29/12 e il 2/1 è stato anche interrotto il runner di un lavoro `piano-suite` (segnale di arresto): da rivedere se si ripete.
- Il browser di prova è caduto più volte («Page crashed») sul server di sviluppo; i singoli casi ripetuti non sono ricaduti. Causa non trovata, build non provata.

Rilievi minori della [revisione dati2](dati2-codex.md) sul commit `ccec03ee8`.

- Colpo Magico non include il danno diretto scritto solo nel testo di 23 incantesimi, fra cui Presa Arrugginente, Raggio Cromatico e Tocco della Morte.
- Carica Cometa nel Colpo Magico mostra la spunta per l’acido e il suo persistente, ma mancano i danni diretti delle diverse comete.
- Flora Rigogliosa e Rovi del Ranger offrono il sanguinamento nella finestra dell’incantesimo e lo perdono nel Colpo Magico.
- Cancrena Ulcerosa non offre un pulsante per il sanguinamento persistente descritto nel testo.
- Polvere Antica nel Colpo Magico mostra `1d6+0` senza il modificatore da incantatore.

Rilievi minori delle revisioni dell'unione del 2026-12-29 ([tiri dal testo](prosa29-codex.md), [banco 9](banco9-codex.md)).

- Magia del Sangue: per alcuni Stregoni la spunta facoltativa compare anche sul Colpo di Protagonista Fantasmatico, che non è il lancio. Basta non spuntarla.
- Cinque incantesimi con un solo pulsante per il lancio e per gli effetti successivi tengono i bonus del lancio anche dopo.
- Testi di otto creature: l'inglese dice Faerie Fire, l'italiano ancora «Luce Rivelatrice» (ora «Luminescenza»). Sono in `creatures-tranche-texts` (l20, l33, l34, l43, l68) e `creatures-bestiary-texts` (lotto-2).
- Buckler Dance non accetta il Gauntlet Buckler né un brocchiero personalizzato: da verificare sulla regola.
- Ricerca fra le armi: con sei testi brevi («st», «f», «m», «t», «staff o», «staff of») da una a quattro voci finiscono oltre il taglio a 50. Basta scrivere qualcosa in più.

Rilievi minori della revisione dell'offerta dei talenti (2026-12-29, commit `d6aead932`).

- Skill Mastery salvata da una scheda vecchia su un'abilità ora non ammessa (per esempio solo addestrata) resta scelta e applicata, senza avviso. Nessuna perdita di dati (provato).
- Assassino della Mantide Rossa più Mortal Herald senza divinità scelta: sparisce il tratto «unholy» preso con la prima Dedizione. Con la divinità scelta resta. Rarissimo.
- Campione o Chierico con santificazione «nessuna» più Mortal Herald: la casella propone «holy» e la salva solo nel talento, quindi i Colpi del Campione non lo ricevono. Raro (letto).
- B1736: Awakened Power e Greater Awakened Power mostrano una casella vuota. Serve il calcolo dei risvegli disponibili per ogni capacità deviante ([report](offerta19-codex.md), punto 15).
- B1737: Ascended Dragonet Heritage mostra una casella vuota. Serve un secondo lignaggio con tutti i suoi benefici ([report](offerta19-codex.md), punto 16).

Visti nel QA 29 (2026-12-28), non indagati e non assegnati. Fra parentesi il report di origine.

- Compagni: il cestino della carta elimina il compagno senza chiedere conferma ([blocco 1](qa-29-1.md)).
- Compagni: la finestra non ha `role="dialog"` ([blocco 1](qa-29-1.md)).
- Equipaggiamento: Posizione → «Indossato» su un'armatura riposta la sposta fra gli oggetti indossati ma non la equipaggia, e la CA non cambia ([blocco 3](qa-29-3.md)).
- Talento d'archetipo personale senza il requisito del talento di dedizione: non compare nel posto di classe e nulla lo spiega ([blocco 3](qa-29-3.md)).
- Stampa: lignaggi lunghi e inneschi delle azioni tagliati con «…»; nell'elenco inglese dei rituali anche i costi ([blocco 2](qa-29-2.md)).
- A 1440, nella scheda di Druido e Ranger, la linguetta «Note» va su una seconda riga ([blocco 1](qa-29-1.md)).
- Barra delle posizioni: con una sola posizione che non limita i Colpi (Tigre, Drago) nasconde Pugno e Bastone, mentre la fusione li mostra ([blocco 2](qa-29-2.md)).
- Stampa, pagina 4: con la Dedizione del Mago o del Magus i trucchetti risultano «4/2» (quattro nel libro, due preparabili), con la Strega «2/1». Il foglio non distingue libro e preparazione, come invece fa per il Necromante (letto; revisione di Codex del 2026-12-29 su `0275ab3bd`, `printSpells.ts:259`). Il banco lo accetta: prende il numeratore dall'app (`strati/numeri.ts:713`).

Aspetto, dalla verifica nel browser del 2026-12-29 ([report](layout-browser-codex.md)).

- Scheda Incantesimi a 768: la tabella scorre ancora in orizzontale (402-532 px in 260). La testata con CD, attacco e competenza si vede intera. Serve ridisegnare le colonne.
- Schede Azioni e Tattiche, a 1440 e 768: con la fonte a 11 px alcune carte prendono una riga in più. Solo estetico.
- Scheda Dettagli a 768 e 1023: il pulsante «+ Seleziona» della divinità è spostato di 8 px rispetto ai campi.

Oggetti concessi con quantità 2 sulla stessa voce, dall'ultimo ricontrollo di Scenari 11 ([report](scenari11-codex.md)). Il revisore li dava come bloccanti; il coordinatore li ha messi qui perché rarissimi e senza perdita di dati.

- Voce personalizzata (runa o nome) con quantità 2, poi si perde la concessione: resta sospesa tutta la voce, anche la copia aggiunta dal giocatore. Torna usabile riprendendo il talento (C1, `grantedItems.ts`, ramo `personalized`).
- Due Pistole del Clan intatte nella stessa voce, una impugnata: Nano → Umano, spadone a due mani, poi si toglie il talento. La pistola rimasta torna in mano oltre allo spadone. C'era già prima del lotto (C2, stesso file, ramo della quantità).

Dal ripasso di Bardo e Ladro ([report](ripasso-bardo-ladro-codex.md)) e dalle sue revisioni:

- Animale Risvegliato acquatico: manca la velocità a terra di 5 (S2 del ripasso).
- Ceremony of Growth parte spenta, mentre gli effetti continui vanno accesi di base. C'era già.
- Wild-Haired Fury non applica il bonus ai danni. C'era già.
- Ancestral Insight con entrambe le Sapienze già note: la seconda sostitutiva accetta la stessa materia scritta a mano nella prima.
- Seconda Sapienza Aggiuntiva presa proprio sulla sostitutiva della prima: manca la nuova scelta.

Dalle revisioni del Chierico (unione 34, [report](difetti-chierico-codex.md)):

- Scudo Riflesso non dà il +1 ai Riflessi quando la CA viene dai trucchetti Scudo o Scudo di Vetro, che valgono come Alzare lo Scudo (`activeRules.ts`, regola di `reflexive-shield`; `situationalToggles.ts`, `self:effect:raise-a-shield`). Il revisore lo dava come bloccante; declassato il 2026-12-30: vale un punto, in una combinazione rara, e mancava già prima.
- Dueling Parry resta attiva dopo aver riposto l'unica arma: la CA tiene il +2 (`parryEffect.test.ts` lo dà per buono).
- Dedizione Battle Harbinger e Additional Lore: compilando prima la sostitutiva si può scrivere due volte la stessa Sapienza. Nell'ordine inverso il doppione è rifiutato.
- La Robustezza concessa al 2° dalla Dedizione Battle Harbinger impedisce di sceglierla al 1° tornando indietro nel piano.
- Una scheda importata con le risposte compatte della Dedizione Battle Harbinger copia la sostitutiva anche nella scelta fra Acrobazia e Atletica (formato ricostruito, mai visto in una scheda vera).
- Sincretismo e divinità primaria: il nome inglese e lo slug senza prefisso (`Grandmother Spider`, `erastil`) non sono riconosciuti nelle schede importate. Con l'alias storico o l'ID Foundry di Erastil, Sincretismo la offre di nuovo come seconda.

Dalle revisioni degli effetti (unione 34, [report](esiti-effetti-codex.md)). I primi due erano bloccanti per il revisore: abbassati dal coordinatore perché rari e non introdotti dal ritocco.

- Spiritual Secret (Seneschal Witch, 16°) converte in spirito solo la prima parte di un incantesimo con più tipi di danno (Blazing Dive, Thunderstrike, persistente di Ignition).
- Combattimento Acquatico: manca la penalità opzionale per gli incantesimi il cui tipo di danno si sceglie al lancio (Malicious Shadow, Spiritual Armament, Elemental Toss d'aria).
- Predone Subacqueo toglie la penalità anche a un attacco magico a contatto (Gouging Claw).
- Stratagemma Certo: metà di 1 danno diventa 0 invece di restare 1.
- Mutageno Sereno: il persistente tirato a parte ha un minimo proprio sul critico (Sticky Fire); i Colpi descritti nel testo di un incantesimo (Spirit Object, Avenging Wildwood) possono dare 0; con Doppio Colpo Magico il minimo dipende dall'ordine dei due incantesimi.
- Il dettaglio del danno persistente omette Burn It!; il tiro è giusto.
- Ingrandire e un'altra metamorfosi (forma, Applereed) si possono tenere attive insieme e si sommano.
- Il Volume trasportabile non segue la taglia attuale (limite generale di `encumbrance.ts`).
- Seguire l'Esperto: due carte accese insieme usano entrambe il grado dell'ultima; su una Sapienza tolta o rinominata la carta italiana la elenca ancora, in inglese, senza dare il bonus.

Dalle revisioni del Mago (unione 34, [report](difetti-mago-ranger-codex.md)):

- Dedizione del Mago con Arcane School Spell: offre anche le scuole vincolate a un archetipo, che lasciano il talento senza effetto (`featChoiceParsing.ts`).
- Scuola vincolata (Elementale, Rune Thassiloniane) ancora efficace dopo aver tolto la Dedizione che la permette.
- Il curriculum elementale del Fuoco offre due trucchetti psichici (Entropic Wheel, Redistribute Potential) che non hanno tradizione.
- School of Thassilonian Rune Magic non trova Personal Runewell come incantesimo avanzato.
- Cambiando scuola nel costruttore, il trucchetto pronto del vecchio curriculum sparisce subito invece che al riposo.

Dalle revisioni dello Stregone (unione 35, [report](difetti-stregone-codex.md)):

- Dedizione dello Stregone con Crossblooded Evolution: il dono scelto con Basic Sorcerer Spellcasting non offre l'effetto della Magia del Sangue.
- B1912: le Evoluzioni dello Stregone (arcana, divina, occulta, primeva) prese con la Dedizione sono attive ma non danno slot riservato né incantesimo del giorno; serve gestire la voce separata.
- Dedizione con repertorio in una sezione separata (per esempio Bardo con Dedizione dello Stregone): le firme ordinarie non hanno il selettore e non si applicano. Stessa area di B1912: da fare insieme.
- Magia del Sangue che infligge un importo fisso (linea Aesir) non compare se il dono lanciato non tira danni.
- Una firma salvata con lo slug invece dell'ID occupa il posto ma non intensifica (solo schede con formati misti).
- Cambiare classe e tornare indietro non riporta identici alcuni dati d'archivio dello Stregone (nessuna perdita di magie dimostrata).
- Bloodline Mutation: sulle schede salvate prima della correzione le vecchie risposte nascoste restano finché non si cambia la scelta principale (nessun effetto attivo osservato).

Dalle revisioni del Barbaro (unione 35, [report](difetti-barbaro-codex.md)):

- Furia Possente: la spunta si può riarmare sul secondo Colpo ed è offerta anche se non si è entrati in Furia con Collera Rapida; decide il giocatore.
- Superstizione: due dispositivi in conflitto (uno entra in Furia, l'altro subisce danni) possono tenere l'attesa di 10 minuti senza la cura. Il conflitto è segnalato e la copia resta.
- Dopo Second Wind l'Affaticato nasconde il promemoria dei 10 minuti finché non si toglie la condizione.
- La stampa non riporta l'incremento di gittata dei Colpi a distanza concessi (Ragnatela).
- In forma di drago (Dragon Transformation) i Colpi della forma non propongono il bonus di Finale Furioso: combinazione rara, mancava già prima.
- Finale Furioso: spuntarlo dopo un mancato, senza chiudere la finestra del tiro, e tirare subito il secondo attacco spegne la spunta (va rimessa prima dei danni). Al contrario, dopo «Cancella tutti i tiri» con la finestra aperta la spunta resta accesa. Rimediabile con un clic.
- Furia accesa e poi Dedizione del Barbaro tolta o sotto il suo livello: non c'è più un comando per spegnere la Furia (già così prima).

Dalle revisioni del banco a 156 PG (unione 35, [report](difetti-156b-codex.md)):

- Con due Order Explorer del Druido l'ordine di inserimento può mostrare due volte Pet o Leshy Familiar nel piano (un solo beneficio).
- Order Explorer: scendendo sotto il livello della fonte le righe concesse spariscono dal piano, e tornano risalendo.
- Vecchie schede senza contrassegni, da due posti Custom a uno: svuotando il talento ordinario, quello Custom prende il suo posto (nessuna perdita).

Dalle revisioni dell'unione 36 ([report](unione-36-codex.md)):

- Finalizzatore Letale dello Spadaccino armato dal pannello generale: tira i 12d6 anche senza Panache, e con Panache in mischia non toglie il −6 se si usa solo il pannello. Mancava già prima.
- Finalizzatore Letale con il tiro salvezza riuscito dopo il peggioramento del critico: i 6d6 spariscono su Critico e Triplo. Mancava già prima.
- Guardiano (B1967): sospendere e ripristinare i PF temporanei sotto livello fa recuperare quelli spesi.
- Guardiano (B1969): scheda vecchia con uso già speso e scudo senza voce d'inventario, riporre e riprendere lo scudo libera l'uso. Raro.
- Crossbow Crack Shot del Pistolero: nella stessa finestra la spunta si può rimettere per il secondo attacco senza ricaricare; serve un clic esplicito.
- Alchimia: la formula di una bomba minore non abilita le versioni potenziate (già così prima).
- Alchimia: con la Dedizione dell'Alchimista su un'altra classe il pannello degli oggetti giornalieri non offre gli elisir (già così prima).
- Alchimia: il Bombardiere può spendere una scelta su una formula già nota da Fabbricante di Munizioni.
- Investigatore: Garanzia nel piano futuro non ripristina una Sapienza; Addestramento nelle Abilità accetta «Sapienza» senza argomento (già così prima).
- Nome al tavolo: omonimi senza numero nella vendita divisa, nell'iniziativa e nel registro dei tiri.

## Decisi o rimandati

Ogni voce ha il motivo in corsivo.

### Varianti (Classe Doppia, Archetipo Gratuito)
*Fuori dal lavoro prima del deploy: riguardano solo le varianti.*

- Archetipo Gratuito (#801, D1): una copia storica di un talento concesso, senza `grantedBy`, con due concedenti allo stesso livello. Regola proposta in [analisi-801.md](analisi-801.md) §4: vince B, con il solo salvataggio come prova. Contraddice l'atteso R7e di featSelection.test.ts: da decidere con l'utente.
- Doppia Classe (#804, rilievo Codex 4): il Ladro come seconda classe usa sempre Destrezza. Manca una scelta propria della chiave (Forza col teppista, Intelligenza col genio criminale), indipendente dall'aumento della prima classe. Il correttivo 1 l'aveva fatta con un campo `secondaryRogueKey`, tolto perché fuori ambito (commit 51fb746ca, da riprendere).
- B828 (#816), R1: in Classe Doppia Chierico + Campione l'abilità divina conta una volta sola (dovrebbe contare per ogni classe).
- B828 (#816), R3: Guerriero Leggendario entra nel conteggio solo come seconda classe, quindi dipende dall'ordine (Irori + Atletica).
- Libro del Bardo in Classe Doppia col Bardo come seconda classe: un libro aperto prima dell'8 dicembre tiene le copie degli incantesimi della prima classe (`readBook` in `esotericPolymath.ts`).
- Stampa in Classe Doppia (letto, revisione di Codex del 2026-12-29): con Ladro e Bardo più la Dedizione del Mago, la voce arcana del Mago porta il nome del Ladro (`printSpells.ts:353`). Il banco non controlla il nome della fonte.
- Twisting Tree con l'Esemplare (Classe Doppia): il bastone fa 1d8 a una mano e 1d10 a due, mentre il testo parla di dado aumentato a 1d6. Da decidere sulla regola prima di correggere.
- Classe Doppia, stessa classe due volte (provato): la finestra della prima classe offre anche quella già scelta come seconda. `CharacterSheetPage.tsx:476` non passa `excludeClassId`, la finestra della seconda classe sì (`:487`), e `applyClassSelection` (`characterSelections.ts:128`) non controlla.
- Classe Doppia, seconda classe personalizzata mancante (provato): conta ancora 8 PF per livello. Un Mago di 5° passa da 30 a 40 PF (`recalcDefenses.ts:170`, `classProgressions.ts:1231`); con la prima classe mancante invece non si conta niente. L'intestazione mostra solo la prima classe, senza avviso (`DesktopCharacterLayout.tsx:209`). La mancanza si legge solo nella finestra del pacchetto (`MissingCustomChoices.tsx:21`).
- Taumaturgo prima classe e Campione seconda (visto il 2026-12-28 in una sonda, non indagato): lo Scudo Benedetto non dà la sua runa. Può dipendere da come la sonda costruisce il personaggio.
- Esemplare come seconda classe: mancano le caselle di icone ed epiteti. L'icona impressa si sceglie due volte, nel piano e nella Scintilla.
- Stregone come seconda classe: l'incantesimo focalizzato di linea non offre la Magia del Sangue.
- Mago come seconda classe con Teoria Magica Unificata: mancano la scelta del talento e quella dell'incantesimo in più.
- Mago come seconda classe: due dispositivi che cambiano insieme la concessione del curriculum e la preparazione della stessa formula non segnalano il conflitto, e la formula resta preparata dopo il riposo (`characterStorage.ts`).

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
- Runelord del Mago (B2070): manca la scelta dell'archetipo di classe al 1° livello, quindi le sue scuole non sono offerte. Nel banco wizard-09 e wizard-10 restano rossi. *Rimandato: da costruire, non è una correzione.*
- Esemplari di drago dello Stregone: la linea Wyrmblessed non chiede quale drago; gli otto draghi specifici della linea Draconica richiedono il consenso del GM. *Rimandato: da costruire.*
- Archetipi di classe Elementalist e Wellspring Mage: oggi non selezionabili. *Rimandato: da costruire, non una correzione.*

### Limiti dei salvataggi vecchi
*Non ci si arriva dall'app di oggi, o si rimedia a mano.*

- Repertorio: un incantesimo salvato soltanto come versione potenziata, senza la base fra i conosciuti, si vede sulla scheda ma non nel libro del Bardo.
- Scudi, Resolute Shield: quello nuovo nasce 96/96, ma uno già salvato a 92 resta 92/96. Non si distingue da 4 danni veri; si rimedia con «Ripara».
- Cloud, classe personalizzata cancellata su un'app vecchia: può ricomparire nella libreria dell'app nuova, perché `mergePack` (`firestoreArrays.ts:45`) conserva le voci mancanti. Il personaggio resta corretto. Finisce al primo salvataggio con l'app nuova; se è ricomparsa si cancella a mano.

- Armatura personale vecchia con Forza richiesta 0, scritta dall'app, e personaggio con Forza −1: ora vale la penalità piena, perché lo zero salvato non si distingue da una scelta. Si rimedia svuotando il campo (revisione di Scenari 11, S7).

### Limiti della sincronizzazione fra due dispositivi
*Casi rari, nessuno perde una scheda intera.* Vengono dal lotto dispositivi del QA 29 (B1605-B1622, [report](qa29-dispositivi-codex.md)) e dalle sonde del revisore, con il server finto.

- Stirpe Nano scelta sulla stessa scheda da due dispositivi prima di sincronizzare: restano due pugnali del clan. Uno si cancella a mano (revisione di Scenari 11, S2).
- Oggetto donato, ricevuto su tutti e due i dispositivi: se uno lo vende o lo butta prima della prima sincronizzazione del dono, può ricomparire dall'altro. *Limite accettato: la ricevuta da sola non distingue un oggetto buttato dalle copie nuove di un contenitore.*
- Copia superata nell'avviso: B invia una nota in conflitto con quella di A, la rete cade prima che il server scriva e intanto A cancella la nota o scrive la stessa di B. Al ritorno B riceve un avviso con la vecchia nota di A; se A ne ha scritta una diversa, l'avviso offre una copia in più.
- Due finestre che recuperano insieme lo stesso invio incerto mostrano un avviso ciascuna, una volta sola.
- Due finestre che cambiano lo stesso campo nello stesso millisecondo: una modifica si perde senza avviso. Visto una volta con uno script il 2026-12-29 ([QA fisso, blocco C](qa-fisso-29-c.md)).
- GM senza base né impronte, dopo una ricarica: l'avviso del conflitto elenca anche l'altra voce, modificata solo qui.
- Recupero dopo una risposta persa: con la memoria del browser piena, o oltre 256.000 caratteri di copie in attesa, le copie in conflitto restano solo nella pagina aperta e una ricarica può perderle.

### Limiti del tavolo del GM
*Limiti noti: servirebbe un ordine deciso dal server, o una ricevuta in più.* Le sequenze vengono dalle sonde dei revisori, rilette sul codice (`gmSession.ts`, `gmRollTime.ts`).

- «Svuota iniziativa» e tiro di un altro. Resta la finestra fra invio e ricezione della scrittura che fissa il tempo. Se la disconnessione è ancora invisibile al browser e al tavolo, o il GM chiude la pagina prima della conferma, il tiro può restare solo nel registro. Con «Pulisci tiri» resta il limite del registro. [B1624](rete-gm-codex.md) copre la coda offline riconosciuta.
- Due dispositivi del GM. [B1625](rete-gm-codex.md) conserva i tiri dei giocatori dopo il secondo clic. Il primo gruppo di scritture in ritardo può ancora azzerare mostri, ordine, totali manuali e turno impostati nel frattempo sull’altro dispositivo.
- «Svuota» senza risposta: tiri dei mostri e modifiche ai mostri restano in attesa sul dispositivo del GM, che è il solo a vederli, con l'avviso. Chiudendo la pagina (chiede conferma) le modifiche si perdono; il tiro parte alla riapertura.
- Mostro aggiunto e risposta persa: se intanto un altro dispositivo lo toglie, il nuovo tentativo lo rimette. Le ricevute `statsEdits` coprono solo i PF.
- Danni e risposta persa: se intanto un dispositivo con l'app vecchia riscrive `gmState/monsterSkills`, la ricevuta sparisce e i danni si applicano due volte.
- App vecchia con l'orologio indietro di più di due minuti: per quei minuti dopo «Svuota» i suoi tiri restano nel registro ma non entrano in tabella.
- Nome al tavolo (unione 36, [report](nome-tavolo-codex.md)): un'app vecchia ancora aperta, o una scrittura già in coda, può ancora mandare l'e-mail ai membri del tavolo. A video è nascosta. Per chiuderlo servono le regole Firestore (ok dell'utente).
- Nome al tavolo, casi rari sul solo dettaglio mostrato: tesoro sospeso per una di tre omonime con il numero vecchio (l'invio va all'uid giusto); nome dell'account svuotato senza copia locale; due schede del browser con una presenza in ritardo; nome Google nascosto dopo la rinomina del PG; firma «GM» letta dal testo nei tiri di versioni vecchie.
- Guardiano, limiti della sincronizzazione (B1965, B1968): lo stesso salvataggio inviato due volte può far ricomparire un avviso già risolto; due dispositivi non sincronizzati possono avere uso di Salvezza dello Scudo e PF che non corrispondono.

## Strumenti e banco

Non cambiano l'app.

### Banco

- Comandante e Taumaturgo, S5 della revisione di `b68fcd60c`. Chi mantiene il banco aggiunga la verifica di `thaumaturgeImplements.weaponInstanceId` nel contratto di stato. La scelta si conserva nella prova di riapertura.
- Spellshot (`contratti/offertaVersi.ts`): Advanced Arcana, Arcane Breadth ed Expert Wizard Spellcasting non nominano Wizard Dedication, quindi una loro omissione finirebbe fra gli ignoti. L'app li offre correttamente (ricontrollo della 36).
- Stampa, pagina 4: il conteggio delle voci magiche trova i doppioni della voce cercata, non le intestazioni estranee (una voce «Cleric» in più passa). `strati/numeri.ts:693`, revisione di Codex del 2026-12-29.
- Banco L7 (#806, verifica 2, residui dell'ultimo giro): Infiacchito non controlla attacco e danno di Forza (12); il cricchetto dipende da richieste incomplete, per esempio `magia/trucchetti` e la penalità alla CA di Spaventato (18); una `NonOfferta` dichiarata può cancellare scarti già raccolti (4, latente); falso errore di copertura con lo Psichico qualificato da due caratteristiche pari (nuovo 1); Incredible Initiative sommato a un bonus di circostanza già incluso (nuovo 2). Da chiudere con L11.
- Banco L8 (#807, verifica 1 del correttivo 2, residui dell'ultimo giro): le due copie efficaci di un non ripetibile (Shield Block, Bardic Lore, 62 occorrenze) sono solo informative, mentre il progetto le vuole illegali: l'app è già corretta (B853), resta da rendere di nuovo bloccante il banco; varianti insufficienti nell'aggregazione per Quah Bond e Tattoo Artist; eccezioni senza filtro per classe; l'eccezione di Shield Block assorbe variazioni di abilità estranee; confronto delle scelte perso fra copie non ripetibili; eccezione `ordine-innati` troppo ampia. Da chiudere con L11.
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
- `KineticistImpulseBrowser`, `KineticistJunctionBrowser` e `ClassSpecializationBrowser` non sono usati dall'app. Il primo è montato solo da `FeatsPanel.frequencyDetail.dom.test.tsx`; tutti e tre stanno in `NON_MONTATI` di `lingua-layout-schermate.mjs`.
- `testSetup.ts`: il reset dei moduli rivaluta anche una parte di `src/data` (29 moduli), perché `customPack.ts` importa `services/firestoreArrays.ts`. Commento e guardia sono già a posto; resta da spostare quel file in `utils/`, in un lotto suo con la suite in CI.
- Classi `custom:` orfane (la definizione non c'è più): manca un controllo. L'avviso esiste solo nella finestra del pacchetto (`MissingCustomChoices.tsx`).
- Lettori dei commenti nelle prove (`seguiti-strumenti.md`): `src/audit/featSlugOnlyLib.ts` scambia per commento la fine di espressioni come `/^image\//` e perde un pezzo di 16 righe in 11 file; `spellDamageLocalizeScan` ne perde una, in `MyAllyOffersSection.tsx`.
