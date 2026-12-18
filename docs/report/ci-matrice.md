# Controlli lunghi in CI a matrice (lotto in coda, ok utente 2026-12-18)

Obiettivo: togliere dal PC i controlli che durano ore, dividendoli in pacchetti paralleli nella CI pubblica (`Sacrifar/pathfinder-2e-app-ita-ci`, minuti gratuiti, circa 20 lavori insieme da 4 core e 16 GB).

## Primo passo: giro intero del banco
- Workflow a matrice sul banco di certificazione: `CERT_PARTI`/`CERT_PARTE` (divisione per resto, già nel banco), circa 20 pacchetti, uno strato o una parte per lavoro.
- Un lavoro finale raccoglie avanzamento e scarti (artefatti) e dà un esito unico; avvio e attesa con `scripts/ci-pubblica.sh`.
- Prova di accettazione: stessi PG ed esiti del giro intero sul PC alla punta 85e0ba015 della #810 (verde, 57 PG).
- Stima da verificare: da circa 5 ore sul PC a 30-40 minuti.

## Attendibilità prima della velocità (utente 2026-12-18)
- Il lavoro finale è rosso se manca anche un solo pacchetto, se un pacchetto è uscito senza esito o se la somma dei PG esaminati non è il totale atteso (nessun PG saltato o contato due volte).
- Ogni pacchetto scrive punta, PG e strati che ha eseguito: l'esito si confronta con l'elenco del piano, non con «nessun rosso».
- Prova di equivalenza: un giro verde e uno con un difetto reintrodotto apposta, che deve dare rosso sullo stesso PG sia sul PC sia in CI.
- Due giri in CI sulla stessa punta devono dare esiti identici (niente instabilità dovute al parallelo); un rosso instabile non si accetta come verde.
- Fino a prova superata il giro sul PC resta il riferimento.

## Poi: lo stesso metodo su ogni controllo lungo (richiesta utente 2026-12-18)
1. Inventario dei tempi: giro intero, audit, `test:isolated`, `test:shuffle`, suite completa, giri mirati.
2. A matrice quelli in cui il risparmio supera il costo di preparazione di ogni macchina (circa 5 minuti).
3. Aggiornare COMANDI.md e LEZIONI-AGENTI: i giri lunghi non si lanciano più sul PC.

## Implementazione

### Esito

Workflow scritto su `claude/ci-matrice` alla base `92d9af1bd`, senza commit né push. Il piano ricavato da `pianoIntero()`, a monte di `campionePer`, contiene 37 ladri e 20 bardi. Il progresso conserva ora ogni chiamata di fine PG con gli scarti residui individuali, compresi eventuali doppioni. I PG in costruzione restano esclusi.

### File e comportamento

`.github/workflows/giro-banco.yml` usa il piano di `scripts/giro-banco/matrice.mjs` per generare 20 lavori indipendenti. La divisione per resto conserva l'ordine del piano. Ogni file che costruisce un campione esegue insieme tutti i controlli che lo usano. I tre file di sole prove di supporto girano una volta ciascuno.

| File principale in `strati/` | Parti | Strati con un esito per PG | Altri file nella parte 0 |
|---|---:|---|---|
| `comandi.cert.test.ts` | 13 | comandi e pannelli | — |
| `scelte.cert.test.ts` | 3 | scelte e proprietà | `proprieta.cert.test.ts` |
| `numeri.cert.test.ts` | 2 | numeri e situazioni | `situazioni.cert.test.ts`, `volatili.cert.test.ts` |
| `scheda.cert.test.ts` | 2 | scheda | — |

Con 13 parti ciascun lavoro dei comandi tratta 4 o 5 PG. In [bug-banco-4.md](bug-banco-4.md) bard-09 ha richiesto 404,13 s per i soli comandi, rogue-29 72,85 s per la prova di proprietà. Sono riferimenti locali. Durate e distribuzione dei carichi sui runner restano da misurare.

