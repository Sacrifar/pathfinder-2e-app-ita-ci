# Misura dei test (sola misura, 2026-11-30)

## Esito

Fatto. Nessuna modifica a codice o configurazione. Branch `claude/misura-test` (da `origin/lavoro/migliorie-6`, `dbbff43d9`).

## File e comportamento

- `docs/report/misura-test.md` (nuovo): questo report.
- `docs/lezioni/test-tipi-lint.md`: una riga di lezione.
- Nessun comportamento dell'app o dei test cambia.

**In breve**
- La catena registrata nei log dura **circa 90 minuti di macchina** (mediane): verifica 16,3 + AUDIT_FULL 38,1 + qa:lingua-layout 22,7 + qa:flussi 12,8. Su 7 giri, dall'inizio del primo log alla fine dell'ultimo passano 89-117 minuti. Il resto delle «2 ore e mezza» (unione, lettura degli esiti, correzioni, attese fuori dalla catena) **nei log non c'è** e non l'ho misurato.
- L'audit normale dura **7,0 minuti** (6,4-7,4), non circa 10.
- **Scoperta principale:** nell'audit vitest non mescola i file `node` e `happy-dom`. Con `isolate: false` esegue prima un gruppo, aspetta che finisca, ricicla i processi e poi esegue l'altro. AUDIT_FULL dura quindi circa «k16Occorrenze (1.347 s) + testoIt (819 s)». Dividere k16 aiuta, ma finché i gruppi restano in fila testoIt si somma sempre in coda.
- AGENTS.md e QA-PLAYBOOK descrivono i due QA nel browser come controlli **prima del deploy**. Oggi girano a ogni unione.

## Metodo e fonti

- Fonti: i log del coordinatore. Oltre ai riepiloghi `verifica-*.log` ci sono le cartelle `verifica-<etichetta>/` con il log completo di ogni passo.
- **Non ho lanciato test, build, tsc, generate o browser**: i log bastavano, e durante il lavoro sul PC girava un audit del coordinatore. Anche `test:guardie` e `test:isolated` non sono stati rilanciati.
- Campione per le verifiche: 7 giri con 61 file di audit (`giro1`-`giro5`, `qa1`, `o2g2`). Per AUDIT_FULL: `giro1`-`giro5`, `qa1`, `o2g1`. I giri vecchi con 30-49 file di audit non entrano nelle mediane. Tra parentesi: minimo-massimo.
- Durata di un passo: inizio del log successivo meno inizio del proprio (`tsc.log` viene scritto solo alla fine).
- Durata di un file: la riga per file di vitest. Comprende gli hook (in testoIt tutto il lavoro è in `beforeAll`); non comprende transform, setup e collect, che vitest dà solo in somma.
- La suite di `o2g1` (485 s contro 375 di mediana) era sotto il carico di altre sessioni: singole misure possono variare del 25%.
- PC: 12 processori logici, 31,9 GB di RAM.

## Tempi dei passi

| Passo | Mediana | Min-max |
|---|---|---|
| dati (`validate:data`) | 18 s | 12-20 |
| `tsc -b` | 44 s | 42-57 |
| lint (con cache) | 8 s | 7-42 |
| suite (3 worker) | 375 s | 346-411 |
| test:isolated | 57 s | 55-59 |
| audit normale | 422 s | 384-443 |
| `vite build` | 35 s | 31-42 |
| **verifica completa** | **16,3 min** | 15,1-17,0 |
| AUDIT_FULL | 38,1 min | 33,7-43,4 |
| qa:lingua-layout (9 giri) | circa 22,7 min | 21,4-24,2 |
| qa:flussi (9 giri) | circa 12,8 min | 10,4-14,2 |

Per qa:lingua-layout e qa:flussi min e max comprendono anche due giri più vecchi, uno dei quali con 13 percorsi invece di 16.

**Buchi tra un passo e l'altro** (7 giri: giro1-5, qa1, o2g1): 16,6 / 0,5 / 7,4 / 0,6 / 0,5 / 11,7 / 17,4 minuti, media **7,8**. Quattro giri hanno una pausa di 7-17 minuti; in `o2g1` comprende il rilancio dell'audit andato in crash (altri 9,5 minuti).

### Dove va il tempo dentro vitest (somme sui processi)

| Corsa | Durata | test | collect | setup | transform | (test+collect+setup)/durata |
|---|---|---|---|---|---|---|
| suite, 3 worker | 354 s | 595 s | 172 s | 106 s | 76 s | 2,5 |
| audit normale | 402 s | 1.897 s | 405 s | 575 s | 67 s | 7,2 |
| AUDIT_FULL | 2.264 s | 5.816 s | 391 s | 572 s | 64 s | 3,0 |
| test:isolated | 55 s | 110 s | 71 s | 292 s | 57 s | 8,6 |

