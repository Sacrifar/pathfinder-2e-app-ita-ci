# Ricette del QA 29 nel browser: i lotti dei seguiti

Base: `eb6cdead540961f378262c67260ff2db82bf4e3e` (`claude/unione-seguiti-b`). Ultimo deploy: `0131b899c` del 27/12.

Sono ricette da eseguire: nessuna riga è stata provata da chi le ha scritte. Fonti: i report `seguiti-*` entrati dopo il deploy, i loro correttivi e ciò che i revisori hanno dichiarato non verificato nel browser.

**Fuse Stance è fuori dalla base.** Le righe C1-C5 richiedono `df9d7ec4d` (`claude/codex-seguiti-u2`). Finché non è unito, segnarle NP. Un'unione a secco con la base non dà conflitti.

## Come usarle

| Blocco | Area | Righe | Porta | Insieme a |
|---|---|---|---|---|
| 1 | Due finestre, vendita, compagni, GM senza login, archivio | 20 | 5191 | 2 e 3 |
| 2 | Fusione, Monaco, Animista, altre classi, stampa | 24 | 5193 | 1 e 3 |
| 3 | Contenuti personalizzati, nomi lunghi, oggetti, piano, telefono | 24 | 5195 | 1 e 2 |
| 4 | Con login: tavolo vero, doni, vendita, link corto | 12 | GM 5181, giocatore 5182 | da solo |

- **Ordine.** In ogni blocco le righe che contano di più sono in cima: se il tempo finisce si taglia dal fondo.
- **Stato separato.** Ogni sessione usa la propria porta e il proprio `profile`. Salvo «continua», ogni riga riparte dalla fixture originale (`openFixture(…, { replace: true })`). I blocchi 1-3 si fanno senza login.
- **Preparazione.** Dopo ogni cambio di ramo `npm run generate:pf2e-data`, poi riavvio di Vite. Senza, mancano le carte nuove delle posizioni (C12, C13, C18).
- **Browser.** Dopo molte ricariche in sviluppo la scheda può cadere («Target crashed»): aprire un browser nuovo, non è un difetto dell'app.
- **Durata.** Non stimata: i report passati non danno il tempo di un blocco fatto a mano.
- **Esiti.** OK, KO (gravità), NP (motivo), ricetta errata.

**Regole di lettura**

- **Larghezze.** «1440» = 1440×900. «375» = 375×812 sulla scheda **Nuova**: barra Colpi, Azioni, Magia, Stato, Altro. Equipaggiamento, Abilità, Talenti, Creazione e livelli, Compagni, Forma, Iniziativa, Riposo, Profilo · Note stanno in «Altro».
- **Finestra di classe.** A 1440 clic sul nome della classe. A 375 Altro → «Privilegi e scelte di classe».
- **«Tutte»** = 1440 IT, 1440 EN, 375 IT, 375 EN. In inglese i numeri sono gli stessi e a schermo non deve restare italiano.
- **Atteso comune a ogni riga.** Nessun errore in console, nessuno scorrimento orizzontale (`overflowX`), nessun testo tagliato, bersagli di almeno 44 px sul telefono.
- **`mutate`** è la ricetta in memoria di `openFixture`. I nomi delle fixture sono senza `.json` e stanno in `scripts/qa/fixtures/`.
- **«SP»** è la cartella scratchpad del coordinatore, fuori dal repo. Le fixture «SP/…» stanno in `SP/qa-codex/`: se mancano, vale la variante indicata, altrimenti NP.
- **«Da misurare»**: i report non fissano il valore. Si scrive quello visto, non è un KO da solo.
- **Gravità**: quella da dare se la riga fallisce, con la scala del QA-PLAYBOOK. Se fallisce solo l'aspetto comune: media se impedisce l'uso, altrimenti bassa.

## Blocco 1. Due finestre, vendita, compagni, GM, archivio (5191)

**Due finestre** = due pagine A e B nello **stesso** contesto Playwright, stesso personaggio. Dove è scritto «gara», la modifica di B va confermata prima che B riceva quella di A: serve una sonda che ritarda in B l'evento `storage` (modelli `SP/qa-codex/seguiti-l7-10-fix/prova.mjs` e `seguiti-l7-10-ritocco/turno.mjs`). Senza sonda la gara non si riproduce a mano: NP, non OK.