- `pacchetto.mjs` avvia Vitest e scrive `esito.json` anche in caso di uscita rossa. Legge i completamenti effettivi da `src/certificazione/progresso.ts`. Un'interruzione del runner prima della scrittura lascia un pacchetto assente o senza esito, rilevato dal finale. Gli artefatti conservano anche i JSON di avanzamento e, per le scelte, il log L8.
- `piano.ts` usa lo stesso piano del banco, senza ricostruire i livelli. `campionePer` serve scheda, comandi e pannelli. Numeri e scelte pianificano le stesse classi nello stesso ordine con seme 1. `finale.mjs` controlla per ogni strato identità, parte, punta, codice, completezza, unicità e scarti. L'esito unico omette gli orari. Nel confronto tra pubblicazioni va escluso lo SHA del commit pubblico.
- La divisione delle scelte rinvia due verifiche al confronto globale. Il finale ricompone le righe `CERT_L8` e `CERT_L8_PROPRIETA`, passa il log a `CERT_L8_RISPOSTE` e pretende che Vitest abbia superato l'unico test di aggregazione delle varianti e delle cause superate. Anche il fallimento di un lavoro della matrice o di preparazione rende rosso il riepilogo.
- `scripts/ci-pubblica.sh` separa i rami `ci-banco/**` e registra la punta sorgente nel trailer `Banco-Punta` del commit pubblico. Senza trailer vale lo SHA del checkout. Nell'indice temporaneo prende i workflow da `CI_BASE`. Solo per revisioni senza `scripts/giro-banco/` come la #810 innesta gli strumenti e il registratore `progresso.ts`. Nessun cambio ai confronti della revisione sotto esame. `ATTENDI=1` scarica e stampa il riepilogo. Istruzioni in [COMANDI.md](../COMANDI.md), percorso in [MAPPA-APP.md §2.13](../MAPPA-APP.md).

Altri lettori controllati: `scripts/progresso-banco.mjs`, `progresso.test.ts`, `scheda.ts`, i quattro file con percorso per PG, l'aggregatore di `scelte.cert.test.ts` e il filtro dei rami di `ci.yml`.

### Comandi eseguiti

- Vitest con minimo un fork e massimo due, un comando per volta. `progresso.test.ts` e `eccezioni.test.ts` verdi, 170/170 in 16,85 s. Aggiornata l'asserzione esatta del JSON per includere il nuovo campo.
- `node node_modules/vite-node/vite-node.mjs --config vitest.cert.config.ts scripts/giro-banco/piano.ts` ha scritto 57 ID. Nessuna differenza sotto `src/certificazione/` tra le revisioni Git `85e0ba015` e `92d9af1bd`.
- Un solo pacchetto reale con `CERT_PUNTA` uguale allo SHA di HEAD, `CERT_STRATO=scelte CERT_PARTI=57 CERT_PARTE=0`, `CERT_PROGRESSO` in una cartella nuova dello scratchpad e `node scripts/giro-banco/pacchetto.mjs`. 39/39 in 67,73 s. Il JSON contiene codice 0, rogue-01 una volta in scelte e una in proprietà, 1/1 e zero scarti per entrambi. Nel log ci sono entrambe le righe L8.
- Test «aggrega i valori effettivi di tutte le parti del piano» su tre frammenti sintetici con gli ID reali. 1/1 in 26,95 s, 26 prove escluse dal filtro. Il report JSON indica un test superato.
- `node --test scripts/giro-banco/finale.test.mjs` verde, 16/16. Il comando finale legge artefatti finti su disco. Un verde e 14 rossi attesi, con controllo del codice, del colore, del motivo e del riepilogo. Coperti pacchetto assente, senza esito o estraneo, PG mancante, doppio, estraneo o nella parte errata, codice rosso o assente, punta diversa, indice errato, strato mancante, scarti e filtro L8 senza prove. La sedicesima prova verifica il salvataggio del codice 1 con elenco vuoto quando Vitest non si avvia. Il lavoro `piano` lancia le stesse prove prima della matrice.
- ESLint con `--no-ignore` sui file TS e MJS modificati, verde. `bash -n scripts/ci-pubblica.sh` verde. `actionlint` non disponibile, YAML letto con `js-yaml` e controllato a mano.
- `npm.cmd run check:delegato -- --base lavoro/migliorie-6 --no-tsc --allow "…"` verde sui 12 file del lotto, incluse fixture QA e prova del progresso. Impostati `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2`. `git diff --check` pulito.
- test:guardie: verde in 658 s, 6.257 superati e 35 saltati. Principale 6.048 superati e 32 saltati, audit 195 e 3, isolati 14 e 0. La sandbox ha negato CIM e la richiesta di elevazione non è andata a buon fine. Prima dell'avvio due letture di `Get-Process` hanno mostrato solo il vecchio processo Node 22712 del 13 dicembre, CPU ferma a 0,25 s.

