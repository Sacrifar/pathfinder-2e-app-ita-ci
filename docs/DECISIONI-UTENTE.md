# Decisioni dell'utente sul design dell'app

Comportamenti voluti e regole di design decise dall'utente. Valgono per tutti: brief, revisioni, QA e correzioni.
- Non si segnalano come bug.
- Non si assegnano correzioni che li cambiano.

Per cambiarne uno serve l'utente. Fino al 2026-12-20 stavano solo nella memoria del coordinatore; i nomi italiani approvati sono in [GLOSSARIO-IT.md](GLOSSARIO-IT.md).

## Quando un errore blocca unione e deploy
- **Soglia** (2026-12-29). Bloccano solo gli errori gravi e medi che possono capitare giocando. Vale anche per le perdite di dati, comprese quelle con la rete che cade o con due dispositivi aperti insieme; non bloccano le coincidenze estreme, come lo stesso campo cambiato nello stesso millisecondo. I minori, i rarissimi e le coincidenze estreme vanno in [report/seguiti-in-attesa.md](report/seguiti-in-attesa.md) e si correggono a gruppi. Massimo due ritocchi per lotto: al terzo si semplifica o si toglie la parte nuova.

## Effetti situazionali e al tavolo
- **Un effetto situazionale deve funzionare davvero** (2026-10-24). Rientrano, per esempio:
  - ira, posizione, forma, condizione;
  - «contro X», «mentre voli».

  Il giocatore deve poterlo accendere: con un interruttore che cambia i numeri della scheda, oppure con un modificatore opzionale sul tiro quando dipende dal bersaglio. Una riga di solo testo «situazionale» non basta. La regola è anche in AGENTS.md.
