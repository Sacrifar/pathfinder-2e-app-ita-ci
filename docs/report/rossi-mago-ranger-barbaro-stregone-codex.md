# Rossi del giro 52731392827 e preparazione della fusione

## Fusione di 1c86e252a su 53cffa46b · preparazione del giro successivo

**Esito della fusione nel worktree.** Risolti i tre conflitti nei file. L'indice conserva le tre voci UU perché la consegna esclude git add e commit. Non ho modificato il codice dell'app, i file in generali o il workflow. Le quantità della sezione storica più sotto descrivono il primo giro su ade88cbb1 e non sono una lista di difetti ancora aperti.

### Risoluzioni e verifiche mantenute

- In comandi e mostrato resta un solo lettore del badge della fonte divina, fonteDivinaAttesa. Il Credo ha precedenza su Versatile, la scelta fra guarire e ferire conta solo se la divinità le consente entrambe. Conservati i lettori della scuola e del compagno, le schede variabili del Barbaro e il confronto dei dadi di Life's Blood.
- In numeri il calcolo di Robustezza usa deltaTalenti anche alla rimozione. Il bonus di PF si perde con l'ultima copia. I posti limitati devono sparire insieme alla fonte e sono controllati separatamente dai posti ordinari. Rimangono le misure di Stregone e Barbaro.
- La fusione automatica di sessione aveva lasciato un ramo del Vindicator che restituiva il dato grezzo senza source. Ora doniDovuti produce la stessa forma di voce per tutte le fonti. Rimangono il vincolo sul dado del Vindicator, la condizione del Chierico e la conservazione del Colpo Reattivo sotto il 9° solo dopo l'acquisizione. K1 riusa la stessa tabella anche sul PG speso. I posti senza risposta del Credo sono equivalenti per il confronto delle scelte, con indici conservati. Lo schema continua a rifiutare i null invalidi.
- Ho ricontrollato il registro delle eccezioni. Le lacune dei copioni opzionali e le concessioni non rigenerabili di K3 non sono le vecchie anomalie delle tre classi. Non ho ampliato il registro né introdotto esclusioni per PG. Nessuna rimozione di controlli sulle altre classi.

### Attese aggiornate e prove viste rosse

- M02 al 1° ha riprodotto prima l'assenza del lettore per wizard-curriculum-0-0, poi il salvataggio inatteso di preparato.0.0. Player Core pp. 195–198 e B1850, B1860, B1870–72. Il copione sceglie dal menu un trucchetto, due magie distinte di 1° e una per nuovo rango fino al 9°. Teoria Unificata mantiene i propri gesti. Si controllano scuola, ramo, opzioni residue, risposte e livelli. Il libro non deve duplicare una magia durante l'apprendimento libero.
- Noti e preparati hanno intestazioni, conteggi ed elenchi distinti. La lettura della prima voce in pagina quattro usa la sua sezione, senza prendere le righe dell'archetipo. La prova 23b ora guasta entrambi i conteggi della Dedizione del Mago e mantiene il controllo del grado di focalizzazione. Restano separati i controlli del Necromante. Conservare un trucchetto già pronto imparandone un altro non richiede un secondo comando del browser. K1 prova anche i posti di rango zero e, al cambio del primo trucchetto di curriculum, attende il precedente fino al riposo e la nuova formula nel posto libero.
- Preda Prescelta usa la casella favoredPrey. Il confronto richiede tutte e sole le quattro categorie, compresa quella congiunta. Le due scuole d'archetipo non sono dovute senza la rispettiva Dedizione. **Il percorso Runelord non è stato implementato dalla fusione**, come indicato nel [report dell'app](difetti-mago-ranger-codex.md). Il banco continua a chiedere il percorso ai PG che lo prevedono. Rimangono da misurare anche le cause residue del compagno e le scelte di terreno. Nessun verde presunto.
- I nuovi controlli mirati su offerta, progressione delle caselle e riproduzione dei gesti sono stati scritti con l'adeguamento. Non sono stati tutti osservati rossi prima delle modifiche. I casi sui PG hanno verificato la costruzione e il salvataggio, non tutti i contratti.

### Verifiche della fusione

