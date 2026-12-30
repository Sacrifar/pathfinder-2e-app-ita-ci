# K16 per occorrenza diviso in quattro file, e audit con al massimo 6 processi

Branch `claude/audit-k16-diviso` (base `lavoro/migliorie-6`, `dbbff43d9`). Nessun cambiamento nell'app: solo audit, configurazione e lo script dell'inventario.

## Esito

- `k16Occorrenze.audit.test.ts`, il file più lento nel giro completo, è diviso in quattro parti che girano in parallelo. Nel giro completo delle quattro parti passano da circa 1325 s del file unico (misura del coordinatore) a **485 s**.
- Base, `KNOWN_CASES`, `KNOWN_SPLIT`, gruppi e impronta dell'inventario non cambiano: nessun file `.baseline.json` o `.known.ts` è modificato.
- `vitest.audit.config.ts`: `pool: 'forks'` (era già il predefinito di vitest 2.1.9) e al massimo 6 processi (`core - 1`, mai meno di 1), `minForks: 1`, come in `vitest.config.ts`. `isolate: false` resta.
- L'intero `audit:effects` con `AUDIT_FULL=1` è verde: **1292 s** prima delle correzioni della revisione e **1835 s** sul codice finale (la differenza è analizzata in fondo), contro 2000-2480 s (mediana circa 2200 s) degli ultimi giri del coordinatore.
- Nel giro **normale** non si misura un guadagno: 467 s sulla base; sul branch 492 e 424 s prima delle correzioni della revisione e **522 s sul codice finale**. Una corsa per stato, su un PC usato anche da altre sessioni: le differenze stanno nella dispersione. Senza tetto vitest usa i suoi processi predefiniti, uno per thread meno uno (PC a 12 thread; non misurato).
- **Il tetto di 6 ha fatto emergere un difetto d'ordine negli audit sul DOM** (corretto, sotto).

## File e comportamento

- `src/audit/k16OccorrenzeSuite.ts` (nuovo): i controlli di prima, in `defineK16Occorrenze(parte)`.
- `src/audit/k16OccorrenzeParti.ts` (nuovo): quali possessori prova ogni parte.
- `src/audit/k16Occorrenze.audit.test.ts`: ora è la parte 1; `k16OccorrenzeParte2…4.audit.test.ts` (nuovi) le altre. Il nome storico resta, quindi i riferimenti per nome restano validi.
- `scripts/audit/inventario-copertura.mjs`: l'inventario attribuisce gli audit leggendo il testo dei file di test. Con la logica spostata nel modulo comune, il K16 spariva da `ancestry-features`, `battleForms` e `classFeatures` (due righe passavano a «solo suite»). `SPLIT_SUITES` fa leggere il modulo come parte del test che porta il nome del K16. Rigenerato, `INVENTARIO-COPERTURA.md` è identico a quello nel repo.
- `docs/report/audit-k16-occorrenze.md`: elenco dei file aggiornato. Un commento in `k16OccorrenzeLib.ts` pure.
- `scripts/test-guardie.mjs`, `AGENTS.md`, `scripts/obsidian/*`: non nominano il file di test, nessuna modifica. `k16OccorrenzeStabile.audit.test.ts` è invariato.

- `src/audit/setup.ts`: carica le traduzioni italiane prima di ogni file (vedi «Dopo la revisione»).

## Come è diviso

L'unità è il possessore intero (una classe con le sue scelte; le ancestry-features; le forme; le regole senza possessore): gli scatti di partenza si riusano per possessore. La parte 1 prende tutto ciò che le altre non elencano, quindi una classe nuova finisce lì.

Ogni parte controlla: gli esiti delle proprie regole uguali alla base, `snapshotFailures`, i controlli positivi delle regole che prova lei (Poppet, `BattleForm`) e le regole in memoria ripristinate.

I controlli sul totale stanno una volta sola, nella parte 1: inventario e impronta, id tutti diversi, chiavi delle forme, controprova dei valori attesi, `KNOWN_CASES`, `KNOWN_SPLIT`, gruppi-eccezione per forma. Le parti girano in processi separati e non si scambiano risultati: per le regole che non prova, la parte 1 usa la base, che le altre confermano. Se tutto è verde il verdetto è quello di prima; se un esito cambia, è rossa la parte che lo prova e nomina la regola.

