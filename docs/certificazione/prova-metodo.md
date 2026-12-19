# Prova del metodo del banco di certificazione (lotto L12)

**Chi legge:** il coordinatore e la sessione che esegue la prova. Chi implementa i lotti L0-L11 non apre questo file: i controlli del banco restano classi generiche, non disegnate sui bug qui elencati. Il progetto del banco è in [progetto-banco.md](progetto-banco.md).

## 1. Protocollo

1. Ramo `claude/cert-prova` dal ramo del banco finito. Un file `docs/certificazione/prova/Bxxx.patch` per bug: la modifica minima che rimette il difetto nel codice di oggi.
2. Ogni patch ha un **testimone**: il test nato con la correzione torna rosso (o, se non c'è, una riproduzione scritta). Senza testimone la patch non si usa.
3. Ogni patch è **rivista da un'altra sessione** contro il commit di correzione (minima e fedele) prima dell'esecuzione.
4. Elenco, perimetro e previsione si **congelano con un commit** prima del primo lancio; l'hash va nel resoconto. **Dopo il congelamento il denominatore non cambia:** un bug previsto per l’esecuzione senza patch accettata o senza testimone conta come verde (non preso) ed è elencato a parte con il motivo.
5. **Prima di ogni patch il banco intero è verde sulla stessa punta**, senza patch; l'hash della punta va nel resoconto. Un banco rosso o instabile si corregge prima, non si usa.
6. Una patch alla volta: si lancia tutto il banco, si annota l'esito e quale strato, si toglie.
7. Un rosso conta **solo se è pertinente**: fallisce un controllo del banco e la sua differenza riguarda la voce toccata dal difetto. Errori di compilazione o di caricamento ed eccezioni generiche non contano (salvo che il difetto storico fosse proprio quell'eccezione). La pertinenza la giudica il **revisore indipendente della prova** (non chi ha scritto la patch né chi ha implementato il banco), con questa regola, scritta prima del giro; nel dubbio decide il coordinatore, e il dubbio va nel resoconto.
8. Non contano come rosso istantanee registrate dal codice già corretto: vedrebbero qualunque differenza e gonfierebbero la soglia.
9. La prova la esegue una sessione che non ha implementato il banco.

**Ruoli.** Codex prepara patch e testimoni in una sessione a contesto pulito, senza memoria del banco costruito in altre sessioni e senza aprire `src/certificazione/`, `scripts/giro-banco/` o `scripts/qa/certificazione.mjs`. Il revisore Claude confronta ogni patch con il commit di correzione (§1.3). Dal 20/12/2026 Gemini, a contesto pulito, giudica la pertinenza dei rossi. La riserva è una sessione Claude a contesto pulito che non ha rivisto le patch. Il brief del giudice riporta i punti 7 e 8 prima del giro. Per l’esecuzione vale il punto 9.

## 2. Perimetro

**Regola:** dentro ciò che il generatore (§2.3-2.4 del progetto) può raggiungere e che si può osservare anche solo nel browser: classe, racket o musa e tutto ciò che concedono (comprese le 11 dedizioni multiclasse del Truffatore Mistico e quella del Vendicatore, con le loro scelte), talenti di classe, di abilità, generali e della stirpe fissa, con tutte le loro scelte, e i meccanismi che usano (abilità e Conoscenze, repertorio, composizioni, debilitazioni, condizioni).

**Che un bug «non può emergere» lo decide chi congela l'elenco, non chi stima la previsione**: una voce esclusa per questo motivo gonfierebbe la quota.

La prima ricerca per parole ha individuato 60 candidati. La [passata completa](prova/passata-registro.md) copre tutti gli 820 ID del [registro](../BUG-REGISTRO.md) alla base `56e85cbc5`. Dopo la revisione, le decisioni del coordinatore del 19/12/2026 valgono per le voci originarie e per le nuove.

- **R1.** Restano dentro anche le voci osservabili solo nel browser (W). La capacità del banco di rilevarle non determina il perimetro.
- **R2.** Sono esclusi i gesti anomali di puntatore e tocco sul campo del livello, come i casi di fuoco B571–B585. I comandi normali (cifre e ±) di B652, B655 e B668 restano dentro.
- **R3.** Prima del congelamento escono come non reinseribili B195 e B258 (difetto mai committato), B746 e B813 (nessun percorso nel pilota) e B210 (comportamento corretto). Il supplementare `19c204d0a` resta fuori dal conteggio.
- **R4.** Nel dubbio si include la voce per evitare di gonfiare la quota. B322 e B326 entrano perché il repertorio occulto contiene formule con `max(…)` e prodotti, per esempio in Phantasmal Killer ed Enervation. Il valutatore storico non è stato provato.
- **R5.** B807 e B808 entrano perché il criterio «già addestrato» di `5d803c4c5` vale anche per le dedizioni del pilota. Le due patch sono distinte fra loro e da B811 (§3).
- **R6.** B599 esce perché la correzione non modifica il comportamento del Ladro.

### Fuori

Le prime otto righe raccolgono le 56 esclusioni originarie. Seguono le 13 esclusioni decise in revisione e le 552 confermate dalla passata. I gruppi numerati rinviano alle righe della tabella [Nuovi fuori](prova/passata-registro.md#nuovi-fuori), nello stesso ordine. Il numero tra parentesi è il totale dopo i quattro trasferimenti in N.

| Motivo | Voci |
|---|---|
| Talenti di archetipo presi liberamente (fase successiva) | B050, B124, B200, B228, B386, B504, B755, B763, B766, B768, B770, B815, B819, B825, B826, B827 |
| Altre stirpi, retaggi, background (fase successiva) | B327, B601, B615, B616, B708, B715, B769 |
| Sessione GM e offerte degli alleati | B466 |
| La correzione non tocca né il Bardo né le dedizioni (verificato sui diff: B379 e B380 cambiano il repertorio per le classi Stregone e Oracolo, il Bardo aveva già 2 al 10° rango; B383 solo per la classe Psichico; le dedizioni usano il ramo degli slot d'archetipo) | B379, B380, B383 |
| La correzione riguarda solo il Taumaturgo | B395 |
| Non reinseribili | B247 (import rimosso), B724 (coperto, nessun codice), B725 (codice non usato), B078 (mai riprodotto) |
| Sola tastiera, navigazione, migliorie d'uso | B527, B533, B571-B585 (fuoco), B609, B610, B669, B694, B703 |
| Oggetti, non classe | B500, B727 |
| Gesti anomali sul campo del livello, compresi trascinamento, clic modificato e perdita di fuoco | B654, B656, B657, B658, B659, B660, B661 |
| Non reinseribili perché il testo corrotto e la scomparsa dei dadi sono rimasti nell’albero di lavoro | B195, B258 |
| Non reinseribile perché nessun percorso del pilota salva per slug una condizione con effetti numerici | B746 |
| Non reinseribile perché le abilità sostitutive delle dedizioni del pilota escludono le Conoscenze | B813 |
| Non reinseribile perché la riserva a 2 del Maestro registrata come difetto è corretta | B210 |
| La correzione cambia Druido e Comandante, per il Ladro aggiunge solo un test | B599 |
| Altre classi o specializzazioni | Passata, gruppo 1 (157) |
| Altri archetipi, talenti, slot o combinazioni di dedizioni | Passata, gruppo 2 meno B807 e B808 (83) |
| Innati con una fonte ulteriore o un’apparizione | Passata, gruppo 3 (1) |
| Altre stirpi, retaggi o background | Passata, gruppo 4 (23) |
| Oggetti, armature, rune e inventario indipendenti dal pilota | Passata, gruppo 5 (67) |
| Varianti, contenuti personalizzati o cambio di classe o stirpe | Passata, gruppo 6 (17) |
| Formule, predicati o combinazioni di fonti assenti | Passata, gruppo 7 meno B322 e B326 (10) |
| Effetti, movimento o bonus esterni al pilota | Passata, gruppo 8 (8) |
| Condizioni duplicate o con chiavi estranee | Passata, gruppo 9 (2) |
| Sessione GM, incontro, offerte e bestiario | Passata, gruppo 10 (33) |
| Compagni, evocazioni e mostri | Passata, gruppo 11 (19) |
| Riposo e prestito di un incantesimo arcano | Passata, gruppo 12 (2) |
| Dadi e tiro oltre la formula proposta | Passata, gruppo 13 (7) |
| Catalogo, stampa e copia del blocco statistiche | Passata, gruppo 14 (8) |
| Navigazione, orientamento, accessibilità o prestazioni | Passata, gruppo 15 (19) |
| Accesso, sincronizzazione, importazione, condivisione, avvio e salvataggio | Passata, gruppo 16 (44) |
| Strumenti, test, compilazione, inizializzazione e distribuzione | Passata, gruppo 17 (41) |
| Comportamento voluto, non riprodotto o senza difetto reinseribile | Passata, gruppo 18 (11) |

**Totale del registro** — 58 in A + 141 in N + 621 fuori (inclusi i non reinseribili) = 820 ID distinti.

## 3. Elenco congelato (199 bug)

La colonna **Serve** indica i controlli necessari. **B** comprende i quattro strati e le proprietà della fase 9, **S** la matrice delle situazioni, **O** l’ordine delle copie, la rimozione e la ripresa, **N** i nomi e i prerequisiti, **C** il giro dei comandi a schermo e **W** il solo browser. La sigla N in questa colonna è indipendente dall’insieme N.

### Insieme A (58 bug, tutti da eseguire)

**Revert** riporta la simulazione originaria con `git merge-tree`. Tutte le 58 simulazioni sulle 60 voci iniziali davano conflitto. «ns» indica che manca una simulazione per il riferimento attuale, anche quando il commit è stato corretto in revisione. Per le correzioni unite in un ramo comune il riferimento può essere il commit di unione. **Prev.** conserva la previsione originaria per ogni voce (§4).

| Bug | Sintomo in breve | Correzione | Revert | Strato | Serve | Prev. | Difetto da reinserire |
|---|---|---|---|---|---|---|---|
| B006 | Tolta una dedizione resta un residuo nella riserva di focalizzazione | `43c2024d` | conflitto | proprietà | O | no | come sintomo |
| B036 | Riga di Percezione resta con Furtività per l'iniziativa | `7451da82` | conflitto | scheda | S | forse | come sintomo |
| B041 | Indebolito riduce anche i danni basati su Des del Ladro | `389b6844c` | conflitto | numeri | S | sì | Con il racket Ladro, Indebolito N sottrae N nella riga e nel tiro dei danni di un Colpo in mischia accurato che usa Des. |
| B052 | Doppia spunta TS paura (Inno di libreria + Bardo) | `efdf984f` | conflitto | scheda | S | forse | come sintomo |
| B053 | Spunta nascosta su tutti i TS se il bonus è solo a Volontà | `efdf984f` | conflitto | numeri | S | no in B | come sintomo |
| B160 | Truffatore/Ingannatore misti e prerequisiti in inglese | `32a8c769f` | ns | scheda IT | B | forse | come sintomo |
| B199 | You're Next mostra predicati grezzi | `d47136077` | conflitto | scheda IT | B | sì | come sintomo |
| B201 | «expert in X and Y» non soddisfatto | `02a5f6332` | ns | scelte | N | forse | La separazione su « and » non propaga il grado alla seconda abilità, che risulta mancante in Vicious Critique e Tumbling Theft. |
| B214 | Avenger, Minor Magic, Strong Arm assenti | `e6020ae7` | conflitto | scelte, numeri | B | sì | come sintomo |
| B215 | Avenger: posto al 2° errato | `c761c554` | conflitto | scelte | B | sì | come sintomo |
| B216 | Sneak Attack e voci di classe in inglese | `c761c554` | conflitto | scheda IT | B | sì | come sintomo |
| B217 | Contrasto dei bollini (anche del Ladro) | `c761c554` | conflitto | solo browser | W | no | come sintomo |
| B222 | General Training: talento libero doppio | `78dec3a4` (E6) | conflitto | scelte | B | sì | come sintomo |
| B227 | Avenger e Vindicator Dedication con lo stesso nome italiano | `78dec3a4` | conflitto | scheda IT | N | no in B | come sintomo |
| B232 | La Dedizione dell’Avenger compare in anticipo | `78dec3a4b` | conflitto | scelte | B | sì | Al 1° il Ladro Avenger ha già tra i talenti salvati la voce bloccata di 2° livello della Dedizione. |
| B244 | Descrizioni delle muse in inglese | `78dec3a4` | conflitto | scheda IT | B | sì | come sintomo |
| B260 | `@Localize` grezzi nel repertorio del Bardo | `cddc953d5` | ns | scheda IT | B | sì | Senza la voce Spell Repertoire in `_comuni.ts`, il dettaglio italiano del Bardo mostra `@Localize[…]`. |
| B267 | Prerequisiti valutati al livello del PG e non del posto | `cddc953d5` | ns | scelte | N | forse | come sintomo |
| B280 | Prerequisito «talento A or B» non riconosciuto | `f42d1cebb` | conflitto | scelte | N | forse | come sintomo |
| B299 | Inno Coraggioso su di sé senza effetto su incantesimi e TS paura | `7b27a534d` | ns | numeri | S | sì | Per l’Inno su sé stesso mancano le spunte sui tiri d’incantesimo e sul TS contro paura. Isolare la loro assenza da B052 e B053. |
| B301 | Condizioni non applicate ad attacco e CD degli incantesimi | `b01ed9267` | conflitto | numeri | S | sì | come sintomo |
| B302 | CD di classe nelle finestre senza condizioni | `cb084a0c` | conflitto | scheda (parità) | S | sì | come sintomo |
| B352 | Voce Discorde: danno sonoro non applicato | `8ba46ca5` | conflitto | numeri | S | sì | come sintomo |
| B353 | Assurance con due nomi italiani diversi | `55aaaa63` | conflitto | scheda IT | N | forse | come sintomo |
| B356 | «Assurance» in inglese in due descrizioni | `53c3e2ee` | conflitto | scheda IT | B | sì | come sintomo |
| B363 | Tendina del piano torna al valore vecchio | `8a67d8a9` | conflitto | comandi | C | no in B | come sintomo |
| B378 | Slot del Bardo fermi scendendo di livello | `cd23cc8f` | conflitto | proprietà | B | sì | come sintomo |
| B381 | Eroismo non sale sulle abilità addestrate | `589beb91` | conflitto | numeri | S | no in B | come sintomo |
| B406 | Contatore degli incantesimi distintivi a capo (375) | `4f236a4e` | conflitto | solo browser | W | no | come sintomo |
| B439 | «(solo se: Courageous Anthem)» in italiano | `fa04b9a4` | conflitto | scheda IT | B | sì | come sintomo |
| B537 | «Medium Short» nella scelta di competenza armature | `945ee209` | conflitto | scheda IT | B | sì | come sintomo |
| B561 | CSS delle liste abilità nella finestra del Ladro | `5933c7f3` | conflitto | solo browser | W | no | come sintomo |
| B597 | Sotto-scelte dei talenti offerte fino al livello del PG e non del posto | `2d703d2b` | conflitto | scelte | B | forse | come sintomo |
| B611 | «Svuota» toglie un talento concesso da due genitori | `2b23db2f` | conflitto | proprietà | O | forse | come sintomo |
| B618 | Predictive Purchase ignora il livello della fonte | `91a7e38d` | conflitto | proprietà | B | sì | come sintomo |
| B619 | Copia manuale blocca la concessione | `02a67f99` | conflitto | proprietà | O | forse | come sintomo |
| B632 | Copia manuale della Dedizione blocca quella del racket | `6939b983` | conflitto | proprietà | O | forse | come sintomo |
| B653 | Dettaglio aperto sulla copia sbagliata | `2a8f1a89` | conflitto | comandi | C | no in B | come sintomo |
| B664 | Contatore «scelte da fare» con piano vecchio | `e836fbfb` | conflitto | comandi | C | no in B | come sintomo |
| B665 | Annuncio del livello sul piano vecchio | `9ad5a57d` | conflitto | comandi | C | no in B | come sintomo |
| B667 | Conteggio nell'avviso col piano nascosto | `52653e2ab` | ns | comandi | C | no in B | Con il piano nascosto l’avviso sbaglia il numero di scelte e il contatore degli avvisi non aumenta. |
| B675 | Selettore riaperto con il posto precedente | `1901f605` | conflitto | comandi | C | no in B | come sintomo |
| B684 | Rango 9 chiuso nel repertorio a L19-20 | `769e3206` | conflitto | scheda | B | forse | come sintomo |
| B686 | Nome della famiglia Polymath diverso da quello della musa | `70c14f00c` | conflitto | scheda IT | B | sì | I talenti della famiglia Polymath e il titolo del pannello dicono «Poligrafo», la musa «Polimata». |
| B710 | Etichette fuorvianti sulle scelte figlie | `4925dcc7` | conflitto | scelte | (nessuno) | no | come sintomo |
| B713 | Prerequisito di Assurance non tradotto | `8f39f2e3` | conflitto | scheda IT | B | sì | come sintomo |
| B717 | Sinonimi italiani diversi per Polymath | `8906a93df` | conflitto | scheda IT | (nessuno) | no | Ripristinare i nomi precedenti a «Poligrafo», fra cui «Polimatta esoterico», «Poliedrico Impossibile» e «Polimath Finale». |
| B771 | Dedizione dell'Evocatore: manca l'abilità a scelta per quelle dell'eidolon già note | `def936eb3` | conflitto | scelte | B | forse | come sintomo |
| B780 | Dedizione del Chierico: abilità della divinità non addestrata | `def936eb3` | conflitto | numeri, scelte | B | sì | come sintomo |
| B782 | Stessa abilità a scelta presa due volte; una scelta persa | `def936eb3` | conflitto | scelte | B | forse | come sintomo |
| B784 | Dedizione di Druido e Oracolo: abilità dell'ordine o del mistero non addestrata | `def936eb3` | conflitto | numeri | B | sì | come sintomo |
| B786 | Dedizione dello Stregone: nessuna abilità a scelta sotto il talento | `def936eb3` | conflitto | scelte | B | forse | come sintomo |
| B796 | Dedizione dello Stregone: scelte uguali alla stirpe magica risultano gratuite | `def936eb3` | conflitto | scelte | B | forse | come sintomo |
| B817 | Skill Training e Dedizione sulla stessa abilità: poi manca la casella | `c330a65c` | conflitto | scelte | B | no | come sintomo |
| B820 | Dedizione dello Psichico: la scelta di chi è già addestrato addestra tutti | `6353a6e2` | conflitto | numeri | B | sì | come sintomo |
| B821 | Dedizione dello Stregone draconico: manca l'abilità dell'esemplare | `6353a6e2` | conflitto | numeri | B | forse | come sintomo |
| B822 | Dedizione dell'Oracolo della Conoscenza: manca la Lore | `543ee3f0` | conflitto | scelte | B | forse | come sintomo |
| B824 | Dedizione dello Stregone draconico: incantesimi sempre arcani | `6353a6e2` | conflitto | numeri | B | forse | come sintomo |

Dalle 60 voci originarie escono **B210** e **B599**. Per B210 la riserva a 2 del Maestro è corretta. L’esclusione di Lingering Composition che la riduce a 1 è il difetto del supplementare `19c204d0a`. Per B599 `d79d02008` modifica solo un test del Ladro e lascia invariata la concessione del racket al 1°.

Restano supplementari e non contati il Ladro senza racket privo di Colpo Debilitante e Furtivo (`75526d81`, `7eb1ae32`) e la riserva di focalizzazione del Bardo (`19c204d0a`).

### Insieme N (141 bug, 40 da eseguire)

Dai 148 candidati della passata si tolgono sette gesti e quattro casi non reinseribili e si aggiungono le quattro voci di R4 e R5. La colonna **Campione** registra l’estrazione. Per N non si formula una previsione.

| Bug | Sintomo in breve | Correzione | Strato | Serve | Campione |
|---|---|---|---|---|---|
| B001 | La riserva spesa si riempie dopo discesa, ricarica e risalita | `1a77efff1`, `1033f2bee`, `c7f74994b` | proprietà | O | non estratto |
| B009 | Spegnendo una condizione restano le sue conseguenze | `7451da82b` | proprietà | S | non estratto |
| B010 | Togliere Morente non dà Ferito e a zero PF si torna coscienti | `1660733bd` | numeri | S | non estratto |
| B012 | Grado dell’innato calcolato con la tradizione sbagliata | `d429200ee` | numeri | B | sì |
| B014 | La riga conserva la variante precedente dell’incantesimo | `d429200ee` | scheda | C | non estratto |
| B021 | Guarendo da zero PF resta Privo di sensi | `01413de50` | proprietà | S | non estratto |
| B022 | Curare Ferite lascia Morente o Privo di sensi | `01413de50` | proprietà | S | non estratto |
| B023 | Ferito non aumenta Morente all’ingresso e manca il tetto | `cb2087e12` | numeri | S | non estratto |
| B030 | Condannato non riduce il massimo di Morente | `25553b0b5` | numeri | S | non estratto |
| B038 | Prono scompare insieme a Privo di sensi | `993be5f24` | proprietà | S | non estratto |
| B045 | Azioni condivise fra copia di classe e innata | `6677c9eea`, `7066381d8` | proprietà | O | non estratto |
| B046 | La scheda nasconde le condizioni derivate | `993be5f24` | scheda | S | non estratto |
| B049 | La fonte dell’effetto di libreria resta inglese | `2e1f44fb3` | scheda IT | S | sì |
| B054 | Inno ed Eroismo sommano due bonus di stato ai Colpi | `b137f46a6` | numeri | S | non estratto |
| B055 | Penalità di stato di condizione ed effetto si sommano | `0f679d595` | numeri | S | non estratto |
| B065 | Il bonus riservato ai Colpi passa agli attacchi generici | `85d700dd9` | numeri | S | non estratto |
| B066 | Le condizioni non ne concedono altre | `f2565590f` | numeri | S | non estratto |
| B067 | Assordato perde i predicati su iniziativa e prove uditive | `f2565590f`, `024844004` | numeri | S | non estratto |
| B069 | Selettore esteso a tutti i TS e tipo mancante trattato come stato | `7451da82b` | numeri | S | non estratto |
| B070 | Ignorati gli elenchi di selettori nelle condizioni | `5710711d8` | numeri | S | non estratto |
| B071 | Qualificatori dei predicati in inglese | `fd52f693` | scheda IT | S | sì |
| B075 | Incantesimi del chierico in inglese nella scheda della divinità | `ed4032527` | scheda IT | B | non estratto |
| B081 | Spazio vuoto eccessivo nel selettore talenti mobile | `ed4032527` | solo browser | W | sì |
| B086 | «Initiative Perception» nel pannello italiano | `ed4032527` | scheda IT | S | non estratto |
| B087 | «Atheists and Free Agents» nel selettore italiano | `ed4032527` | scheda IT | B | non estratto |
| B091 | La scelta sostitutiva offre abilità già addestrate | `ed4032527` | scelte | B | sì |
| B099 | Specialità di Esecutore Virtuoso mostrate come atomi inglesi | `00b2ac571`, `25015797f`, `1f1b8929c` | scheda IT | B | non estratto |
| B100 | Termini diversi per le stesse voci delle divinità | `ed4032527` | scheda IT | N | non estratto |
| B101 | Valori italiani associati al campo errato della divinità | `ed4032527` | scheda IT | B | non estratto |
| B102 | «Negromante» nei contenuti italiani | `ed4032527` | scheda IT | N | non estratto |
| B104 | Avviso incoerente sui risultati nell’altra scheda dei talenti | `ed4032527` | comandi | C | sì |
| B126 | Taglia assente nella scheda mobile | `944d4416a` | scheda | B | non estratto |
| B127 | Taglia mal disposta nella barra desktop | `944d4416a` | solo browser | W | non estratto |
| B135 | «Grado» usato per il rango di incantesimo | `32a8c769f` | scheda IT | B | non estratto |
| B136 | Etichette delle righe incantesimo tagliate su mobile | `32a8c769f` | solo browser | W | non estratto |
| B141 | «Rank» nell’intestazione del tiro intensificato | `32a8c769f` | scheda IT | C | non estratto |
| B147 | «trained» nella striscia degli incantesimi | `32a8c769f` | scheda IT | B | non estratto |
| B151 | Distanze e durate libere ancora in inglese | `32a8c769f` | scheda IT | B | non estratto |
| B156 | «Rank» residuo nel percorso di intensificazione | `32a8c769f` | scheda IT | C | non estratto |
| B163 | Statistiche degli innati sovrapposte a 375 px | `32a8c769f` | solo browser | W | non estratto |
| B177 | «Eidolon Folletto» invece di «Eidolon Fata» | `32a8c769f` | scheda IT | N | sì |
| B182 | Velocità alterata dai bonus già contati al ricalcolo | `d1eeb0bdc` | proprietà | B | non estratto |
| B196 | Manca il posto libero per addestramenti iniziali sovrapposti | `ceee0e050` | scelte | B | sì |
| B197 | Mancano i gradi nelle armature in Difesa | `18d11ce83` | scheda | B | non estratto |
| B220 | Conoscenza grezza o con «Lore» ripetuto nel piano | `78dec3a4b` | scheda IT | B | sì |
| B230 | Nome di un talento mancante segnalato come prerequisito sconosciuto | `78dec3a4b` | scelte | N | non estratto |
| B234 | Il selettore tace il motivo del blocco | `78dec3a4b` | scheda | N | non estratto |
| B237 | «Lore subcategory» e tradizione in inglese nelle scelte | `78dec3a4b` | scheda IT | B | sì |
| B243 | Il caricamento perde la parte persistente del danno | `78dec3a4b` | numeri | B | sì |
| B246 | Pannello stretto, glifi minuscoli e posto bloccato senza spiegazione | `78dec3a4b`, `cddc953d5` | solo browser | W | non estratto |
| B249 | Il trucchetto intensificato perde il modificatore | `78dec3a4b` | numeri | B | non estratto |
| B250 | Danno persistente presente solo nel testo | `99e8d204f`, `194738de9` | scheda, numeri | B | non estratto |
| B251 | Dettaglio dei trucchetti con danno non aggiornato | `78dec3a4b` | scheda | B | non estratto |
| B252 | Manca la spiegazione per rango di Deep Lore | `cddc953d5` | scelte | B | non estratto |
| B255 | Graffe e annotazioni residue nelle descrizioni | `78dec3a4b`, `cddc953d5` | scheda | B | non estratto |
| B256 | «Salvezza» ripetuto dopo Tempra | `cddc953d5` | scheda IT | B | non estratto |
| B257 | Nome italiano ma descrizione inglese del privilegio | `cddc953d5` | scheda IT | B | sì |
| B259 | Doppioni e formule irrisolte nei testi | `cddc953d5` | scheda IT | B | non estratto |
| B262 | Paragrafi delle descrizioni appiattiti nella finestra | `cddc953d5` | scheda | B | non estratto |
| B268 | Filtri e comandi coperti nel selettore mobile | `cddc953d5` | solo browser | W | non estratto |
| B270 | Prerequisiti delle dedizioni e competenze in inglese | `14f5d4d14` | scheda IT | N | non estratto |
| B271 | Il talento da sostituire soddisfa i requisiti del suo sostituto | `cc54e3155` | scelte | N | non estratto |
| B275 | Conoscenza di un terreno non riconosciuta | `b3df6c38d` | scelte | N | non estratto |
| B277 | La dedizione di Multitalented sfugge al conteggio | `62eba31b5` | proprietà | O | non estratto |
| B278 | Rimozione della dedizione fallita con identificativo Foundry | `853187468` | proprietà | O | sì |
| B282 | Un innato statico recupera l’uso al ricalcolo | `14e225b7` | proprietà | B | non estratto |
| B287 | Talenti aggiuntivi assenti dall’elenco dell’archetipo | `21e5f2ff4` | scelte | B | non estratto |
| B291 | Categorie e predicati poco leggibili in italiano | `004e9818d` | scheda IT | B | non estratto |
| B295 | Schede delle finestre di classe mal disposte su mobile | `2d7ed65bd` | solo browser | W | non estratto |
| B298 | Il bonus generico agli attacchi manca agli incantesimi | `accd9e8ea` | numeri | S | sì |
| B307 | Formula grezza prima di scegliere la specialità di esibizione | `0613d9b5d` | scheda IT | B | sì |
| B309 | «?» al posto del simbolo ordinale nei ranghi | `c6ec440d7` | scheda IT | B | non estratto |
| B312 | «Negromanzia» negli editti e anatemi | `c6ec440d7` | scheda IT | N | non estratto |
| B315 | Nomi italiani uguali per voci distinte | `cbf69bfb` | scheda IT | N | non estratto |
| B316 | La cura a PF positivi non sveglia | `3f60704a` | proprietà | S | non estratto |
| B317 | Privo di sensi resta dopo danni che lasciano PF positivi | `3f60704a` | proprietà | S | non estratto |
| B318 | Manca la segnalazione di morte quando il tetto scende a zero | `3f60704a` | scheda | S | non estratto |
| B319 | Nessun risveglio a PF invariati | `096e7a16` | proprietà | S | sì |
| B320 | Curare Ferite a PF pieni non sveglia | `2325ab59` | proprietà | S | sì |
| B322 | Il valutatore lascia irrisolti `max(a,floor(…))` e `max` con valori negativi | `15c60c807` | numeri | B | non estratto |
| B325 | Parentesi esterne residue sulla formula dell’incantesimo | `a49c3f70e` | scheda | C | sì |
| B326 | I prodotti `X*Y` senza parentesi restano nella formula | `a49c3f70e` | numeri | B | sì |
| B328 | Requisito di lancio di un incantesimo non riconosciuto | `4fc54fdc` | scelte | N | sì |
| B329 | Gli slot spesi si ricaricano riaprendo la scheda | `15cd7b08` | proprietà | C | non estratto |
| B330 | Uno slot speso torna libero dopo la perdita temporanea del rango | `378529fc` | proprietà | B | non estratto |
| B331 | La discesa e risalita di livello cura il personaggio | `378529fc`, `bf265e6c` | proprietà | B | sì |
| B340 | «Lv» residuo nell’interfaccia italiana | `8926c451`, `07dd666c` | scheda IT | B | non estratto |
| B342 | A 768 px la scheda è vuota | `267bbaad` | solo browser | W | non estratto |
| B343 | Schede troncate nella barra desktop | `267bbaad` | solo browser | W | non estratto |
| B346 | Contrasto insufficiente per «Classe» e «Azioni» | `e607cf4e` | solo browser | W | sì |
| B347 | «Azioni» esce dalla colonna del repertorio | `03687ef4` | solo browser | W | non estratto |
| B350 | Etichette delle scelte e gradi di abilità illeggibili | `11d83205` | solo browser | W | non estratto |
| B351 | A 768 px scelte e statistiche troppo piccole o tagliate | `062762fe` | solo browser | W | non estratto |
| B354 | «Cleric» nell’intestazione italiana degli incantesimi d’archetipo | `55aaaa63` | scheda IT | B | sì |
| B357 | Nomi duplicati fra traduzioni curate e dati italiani | `404be6a2` | scheda IT | N | non estratto |
| B358 | «Cancella» spezzato nel gestore dei PF temporanei | `1a516346` | solo browser | W | sì |
| B359 | Statistiche magiche della dedizione sovrapposte | `1a516346` | solo browser | W | non estratto |
| B361 | A 768 px tagliate Velocità e iniziativa | `062762fe` | solo browser | W | sì |
| B362 | Nel selettore resta il vecchio filtro e si può scegliere oltre livello | `3d202957` | comandi | C | sì |
| B364 | Magia Minore conserva il trucchetto della vecchia tradizione | `64da4cc5`, `7b0a0a62` | scelte, numeri | B | non estratto |
| B365 | Selettore del contesto d’iniziativa tagliato a 1024 px | `d9330603` | solo browser | W | non estratto |
| B368 | Un’unica riga visibile con il dettaglio talento aperto | `11d83205` | solo browser | W | non estratto |
| B385 | La CA ignora il grado di armatura ottenuto da un talento | `af1a8dc5d` | numeri | B | sì |
| B415 | «Spargimento» e «Schizzo» per lo stesso tratto | `055cc70e` | scheda IT | N | sì |
| B416 | L’anteprima del danno del Colpo ignora l’Inno selezionato | `8954e97c`, `885fde40` | scheda | S | non estratto |
| B427 | Punteggiatura duplicata nei titoli del piano | `16a48676` | scheda IT | B | non estratto |
| B432 | Distanze in piedi mescolate ai metri | `b37e1451`, `44d1e111` | scheda IT | B | non estratto |
| B446 | Nomi diversi per vitalità e danno spirituale | `99e8d204f` | scheda IT | N | non estratto |
| B491 | Oggetto concesso da talento assente | `90ff1914c` | proprietà | B | non estratto |
| B494 | I TS ignorano i cambi di grado di successo | `03e700be1` | numeri | S | sì |
| B501 | Una divinità santificata basta a dare il tratto ai Colpi | `a93306600` | numeri | S | non estratto |
| B525 | Velocità di volo con etichetta verbale nella testata | `2780e86c3` | scheda IT | S | non estratto |
| B532 | Velocità di volo senza unità nel pannello | `0910969fd` | scheda IT | S | non estratto |
| B536 | Tempo di lancio senza unità | `9ebb2ef06` | scheda IT | B | non estratto |
| B586 | Durate a fine turno, incontro o sostenute mostrate male | `613fa2bc8`, `9c7a8f5f4`, `bd65ebea8` | scheda | S | non estratto |
| B588 | Articolo errato davanti alle aree di effetto | `428cc881d`, `f3ca415b8` | scheda IT | B | non estratto |
| B598 | Le opzioni leggono i gradi del livello finale | `d8974780c` | scelte | B | non estratto |
| B603 | «1 piede cubo» nel testo dell’area | `1bc11627d`, `b0cdba487` | scheda IT | B | sì |
| B633 | Una copia futura blocca il talento concesso dalla specializzazione | `6939b9833` | proprietà | O | sì |
| B634 | La copia tardiva riavvia il conteggio della dedizione | `6939b9833` | proprietà | O | sì |
| B652 | Il comando ± dopo la digitazione applica due livelli e due avvisi | `2a8f1a89a` | comandi | C | sì |
| B655 | Pulsanti ± abilitati sul livello precedente | `1d479dd0a` | comandi | C | sì |
| B668 | Il livello cambia dopo la prima cifra | `e161182ce` | comandi | C | non estratto |
| B673 | Il pulsante di Lenire dice «Danni» e «senza tipo» | `d7436ef0c` | scheda IT | C | sì |
| B676 | Il titolo del selettore mostra il livello della copia errata | `d31946552`, `4f2c19175` | comandi | C | sì |
| B678 | Il dettaglio mobile perde note e parte del valore del talento | `d4c1ecdbe`, `80b32803b` | scheda | C | non estratto |
| B682 | «+-1» sul d20 di un Colpo | `c6bd01567` | scheda | S | sì |
| B685 | Pulsanti degli incantesimi allargati da una regola mobile | `38ca8772e` | solo browser | W | non estratto |
| B695 | Stato degli slot in inglese e senza totale | `8ceed44a6` | scheda IT | B | non estratto |
| B698 | Durata inglese ed etichetta «Danni» per Lenire | `8ceed44a6` | scheda IT | B | non estratto |
| B700 | Parole spezzate sui pulsanti Incantesimi | `de2d5d2d3`, `38ca8772e` | solo browser | W | sì |
| B707 | Motivo del prerequisito mancante leggibile solo nel titolo al passaggio del mouse | `a4e44542a` | solo browser | W | non estratto |
| B714 | Grado dell’arma abbreviato in inglese | `1632614f9` | scheda IT | B | non estratto |
| B718 | «Spellshape» grezzo nel dettaglio italiano | `8ceed44a6` | scheda IT | B | sì |
| B764 | Sapere Bardico resta addestrato con Occultismo leggendario | `fd2669436` | numeri | B | non estratto |
| B765 | Un addestramento successivo produce un grado in più ai livelli precedenti | `7f5ea9a8b` | numeri, scelte | B | non estratto |
| B785 | Mancano le alternative per eidolon e patrono | `77639693c` | scelte | B | non estratto |
| B807 | La scheda ignora la sostitutiva se la Dedizione precede Quah Bond nello stesso livello | `5d803c4c5` | scelte, numeri | O | sì |
| B808 | La scheda ignora la sostitutiva della Dedizione quando Natural Skill addestra Natura allo stesso livello | `5d803c4c5` | scelte, numeri | B | non estratto |
| B811 | Due concessioni dello stesso livello si danno credito a vicenda | `0805695d2`, `a658ad5a0` | scelte, numeri | O | non estratto |
| B818 | La sostitutiva offre l’altra abilità già concessa dall’eidolon | `6b35189cb` | scelte | B | non estratto |

**Difetto da reinserire per le concessioni dello stesso livello.** In entrambi i casi il piano offre una sostitutiva e la scheda ignora la scelta. Usare un Ladro umano Truffatore Mistico al 1° con la Dedizione del Druido.

- **B807** — Ripristinare la lettura delle concessioni nell’ordine dell’elenco. La Dedizione, elencata prima di Quah Bond, non vede l’addestramento in Natura dato da Quah Bond. Tenere separato il credito reciproco di B811, introdotto da `5d803c4c5`.
- **B808** — Applicare le regole di grado del livello dopo le concessioni. La Dedizione non vede l’addestramento in Natura di Natural Skill (`ActiveEffectLike`).

## 4. Previsione su A e calcolo delle quote

Per ogni combinazione di controlli, il limite inferiore conta i «sì» delle righe coperte e quello superiore aggiunge i «forse» e i «no in B» coperti dai controlli aggiuntivi. La colonna storica conserva i valori pubblicati prima della revisione. Le altre due colonne contano le 58 righe di A, senza cambiare alcun giudizio. Per il solo B le righe originarie davano 19–29, un caso in meno al limite superiore rispetto alla tabella storica.

| Controlli attivi | Previsione storica su 60 | Rossi attesi su A (58) | Quota su A |
|---|---:|---:|---:|
| Solo B (fase 9 alla lettera) | 19–30 | 18–28 | 31–48% |
| B + S + O + N | 24–47 | 23–45 | 40–78% |
| B + S + O + N + C (tutti, decisi) | 24–53 | 23–51 | 40–88% |

Con metà dei sei casi C il limite superiore passa da 50 su 60 a 48 su 58. I sette «no» anche nel caso migliore sono B217, B406, B561 (aspetto), B710, B717 (scelta delle parole), B006 (serve uno stato speso e poi tolto) e B817 (combinazione molto specifica).

Molti «forse» sulle dedizioni dipendono dal caso «abilità già addestrata», che l’inventario ora richiede (progetto, §5). S, O, N e C sono stati pensati dopo aver visto i bug, quindi la previsione è ottimistica. La prova vera del metodo restano le «fughe» trovate dopo il congelamento.

### Campione e resoconto

Con un costo stimato di circa 45 minuti di banco in CI per patch, si eseguono le 58 voci di A e 40 di N. Prima del congelamento, [campione.mjs](prova/campione.mjs) ordina i 141 ID di N per numero, li mescola con Fisher-Yates e generatore mulberry32 con seme `20261219` e prende i primi 40 senza reinserimento. Il comando `node docs/certificazione/prova/campione.mjs` riproduce [campione.txt](prova/campione.txt) in ordine di estrazione. Le 101 voci «non estratto» restano in elenco senza esito. Fra le 98 previste per l’esecuzione, una patch senza testimone o non accettata conta come verde (§1.4) e non si sostituisce.

Siano `a` e `n` i rossi pertinenti rispettivamente in A e nel campione di N. Il resoconto riporta separatamente le seguenti quote.

- **A** — `a / 58`, da confrontare con la previsione.
- **Campione di N** — `n / 40`, con intervallo di confidenza al 95% per la quota su N. Per l’estrazione senza reinserimento si usa l’intervallo ipergeometrico esatto a due code. Si mantengono i totali possibili di rossi fra 0 e 141 per cui entrambe le probabilità di osservarne almeno `n` e al massimo `n` in 40 estrazioni sono almeno il 2,5%. Si dividono gli estremi per 141.
- **Pieno stimato** — `(a + 141 × n / 40) / 199`. La soglia dell’**80%** si giudica su questa stima ponderata prima di arrotondare. Per riportarne l’intervallo si sostituisce `n / 40` con i due estremi della quota su N.
- **Pieno stimato senza W** — Restano 55 voci in A e 120 in N, di cui 35 estratte. Indicando con `a′` e `n′` i rispettivi rossi pertinenti senza W, la quota è `(a′ + 120 × n′ / 35) / 175`. È un dato aggiuntivo. La soglia resta sul pieno con W.
