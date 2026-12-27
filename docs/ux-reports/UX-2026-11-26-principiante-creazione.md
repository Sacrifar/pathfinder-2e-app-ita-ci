# Test primo utente — principiante — creazione del personaggio (Oracolo 1→3) — 2026-11-26

**Obiettivo provato:** creare da zero il proprio personaggio (Oracolo umano, Umano Versatile, background Accolito, mistero Cosmo), livello 1, poi salire a 3, poi usarlo al tavolo (tiro, PF, condizione, incantesimo, riposo) capendo dove l'app mette ciò che si è scelto.
**Profilo:** principiante (poche sessioni di PF2e, scheda di carta, mai aperta l'app). Non letti sorgenti né docs: solo ciò che vede un utente.
**Viewport:** desktop del browser integrato (1024×768 emulato, screenshot a 800×600).
**Build testata:** sito online https://pathfinder2e-ita.web.app (deploy #292), senza login, solo dati locali del browser. Base del branch del report: `origin/lavoro/migliorie-6` (6514991d5).
**Nota:** nel `localStorage` del pannello c'era già un altro personaggio («Elric», Mago liv. 5), non mio: non toccato.

## Esito in breve
Riuscito: ho una scheda giocabile di livello 3 (PF 41, CA 18, tiro, PF, condizione, incantesimo e riposo lungo funzionano, la scheda sopravvive alla ricarica e al cambio lingua). Ma ho dovuto indovinare l'ordine dei passi, ho scoperto per caso che le armature «indossate» non contano per la CA, e il contatore «scelte da fare» sparisce con incantesimi ancora vuoti. Il livello 1 completo ha richiesto molti passi (una trentina di clic solo per capire dove si sceglie cosa).

## Problemi (ordinati per gravità)

### UX-01 — grave — «Indossato» nell'inventario non mette l'armatura nella Difesa (la CA non cambia)
- **Dove/passi:** Equipaggiamento → «+ Aggiungi equip.» → Armatura → «Armatura di Cuoio» → «Compra (2 mo)». L'oggetto va in «Pronto». Cliccandolo si apre un modale con «Posizione: Pronto/Indossato»: scelgo «Indossato». Poi tab Difesa.
- **Atteso:** armatura indossata, CA 15 → 16.
- **Osservato:** CA resta 15; la Difesa dice «ARMATURA — Equipaggia armatura» (vuota). Il pulsante «Equipaggia armatura» riapre il **catalogo** (non l'inventario), con «Compra (2 mo)» e «Aggiungi gratis». Per ottenere la CA 16 ho dovuto usare «Aggiungi gratis» sul catalogo: ora ho due armature nell'inventario (una comprata, una gratis) e un nuovo utente non sa quale sia «quella buona».
- **Perché ci si perde:** due parole diverse («Indossato» e «Equipaggia») per due posti diversi; nessun avviso né collegamento tra i due; il tavolo di carta non ha questa distinzione. Il rischio è giocare con la CA sbagliata senza accorgersene.
- **Suggerimento:** «Indossato» nell'inventario dovrebbe equipaggiare nella Difesa (o il modale dire chiaramente «per usarla nella CA equipaggiala in Difesa» con un pulsante); «Equipaggia armatura» dovrebbe proporre prima gli oggetti già posseduti.

### UX-02 — grave — Il contatore «scelte da fare» non conta gli incantesimi: la scheda sembra completa ma non lo è
- **Dove/passi:** Oracolo, dopo aver riempito tutte le righe del piano il contatore («⚠ N scelte da fare») sparisce. Tab Incantesimi: restano slot «Non selezionato» (2 trucchetti e 1 incantesimo di rango 1 al liv. 1; a liv. 3 anche 2 slot di rango 2) e «Incantesimi distintivi» è una riga senza indicatori.
- **Atteso:** un avviso finché il repertorio è incompleto (il testo di «Repertorio di Incantesimi» dice «impari due incantesimi di 1° rango e cinque trucchetti»).
- **Osservato:** nessun segnale; il contatore resta a 5 dopo aver riempito 3 trucchetti e 1 incantesimo; a livello 2 il talento «Espansione dei Trucchetti» non dice che ora servono altri 2 trucchetti.
- **Perché ci si perde:** per un principiante «0 scelte da fare» vuol dire «ho finito»; il repertorio resta mezzo vuoto e nessuno glielo dice.
- **Suggerimento:** contare nel «da fare» anche gli slot di repertorio vuoti (o un secondo avviso nella tab Incantesimi) e cliccando sulla riga del piano portare alla tab giusta.

### UX-03 — grave — Nuove scelte compaiono in silenzio, il contatore sale e scende e il piano si sposta
- **Dove/passi:** tre casi: (a) scelto il retaggio «Umano Versatile» compare una riga nuova «Talento di retaggio»; (b) negli «Aumenti di caratteristica» ho alzato INT a 12 → **senza alcun avviso** sono riapparsi «Addestramento abilità (1)» (riaperto) e «Lingue 2»; (c) talento di stirpe «Ambizione Naturale» → compare un sottoslot «Talento di classe». I casi (a) e (c) sono ben evidenziati in giallo con «⚠ Scelta richiesta» (bene), il (b) no.
- **Osservato:** il contatore passa 7→6→5→4→6→5 (sale dopo la scelta della classe), poi 4, 3, 2, 1, e a un certo punto sparisce; dopo l'ultimo clic su un'azione il piano si è fatto scorrere da solo (animazione) e il clic successivo è caduto su un'altra riga (aperto «Talento generale — Livello 3» invece del talento di classe di livello 2).
- **Perché ci si perde:** si sente di aver «sbagliato» perché una cosa già fatta torna da fare; non si sa se è un errore o una regola.
- **Suggerimento:** quando una scelta crea una nuova scelta, dirlo (toast: «Hai una nuova scelta: Lingue 2»); non spostare il piano da solo subito dopo un clic.

### UX-04 — fastidio — «Crea personaggio» apre una scheda vuota senza dire cosa fare e in che ordine
- **Dove/passi:** Home → «Crea personaggio» → si arriva direttamente a `/sheet/<id>`: «Avventuriero sconosciuto — NESSUNA CLASSE», 10 in tutto, e un piano di 20 livelli subito aperto. L'unico indizio è «⚠ 7 scelte da fare».
- **Perché ci si perde:** non c'è un primo passo suggerito (stirpe? classe?) né spiegazione che il piano a sinistra va riempito dall'alto. Chi ha sempre usato la carta cerca un wizard o «Nuovo personaggio → Nome».
- **Suggerimento:** evidenziare la prima riga («Comincia da qui: Stirpe») e rimandare la cosa a 1 riga; chiedere il nome all'inizio (ora lo si cambia solo cliccando la matita accanto al titolo).

### UX-05 — fastidio — Righe informative nel piano che sembrano scelte
- **Dove:** Piano → Livello 1 dopo la classe: «Incantesimi dell'Oracolo», «Mistero» (**doppione** dello slot «Mistero — Scelta» appena sopra), «Maledizione Oracolare», «Incantesimi di Rivelazione», «Repertorio di Incantesimi»; per i livelli successivi anche «Risolutezza Misteriosa», «Incantatore Esperto»…
- **Osservato:** cliccandole si apre solo un testo (quello del privilegio). «Repertorio di Incantesimi» spiega le regole ma non dice **dove** si scelgono i 5 trucchetti e i 2 incantesimi (è nella tab Incantesimi, non qui).
- **Suggerimento:** distinguere visivamente «privilegi» (solo lettura) dalle «scelte» e, dove c'è una scelta collegata, mettere un link «Scegli ora».

### UX-06 — fastidio — Testi dell'app scritti con il gergo dell'app, non del gioco
- «Scegli le opzioni concesse negli slot figli del piano del personaggio.» (retaggio Umano Versatile, background Accolito): «slot figli» non significa niente per un giocatore.
- «Abilità da fonti sovrapposte: +1», «Bonus INT» nel modale Addestramento abilità: non spiegano perché ho 4 slot (3 di classe + 1) né perché Natura e Religione sono grigie.
- Tab «Dediz. 188» e «Archetipi di classe 13» nei selettori di talento; badge «Legacy» (anche come casella «Nascondi talenti Legacy»); «Sottosistema duelli».
- Menu: «Custom: incrementi / slot», «Pacchetto personalizzato» (anche nella Home), «Sessione remota GM».
- **Suggerimento:** una riga di spiegazione sotto ogni voce del menu e tooltip ai badge.

### UX-07 — fastidio — Modali di scelta incoerenti tra loro
- Stesso gesto, pulsanti diversi: «Seleziona» (stirpe, retaggio, classe, background, talenti), «Accetta» (mistero, Ambizione Naturale, abilità Accolito), «Applica» (abilità, aumenti), «Conferma» (lingue), «Impara incantesimo» (repertorio).
- Due selettori diversi per un talento di classe: quello normale (filtri, Liv., tratti, icone) e quello di «Ambizione Naturale» (lista nuda a sinistra e testo a destra).
- Nello slot «Accolito — Abilità a tua scelta» scegliendo «Atletica» il titolo del dettaglio diventa «ATLETICA» ma il testo è sempre quello dell'intero Accolito: non spiega cosa sto scegliendo.
- Sottoslot «Addestramento nelle Abilità» e «Acume Astuto — Scelta» usano un menu a tendina nel piano (non un modale) e il titolo va a capo a metà parola («ADDESTRAMENT O»).
- **Suggerimento:** un solo schema di pulsanti e di dettaglio.

### UX-08 — fastidio — Liste non in ordine alfabetico in italiano
- Stirpe («Anadi, Androide, Athamaru, Automa, Animale Risvegliato, Azarketi»), background («Vendicatore di Abadar, Carrettiere Abile, Predicatore di Absalom Street…»), mistero («Antenati, Ceneri, Battaglia, Morbo, Ossa, Cosmo…»), incantesimi («Raggio Ammonitore, Bolla d'Aria, Allarme, Flagello…», trucchetti «Polvere Antica, Approssimare, Megafono, Stordimento…»): è l'ordine dei nomi inglesi. Cercare a scorrimento è lento; la ricerca per testo funziona.
- Anche le liste lingue sono alfabetiche in italiano ma «Celestiale» / «Cele» danno «Nessuna lingua corrisponde alla ricerca» (nome diverso nell'app? non so quale).

### UX-09 — fastidio — Browser incantesimi/equipaggiamento: filtri che non seguono lo slot
- Cliccando uno slot di **trucchetto** la finestra si apre sul filtro rango «1» (devi premere «C»); il testo cercato la volta prima resta (ho ottenuto «GuidaScudo» scrivendo due ricerche di fila); i puntini colorati delle tradizioni non hanno legenda.
- Il browser equipaggiamento si apre su «Equipaggiamento» con oggetti di livello 7–13 non ordinati; i pulsanti «Compra (2 mo)» / «Aggiungi gratis» stanno in fondo al pannello del dettaglio, visibili solo dopo scroll.
- I titoli «Browser incantesimi», «Browser equipaggiamento» e «Scegli il Background» usano parole inglesi.

### UX-10 — fastidio — Il layout salta mentre si lavora
- Il pannello «Effetti situazionali» compare quando scelgo il background (Allievo del Canone) e spinge in basso la scheda e le tab; i pulsanti «Riposo / +Condiz. / +Bonus» stanno a y≈157 e dopo certe azioni a y≈113 (un mio clic su «+Condiz.» ha applicato per errore «Affaticato», la CA è scesa a 17 e l'ho tolto con la X).
- Quando cerco nei modali la lista si accorcia e il modale si rimpicciolisce, lasciando il clic successivo nel vuoto.

### UX-11 — fastidio — Due tab della scheda risultano attive insieme
- Dopo aver usato un oggetto dall'Equipaggiamento o una modifica dalla Difesa restano rosse sia «Equipaggiamento» sia la tab davvero attiva («Incantesimi» o «Difesa»).

### UX-12 — fastidio — Aumenti di caratteristica: cose già fatte che sembrano da fare
- La riga «Classe 1/1» ha già CAR assegnato (e le altre caratteristiche grigie): un nuovo utente non capisce che la classe ha già scelto per lui. CAR compare 12 (+1) nell'intestazione prima di aver toccato nulla.
- «Regole opzionali — Difetti volontari» ha bottoni rossi simili a errori; «Liberi 0/4» non dice che il quarto aumento libero va fatto nello stesso modale.

### UX-13 — fastidio — Due righe di lingue nel piano
- «Lingue conosciute 1/2 · automaticamente: Comune» (solo informativa) e, più sotto, «Lingue 1 / Lingue 2» (le scelte). Dopo l'aumento di INT è diventato «2/3» e «3/3».

### UX-14 — cosmetico
- «Del» maiuscolo nei nomi («Simbolo Del Pellegrino», «Allievo Del Canone» nel selettore).
- Nel piano le righe scelte sono grigie/corsive (Robustezza, Accolito) e altre bianche/grassetto (Stirpe, Retaggio): sembra che alcune non siano confermate.
- Il testo «Seleziona un'opzione per leggerne la descrizione» è tagliato in fondo al modale di Ambizione Naturale.
- 15 mo diventano «1 MP + 3 MO» dopo aver speso 2 mo (cambio automatico in platino senza avviso).

### UX-15 — da verificare (possibile bug) — PF scesi di 5 senza un clic mio sui pulsanti
- Dopo il tiro di Diplomazia chiuso con la X e un clic sulla barra PF, i PF sono passati da 41/41 a 36/41 (poi −10 volutamente → 26, +riposo → 32). Non so quale clic abbia tolto 5 PF; potrebbe essere stato il mio clic cieco su un modale in animazione. Non riprodotto.

### UX-16 — da verificare — Penalità prova dell'armatura di cuoio diversa tra catalogo e scheda
- Catalogo: «Pen. prova −1»; scheda Difesa dopo l'equipaggiamento: «Penalità 0». Dalle regole dell'armatura di cuoio ricordo 0, quindi il catalogo potrebbe essere sbagliato (non verificato sul manuale).

## Cosa non è chiaro
- Cosa sono le icone azione (◇ ▶ ↩) nei selettori talenti e incantesimi (nessuna legenda); il badge «Regole» in oro nel dettaglio dei talenti; il badge «Legacy».
- «Carica personaggio» nella Home apre «I miei personaggi» (la lista dei salvati) e non un file: per un nuovo utente suona come «importa».
- «Pacchetto personalizzato», «Entra nella sessione», «Pannello GM» nella Home: nessuna spiegazione.
- Descrizione del mistero Cosmo: «Hai la Maledizione del Richiamo del Cielo» senza dire cosa sia né quali incantesimi/abilità dà (il piano poi mostra «Maledizione Oracolare» e «Incantesimi di Rivelazione» senza collegarli).
- Perché «Colori Stordenti» e «Luce» c'erano già prima di sceglierli (probabilmente dal mistero, ma non lo dice).
- Nel piano «Talento di retaggio» (Robustezza) e «Talento di stirpe» (Ambizione Naturale) sono due righe diverse: i nomi suonano uguali.

## Cosa ha funzionato bene
- I sottoslot gialli «⚠ Scelta richiesta» (Mistero, Ambizione Naturale) sono ben visibili e portano direttamente alla scelta.
- Gli Aumenti di caratteristica mostrano in alto il risultato in diretta; il modale Aumento abilità («Max livello a 3: Esperto», freccia Addestrato → Esperto) è chiarissimo.
- Il riposo lungo mostra prima cosa verrà ripristinato («PF 26 → 32/41; slot incantesimo; Punti Focalizzazione 1/1»); la Gestione PF è semplice (±5/±10, personalizzati, temporanei).
- Lanciare un incantesimo dà un avviso («Rango 1: 3 slot rimasti»); le condizioni (Affaticato) cambiano CA e tiri salvezza da sole, si tolgono con una X.
- Il personaggio resta dopo la ricarica; il cambio IT/EN funziona (nomi talento coerenti); nessun errore in console; HP, CA e abilità calcolati correttamente a livello 1, 2 e 3 (PF 19/30/41, CA 15→18, CD di classe 15→17).
- La scheda mostra la CD di classe e il tiro di Diplomazia con il totale scomposto.

## Non verificato
- Telefono (375×812), finestra stretta, GM/sessione, esportazione JSON, importazione.
- Strega e altre classi; livelli oltre il 3; attacchi con armi; incantesimi di focalizzazione e Maledizione Oracolare in uso; quasi tutta la tab Azioni/Risorse/Note.
- Riempimento di tutti gli slot di repertorio (ne ho riempiti 3 trucchetti + 1 incantesimo, gli altri restano vuoti apposta per UX-02).
- Cause di UX-15 e correttezza di UX-16 (serve riprodurre/verificare sul manuale).
- Cosa succede cambiando classe/stirpe dopo aver scelto (non provato il «cambio di idea» a metà).
