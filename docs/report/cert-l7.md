# L7 · Numeri e situazioni

## Esito

Primo correttivo della PR #806, branch `claude/cert-l7`, base `0ecb60028`. Modificati solo i due moduli L7, i loro test, il registro condiviso in coda, il relativo cricchetto e questo report. Nessun commit. I dati dell'atteso vengono caricati dal banco con `caricaAtteso()`. Nessun intervento sull'app o sulle tabelle.

Tutti i 33 rilievi sono veri. 27 chiusi, 6 con copertura parziale fino all'integrazione dei dati di atteso-2. Le parti 0 e 8 e i test delle eccezioni sono verdi.

## Rilievi della revisione

La colonna prova riporta il numero del test in `numeri.cert.test.ts` (N) o `situazioni.cert.test.ts` (S). «M» segnala che l'atteso non basta a certificare tutta la regola e indica il lavoro per atteso-2. Una proprietà più debole o un dato sintetico usato per provare il confronto non sostituiscono il valore mancante.

| N. | Esito | Motivazione e intervento | Prova |
|---:|---|---|---|
| 1 | Vero | La quantità testuale diventava NaN. Espansione del delta per ogni rango con slot, anche nella rimozione. | N1 toglie l'ultimo posto al 18° e al 19°. |
| 2 | Vero | Il rango minimo non determina la distribuzione. Risoluzione dei singoli `added` nel catalogo degli incantesimi. | N2 respinge 6/3 invece di 5/4. |
| 3 | Vero | Eclectic Skill riguarda solo chi non è addestrato. Il contributo entra in entrambi i confronti. | N3 Atletica senza +8, controllo su addestrata. |
| 4 | Vero | Prima il genitore perdeva anche il figlio senza includerne gli effetti. Ora si sottraggono le copie rimaste della stessa fonte e si cumulano delta e addestramenti persi. | N4 Maestro senza il punto, figlio conservato come controllo. |
| 5 | Vero | L'identificatore del blocco principale è `class`. La chiave viene dalla Dedizione e dalla scelta, verificata anche nella rimozione. | N5 Mago basato su Carisma. |
| 6 | Vero | Il limite di grado non certificava gli aumenti. Ricostruzione dalla sequenza delle scelte e dai posti salvati, controllo di grado e totale. | N6 Occultismo fermo a esperto. |
| 7 | Vero | Il grado positivo non prova la sostituzione. Al 1° si contano anche le scelte libere distinte oltre alle fisse. | N7 Vendicatore con tre scelte anziché quattro. |
| 8 | Vero · M | La concessione iniziale non basta. Al raggiungimento di leggendario si controlla anche l'aumento. Serve una progressione esplicita per il grado esatto quando la voce non la specifica. | N8 Conoscenze Bardiche rimaste addestrate. |
| 9 | Vero | La scelta del ramo dipendeva dal lettore. Ora si controllano la modalità richiesta dal talento e le righe del repertorio. | N9 dieci scelte anziché tutto il repertorio. |
| 10 | Vero · M | Il grado di scheda non può certificare il proprio totale. Il derivato di classe si verifica a parte. Manca la progressione dei talenti generali, inclusa Canny Acumen. | N10 con aumento sintetico a esperto rifiuta maestro. |
| 11 | Vero · M | Tolti i lettori del ricalcolo. La controprova usa la scelta e le opzioni indipendenti di L5. Servono le corrispondenze complete delle fonti variabili in L4. | N11 seconda abilità della stirpe errata. |
| 12 | Vero · M | Una condizione attiva poteva essere inerte. Per Spaventato si verifica il calo di prove e CD. Mancano i delta delle condizioni. | S12 CA, Tempra e attacco invariati. |
| 13 | Vero | La clausola «against that attack» faceva perdere la CA. | S13 parser e spunta senza +2. |
| 14 | Vero | Il selettore plurale dei tiri per colpire include l'attacco magico. | S14 solo il Colpo aumenta. |
| 15 | Vero | Il ciclo dipendeva dalle opzioni restituite. L'elenco delle debilitazioni dovute parte dai requisiti della tabella. | S15 precisione assente. |
| 16 | Vero | Dadi persistenti e ordinari si verificano separatamente, inclusa l'assenza nell'altro campo. | S16 3d6 nel Colpo. |
| 17 | Vero · M | Una differenza costante sopravviveva alla perturbazione. In assenza di buff il tiro deve coincidere con la base. Servono i bonus specifici dell'iniziativa. | S17 +2 costante con Furtività. |
| 18 | Vero | Il cricchetto riceve anche le differenze tra conteggi richiesti ed eseguiti per voce. | S18 sintassi non riconosciuta, nessun errore di valore, due confronti mancanti. |
| 19 | Vero · M | Il Pugno aveva due lettori coincidenti. Controllo della sequenza e proiezione delle penalità. Servono i dadi base e le penalità dell'agile. | N19 con dati sintetici rifiuta d6 e −5/−10. |
| 20 | Vero | La prima componente nascondeva le altre. La proiezione conserva tipo e termini successivi. | N20 +2 di precisione spurio. |
| 21 | Vero | La prima abilità divina non è necessariamente la scelta. Si risolve la risposta fra le alternative, distinguendo la sostituzione. | N21 Shelyn con Esibizione. |
| 22 | Vero | I punti non provano la presenza dell'incantesimo. Controllo di concessioni e aggiunte nella lista e in pagina 4. | N22 manca Lingering Composition. |
| 23 | Vero | La pagina può divergere dal modello. Verifica dei conteggi stampati e delle statistiche dei gruppi di focalizzazione e innati. | N23 due rapporti alterati. |
| 24 | Vero | Assenza e zero confluivano nello stesso numero. Ora si confronta anche la presenza. | N24 riga del Pugno a zero perduta. |
| 25 | Vero | Le sole copie finali nascondevano le lacune di pianificazione. Confronto dell'intero inventario atteso col piano e delle copie col singolo copione. | N25 undici assenze reali, poi rimozione del Mago. |
| 26 | Vero | Gli elenchi vuoti eliminavano la prova. Per il Bardo si richiedono spunta, offerta e carta della composizione. | S26 spunta e offerte scomparse. |
| 27 | Vero | Risolta la corrispondenza tra `weakness` e `weakness-vicious`. Confronto del numero nella fonte. | S27 debolezza 4. |
| 28 | Vero | Una riga priva del vincolo passava. Verifica di critico, Tempra e CD riportata. | S28 nessun critico e CD 30 anziché 32. |
| 29 | Vero | Il GM copriva l'assenza ordinaria. Verifica separata delle due offerte. | S29 Furtività disponibile solo al GM. |
| 30 | Vero | L'indice valido poteva superare la lunghezza del piano. | N30 indice 55 su 56 con 55 personaggi. |
| 31 | Vero | Il rifiuto interrompeva tutti i copioni. Gestione di NonOfferta per singolo personaggio. | N31 primo rifiutato, secondo visitato. |
| 32 | Vero | La presenza di un operatore non bastava. Lettura dell'attributo esplicito e impronta delle formule supportate, da rivedere a ogni modifica. | N32 Tempra da conMod a wisMod. |
| 33 | Vero | Diagnostica uniformata a «incantesimi distintivi». | Controllo del testo, N9. |