- **La suite è ben parallelizzata** (2,5 su 3 worker): non è il collo di bottiglia.
- **AUDIT_FULL usa male i processi** (3,0 contro 11 processi disponibili): lunga coda dovuta ai file giganti e ai due gruppi in fila.

### Quanti processi partono

`vitest.audit.config.ts` e `vitest.isolated.config.ts` non fissano `maxForks`, e `verifica-pc.sh` lo passa solo alla suite. Con vitest 2.1.9 il pool `forks` usa allora `minForks = maxForks = core - 1`, cioè **11** (`createForksPool`). Durante la misura ho visto 12 processi dell'audit del coordinatore, 6,4 GB in totale, con 3,8 GB liberi (un istante solo, non il picco). L'altra sessione sta mettendo il tetto a 6.

### I due gruppi di ambiente (verificato)

Nel codice di vitest (`createForksPool`, ramo `isolate: false`) i file sono raggruppati per ambiente; ogni gruppo aspetta la coda vuota e poi chiama `pool.recycleWorkers()`. Nei log (`audit-full-giro5`, `verifica-o2g2/audit`) tutti i 47 file `node` finiscono prima del primo dei 14 `happy-dom`.

Ho fatto un modello: un gruppo dopo l'altro, file lunghi per primi, un costo di avvio per processo.

| Scenario AUDIT_FULL | Stima |
|---|---|
| oggi, 11 processi (**misurato 2.264 s**) | modello 2.227 s |
| 6 processi, k16 intero | 2.203 s |
| 6 processi, k16 in 6 parti uguali (lavoro dell'altra sessione) | 1.436 s |
| come sopra, ma **un solo gruppo** | 1.013 s |
| come sopra, senza i 9 file che scrivono solo un rapporto | 938 s |

Audit normale, 6 processi: 372 s oggi, 349 con un solo gruppo, 278 senza i file di solo rapporto. Con 6 processi invece di 11 il modello dà quasi lo stesso tempo (372 contro 361 s). Il modello riproduce bene il caso misurato di AUDIT_FULL (-2%) e meno quello normale (-10%). **Gli scenari sono stime**: nessuno è stato provato, e «6 parti uguali» è un'ipotesi sulla divisione di k16 (alla consegna `origin/claude/audit-k16-diviso` non era ancora pubblicato). Non ho rimisurato k16.

## I 20 file più lenti

«Letto» = ho letto il codice che gira (intero o nelle parti decisive). Gli altri motivi sono **probabili**: nomi e tempi dei singoli test, grep.

### Suite (mediane in secondi, 3 worker)

| # | File | s (min-max) | Motivo |
|---|---|---|---|
| 1 | `components/desktop/situationalRowNames` | 56,6 (44-65) | Letto. Oltre 5.000 schede: ogni talento con regole per fino a 12 opzioni di ogni scelta, più oggetti, armi, armature, scudi, effetti, retaggi, stirpi, background, classi e specializzazioni. Ognuna ricalcolata fino a 3 volte. |
| 2 | `utils/featPlanCache.recalc` | 34,8 (27-45) | Letto. Un test percorre tutte le fixture QA con circa 6 ricalcoli ciascuna, più serializzazione JSON. |
| 3 | `utils/recalcIdempotent` | 29,8 (25-34) | Letto. `beforeAll`: doppio ricalcolo su centinaia di campioni (fixture, classi × livelli × varianti, archetipi, passaggi di livello). |
| 4 | `utils/strikeDamageCaratterizzazione` | 23,7 (18-32) | Letto. Tutte le fixture: scheda preparata, poi per ogni Colpo carta, dettaglio e finestra, confrontati con un'istantanea. |
| 5 | `components/desktop/backgroundSourceNames` | 22,6 (18-26) | Letto. Un ricalcolo per ogni background, retaggio e oggetto con le regole cercate (il test sugli oggetti da solo circa 19 s). |
| 6 | `utils/situationalToggleCoverage.audit` | 16,7 (14-21) | Letto. Giro su tutti i talenti con interruttore; i 4 test «il controllo vede il buco» rifanno l'analisi (2,7-5,7 s l'uno). La cache è per talento, non tra una chiamata e l'altra. |
| 7 | `common/GlobalDiceDisplay.finalizzatori.dom` | 14,2 | Letto in parte. 36 montaggi di provider e finestra dei dadi; attese vere di 500 ms in 6 punti, alcuni in ciclo. |
| 8 | `components/desktop/rollAtomChoiceNames` | 12,2 (11-17) | Letto in parte. Ricalcolo per ogni opzione tradotta dei talenti; il secondo controllo legge il pacchetto dati (26,9 MB) e le cartelle sorgente con espressioni regolari (8,3 s). |
| 9 | `components/desktop/DesktopCharacterLayout.level.dom` | 11,6 | Letto in parte. 47 test che montano la scheda intera, con ricalcolo a ogni clic e attese vere di 20-100 ms. |
| 10 | `utils/importCycles` | 10,5 (8-11) | Letto. `ts.transpileModule` più nuova analisi di ogni sorgente di `src/`. |
| 11 | `utils/classFeatureChoiceDescription` | 9,5 | Probabile: 29 casi che costruiscono il piano di diverse classi. |
| 12 | `utils/activeEffects` | 8,3 | Probabile: ogni voce della libreria effetti applicata e ricalcolata (un test, 7,4 s). |
| 13 | `utils/qaFixtures` | 7,6 | Letto in parte. 1.784 test, doppio ricalcolo per ogni fixture. |
| 14 | `utils/descriptionResidualMarkupScan` | 7,6 | Letto in parte. Tutte le descrizioni EN e IT pulite e scandite più volte. |
| 15 | `pages/CharacterListPage.import.dom` | 6,6 | Letto in parte: un'attesa vera di 3,3 s (riga 166). |
| 16 | `components/desktop/FeatBrowserDedicationFollowUp` | 6,1 | Probabile: montaggi ripetuti del selettore dei talenti. |
| 17 | `i18n/glossarioVietati` | 6,0 | Probabile: scansione di tutti i testi italiani e dei componenti. |
| 18 | `utils/__reference__/levelRoundTrip` | 5,8 | Probabile: ricalcoli salendo e scendendo di livello. |
| 19 | `i18n/distanzeInMetriIt` | 5,6 | Probabile: tutti i contenuti tradotti più i componenti. |
| 20 | `components/modalFocus.dom` | 5,5 | Probabile: montaggi di finestre con attese vere. |

