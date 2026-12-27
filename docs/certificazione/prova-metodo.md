# Prova del metodo del banco di certificazione (lotto L12)

**Chi legge:** il coordinatore e la sessione che esegue la prova. Chi implementa i lotti L0-L11 non apre questo file: i controlli del banco restano classi generiche, non disegnate sui bug qui elencati. Il progetto del banco è in [progetto-banco.md](progetto-banco.md).

## 1. Protocollo

1. Ramo `claude/cert-prova` dal ramo del banco finito. Un file `docs/certificazione/prova/Bxxx.patch` per bug: la modifica minima che rimette il difetto nel codice di oggi.
2. Ogni patch ha un **testimone**: il test nato con la correzione torna rosso (o, se non c'è, una riproduzione scritta). Senza testimone la patch non si usa.
3. Ogni patch è **rivista da un'altra sessione** contro il commit di correzione (minima e fedele) prima dell'esecuzione.
4. Elenco, perimetro e previsione si **congelano con un commit** prima del primo lancio; l'hash va nel resoconto. **Dopo il congelamento il denominatore non cambia:** un bug senza patch accettata o senza testimone conta come verde (non preso) ed è elencato a parte con il motivo.
5. **Prima di ogni patch il banco intero è verde sulla stessa punta**, senza patch; l'hash della punta va nel resoconto. Un banco rosso o instabile si corregge prima, non si usa.
6. Una patch alla volta: si lancia tutto il banco, si annota l'esito e quale strato, si toglie.
7. Un rosso conta **solo se è pertinente**: fallisce un controllo del banco e la sua differenza riguarda la voce toccata dal difetto. Errori di compilazione o di caricamento ed eccezioni generiche non contano (salvo che il difetto storico fosse proprio quell'eccezione). La pertinenza la giudica il **revisore indipendente della prova** (non chi ha scritto la patch né chi ha implementato il banco), con questa regola, scritta prima del giro; nel dubbio decide il coordinatore, e il dubbio va nel resoconto.
8. Non contano come rosso istantanee registrate dal codice già corretto: vedrebbero qualunque differenza e gonfierebbero la soglia.
9. La prova la esegue una sessione che non ha implementato il banco.

## 2. Perimetro

**Regola:** dentro ciò che il generatore (§2.3-2.4 del progetto) può raggiungere e osservare: classe, racket o musa e tutto ciò che concedono (comprese le 11 dedizioni multiclasse del Truffatore Mistico e quella del Vendicatore, con le loro scelte), talenti di classe, di abilità, generali e della stirpe fissa, con tutte le loro scelte, e i meccanismi che usano (abilità e Conoscenze, repertorio, composizioni, debilitazioni, condizioni).

**Che un bug «non può emergere» lo decide chi congela l'elenco, non chi stima la previsione**: una voce esclusa per questo motivo gonfierebbe la quota.

**Come sono stati trovati i candidati:** ricerca per parole nel registro (classi, racket, muse, privilegi, talenti, dedizioni concesse, meccanismi). Le 820 righe non sono state rilette tutte: può mancare un bug descritto senza quelle parole. Il primo passo di L12 è una passata completa del registro con la regola; poi si congela.

Fuori:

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

## 3. Elenco (60 bug)

Revert = esito di `git merge-tree` che simula l'annullamento della correzione sulla HEAD, senza toccare file; `ns` = non simulato (commit non identificato). Per le correzioni unite in un ramo comune il commit indicato è l'unione del ramo. Reinseribili con patch: **tutti**, a giudizio (nessuna patch è stata ancora scritta). Nessuna delle 58 correzioni simulate si annulla con `git revert`: per questo servono patch mirate.

Serve: **B** = i quattro strati e le proprietà della fase 9; **S** = matrice delle situazioni; **O** = ordine delle copie, rimozione e ripresa; **N** = nomi e prerequisiti; **C** = giro dei comandi a schermo; **W** = solo browser.

Previsione: **sì** rosso atteso; **forse**; **no**.

| Bug | Sintomo in breve | Correzione | Revert | Strato | Serve | Prev. |
|---|---|---|---|---|---|---|
| B006 | Tolta una dedizione resta un residuo nella riserva di focalizzazione | `43c2024d` | conflitto | proprietà | O | no |
| B036 | Riga di Percezione resta con Furtività per l'iniziativa | `7451da82` | conflitto | scheda | S | forse |
| B041 | Indebolito non tolto ai danni con Des del Ladro | `389b6844` | conflitto | numeri | S | sì |
| B052 | Doppia spunta TS paura (Inno di libreria + Bardo) | `efdf984f` | conflitto | scheda | S | forse |
| B053 | Spunta nascosta su tutti i TS se il bonus è solo a Volontà | `efdf984f` | conflitto | numeri | S | no in B |
| B160 | Truffatore/Ingannatore misti e prerequisiti in inglese | PR #78/#79 | ns | scheda IT | B | forse |
| B199 | You're Next mostra predicati grezzi | `d47136077` | conflitto | scheda IT | B | sì |
| B201 | «expert in X and Y» non soddisfatto | `18d11ce8` | conflitto | scelte | N | forse |
| B210 | Musa Maestro: focus sbagliato | `49b73827`, `82c918ec` | conflitto | numeri | B | sì |
| B214 | Avenger, Minor Magic, Strong Arm assenti | `e6020ae7` | conflitto | scelte, numeri | B | sì |
| B215 | Avenger: posto al 2° errato | `c761c554` | conflitto | scelte | B | sì |
| B216 | Sneak Attack e voci di classe in inglese | `c761c554` | conflitto | scheda IT | B | sì |
| B217 | Contrasto dei bollini (anche del Ladro) | `c761c554` | conflitto | solo browser | W | no |
| B222 | General Training: talento libero doppio | `78dec3a4` (E6) | conflitto | scelte | B | sì |
| B227 | Avenger e Vindicator Dedication con lo stesso nome italiano | `78dec3a4` | conflitto | scheda IT | N | no in B |
| B232 | Dedizione dell'Avenger non concessa al 2° | `78dec3a4` | conflitto | scelte | B | sì |
| B244 | Descrizioni delle muse in inglese | `78dec3a4` | conflitto | scheda IT | B | sì |
| B260 | `@Localize` grezzi nel repertorio del Bardo | `78dec3a4` | conflitto | scheda IT | B | sì |
| B267 | Prerequisiti valutati al livello del PG e non del posto | fix archetipi R5 | ns | scelte | N | forse |
| B280 | Prerequisito «talento A or B» non riconosciuto | `f42d1cebb` | conflitto | scelte | N | forse |
| B299 | Inno Coraggioso su di sé senza effetto su incantesimi e TS paura | `efdf984f` | conflitto | numeri | S | sì |
| B301 | Condizioni non applicate ad attacco e CD degli incantesimi | `b01ed9267` | conflitto | numeri | S | sì |
| B302 | CD di classe nelle finestre senza condizioni | `cb084a0c` | conflitto | scheda (parità) | S | sì |
| B352 | Voce Discorde: danno sonoro non applicato | `8ba46ca5` | conflitto | numeri | S | sì |
| B353 | Assurance con due nomi italiani diversi | `55aaaa63` | conflitto | scheda IT | N | forse |
| B356 | «Assurance» in inglese in due descrizioni | `53c3e2ee` | conflitto | scheda IT | B | sì |
| B363 | Tendina del piano torna al valore vecchio | `8a67d8a9` | conflitto | comandi | C | no in B |
| B378 | Slot del Bardo fermi scendendo di livello | `cd23cc8f` | conflitto | proprietà | B | sì |
| B381 | Eroismo non sale sulle abilità addestrate | `589beb91` | conflitto | numeri | S | no in B |
| B406 | Contatore degli incantesimi distintivi a capo (375) | `4f236a4e` | conflitto | solo browser | W | no |
| B439 | «(solo se: Courageous Anthem)» in italiano | `fa04b9a4` | conflitto | scheda IT | B | sì |
| B537 | «Medium Short» nella scelta di competenza armature | `945ee209` | conflitto | scheda IT | B | sì |
| B561 | CSS delle liste abilità nella finestra del Ladro | `5933c7f3` | conflitto | solo browser | W | no |
| B597 | Sotto-scelte dei talenti offerte fino al livello del PG e non del posto | `2d703d2b` | conflitto | scelte | B | forse |
| B599 | Talento concesso salvato al 1°: sotto-scelte limitate al 1° livello | `d79d0200` | conflitto | scelte | B | forse |
| B611 | «Svuota» toglie un talento concesso da due genitori | `2b23db2f` | conflitto | proprietà | O | forse |
| B618 | Predictive Purchase ignora il livello della fonte | `91a7e38d` | conflitto | proprietà | B | sì |
| B619 | Copia manuale blocca la concessione | `02a67f99` | conflitto | proprietà | O | forse |
| B632 | Copia manuale della Dedizione blocca quella del racket | `6939b983` | conflitto | proprietà | O | forse |
| B653 | Dettaglio aperto sulla copia sbagliata | `2a8f1a89` | conflitto | comandi | C | no in B |
| B664 | Contatore «scelte da fare» con piano vecchio | `e836fbfb` | conflitto | comandi | C | no in B |
| B665 | Annuncio del livello sul piano vecchio | `9ad5a57d` | conflitto | comandi | C | no in B |
| B667 | Conteggio nell'avviso col piano nascosto | `e161182c` | conflitto | comandi | C | no in B |
| B675 | Selettore riaperto con il posto precedente | `1901f605` | conflitto | comandi | C | no in B |
| B684 | Rango 9 chiuso nel repertorio a L19-20 | `769e3206` | conflitto | scheda | B | forse |
| B686 | Musa «Polimata»: nome misto italiano/inglese | `70c14f00` | conflitto | scheda IT | B | sì |
| B710 | Etichette fuorvianti sulle scelte figlie | `4925dcc7` | conflitto | scelte | (nessuno) | no |
| B713 | Prerequisito di Assurance non tradotto | `8f39f2e3` | conflitto | scheda IT | B | sì |
| B717 | Sinonimi italiani diversi per Polymath | `8906a93d` | conflitto | scheda IT | (nessuno) | no |
| B771 | Dedizione dell'Evocatore: manca l'abilità a scelta per quelle dell'eidolon già note | `def936eb3` | conflitto | scelte | B | forse |
| B780 | Dedizione del Chierico: abilità della divinità non addestrata | `def936eb3` | conflitto | numeri, scelte | B | sì |
| B782 | Stessa abilità a scelta presa due volte; una scelta persa | `def936eb3` | conflitto | scelte | B | forse |
| B784 | Dedizione di Druido e Oracolo: abilità dell'ordine o del mistero non addestrata | `def936eb3` | conflitto | numeri | B | sì |
| B786 | Dedizione dello Stregone: nessuna abilità a scelta sotto il talento | `def936eb3` | conflitto | scelte | B | forse |
| B796 | Dedizione dello Stregone: scelte uguali alla stirpe magica risultano gratuite | `def936eb3` | conflitto | scelte | B | forse |
| B817 | Skill Training e Dedizione sulla stessa abilità: poi manca la casella | `c330a65c` | conflitto | scelte | B | no |
| B820 | Dedizione dello Psichico: la scelta di chi è già addestrato addestra tutti | `6353a6e2` | conflitto | numeri | B | sì |
| B821 | Dedizione dello Stregone draconico: manca l'abilità dell'esemplare | `6353a6e2` | conflitto | numeri | B | forse |
| B822 | Dedizione dell'Oracolo della Conoscenza: manca la Lore | `543ee3f0` | conflitto | scelte | B | forse |
| B824 | Dedizione dello Stregone draconico: incantesimi sempre arcani | `6353a6e2` | conflitto | numeri | B | forse |

Supplementari, non nel registro e quindi non contati: Ladro senza racket senza Colpo Debilitante e Furtivo (`75526d81`, `7eb1ae32`), riserva di focalizzazione del Bardo (`19c204d0`).

## 4. Previsione

Il primo numero conta solo i «sì»; il secondo anche i «forse» e, per le righe «no in B», il controllo che le prende.

| Controlli attivi | Rossi attesi su 60 | Quota |
|---|---|---|
| Solo B (fase 9 alla lettera) | 19 - 30 | 32-50% |
| B + S + O + N | 24 - 47 | 40-78% |
| B + S + O + N + C (tutti, decisi) | 24 - 53 (50 con C a metà) | 40-88% |

La soglia dell'80% si raggiunge **solo** con tutti i controlli e se la gran parte dei «forse» diventa rossa: non è garantita. I sette «no» anche nel caso migliore: B217, B406, B561 (aspetto), B710, B717 (scelta delle parole), B006 (serve uno stato speso e poi tolto) e B817 (combinazione molto specifica).

Molti «forse» sulle dedizioni dipendono dal caso «abilità già addestrata», che l'inventario ora richiede (progetto, §5): è probabile che diventino «sì». La tabella non è stata ricalcolata.

Limite della stima: S, O, N e C sono stati pensati dopo aver visto i bug, quindi la previsione è ottimistica. La prova vera del metodo restano le «fughe» trovate dopo il congelamento.
