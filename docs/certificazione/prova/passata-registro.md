> Rivista dal revisore Claude e decisa dal coordinatore: vedi prova-metodo.md §2-§3

# L12 · Passata completa del registro prima del congelamento

Base `56e85cbc5`. Ho confrontato le righe di [BUG-REGISTRO](../../BUG-REGISTRO.md) con il [perimetro della prova](../prova-metodo.md#2-perimetro), i §2.3–2.4 del [progetto](../progetto-banco.md) e l’[atteso di Ladro e Bardo](../atteso-ladro-bardo.md). La verifica è documentale, senza leggere i controlli del banco né eseguire test. Nessuna previsione.

Ho contato una volta ciascun ID. Per le righe miste basta un sintomo raggiungibile e la tabella indica quale parte riprodurre. Considero anche le opzioni offerte, i passaggi di livello, le situazioni e la resa delle stesse voci a schermo. Seguo le 11 dedizioni del Truffatore Mistico indicate nel brief e quella del Vendicatore. Per Multitalented considero la scelta e la concessione del talento umano, senza estendere il pilota agli altri percorsi d’archetipo che il §2 ha già escluso. Per il repertorio considero le righe, i dettagli e i numeri degli incantesimi accessibili, fino alla formula proposta. La gestione successiva di una creatura evocata e la simulazione dei dadi sono percorsi separati.

## Segnalazioni sulle 60 voci

Le voci restano tutte nel gruppo originario. I rimandi sono ai diff di correzione, anche quando il registro usa il nome di un lotto.

| Bug | Riscontro per il congelamento |
|---|---|
| B041 | Il commit `389b6844c` è pertinente. Il sintomo è invertito se «non tolto» si legge come penalità mancante. Il test dello stocco in `damageBreakdown.test.ts` conferma che il difetto era sottrarre 2 con Indebolito 2 anche usando Des. Con For la penalità resta. |
| B201 | `18d11ce83` tratta solo categorie di armature e armi. È `02a5f6332` a propagare il grado alle abilità nella lista. Esempi nel pilota sono Vicious Critique e Tumbling Theft. |
| B210 | `49b738271` e `82c918ec6` portano la riserva del Maestro a **1** escludendo Lingering Composition. L’atteso D6 la vuole a **2**. La correzione coerente è `19c204d0a`, già fra i supplementari, che toglie l’esclusione. Evitare di contare due volte lo stesso caso. |
| B232 | Prima di `78dec3a4b`, `ensureAvengerDedication` concedeva già la dedizione nel posto di classe del 2°, ma la inseriva anche al 1°. Per il Ladro il difetto da reinserire è la concessione anticipata. Il test del nuovo meccanismo verifica l’assenza al 1° e la presenza al 2°. B215 riguarda invece il tipo di posto. |
| B260 | `78dec3a4b` contiene solo Archwizard’s Spellcraft nella tabella delle descrizioni. La voce Spell Repertoire e il trattamento dei segnaposto in `classFeatureDescriptionsIt/_comuni.ts` arrivano con `cddc953d5`. |
| B299 | Le spunte dell’Inno su incantesimi e TS nascono in `7b27a534d`. `efdf984f2` le trova già presenti e corregge il legame col tiro, le duplicazioni e la copertura dei singoli TS, inclusi B052 e B053. |
| B599 | **Fuori proposto.** In `d79d02008` cambiano solo i produttori di Druido e Comandante. Per il Ladro cambia solo il test. Il racket concede correttamente al 1° e il [report del lotto](../../report/sf2-livello-slot.md) lo conferma. |
| B667 | La correzione del conteggio a piano nascosto e del contatore è `52653e2ab`. `e161182ce` aggiunge il test desktop e modifica il campo mobile di B668. |
| B686 | `70c14f00c` uniforma i talenti e il titolo a **Polimata**, nome della musa già presente. La difformità precedente è fra musa e famiglia rinominata **Poligrafo** da `8906a93df` (B717). Tenere distinti i due stati storici. |

Altri due riferimenti ora identificabili per le righe senza hash sono `32a8c769f` per B160 (musa Truffatore e prerequisito, PR #78) e `cddc953d5` per B267 (`characterAtLevel.ts`). Non sono ulteriori segnalazioni.

## Nuovi candidati dentro

Le sigle di «Serve» seguono il §3 della prova. B indica gli strati di base e le proprietà, S le situazioni, O l’ordine delle copie e le rimozioni, N nomi e prerequisiti, C i comandi e W il solo browser.

| Bug | Sintomo in breve | Correzione | Strato | Serve | Perché è dentro |
|---|---|---|---|---|---|
| B001 | La riserva spesa si riempie dopo discesa, ricarica e risalita | `1a77efff1`, `1033f2bee`, `c7f74994b` | proprietà | O | Conservazione dei punti spesi quando sparisce l’ultima fonte, caso limite della rimozione in B006. Occorre arrivare a massimo zero. |
| B009 | Spegnendo una condizione restano le sue conseguenze | `7451da82b` | proprietà | S | La spunta che imposta una condizione deve usare la stessa rimozione con concessioni della scheda. |
| B010 | Togliere Morente non dà Ferito e a zero PF si torna coscienti | `1660733bd` | numeri | S | Cambia la catena di condizioni e i valori visibili sul PG. |
| B012 | Grado dell’innato calcolato con la tradizione sbagliata | `d429200ee` | numeri | B | Bardo con innato arcano umano, per esempio Shory Aeromancer. Il diff passa al miglior grado comune, in direzione opposta alla frase del registro. |
| B014 | La riga conserva la variante precedente dell’incantesimo | `d429200ee` | scheda | C | Force Barrage è occulto. Cambiare le azioni deve aggiornare la formula nella riga del repertorio. |
| B021 | Guarendo da zero PF resta Privo di sensi | `01413de50` | proprietà | S | La condizione può avere una fonte diversa da Morente. |
| B022 | Curare Ferite lascia Morente o Privo di sensi | `01413de50` | proprietà | S | Percorso di Medicina del PG, anche con talenti di cura. |
| B023 | Ferito non aumenta Morente all’ingresso e manca il tetto | `cb2087e12` | numeri | S | La combinazione modifica il valore della condizione. |
| B030 | Condannato non riduce il massimo di Morente | `25553b0b5` | numeri | S | Il massimo tiene conto anche del talento generale Diehard. |
| B038 | Prono scompare insieme a Privo di sensi | `993be5f24` | proprietà | S | Si osserva la condizione che resta dopo la rimozione della fonte. |
| B045 | Azioni condivise fra copia di classe e innata | `6677c9eea`, `7066381d8` | proprietà | O | Il Bardo può avere Force Barrage in repertorio e come scelta arcana di Ornate Tattoo. Le due righe hanno fonti distinte. |
| B046 | La scheda nasconde le condizioni derivate | `993be5f24` | scheda | S | La condizione principale e quelle concesse devono essere distinguibili. |
| B049 | La fonte dell’effetto di libreria resta inglese | `2e1f44fb3` | scheda IT | S | Si vede con Inno Coraggioso sul Bardo stesso. |
| B054 | Inno ed Eroismo sommano due bonus di stato ai Colpi | `b137f46a6` | numeri | S | Attivare Eroismo dopo la spunta della composizione cambia il totale del Colpo. |
| B055 | Penalità di stato di condizione ed effetto si sommano | `0f679d595` | numeri | S | Una condizione e un effetto concorrente cambiano la stessa prova o lo stesso Colpo. |
| B065 | Il bonus riservato ai Colpi passa agli attacchi generici | `85d700dd9` | numeri | S | Il Bardo distingue attacco con incantesimo e Colpo. Il selettore specifico non deve alimentare entrambi. |
| B066 | Le condizioni non ne concedono altre | `f2565590f` | numeri | S | Prono e Afferrato devono produrre Impreparato con la conseguente variazione alla CA. |
| B067 | Assordato perde i predicati su iniziativa e prove uditive | `f2565590f`, `024844004` | numeri | S | Percezione, abilità alternativa e prove uditive cambiano l’applicazione del malus. |
| B069 | Selettore esteso a tutti i TS e tipo mancante trattato come stato | `7451da82b` | numeri | S | Il caricamento delle condizioni cambia il cumulo, per esempio per la Velocità con Ingombrato. |
| B070 | Ignorati gli elenchi di selettori nelle condizioni | `5710711d8` | numeri | S | Affascinato e Privo di sensi incidono su più valori della scheda. |
| B071 | Qualificatori dei predicati in inglese | `fd52f693` | scheda IT | S | Le prove di Intrattenere, Artigianato e Medicina hanno condizioni specifiche nel pannello. |
| B075 | Incantesimi del chierico in inglese nella scheda della divinità | `ed4032527` | scheda IT | B | Il Vendicatore e la dedizione del Chierico aprono la scelta della divinità e il suo dettaglio. |
| B081 | Spazio vuoto eccessivo nel selettore talenti mobile | `ed4032527` | solo browser | W | Il difetto separa l’avviso dai risultati nei posti del pilota. |
| B086 | «Initiative Perception» nel pannello italiano | `ed4032527` | scheda IT | S | L’iniziativa basata su Percezione ha un’etichetta situazionale propria. |
| B087 | «Atheists and Free Agents» nel selettore italiano | `ed4032527` | scheda IT | B | Conta la categoria nell’elenco delle divinità offerto dal piano. |
| B091 | La scelta sostitutiva offre abilità già addestrate | `ed4032527` | scelte | B | Il caso «già addestrato» delle dedizioni richiede il confronto dell’intero elenco. |
| B099 | Specialità di Esecutore Virtuoso mostrate come atomi inglesi | `00b2ac571`, `25015797f`, `1f1b8929c` | scheda IT | B | Il talento di abilità apre la scelta del tipo di esibizione. |
| B100 | Termini diversi per le stesse voci delle divinità | `ed4032527` | scheda IT | N | Il dettaglio di più divinità è accessibile nella scelta del Vendicatore. |
| B101 | Valori italiani associati al campo errato della divinità | `ed4032527` | scheda IT | B | L’elenco del Vendicatore comprende le divinità del blocco interessato. |
| B102 | «Negromante» nei contenuti italiani | `ed4032527` | scheda IT | N | Anche Detect Creator, incantesimo occulto di 4° rango, contiene il termine nel testo. |
| B104 | Avviso incoerente sui risultati nell’altra scheda dei talenti | `ed4032527` | comandi | C | La ricerca e il cambio di scheda avvengono durante la scelta del talento. |
| B126 | Taglia assente nella scheda mobile | `944d4416a` | scheda | B | La stirpe fissa Umano dà la taglia visibile nella testata. |
| B127 | Taglia mal disposta nella barra desktop | `944d4416a` | solo browser | W | Stessa informazione della scheda dell’Umano a 1024–1440 px. |
| B135 | «Grado» usato per il rango di incantesimo | `32a8c769f` | scheda IT | B | La correzione del lessico comprende le caselle per rango di Deep Lore del Bardo. |
| B136 | Etichette delle righe incantesimo tagliate su mobile | `32a8c769f` | solo browser | W | Il repertorio usa le righe interessate a 375 px. |
| B141 | «Rank» nell’intestazione del tiro intensificato | `32a8c769f` | scheda IT | C | La finestra aperta dal repertorio deve leggere il nome localizzato col rango. |
| B147 | «trained» nella striscia degli incantesimi | `32a8c769f` | scheda IT | B | La dedizione da incantatore del Ladro mostra il grado nella propria sezione. |
| B151 | Distanze e durate libere ancora in inglese | `32a8c769f` | scheda IT | B | La formattazione comune del dettaglio comprende «see text» anche per incantesimi occulti. |
| B156 | «Rank» residuo nel percorso di intensificazione | `32a8c769f` | scheda IT | C | La tendina in SpellRow e il titolo in GlobalDiceDisplay usano il rango localizzato. Per la parte della finestra coincide con B141. |
| B163 | Statistiche degli innati sovrapposte a 375 px | `32a8c769f` | solo browser | W | La sezione si apre con Magia Minore del Ladro o un innato umano. |
| B177 | «Eidolon Folletto» invece di «Eidolon Fata» | `32a8c769f` | scheda IT | N | L’eidolon è una scelta interna della dedizione dell’Evocatore. |
| B182 | Velocità alterata dai bonus già contati al ricalcolo | `d1eeb0bdc` | proprietà | B | Un talento generale come Fleet deve dare lo stesso valore dopo due ricalcoli. |
| B195 | Accenti sostituiti da punti interrogativi negli incantesimi | `9d5a6680f` | scheda IT | B | Le descrizioni italiane del repertorio provengono dal lotto di traduzioni. Il testo intermedio corrotto precede il commit dei dati. |
| B196 | Manca il posto libero per addestramenti iniziali sovrapposti | `ceee0e050` | scelte | B | Ladro e Bardo combinano abilità fisse con altre fonti iniziali. Va contato il posto di compensazione. |
| B197 | Mancano i gradi nelle armature in Difesa | `18d11ce83` | scheda | B | La classe dà i gradi di base e il talento generale può modificarli. |
| B220 | Conoscenza grezza o con «Lore» ripetuto nel piano | `78dec3a4b` | scheda IT | B | Il piano formatta anche il testo libero di Additional Lore. |
| B230 | Nome di un talento mancante segnalato come prerequisito sconosciuto | `78dec3a4b` | scelte | N | Una catena di talenti del Ladro o del Bardo deve indicare quale predecessore manca. |
| B234 | Il selettore tace il motivo del blocco | `78dec3a4b` | scheda | N | L’avviso e il dettaglio leggono i prerequisiti mancanti di ogni talento di classe. |
| B237 | «Lore subcategory» e tradizione in inglese nelle scelte | `78dec3a4b` | scheda IT | B | La scelta libera di Conoscenza e la tradizione di Magia Minore passano per le etichette del piano. |
| B243 | Il caricamento perde la parte persistente del danno | `78dec3a4b` | numeri | B | Il Ladro può scegliere Ancient Dust fra i trucchetti arcani di Magia Minore. |
| B246 | Pannello stretto, glifi minuscoli e posto bloccato senza spiegazione | `78dec3a4b`, `cddc953d5` | solo browser | W | Il Vendicatore ha un posto bloccato al 2°. Il primo diff aggiunge il dialogo e dispone le spunte, il secondo allarga i glifi. BF7 è il ricontrollo. |
| B249 | Il trucchetto intensificato perde il modificatore | `78dec3a4b` | numeri | B | Ancient Dust di Magia Minore cambia rango col Ladro. Qui il passaggio da isolare è l’intensificazione dopo il caricamento. |
| B250 | Danno persistente presente solo nel testo | `99e8d204f`, `194738de9` | scheda, numeri | B | Il Bardo può scegliere Whispers of the Void. Nel secondo diff il danno persistente varia in base all’esito del TS e al rango. |
| B251 | Dettaglio dei trucchetti con danno non aggiornato | `78dec3a4b` | scheda | B | Il Bardo intensifica i trucchetti automaticamente. Riga e dettaglio devono mostrare lo stesso rango. |
| B252 | Manca la spiegazione per rango di Deep Lore | `cddc953d5` | scelte | B | Il talento del Bardo Enigma apre scelte di repertorio con un testo per ciascun rango. |
| B255 | Graffe e annotazioni residue nelle descrizioni | `78dec3a4b`, `cddc953d5` | scheda | B | Il testo di talenti, privilegi e incantesimi del piano passa dal parser comune. |
| B256 | «Salvezza» ripetuto dopo Tempra | `cddc953d5` | scheda IT | B | I testi delle prove con annotazione di TS compaiono anche nelle descrizioni degli incantesimi. |
| B257 | Nome italiano ma descrizione inglese del privilegio | `cddc953d5` | scheda IT | B | Sono presenti tabelle specifiche di Ladro e Bardo, oltre alle voci condivise. |
| B258 | I dadi spariscono nella descrizione italiana | `cddc953d5` | scheda IT | B | Il parser deve conservare i dadi nelle carte del piano. Il difetto intermedio è confluito nella correzione in blocco. |
| B259 | Doppioni e formule irrisolte nei testi | `cddc953d5` | scheda IT | B | Descrizioni di talenti e incantesimi includono danni, livello e prove di base. |
| B262 | Paragrafi delle descrizioni appiattiti nella finestra | `cddc953d5` | scheda | B | Si osserva la struttura del dettaglio di un privilegio del pilota. |
| B268 | Filtri e comandi coperti nel selettore mobile | `cddc953d5` | solo browser | W | Interessa il selettore aperto da un posto del piano, escluso il catalogo separato. |
| B270 | Prerequisiti delle dedizioni e competenze in inglese | `14f5d4d14` | scheda IT | N | Le scelte multiclasse presentano requisiti di caratteristica e magia anche quando il racket consente una deroga. |
| B271 | Il talento da sostituire soddisfa i requisiti del suo sostituto | `cc54e3155` | scelte | N | Riaprendo un posto di classe il piano deve valutare le alternative senza l’occupante. |
| B275 | Conoscenza di un terreno non riconosciuta | `b3df6c38d` | scelte | N | Efficient Explorer e Ambush Tactics sono talenti di abilità di 4°. |
| B277 | La dedizione di Multitalented sfugge al conteggio | `62eba31b5` | proprietà | O | L’Umano sceglie una dedizione tramite un talento di stirpe. Conta la registrazione della scelta al 9°. |
| B278 | Rimozione della dedizione fallita con identificativo Foundry | `853187468` | proprietà | O | Togliere una concessione deve aggiornare il conteggio sia con slug sia con identificativo Foundry. |
| B282 | Un innato statico recupera l’uso al ricalcolo | `14e225b7` | proprietà | B | Shory Aeromancer concede all’Umano un uso giornaliero di Fly. |
| B287 | Talenti aggiuntivi assenti dall’elenco dell’archetipo | `21e5f2ff4` | scelte | B | La tabella comprende i cinque del Vendicatore, da Twin Takedown al 4° a Improved Twin Riposte al 16°. |
| B291 | Categorie e predicati poco leggibili in italiano | `004e9818d` | scheda IT | B | Il selettore a schede e le etichette dei talenti sono comuni alle due classi. |
| B295 | Schede delle finestre di classe mal disposte su mobile | `2d7ed65bd` | solo browser | W | La regola comune delle schede interessa anche le finestre del pilota. |
| B298 | Il bonus generico agli attacchi manca agli incantesimi | `accd9e8ea` | numeri | S | Un incantesimo d’attacco del Bardo deve ricevere il bonus generale pertinente, distinto da quello per i soli Colpi di B065. |
| B307 | Formula grezza prima di scegliere la specialità di esibizione | `0613d9b5d` | scheda IT | B | Il pannello di Esecutore Virtuoso legge la scelta ancora vuota. Il diff filtra proprio il riferimento irrisolto. |
| B309 | «?» al posto del simbolo ordinale nei ranghi | `c6ec440d7` | scheda IT | B | Nel repertorio occulto rientrano Exchange Image e Seize Identity. |
| B312 | «Negromanzia» negli editti e anatemi | `c6ec440d7` | scheda IT | N | Le divinità selezionabili dal Vendicatore espongono i testi interessati. |
| B315 | Nomi italiani uguali per voci distinte | `cbf69bfb` | scheda IT | N | La rinomina riguarda anche Soothe nel repertorio e Slay del Vendicatore. |
| B316 | La cura a PF positivi non sveglia | `3f60704a` | proprietà | S | Si osserva Privo di sensi prima e dopo la cura. |
| B317 | Privo di sensi resta dopo danni che lasciano PF positivi | `3f60704a` | proprietà | S | Il PG perde PF rimanendo sopra zero. Cambia la condizione risultante. |
| B318 | Manca la segnalazione di morte quando il tetto scende a zero | `3f60704a` | scheda | S | Condannato si confronta con il massimo di Morente, anche con Diehard. |
| B319 | Nessun risveglio a PF invariati | `096e7a16` | proprietà | S | Un danno assorbito dai PF temporanei o una cura al massimo devono comunque aggiornare la condizione. |
| B320 | Curare Ferite a PF pieni non sveglia | `2325ab59` | proprietà | S | L’azione di Medicina deve produrre lo stesso evento della cura nella finestra dei PF. |
| B325 | Parentesi esterne residue sulla formula dell’incantesimo | `a49c3f70e` | scheda | C | Per Holy Host del Bardo la [riproduzione desktop](../../report-fix/qa-finale-desktop.md) osserva la formula ricavata dal testo nel titolo del pulsante Danno. |
| B328 | Requisito di lancio di un incantesimo non riconosciuto | `4fc54fdc` | scelte | N | Shory Aerialist dell’Umano ammette la capacità di lanciare Fly, che il Bardo può avere in repertorio. |
| B329 | Gli slot spesi si ricaricano riaprendo la scheda | `15cd7b08` | proprietà | C | Si spende uno slot del Bardo e si riapre il personaggio. |
| B330 | Uno slot speso torna libero dopo la perdita temporanea del rango | `378529fc` | proprietà | B | Il Bardo perde e riacquista ranghi nel percorso di livello. |
| B331 | La discesa e risalita di livello cura il personaggio | `378529fc`, `bf265e6c` | proprietà | B | Si confrontano PF correnti e massimi delle due classi con danno pregresso. |
| B340 | «Lv» residuo nell’interfaccia italiana | `8926c451`, `07dd666c` | scheda IT | B | La scheda e i selettori riportano il livello dei talenti. |
| B342 | A 768 px la scheda è vuota | `267bbaad` | solo browser | W | A questa larghezza spariscono sia il piano sia i valori del personaggio. |
| B343 | Schede troncate nella barra desktop | `267bbaad` | solo browser | W | La barra comune dà accesso a talenti e incantesimi del pilota. |
| B346 | Contrasto insufficiente per «Classe» e «Azioni» | `e607cf4e` | solo browser | W | Selettore talenti e intestazione della lista incantesimi. |
| B347 | «Azioni» esce dalla colonna del repertorio | `03687ef4` | solo browser | W | La lista del Bardo usa quella colonna a 1024–1440 px. |
| B350 | Etichette delle scelte e gradi di abilità illeggibili | `11d83205` | solo browser | W | Sono le righe del piano e le sigle di competenza della scheda. |
| B351 | A 768 px scelte e statistiche troppo piccole o tagliate | `062762fe` | solo browser | W | Riguarda il contenuto della scheda dopo la correzione di B342. |
| B354 | «Cleric» nell’intestazione italiana degli incantesimi d’archetipo | `55aaaa63` | scheda IT | B | Il Truffatore Mistico può scegliere la dedizione del Chierico. |
| B357 | Nomi duplicati fra traduzioni curate e dati italiani | `404be6a2` | scheda IT | N | La correzione comprende Fleet, talento generale. |
| B358 | «Cancella» spezzato nel gestore dei PF temporanei | `1a516346` | solo browser | W | Il Bardo può avere PF temporanei, per esempio da False Vitality. |
| B359 | Statistiche magiche della dedizione sovrapposte | `1a516346` | solo browser | W | La sezione del Truffatore Mistico mostra la competenza e i valori a 375 px. |
| B361 | A 768 px tagliate Velocità e iniziativa | `062762fe` | solo browser | W | Entrambi sono valori della testata della scheda. |
| B362 | Nel selettore resta il vecchio filtro e si può scegliere oltre livello | `3d202957` | comandi | C | Il cambio di categoria modifica i livelli ammessi durante la scelta di un talento. |
| B364 | Magia Minore conserva il trucchetto della vecchia tradizione | `64da4cc5`, `7b0a0a62` | scelte, numeri | B | È un talento del Ladro. Cambiare tradizione deve aggiornare validità e incantesimi concessi. |
| B365 | Selettore del contesto d’iniziativa tagliato a 1024 px | `d9330603` | solo browser | W | Riguarda la scelta dell’abilità di iniziativa del PG. |
| B368 | Un’unica riga visibile con il dettaglio talento aperto | `11d83205` | solo browser | W | Il selettore mobile serve tutti i posti dei talenti. |
| B385 | La CA ignora il grado di armatura ottenuto da un talento | `af1a8dc5d` | numeri | B | Il talento generale di competenza nelle armature modifica il grado che la CA deve usare con quella categoria. |
| B415 | «Spargimento» e «Schizzo» per lo stesso tratto | `055cc70e` | scheda IT | N | La descrizione di Sudden Swarm è accessibile nella lista occulta. |
| B416 | L’anteprima del danno del Colpo ignora l’Inno selezionato | `8954e97c`, `885fde40` | scheda | S | La composizione del Bardo modifica la formula mostrata prima del tiro. |
| B427 | Punteggiatura duplicata nei titoli del piano | `16a48676` | scheda IT | B | Le righe figlie uniscono etichetta e domanda del talento. |
| B432 | Distanze in piedi mescolate ai metri | `b37e1451`, `44d1e111` | scheda IT | B | Righe degli innati e testi italiani degli incantesimi del repertorio. |
| B446 | Nomi diversi per vitalità e danno spirituale | `99e8d204f` | scheda IT | N | Il registro lo dava aperto. La tabella comune successiva allinea etichette e formule, anche per gli incantesimi. |
| B491 | Oggetto concesso da talento assente | `90ff1914c` | proprietà | B | Pilgrim’s Token è un talento di abilità. Il test storico usa un Umano che lo prende al 1° e sale al 6°. |
| B494 | I TS ignorano i cambi di grado di successo | `03e700be1` | numeri | S | Evasive Reflexes del Ladro e Performer’s Heart del Bardo figurano nel diff. Anche Breath Control usa la regola. |
| B501 | Una divinità santificata basta a dare il tratto ai Colpi | `a93306600` | numeri | S | Il Vendicatore sceglie una divinità senza essere Campione. Si confrontano i tratti del Colpo. |
| B525 | Velocità di volo con etichetta verbale nella testata | `2780e86c3` | scheda IT | S | Fly è occulto e anche innato di Shory Aeromancer. Il difetto è nella resa della velocità attiva. |
| B532 | Velocità di volo senza unità nel pannello | `0910969fd` | scheda IT | S | La riga dell’effetto di volo deve esplicitare la distanza nella lingua della scheda. |
| B536 | Tempo di lancio senza unità | `9ebb2ef06` | scheda IT | B | Il formato del costo in azioni è condiviso dal repertorio. Non occorre scegliere Palla di Fuoco. |
| B586 | Durate a fine turno, incontro o sostenute mostrate male | `613fa2bc8`, `9c7a8f5f4`, `bd65ebea8` | scheda | S | Il testo di durata di un effetto attivo è leggibile sul PG, anche per un effetto sostenuto del repertorio. |
| B588 | Articolo errato davanti alle aree di effetto | `428cc881d`, `f3ca415b8` | scheda IT | B | Il parser compone il testo delle aree nelle descrizioni, anche quando il modello di area ha un’etichetta. |
| B598 | Le opzioni leggono i gradi del livello finale | `d8974780c` | scelte | B | La base di calcolo delle scelte, per esempio Natural Skill dell’Umano, deve escludere gli aumenti successivi al posto. |
| B603 | «1 piede cubo» nel testo dell’area | `1bc11627d`, `b0cdba487` | scheda IT | B | Approximate è un trucchetto occulto. Il diff ne modifica la descrizione. |
| B633 | Una copia futura blocca il talento concesso dalla specializzazione | `6939b9833` | proprietà | O | Le muse del Bardo usano le concessioni di specializzazione, anche se la prova storica usa l’Investigatore. |
| B634 | La copia tardiva riavvia il conteggio della dedizione | `6939b9833` | proprietà | O | Stessa coppia di B632, dedizione del racket e copia manuale. Qui si osservano il conteggio e l’avviso di irregolarità. |
| B652 | Il comando ± dopo la digitazione applica due livelli e due avvisi | `2a8f1a89a` | comandi | C | Sul telefono si passa dal livello scritto a quello richiesto dal pulsante. |
| B654 | Si perde il livello digitato trascinando fuori dal pulsante | `1d479dd0a` | solo browser | W | Il gesto sul campo di livello mobile lascia una bozza senza applicarla. |
| B655 | Pulsanti ± abilitati sul livello precedente | `1d479dd0a` | comandi | C | La bozza a 1 o 20 determina quale comando di livello è disponibile. |
| B656 | Uscire e rientrare sul pulsante applica due volte la bozza | `ff5d47f7d` | solo browser | W | L’ordine degli eventi di puntatore o tocco cambia gli aggiornamenti di livello. |
| B657 | Trascinare da + a − blocca l’applicazione del livello | `7f0642227` | solo browser | W | Il livello del piano resta vecchio dopo il rilascio sull’altro comando. |
| B658 | Un clic secondario fa saltare la conferma del livello | `7f0642227` | solo browser | W | Conta il mancato cambio di livello all’uscita dal campo mobile. |
| B659 | Il comando ± resta attivo dopo la perdita di focus della finestra | `241d29b48` | solo browser | W | Il gesto interrompe l’applicazione del livello al personaggio. |
| B660 | Ctrl o Meta più clic produce due aggiornamenti | `cd514abed` | solo browser | W | Il campo e il pulsante applicano separatamente la bozza di livello. |
| B661 | Perdita di focus dopo il rilascio esterno applica la bozza zero o due volte | `cd514abed` | solo browser | W | La sequenza di eventi altera il numero di cambi di livello. |
| B668 | Il livello cambia dopo la prima cifra | `e161182ce` | comandi | C | Digitando un livello a due cifre il piano attraversa un livello non richiesto. |
| B673 | Il pulsante di Lenire dice «Danni» e «senza tipo» | `d7436ef0c` | scheda IT | C | Lenire è nel repertorio occulto. La finestra è quella aperta dalla sua riga. |
| B676 | Il titolo del selettore mostra il livello della copia errata | `d31946552`, `4f2c19175` | comandi | C | Si può riaprire lo stesso talento di abilità ripetuto a livelli diversi. |
| B678 | Il dettaglio mobile perde note e parte del valore del talento | `d4c1ecdbe`, `80b32803b` | scheda | C | La lista dei talenti deve conservare il contenuto della riga scelta nel piano. |
| B682 | «+-1» sul d20 di un Colpo | `c6bd01567` | scheda | S | Una penalità di condizione può portare il modificatore sotto zero. Si isola il segno, escluse le leghe. |
| B685 | Pulsanti degli incantesimi allargati da una regola mobile | `38ca8772e` | solo browser | W | La regola colpiva anche i comandi del repertorio del Bardo. |
| B695 | Stato degli slot in inglese e senza totale | `8ceed44a6` | scheda IT | B | Le righe per rango del Bardo mostrano disponibili e totale. Si isola il contenuto del controllo. |
| B698 | Durata inglese ed etichetta «Danni» per Lenire | `8ceed44a6` | scheda IT | B | Il dettaglio del repertorio mostra durata e cura prima del tiro, distintamente da B673. |
| B700 | Parole spezzate sui pulsanti Incantesimi | `de2d5d2d3`, `38ca8772e` | solo browser | W | La barra mobile delle azioni del Bardo usa queste colonne. |
| B707 | Motivo del prerequisito mancante leggibile solo nel titolo al passaggio del mouse | `a4e44542a` | solo browser | W | Nella lista di classe il motivo esiste già ma resta nascosto sulla riga disabilitata. Qui si osserva il testo in chiaro nella riga, distinto dal dettaglio di B234. |
| B714 | Grado dell’arma abbreviato in inglese | `1632614f9` | scheda IT | B | La riga del Colpo mostra il grado concesso dalla classe anche senza armamenti speciali. |
| B718 | «Spellshape» grezzo nel dettaglio italiano | `8ceed44a6` | scheda IT | B | Il Bardo ha talenti col tratto, per esempio Harmonize. |
| B746 | Condizione identificata dallo slug visibile ma senza effetti | `c6549c47f` | numeri | S | Il lettore delle condizioni derivate deve trattare Prono e Impreparato come le corrispondenti voci Foundry. Il registro segnala il caso come latente. |
| B764 | Sapere Bardico resta addestrato con Occultismo leggendario | `fd2669436` | numeri | B | La musa Enigma dà il talento. Il grado deve aggiornarsi dopo gli aumenti di Occultismo. |
| B765 | Un addestramento successivo produce un grado in più ai livelli precedenti | `7f5ea9a8b` | numeri, scelte | B | L’aumento di Intelligenza e le abilità di dedizione hanno un livello di acquisizione. Non occorre cambiare retaggio. |
| B785 | Mancano le alternative per eidolon e patrono | `77639693c` | scelte | B | Due dedizioni del Truffatore Mistico. Per distinguere la voce da B771 usare la Strega con l’abilità della tradizione già addestrata. |
| B811 | Due concessioni dello stesso livello si danno credito a vicenda | `0805695d2`, `a658ad5a0` | scelte, numeri | O | Al 1° il Ladro umano può abbinare Quah Bond per Natura alla dedizione del Druido del racket. L’ordine non deve generare due sostituzioni. |
| B813 | «Fishing Lore, non attiva» nella scheda italiana | `0805695d2` | scheda IT | B | La funzione comune formatta le Conoscenze salvate quando la scelta non vale più. Interessa il ripiego sul nome completo, anche se il test originario usa Lion Blade. |
| B818 | La sostitutiva offre l’altra abilità già concessa dall’eidolon | `6b35189cb` | scelte | B | Il Truffatore Mistico può scegliere la dedizione dell’Evocatore con una sola abilità già addestrata. Occorre confrontare le opzioni offerte. |

### Casi da distinguere prima del congelamento

- Per B001 la riserva deve scendere a zero perché viene meno l’ultima fonte. Con una fonte permanente si verifica solo il normale cambio di livello. Per B385 occorre indossare un’armatura della categoria appena appresa.
- B141 e B156 condividono il titolo del tiro. Per il secondo caso isolare la tendina di intensificazione. B785 si distingue da B771 sulla scelta del patrono.
- Per B746 e B813 resta da documentare il percorso che produce rispettivamente la condizione con lo slug e la Conoscenza sostitutiva inattiva. Li ho mantenuti fra i candidati per la funzione comune che legge quei valori.

## Nuovi fuori

Ogni ID compare sotto un solo motivo. Per le righe con più sintomi la tabella indica il motivo principale.

| Motivo | Voci |
|---|---|
| La correzione riguarda altre classi o specializzazioni e richiede privilegi, modali, impulsi o talenti che il pilota non ottiene. | B002, B008, B013, B015, B016, B019, B020, B024, B025, B026, B027, B028, B035, B040, B043, B044, B047, B048, B051, B056, B057, B058, B060, B061, B063, B064, B072, B073, B085, B089, B092, B093, B096, B103, B114, B122, B123, B133, B146, B149, B180, B183, B186, B187, B189, B190, B191, B206, B207, B208, B209, B211, B212, B213, B218, B219, B221, B229, B235, B236, B238, B239, B240, B248, B253, B261, B292, B300, B303, B304, B305, B308, B334, B336, B338, B341, B344, B345, B348, B376, B377, B384, B387, B388, B389, B390, B391, B392, B393, B396, B397, B398, B399, B402, B403, B404, B405, B407, B409, B410, B411, B412, B413, B414, B417, B422, B426, B428, B430, B431, B440, B444, B482, B490, B496, B512, B513, B514, B515, B517, B518, B519, B520, B521, B526, B528, B539, B542, B562, B620, B621, B622, B623, B624, B625, B626, B627, B628, B629, B630, B631, B662, B663, B671, B721, B723, B728, B736, B747, B754, B758, B761, B762, B772, B781, B783, B823 |
| Occorrono altri archetipi, talenti successivi alla dedizione, slot di rango da incantatore d’archetipo o combinazioni di dedizioni fuori dal pilota. | B003, B005, B077, B080, B082, B088, B090, B094, B095, B097, B107, B108, B109, B110, B112, B113, B115, B118, B119, B121, B125, B158, B159, B179, B184, B185, B188, B198, B223, B225, B226, B231, B233, B241, B245, B264, B276, B279, B290, B332, B333, B337, B339, B360, B419, B435, B436, B437, B445, B489, B591, B592, B600, B670, B672, B720, B739, B749, B751, B756, B757, B759, B760, B767, B787, B788, B789, B790, B791, B792, B793, B794, B795, B797, B798, B799, B800, B802, B803, B805, B806, B807, B808, B810, B812 |
| La prima dedizione era già letta. Per alzare il grado degli innati serve una voce aggiuntiva con competenza superiore o un’apparizione dell’Animista. | B017 |
| Occorrono altre stirpi, retaggi o background, anche come residuo di una stirpe precedente. | B037, B084, B111, B128, B131, B145, B157, B172, B173, B203, B286, B288, B499, B531, B589, B590, B596, B602, B617, B709, B719, B722, B814 |
| Occorrono oggetti, armature, rune o operazioni d’inventario indipendenti dalle concessioni del pilota. | B004, B007, B032, B079, B083, B098, B116, B117, B120, B130, B137, B139, B144, B148, B150, B152, B161, B164, B165, B166, B168, B169, B204, B242, B272, B273, B274, B281, B310, B311, B324, B371, B372, B373, B374, B375, B382, B394, B400, B401, B408, B418, B423, B429, B433, B443, B493, B495, B497, B498, B502, B503, B530, B681, B697, B731, B732, B733, B734, B735, B738, B740, B741, B742, B743, B744, B745 |
| Servono regole varianti, contenuti personalizzati o un cambio di classe o stirpe a personaggio già costruito. | B068, B132, B134, B153, B154, B167, B170, B171, B175, B194, B285, B370, B438, B750, B801, B804, B809 |
| La formula, il predicato o la combinazione di fonti del difetto manca nelle opzioni accessibili al pilota. | B011, B018, B034, B042, B059, B062, B202, B205, B321, B322, B323, B326 |
| La fonte dell’effetto, la formula di movimento o il tipo di bonus richiesto è esterno alle concessioni e agli incantesimi del pilota. | B155, B289, B488, B492, B524, B529, B534, B540 |
| Servono condizioni salvate due volte con identificativi diversi o chiavi estranee ai nomi di condizione. | B033, B039 |
| Sono operazioni di sessione GM, gestione dell’incontro, offerte fra alleati o bestiario. | B192, B193, B293, B294, B296, B449, B450, B451, B452, B453, B454, B455, B458, B459, B460, B462, B464, B470, B471, B472, B473, B474, B475, B476, B522, B523, B568, B606, B607, B729, B730, B752, B753 |
| Si tratta della gestione di compagni, creature evocate o statistiche e testi dei mostri. | B142, B162, B174, B314, B457, B467, B485, B486, B487, B507, B508, B509, B510, B687, B688, B689, B690, B691, B748 |
| Il selettore del riposo e l’azione Prendere in Prestito un Incantesimo Arcano esulano dalle scelte del pilota. | B138, B313 |
| Il problema riguarda i dadi liberi, il pannello di lancio o l’esecuzione del tiro oltre la formula proposta. | B254, B269, B421, B448, B463, B465, B478 |
| Sono funzioni del catalogo generale, della stampa o della copia del blocco statistiche. | B029, B074, B076, B105, B143, B355, B481, B737 |
| Sono migliorie di navigazione, orientamento, accessibilità o prestazioni a parità di voci, valori e scelte. | B181, B265, B349, B425, B442, B666, B677, B683, B693, B696, B699, B701, B702, B704, B705, B706, B711, B712, B816 |
| Servono accesso, sincronizzazione, importazione, condivisione o condizioni particolari di avvio e salvataggio. | B178, B283, B284, B461, B484, B544, B545, B546, B547, B548, B549, B550, B551, B553, B554, B555, B556, B557, B563, B564, B565, B566, B570, B608, B637, B638, B639, B640, B641, B642, B643, B644, B645, B646, B647, B648, B649, B650, B651, B674, B679, B680, B692, B716 |
| Il problema riguarda strumenti, test, compilazione, inizializzazione o distribuzione indipendenti dalle scelte del pilota. | B106, B129, B176, B263, B297, B366, B369, B424, B434, B441, B447, B456, B468, B469, B477, B479, B480, B483, B505, B506, B511, B516, B541, B543, B552, B558, B559, B560, B567, B569, B587, B593, B594, B595, B604, B605, B612, B613, B614, B635, B636 |
| Il comportamento è voluto, non riprodotto o privo di un difetto reinseribile nel percorso descritto. | B031, B140, B224, B266, B306, B335, B367, B420, B535, B538, B726 |

## Conteggio finale

Il registro passa da B772 a B780. Sono 772 righe fino a B772 e 48 da B780 a B827. Nella tabella originaria dei fuori ho espanso l’intervallo B571–B585 e contato solo la colonna delle voci.

| Righe lette | Già in elenco | Già fuori | Nuovi dentro | Nuovi fuori |
|---:|---:|---:|---:|---:|
| 820 | 60 | 56 | 148 | 556 |

**60 + 56 + 148 + 556 = 820**. Nessun ID mancante o ripetuto fra i quattro gruppi. Le nove segnalazioni sulle 60 voci iniziali lasciano invariato il conteggio.