### Test visti rossi prima del fix

`progresso.test.ts` › «registra ogni PG concluso con gli scarti propri, anche se ripetuto» ha ricevuto `undefined` prima dell'aggiunta del campo `eseguiti`.

Per `finale.test.mjs` il primo avvio è fallito in importazione, prima di creare `finale.mjs`. I casi singoli sono stati verificati con artefatti alterati dopo la scrittura del comando. Le prove del filtro L8 vuoto e dell'avvio fallito sono state aggiunte dopo la prima verifica.

### Checklist

1. Rosso prima della modifica, sì per il progresso. Per il finale è fallita la raccolta come indicato sopra.
2. Stringhe bilingui, n.a. Solo messaggi operativi della CI.
3. Nomi inglesi a schermo, n.a. Nessuna interfaccia modificata.
4. Slug e ID Foundry, n.a. Qui si confrontano gli ID del piano.
5. Livello, n.a. Nessun cambio ai copioni.
6. Righe del pannello, n.a. Nessun controllo di gioco aggiunto.
7. Inventario, n.a. Nessun dato del PG salvato dall'app cambia.
8. Desktop e mobile, n.a. Nessuna modifica visiva.
9. Doppia applicazione, n.a. Nessun effetto di gioco.
10. Report e codice, sì. Verificati i conteggi della matrice, del piano e del pacchetto.
11. Manuali e description, n.a. Nessuna regola di gioco modificata.
12. Advisor, n.a. Strumento assente.
13. Estensione ad altri oggetti, n.a. Nessun oggetto modificato.
14. Test dell'area, sì per il perimetro del brief. I giri integrali restano al coordinatore.
15. Lettori dello stesso dato, sì. Elencati sopra.
16. Collisioni, sì. Cartella nuova, artefatti distinti per strato e parte, verifica dei doppioni anche a parità di conteggio.

### Advisor

Nessuna consultazione, strumento non disponibile.

### Da ricontrollare nel browser

Nessuna schermata dell'app interessata.

### Non verificato

Nessuna pubblicazione né esecuzione reale su Actions. Nessun giro intero locale, suite completa, build, audit separato o `tsc -b` completo sul PC. Il coordinatore esegue le prove di accettazione con lo stesso `CI_BASE` che contiene questa implementazione.

1. Pubblicare `85e0ba015` due volte con nomi distinti e lo stesso SHA di `CI_BASE`. Attesi 57/57 in tutti e sette gli strati, zero scarti e due `esito.json` finali identici escluso `githubSha`. Registrare durata e tempi per pacchetto.
2. Reintrodurre un difetto dell'app su una punta di prova e confrontare il rosso sugli stessi PG in locale e in CI. Per la prova sugli innati vedere il ritocco della #811 in fondo. R35 riguardava il banco.
3. Mantenere il PC come riferimento finché entrambe le prove non sono superate. Uno scarto intermittente resta un rosso.

### Decisioni richieste

Nessuna.

## Correttivo 1