Su 1.403 file, 103 superano 1 s e fanno 486 s su 617; i primi 5 fanno 167 s.

### Guardie (`test:guardie`)

Non c'è un log dedicato: le durate sono **ricavate** dagli stessi file nei log di suite (3 worker, non 2), audit e isolati. Durate vere dai report in `docs/report/`: negli ultimi giri di fix **circa 3,5-5 minuti** (211-291 s di solito, punte di 361 e 412 s); nei report del 23-26 novembre, con meno file, 90-170 s. Somma dei file: principale 63 file 233 s, audit 12 file 18 s, isolati 15 s. **AGENTS.md e DELEGA.md dicono ancora «circa 2 minuti»**, il numero su cui si basa l'eccezione che permette ai delegati di lanciare le guardie in locale: oggi sono quasi il doppio o più.

| # | File | s | Motivo |
|---|---|---|---|
| 1-4 | `situationalRowNames`, `recalcIdempotent`, `backgroundSourceNames`, `situationalToggleCoverage.audit` | 56,6 / 29,8 / 22,6 / 16,7 | vedi suite: da soli 126 s, **circa metà delle guardie** |
| 5 | `gameDataModuleScan` (isolato) | 14,5 | Letto in parte. Importa uno a uno, a dati vuoti, tutti i moduli della chiusura statica dell'avvio. |
| 6 | `rollAtomChoiceNames` | 12,2 | vedi suite |
| 7 | `audit/tipiDanno` | 11,0 | Letto in parte (grep): percorre le cartelle dei sorgenti e analizza gli elenchi di tipi di danno. |
| 8-10 | `importCycles`, `qaFixtures`, `descriptionResidualMarkupScan` | 10,5 / 7,6 / 7,6 | vedi suite |
| 11-20 | `glossarioVietati` 6,0; `levelRoundTrip` 5,8; `distanzeInMetriIt` 5,6; `backgroundToggleNames` 5,4; `jsxEnglishCallsScan` 5,2; `audit/testoItLib` 4,0; `storageWritesScan` 3,7; `weaponFlatModifiers` 3,5; `italianLiteralPropsScan` 3,2; `referenceCharacters` 3,1 | | Probabile: scansioni di tutti i testi o sorgenti, oppure ricalcoli sulle schede di riferimento. |

### Audit (mediane in secondi; file in `src/audit/`)