- Salvataggi con filtro “certifica i salvataggi”, CERT_PARTI=156. M02 parte 88, R07 parte 105, C04 parte 68, in processi successivi. Tutti e tre verdi dal 1° al 20° con produzione dei comandi in memoria. Nessun altro PG pesante.
- scripts/giro-banco/prove.json conserva i due titoli entrati con la fusione per Robustezza e per il dono del Credo. Allineato il titolo 23b alla prova aggiornata. Eseguiti con node --test --test-concurrency=1 tutti e quattro i file browser, finale, inventario e workflow. **187 prove verdi, zero saltate**, inclusi confronto dei titoli, classificazione per parte e controllo del workflow. Nessuna prova Chromium reale.
- Verifica TypeScript mirata senza emissione sui 18 file TypeScript cambiati in banco, contratti e strati rispetto a HEAD. Nessuna diagnostica. Perimetro della fusione verificato senza aggiungere file all'indice.
- test:guardie: una sola esecuzione con --skip-audit e --ignore-scripts sui dati già disponibili. Rosso in 681 s, principale 6452 verdi, 33 saltati e due rossi, isolati 15 verdi. **itDictionaryEnglishScan.test.ts è verde in tutte e quattro le prove**, inclusa la chiave cleric.fontVersatile ora documentata tra le identità volute.
- I due rossi erano in piano.test.ts, sulle scelte dipendenti del Barbaro e sulle 30 combinazioni dello Stregone. La fusione aveva introdotto una seconda definizione di Reactive Strike con lo stesso slug e ID, rilevata da componiAtteso. Confrontata la description completa di NMWXHGWUcZGoLDKb. Conservata la definizione più completa in barbarian-1-8.json con rarità, inneschi, interruzione al critico e ambedue le regole sulla penalità da attacchi multipli. Eliminato il doppione in archetipi-chierico-guerriero.json e il richiamo ridondante nel perimetro di talenti.test.ts. La concessione del Credo resta al 9° e il talento al 6°. Dopo il fix sono passate le due prove prima rosse e tre verifiche mirate di unicità, dati e livello del Credo. Nessuna seconda esecuzione delle guardie.

- Altre 14 prove mirate verdi in atteso.test.ts e strati/regoleClasse.test.ts sulle progressioni, le concessioni delle dottrine e le attese di Mago e Ranger.
- **check:delegato verde** rispetto a 53cffa46b con --shared --no-tsc, senza audit. ESLint su 19 file senza errori o nuovi avvisi, fixture QA e cinque file di test verdi. Il controllo segnala i 119 file esterni al perimetro del banco nella fusione e lascia alla CI otto file di prove pesanti.

**Resta alla CI** il giro completo per misurare quanti PG raggiungono ogni strato, inclusi i contratti di rimozione e il browser. Nessuna suite completa, build, tsc -b, audit o giro locale.

---

## Primo giro storico su ade88cbb1

## Difetti nuovi dell’app e rischi da confermare

Da assegnare in ordine di impatto. I numeri sono osservazioni ripetute, i casi minimi sono riduzioni dei registri e del codice. Non comprendono i rilievi già assegnati.