Intervento sulla punta `8f0a27f7a` di `claude/ci-matrice`, senza commit né pubblicazione. Le prove automatiche sono in `scripts/giro-banco/finale.test.mjs` salvo diversa indicazione.

| ID | Correzione | Prova |
|---|---|---|
| R1 | Controllo di esistenza prima di Vitest, poi almeno una prova superata per percorso esatto nel JSON. Anche il finale controlla `fileSuperati`. | `volatili` assente o omesso dal JSON, `situazioni` interamente saltato e artefatto senza conferma di un file. |
| R2 | Il finale richiede l'unica prova L8 superata in `scelte.cert.test.ts`, con percorso e titolo esatti. | Tre falsi verdi riprodotti con titolo diverso, stesso nome in un'altra cartella o stato saltato. Rimane il caso zero prove. |
| R3 | Senza un piano valido resta il rosso per «copertura non verificabile». Restano visibili risultati e scarti, con denominatore ignoto. | Piano assente, vuoto, duplicato o invalido e piano assente con due scarti. Tutti e cinque i casi erano rossi prima del fix. |
| R4 | Il test esegue il produttore con un processo Vitest di prova e controlla sia il codice restituito sia quello salvato. | 29/29 PG in numeri e situazioni, zero scarti e codice 7. La prova fallisce perdendo il codice nell'artefatto o all'uscita. Controprova con codice 0. |
| R5 | Separati i controlli su scarti, avanzamento, strati e stato dei lavori. | Un solo dato alterato per volta per scarto individuale o cumulativo, fatti, totali, eseguiti, strato extra, matrice e preparazione. Anche contatori coerenti fra loro ma incompatibili con la parte. |
| C1 | Confronto tra i file scoperti in `strati/` e quelli assegnati ai 20 pacchetti. La pubblicazione conserva gli script della punta se presenti. | File nuovo e `proprieta` rimosso. Prova separata nello scratchpad del blocco di preparazione con Git simulato, con e senza strumenti della punta. |
| C2 | Pacchetti e finale registrano `GITHUB_RUN_ATTEMPT` come `tentativo`. Solo il primo è valido. | Rilancio del produttore, artefatto al tentativo 2 e finale al tentativo 2 con 20 artefatti del primo tentativo. |
| C3 | Ogni lavoro ricava dal checkout lo SHA e i trailer `Banco-Punta`, `Banco-Base`, `Banco-Progresso`. Gli esiti e il riepilogo indicano provenienza e innesto. | Punta del piano errata, checkout diverso da `GITHUB_SHA`, trailer incompleti e variazioni indipendenti di punta, SHA pubblico, base e innesto negli artefatti. |
| C4 | Fissati i motivi del rosso nei casi già gestiti dal finale. | Matrice fallita, preparazione annullata, dimensione della parte, piano vuoto o doppio e punta assente. |
| C5 | Documentato qui e in `COMANDI.md` il limite dovuto ai processi condivisi. | Controllo testuale sui due documenti e proposta di prova di contaminazione qui sotto. |

### Limite di equivalenza e prova proposta

Con `isolate: false` il PC esegue tutti i PG di uno strato nello stesso processo e può riusarlo tra file. In CI le parti cambiano i gruppi di PG e di file. Un difetto dovuto allo stato accumulato in moduli, cache o `localStorage` può dare rosso sul PC e verde in CI o viceversa. L'equivalenza riguarda i difetti indipendenti da ordine e stato condiviso.

Su una punta di prova introdurre in `numeri` una sentinella di modulo impostata alla fine di `rogue-01` e verificata all'inizio di `rogue-02`. Far fallire la prova se il secondo PG trova la sentinella. Senza partizioni ci si aspetta rosso sul secondo PG. In due parti i PG sono separati e la matrice da sola resta verde. Affiancare periodicamente alla matrice il giro della stessa punta senza partizioni con il raggruppamento del PC. Il controllo aggiuntivo deve riprodurre quel rosso e tornare verde rimossa la sentinella. Prova proposta, non eseguita.

