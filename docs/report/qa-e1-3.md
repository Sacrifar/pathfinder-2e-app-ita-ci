# Terzo giro di QA del lotto E1: il fix QA E1-2 (#319)

Base: `lavoro/migliorie-6` a b4aa2c95e. Branch `claude/qa-e1-3`. Dati rigenerati, server 5181 e 5182 riavviati. All'avvio i due account risultavano collegati; nessuna credenziale inserita, nessun dato cancellato dal cloud. Tutte le prove sono sul 5182 (il 5181 è stato solo aperto). Larghezze emulate 1440×900 e 375×812, interfaccia in italiano. Solo report: nessun fix.

## Esito

**I sette punti passano nelle prove fatte.** Fuori dai punti richiesti ho visto alcune cose minori, elencate in fondo. La più chiara: in due modificatori facoltativi il nome del background è in inglese.

| Punto | 1440 | 375 | Esito |
|---|---|---|---|
| 1. Season of Ghosts | Fatto | Fatto | **OK** |
| 2. Famiglia Litigiosa | Fatto | Fatto | **OK** |
| 3. Interruttori dei background | Fatto | Fatto | **OK** (vedi G) |
| 4. Abilità scelta dal background | Fatto | Fatto | **OK** |
| 5. Slot oltre il limite | Fatto | Fatto | **OK** |
| 6. Esperimento Magico | Fatto | Fatto | **OK** |
| 7. Elenco dei talenti | Fatto | Fatto | **OK** |

## 1. Season of Ghosts

Background provati dal piano: **Monello di Willowshore** e **Abitante della Periferia**.
- Le scelte convivono in caselle distinte, con le domande «Origine», «La tua famiglia» e «Da trovatello». Con «Nessuna modifica» resta una sola casella, intitolata «Scelta».
- Passando da Trovatello a Famiglia, e viceversa, la scelta dell'altro ramo torna compilata e c'è al massimo un talento (visto a 1440 sul Monello).
- Nelle opzioni aperte, nelle caselle e nelle due descrizioni non ho visto «Seasonal Boon», «foundling», «bickering», «close-knit», «typical», «bitter», «outgoing», «mysterious» né «PF2E.». La finestra dice «Dono Stagionale (nome del background)» e usa i nomi dei pulsanti.

| Scelta | Monello di Willowshore | Abitante della Periferia |
|---|---|---|
| Nessuna, sola Famiglia, Nella norma, Nessuna modifica | Bugiardo Affascinante | Esperienza del Terreno |
| Litigiosa, Molto unita | nessun talento | nessun talento |
| Trovatello senza seconda scelta, Estroverso | nessun talento | nessun talento |
| Rancoroso | Sguardo Intimidatorio | Sguardo Intimidatorio |
| Misterioso | Scaltro di Strada | Scaltro di Strada |

- A 1440 ho percorso tutta la tabella sui due background. A 375 tutta sul Monello; sull'Abitante nessuna scelta, Trovatello, Rancoroso, Famiglia e Litigiosa.
- Il talento l'ho letto nei dati a ogni passo; sulla scheda «Talenti» l'ho guardato a campione (a 1440 Sguardo Intimidatorio ed Esperienza del Terreno, a 375 Scaltro di Strada).
- Degli altri 4 background ho controllato da script solo la descrizione italiana: ha «Dono Stagionale (nome)» e gli otto nomi dei pulsanti, senza le parole inglesi cercate. Le loro scelte non le ho percorse.

## 2. Famiglia Litigiosa

- La riga «Famiglia Litigiosa: +1 di stato ai TS» compare con Litigiosa. A 1440 non c'è con Molto unita, Nella norma, Trovatello, Nessuna modifica e sola Famiglia con «Nella norma» ricordata; a 375 ho controllato l'assenza con Molto unita.
- Accesa con un clic: Tempra, Riflessi e Volontà passano da **+5 / +5 / +3 a +6 / +6 / +4**, a 1440 e 375.
- Con la spunta rimasta accesa e un'altra scelta i valori tornano indietro (1440); rimettendo Litigiosa il +1 vale di nuovo.

## 3. Interruttori dei background

Tutti i nomi sono in italiano. Numeri letti sulla scheda, prima e dopo.