1. **Ranger con compagno, grave e frequente.** Animal Companion (Ranger) già preso, posto al 6° o successivo per Mature Animal Companion (Ranger). R12 al 10° e R10 con Camouflage e Stealthy Companion al 14° ricevono Requires Animal Companion. PC pp. 156–162, le tre description e prerequisiti. prereqValidator cerca il talento omonimo senza suffisso. Otto requisiti letterali nel catalogo, due rifiuti verificati. Blocca costruzione, numeri, situazioni e salvataggio.
2. **Animal Skin, grave e sistematico L6–12.** B02 Animale con il talento al 6°, senza armatura né Ira. PC2 p. 81 e animal-skin.json danno esperto anche senza Ira. Grado 1 invece di 2, CA 21 invece di 23. 22 numeri. Un talento con questo testo. Il bonus di oggetto richiede invece l’Ira.
3. **Slot spesi del Mago, medio, cambio di livello con riapertura.** M01/03/04/05/12, consumare tutti e quattro i posti di 1°, scendere al 1°, riaprire, risalire. K5 e dormantSlots.ts richiedono 0/4 disponibili. Cambia dormantSlotsUsed.1 e torna 1/4, 10 scarti. Cinque specialisti, nessun altro percorso misurato con la stessa perdita. Verificare anche la spesa da UI.
4. **Magia del sangue su focalizzati, medio e frequente sulle linee interessate.** S10/11/15/16, focalizzato di base 1 al 20°, buildSpellRollData usa 1 invece di 10 per la spunta. 194 situazioni. PC pp. 298–299 e PC2 pp. 149–153. Il ramo di Elemental Fury usa lo stesso calcolo. Sei linee con danno secondo il censimento BS, quattro osservate. È distinto dal trucchetto già assegnato.
5. **Bloodline Mutation, medio e raro L20.** S02 Aberrante, tratto unico, senso poi amphibious. Non si può riusare l’indice di una casella nascosta come seconda risposta. choices.1 contiene amphibious. S01/03/04/05/06/09, 9 K1, cambiare beneficio o numero di tratti lascia damageType o traitTwo nella mappa e nell’array. PC2 e bloodline-mutation.json, contratto K1. Un talento, due dipendenze. Da verificare se il dato rimasto produce anche effetti.
6. **Focalizzati residui, medio se utilizzabili, occasionale.** M01/12 Advanced School Spell, R11 Initiate Warden. Togli e Svuota al passo, anche a risorse spese per i Maghi. K1 rileva spellcasting.focusSpells diverso da prima (10 misure). Due fonti osservate. PC pp. 155, 198, 203. Verificare l’elenco attivo e l’ordine prima di concludere che la magia sia lanciabile.

7. **Vindicator, medio e sistematico dal 5°.** Ranger con la Dedizione, ottenere Trackless Journey. War of Immortals, sezione Vindicator e vindicator.json prevedono l'alternativa fra terreno urbano e naturale. Non trovo la casella della scelta nel piano. Una variante in catalogo, R07/08/09. Nessuna misura al 5° nel giro originario. Il nuovo controllo in scelte richiede entrambe le alternative e la risposta. La verifica del solo salvataggio di R07 non prova il selettore.
8. **Energy Ward, medio, vincolato a un uso.** S06, un errore in scelte. Dopo una magia di energia diversa da un trucchetto scegliere uno degli otto tipi per la resistenza 4 + rango fino all'inizio del prossimo turno, una volta per turno (energy-ward.json). Il lettore cerca anche fra le scelte degli effetti situazionali, zero menu. Una sola definizione, riutilizzata anche fra i talenti aggiuntivi d'archetipo. Serve la scelta all'uso. Non va imposta una risposta definitiva quando si prende il talento.
9. **Cambio di classe, basso se resta solo in archivio, raro.** S01 al 1°, cambiare classe e tornare. K1 richiede che, dopo riapertura, il PG coincida con quello iniziale. Differiscono builtForClassId, focusSpells e rituals. Un caso al di fuori dei Maghi, da riprodurre separatamente dal libro di MR1. Non è dimostrata una perdita di accesso a una magia.
10. **Scelte con buchi, basso se la mappa è integra.** S03/04 al 20°, scegliere il beneficio di Bloodline Mutation e riaprire subito. K3 vede cambiare feats.29.choices.2, due misure. La serializzazione di un indice vuoto produce null. Controllare insieme al punto 5. Il caso è distinto dal talento del Credo. Un talento osservato qui, stessa famiglia di array condizionali.

Le priorità tengono conto del blocco del PG prima di ogni altra misura. I punti 5–10 includono rischi da confermare in UI. La differenza fra due archivi da sola non prova un effetto di gioco. Le fonti dei contratti sono locali. PC indica Player Core, PC2 Player Core 2. Non ho modificato l'app.

## Copertura prima delle correzioni

Giro 52731392827, punta privata ade88cbb1. Ho incrociato gli ID dei progressi di bancobs2 con le eccezioni dei singoli lavori e con il piano. Nel vecchio bancomr1 erano già presenti Familiar e il requisito del compagno. Le misure sono quelle del giro, non una previsione di quante diventeranno verdi. M, R, B, S e C abbreviano wizard, ranger, barbarian, sorcerer e cleric. I numeri degli scarti sommano livelli, viste, semi o chiavi a seconda dello strato. Le stesse cause attraversano più strati.

