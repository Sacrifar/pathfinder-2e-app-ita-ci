# Aggiungere una classe al banco

La prima coppia dopo il pilota è documentata in [atteso Chierico e Guerriero](atteso-chierico-guerriero.md).
Vedi anche i report di [Chierico e Guerriero](../report/banco-classi-codex.md), [Mago e Ranger](../report/banco-mago-ranger-codex.md), [Barbaro e Stregone](../report/banco-barbaro-stregone-codex.md),
[Guardiano e Rodomonte](../report/banco-guardian-swashbuckler-codex.md), [Tiratore e Investigatore](../report/banco-gunslinger-investigator-codex.md) e
il [collegamento di queste ultime quattro](../report/banco-quattro-classi.md).

## 1. Scrivi l'atteso prima di aprire la scheda

1. In `src/certificazione/atteso/<slug>.json` scrivi l'identità, le competenze, le scelte e i 20 livelli.
   In `gains` vanno le novità di quel livello, in `state` il totale raggiunto. Controlla il primo e l'ultimo livello di ogni intervallo.
2. Leggi la description **intera**, comprese frequenza, costo, bersagli, durata ed eccezioni. Confronta il manuale in sola lettura.
   Se il manuale diverge dai dati, verifica le errata su Archives of Nethys. Annota pagina e collegamento, senza ricopiare il manuale.
   In `interpretations` separa la lettura principale dall'alternativa, con il percorso preciso e la ragione.
3. Scrivi le sottoclassi in `subclasses` e gli archetipi in `classArchetypes`. Una soglia di `rankOverlay` vale fino alla successiva.
   Un archetipo che occupa la stessa scelta di una sottoclasse va in `subclasses` con `classArchetype` (Vindicator, Runelord).
   Cerca anche le opzioni senza etichetta e i nomi scritti senza UUID. Confronta il nome completo dei prerequisiti.
   Per esempio “Avenging Runelord Dedication” non richiede “Runelord Dedication”.
   Distingui concessioni automatiche, posti obbligati, privilegi sostituiti e opzioni aggiuntive. Una lista vuota è una previsione verificabile.
4. In `atteso/talenti/<slug>-<livelli>.json` aggiungi solo le voci nuove. Cerca prima per slug e ID Foundry in **tutti** i file.
   Distingui effetti numerici, abilità, concessioni, scelte condizionali e situazioni. Per una voce condivisa riprova anche le classi precedenti.
   Cerca anche i talenti concessi dalla dottrina e i figli delle Dedizioni senza il tratto di classe. In numeri controlla le righe
   «atteso mancante» anche a zero scarti. Verifica sia la copia isolata sia la perdita del figlio insieme alla fonte.

## 2. Definisci il piano

In `src/certificazione/classi.json` aggiungi la classe **in coda**. La chiave è lo slug. L'ordine determina gli indici globali.
Riporta lo slug anche in `ClasseScelta` in `oracolo/tipi.ts`. Il banco confronta il tipo con le chiavi del catalogo in `banco/piano.test.ts`.
L'oracolo deve restare indipendente anche negli import di tipi. Aggiungi la classe a `Classe` solo quando ha una tabella in `oracolo/classi.ts`.

- `nome` è il nome inglese. `chiave` è la caratteristica di partenza. In `varianti` elenca le sottoclassi e le chiavi fra cui si può scegliere.
  Per una classe senza sottoclasse usa una variante con il nome della classe. `partenza` è la specializzazione degli scenari K2, vuota se assente.