### Test visti rossi prima del fix

- In `finale.test.mjs` sono falliti i tre casi sui file di supporto, i due sulla scoperta dei file, i tre sul confronto L8, i cinque sul piano e sugli scarti senza piano e gli otto su provenienza e tentativi. I casi positivi, le conferme sui trailer e sul riepilogo e l'artefatto senza conferma del file sono stati controllati sul codice corretto.
- Per R4, R5 e C4 il comportamento era in gran parte già presente. Nello scratchpad ho tolto una difesa per volta da copie degli script. Tutte le 13 mutazioni hanno fatto fallire la prova corrispondente. Coperti salvataggio e restituzione del codice, scarti individuali e cumulativi, numero di strati, tre confronti di avanzamento, matrice, preparazione, piano vuoto, duplicati e punta assente.
- Il controllo del blocco di preparazione di `ci-pubblica.sh` con Git simulato ha rilevato il ripristino indebito degli strumenti prima della modifica. Dopo la modifica sono passati entrambi i percorsi e `git interpret-trailers --parse` ha letto i tre trailer. Per C5 il controllo testuale su limite e prova proposta è passato da rosso a verde.

### Comandi eseguiti

- `node --test scripts/giro-banco/finale.test.mjs` verde, 51/51. `node scripts/giro-banco/matrice.mjs` ha prodotto 20 pacchetti. `bash -n scripts/ci-pubblica.sh` verde.
- `npm test -- --run src/certificazione/eccezioni.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` verde, 165/165 in 12,42 s.
- Un solo pacchetto reale con `CERT_STRATO=numeri CERT_PARTI=57 CERT_PARTE=0`, punta di HEAD e cartella nuova nello scratchpad. Vitest ha superato 66 prove in 79,21 s, 44 in numeri, 18 in situazioni e 4 in volatili. Tutti e tre i percorsi compaiono in `fileSuperati`. Per `rogue-01` entrambi gli avanzamenti riportano 1/1 e zero scarti.
- test:guardie: verde in 669 s, 6.257 prove superate e 35 saltate. Principale 6.048 superate e 32 saltate, audit 195 e 3, isolati 14 e 0. La sandbox ha negato CIM e la richiesta di elevazione non è andata a buon fine. Prima dell'avvio `Get-Process` ha mostrato più volte solo il processo Node 22712 del 13 dicembre con CPU invariata a 0,25 s.
- ESLint con `--no-ignore` sui cinque file MJS, `git diff --check` e `npm run check:delegato` verdi. Chiusura sui nove file del correttivo con `--base 8f0a27f7a --no-tsc --allow`, minimo un fork e massimo due, incluse le fixture QA.

Altri lettori controllati: lavoro `piano` e passi di raccolta in `giro-banco.yml`, JSON di Vitest, lettore del riepilogo in `ci-pubblica.sh` e aggregatore in `scelte.cert.test.ts`. Percorso aggiornato in [MAPPA-APP.md §2.13](../MAPPA-APP.md).

### Non verificato

Nessun giro intero, pubblicazione su Actions, rilancio reale di un run, suite completa, build, audit separato o `tsc -b` completo. Il PC resta il riferimento per le prove di accettazione. Nessuna modifica visiva. Checklist della PR invariata salvo le verifiche di questo correttivo. Advisor non disponibile.

ESITO: rilievi chiusi 10 su 10, guardie verdi sì

## Correttivo 2

**R6.** Su `claude/ci-matrice` alla punta `c022edddd`, il primo passo di `piano`, `pacchetto` e `finale` in `.github/workflows/giro-banco.yml` controlla `github.run_attempt` prima del checkout. Se il tentativo è diverso da 1, il passo segnala «avviare un nuovo giro» ed esce con codice 1. Anche i passi con `always()` che eseguono il finale o caricano artefatti sono limitati al primo tentativo. Il lavoro `finale` conserva il proprio `if: always()`, così può segnalare il rilancio anche se fallisce un lavoro precedente.