- **Nel pannello situazionale solo voci che lì si attivano e non stanno altrove** (2026-11-13). Niente righe informative, rimandi («si attiva dalla carta dell'arma») o duplicati di una spunta che vive altrove. Per ogni riga ci si chiede: «qui si attiva? esiste già altrove?».
- **Effetti che dipendono dal bersaglio o dal contesto** (2026-11-12, «non è un videogame»). Restano testo, o al massimo una spunta da accendere a mano: per esempio critici con tiro salvezza, danno solo contro i non morti, inneschi e reazioni, prove secche. Sono meccaniche solo le statistiche sempre vere: Durezza, PF, SR, prezzo, resistenze e bonus fissi.
- **Aure ed effetti continui** (2026-12-01).
  - Un effetto continuo per regola (Aura del Campione, Stendardo del Comandante, Eternal Blessing) parte acceso, con un interruttore per spegnerlo.
  - Un effetto che costa un'azione nel turno parte spento.
  - Se serve un'azione, si verifica sul manuale.
- **Forme di battaglia in una scheda a parte** (2026-11-16): Forma Animale, Forma d'Insetto e simili. Mostrano CA, attacchi, danni, Velocità, sensi e PF temporanei della forma, senza mai toccare le statistiche del PG nel ricalcolo.

## Dadi e critici
- **Tasto «Triplo (×3)»** (2026-11-21). Il gruppo usa le carte opzionali dei colpi critici, e alcune triplicano il danno. Accanto a ogni «Critico» di un tiro per colpire c'è «Triplo» e segue la stessa strada del critico:
  - letale e fatale;
  - effetti solo sul critico;
  - persistente moltiplicato;
  - schizzo mai moltiplicato.

  Non va sui «critici» dei tiri salvezza (soffi, esplosioni, impulsi a TS): decisione del coordinatore.

## Monete
- **Cambio automatico** (2026-11-20). Se si spende più di una moneta di quanta se ne ha, l'app cambia da sola dalle monete più grandi, partendo dalla più piccola fra quelle più grandi. Avvisa senza cambiare nulla solo se il totale non basta. Vale per ogni spesa: equipaggiamento, negozio, doni del GM.

## Comportamenti voluti
- **Fabbricazione** (coordinatore 2026-12-26). Si versa metà prezzo all'inizio. Per finire si paga il saldo o si aggiungono giorni di lavoro. Annullare rimborsa quanto versato solo prima di iniziare a lavorare. I vecchi progetti proseguono senza addebiti.
- **Riposo lungo** (coordinatore 2026-12-26). Compagni animali e famigli recuperano PF anche partendo da 0. Il riepilogo mostra il recupero. Finiscono anche le posizioni, la Panache e gli altri stati di scontro, come a fine incontro.
- **Fine incontro** (coordinatore 2026-12-26). Le risorse «Per incontro» tornano piene anche quando il GM svuota l'iniziativa. Lo svuotamento vale solo per le schede aperte in quel momento. Bloodline Conduit non si ricarica perché si usa una volta al minuto. I bonus usati nello scontro finiscono se la durata di partenza era al massimo un minuto. Finiscono tutte le posizioni, di classe e di archetipo, e la Panache. Il pulsante «Fine incontro» e lo svuotamento del GM fanno la stessa cosa.
- **Libro del Cultore dell'Esoterismo del Bardo** (2026-12-25). Entra automaticamente tutto il repertorio del Bardo, dalle scelte di 1° livello e successive all'incantesimo della musa e a quelli che i talenti aggiungono al repertorio. Queste voci seguono la scelta, la musa, il talento e il livello. Dal libro si aggiungono e si tolgono solo gli incantesimi appresi durante il gioco, senza modificare il repertorio. Gli innati, i focalizzati e quelli lanciati da oggetti non entrano automaticamente. Durante i preparativi giornalieri si sceglie un incantesimo del libro. Se è già nel repertorio diventa distintivo per quel giorno, altrimenti si può lanciare solo al suo grado fino ai prossimi preparativi. Con Supremo Eclettismo attivo, tutti gli incantesimi del repertorio sono distintivi e anche quello preso in prestito dal libro si può lanciare a tutti i gradi disponibili a partire dal suo. La preparazione non aggiunge una copia al libro.
- **Scheda da tavolo** (2026-11-18).
  - Niente «colpito/mancato» se la CA del bersaglio non è inserita: la sa il GM.
  - Dopo una ricarica la scheda riparte da Creazione.
  - Il gergo delle regole base va bene.
  - L'oro iniziale è fisso a 15 mo anche ad alto livello.
  - Nei giudizi sull'esperienza d'uso conta l'uso al tavolo più della guida di creazione.
- **Cineticista**: «Esplosione Elementale» compare due volte tra le azioni base, da 1 e da 2 azioni. È voluto.
- **Requisiti di incantesimo dei talenti** (2026-12-23). «Saper lanciare X» non dipende da ciò che è preparato o scelto oggi: chi prepara lo soddisfa con il libro o la lista che può preparare. Per l'Animista contano tutte le apparizioni a cui può sintonizzarsi, non solo quelle attive. Gli incantesimi lanciabili oggi restano quelli delle apparizioni attive.
- **Variante «Competenza senza livello»** (2026-12-23). Si corregge adesso, insieme ai difetti dell'app: non aspetta la fase delle altre varianti (Doppia Classe e Archetipo Gratuito restano dopo). Chi non è addestrato resta a 0: il -2 consigliato dal GM Core non si applica. I talenti e gli oggetti che danno a chi non è addestrato un bonus di competenza pari al livello (Untrained Improvisation e simili) danno 0: la variante toglie il livello dal bonus di competenza (GM Core p. 85; nessun testo ufficiale prevede eccezioni). Warrior's Training Ring tiene invece il livello: il testo lo aggiunge al tiro per colpire e non parla di competenza.
- **Barriera di Luce Solida** (2026-12-26; decisione del coordinatore, da riportare all'utente). Non riceve la runa di Scudo Benedetto: PF, Durezza e Soglia di Rottura restano quelli della versione (24/6/12, 40/10/20, 56/14/28).
- **Posizione del Guardiano** (2026-12-26; decisione del coordinatore, da riportare all'utente). Finisce col riposo lungo e a fine incontro, come tutte le altre posizioni (vedi «Fine incontro»).
- **Scudo distrutto** (2026-12-26; decisione del coordinatore, da riportare all'utente). I pulsanti di riparazione restano attivi anche a 0 PF, per correggere un clic sbagliato.
- **Sessione GM** (2026-11-11). Un giocatore che si disconnette o esce dall'account resta nel roster e nell'iniziativa. Lo rimuove solo «Esci dalla sessione» (da /join); al rientro la scheda si ricollega da sola.
- **Ingresso in ritardo** (2026-12-27). Se la conferma arriva quando il giocatore ha lasciato la schermata di ingresso, mostrare una sola volta «Sei entrato nella sessione.», anche col Menu aperto e insieme agli eventuali doni. Si può chiudere, scade da solo e sparisce all’uscita o al cambio di sessione o account. Nessun avviso al GM, per richieste superate, al ripristino o alla riconnessione.
- **«Mostra tiri dei giocatori» spento** (2026-12-30). Nasconde al GM anche i tiri pubblici: se il GM disattiva l'opzione, significa che non li vuole vedere. Da non segnalare come errore.
- **Niente funzioni «telefono al tavolo»** (2026-11-21): niente vista «Al tavolo», avviso «tocca a te» o wakeLock. Sul telefono i dadi restano a schermo intero.
- **CD difensive**: niente sezione nella scheda del giocatore, il GM le vede già nel roster. Le migliorie sulle CD sono solo lato GM.
- **Punti esperienza** (2026-11-21): nessun tracciamento.
- **Import da Pathbuilder** (2026-11-12): rimosso; si importa solo il JSON dell'app. Non va riproposto. Il Custom Pack è un'altra cosa e resta.
- **iOS** (2026-11-22): niente verifiche su Safari o iOS. L'offline si prova in Chrome.