- Per le classi successive al pilota usa `rotazione`. Alterna `resto` fra 0 e 1 per cambiare le origini.
  Inserisci `abilitaDaScegliere` anche se vuota e `conGruppi` anche se falso. `conDivinita` sta dentro `rotazione`.
  Sulla classe `preparati` abilita la preparazione, `repertorio` la scelta degli incantesimi e delle firme.
  Per un repertorio separa i posti liberi dai doni, il rango appreso dal minimo, le firme extra dai posti ordinari.
  Verifica anche gli slot limitati e la loro scomparsa alla rimozione della fonte. Il rango massimo per gli slot extra
  può fermarsi al 9° anche con uno slot ordinario di 10°. Controlla la clausola del privilegio di 19°.
  `abilitaBase` e `sostituzioni` descrivono una competenza iniziale aggiuntiva che può cambiare per variante.
  Se la classe sceglie fra più caratteristiche, riporta tutte le chiavi per ciascuna variante che le conserva.
- Per una scelta dipendente usa `banco/dettagli.ts`. Mantieni il nome integrale Foundry fino al confronto con il menu.
  Elenca le alternative che si possono riprovare dalla stessa scheda, poi conferma il valore del percorso.
  Risolvi la tabella del PG prima di leggere abilità, tradizione e concessioni. Per lo Stregone il confronto leggero dei doni
  copre anche gli esemplari alternativi. Le riaperture e le pagine di stampa riguardano il percorso principale.
- `rotazione.percorsiImposti` riserva una sequenza di talenti dell'archetipo dopo la Dedizione imposta.
  Verifica separatamente le due abilità e il caso già addestrato. Se la scelta determina la tradizione, il PG la deve
  dichiarare anche quando ha già l'abilità. In `banco/magiaArchetipo.ts` conta le soglie insieme al livello di presa.
  Lì `preparata` distingue chi prepara (Spellshot) da un repertorio: niente firme, e un incantesimo per slot invece di uno per rango.
  Per una Dedizione la scheda non ha posti da preparare, quindi il copione non usa il gesto `preparati`.
- Una scelta che vive solo nella finestra di classe (abilità del Pistolero, formula della metodologia) è il gesto `finestra`:
  `sceltaFinestra` in `banco/istinto.ts` la scrive, `banco/gestiBrowser.ts` la traduce e `scripts/qa/certificazione.mjs` la esegue.
- Un bonus fisso della classe ai Colpi (precisione di Rodomonte e Tiratore) va in `precisioneDiClasse` di `contratti/oggetti.ts`,
  altrimenti ogni arma dà «in più componente». Uno che chiede una situazione (Strategic Strike) non ci va.
- `sequenze.cert.test.ts` gioca solo Ladro e Bardo: una classe nuova non ha parti lì, e chiederne una dà «Parte di certificazione vuota».
- Il piano a seme 1 copre le varianti, concatena i prerequisiti e aggiunge PG finché copre nuove voci.
  Esegui `banco/piano.test.ts` e riporta il conteggio in `pg`. Non tagliare il piano per farlo rientrare in una stima.
- Controlla concretamente le scelte opposte, le sostituzioni quando si è già addestrati, i livelli prima/dopo ogni soglia,
  almeno un archetipo con posto imposto e il recupero dei talenti risalendo di livello. Diversifica stirpe e background.
- `banco/scelteTesto.ts` classifica le frasi candidate, comprese quelle che rimandano a una ChoiceSet.
  Il rilevatore non trova ogni formulazione. Verifica a mano anche “your choice” e le liste fuori dalle regole.
  Un requisito non decidibile va contato e motivato. Un talento di abilità necessario resta candidabile anche se chiede una scelta.
- Scuola e tesi del Mago sono indipendenti. `rotazione.secondaria` identifica il tag delle tesi.
  `principali` indica le scuole seguite fino al 20°. Le altre vengono selezionate sullo stato iniziale a parte.
  La prova fallisce se per una di queste servono ulteriori scelte o concessioni. Le maschere con la stessa Dedizione
  e gli stessi requisiti si provano sul medesimo posto finale. Conta a parte queste prove, che verificano selezione e scrittura,
  senza attribuire loro la copertura di livelli, stampe e riaperture del percorso principale.

## 3. Verifica prima di allargare