Controllo nuovo («la divisione in parti»): ogni parte ha il suo file con il suo numero, nessuna unità è elencata due volte o non esiste più, nessuna parte è vuota, le regole dei controlli positivi esistono.

`AUDIT_UPDATE_BASELINE=1`: la parte 1 prova da sola tutte le regole e riscrive la base; le parti 2-4 si saltano.

Rapporti: `audit-out/k16-occorrenze.json` (totali, parte 1) non contiene più `provate`, `soloScheda` e `soloNonVisibile`, che dipendono da chi ha provato la regola: stanno in `audit-out/k16-occorrenze-parte-N.json`, con `secondiPerUnita` per riequilibrare.

**Ambiente:** tutte le parti girano in `node` (nessuna riga `@vitest-environment`, la configurazione dell'audit non ne imposta uno), nello stesso gruppo degli altri file `node` e prima del gruppo `happy-dom`.

## Prova di equivalenza

### Giro completo (`AUDIT_FULL=1`, solo le quattro parti)

`AUDIT_FULL=1 npx vitest --run --config vitest.audit.config.ts k16Occorrenze.audit k16OccorrenzeParte`: 4 file, 13 test, **verdi**, 485 s.

| Parte | Unità | Regole provate | Giro delle regole |
| --- | --- | --- | --- |
| 1 | il resto (Sorcerer, Psychic, Oracle, Witch, Summoner, Necromancer, Wizard, Runesmith, Kineticist, Gunslinger, Alchemist, Champion, Commander, Animist, ancestry-features, senza possessore) | 1200 | 414 s (file: 423 s) |
| 2 | Inventor, Monk, Investigator, Fighter, Cleric, Druid, Bard, Guardian, Campione | 304 | 459 s (file: 463 s) |
| 3 | Esemplare, Exemplar, Thaumaturge, forme di battaglia | 741 | 377 s (file: 381 s) |
| 4 | Barbarian, Swashbuckler, Ranger, Rogue, Magus | 339 | 431 s (file: 435 s) |

Somma: **2584 su 2584**. Ogni parte paga in più circa 4 s di preparazione (traduzioni e inventario). Totali della parte 1: 2584 regole, 433 con effetto verificato, 8 difetti, 492 eccezioni, 1651 non verificate; `split` 1052 / 599; 56 valori attesi presenti anche senza la scelta.

Il primo giro completo, con una divisione provvisoria, era verde in 703 s (parti: 475, 17, 247, 656 s) e ha dato i tempi per unità. **Perché quattro parti e non di più:** nel giro completo dell'intero audit i file più lunghi sono ora `testoIt` (732 s) e `testoItEn` (694 s); le parti del K16 prendono 206-296 s, quindi dividerle ancora non accorcerebbe il totale in modo diretto. Se servisse, il margine c'è: Inventore (282 s nel primo giro) ed Esemplare non sono un possessore solo, ogni modifica, ikon ed epiteto ha un suo `owner.path` e i suoi scatti di partenza, quindi si possono distribuire per percorso senza perdere il riuso.

### Intero audit in modalità completa (`AUDIT_FULL=1 npm run audit:effects`)

| | Prima (giri del coordinatore) | Dopo |
| --- | --- | --- |
| Durata vitest | 2000, 2133, 2189, 2264, 2399, 2480 s (tre col PC condiviso; i più puliti 2000 e 2133) | **1292 s** |
| File / test | 61 file | 64 file verdi, 699 passati, 1 saltato |
| Più lenti | k16Occorrenze circa 1325 s, testoIt 559 s | testoIt 732 s, testoItEn 694 s, backgroundHeritageParte2 306 s, K16 parte 1 296 s |

La tabella e il resto di questa sezione descrivono il giro fatto **prima** delle correzioni della revisione. Il giro sul codice finale (1835 s) è in «Dopo la revisione».

Le basi sono diverse (i giri «prima» sono di altri stati del branch di lavoro e non li ho rifatti). Parti del K16 in questo giro (regole): 290, 255, 206, 207 s. `k16OccorrenzeStabile` verde (137 s). Nessuno script di `scripts/qa/` attivo alla partenza né alla fine.

### Il rosso trovato nel primo giro completo, e la correzione

Il primo giro completo (1285 s) aveva **7 test rossi in `k10Matrix`** (righe di incantesimi e Colpi non trovati), con le parti del K16 verdi. Da solo il file passava (12 su 12). Riprodotto con tutti gli audit `happy-dom` e una diagnostica temporanea: nel processo di `k10Matrix` armi e incantesimi erano in inglese. Quel processo aveva eseguito prima `tabelleMano`, che non caricava le traduzioni: i loader fissano `nameIt` alla prima chiamata e con `isolate: false` la cache resta. Con il tetto di 6 processi ogni processo esegue più file di seguito.

Prova minima, un solo processo, `tabelleMano k10Matrix`: **5 rossi prima**, 62 test verdi dopo.

Correzione: `await loadContentTranslations()` in `tabelleMano.audit.test.ts` (come fa `src/testSetup.ts` nella suite normale) e, in via preventiva, in `sceltaTalentiSelettore.audit.test.ts`, l'altro audit sul DOM che non le caricava (per questo non ho un rosso che la dimostri). Gli elenchi noti dei due file non cambiano. Questa correzione locale è poi stata **sostituita** da quella nel setup (vedi «Dopo la revisione»).

### Giro normale

Il campione è lo stesso di prima: **605** regole nel file unico (199 s di giro, 207 s il file) e 173 + 79 + 310 + 43 = **605** nelle quattro parti (13-38 s ciascuna).

La colonna «Dopo» è la corsa fatta **prima** delle correzioni della revisione; una precedente (prima della correzione di `k10Matrix`) era verde in 492 s. La corsa sul **codice finale** è verde in **522 s** (vitest 503,6 s; 64 file, 693 passati e 5 saltati; K16: 173 + 79 + 310 + 43 = 605 regole in 23-59 s per parte; nessun processo del QA alla partenza né alla fine).

| `npm run audit:effects` | Prima (`dbbff43d9`) | Dopo |
| --- | --- | --- |
| Tempo totale (con la generazione dei dati) | 467 s | 424 s |
| Durata vitest | 438,8 s | 401,5 s |
| File / test | 61 file, 686 passati, 5 saltati | 64 file, 693 passati, 5 saltati (+7: i controlli ripetuti nelle parti e quello sulla divisione) |
| Più lenti (nella corsa da 492 s) | sweep 235 s, **k16Occorrenze 207 s**, archetype-testmatrix 170 s | sweep 216 s, archetype-testmatrix 142 s, k10Matrix 127 s |

### Casi finti (non nel commit)

Due modifiche temporanee insieme, giro normale delle quattro parti:

1. nella base, `class-features:Dense Plating#0:Resistance` spostata da `effetto` ad `atteso` (regola della parte 2);
2. in `KNOWN_CASES`, `concessione:breath-control` da 1 a 2.

Risultato: 2 test rossi su 13.

- Parte 2: `class-features:Dense Plating#0:Resistance: base atteso, ora effetto`.
- Parte 1, cricchetto: `concessione:breath-control: 1 casi, in KNOWN_CASES 2`. Il suo confronto degli esiti è rimasto verde.
- Parti 3 e 4: verdi.

Annullate entrambe: `git diff` di base e `.known.ts` vuoto.

### Modalità di rifacimento della base

Con `AUDIT_UPDATE_BASELINE=1` sulle sole parti 2-4: 3 file e 6 test saltati, base non toccata.

## Test visti rossi prima del fix

Non c'è un difetto da correggere. I rossi visti sono i due casi finti sopra, più un rosso vero durante il lavoro: l'inventario rigenerato dopo la divisione toglieva il K16 da quattro righe (corretto con `SPLIT_SUITES`).

## Checklist

- File toccati solo in `src/audit/`, `vitest.audit.config.ts`, `scripts/audit/inventario-copertura.mjs`, `docs/report/`: sì (`check:delegato` con `--allow`).
- Base ed elenchi noti invariati: sì.
- Modifiche sotto `src/audit` dichiarate: sì (sopra).
- Dati, i18n, CSS, codice dell'app: non toccati.
- Nomi italiani nuovi per il gioco: nessuno.

## Comandi eseguiti

| Comando | Risultato |
| --- | --- |
| `npm run audit:effects` sulla base | verde, 467 s |
| `AUDIT_FULL=1` sulle quattro parti, divisione provvisoria | verde, 703 s |
| `AUDIT_FULL=1` sulle quattro parti, divisione finale | verde, 485 s |
| giro normale delle quattro parti con i due casi finti | rosso come atteso (2 test), 76 s |
| `AUDIT_UPDATE_BASELINE=1` sulle parti 2-4 | 6 test saltati, base intatta |
| `npm run audit:effects` dopo | verde, 64 file, 693 passati e 5 saltati, 492 s |
| `npm run test:guardie` | verde: 63 file (3709 passati, 11 saltati), audit 12 file (159), isolati 2 |
| `npx tsc -b` | verde |
| `npx eslint` sui file cambiati | 1 errore (`no-useless-escape` nel modulo comune), corretto; poi pulito. `scripts/**` è ignorato da eslint |
| `npm run obsidian:esporta -- --vault <cartella temporanea>` | 503 file, 0 avvisi |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` | VERDE |

Poi, dopo la correzione di lint:

| Comando | Risultato |
| --- | --- |
| `AUDIT_FULL=1 npm run audit:effects` | rosso: 7 test di `k10Matrix`, 1285 s |
| `AUDIT_FULL=1`, solo `k10Matrix` | verde (12) |
| `tabelleMano k10Matrix` in un processo, prima della correzione | rosso (5) |
| `tabelleMano k10Matrix` e `sceltaTalentiSelettore k10Matrix`, dopo | verdi |
| `AUDIT_FULL=1 npm run audit:effects`, dopo | verde, 1292 s |
| `npx eslint` sui due file, `check:delegato` (con `tsc -b`) | puliti, VERDE |
| `npm run audit:effects`, codice finale | verde, 424 s |

Dopo la revisione (traduzioni nel setup):

| Comando | Risultato |
| --- | --- |
| `k16Occorrenze.audit -t "la divisione in parti"` con i due casi finti, poi senza | rosso, rosso, verde |
| `tabelleMano k10Matrix` in un processo | verde (62) |
| `AUDIT_FULL=1 npm run audit:effects` | verde: 64 file, 699 passati e 1 saltato, 1835 s |
| `npm run test:guardie` | verde: 63 file (3709 passati, 11 saltati), audit 12 file (159), isolati 2 |
| `npx eslint` sui file cambiati, `check:delegato` (con `tsc -b`) | puliti, VERDE (12 file) |

E, per ultimo, `npm run audit:effects` (normale) sul codice finale: verde, 522 s. Dopo l'audit sono cambiati solo i documenti.

## Dopo la revisione (2 basse)

### 1. Traduzioni nel setup dell'audit

La causa del rosso di `k10Matrix` valeva anche per il gruppo `node`: 47 file di audit su 64 non caricavano le traduzioni, e vari chiamano i loader. Ora `src/audit/setup.ts` fa `await loadContentTranslations()` prima di ogni file, come `src/testSetup.ts`. Ho cercato in `src/audit` controlli che si aspettino i dati senza traduzioni (`areContentTranslationsLoaded`, `contentTranslationFiles`, attese di `nameIt` assente): nessuno, e il giro completo è verde senza toccare elenchi noti. La via per un file che li volesse è nel commento di `setup.ts` (`vi.resetModules()` e import dopo, come `testoIt`).

Le correzioni locali di `tabelleMano` e `sceltaTalentiSelettore` sono **tolte**: i due file sono identici alla base. `tabelleMano k10Matrix` in un processo, solo con il setup: 62 test verdi.

### 2. Casi finti sul controllo «la divisione in parti» (a mano, non nel commit)

| Modifica temporanea | Esito (`k16Occorrenze.audit -t "la divisione in parti"`) |
| --- | --- |
| `Monk` elencato in due parti | rosso: `unita' elencate due volte: [ 'Monk' ]` |
| `k16OccorrenzeParte3` con `defineK16Occorrenze(1)` | rosso: `k16OccorrenzeParte3.audit.test.ts con la parte 2` |
| entrambe annullate | verde |

### Audit completo con il setup: 1835 s contro 1292 s

Verde (64 file, 699 passati, 1 saltato). La differenza **non viene dal caricamento delle traduzioni**. Confronto file per file dei due giri (log già fatti, senza rilanci):

| Gruppo | Somma dei tempi dei file, 1292 s → 1835 s | Rapporto |
| --- | --- | --- |
| 21 file che le traduzioni le caricavano già | 3787 → 5593 s | ×1,48 |
| 43 file che non le caricavano | 700 → 1104 s | ×1,58 |
| ambiente `node` (50) | 2469 → 4093 s | ×1,66 |
| ambiente `happy-dom` (14) | 2019 → 2604 s | ×1,29 |

- La divisione «già con le traduzioni / senza» da sola non basta: i nomi si fissano alla prima chiamata dei loader nel processo, quindi nel giro da 1292 s anche un file `node` che caricava le traduzioni poteva lavorare su una cache solo inglese lasciata da un file precedente. Lo stesso vale per il giro delle regole del K16 (290, 255, 206 e 207 s → 487, 519, 426 e 389 s).
- **Il controllo più pulito è il gruppo `happy-dom`** (14 file, in processi riciclati dopo quelli `node`, secondo la misura del coordinatore): con le correzioni locali di allora tutti caricavano le traduzioni, quindi lo stato dei dati è lo stesso nei due giri. Eppure sono rallentati: `k9Strikes` ×1,66, `k9Stats` ×1,58, `k10Matrix` ×1,80. `testoIt` e `testoItEn`, che restano a girare fino alla fine, solo ×1,14 e ×1,17: fa pensare a un carico limitato a una parte della finestra.
- **Costo del caricamento:** circa 3-4 s la prima volta in un processo. La preparazione fissa delle parti del K16 (traduzioni e inventario) era di 4 s ed è ora di 0-1 s; chi le caricava già pagava lo stesso costo in `beforeAll`. Le chiamate successive riusano la stessa promessa. La somma di tutti i `setup` di vitest passa da 189 a 228 s: 39 s su 64 file, cioè **al massimo 0,6 s per file** e meno di 10 s di orologio con 6 processi, anche attribuendoli tutti alle traduzioni (e non è così: `collect` cresce del 17% nello stesso giro, e nei giri normali senza traduzioni nel setup la somma andava da 202 a 232 s).
- **Causa probabile: il PC condiviso.** Secondo il coordinatore, nella finestra del giro (08:43-09:14) la sessione «Misura dei test» faceva le misure «prima» dei QA nel browser (`qa:lingua-layout` e `qa:flussi` interi, circa 36 minuti: due browser Playwright più la build). Il rallentamento non uniforme, con alcuni file brevi invariati, è compatibile. Non è una misura: i miei controlli dei processi, solo alla partenza e alla fine, non li hanno visti, e nella cartella di quella sessione che ho guardato l'ultimo file scritto prima del giro è delle 08:39:49. Su indicazione del coordinatore non ho rimisurato il giro completo. Anche i suoi giri «prima» andavano da 2000 a 2480 s.
- **Alternativa** (caricare solo negli audit che leggono i nomi, con una guardia): non la propongo. Il costo misurato è piccolo, e la guardia dovrebbe indovinare quali file arrivano ai loader anche per vie indirette: è proprio la dipendenza dall'ordine che il setup elimina.

## Seguiti (fuori da questo lotto)

- `inventario-copertura.mjs`: anche `backgroundHeritage` tiene i controlli in un modulo comune che l'inventario non legge. Non ho verificato quante righe cambierebbero aggiungendolo a `SPLIT_SUITES`.
- `testoIt` e `testoItEn` sono ora il collo di bottiglia del giro completo.
- `scripts/checkDelegato/auditRun.mjs` ha un commento secondo cui, con la configurazione dell'audit, le opzioni di pool fanno partire 0 test. Con `minForks: 1`, `--poolOptions.forks.maxForks=1` da solo ha fatto girare i test (prove a coppie qui sopra): il commento sembra superato.

## Non verificato

- Una corsa «prima» in modalità completa su `dbbff43d9` fatta da me: uso i tempi del coordinatore.
- `AUDIT_UPDATE_BASELINE=1` sulla parte 1 (rifà davvero la base, circa mezz'ora): non lanciato.
- Suite completa, `test:isolated`, build: non toccati dal lotto, non lanciati.
- Una sola corsa per ogni misura: differenze di qualche decina di secondi possono essere rumore.

## Da ricontrollare nel browser

Nulla: l'app non cambia.

## Decisioni richieste

Nessuna.