Resta valido C1. Il workflow proviene da `CI_BASE` e gli strumenti già presenti sulla punta rimangono i suoi. Anche con una punta come `8f0a27f7a`, «Re-run failed jobs» si ferma prima che il vecchio `finale.mjs` possa riutilizzare i pacchetti del primo tentativo.

**N2.** Una PR che modifica `scripts/giro-banco` non si certifica con il proprio giro. Per giudicarla occorre esaminare il diff e le prove di `scripts/giro-banco/finale.test.mjs`.

### Test visti rossi prima del fix

In `finale.test.mjs` sono falliti tutti e tre i casi «blocca i rilanci prima di usare gli script della punta». Per ciascun lavoro il primo passo era il checkout. Le prove leggono lo YAML senza dipendenze perché `piano` le esegue prima di `npm ci`. Verificano condizione, messaggio, uscita con codice 1 e vincolo sui passi con `always()`.

### Comandi eseguiti

- `node --test scripts/giro-banco/finale.test.mjs` verde, 54/54 in 6,77 s.
- `actionlint` non disponibile. Lettura con `js-yaml` riuscita e condizioni verificate sui tre lavori. ESLint con `--no-ignore` verde sul file MJS. YAML e Markdown esclusi per assenza di configurazione.
- `npm run check:delegato` verde sui tre file con `--base c022edddd --no-tsc --allow`, incluse le fixture QA.

Altri lettori controllati: `revisione.mjs`, `pacchetto.mjs`, `finale.mjs` e selezione degli strumenti in `scripts/ci-pubblica.sh`.

### Non verificato

Nessuna pubblicazione o prova di rilancio reale su Actions. Per questa correzione al workflow della PR già aperta non ho ripetuto `test:guardie`. Nessun giro intero, suite completa, build, audit o `tsc -b`. Checklist della PR invariata salvo le verifiche sopra. Nessun cambio all'app. Advisor non disponibile.

ESITO: R6 chiuso sì, prove verdi sì

## Ritocco della #811

### Avvisi della CI

Su `claude/ci-matrice` alla punta `dd0116564`, `git submodule foreach --recursive` fallisce per l'unico gitlink, `lib/dice-so-nice` (modo 160000, oggetto `7e7abbea5`, nessun `.gitmodules`). La cartella è vuota. La build e i tiri usano `@3d-dice/dice-box`. I richiami a Dice So Nice riguardano il codice Foundry escluso da `tsconfig.json` e un riferimento storico in `sf-l7.md`.

Anche `85e0ba015` contiene il gitlink. In `scripts/ci-pubblica.sh` l'indice temporaneo esclude solo quel percorso con quel modo e oggetto, anche per le revisioni storiche. Per l'indice del worktree rimane da eseguire `git rm --cached -- lib/dice-so-nice`. La sandbox ha negato la creazione di `index.lock` esterno al worktree e la richiesta di autorizzazione è fallita. Nessun file di lavoro eliminato.