Dalla radice, un comando per volta. In locale usa sempre `--poolOptions.forks.maxForks=2 --no-cache`. Per i PG usa un solo file e un solo processo.

```text
npm.cmd --ignore-scripts test -- --run src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts --poolOptions.forks.maxForks=2 --no-cache
npm.cmd --ignore-scripts test -- --run src/certificazione/banco/piano.test.ts src/certificazione/banco/vari.test.ts --poolOptions.forks.maxForks=2 --no-cache
node scripts/giro-banco/matrice.mjs
```

Per una prova pesante imposta `CERT_PARTI` alla somma dei PG e `CERT_PARTE` all'indice da zero.
Con 193 PG gli indici 65, 75, 87, 99, 111, 138, 156, 163, 172 e 183 corrispondono a cleric-01, fighter-01, wizard-01, ranger-01,
barbarian-01, sorcerer-01, guardian-01, swashbuckler-01, gunslinger-01 e investigator-01.
Ricalcola il totale e le posizioni da `classi.json` a ogni coppia. In PowerShell, con i dati già generati,
`npm.cmd --ignore-scripts` evita che i pretest riscrivano file fuori dal banco.
Scegli un solo file e il titolo della prova sui PG in `scripts/giro-banco/prove.json`. Esempio PowerShell per il primo Chierico

```powershell
$classi = (Get-Content -Raw src/certificazione/classi.json | ConvertFrom-Json).PSObject.Properties.Value
$env:CERT_PARTI = [string](($classi | Measure-Object -Property pg -Sum).Sum)
$env:CERT_PARTE='65'
npm.cmd --ignore-scripts run test:cert -- src/certificazione/strati/scelte.cert.test.ts -t "controlla righe e offerte" --poolOptions.forks.maxForks=2 --no-cache
Remove-Item Env:CERT_PARTE, Env:CERT_PARTI
```

Schema, riferimenti, inventario e piano partono dai dati. Il giro in CI usa il piano condiviso per numeri, situazioni, scelte,
proprietà, scheda, comandi, pannelli, salvataggio, browser e contratti sui PG.
Gli scenari K2, i casi sintetici e le sequenze dedicate hanno una copertura propria.
La matrice dimensiona le parti dal conteggio dichiarato. Il confronto finale pretende gli stessi PG in ogni strato.

### Prima di affidare i nuovi PG alla CI

1. Per ogni concessione condizionata annota cosa c'era **prima** del gesto. Prova il ramo senza il talento, il ramo con il talento già preso e quello con la copia futura. Verifica casella presente o assente, scelta realmente offerta, salvataggio, ripresa e registro RIDATE. In K6 riserva uno spazio legale sotto la soglia anche per le dedizioni di 2°. Un bonus di classe non occupa il posto manuale.
2. Ricostruisci i legami di ogni fonte. Una scelta può dare più fratelli obbligatori, una dottrina predefinita può apparire insieme alla classe, un posto temporaneo può dipendere da un talento. Per K4 confronta due sequenze eseguibili che arrivano alle stesse scelte. Verifica anche il ritorno del posto, i figli, le copie e le decisioni salvate.
3. Incrocia il valore al livello, la differenza togliendo il talento e la stessa misura con equipaggiamento. Includi i figli concessi, il Pugno, i tre attacchi, attacchi magici e CD separati, bonus alle sole abilità non addestrate, PF del retaggio, portata della stirpe, tratti e sostituzioni di privilegi. Controlla prima, alla soglia e dopo il cambio di gruppo.
4. Per ogni carta e spunta annota stato iniziale, condizione, bersaglio, equipaggiamento richiesto e chiavi che devono restare ferme. Prova anche lo spegnimento, il rifiuto senza requisito, le due alternative di un predicato e un bersaglio estraneo. In K1/K5 distingui i bonus scritti dal giocatore da quelli ricalcolati dopo una condizione.
5. Confronta il testo del privilegio sostitutivo nelle due lingue. Se il controllo linguistico individua un titolo, verifica il contesto nel glossario e conserva una prova negativa sul testo circostante. Nel riepilogo separa gli scarti dei PG costruiti, i rifiuti comuni a più strati e la copertura persa per interruzione di una parte. Un contatore incompleto richiede un nuovo passaggio in CI.