| Strato | PG su 156 | Scarti | Spiegazione |
|---|---:|---:|---|
| Scheda | 0 | nessuna misura | Sulle macchine 3, 9, 7, 21, 35 falliscono rispettivamente S02, M02, M06, M10, M09 durante la costruzione del campione. Il titolo Viking Shieldbearer identifica la prova contenitore. Nessuna delle cinque raggiunge il ciclo di verifica. |
| Browser | 0 | nessuna misura | Il workflow richiede la matrice salvataggio verde, con tutti i copioni completi e rigenerabili. Lavoro saltato. |
| Salvataggio | 156 | 24 | 24 copioni interrotti su dieci parti, spiegati sotto. |
| Numeri, situazioni | 156 ciascuno | 1017, 529 | Per i venti PG interrotti conta un errore iniziale per strato. Non hanno venti livelli misurati. |
| Pannelli, rimozione, copie, apertura | 136 ciascuno | 8324, 37, 6, 23 | Mancano gli stessi venti PG. |
| Comandi | 132 | 4809 | I venti più M01/04/05/08. Attesa di una finestra sul pulsante di plasmaggio. |
| Stato | 130 | 112 | I venti più S03/10/11/12/16/17 in coda alle parti interrotte. |
| Oggetti | 119 | 840 | I venti più M01/03/04/05/08/12 con adattatore senza sottoclasse e S03–06/09–13/16–17 in coda. |
| Offerta, proprietà | 108 ciascuno | 0, 13 | I venti più 28 rimasti dietro una costruzione fallita. |
| Scelte | 103 | 18 | Come offerta più M03 con Spell Mastery e R06, B09/24 e S12 nella sua stessa parte. |

I 28 aggiuntivi di offerta, proprietà e scelte sono R05, B02/06/07/08/10/11/12/13/15/21/22/23/25/26/27, S01/03/04/05/09/10/11/13/14/15/16/17. Le liste indicano l'unione degli assenti. Se nella stessa parte ci sono due PG guasti può emergere solo il primo. La differenza fra gli insiemi si spiega con le eccezioni e la posizione nella parte. Nessun timeout globale necessario per spiegarla.

### Le venti costruzioni interrotte, per prima causa nota

| PG | Causa minima | Attribuzione |
|---|---|---|
| M02/07 | L1 Improved Familiar Attunement dà Familiar, poi Pet interno. L'atteso omette la catena. | Banco |
| M06, S07/08 | Familiar al 10°, 8°, 2°. Il banco cerca le domande di un Pet acquistato per conto suo. | Banco |
| M09/10 | L1 Runelord non acquisito. | App MR4 |
| M11 | Druid Dedication al 2° insegna Nature. Al 7° il piano chiede ancora addestrato. | Banco |
| R03/04 | Favored Prey non offre il ramo. | App MR8 |
| R07/08/09 | Il banco cerca una divinità chiamata “variante 0/1/2”. | Banco |
| R10/12 | Requisito Animal Companion. | App, nuovo |
| B01 | Scouring Rage all'8°. | App BS18 |
| B16/17 | Bloodrager senza l'addestramento di partenza. Medicine esperto al 17° o al 5° non è offerto. | App BS3 |
| S02 | L20 Bloodline Mutation, posizione di una domanda nascosta. | Vedi analisi delle scelte |
| S18 | L1 Aquatic Adaptation dà Breath Control, assente dall'atteso. | Banco |

**Salvataggio.** Non c'è una causa sola. Alle venti costruzioni si aggiungono M03/04/05 e C04 (null già assegnato). Per M06 il primo errore nel salvataggio è invece il gesto del ramo. Quindi 19 arresti di costruzione, quattro rami di Rooted Wisdom senza gesto e uno schema JSON. Il controllo si ferma prima della pubblicazione della parte. Nessuna modifica alle condizioni di successo, alla verifica della punta o alla rigenerazione dei copioni.

**Correzione dell'isolamento.** Un'eccezione di costruzione conserva ID e stack. Il caso guasto non chiama la funzione di completamento. Le prove continuano con gli altri PG e falliscono sull'elenco degli interrotti, oltre che sugli scarti reali. Lo stesso criterio vale per un'eccezione durante la misura. Il recupero non trasforma in copertura una costruzione fallita e non protegge da un processo ucciso o da un timeout Vitest dell'intero file.