In `giro-banco.yml` i due caricamenti usano [upload-artifact v6](https://github.com/actions/upload-artifact/blob/v6/action.yml) e lo scaricamento usa [download-artifact v7](https://github.com/actions/download-artifact/blob/v7/action.yml). I manifesti dichiarano Node 24 e confermano gli input `name`, `path`, `if-no-files-found`, `overwrite` per i caricamenti e `pattern`, `path` per lo scaricamento. Con più artefatti le directory rimangono separate. Per un solo artefatto si veda il correttivo 3. Né `ci.yml` né `nightly.yml` usano queste azioni.

### Prova di equivalenza con difetto reintrodotto

[ci-matrice-difetto.patch](ci-matrice-difetto.patch) riproduce il difetto degli innati del [correttivo 13 della #810](bug-banco-4.md#correttivo-13), risolto in `81dd9ec79`. Cambia una riga di `buildDedicationEntries` in `src/utils/recalcSpells.ts`. Riprendendo la Dedizione al 20° il PG salva nella base degli innati il grado attuale (esperto) invece del grado al livello della Dedizione (addestrato). I confronti del banco e le eccezioni restano identici. La prova richiede solo tre PG e un test per ciascuno.

### Test visti rossi prima del fix

`src/certificazione/strati/scelte.cert.test.ts` › «verifica la rimozione di ogni voce, le copie e il ripristino dei derivati». **Strato `proprieta`**, campo `spellcasting.archetypeBaseline.proficiency`. Indici a base zero. La parte CI è il resto dell'indice diviso per 3.

| PG | Parte PC su 57 | Pacchetto CI atteso | Ripresa | Scarti PC con difetto | Durata |
|---|---:|---|---|---:|---:|
| rogue-07 | 6 | `parte-scelte-0` | `animist-dedication` al 1° | 1 | 49,87 s |
| rogue-08 | 7 | `parte-scelte-1` | `animist-dedication` al 1° | 1 | 51,90 s |
| rogue-33 | 32 | `parte-scelte-2` | `multitalented` al 9° | 1 | 53,87 s |

In `CERT_L8_PROPRIETA` i primi due riportano `base-archetipo`, il terzo `ripresa multitalented/9/ancestry/ancestry/ spellcasting.archetypeBaseline.proficiency`. Per l'equivalenza controllare gli ID e gli scarti nei pacchetti e nel finale. Il solo codice di uscita rosso non basta.

### Comando breve sul PC

Da PowerShell nella radice di una copia di prova con i dati già generati e la modifica della patch presente. Usare una sessione dedicata per non lasciare i filtri attivi nei giri successivi. La cartella è nuova a ogni avvio. Il ciclo continua dopo ogni rosso. Tempo misurato con il difetto circa 2 minuti e 36 secondi.

```powershell
$env:CERT_PARTI='57'
$env:CERT_PROGRESSO=Join-Path $env:TEMP ("811-innati-" + [guid]::NewGuid())
$esito=0
foreach ($i in 6,7,32) {
    $env:CERT_PARTE="$i"
    node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --config vitest.cert.config.ts src/certificazione/strati/scelte.cert.test.ts -t 'verifica la rimozione di ogni voce'
    if ($LASTEXITCODE -ne 0) { $esito=1 }
}
exit $esito
```

Per ripetere il confronto togliere la modifica e rilanciare lo stesso comando. La patch è conservata soltanto come file di prova.

### Verifiche del ritocco

- La modifica temporanea coincide con l'unica riga della patch. `git apply --check` passa prima e dopo la prova, il controllo inverso passa con il difetto presente. Dopo il ripristino `git diff --exit-code -- src/utils/recalcSpells.ts` è pulito. Su `85e0ba015` il file è identico.
- Senza il difetto i tre test filtrati sono verdi in 48,87 s, 52,06 s e 52,40 s. Per ciascun PG, 45 rimozioni, 4 copie e zero scarti. Con e senza difetto i JSON di avanzamento riportano il solo PG previsto, 1/1. Ogni avvio esegue un test e ne esclude 26.
- `node --test scripts/giro-banco/finale.test.mjs` verde, 54/54 in 6,06 s. `bash -n scripts/ci-pubblica.sh` e lettura del workflow con `js-yaml` riusciti.
- Provato il blocco di preparazione dell'indice di `ci-pubblica.sh` su `85e0ba015` e `dd0116564` in due indici dello scratchpad. Dopo il filtro, `git submodule foreach --recursive 'git status --short'` esce con 0 su entrambi. Nessuna differenza oltre a `reference/` e al gitlink. Nessun invio al repository pubblico.

Altri lettori controllati: configurazione Vite, dipendenze npm, hook Foundry, `matrice.mjs`, `pacchetto.mjs`, `progresso.ts` e `verificaRegistro` di `scelte.cert.test.ts`.

- **test:guardie: verde in 525 s** con `npm.cmd run test:guardie`, massimo due fork. Dati di gioco e indice delle creature invariati. CIM negato e richiesta di autorizzazione fallita. Prima delle guardie `Get-Process` mostrava solo il processo Node del 13 dicembre, fermo a 0,25 s di CPU.
- `npm.cmd run check:delegato` verde sui quattro file con `--base dd0116564 --no-tsc --allow` e da uno a due fork, fixture QA incluse. `git diff --check` pulito. ESLint con `--no-ignore` senza errori su `recalcSpells.ts` ripristinato. Quattro avvisi per i file consegnati, privi di configurazione ESLint (YAML, Bash, Markdown, patch).

### Non verificato

Nessun nuovo giro su Actions, giro intero locale, suite completa, build, audit separato o `tsc -b`. Il confronto del rosso in matrice e la ripetibilità restano da verificare. Per la CI pubblica occorre usare lo script aggiornato e un `CI_BASE` con il workflow aggiornato. Un checkout diretto del repository di origine vede ancora il gitlink finché la rimozione dall'indice non viene registrata. Nessun commit o push. Checklist della PR invariata salvo le verifiche di questo ritocco. Nessuna schermata interessata. Advisor non disponibile.

## Correttivo 3

**R7.** Su `claude/ci-matrice` alla punta `96dd1a1dc`, il lavoro `finale` in `.github/workflows/giro-banco.yml` controlla se lo scaricamento ha lasciato `pacchetti/esito.json`. In quel caso legge e valida `strato` e `parte`, crea `pacchetti/parte-<strato>-<parte>/` e vi sposta i file, compreso `scelte.log`. Le sottocartelle già presenti restano intatte. Il passo precede `npm ci` e la raccolta L8, così anche il riepilogo eseguito dopo un errore di preparazione trova il pacchetto. La correzione risiede nel workflow di `CI_BASE` e funziona anche con gli script delle punte precedenti.

### Test visti rossi prima del fix

`scripts/giro-banco/finale.test.mjs` › «un solo artefatto estratto in pacchetti/ conserva PG, scarti e log L8 nel giro rosso». Prima della correzione il solo `parte-scelte-0` dava 0/57 PG e zero scarti sia in `scelte` sia in `proprieta`. Ora il test esegue il codice Node del workflow sui file sintetici, legge i log con lo stesso filtro di L8 e lancia `finale.mjs`. Il riepilogo resta rosso con 19/57 PG in entrambi gli strati, uno scarto in `proprieta` per `pg-0` e 19 pacchetti mancanti. Il filtro trova il log della parte 0. Con tutti i pacchetti trova i tre log e il riepilogo resta verde.

### Comandi eseguiti

- `node --test scripts/giro-banco/finale.test.mjs` verde, 55/55 in 8,01 s.
- Lettura con `js-yaml` riuscita. Verificati ordine dei passi, filtro dei log e condizione sul primo tentativo. `actionlint` non disponibile.
- ESLint con `--no-ignore` sui tre file, zero errori. Due avvisi per YAML e Markdown, privi di configurazione ESLint.
- `npm.cmd run check:delegato` verde sui tre file con `--base 96dd1a1dc --no-tsc --allow`, incluse le fixture QA.

Altri lettori controllati: `finale.mjs`, raccolta di `scelte.log` in `giro-banco.yml`, aggregazione di `CERT_L8_RISPOSTE` in `scelte.cert.test.ts` e lettura del riepilogo in `ci-pubblica.sh`.

### Non verificato

Prova locale con artefatti sintetici. Nessuna pubblicazione o esecuzione su Actions. Nessun giro intero, suite completa, build, audit o `tsc -b`. Per questa correzione alla PR già aperta non ho ripetuto `test:guardie`. Checklist della PR invariata salvo le verifiche sopra. Nessuna schermata interessata. Advisor non disponibile.

ESITO: R7 chiuso sì, prove verdi sì