### Prima di estendere il giro

- Dopo ogni nuova prova del banco in `strati/` o `contratti/`, aggiorna `scripts/giro-banco/prove.json` e lancia `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs`.
- Prova le etichette delle somme in italiano e inglese, anche con una parte nulla, una negativa e una mancante. Per un’azione omonima di un talento confronta il testo con la fonte della riga. Prova il testo dell’altra fonte come caso negativo.
- Nelle sostituzioni verifica l’addestramento **prima** della concessione. Controlla l’offerta completa, compresa Conoscenza quando la scelta è libera. Confronta i benefici concreti anche se la seconda casella ha un’etichetta fissa, come l’arma della seconda divinità.
- Confronta ogni risposta di `choices` allo stesso indice. Ai fini della decisione un buco, `null` e la stringa vuota sono equivalenti. Lo schema di salvataggio continua a esigere stringhe. Prova anche la perdita e lo spostamento di una risposta reale.
- A ogni salto controlla separatamente decisione, genitore, figli e ordine. In K1 ricava dalla fonte le concessioni che restano salvate scendendo sotto soglia, anche sul PG speso. Verifica che ci sia una sola copia identica e che i derivati tornino quelli precedenti. Per un talento temporaneo che si spegne documenta il requisito perso e verifica il ritorno della proiezione dalla scelta originale.
- Per gli slot che cambiano rango verifica la tabella completa e gli usi al ritorno. Per un bonus a una singola copia leggi il nome della scelta nel JSON e prova il mancato cumulo e un secondo bersaglio. Usa lo stesso dado del retaggio a mani nude in numeri e K7.

### Prima di passare dal campione al giro completo

- Costruisci un esempio per ogni **modo di scegliere**. Includi una casella del piano, una finestra di classe e un comando sulla scheda. Riusa la stessa decisione in ricostruzione, rimozione, riapertura, spesa e ripresa. Per la scuola del Mago usa `wizard-school`. Per una concessione della tesi confronta anche la voce bonus. Un talento salvato come risposta a un privilegio non si rigenera dal solo privilegio.
- Verifica che il copione riservi le abilità insegnate in seguito e distingua le sostituzioni dalle scelte libere. Se la Dedizione dà Natura, spendi altrove l'aumento destinato ad addestrarla. Per Vindicator scegli un culto compatibile con voto e arma, verifica il terreno quando si ottiene Trackless Journey. Se manca il menu, il controllo deve riportarlo a quel livello.
- Prova un compagno di classe insieme a un Pet ordinario. La carta di classe usa nome e segnaposto, il Pet usa il titolo. Il Pet interno a Familiar non apre le domande di un acquisto. Confronta il prerequisito con tutte le varianti omonime nel catalogo.
- Separa libro, preparazioni del giorno e repertorio. Al 1° verifica le scelte libere e il sottoinsieme scelto dal curriculum, al 3° la prima nuova scelta e al 19° il limite del curriculum. Per ogni ramo prova una magia esclusiva, una di un altro ramo e una ammessa ma non scelta. Un trucchetto noto non è necessariamente preparato. Verifica sia gli identificatori sia il conteggio. Non riempire il libro con tutte le opzioni per simulare una scelta.
- Controlla in entrambe le lingue il nome della classe, le schede della modale, le risorse e i contatori. Nei preparati verifica ogni casella di spesa sulla propria riga, negli spontanei il totale in intestazione. Distingui aggiunta della seconda magia, lancio, tiro e interruttore. Un effetto con due condizioni può comparire in due gruppi diversi, mai due volte nello stesso.
- Verifica che le origini a rotazione arrivino fino a K7, inclusi velocità, retaggio, difetti e abilità di background. Confronta il delta della singola scelta con la sua voce di classe o di archetipo. Prova anche una risposta che nasconde una domanda intermedia e la successiva riapertura JSON.
- Genera i gesti prima del giro. Per una finestra nuova aggiorna `copioneBrowser.ts`, `gestiBrowser.ts`, il lettore CI in `scripts/giro-banco/browser.mjs` e la prova negativa del finale. Conserva tutti i salvataggi e la doppia riapertura. Ricontrolla la parità con `scripts/qa/certificazione.mjs` se cambia il percorso comune.