**Avviso di conflitto**, per esteso. IT: «Un’altra finestra ha modificato gli stessi dati di {nome}. È rimasta la copia già salvata. Controlla la scheda e ripeti le modifiche mancanti.» EN: «Another window changed the same data for {nome}. The saved copy was kept. Check the sheet and repeat any missing changes.»

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| A1 | 1440 IT, 375 EN | `Q34-druido-ordine-animale-L5`, due finestre, gara. In A, nel piano, Lupo sotto Compagno Animale. In B Compagni → «Aggiungi famiglio o compagno» → Compagno animale → Lupo, nome «Grigio» | Due carte distinte in A e in B, anche dopo la ricarica. Nessun avviso | alta |
| A2 | 1440 IT, 375 IT | `DC1-mago-chierico-L5`, gara. In B apri la Dottrina del Chierico. In A cambia la seconda classe in Ladro. In B conferma la dottrina di clausura | Seconda classe Ladro, nessuna dottrina, avviso di conflitto in B. Dopo la ricarica di B, lo stesso | alta |
| A3 | 1440 IT, 375 IT | `O3S4-guerriero-torcia-randello-L5` con Scudo d'Acciaio impugnato, Lupo e Gatto. Gara: A alza lo scudo, B preme + sulla Torcia. Poi A scrive «guardia» nelle note del Lupo, B applica Prono al Gatto | Scudo alzato e 2 torce. «guardia» sul Lupo e Prono sul Gatto, in entrambe le finestre. Nessun avviso | alta |
| A4 | 1440 IT, 375 EN | Continua da A3, gara: A elimina il Gatto, B gli toglie Prono. Salva prima A | Il Gatto resta eliminato, avviso di conflitto in B. Il Lupo conserva la nota | alta |
| A5 | 375 IT, 375 EN | `O3S4-…`, gara: A e B premono + sulla Torcia (parte da 1), salva prima A. Chiudi l'avviso in B e premi ancora + | 2 torce e avviso in B, tutto leggibile a 375 e chiudibile. Dopo il + successivo, 3 in entrambe | alta |
| A6 | 1440 EN, 375 IT | `O3S4-…`: B lascia aperto il campo PF, A elimina il personaggio dalla home, B conferma −5 | «Il personaggio {nome} è stato eliminato in un’altra finestra. Le modifiche in attesa non sono state salvate.» EN «{nome} was deleted in another window. Pending changes were not saved.» Il personaggio non ricompare nella home | alta |
| A7 | 1440 IT, 375 EN | Vendita con la sessione finta e la sonda `SP/qa-codex/seguiti-l7-fix/prova.mjs` (`Q18-ranger-gittata-L8`, compagni Merisiel e Kyra collegati), due finestre: Equipaggiamento → Vendita → Pugnale → Aggiungi → Cassa comune, poi Vendi quasi insieme in A e B | Un solo pugnale in meno. Una sola coppia di quote da 3 mr e 4 mr a chi vende. L'altra finestra: «Un'altra vendita è ancora in corso: attendi o ricarica la pagina» / «Another sale is still in progress. Wait or reload the page», oppure il pugnale non è più in lista | bloccante |
| A8 | 375 IT, 375 EN | `O3S4-…`, due finestre senza gara: in A −5 PF e + Torcia, passa a B, in B punti eroe e una nota, torna in A. Ricarica entrambe | Ogni finestra mostra le modifiche dell'altra. Dopo la ricarica ci sono tutte. Nessun avviso | alta |
| A9 | 1440 IT, 375 IT | `O3S4-…`, `mutate`: fra gli aumenti del 5° Intelligenza al posto di Saggezza. Due finestre. In A Creazione → bonus INT del 5° e lascia aperta la finestra. In B PF −5 e punti eroe +1. In A scegli un'abilità e Applica. Ripeti, ma in B cambia proprio quell'abilità | Primo giro: scelta applicata, PF e punti eroe conservati, nessun avviso. Secondo: «Le scelte sono cambiate. Riapri la finestra per controllarle.» e resta la scelta di B. A 375 la finestra scorre fino ad Applica | alta |
| A10 | Tutte | `I4b-guerriero-cavaliere-apocalisse-L18`, `mutate`: cavalcatura Morte a 4 PF con Privo di sensi e talento Rubare la Morte (Steal Death). Compagni → «Consuma l’anima (+36 PF)». Riparti: «Usa Rubare la Morte (guarigione rapida 5)» → «Inizio del turno: +5 PF alla cavalcatura» | 4 → 40 la prima volta, 4 → 9 la seconda. In entrambi i casi sparisce Privo di sensi e resta Prono. EN «Consume the soul (+36 HP)», «Use Steal Death (fast healing 5)» | alta |
| A11 | 1440 IT, 375 EN | `DCP11-druido-alberello-agile-L8`. Menu → Pacchetto personalizzato → Compagni → Compagni animali → Nuovo: Albero, attacco Ramo con tratti `reach-15, Ramo vivo`, attacco Seme con `thrown-20`. Salva. In Creazione Albero al posto del Virgulto. Apri la finestra del Druido → Compagno | Ramo «Portata 4,5 m» e «Ramo vivo», Seme «Lancio 6 m». EN «Reach 15 ft», «Ramo vivo», «Thrown 20 ft». Nessun tratto scritto come `reach-15` | media |
| A12 | 1440 EN, 375 IT | `C-ranger-compagno-custom` (compagno Fido, tipo personalizzato assente dall'archivio). Compagni → apri Fido, −3 PF, Prono, nota lunga di tre righe. Ricarica. Stampa | Scheda e stampa mostrano Fido, 3 PF in meno di prima (nel file 12/12), Prono e la nota intera. Nessun `custom:test-pet` a schermo | media |
| A13 | 1440 IT, 375 IT | `DCP14-ranger-fitta-lupo-L5`: accendi Cacciare la Preda, Fine incontro, poi Riposo lungo dalla sua finestra. Ricarica | Dopo la fine dell'incontro la spunta resta. Dopo il riposo lungo è spenta, anche ricaricando | media |
| A14 | 1440 EN, 375 IT | `scenaGM` con `scripts/qa/gm/bestiario.json`, Editor Bestiario: rinomina un mostro in «Bozza» senza salvare, poi ricarica la pagina e prova a chiudere la scheda del browser | Il browser chiede conferma prima di uscire. Restando, «Bozza» è ancora nel campo. Dopo il salvataggio nessuna domanda. L'Indietro del browser non è protetto, ed è dichiarato: non è un KO | media |
| A15 | 1440 IT, 375 EN | `scenaGM`, archivio dei mostri scritto a mano nella memoria del browser come testo illeggibile (modello `SP/qa-codex/seguiti-2-fix/editor.mjs`). Editor Bestiario → «Copie illeggibili su questo dispositivo». Poi riempi la memoria del browser fino a far fallire una scrittura e modifica un PG | Riquadro con Scarica ed Elimina; Annulla non toglie nulla. Avviso «Le modifiche NON sono salvate» con «Esporta i personaggi (JSON)» e «Riprova a salvare». A 375 i pulsanti si raggiungono e l'avviso si riduce. Liberato lo spazio, «Riprova a salvare» lo chiude. Vedi «Punti dubbi», 2 | alta |
| A16 | 1440 IT, 375 IT | `scenaGM`, Archivio creature, filtri vuoti. Cerca «Foraggiatore», «Troll Prosciugato Incatenato», «Predone Subacqueo». Ripeti dal selettore delle evocazioni se la creatura è ammessa | Foraggiere, Troll Risucchiato Incatenato, Razziatore Subacqueo | media |
| A17 | 1440 IT, 375 IT | `scenaGM`, bestiario → Argyrzei → Manifest Silver Blade. Poi apri un tiro da quella scheda | «spada bastarda poderosa di ferimento +1 d'argento», intera a 375 | bassa |
| A18 | 1440 IT, 375 IT | `Q18-ranger-gittata-L8` nella sonda di A7: metti in lista Pugnale e un oggetto dal nome lungo, togli il primo, poi Svuota e chiudi | Nomi lunghi, quantità, ricavo e «A chi vanno i proventi?» leggibili a 375. Svuotare non cambia l'inventario | media |
| A19 | 1440 EN, 375 EN | `DCP10-ranger-precisione-lupo-L5`: cambia il compagno in Uccello, poi Dromeosauro. Apri la carta e la finestra della classe | Colpo «Talon» in inglese e «Sperone» in italiano, in entrambi i posti | bassa |
| A20 | 1440 IT, 375 EN | `scenaGM`, Incontri → Agguato con due copie di Orco e una nota «di guardia», Avvia nella sessione (scena con `mutabile: true`). Espandi le righe | La nota è nel Commento di Orco 1 e Orco 2, vuoto sugli altri. Se la sessione finta non regge l'avvio: NP, resta E6 | media |

## Blocco 2. Fusione, Monaco, Animista, altre classi, stampa (5193)

Q05 = `Q05-monaco-posizioni-L14`. Le righe C1-C5 vanno fatte sull'albero con `df9d7ec4d`, partendo ogni volta da Q05 portato al 16° e mettendo **Posizione della Fusione** (Fuse Stance) nel posto Talento di classe 16. Le sostituzioni indicate vengono prima.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| C1 | Tutte | Q05: Tigre e Drago, nome «Alba». Conferma, attiva Alba nei Colpi. Spegni, riaccendi, 16 → 15 → 16. Riapri il talento dal piano (375: Altro → Creazione e livelli → Modifica) | La seconda lista non offre la Tigre. Con Alba: Pugno, Artiglio della Tigre, Coda del Drago, Bastone, una volta ciascuno (EN Fist, Tiger Claw, Dragon Tail, Staff). Spenta: Pugno e Bastone. Al 15° Alba non c'è, al 16° torna con le tre risposte | alta |
| C2 | 1440 IT, 375 EN | Q05, al 1° Posizione della Gru al posto di Inondazione. Fusione di Gru e Tigre. Poi ripeti con Posizione della Montagna al posto della Tigre | Gru e Tigre: avviso «Il limite ai Colpi di «…» vale per tutta la fusione.» in finestra **e** nel piano, nei Colpi solo Ala della Gru. Gru e Montagna: «Restrizioni incompatibili. Il GM decide quali applicare e se consentire la fusione.», con Ala della Gru e Pietra Cadente, senza Pugno | alta |
| C3 | 375 IT, 1440 EN | Q05: Tigre e Drago **senza nome**. Guarda finestra, piano, barra delle posizioni, Colpi, Talenti e stampa. Poi un nome di 40 caratteri | Senza nome compaiono i due nomi uniti. A 375 niente testo tagliato né pulsanti spinti fuori. In stampa la riga va a capo | media |
| C4 | 1440 IT, 375 IT | Q05: al 4° Dedizione del Danzatore di Proiettili al posto del Drago; Fusione di Danzatore e Tigre. Prova col solo Bastone, poi riponilo e impugna Pistola a Pietra Focaia. A parte: Competenza nelle Armature al 3°, Dedizione del Difensore Intrepido al 4°, Fusione di Posizione Tenace e Tigre | Col Bastone Alba non si attiva. Con la pistola si attiva e resta solo la pistola. Tenace e Tigre: avviso per il GM, ingresso negato sia senza armatura sia con Armatura di Cuoio, col motivo leggibile | alta |
| C5 | 1440 IT, 375 EN | (a) Q05: al 4° Incantesimi del Qi al posto del Drago, all'8° Iniziato dei Venti Selvaggi al posto di Taglio della Tigre; Fusione di Posizione dei Venti Selvaggi e Tigre. (b) Al 4° Dedizione della Canaglia, poi Raggiro Base, Raggiro Avanzato e Posizione della Mascherata delle Stagioni all'8°; al 20° Fusione di Mascherata e Tigre, «Tratto della resistenza» Fuoco, poi Freddo dal piano | (a) Venti Selvaggi è nei due menu; avviso ««…» è senza carta effetto. Applica al tavolo gli effetti descritti.» (b) In Difesa Fuoco 10, poi Freddo 10 senza Fuoco 10 | media |
| C6 | Tutte | `Q262-animista-contrasti-L20`, Animista → Apparizioni: solo Artefice nel Caveau, Salva. 20 → 19 → 20. Poi Cacciatore tra i Rami Oscuri al suo posto, e di nuovo l'Artefice | Con l'Artefice nessuna linguetta Forma, né al 20° né al 19°, e Avatar resta nel repertorio di grado 10. Col Cacciatore la linguetta c'è, con Forma della Foresta Oscura e Forma di Mostruosità, senza «le mostro tutte» | alta |
| C7 | 1440 IT, 375 IT, 375 EN | `U1-animista-L16`: Forma → Forma della Foresta Oscura → Forma di Mostruosità, grado 8, Fenice. Con la forma accesa cambia l'apparizione primaria in Appostato nell'Oscurità Divoratrice e togli il Cacciatore. Ricarica, poi termina la forma | Il cambio non rompe la scheda: la forma accesa resta terminabile e i Colpi Becco e Sperone spariscono quando finisce. Al suo posto Forma Oscura Divorante. Che la forma resti o si spenga da sola al cambio: da misurare | alta |
| C8 | 1440 EN, 375 IT | Q05, Colpi: Posizione della Tigre, poi del Drago, poi spenta. Porta al 17° | Artiglio della Tigre 1d8+7, Coda del Drago 1d10+7, ognuno con Magico, Ferro freddo e Argento una volta sola; anche Pugno e Bastone. Dal 17° si aggiunge Adamantio. A 375 i tratti (8-10) vanno a capo senza coprire i pulsanti di tiro | media |
| C9 | 375 IT, 1440 EN | Q05 al 18°: Posizione della Montagna nel posto del 16°, Pugni di Diamante al 18°. Poi Posizione del Cobra al posto della Montagna: attiva, tira, forza un critico | Pietra Cadente 1d10+10, Zanna di Cobra 1d6+10, entrambe con Impeto, Micidiale d10 e Adamantio una volta. Il Cobra ha «Velenoso» / «Venomous». Sul critico, un d10 di Micidiale in più nella finestra del danno | media |
| C10 | Stampa IT e EN | Q05 di C9 con la posizione del Cobra accesa. Anteprima di stampa e «Salva come PDF» | Zanna di Cobra con «Velenoso» e tutti i tratti dentro il riquadro, nessuna riga coperta. Nel PDF nessuna pagina vuota in fondo | media |
| C11 | 1440 IT, 375 EN | `Q10k-kitsune-foxfire-L5`: Creazione → Lignaggio → Kitsune degli Echi del Palazzo. Azioni → cerca Sussurro Incitante, filtro 1 Azione, poi 2 Azioni. Stampa | Una sola carta con l'icona di 1 azione; col filtro 2 sparisce. In stampa un solo ◆. EN Nudging Whisper | media |
| C12 | 1440 EN, 375 EN | `SC2-guerriero-alleato-scudo-L5`, Effetti → Cenotaph Stance; scudo sotto i 10 PF, poi inizio del turno, riparazione, Take Cover, fine della carta | Scudo alzato +2; sotto 10 PF il +2 cade; a inizio turno 10 PF temporanei; riparato il +2 torna; con uno scudo torre +4 in tutto con Take Cover, spento alla fine della carta. Nessuna parola italiana | alta |
| C13 | 1440 IT, 375 IT | `SC7-taumaturgo-scudo-paragone-L17`: porta a 5 i PF dello scudo implemento. Alza lo scudo a mano e leggi la CA. Abbassalo, Effetti → Posizione del Cenotafio | La CA è la stessa nei due casi, cioè +1 rispetto allo scudo abbassato. Mai provato da un revisore: è l'ultimo correttivo di L6 (`a3da240b2`) | alta |
| C14 | 1440 EN, 375 EN | `Q19d-investigatore-stratagemmi-L9`, Rapier: attacco con Int, spunta del colpo mancato di Certain Stratagem, danno. Poi `Q20-esemplare-ikon-L10`, finestra di classe e scelta del Colpo legato | Solo ½ 3d6 perforanti, poi la spunta si spegne. Nell'Esemplare icone, nomi e riquadri interi a 375. Tutto in inglese | media |
| C15 | Stampa IT e EN | `I3b-guerriero-innati-condizioni-L20`, poi `I7a-kholo-evaso-L8` | Una sola riga di fauci: 1d6+14 perforante nel primo, 1d6+6 nel secondo, uguale ai Colpi della scheda | media |
| C16 | Stampa IT e EN | `Q19b-investigatore-L9`: Azioni → Seguire una Pista. Poi stampa | A schermo «Esplorazione · 1 min» / «Exploration · 1 min» senza icona di azione. In stampa le attività di esplorazione e quelle passive non hanno ◆ né «1», e i tempi non escono dal riquadro | media |
| C17 | Stampa IT e EN | SP/`seguiti-l4/server.mjs … print` (170 rituali numerati), seconda facciata di Incantesimi. Senza SP: `mutate` che aggiunge abbastanza rituali da riempire due colonne. Anche PDF | «Rituali» / «Rituals» ripetuto in testa alla colonna nuova. Nessuna casella di risorsa ripetuta, nessun rituale spezzato o perso | media |
| C18 | 1440 IT, 375 EN | Monaco al 16° con Posizione della Fiamma Alimentata e Fuoco Interiore, poi con Twisting Petal Stance e Dispersione in Primavera (SP/`seguiti-l4-fix2/flameMonk.json` e `petalMonk.json`, oppure `mutate` su Q05). Accendi nei due ordini, ricarica, esci | Scintilla Lampeggiante, velocità 16,5 m, resistenze 8 a freddo e fuoco: uscendo spariscono. Nell'altro caso Gale Blossom e un solo +2 alla CA; al rientro dalla barra torna solo il Colpo | media |
| C19 | 1440 IT, 375 IT | `O3S2-esemplare-lama-fluente-L12`, Oro Compiacente impresso, scintilla sulla Lama Scintillante; sposta la scintilla e riportala. Guarda carta, finestra del tiro e stampa | Spira d'Aspide 4,5 m con la scintilla, 3 m senza, uguale nei tre posti e scritta una sola volta | media |
| C20 | 1440 EN, 375 IT | `CSS1-comandante-cry-havoc-L19` in `css1/`, `Q21d-psichico-L14`, `O3S1-cineta-esplosione-L5`: apri la finestra di classe al livello della fixture, poi a 5 e a 1. Tutte le linguette | Nessuna linguetta vuota o doppia a livello basso, nessun salto della finestra passando da una all'altra. Tornando al livello di partenza le scelte ci sono tutte | media |
| C21 | 1440 EN, 375 IT | `qf/QF-guerriero-L5` e `Q08-cinetista-body-of-air-L14`: seconda e terza azione d'attacco, da arma e da impulso | PAM −5 e PAM −10 in italiano, MAP −5 e MAP −10 in inglese, senza coprire il nome del Colpo a 375 | bassa |
| C22 | 1440 IT, 375 EN | `Q15-animista-forest-heart-L16`: lega Custode di Boschi e Giardini, Salva, attiva Cuore della Foresta. Stampa | Radici e Rampicanti 4d8 con «Portata 9 m» una volta sola nella carta e in stampa. EN Roots and Vines, Reach 30 ft | bassa |
| C23 | 1440 IT, 375 EN | SP/`seguiti-l3-fix/L3-fix.json` (L17): Incantesimi innati e da oggetti, poi stampa. Lancia Desiderio dalla lama, riposo lungo. Riponi la lama | Tre Paure distinte, ognuna 1/1. Desiderio 0/1 anche dopo il riposo, col comando per ricaricare la lama che lo riporta a 1/1. Riponendo la lama la riga sparisce. In stampa inglese nessun nome italiano. Senza SP: NP | media |
| C24 | 1440 EN, 375 IT | SP/`seguiti-l4/L4-magus.json`: Armi → Colpo Magico → Thunderstrike (grado 1, Mago), tira attacco e danno. Riapri il selettore. Poi spunta e togli solo la casella Carico. Senza SP: NP | Il tiro consuma la carica e uno slot della Dedizione di grado 1, e i due incantesimi di quel grado escono dal selettore. La sola casella Carico non spende slot. Dadi della Dedizione leggibili nella finestra, valore da misurare | media |

## Blocco 3. Contenuti personalizzati, nomi lunghi, piano, telefono (5195)

G5 = `qf/QF-guerriero-L5`.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| D1 | 1440 IT, 375 EN | Pacchetto personalizzato: Cool Dedication (archetipo, 2°) e Cool Move (archetipo, azione, 4°). Su G5 sceglili nei posti di classe. Azioni → Classe; 4 → 3 → 4. Esporta, elimina il PG, reimporta | Cool Move c'è al 4°, non al 3°, torna al 4°. Dopo il giro di file entrambi i talenti ci sono, senza doppioni | alta |
| D2 | 1440 IT, 375 IT | G5 → Equipaggiamento → aggiungi gratis una seconda Cotta di Maglia; Opzioni → nome «Seconda», Bonus CA −1. Riponi. Difesa → Equipaggia armatura → Cotta di Maglia → «Usa la tua copia». Ripeti con Bonus CA +1 | Con −1 viene indossata la Cotta senza malus, con +1 «Seconda». Sempre due copie e nessuna spesa. EN «Use owned copy» | alta |
| D3 | 375 IT, 1440 EN | `N259-guerriero-materiale-senza-grado-L8`: zaino, Colpi, Vendita, stampa. Poi `B-mago-custom-pack`, spada in QA-Lega. Poi Equipaggiamento → cerca «Sfera in Lega (Alta Qualità)» | «Spada d'Arme (Ferro Freddo di qualità bassa)» leggibile per intero in tutti e quattro i posti. Sfera: un risultato, «Sfera in Lega (di qualità alta)». Nome della spada in QA-Lega: da misurare, perché nel file è salvato come «(Grado alto)» | media |
| D4 | Tutte | Continua: Opzioni di un'arma, di un'armatura e di uno scudo con materiale. Cambia qualità e runa insieme, abbassa la runa | Selettore con «Qualità bassa», «Qualità standard», «Qualità alta» (EN «… grade»). Il costo segue sia il materiale sia la runa; abbassando la runa il materiale resta. A 375 «Compra» e «Salva» si raggiungono | alta |
| D5 | 375 IT, 375 EN | G5 con 100 mo (`mutate`): Equipaggiamento → Aggiungi → Fasciature dei Colpi Possenti → Compra. Opzioni → +1. Poi Vendita → Fasciature | Restano 65 mo. Finestre delle rune e della vendita usabili a 375. Ricavo a metà 17,5 mo (1 mp, 7 mo, 5 ma) | alta |
| D6 | 1440 IT, 375 EN | Pacchetto personalizzato → + Arma personalizzata, aperto anche dal catalogo di Armi di un PG. Due righe in Descrizione, Descrizione italiana e Attivazione; seleziona trascinando e rilascia fuori. Lo stesso con armatura e scudo dal loro catalogo | Il campo resta visibile sopra la barra dei pulsanti, la selezione si conserva, un clic su un comando mezzo coperto lo attiva una volta sola. Vedi anche che la finestra sotto non si chiuda | media |
| D7 | 1440 IT, 375 IT, 375 EN | Elenchi mai provati da tastiera: Divinità, Rituali, Incantesimi (`DC1-mago-chierico-L5`), Impulsi e Giunzioni (`O3S1-cineta-esplosione-L5`), Specializzazione (`BP2-mago-pergamene-L5`). Tab fino a una riga, Invio, Spazio | Invio e Spazio agiscono sulla riga a fuoco, una volta sola al rilascio; il fuoco si vede e non finisce dietro la finestra; Esc chiude solo l'ultima. A 375 un tocco basta | media |
| D8 | 1440 EN, 375 IT | +Bonus → Resistenza 5 → «Tutti i danni» / «All damage», creato **in inglese**. Ricarica, passa all'italiano, guarda Difesa e stampa, poi toglilo | Una sola voce da 5, nella lingua corrente. Tolta, sparisce anche dopo la ricarica | media |
| D9 | 1440 IT, 375 IT, 375 EN | `BP2-mago-pergamene-L5`, livello 1 → Scuola arcana: cerca «Proteiforme», «Magia Civica», «da Battaglia», «Mantidi Rosse». `D-evocatore-eidolon-L5` → Eidolon: cerca «Pianta». Accetta, chiudi, riapri | Scuola della Forma Protean, Scuola della Magia Civile, Scuola della Magia Bellica, Scuola di Magia della Mantide Rossa; Eidolon Vegetale. La scelta resta selezionata. Ultimo ritocco di L8 (`94ed4f6cb`), mai ricontrollato | media |
| D10 | Tutte | `BP2-…`: Difesa → Equipaggia scudo → Disco Affilato (Razor Disc) → Aggiungi gratis → Rimuovi dallo slot scudo → Equipaggiamento → aprilo | «Scudo da lancio 6 m» / «Shield-Throw 20 ft» uguale nel catalogo, in Difesa e in Equipaggiamento | media |
| D11 | 375 IT, 375 EN | Sfoglia e scheda: War Javelin, Longbow, Blunderbuss e Klar. Aprili nel catalogo di Armi e in Equipaggiamento | Lancio 9 m, Parabola 9 m, Dispersione 3 m, Integrato 1d6 T (versatile P). EN Thrown 30 ft, Volley 30 ft, Scatter 10 ft, Integrated 1d6 S (versatile P). I tratti vanno a capo a 375 | media |
| D12 | 1440 IT, 375 EN | SP/`seguiti-l3-fix/L3-fix.json`, Creazione: Animale da Compagnia del Pirata → Incantesimo, scegli Famiglio in Fase; Fossil Rider, cambia la vecchia scelta arcana; Greater Augmentation su Sintonia del Nucleo. 17 → 16 → 17 | Dieci opzioni per il Pirata, Famiglio in Fase «Una volta all'ora» 1/1. Le tre scelte si aprono, si confermano e si riaprono con la risposta. Caselle del Nucleo 4, 2, 4. Senza SP: NP | media |
| D13 | 375 IT, 375 EN | SP/`seguiti-l5-fix/lore.json` (Peso dell'Esperienza) e `gnome.json` (Sapienza Aggiuntiva): scrivi la materia dalla tastiera del telefono, conferma, riapri, scendi e risali. Poi Talenti | La materia resta. Nessun segnaposto fra graffe (`{item…}`). Garanzia su quella Sapienza, una volta sola in Talenti. Il campo resta visibile mentre si scrive | media |
| D14 | 375 IT, 1440 EN | SP/`seguiti-l5-fix/surki.json` e `pirate.json`: al 9° Grande Metamorfosi; al 4° Capacità 3 dell'Animale Domestico | «Cuneo da Scavo» e «Speroni di Ancoraggio» (EN «Digging Wedge», «Claw Spikes»). 16 opzioni in ordine alfabetico, da Accompagnatore a Volante (EN da Accompanist a Valet) | media |
| D15 | 375 IT, 375 EN | SP/`seguiti-l5/L5-weaver-prima.json` e `L5-witch-prima.json`: Talenti dopo la riapertura; Coro Politico dalla Dedizione del 2° | Tessitura per Specialty Crafting. Religione addestrata e Società no. Etichette intere a 375 | bassa |
| D16 | 1440 IT, 375 EN | SP/`seguiti-l2-fix/italiano.json` o G5 con un background personalizzato: classe Pilot con «Sailing Lore, Sapienza (Architettura)», background Keeper con «Lore: Mining, Sapienza: Architettura». Ricarica due volte, cambia lingua | Architettura, Miniere e Navigazione una volta ciascuna. EN Architecture, Mining, Sailing Lore. Nessuna doppia per lingua | media |
| D17 | 1440 IT, 375 IT | `D-strega-famiglio-L5`: da ognuna di queste finestre apri anche i dadi: regole varianti, aggiunta di un compagno, modifica del famiglio, aggiunta di una risorsa | Dove i dadi si aprono, stanno sopra e tengono il fuoco. Esc chiude solo i dadi, il secondo Esc la finestra. Se da una finestra non si aprono: NP | media |
| D18 | 1440 IT, 375 EN | SP/`seguiti-coda-fix/acqua.json`: sessione finta, Effetti situazionali → Offri agli alleati → Nubifragio. **Clicca davvero** Offri, poi Ritira. Con `potenza.json` +Bonus → Effetti → Resistenza Duratura | Grado iniziale 5, l'offerta compare fra le mie e poi sparisce. Resistenza Duratura di grado 5. Se la sessione finta non accetta l'offerta: NP | media |
| D19 | 1440 IT, 375 IT | SP/`seguiti-coda-fix/coda.json` o `cinque-avanzato.json`: stampa la pagina degli incantesimi di focalizzazione, anche in PDF | Scatto Atletico e Resistenza Duratura una volta ciascuno, col grado, nomi interi | bassa |
| D20 | 375 IT, 375 EN | SP/`seguiti-l1-fix2/L1-iniziativa.json`: spunta Acrobazia col tratto attacco; Altro → Iniziativa → «Altra abilità consentita dal GM» → Acrobazia; poi due prove di Acrobazia | L'iniziativa (−1) non consuma la spunta. La prima prova la usa (+1), la seconda no (−2). Pulsante e finestra dell'iniziativa interi a 375. Senza SP: `mutate`, valori da misurare | media |
| D21 | 1440 IT, 375 EN | `D-strega-famiglio-L5`, Patrono → Attendente Selvatico. Finestra di classe → Capacità del Famiglio | Famiglio dei Sensi Acuti «raggio di 18 m» / «60-foot range», scelta raggiungibile a 375 | bassa |
| D22 | 1440 IT, 375 EN | Editor di un oggetto personale: aggiungi un senso. Confronta con le opzioni situazionali e con Growing Eel Friend in Sfoglia → Talenti | «Fiuto» / «Scent» in ogni elenco. Growing Eel Friend «Fiuto e Robusto» / «Scent and Tough» | bassa |
| D23 | 375 IT, 375 EN | `QFA-21-psichico-spenti-L6`: finestra di classe, Azioni, Magia. In Sfoglia → Classi cerca «Psico» | Psichico / Psychic, linguette e testi interi. I vecchi nomi non compaiono | bassa |
| D24 | 375 IT, 1440 EN | `Q22j-lucertoloide-L5`: Talenti. Poi Equipaggiamento → aggiungi gratis e apri Flagello di Slithermaw (Eroico) e Giusarma Sinuosa di Sorshen | Controllo del Respiro una volta. Nelle descrizioni «di qualità alta», non più «di grado alto»: le scritte viste nella revisione di L9 sono state cambiate dopo da U1. In EN «high-grade» | bassa |

## Blocco 4. Con login (GM 5181, giocatore 5182)

Solo account di prova, mai dati veri. Le fixture vanno seminate con un **id nuovo** (`mutate: c => { c.id = 'qa29-…'; }`). I tiri arrivano al registro solo quando il dado atterra: aspettare almeno 15 s. Se il ramo cambia le regole di Firestore, il coordinatore le pubblica prima.

| # | Dove | Passi | Atteso | Gravità |
|---|---|---|---|---|
| E1 | Giocatore 1440 IT, GM 375 IT | Due finestre dello stesso PG nello stesso tavolo. Il GM manda 4 mr. Subito dopo + su un oggetto nell'altra finestra. Poi una seconda quota | Ogni quota arriva una volta sola, l'oggetto conserva il +. Nessun avviso di conflitto per il solo dono | bloccante |
| E2 | 1440 IT, 375 EN | `Q18-ranger-gittata-L8`: vendita in Cassa comune con un compagno vero. Vendi quasi insieme da due finestre. Poi con la rete interrotta, rimetti la rete, Riprova | Un solo oggetto tolto, le quote una volta sola e la somma pari al ricavo. L'altra finestra dice che una vendita è in corso | bloccante |
| E3 | 1440 IT, 375 IT | Come E2, ma il compagno esce prima di Vendi. Poi cambia tavolo a lista piena | Conferma col nome di chi è uscito («Chi ha lasciato la sessione o si è disconnesso non riceverà una quota…»); Annulla conserva la lista. Al cambio di tavolo «La sessione è cambiata. Scegli di nuovo come dividere il ricavato.» | alta |
| E4 | 1440 IT | Il PG riceve un dono. Esporta e reimporta il file come copia, poi Duplica. Rientra con la copia e lascia arrivare gli altri doni | Il dono già ricevuto non si accredita una seconda volta sulla copia. Un dono nuovo sì | alta |
| E5 | GM 1440 IT, giocatore 375 IT | Ingresso con la rete lenta; il GM rimuove il giocatore mentre l'ingresso è in corso, poi lo reinvita. Ripeti entrando con un secondo PG | Mai un membro che ricompare da solo dopo la rimozione. «Ingresso nella sessione non riuscito.» una volta. Al rientro col secondo PG il tavolo mostra solo quel nome, iniziativa 0 | alta |
| E6 | GM 1440 IT, giocatore 375 IT | Agguato con due copie e nota «di guardia», Avvia nella sessione | Il GM legge la nota in Commento sulle copie giuste. Il giocatore non la vede | alta |
| E7 | GM 1440 IT, 375 IT | Senza rete aggiungi un mostro a 13 e portalo a 12. Cambia account in un'altra scheda, torna, rimetti la rete | Una sola riga a 12. L'avviso «Hai modifiche in attesa per il tavolo CODICE…» lo vede solo chi ha fatto le modifiche | alta |
| E8 | Giocatore 1440 IT, GM 1440 IT | Il PG tira l'iniziativa, si rinomina, si disconnette e rientra. Il GM usa Pulisci tiri | La riga ha il nome nuovo e il totale di prima | media |
| E9 | 1440 IT, 375 EN | Menu → Condividi link con login (link corto) di un PG con background personalizzato che dà Robustezza. Apri in un altro profilo → Importa come copia. Cambia background nella copia | Codice QR leggibile. La copia ha una sola Robustezza, che sparisce col background. L'originale non cambia | alta |
| E10 | 1440 IT | Due browser con lo stesso account: compagno aggiunto in uno, nota cambiata nell'altro, aspettando la sincronizzazione. Poi elimina il PG in uno dei due | Le due modifiche convivono e i doni già presi non si ripetono. Il PG eliminato non torna. Il caso «stesso dato cambiato da entrambi» segue la data più recente: da misurare | alta |
| E11 | Giocatore 375 IT | `/join` con il codice di un tavolo appena eliminato, poi riprova con un altro PG | «Non c'è nessuna sessione con questo codice.» Nessun ingresso | media |
| E12 | GM 1440 IT, giocatore 375 IT | Il turno passa mentre il giocatore ha due finestre aperte, con Spaventato 2 e un'offerta ricevuta da un compagno che la ritira | Spaventato 1 (non 0), offerta sparita, nessun avviso di conflitto | alta |

## I punti da non perdere

| Richiesta | Righe |
|---|---|
| Due finestre dello stesso personaggio | A1-A9, E1, E2, E10, E12 |
| Doni e vendita fra giocatori | A7, A18, E1-E4 |
| Impostazioni con le caselle dell'archivio | A15; schermata non trovata, «Punti dubbi» 2 |
| Stampa con attività passive | C16, C11; stampa in generale C3, C10, C15, C17, C22, C23, D19 |
| Nomi lunghi nuovi a 375 | D3, D4 («di qualità alta»), C2, C3 (Posizione della Fusione) |
| Animista di 16 e 19 | C6 (19 e 20), C7 (16), C22 (16) |
| Compagni | A1, A3, A4, A10-A12, A19 |
| Contenuti personalizzati | D1, D2, D6, D8, D16, A11, A12, E9 |
| Italiano e inglese | «Tutte»: A10, C1, C6, D4, D10; quasi ogni altra riga alterna le due lingue |

## Righe tolte

**Già provate nel browser da un revisore, sullo stesso commit o su uno successivo**

| Lotto | Tolto | Motivo |
|---|---|---|
| S1 | Trenta aperture e chiusure dei dadi, d4 nella tela | Provate dal revisore dopo il correttivo |
| S1 | Elenchi di Stirpe, Lignaggio, Background, Classe, talenti, Armi, Equipaggiamento da tastiera | Provati a 1440 e 375; restano gli altri elenchi (D7) |
| S1 | Editor annidati del pacchetto, secondo Invio, tattiche, creazione del famiglio, preimpostati | Provati |
| S1 | Nomi delle abilità a 375 e 320, stampa di pagina 3 | Misurati, nessun taglio |
| S2 | Home e avvisi alle varie finestre, riga del tracciato a 44 px, nome lungo con numero di copia | Misurati in IT e EN |
| S2 | Scarico delle copie illeggibili, conferma della bozza coi collegamenti | Provati; restano ricarica (A14) e memoria piena (A15) |
| L1 | Morente 5 e Ferito 4 in stampa, etichette delle spunte d'armatura | Visti in IT e EN |
| L2 | Link e copia con Keeper, Accolito, 63 PF | Provati; resta il link corto con login (E9) |
| L2 | Massimi degli editor (Forza 7, volte 20), Fasciature a 1440 | Provati; resta il telefono (D5) |
| L3 | Tre Paure, Globo e Lama in italiano | Provati; restano inglese e stampa (C23) |
| L4 | Petto del Gorilla, Gru, Bardo «Sostituisci», Doppio Colpo del Magus | Provati in più viste |
| L5 | Caselle del piano in IT e EN | Provate; restano le righe D13-D15 |
| L6 | Stratagemma Certo coi dadi, Cenotafio, Turbine a fine incontro, icone dell'Esemplare, tutti in italiano | Provati; resta l'inglese (C12, C14) |
| L6 | Finestre delle 29 classi al 20° | 174 misure senza salti; restano i livelli bassi (C20) |
| L7 | Conferma per chi è uscito, sessione cambiata, vendita sospesa, avviso del dono, con la rete finta | Visti in IT e EN alle due larghezze; restano col tavolo vero (E1-E3) |
| L7.10 | Turno e PF insieme (15 su 15), Corsaletto a 19 mo, eliminazione, doni da 4 mr, a 1440 in italiano | Provati in due schede vere; restano 375, inglese e i casi non fatti (A1-A6) |
| L8 | Sfoglia, ricerche coi nomi di prima e Klar a 1440 | Visti; resta il telefono (D11) |
| L9 | Le cinque armi e i dieci casi | 40 verifiche dell'autore più il revisore; restano in D24 due descrizioni che U1 ha cambiato dopo |
| Coda | Domini, sei finestre, Spazio sul Lignaggio, nome, formula e progetto | Provati nell'app alle quattro combinazioni |
| Monaco | Compagni con Portata e Lancio nella carta e in stampa | Visti; restano finestra della classe e inglese a 375 (A11) |
| U1 | Fenice, orso da 50 round, Affondo 4,5 e 6 m, Seguire una Pista a schermo | Visti su `6f5305f4b`, il correttivo non li tocca |

**Superate da un correttivo**

| Tolto | Motivo |
|---|---|
| S2, ricette di ingresso del lotto iniziale e del primo correttivo | Sostituite dall'ultimo correttivo B1323; riunite in E5 |
| L1, scheda unica del primo correttivo per le spunte d'armatura | Sostituita dalle schede del secondo correttivo (D20) |
| L2.7, ricetta del link «non eseguita» | Eseguita poi dal revisore |
| L5, tabella iniziale di Peso dell'Esperienza e Sapienza Aggiuntiva | Sostituita da `lore.json` e `gnome.json` |
| L7.10, avviso atteso per PF e turno insieme | Il ritocco li fa convivere senza avviso |
| Coda, Fede Frammentata coi soli quattro domini di partenza | Sostituita dalle schede del correttivo |
| U1, linguetta Forma con Avatar | Era il difetto B1569; l'atteso nuovo è in C6 |
| U2, Gru e Tigre con entrambi i Colpi | Con B1572 resta solo Ala della Gru (C2) |

**Solo un numero o un dato già fissato da una prova**

L1.1-L1.4, L1.9, L1.11, N2 (PF, focalizzazione, capacità del famiglio, Studious Capacity) · L2.1-L2.3 e L2.6 (livello e quantità importati, contenitori, armatura persa) · L2.11 e L2.12 (Pugnale Spettrale, Archaeologist) · L3.2, L3.6, L3.7, L3.9-L3.11 · L4.4-L4.6, L4.8, L4.9, L4.11, L4.12 · L5.4, L5.6-L5.10, L5.13, L5.14, D1 di L5 · L6.3-L6.5, L6.7, L6.8, L6.10, L6.12, P1, P2 · B1541 oltre la prima quota e B1542 (30 impronte e 32 ricevute) · B1549 · B1353 e B1354 · Tengu Dente di Cane (B1469) · formule di danno scritte a mano dal GM (S2, punti 4 e 9).

**Fuse Stance**: tolte la prova con Iniziato alle Ombre Aggrappate (stesso percorso dei Venti Selvaggi, C5), Gorilla e Tenace, le dieci carte confrontate una per una e la fine dell'incontro. Sono in `fuseStance.test.ts`.

## Punti dubbi

1. **Fuse Stance non è nella base.** C1-C5 valgono dopo l'unione di `df9d7ec4d`. Il suo correttivo non è mai stato visto nel browser.
2. **«Impostazioni con le caselle dell'archivio» non trovate.** Nei testi, nelle pagine e nei componenti della base non c'è una schermata Impostazioni, né caselle che riguardino l'archivio. A15 copre la cosa più vicina: le copie illeggibili e l'avviso di memoria piena. Se si intendeva altro, serve il nome della schermata o il ramo.
3. **Gare fra finestre.** A1-A5 e A7 dipendono da una sonda che ritardi l'evento `storage`. A mano si vede solo l'ordine normale, già coperto da A8.
4. **Fixture fuori dal repo.** C17, C18, C23, C24, D12-D16, D18-D20 usano schede di `SP/qa-codex`. C23, C24, D12-D15, D18 e D19 non hanno una variante dal repo.
5. **Correttivi mai ricontrollati da un revisore**: `94ed4f6cb` (D9, D10) e `a3da240b2` (C13).
6. **Forma accesa e apparizione cambiata** (C7): nessun report dice se la forma debba spegnersi da sola.
7. **«(Grado alto)» salvato in `B-mago-custom-pack`** (D3): il nome è nel file, quindi può restare quello vecchio. Se resta, decidere se conta come difetto.
8. **Stesso dato cambiato da due dispositivi** (E10): i report coprono due finestre dello stesso browser, non due dispositivi.
9. **Pulsanti delle conferme native** del browser: seguono la lingua del browser, non quella dell'app. Non sono un KO.

## Come ho controllato gli attesi

- Letti per intero i report dei lotti e le note dei revisori; da lì vengono numeri e nomi.
- Confrontati con `src/i18n/it.ts` e `en.ts` della base gli avvisi fra virgolette di conflitto, eliminazione, vendita, tavolo, compagni, qualità; con `df9d7ec4d` quelli della Fusione.
- Controllata l'esistenza delle fixture del repo citate. Livelli, PF e talenti di partenza letti solo per quelle di due finestre, compagni, Monaco e Animista.
- Verificato con git che i correttivi elencati siano nella base e che `df9d7ec4d` non lo sia.
- **Non fatto**: nessun browser aperto, nessuna sonda lanciata, nessun test eseguito. Le ricette con `mutate` non sono state provate.