## File e comportamento

- `src/certificazione/strati/numeri.ts` separa i gradi ricostruiti da quelli misurati. La tabella alimenta un elenco di confronti obbligatori per livello. I delta conservano i ranghi, la presenza delle chiavi e le componenti del danno. L'impronta FNV-1a protegge l'intero testo delle formule interpretate. Una modifica, anche di sola formattazione, richiede la revisione del parser.
- `situazioni.ts` confronta offerte, attivazioni ed effetti numerici. Le prove ripartono dalla stessa base al 20°. Il cricchetto controlla anche i nomi delle verifiche obbligatorie. Un confronto in più su una statistica non compensa la perdita di un'altra.
- `numeri.cert.test.ts` e `situazioni.cert.test.ts` includono le prove della tabella. I test calcolano il piano completo a seme 1, con Ladri seguiti da Bardi. Solo il test integrato costruisce personaggi, selezionando gli indici con il resto richiesto. Le eccezioni del piano si controllano sull'insieme dei nomi e quelle di sessione sul rifiuto. Un errore diverso da NonOfferta si propaga.
- Altri lettori controllati: `readSheet`, `sheetStats`, `printStrikes`, `printSheet`, `printSpells`, `printSpellPage`, `initiativeSkill`, `rogueDebilitations`, `skillTrainingSlots`, `featSkillGrantWalk`, `rogueEldritchTrickster`, L5 e L6.

## Difetti dell'app ed eccezioni

**Cricchetto aggiornato da 0 a 11** in `src/certificazione/eccezioni.test.ts`. Le 11 eccezioni del controllo `numeri` sono state aggiunte in coda a `src/certificazione/eccezioni.json`, con chiavi `piano/<slug>` e prova positiva N25. Il test confronta le assenze effettive del piano intero con il registro e prova anche a togliere la Dedizione del Mago. La ricomparsa di una voce rende superata la sua eccezione.