## Lettura degli scarti

Rinvii ai rilievi già assegnati del [primo rapporto MR](banco-mago-ranger-codex.md) e del [primo rapporto BS](banco-barbaro-stregone-codex.md). Restano nei rispettivi lavori MR1–10, BS1–18, le scelte nulle del Credo, Colpo Reattivo sotto il 9° e i testi già in seguito. Le altre regole di riferimento sono [Mago](https://2e.aonprd.com/Classes.aspx?ID=39), [Ranger](https://2e.aonprd.com/Classes.aspx?ID=36), [Barbaro](https://2e.aonprd.com/Classes.aspx?ID=57) e [Stregone](https://2e.aonprd.com/Classes.aspx?ID=62). Per la persistenza e la presentazione valgono [contratti](../certificazione/contratti.md) e gli effettivi controlli della UI.

### Pannelli e comandi

| Scarti | Causa, esempio minimo e responsabile |
|---:|---|
| 3920 | Banco. Sui 49 nuovi PG arrivati ai pannelli, venti livelli per due lingue, la riga Classe era attesa vuota. Ogni coppia mancante/in più vale due. Ora sono richiesti tutti e quattro i nomi localizzati. |
| 2640 | Banco. Sei Maghi, da uno a dieci ranghi. Lo stato di ogni preparazione è nella casella sulla sua riga. Intestazione senza caselle, controllo separato della Sorgente divina e contatore aggregato ancora richiesto per gli spontanei. |
| 720 | Banco. Split Slot e Spell Combination, 656 e 64. La seconda riga ha un comando per aggiungere o lanciare, senza tiro proprio. L'assenza del comando rimane errore. |
| 240 | Banco. Ranger con animale, carta di classe distinta da pets[], titolo con input e segnaposto localizzato. |
| 712 | Banco. S03, Blur scelto con Arcane Evolution è distintivo per il giorno. Controllare anche ogni rango pubblicato. |
| 24 | Banco. Heal, Harm e Summon negli slot ristretti, rango in h5 anziché nell'ID del gruppo. |
| 68 | Testi. Elemental Fury in italiano. |

Nei 4809 scarti comandi, 3600 riguardano il registro delle finestre. Il Mago ha cinque schede, Ranger e Stregone quattro, Barbaro quattro più una con le esplosioni. Altri 396 riguardano il badge del Chierico, 320 Battaglia e 76 Versatile. In entrambi i casi era sempre attesa Guarigione. Altri 172 sono risorse non previste, per esempio Drain Bonded Item con uno o due usi, Linked Focus e Greater Vital Evolution. Distinguere il periodo giornaliero da Bloodline Conduit per incontro. Sei titoli del compagno differiscono per i due punti finali.

I rimanenti 635 si distribuiscono tra piano 359, tab 159, Equipaggiamento 60, Incantesimi 26, scheda 15, Talenti 6, Azioni 6 e Actions 4. Del piano, 256 letture riguardano il testo del privilegio contenitore (112 Bloodline, 96 Instinct, 40 Hunter’s Edge, 8 Arcane School), 48 il repertorio di descrizioni della casella wizard-school. Ora si cerca la descrizione della scuola nella lista delle scuole e quella della sottoclasse per il contenitore. Restano sotto controllo il lessico, i paragrafi e gli elenchi. “Non hai scelto di diventare un incantatore” è italiano anche se classificato come inglese. “Danni non-weapon”, “Unarmored” e i nomi inglesi nelle risorse non si risolvono cambiando il lettore delle frequenze. Nessuna nuova eccezione di testo.

### Numeri

- Dei 1017 scarti, 20 sono le interruzioni, 614 sono dei sei Maghi arrivati in fondo. Il controllo del libro distingue fonte, appartenenza al curriculum della scuola o del ramo, quantità per rango e assenza di anticipazioni. Entrano un trucchetto, due magie di primo rango e poi una per nuovo rango fino al 9°. Teoria Unificata ha la propria magia libera in più. Il lettore dei preparati controlla separatamente numero, appartenenza al libro, unicità e posto di scuola. Le scelte libere possono appartenere allo stesso menu. MR1/2/3/5/9 restano errori, inclusi i focalizzati mancanti. M12 non deve sommare i due trucchetti della Dedizione al limite della voce di classe. I 20 Riflessi di M12 appartengono al retaggio.
- Ranger, 157 misure. 40 MR10 al 13°–20°. R11 ha 76 letture dei gradi più quattro delta perché il primo incantesimo del custode attiva la progressione. R05 ha 35 misure di Sopravvivenza dopo Greenwatch Initiate e due di Superior Sight. Verificare anche la competenza e l'iniziativa.
- Barbaro, 97 misure. B02 Animal Skin 22, B07 Invulnerable Rager 15 per l'armatura pesante che segue la media, B12 Ponygait Centaur 20 ai Riflessi, B23 Android 40 fra Diplomazia ed Esibizione. Queste ultime tre cause sono del banco.
- Stregone, 129 misure. S15 Fenice 42 e S04/05 doni secondari 56 riguardano il repertorio e i ranghi di BS5. I 6 ranghi di Divine e Primal Evolution sono BS12. Cinque delta di Bloodline Mutation richiedono resistenza 20 al tipo scelto in S03/04/05/06/09. New Moon Sarangay di S16 modifica i PF di stirpe per tutti i venti livelli. I totali per classe comprendono solo PG completi.

### Situazioni

529 in tutto. Detratte 20 interruzioni, rimangono 509 misure.

- Banco, 276. Dragon’s Rage Wings di B07/19/20 (206) e Titan’s Stature di B11 (70). La medesima regola richiede due condizioni congiunte e appare sotto ognuna. Si risale al predicato di una sola regola per tipo nei dati integrati. Due occorrenze nello stesso gruppo continuano a fallire.
- Banco, 27. I 21 scarti legati all'attivazione dell'Ira comprendono cinque di B02 (anche Unstoppable Juggernaut porta la resistenza da 3 + Cos a 8 + Cos), il cambio di Colpi dell'Animale, i danni di classe, i tipi, il +2 di Ingombro di Adrenaline Rush e i tre TS di Draconic Arrogance che valgono solo contro emozioni. Comprendono anche l'attivazione indiretta da Follow-Up Assault di B04. Altre cinque letture di B11 richiedono Goffo 1 da Giant's Stature. S04 ha Conductive Weapon, attacco 5 → 6 sulla sola copia scelta.
- App, 194 modificatori sui focalizzati (51 S10, 50 S11, 45 S15, 48 S16), sei trucchetti di S06/09/10/11/15/16 già in BS7 e sei resistenze di B03/04/06/08/09/13 già in BS8.

### Contratti, scelte e proprietà

- **Oggetti K7, 840.** C04 vale 65 riaperture con null già in carico. Le altre 775 misure di abilità o Velocità sono di B02–15, B18–21, B23–27 e S01/14/15. Si riproducono anche con una semplice armatura che non dà bonus all'abilità. Il banco assumeva una stirpe e un retaggio fissi anziché la coppia del copione. Ora l'adattatore usa l'origine effettivamente pianificata. Il Mago usa la casella della scuola anche per montare la scheda iniziale. Questo non completa l'intero oracolo indipendente di classe.
- **Stato K5, 112.** I 96 di C03/04/07/10 sono nel seguito del Credo. Dieci riguardano gli slot spesi sopra. M03 perde una misura dei posti riservati riprendendo Spell Mastery senza rifare le quattro scelte. M12 perde la maschera quando si toglie l'ultima Dedizione valida. B10/21 danno quattro esiti per il comando rifiutato e il talento mai tolto. Sudden Charge e Acute Vision dipendono da Fury, si modifica la fonte. Le ultime sei misure riguardano azioni del banco.
- **Apertura K3, 23.** C04 vale 14. Quattro B10/21 come in K5. Due S03/04 riguardano il buco nelle scelte al 20°. M12 dà anche una ripresa impossibile senza chiudere. Due misure su salvataggi mutilati dal banco sono Experienced Tracker di Greenwatch Initiate (R05) e Conceal Spell di Cunning Trickster Mask (M12). Sono concessioni scritte alla presa. K3 documenta già lo stesso limite per Ladro e Bardo. Registro aggiornato da 60 a 62, esclusivamente per la perdita artificiale del tipo talento senza percorso di rigenerazione. Non si applica al salvataggio normale, alle altre copie o alle voci RIDATE. Nessuna deroga per PG.
- **Copie K4, 6.** M01/08 quattro misure. Il posto di talento scelto da chi ha Teoria Unificata o Experimental Spellshaping vive nel salvataggio anche se ha grantedBy. M12 due differenze di customSlot sulla maschera, sia a posto vuoto sia dopo aver tolto la copia. Per il gesto a mano si cerca un posto realmente libero. Se il secondo scarto resta, verificare l'identità della copia rimossa prima di attribuirlo all'app.
- **Rimozione K1, 37.** Nove di Bloodline Mutation, dieci dei focalizzati, una di S01. Sei Maghi al cambio di classe conservano una differenza su wizardSpellbook, cinque al cambio di scuola su magie del libro e focalizzati. Da ricontrollare con MR1. Altre sei sono la mancata prova di sottoclasse per M01/03/04/05/08/12. K1 e gli scenari K2 ora usano wizard-school per la scuola invece di chiedere una classSpecialization inesistente. Restano obbligatori il confronto delle risposte e quello dei derivati.
- **Proprietà, 13.** Otto del Credo. M03 e S12 perdono le scelte di Spell Mastery e Occult Evolution perché il banco riprende il talento senza ripristinare il menu dedicato. M12 ha due casi di dipendenza e copia. Cunning Trickster Mask richiede Druid Dedication oppure Wizard Dedication. Il banco verifica che nessuna alternativa sia rimasta prima di accettare la rimozione dipendente. Una differenza di ordine di M08 con Counterspell resta da controllare dopo la correzione della fonte. Non ho escluso le differenze di ordine dal confronto.
- **Scelte, 18.** Otto di B14 sul requisito di Scouring Rage (BS18), una di S06 su Energy Ward. Cinque sulle scuole di M01/04/05/08/12 con elemental-school non riconosciuta (MR4), due su Teoria Unificata M08 (MR2) e due risposte ancora aperte di Druid Dedication M12. Per queste ultime il banco prenota Nature, sceglie dopo la presa effettiva e considera le sostituzioni. Spell Mastery si misura dalle scelte sulla voce. Offerta non ha scarti registrati nei PG completati.

### Ripresa e prossima esecuzione

Il primo intervento utile è un nuovo giro. Le parti di scheda devono mostrare un avanzamento anche quando il primo PG si interrompe. Le misure mai raggiunte potrebbero dare altri rossi. Per il browser occorre prima risolvere anche tutti i blocchi di salvataggio dell'app. Il giro usa un ingresso in scripts/giro-banco che riusa il kit QA e aggiunge ramo, maestria e specialità. Per questi gesti ripete anche i confronti a ogni salvataggio e le due riaperture. Il comando autonomo di scripts/qa non è stato modificato e non esegue questi gesti nuovi. Non ci sono dati inventati per chi non arriva al 20°.

La [ricetta](../certificazione/aggiungere-una-classe.md) include i controlli di isolamento, scelte alla fonte, risorse, lettori e copioni. Sul Mago la fonte è Player Core, pp. 195–198. Il banco verifica la regola del curriculum scelto. L'automazione della futura UI per selezionare le magie del libro e i trucchetti preparati richiederà i nuovi comandi dell'app. Nessuna concessione automatica dell'intero menu è considerata corretta.

## Test visti rossi prima del fix

- Giro 52731392827, in particolare scheda.cert.test.ts nella prova Viking Shieldbearer, salvataggio.cert.test.ts nella certificazione dei salvataggi, gli strati e i contratti nelle tabelle sopra. Ho usato i registri del giro come riproduzione iniziale, senza rilanciare il giro sul PC.
- In locale le nuove asserzioni di regoleClasse.test.ts (fra cui “K7 legge scuola e origine della rotazione”) e stampato.test.ts (“il Mago stampa il nome e le caselle per preparazione”) su scuola in K7, PF del Sarangay e nome Mago hanno fallito prima della modifica. Per parte.test.ts e libro.test.ts il primo errore era il modulo ancora assente, quindi non una prova di regressione sul comportamento. I casi su Pet, voto, congiunzione e ingresso browser sono stati aggiunti insieme al codice.
- salvataggio.cert.test.ts, prova “certifica i salvataggi” con una sola parte su 156 alla volta. M02 ha esposto prima Pet figlio, poi il posto di nono rango al 17° per Detonate Magic del corso dei Cascade Bearers. Dopo le correzioni M02 e R07 arrivano al 20°, una prova verde per esecuzione e undici fuori filtro. Nessun altro PG pesante eseguito per estendere la copertura.
- Prove mirate di parte, regoleClasse e stampato, 51 verdi. Node su browser.test.mjs e finale.test.mjs in sequenza, uscita zero. Verifica TypeScript senza emissione sui file modificati del banco con programma in memoria, nessuna diagnostica prima dell'aggiornamento del contatore del registro. Controllo completo riservato alla CI.

- test:guardie: rosso in 754 s. Una sola esecuzione con --skip-audit e --ignore-scripts per usare i dati già presenti senza rigenerarli. Principale 6453 verdi, 33 saltati e un errore in src/i18n/itDictionaryEnglishScan.test.ts, controllo dei valori italiani brevi identici all'inglese. cleric.fontVersatile è “Versatile” in en.ts e it.ts alla riga 181 già in ade88cbb1, verificato con git grep. Nessuna modifica in src/i18n. Isolati 15 verdi.
- check:delegato verde rispetto ad ade88cbb1, con --no-tsc e senza audit. 44 file nel perimetro, 11 file di test vicini verdi, fixture QA verde, ESLint senza errori o nuovi avvisi su 37 file. Quindici prove pesanti del banco rinviate al giro CI. git diff --check pulito.

## Altri lettori controllati

Piano e caselle figlie, azioni della sessione, copione, traduttore dei gesti, menu di classe, comandi di pannello, scheda, stampa, pagina quattro, tiri, risorse e salvataggio. Per i nomi ho confrontato i due ruoli della riga, pulsante e intestazione. Per le magie ho distinto concessione, libro, voce d'archetipo, preparazione e disponibilità del posto. Per gli effetti con più condizioni ho controllato il predicato della regola e il gruppo mostrato.

## Checklist

1. Rossi e prove nate insieme al codice distinti sopra.
2. Nessuna nuova stringa dell'app. Attese IT e EN per intestazioni e comandi.
3. I testi misti restano segnalati, senza escludere i nomi inglesi in blocco.
4. Risoluzione tramite catalogo o slug della voce. Non provate tutte le coppie slug e ID.
5. Soglia e anticipazione nel libro, salvataggi fino al 20°. Salti e ritorni completi da rimisurare in CI.
6. Verifiche sulle situazioni attivate e sulle condizioni congiunte. Nessuna nuova voce situazionale dell'app.
7. Nessun valore derivato scritto nell'inventario.
8. Lettori per desktop e mobile. Nessuna verifica visiva reale a 1440 e 375.
9. Controllo dei duplicati per gruppo e dei trucchetti distinti. Restano separati seconda riga e tiro.
10. Somma dei dodici conteggi non nulli verificata, 15 752. Le quantità misurano scarti e non difetti indipendenti.
11. Description complete e riscontro nei manuali disponibili, fonti richiamate sopra. Nessun testo di manuale trasferito nel repo.
12. Il secondo esame di M02 ha rivelato due ostacoli dopo il primo. Il controllo dei salvataggi distingue interruzioni, gesto mancante e schema.
13. Casi omologhi e portata osservata elencati per causa. Le corrispondenze testuali nel catalogo sono candidati.
14. Test mirati locali. Suite, build, audit, tsc -b e giro completo omessi come richiesto.
15. Lettori elencati nella sezione precedente. L'ingresso browser è limitato al giro CI.
16. Verificati distinzione delle fonti, posti di copie e chiavi delle condizioni. Nessuna modifica a localStorage dell'utente o a chiavi React.

## Non verificato

Servono la CI a 156 PG, il browser reale, il nuovo flusso di selezione del Mago, i contratti sotto i blocchi e una verifica di gioco degli effetti residui. Lo schema K7 indipendente di classe rimane parziale. Nessuna percentuale di successo dopo il fix è ricavabile da due riproduzioni locali. Nessun commit.