## 4. Leggi i risultati

Per ogni strato confronta gli ID distinti di avanzamento con il piano. Un PG contato può riportare un solo errore di costruzione senza aver fatto alcuna misura. Nelle parti interrotte ricostruisci l'ordine per indice modulo numero di parti. Se fallisce la costruzione o la lettura, conserva ID ed errore con `perPersonaggio`, lascia rosso il test e continua coi successivi. Non segnare completato il PG interrotto. Verifica separatamente le dipendenze del browser e i casi esterni al piano.

- Controlla prima i posti vuoti, le voci senza copione, le righe non giudicate e le fonti senza comando.
  La prova 25 di `numeri.cert.test.ts` confronta tutte le lacune con `eccezioni.json`. Togli una lacuna appena una classe copre la voce.
  Ogni nuova eccezione richiede motivo e prova positiva. Un difetto dell'app resta visibile.
- Se il risultato differisce, riduci il caso alla prima scelta o soglia, verifica la fonte e cerca gli altri casi nel catalogo.
  Scrivi gravità, quantità e riproduzione nel report. Distingui i limiti del banco dagli errori di gioco.
- Il giro completo, i tempi aggiornati e i casi non provati localmente spettano alla CI.

## Dove serve ancora codice

Un nuovo tipo di scelta richiede lettura indipendente, gesto in `azioni.ts`, esecuzione in `sessione.ts`, replica in `strati/proprieta.ts`
e gesto browser. Le frasi di prerequisito, i privilegi solo testuali, le risorse e i tipi di incantatore nuovi richiedono regole e prove.
Verifica la rimozione della fonte e le copie in K3/K4. Per K7 controlla il contatore «senza tabella di classe» e completa `oracolo/classi.ts`.
Quando aggiungi un gesto in `banco/gestiBrowser.ts`, inseriscilo anche negli artefatti sintetici di `scripts/giro-banco/finale.test.mjs`
e nella prova che lo toglie da tutte le parti del salvataggio. Il finale deve segnalare il gesto mancante.
Prima di chiedere il giro esegui `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs` dalla radice.
Per isolare un errore usa `node --test --test-concurrency=1 --test-name-pattern=... scripts/giro-banco/finale.test.mjs`.
La consistenza e la dimensione della prima parte provengono da `matrice.mjs`. Non fissarle nei test.
Quando aggiungi una data generata a ogni gesto, documentala in `strati/volatili.ts`, valida il formato in `volatiliJson.ts`
e prova sia il confronto fra due orari sia il cambio di giorno. Una scelta salvata nel talento stesso va distinta da una concessione automatica.

## Percorsi che richiedono ancora un adattamento

- **Strega e Magus** hanno un libro con regole proprie. La Strega ha il famiglio. Il Magus cambia la progressione degli slot.
  Per **Druido** e **Animista** separa preparazione, fonti aggiuntive e scelte giornaliere.
- **Druido, Campione e Comandante** richiedono anche la progressione e le specializzazioni del compagno.
  Il gesto per la specie è una casella della classe. Il compagno da Dedizione resta nel pannello dei pet.