| Background | Interruttore | Effetto visto |
|---|---|---|
| Danzatore del Sole (Sun Dancer) | All'aperto in piena luce solare | Intrattenere +1, solo quello; spento torna (1440 e 375) |
| Osservatore delle Maree (Tide Watcher) | Prevedere il tempo; Di notte con la luna visibile; Vicino all'oceano | tempo + luna: Sopravvivenza **+1**; tutti e tre: **+2, non +3** (1440 e 375). A 1440, nelle altre 5 combinazioni: nessun bonus |
| Desiderato in Vita (Wished Alive) | Esprimere un desiderio | +2 alle 16 abilità elencate (1440 e 375); TS invariati (controllati a 1440); spento torna |
| Simbionte Meccanico | L'entità ti aiuta | senza scelta nessuna riga; con Diplomazia: addestrata a **+3**, accesa **+4**; passando a Intimidire il bonus si sposta (1440 e 375) |
| Ricercatore di Deformazioni (Fleshwarp Researcher) | Cura di una creatura Carnedeforme | la scheda non cambia (condizione sull'azione); compare il modificatore facoltativo +1 a Medicina. Spuntato, il tiro è **+4 invece di +3** a 1440 (1° livello) e **+6 invece di +5** a 375 (2° livello) |
| Navigatore Notturno | Stelle ben visibili | compare la modifica facoltativa del grado di successo a Sopravvivenza; spuntata, il tiro la riporta nel titolo (1440 e 375) |

Per gli ultimi due, a 375 l'interruttore era già acceso da 1440. La riga mancante di Simbionte senza scelta l'ho letta a 1440 e a 375.

## 4. Abilità scelta dal background

Classe Alchimista, che addestra Artigianato.

| Background | Scelta | Abilità e talento |
|---|---|---|
| Simbionte Meccanico | Diplomazia, Intimidire | quella scelta è addestrata, l'altra no |
| Simbionte Meccanico | Artigianato (1440) | slot da **4 a 5**, «Abilità da fonti sovrapposte +1» |
| Conservatore | opzione «Assicurazione» (Furto) | Furto addestrato, talento Assicurazione, 4 slot |
| Conservatore | opzione «Riparazione Veloce» (Artigianato) | talento Riparazione Veloce, **5 slot** |
| Cercatore di Bestie | «Lottatore dei Titani» / «Colpo Sporco» | Atletica / Furto addestrata, talento corrispondente |
| Sabotatore Anti-Trono | Inganno / Furto | la scelta «Abilità del background» c'è; abilità addestrata; Diversione Prolungata / Colpo Sporco |

- A 1440, nella finestra dell'addestramento l'abilità data dal background risulta fissa e non si può spuntare (guardato con Conservatore, Cercatore di Bestie, Sabotatore e Simbionte con Diplomazia: fisse Arcano, Artigianato e Diplomazia).
- Slot in più con un'altra classe (1440): **Barbaro** (addestra Atletica) e Cercatore di Bestie: 3 slot con Furto o senza scelta, **4 con Atletica**.
- A 375, con 4 abilità già spese dal giocatore: Conservatore su Artigianato mostra «4 / 5»; Cercatore di Bestie su Atletica, già spesa dal giocatore, mostra «3 / 4», cioè lo slot torna libero.

## 5. Slot oltre il limite

Alchimista, Conservatore su Artigianato, 5 slot spesi su Acrobazia, Atletica, Inganno, Diplomazia e Medicina; poi Conservatore su Furto.
- 1440: nella riga del piano e nella finestra «**Uno slot oltre il limite: togli un'abilità.**»; la finestra mostra «5/4». Le 5 abilità restano addestrate.
- 1440: tornando ad Artigianato senza togliere nulla l'avviso sparisce e le 5 scelte ci sono ancora.
- 375: la riga mostra «5 / 4» e l'avviso; nella finestra l'avviso sta su una riga sotto i contatori. Tolto Inganno e premuto «Applica»: «4 / 4», nessun avviso.

## 6. Esperimento Magico

- Scelto «Sensi Potenziati», c'è la visione in penombra. Scegliendo il senso restano **tutte e due le caselle** e **tutti e due i sensi**.
- 375: Percezione dei Pensieri; nel Profilo si legge «Visione in penombra, Percezione dei Pensieri (impreciso 9 m)».
- 1440: Percezione dei Pensieri, poi Fiuto, poi di nuovo Pensieri; stesso risultato nell'intestazione e in «Dettagli».
- L'opzione è un senso, non il talento omonimo. La descrizione italiana contiene i quattro nomi dei pulsanti. Percezione Tellurica e delle Onde non le ho scelte.

## 7. Elenco dei talenti

Controllo da script su ogni riga (testi e icone sovrapposti, o fuori dalla riga), più schermate. Ho verificato che il controllo segnali una sovrapposizione creata apposta (a 1440 su entrambi gli elenchi, a 375 su quello di abilità).

| Elenco | Larghezza | Righe | Righe con difetti | Righe di testo del nome (massimo) | Scorrimento orizzontale |
|---|---|---|---|---|---|
| Talento di abilità, livello 2 | 375 | 154 | **0** | 2 | no |
| Talento di abilità, livello 2 | 1440 | 154 | **0** | 2 | no |
| Talento di stirpe, Animale Risvegliato | 375 | 10 | **0** | 1 | no |
| Talento di stirpe, Animale Risvegliato | 1440 | 10 | **0** | 1 | no |

«Spiccare il Volo» si legge per intero, con l'icona delle azioni di fianco, a 375 e 1440.

## Altre cose viste (fuori dai punti)

- **G. Nome del background in inglese:** nei «Modificatori opzionali per un tiro» si legge «(**Fleshwarp Researcher**; solo se: …)» e «(**Nocturnal Navigator**; solo se: …)», a 1440 e 375. Compare anche nel titolo del tiro, a 1440 e 375 («Medicina (+1 Fleshwarp Researcher)»). A 1440, con l'interruttore ancora spento, la riga usa invece il nome italiano. Sembra proprio dei background: nel secondo giro la stessa riga per un'eredità era in italiano («Gnomo Kijimuna; solo se: …»). **Preesistente**, da quel che si legge: l'etichetta del pannello è in `SituationalEffectsPanel.tsx` (riga 419), che il diff di #319 non tocca, e lì il nome è cercato con tipo `'feat'` anche quando la fonte è un background. Che sia questa la causa è una deduzione, non l'ho provata; nemmeno `OptionalModifierTicks.tsx`, che ha un'etichetta simile, è nel diff.
- **H. Assicurazione dal Conservatore:** il testo dice «Assicurazione (Furto)», ma il piano chiede «Assicurazione — Abilità: Seleziona… Scelta richiesta». Non ho aperto l'elenco.
- **I. Opzioni col nome del talento:** nel Conservatore e nel Cercatore di Bestie i pulsanti della scelta portano il nome del talento («Riparazione Veloce», «Assicurazione», «Lottatore dei Titani», «Colpo Sporco»), non dell'abilità.
- **J. Contatore:** nella finestra dell'addestramento «5/4» resta verde, anche con l'avviso.
- **K. Posizione:** per il Sabotatore Anti-Trono la casella «Abilità del background» non sta sotto il background ma dopo il talento di classe; a prima vista sembra mancare.
- **L. Esperimento Magico:** le due caselle hanno lo stesso titolo, «Esperimento Magico — Scelta».

## Console

Copertura debole: prima della ricarica a 1440 il pannello aveva scartato 1145 messaggi senza che li leggessi. Le due letture degli errori (dopo la ricarica e a fine prove) non ne mostravano. Nessun errore nel log del server 5182.

## Dati di prova

Creato un solo personaggio, **non cancellato** (account con sincronizzazione, regola di non cancellare dati dal cloud; cloud non controllato):
- `00b73e18-ca0d-419a-abe2-6dc61009ee33`: «**QA-E1c Sfondi**», ora Animale Risvegliato, Alchimista di 2° livello, Esperimento Magico.

Restano quelli dei giri precedenti.

## Non verificato

- Telefono vero e interfaccia in inglese.
- Schede salvate prima del fix (migrazione): non erano tra i punti.
- Background di Season of Ghosts diversi dai due provati, salvo la lettura delle descrizioni.
- Fedeltà delle traduzioni e delle regole rispetto al manuale.
- Lo slot in più con una classe che addestra già l'abilità del **Sabotatore Anti-Trono** (usa il selettore a parte).
- Scelte, cambi di background e gran parte delle letture sono guidati da script; clic veri solo in alcuni passaggi. Nessun test né `check:delegato`: solo QA nel browser.
