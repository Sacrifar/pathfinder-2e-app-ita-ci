# QA nel browser in parallelo e build condivisa

Lotto sulle proposte 3 e 4 di `misura-test.md` (PR #384). Branch `claude/qa-parallelo`, base `lavoro/migliorie-6` (dbbff43d9).

## Esito

Fatto (branch `claude/qa-parallelo`: commit del codice 587285bb8, poi quello con gli esiti dei controlli). `qa:lingua-layout` esegue le due larghezze insieme, `qa:flussi` al massimo 3 percorsi insieme, e con `--riusa-build` i due comandi usano una sola build.

| comando | prima | dopo | differenza |
|---|---|---|---|
| `qa:lingua-layout` | 1353 s (nel riassunto 1325 s, build 32 s) | 757 s (744 s, build 32 s) | −596 s (−44%) |
| `qa:flussi` | 771 s (747 s, build 25 s) | 297 s (259 s, build riusata) | −474 s (−61%) |
| **insieme** | **2124 s (35 min)** | **1054 s (18 min)** | **−1070 s (−50%)** |

Un giro per comando prima e uno dopo, su questo PC, con `npm run` (compresa la rigenerazione dei dati che parte da sé). Tutti partiti con il PC libero (3 controlli di fila senza vitest, tsc, build o altri QA). A fine giro «dopo» erano vivi 1 e 2 processi pesanti di altre sessioni: per un tratto non misurato quei giri hanno avuto il PC in comune. I giri «prima» sono finiti con il PC libero. I tempi «dopo» quindi non sono favoriti. Dei 474 s dei flussi, circa 25 vengono dalla build riusata.

### Il risultato è identico

- `qa:lingua-layout`: `attuali.json` **uguale byte per byte** (315 voci); `riassunto.md` diverso solo nella riga della durata; le 296 righe di avanzamento uguali e nello stesso ordine (tolti i secondi); uscita 0 prima e dopo; 0 nuove, 0 aumentate, 0 risolte, 0 ridotte.
- `qa:flussi`: tabella uguale tolti i secondi (16 percorsi@larghezza, stessi passi e stesse attese, 0 non rispettate, 0 interrotti); uscita 0 prima e dopo. I secondi per percorso sono quasi quelli di prima (differenze da −2 a +7 s).

### Un difetto fa ancora uscire con 1

- **Layout:** CSS iniettato con `QA_CSS_EXTRA`, che allarga la pagina solo sotto i 400 px; `--solo home,difesa --riusa-build`. Uscita **1**; due voci nuove, `home@375` e `difesa@375` (`scorrimento-orizzontale`, 600>375); `home@1440` e `difesa@1440` a 0 voci. Le due larghezze non si mescolano.
- **Flussi:** due difetti messi apposta nei percorsi e poi tolti; `--solo rune,gm-scorrimento,colpo --riusa-build`, 5 percorsi@larghezza, 3 insieme. In `colpo` un'attesa che fallisce solo a 375, in `rune` un errore solo a 1440. Uscita **1**: rilievo nuovo solo `colpo@375|…|PROVA-DIFETTO-FINTO`; solo `rune@1440` interrotto («PROVA-INTERRUZIONE-FINTA»), con `rune@375`, `gm-scorrimento@375` e i due `colpo` arrivati in fondo; «30 attese valutate, in elenco 29» sulle due larghezze di `colpo` (l'attesa in più c'era in tutte e due). Dopo la rimozione `git diff` di `scripts/qa/flussi` e `docs/audit` è vuoto.

## File e comportamento

| file | che cosa cambia |
|---|---|
| `scripts/qa/parallelo.mjs` (+ `.d.mts`), nuovo | `inParallelo`: al massimo N compiti insieme; risultati per indice; le righe del primo compito aperto escono subito, le altre aspettano il turno; se uno lancia un errore non ne partono altri, si aspettano quelli partiti e l'errore arriva a chi chiama. `leggiParalleli` per `--paralleli`. |
| `scripts/qa/impronta-build.mjs` (+ `.d.mts`), nuovo | Impronta dei sorgenti della build: repo tranne `docs/`, `.claude/` e `*.md` (indice di git + contenuto dei file modificati, cancellati e nuovi), tutto `src/data/generated/` con le sottocartelle, file `.env*`, variabili `VITE_*`. Circa 1 s. |
| `scripts/qa/ambiente-qa.mjs` | `riusaBuild`: riusa la build solo con la stessa impronta. L'impronta si scrive dopo una build finita, con il controllo dei moduli cloud superato e i sorgenti fermi durante la build; si cancella prima di costruire. `stato.contesto` → `stato.contesti` (più Chromium da chiudere se il giro è interrotto). |
| `scripts/qa/layout-schermate.mjs` | `eseguiGiro` ha `paralleli`, predefinito **1**: `layout.mjs` e `scatti.mjs` restano in fila. Esiti uniti nell'ordine delle larghezze. |
| `scripts/qa/lingua-layout.mjs` | Larghezze in parallelo (`--paralleli 1` = in fila); `--riusa-build`; errori di pagina tenuti per pagina (prima erano in una variabile unica, che in parallelo avrebbe passato l'errore di una larghezza all'altra); voci rimesse nell'ordine del giro in fila prima di confronto, riassunto ed elenco. |
| `scripts/qa/flussi.mjs` | Percorsi in parallelo (predefinito e tetto 3, `--paralleli` da 1 a 3); risultati nell'ordine di `indice.mjs`; `--riusa-build`. |
| `src/utils/qaParallelo.test.ts`, nuovo | 13 test su `inParallelo` e sull'impronta (in un repo git temporaneo). |
| `docs/QA-PLAYBOOK.md` | Parallelo, `--riusa-build`, durate nuove. |
| `docs/DELEGA.md` | `--audit` non si usa in locale (tre punti allineati); durata di `test:guardie`. |

**Percorsi in serie: nessuno.** Il coordinatore chiedeva di tenere in serie chi condivide una porta o uno stato. Controllato: ogni percorso@larghezza ha il suo profilo Chromium (`flussi-<nome>-<larghezza>`, cancellato prima di partire), quindi `localStorage` è separato, compresa la sessione GM finta (`qa-sessione`), che vive nella pagina; la porta è una sola ma l'anteprima serve solo file; `json.mjs` usa una cartella `mkdtemp` sua e i download sono del contesto. L'unico file comune è `console.log` della cartella di lavoro, scritto in coda a blocchi (`appendFileSync`).

**Limite del parallelo dentro `qa:lingua-layout`:** due larghezze, quindi al massimo 2.

Cose che cambiano a schermo nel terminale: la riga «Anteprima…» dice che il giro è in parallelo; le righe del 375 escono insieme, dopo quelle del 1440 (nei flussi, nell'ordine dei percorsi), quindi l'avanzamento si vede a blocchi. Se un browser cade con un errore non gestito, il comando aspetta la fine degli altri partiti prima di uscire con 1.

**Altri lettori controllati:** `eseguiGiro` → `layout.mjs`, `scatti.mjs` (invariati, in fila); `stato.contesto` → solo `ambiente-qa.mjs`, `lingua-layout.mjs`, `flussi.mjs`; `scripts/audit/inventario-copertura.mjs` legge `layout-schermate.mjs` come testo (`SCHERMATE_BASE`, `CLASSI_MODALE`, `CLASSI_EXTRA`: non toccati).

## Comandi eseguiti (con risultato)

- `npm run qa:lingua-layout -- --out <scratchpad>` prima: uscita 0, 1353 s. Dopo: uscita 0, 757 s.
- `npm run qa:flussi -- --out <scratchpad>` prima: uscita 0, 771 s. Dopo, con `--riusa-build`: uscita 0, 297 s («stessi sorgenti dell'ultima build di QA, si riusa quella»).
- Difetto finto del layout: uscita 1 (vedi sopra), con la build riusata. Che le modifiche ai documenti non cambino l'impronta lo prova il test «è stabile e non cambia con i documenti».
- Difetto finto dei flussi: uscita 1 (vedi sopra), 83 s. Sorgenti cambiati rispetto all'ultima build: `--riusa-build` l'ha **rifatta** («nessuna build di QA fatta con questi sorgenti, si ricostruisce»).
- Opzioni errate (`--paralleli 5`, `--paralleli` senza valore, `4`, `0`, `--senza-build --riusa-build` sui due comandi): uscita 2 prima della build.
- `npm test -- --run src/utils/qaParallelo.test.ts --poolOptions.forks.maxForks=2`: 13/13.
- `eslint` sui file toccati: 0 errori; gli script `scripts/qa/*.mjs` sono esclusi dalla configurazione di lint (controllati con `node --check`).
- test:guardie: esito **verde**, 213 s con `npm run` (63 file nella corsa principale, 3709 test passati e 11 saltati; 12 file audit, 159 test; 1 file isolato, 2 test). Attesa del PC libero: 43 min.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lotto>"` (senza `--audit`): **verde**, 84 s (`tsc -b` 0 errori, eslint, fixture QA, test dei file cambiati). La base nel frattempo è avanzata di 48 commit, nessuno su `scripts/qa`, `DELEGA.md` o `QA-PLAYBOOK.md`.
- `AUDIT_FULL=1 npm run qa:flussi -- --riusa-build`, in parallelo: **uscita 0**, 17 percorsi@larghezza, 0 interrotti, 0 non rispettate, 341 s (build rifatta: l'ultima era quella del difetto finto). Un «prima» del modo completo non l'ho misurato; il confronto è con l'elenco noto, che è esatto.
- Non lanciati (controlli completi del coordinatore): suite completa, `test:isolated`, audit degli effetti, build di deploy.

## Checklist

1. Test rosso prima del fix: **in parte** (vedi sezione sotto).
2. Stringhe nelle due lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: n.a. per l'app; gli strumenti sono provati a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, numeri presi dai log e dai riassunti dei giri.
11. Regola dal manuale: n.a.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, nessun test esistente importa i file modificati (grep di `scripts/qa` in `src/**/*.test.ts`: importano solo `derive-fixture`, `confronta-html` e le fixture, non toccati); le guardie coprono `inventario-copertura`.
15. Tutte le strade dello stesso dato: sì (riga «Altri lettori controllati»).
16. Collisioni e doppioni: sì; spazi condivisi tra giri insieme controllati (profili, cartelle, `localStorage`, file di fixture scritto e riletto senza attese in mezzo).

## Test visti rossi prima del fix

- `qaParallelo.test.ts › cambia con i dati generati nelle sottocartelle (i pezzi delle creature)`: **rosso** prima della correzione (l'impronta segnava `generated/creatures/` come «assente»: se cambiavano le creature, `--riusa-build` avrebbe usato la build vecchia).
- Gli altri 12 test **non sono mai stati visti rossi**: sono nati con i due moduli nuovi (funzione nuova, nessun comportamento da correggere) e sono stati lanciati la prima volta a codice scritto. La prova sul risultato finale sono i giri veri qui sopra.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente nell'app.

## Non verificato

- **Stabilità nel tempo:** in parallelo e interi, `qa:lingua-layout` è girato **una volta** (verde e identico) e `qa:flussi` **due** (normale e `AUDIT_FULL=1`, che comprende i 16 del normale), sempre verde; in più i giri col difetto finto, senza rossi diversi da quelli messi apposta. Sono pochi giri: un rosso raro da carico non è escluso.
- Interruzione (Ctrl+C) con più Chromium aperti: il gestore li chiude tutti, ma non è stato provato (su Windows un segnale dall'esterno non si intercetta).
- `--aggiorna` e `--abbassa` in un giro in parallelo: non lanciati; scrivono dopo la fine del giro, dagli stessi dati rimessi in ordine.
- `layout.mjs` e `scatti.mjs` dopo la modifica di `eseguiGiro`: solo `node --check` (vogliono un dev server). Per loro `paralleli` vale 1; l'ordine in fila di `inParallelo` ha un test.
- `--paralleli 1` nei due comandi: non lanciato in un giro vero.
- `--riusa-build` non vede `node_modules`: dopo un'installazione che non cambia `package-lock.json` va omesso.
- Un PC più carico o più lento: i percorsi hanno attese a tempo fisso e con 3 Chromium insieme potrebbero dare rossi che da soli non danno. In quel caso: `--solo <percorso>` per conferma, oppure `--paralleli 2`.

## Righe pronte per AGENTS.md (da applicare con l'ok dell'utente)

Non le ho applicate: `CLAUDE.md` importa `AGENTS.md`, e non modifico quel file su richiesta di un'altra sessione.

1. «Controlli pesanti in CI», in fondo (le durate di `test:guardie`):

```
prima:  `test:guardie` (~2 minuti, `maxForks=2`, rigenera i dati)
dopo:   `test:guardie` (circa 3,5-5 minuti, `maxForks=2`, rigenera i dati)
```

2. Comandi, riga `qa:lingua-layout`:

```
prima:  ~25 min, alone on the PC
dopo:   ~13 min (the two widths run in parallel), alone on the PC
```

3. Comandi, riga `qa:flussi`:

```
prima:  ~13 min (AUDIT_FULL=1: ~15 min), alone on the PC
dopo:   ~5 min (AUDIT_FULL=1: ~6 min) with 3 flows in parallel, alone on the PC; `-- --riusa-build` right after qa:lingua-layout reuses its build
```

`docs/DELEGA.md` rimanda a `docs/report/misura-test.md`, che sta sul branch della PR #384: finché non è unita, il rimando è a vuoto.

## Lezione nuova / Candidato hook / Candidato strumento

- `docs/LEZIONI-AGENTI.md` (riga sul controllo prima della PR) dice ancora di usare `--audit`, contro la regola ora allineata in `DELEGA.md`. La lista breve la modifica solo il coordinatore.
- Candidato strumento: il controllo «PC libero» di `DELEGA.md` cerca `vitest|test-guardie|tsc|vite build` e **non vede i QA nel browser** (`scripts/qa/…`) né gli audit lanciati con `node` (`scripts/audit/…`). Basta aggiungere `scripts[\\/](qa|audit)[\\/]` all'espressione, o farne un comando (`npm run pc:libero`).

## Advisor

Due consultazioni in questo lotto.

1. Prima di scrivere il codice: parallelo come opzione di `eseguiGiro` con predefinito 1 (per non toccare `layout.mjs` e `scatti.mjs`); errori di pagina e contesti per giro; ordine delle voci ripristinato; impronta scritta solo a build finita; prove richieste (confronto byte per byte, difetto finto per larghezza e per percorso).
2. Prima della consegna: nessun difetto di codice sui risultati; commit subito, `check:delegato` da lanciare, correzioni a tre frasi del report, nota su `misura-test.md`, e `AUDIT_FULL=1` in parallelo da dire in chiaro.