- **Animista, Cineta e Necromante** usano più caselle al posto di una specializzazione unica.
  Il tag secondario del Mago non risolve da solo i vincoli fra liste.
- **Oracolo** e **Psichico** riusano la sequenza di repertorio e firma. Per l'Oracolo servono i ranghi senza dono,
  le conoscenze del mistero, le rivelazioni e la maledizione. Per lo Psichico servono la chiave della mente subconscia,
  la mente cosciente, gli slot ridotti e la distinzione tra trucchetti psi e potenziamenti.
- **Monaco e Campione** hanno anche magia senza slot. Oltre al numero di punti controlla l'identità di ogni magia conosciuta.
  Per **Alchimista** e **Inventore** servono risorse e formule di classe.
- **Druido, Mago, Bardo e Stregone** hanno archetipi opzionali che conservano una scelta principale.
  La sequenza dopo una Dedizione imposta è disponibile per Bloodrager. Per Elemental Magic e Wellspring Magic
  manca la selezione nell'app. Riparti dal test 25 di `strati/numeri.cert.test.ts` appena cambia `selectable`.
  Serviranno la composizione di filosofia e lista, le sostituzioni di focalizzati e il calcolo separato di slot e repertorio.
- Per **Barbaro** e **Stregone** i percorsi interrotti o non eseguiti restano da ripassare in CI. Tieni distinti
  il rifiuto di Scouring Rage e gli scarti sugli slot limitati. Le alternative di esemplare non hanno una propria stampa.

## Coppia successiva consigliata

**Guardian e Swashbuckler**. Il primo riusa il percorso senza specializzazione del Guerriero, con chiave Forza.
Il secondo ha sei stili in un solo menu e chiave Destrezza. Nei rispettivi cataloghi di classe ci sono 56 e 63
talenti, senza regole ChoiceSet dirette. Vanno letti anche testo e concessioni indirette. Entrambi evitano nuovi
sistemi di preparazione, compagni e liste di incantesimi. Il lavoro specifico è soprattutto nei controlli di Taunt,
protezione degli alleati, Panache, Precise Strike, velocità e posti di abilità vincolati di Stylish Tricks.
È una stima del codice da aggiungere prima dell'inventario completo.

## Prima del primo giro con una classe nuova

1. Contare i PG completati per strato e confrontarli con gli ID del piano. Iniettare un errore fra due PG validi anche nella misura, oltre che nella costruzione. Conservare il motivo, lasciare incompleto solo il PG rotto e far fallire la parte dopo l'ultimo. Un elenco vuoto di scarti senza avanzamento non certifica la classe.
2. Provare le origini di rotazione e quelle con caselle esplicite. Solo le seconde usano la matrice supplementare di origine. Per entrambe verificare PF, addestramenti e K7. Contare una volta sola le abilità che una sottoclasse può sostituire. Riservare anche quelle date indirettamente da un ordine prima di pianificare gli aumenti. Incrociare le concessioni dei privilegi con gli acquisti futuri.
3. Distinguere il testo della sottoclasse da quello del contenitore e l'anteprima di una scuola dalla scheda completa. Controllare ciascuna azione sostituita anche fra le risorse. Verificare le schede disabilitate nei due sensi, poi provare il clic quando disponibili. Per ogni omografo italiano provare anche una seconda parola inglese nello stesso testo.
4. Nelle riprese, trovare la fonte anche fra stirpe, tesi e sottoclasse. Ripetere le risposte delle righe di privilegio aperte dai talenti. Tenere separati i posti reali della UI dalle copie importate. Al cambio livello confrontare le decisioni anche sotto soglia e i relativi derivati al ritorno. Per le risorse ricreate controllare valori, identità e ordine dei superstiti.
5. Aggiornare scripts/giro-banco/prove.json per ogni titolo delle prove di certificazione. Eseguire i test degli script con node --test --test-concurrency=1 prima di affidare il giro alla CI.