| # | File | Normale | FULL | Motivo |
|---|---|---|---|---|
| 1 | `sweep` | 203 (186-229) | 226 | Letto. Un solo test su tutti gli scenari: costruzione, ricalcolo a più livelli, giro 20→1→20. **Nessun `expect`: scrive un rapporto.** |
| 2 | `k16Occorrenze` | 183 | 1.347 | Letto in parte. Toglie una regola alla volta e ricalcola per possessore (campione, o tutte le oltre 2.400). In divisione nell'altra sessione. |
| 3 | `archetype-testmatrix` | 140 | 141 | Letto in parte. Ogni Dedizione e talento d'archetipo: più ricalcoli, confronto dei campi, controllo sotto il livello, rimozioni. Riscrive un report `.md`. |
| 4 | `backgroundHeritageParte2` | 126 | 393 | Letto. Per ogni fonte: più schede, 5 controlli, ablazione di ogni regola. |
| 5 | `backgroundHeritage` | 121 | 378 | Letto. Come sopra; in più `vi.resetModules()` ricarica dati e traduzioni (in entrambe le metà). |
| 6 | `archetype` | 114 | 114 | Letto in parte. B e B2: ogni talento d'archetipo × 2 classi, con e senza (B2: 3 passi di ricalcolo e selezione). **Solo rapporto.** |
| 7 | `compagni` | 100 (62-113) | 71 | Letto. 7 strati: statistiche del PG, famigli, eidolon (180 schede), oltre 1.000 blocchi di compagni, forme, evocazioni, con rendering. |
| 8 | `k10Matrix` | 96 | 121 | Letto. Monta la scheda vera; per ogni modificatore la ridisegna e rilegge i numeri (il solo Guerriero circa 80-100 s). |
| 9 | `sceltaTalenti` | 93 | 317 | Letto in parte. Tre giri sui talenti con scelte: schede e piani prima e dopo la scelta, ablazioni. |
| 10 | `k9Invariants` | 84 | 93 | Letto in parte. Per ogni scelta d'arma monta la finestra, apre le linguette, poi per ogni voce confronta tutte le carte; salva, rilegge e ricalcola. |
| 11 | `testoIt` | 78 | 819 | Letto. Esploratore: monta schede, finestre e pannelli e clicca (in FULL fino a profondità 3 e 80 clic), scandendo i testi. In FULL rifà prima il campione. |
| 12 | `testoItEn` | 66 | 767 | Letto. Lo stesso esploratore in inglese: **ripete quasi gli stessi montaggi e clic di testoIt**, con regole diverse. |
| 13 | `k9Strikes` | 58 | 283 | Probabile: funzioni pure su molte schede e varianti, più pannelli veri montati. |
| 14 | `obsidianEsporta` | 56 | 57 | Letto in parte: 57 test che lanciano lo script di esportazione in processi figli, su cartelle temporanee. |
| 15 | `k16OccorrenzeStabile` | 48 | 181 | Probabile: due scatti per ogni possessore (un test, 40 s nel normale). |
| 16 | `ancestry` | 46 | 45 | Probabile: tutte le stirpi in un test. **Solo rapporto** (controlla solo che ci siano righe). |
| 17 | `k9Stats` | 36 | 213 | Probabile: layout desktop e mobile veri, tiro e stampa. |
| 18 | `formulas` | 29 (19-36) | 26 | Probabile: valutazione di tutte le formule. |
| 19 | `k9Typed` | 27 | 62 | Probabile: funzioni pure più pannelli montati. |
| 20 | `classfeats` | 25 | 26 | **Solo rapporto** (nessun `expect`). |

Ordine in AUDIT_FULL: k16Occorrenze, testoIt, testoItEn, backgroundHeritageParte2, backgroundHeritage, sceltaTalenti, k9Strikes, sweep, k9Stats, k16OccorrenzeStabile, testmatrix, k10Matrix, archetype, k9Invariants, compagni, k9Typed, obsidianEsporta, ancestry, k9Impulses (34 s), k9Names (27 s).

### test:isolated (12 file)

`foundryCreatureToGMMonster` 22 s, `bestiaryTexts.orphans` 20 s, `App.gameDataGate` 18 s, `summonTexts.orphans` 15 s, `gameDataModuleScan` 15 s, `gmSessionRemoved` 13 s; gli altri 6 insieme circa 7 s. Il passo dura 57 s, poco da guadagnare.

## Doppioni