| Causa | Voci senza copione |
|---|---|
| D15, divergenza dati e app preesistente | `necromancer-dedication` |
| Piano L5, talenti aggiuntivi del Vendicatore | `zealous-inevitability`, `silence-the-profane`, `shadow-of-death`, `slay`, `twin-takedown`, `twin-parry`, `twin-riposte`, `second-sting`, `improved-twin-riposte-fighter` |
| Piano L5, archetipo di classe del Bardo | `wellspring-mage-dedication` |

Per D15, nel Truffatore Mistico la descrizione di `class-features/eldritch-trickster.json` ammette un multiclasse con talenti di magia base, esperto e maestro. La Dedizione del Necromante non compare fra le undici voci di `src/utils/rogueEldritchTrickster.ts:17–29`. Manca il tag del filtro, come documentato in `docs/certificazione/atteso-ladro-bardo.md:202`. Per gli altri dieci casi manca un copione, senza evidenza di un difetto dell'app. Servono `banco/inventario.ts` e `banco/piano.ts` per estendere le assegnazioni. Nessun altro difetto dell'app confermato nei campioni.

## Test visti rossi prima del fix

N24, N30 e il parser S13 fallivano sul vecchio codice. N25 ha segnalato le undici assenze del piano. Per N31 ho interrotto il ciclo al primo rifiuto e ho visto mancare il secondo personaggio. N32 ha rilevato la sostituzione di Costituzione con Saggezza. Per i restanti casi di logica ho fatto fallire le asserzioni sui guasti simulati indicati in tabella, poi ho verificato il numero di scarti. Sono prove di sensibilità del banco corretto, non 32 esecuzioni sulla versione precedente. In particolare N10 e N19 usano dati sintetici della revisione. Nel campione 8 il cricchetto ha trovato anche 40 verifiche di pagina 4 perse durante il correttivo. Ho ripristinato il blocco di focalizzazione e richiesto anche le sue altre righe.

## Atteso mancante per atteso-2

Sei rilievi richiedono dati ulteriori per un confronto esatto. Le voci 8, 10, 11, 12, 17 e 19 sono vere. La tabella specifica le controprove già attive. I dati sintetici di N10 e N19 non sono stati trasferiti nell'oracolo. Le priorità sono le progressioni dei gradi, le mappe scelta → abilità delle Dedizioni, i delta per livello e selettore delle condizioni e dell'iniziativa, i dadi e le penalità dei Colpi di serie.

Le occorrenze del log sono un conteggio diverso. Una voce mancante può ripetersi a ogni livello o essere segnalata sia per la statistica sia per la sua fonte. Comprendono anche i contributi di talenti generali, di stirpe e di abilità fuori tabella, gli innati, le lingue al variare di Int, i due figli di Predictive Purchase, i delta non numerici e le situazioni prive di un delta diretto. Per una debilitazione può essere verificata la riga del tiro e mancare un delta della scheda. Nessuna di queste lacune è uno zero numerico.

## Copertura e tempi

Le due parti comprendono 8 personaggi e 160 salvataggi, 72 talenti distinti in 100 copie, 550 attivazioni, 54370 confronti e 940 occorrenze con atteso mancante. Nessuno scarto numerico nei confronti eseguiti. Tempi in secondi. La prima fase include la sessione e la controprova sui PF.

| Parte | Personaggio | Livelli | Delta | Situazioni | Copie | Attivazioni | Confronti | Atteso mancante |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | rogue-01 | 18,34 | 1,08 | 8,53 | 12 | 68 | 6531 | 134 |
| 0 | rogue-15 | 13,85 | 1,13 | 7,61 | 13 | 68 | 6418 | 129 |
| 0 | rogue-29 | 15,05 | 1,01 | 6,10 | 13 | 64 | 5771 | 90 |
| 0 | bard-08 | 14,76 | 1,42 | 7,89 | 12 | 69 | 7489 | 123 |
| 8 | rogue-09 | 17,81 | 1,17 | 7,70 | 13 | 71 | 6394 | 178 |
| 8 | rogue-23 | 15,66 | 1,12 | 6,39 | 13 | 68 | 6142 | 97 |
| 8 | bard-02 | 13,94 | 0,90 | 8,89 | 12 | 73 | 8600 | 102 |
| 8 | bard-16 | 11,90 | 1,03 | 5,81 | 12 | 69 | 7025 | 87 |

Media di 23,64 s per personaggio, di cui 7,37 per le situazioni. Stima in serie sui 55 personaggi di 21,67 minuti oltre al caricamento. Le situazioni superano la stima di 3–4 secondi del §2.8 perché includono anche carte, iniziativa e controlli dei doppioni. Mantenere 14 parti da tre o quattro personaggi. Nessuna misura in CI.