| Doppione | Quanto | Note |
|---|---|---|
| **Audit normale + AUDIT_FULL nello stesso giro** | 7,0 min | Nel codice 39 file su 61 non hanno differenze tra i due modi (750 s di test nel normale). Guardando i tempi, i file che in FULL non crescono più del 15% fanno circa **957 s su 1.916** (la metà): 1.916 meno i 959 s dei 13 file che crescono (k16 e k16Stabile, i due background, sceltaTalenti, testoIt, testoItEn, k9 Strikes/Stats/Typed/Impulses/Names, k10). FULL contiene il campione (testoIt lo esegue sempre per primo; k16, sceltaTalenti e background scelgono un sottoinsieme). **Ma** alcuni cricchetti (K9 `changedCases`, sceltaTalenti) controllano solo i numeri del modo in corso: quelli del modo «normale» restano non verificati. |
| `test:guardie` contro suite, audit, isolati | circa 266 s di test per delegato | Le guardie sono un sottoinsieme: la ripetizione del coordinatore sullo stato unito è voluta. Dentro la catena del coordinatore non c'è doppione. |
| testoIt (audit) contro qa:lingua-layout | nessun minuto da togliere | Condividono `lingua-regole.mjs` e la lista delle eccezioni (`testoItLib.ts:13`). Nel browser il controllo della lingua costa poco (il tempo è in navigazione e attese) e il layout si vede solo lì. |
| qa:lingua-layout contro qa:flussi | solo la build | Schermate ferme (lingua e layout) contro percorsi a più passi con attese sui dati. Non sono doppioni. |
| 3 build per catena | 0,5 min | La build di verifica è di produzione; le due di QA sono uguali tra loro (sessione finta, stessa cartella). |
| testoIt contro testoItEn | non misurato | Stesso esploratore e scenari quasi uguali, in due lingue e in due file (circa 26 min di test in FULL). Si potrebbe unire il percorso con due scansioni, ma la lingua cambia i montaggi: serve un'analisi a parte. |

## Costi fissi

- **`generate:pf2e-data`: circa 18-20 s per ogni `pre*`.** Dalla creazione del log al via di vitest: suite 21 s, audit 19 s, isolati (senza `pre`) 1 s. In una catena completa gira 5 volte (`pretest`, `preaudit` due volte, `preqa` due volte): **circa 1,6 min**, più ogni `test:guardie` dei delegati. Lo script legge ogni volta i 17.664 JSON e scrive solo se il risultato cambia; l'indice delle creature usa già un'impronta degli ingressi.
- **Avvio dei processi.** Il pacchetto dati è di 26,9 MB e ogni processo nuovo lo ricarica.
  - Audit: setup 575 s in somma. Stima coerente: 11 processi × 2 gruppi = 22 avvii di circa 26 s.
  - Isolati: setup 292 s contro 110 s di test (12 file, circa 24 s l'uno con 11 in parallelo).
  - Suite: setup 106 s, collect 172 s, transform 76 s; circa un terzo del totale.
- **`setupFiles` con `isolate: false`.** `src/testSetup.ts` gira prima di ognuno dei 1.403 file (pulizie, lettura del file di test per cercare `vi.mock`, eventuale reset dei moduli dell'interfaccia). `src/audit/setup.ts` fa quasi solo `setGameData`: il suo costo è il caricamento a freddo.
- **Rumore in console.** Nel log dell'audit normale `o2g2` (23,2 MB, 455.000 righe) le righe di debug dell'app che iniziano con un'etichetta fanno circa 14 MB: `[dedicationAnalyzer]` 6,9, `[applySubfeaturesProficiencies]` 5,5, `[handleSelectFeat]` 0,9, altre 0,7. In AUDIT_FULL il log arriva a 28-29 MB. Ogni riga passa dal processo figlio a quello principale. Quanto tempo costi **non è misurato** (serve una prova con e senza).
- **QA nel browser: attese fisse.** In qa:lingua-layout le 296 schermate girano **in fila**, una larghezza dopo l'altra (1440: 692 s; 375: 686 s), su una pagina sola. Dal catalogo (292 schermate abbinate al log) le sole attese fisse contate fanno **almeno 680 s su 1.363**: 1.500 ms dopo l'apertura della scheda (348 s), 600 ms in `stabilizza` (175 s), 350 ms per linguetta (91 s), aperture e cambi di scheda (66 s). Mancano le attese dentro le 192 aperture scritte come funzioni. qa:flussi: 16 percorsi in fila, ognuno con un contesto Chromium proprio; il più lungo 94-99 s.

## Timeout e crash

| Caso | Dove | Che cosa si vede | Causa probabile |
|---|---|---|---|
| **Codice 139** | `verifica-o2g1`, audit (1 su circa 23 corse di audit complete nei log) | `npm: line 65: Segmentation fault` dopo 78 s, con pochi file finiti, all'avvio del gruppo `node` | **Non determinabile dal log.** Indizi di PC sotto stress quella sera: suite del giro +25%; nell'AUDIT_FULL dello stesso giro `backgroundHeritageParte2` è fallito con un JSON illeggibile («Unexpected token … is not valid JSON»). Ipotesi: memoria o crash nativo con 11 processi che caricano insieme i dati. Il tetto a 6 riduce il rischio. Se si ripete, guardare il registro eventi di Windows e provare la RAM. |
| **`Timeout calling "onTaskUpdate"`** | `verifica-giro4`, audit (6 errori, tutti attribuiti a `k9Invariants`; 667 test verdi e 5 saltati su 690, 18 senza esito; corsa rossa) | Nessun test fallito | In vitest 2.1.9 la chiamata tra processo figlio e principale scade dopo **60 s fissi**. Scade se il principale è sommerso (11 processi e centinaia di migliaia di righe in console) o se il figlio resta bloccato da lavoro sincrono. Quel giro il PC era più carico del solito (lint 42 s contro 8, dati 20 s). Rimedi plausibili, non provati: meno processi, meno console. |
| `Worker exited unexpectedly` | `test:guardie`, citato in `fix-1h-stirpe.md` | 61 file su 63, nessun test fallito | Non indagato. |
| Uscita 3221225477 | `test:guardie`, parte audit (`docs/lezioni/test-tipi-lint.md`, 2026-11-28) | Violazione di accesso di Windows, nessun test rosso | Crash nativo del processo. Con il 139 e il caso sopra sono **tre chiusure anomale** di processi vitest in pochi giorni. |

Il timeout di `onTaskUpdate` compare anche in una seconda lezione (2026-11-29, lotto 1F), con il file senza esito di nuovo `k9Invariants` (verde da solo). Quel file monta finestre per ogni voce e ha test sincroni sulle trasformazioni: è il primo candidato anche per un blocco del processo figlio.

Nei log del coordinatore non ci sono errori di memoria JavaScript né test o hook scaduti.

## Che cosa ha trovato ogni controllo

Il campione è piccolo.

| Controllo | Rossi | Che cosa |
|---|---|---|
| dati, tsc, lint, isolati, build | 0 su 8 verifiche | - |
| suite | 2 su 8 | `giro1` istantanea del danno dei Colpi; `giro3` testi del Tian Xia |
| audit normale | 3 su 8 | `giro4` timeout; `o2g1` crash; `o2g2` righe note superate in `compagni` (un difetto del cricchetto, vero) |
| AUDIT_FULL | 2 su 7 per un motivo vero, con l'audit normale verde | `giro1`: un **difetto nuovo in testoIt** e conteggi di testoItEn; `o2g1`: un caso di testoItEn visibile solo nel completo (corretto nel commit `4ebf2b704`, alle 23:03, quando parte il rilancio del normale). In più, in `o2g1`, il JSON illeggibile di `backgroundHeritageParte2` (anomalia, non un difetto trovato). Negli altri 5 log 61 file su 61 verdi. **In questo campione nessun altro file è stato rosso per un motivo vero solo nel completo.** |
| qa:lingua-layout | 1 su 9 | `giro1`, una voce nuova (`stampa@375`) |
| qa:flussi | 0 su 9 | in `giro4` 2 attese non rispettate ma esito verde |

## Proposte, ordinate per guadagno

I minuti sono **per catena completa**, contro i circa 90 di oggi. **Non si sommano tutti**: 1 e 2 sono alternative a una parte delle altre. Sono stime non provate.

| # | Proposta | Tipo | Risparmio | Rischio di perdere copertura | Lavoro |
|---|---|---|---|---|---|
| 1 | **AUDIT_FULL solo prima del deploy** (o a fine ondata); a ogni unione resta l'audit normale | processo, decide l'utente o il coordinatore | **circa 38 min** | Medio. **In 2 giri su 7** il completo è stato rosso per un motivo vero con il normale verde, **sempre in testoIt o testoItEn**. Niente si perde prima del deploy, ma il difetto emerge dopo più unioni e va cercato tra di esse. | nessuno |
| 1 bis | **Variante consigliata:** a ogni unione il completo **dei soli testoIt e testoItEn** (stesso gruppo, in parallelo, circa 14 min più l'avvio); il resto di AUDIT_FULL prima del deploy | processo | **circa 24 min** | Basso-medio: tiene i due casi storici. Resta scoperto fino al deploy ciò che solo il completo degli altri file vedrebbe (in 7 giri: niente). Il campione è piccolo. Il filtro sui soli due file non è stato provato. | nessuno (`AUDIT_FULL=1` con il filtro sui due file) |
| 2 | **qa:lingua-layout e qa:flussi solo prima del deploy** (come in AGENTS.md e QA-PLAYBOOK); a un'unione che tocca CSS, layout o un flusso: `--solo` sulle voci interessate | processo | **circa 35 min** | Medio-basso: 1 rosso su 18 corse. Una regressione CSS larga si vedrebbe solo al deploy: con `desktop.css` o fogli globali lanciare il giro intero. | nessuno |
| 3 | **qa:lingua-layout: 1440 e 375 in parallelo** (due contesti, stesso server) | tecnica | **circa 10-11 min** | Basso come copertura; possibili esiti instabili. Va tolto lo stato condiviso (`erroriPagina`, contesto per i segnali). | piccolo-medio |
| 4 | **qa:flussi: 3 percorsi in parallelo** | tecnica | circa 8 min | Come 3; i percorsi usano attese fisse (450-550 ms), più fragili sotto carico. Provare più volte. | medio |
| 5 | **Catena unica senza pause** (verifica → FULL → QA, si ferma al primo rosso) | processo e piccolo script | in media circa 7,8 min (0-17), più di calendario che di macchina | Nessuno. Parte delle pause può essere lettura di un rosso o un rilancio: il guadagno vero è minore. | piccolo |
| 6 | **Con AUDIT_FULL nella catena, saltare l'audit normale** (inutile se passa la 1) | tecnica (`verifica-pc.sh`) | 7 min | Basso: non si perdono difetti nuovi; i numeri del modo «normale» possono diventare rossi più tardi (per esempio in `check:delegato --audit`). | piccolo |
| 7 | **Un solo gruppo di ambiente nell'audit**, dopo la divisione di k16 | tecnica | circa 7 min su AUDIT_FULL (1.436 → 1.013 s); quasi niente sul normale | Nessuna copertura persa se passa tutto. Rischio tecnico medio: `happy-dom` per i file `node` cambia l'ambiente (con `window` definito `gmSession` si comporta diversamente). L'alternativa, due vitest insieme con 3+3 processi, rende meno e viola «un comando pesante alla volta». Chi finisce k16 deve sapere che **il minimo successivo è testoIt nel gruppo in coda**. | piccolo-medio, con prova |
| 8 | **qa:lingua-layout: attese su condizioni invece che fisse** | tecnica | da sola fino a circa 5-8 min; dopo la 3 circa la metà | Medio: può cambiare ciò che viene misurato e l'elenco dei noti. | medio |
| 9 | **I 9 file «solo rapporto» fuori da `audit:effects`** (comando a parte): `sweep`, `class`, `classfeats`, `classgrants`, `situational`, `suboptions`, `archetype`, `equipment`, `ancestry` | tecnica | circa 416 s di test (22% del normale): circa 1 min di orologio per corsa, circa 2 con le due corse | Nullo o quasi come blocco: 6 non hanno `expect`, `archetype`, `ancestry` ed `equipment` controllano solo che ci siano righe. Restano rossi solo se esplodono. Prima verificare chi legge i loro JSON. Meno carico anche per il timeout. | piccolo |
| 10 | **`generate:pf2e-data` salta se l'impronta degli ingressi non cambia** | tecnica | circa 1,2-1,5 min per catena, 20 s a ogni comando dei delegati | Medio-basso: un'impronta sbagliata fa testare dati vecchi. Anche controllare 17.664 file ha un costo, da misurare. | piccolo-medio |
| 11 | **qa:flussi con `--senza-build`** subito dopo qa:lingua-layout | processo | 0,5 min | Basso **solo** nella stessa catena senza modifiche in mezzo (lo strumento avverte che non vede il codice nuovo). | piccolo |
| 12 | **Spegnere i `console.log` di debug nei test** (o toglierli da `dedicationAnalyzer`, `featProficiencies`, `featSelection`, `sheetStats`) | tecnica, stabilità | minuti non misurati | Nessuno, salvo test che controllano la console. Il filtro `onConsoleLog` non basta: agisce dopo il passaggio tra processi. | piccolo |
| 13 | Alleggerire i test più lenti della suite (riusare schede e analisi in `situationalToggleCoverage`, `situationalRowNames`; togliere le attese vere) | tecnica | al massimo 0,5-1 min su suite e guardie; di più per i delegati (le prime 4 guardie fanno metà del tempo) | Basso se i casi restano gli stessi. **Non la farei ora.** | medio |

Alternativa alla 3 e alla 4 senza toccare il codice: lanciare qa:lingua-layout e qa:flussi **insieme** (il secondo con `--senza-build`, dopo la build del primo). Risparmio teorico circa 12 min. Richiede il via dell'utente (regola «un comando pesante alla volta») e una prova di stabilità; non ho verificato per intero che le cartelle di lavoro non si disturbino.

### Quali controlli, quando (se passano 1 e 2)

| Momento | Controlli | Tempo |
|---|---|---|
| Ogni unione | dati, tsc, lint, suite, isolati, audit normale, build | circa 16 min |
| Ogni unione, con la variante 1 bis | AUDIT_FULL dei soli `testoIt` e `testoItEn` | circa 14 min in più |
| In più, secondo il diff | `qa:lingua-layout --solo …` (CSS, layout), `qa:flussi --solo …` (inventario, rune, riposo, GM, Colpo, livelli) | variabile |
| Fine ondata e prima del deploy | AUDIT_FULL, i due QA interi, QA con login | catena completa |

### Se tutto resta a ogni unione (solo interventi tecnici)

Verifica senza audit normale 9,3 + AUDIT_FULL con k16 diviso e un solo gruppo circa 17 + lingua-layout a due larghezze circa 12 + flussi a 3 circa 5 = **circa 43 minuti contro 90**. Stima: presuppone che il parallelismo non rallenti i singoli pezzi.

### Ordine consigliato

1. Subito, senza codice: decidere 1 (consiglio la variante 1 bis) e 2; usare la catena unica (5). Con 1 bis e 2 un'unione costa circa 30 minuti.
2. Finire k16 e il tetto a 6 (già in corso), poi una prova della 7.
3. Piccoli e sicuri: 6 (se la 1 non passa), 9, 12.
4. QA nel browser: 3, poi 4, con tre giri di fila identici prima di fidarsi.

## Comandi eseguiti

- `git fetch`, `git checkout -B claude/misura-test origin/lavoro/migliorie-6`: riusciti.
- Script di sola lettura nello scratchpad della sessione (lettura dei log, tempi dei passi, modello dei gruppi, attese fisse dal catalogo): riusciti.
- Lettura di `node_modules/vitest` 2.1.9 nel worktree del coordinatore (sola lettura).
- `generate:pf2e-data`: **saltato**, perché non ho eseguito test.
- `test:guardie`: **non lanciato** (solo documenti, e sul PC girava un audit). `check:delegato`: non lanciato (nessun file di codice).

## Checklist

Non applicabile: le 16 righe di «Prima di aprire la PR» riguardano modifiche a codice o dati.

## Advisor

Due consultazioni.
1. Prima di iniziare: usare solo i log; leggere i file di setup; controllare numero di processi, rumore in console, file più lunghi in AUDIT_FULL e doppioni nel codice. Da qui la ricerca che ha portato ai due gruppi di ambiente.
2. Prima di consegnare: corretti tre numeri (buchi, test del timeout, calcolo dei 957 s), tolte due affermazioni non verificate, aggiunti il tasso dei rossi veri di AUDIT_FULL e la variante 1 bis.

## Test visti rossi prima del fix

Nessun fix.

## Non verificato

- Nessuna proposta è stata provata: tutti i risparmi sono stime.
- Il modello dei gruppi non è stato controllato con una corsa vera a 6 processi; la divisione di k16 è ipotizzata in 6 parti uguali.
- Cause del codice 139 e del timeout: ipotesi.
- Costo in tempo dei `console.log`.
- I motivi segnati «probabile» nelle tre classifiche.
- Che nessun altro strumento legga i JSON dei file «solo rapporto».
- Il tempo delle «2 ore e mezza» che non compare nei log.

## Cose notate, fuori ambito

- `docs/DELEGA.md` si contraddice: la riga del 2026-11-22 dice «niente `--audit` in locale», i due punti seguenti spiegano come usare `check:delegato --audit` a fine lavoro.

## Lezione nuova / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — con `isolate: false` vitest 2 esegue un gruppo di ambiente alla volta (`node`, poi `happy-dom`) e ricicla i processi.
- Candidato strumento: i tempi di una catena si ricostruiscono dagli orari dei file → far scrivere a `verifica-pc.sh` (o alla catena unica) un riepilogo con inizio, fine, durata di ogni passo e i 10 file più lenti, per vedere le regressioni di tempo.