### Un caso di aumento e concessione allo stesso livello

In `rogue-23`, l'aumento del 15° porta Artigianato da esperto a maestro. Subito dopo, Legendary Tattoo Artist porta l'abilità a leggendario. La descrizione di `src/data/pf2e/feats/skill/level-15/legendary-tattoo-artist.json` dice «You become legendary in Crafting». Il confronto sul grado programmato va eseguito subito dopo il comando, prima della scelta del talento. A fine livello si conserva il confronto esatto sulla copia isolata e si registra l'assenza del contributo esterno in tabella. Non è un errore dell'app.

## Comandi eseguiti

In PowerShell, un comando per volta. Per tutti i Vitest `--poolOptions.forks.maxForks=2`, con `--poolOptions.forks.minForks=1` salvo nell'ultima verifica del cricchetto.

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati` con `CERT_PARTI=14`. Parte 0 verde 41/41 in 136,31 s. Parte 8 verde 41/41 in 131,60 s. Dopo quest'ultima esecuzione ho tolto una stampa diagnostica dei passaggi a leggendario e riordinato gli import del test. La parte 8 ha emesso 18 avvisi già presenti per `@item.badge.value`.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --silent`. Piano 171/171 e importazioni 8/8. Prima dell'aggiornamento del cricchetto, `eccezioni.test.ts` da solo dava 164/165. Falliva solo «ha esattamente il numero di voci scritto nel test», 11 contro 0.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` dopo l'aggiornamento del cricchetto. Verdi 165/165 in 15,93 s, incluse le verifiche del conteggio e delle prove positive delle 11 voci. Anche `npx.cmd eslint src/certificazione/eccezioni.test.ts` è verde.
- Totale sugli ultimi esiti dei file richiesti, 426/426 esecuzioni verdi, 385/385 test distinti.
- `npx.cmd tsc -b --noEmit`, `npx.cmd eslint` sui quattro file TypeScript e `git diff --check` verdi.
- `test:guardie` non eseguito, nessuna nuova PR. Non eseguiti `check:delegato` (lo script imposta tre fork per i test vicini), suite completa, build, audit, browser o giro dei 55.

## Checklist

1. **Test rosso prima del fix** · Parziale. Distinzione fra esecuzioni iniziali e guasti simulati sopra.
2. **Stringhe bilingui** · N.a. Solo diagnostica interna.
3. **Nomi inglesi a schermo** · N.a. Nessuna UI modificata.
4. **Slug e identificatori Foundry** · Sì, entrambi sulle copie dei campioni.
5. **Livello** · Salita 1–20. La discesa è del lotto proprietà.
6. **Righe inerti** · Parziale. Verificate le attivazioni e i delta noti.
7. **Inventario** · N.a. Nessuna modifica persistente.
8. **Desktop e mobile** · N.a. Modelli di stampa senza DOM della scheda.
9. **Doppia applicazione** · Controlli di unicità, copie, delta e canali di danno.
10. **Coerenza** · Conteggi ricavati dai log delle parti.
11. **Manuali** · Nessuna regola dell'app modificata. Verifica delle descrizioni interessate e riscontri in Player Core, in particolare talenti del Bardo e del Ladro. Le fonti del contratto sono elencate in `docs/certificazione/atteso-ladro-bardo.md`.
12. **Advisor** · N.a. Non disponibile.
13. **Estensioni** · N.a. Nessun oggetto di gioco modificato.
14. **Test di area** · Solo i controlli del brief, senza nuova PR.
15. **Lettori** · Elencati sopra.
16. **Collisioni** · Controlli dei duplicati e pulizia dello storage prima e dopo ciascun test e fra i copioni.

## Da ricontrollare nel browser

Nessuna modifica visiva. I confronti riguardano il modello delle pagine 1 e 4 in inglese. Nessuna verifica visiva nel browser.

## Non verificato

I 47 personaggi rimanenti e il giro intero sono del coordinatore. Le prove sintetiche non sostituiscono gli incroci fra scelte reali degli altri copioni. Il parser accetta le forme note. Le situazioni prive di una corrispondenza esplicita nella tabella restano limitate ai controlli di presenza e coerenza. La presenza dei singoli suggerimenti generici non si può dedurre da una lista completa in L4. L'unicità riguarda gli identificativi, gli effetti semanticamente equivalenti con identificativi diversi possono sfuggire.

## Decisioni richieste

Il coordinatore riallineerà il cricchetto alle unioni con L8 e L9. Servono le integrazioni di atteso-2 sopra elencate.
