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

In `giro-banco.yml` i due caricamenti usano [upload-artifact v6](https://github.com/actions/upload-artifact/blob/v6/action.yml) e lo scaricamento usa [download-artifact v7](https://github.com/actions/download-artifact/blob/v7/action.yml). I manifesti dichiarano Node 24 e confermano gli input `name`, `path`, `if-no-files-found`, `overwrite` per i caricamenti e `pattern`, `path` per lo scaricamento. Con più artefatti le directory rimangono separate. Per un solo artefatto si veda il correttivo 3. Anche `ci.yml` e `nightly.yml` usano upload v6 e download v7 dalla #812.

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

## Esito delle prove (coordinatore, 2026-12-18)

Tutte sulla punta 85e0ba015 della #810, strumenti innestati da `claude/ci-matrice`, tentativo 1:

| Prova | Run | Esito |
|---|---|---|
| Equivalenza col PC | 50233895613 | VERDE, 7 strati × 57/57 PG, stessi ID del giro sul PC, 0 scarti; circa 35 minuti contro circa 4,5 ore |
| Ripetibilità (secondo giro) | 50243571854 | VERDE, identico al primo (57/57 per strato, 0 scarti) |
| Difetto reintrodotto (ramo locale `prova/difetto-810`, 674120619) | ci-banco/prova-difetto | ROSSO solo in `proprieta`: rogue-07 (scelte-0), rogue-08 (scelte-1), rogue-33 (scelte-2), 1 scarto ciascuno, come sul PC |

Revisioni: Codex finale1 + verifiche 1-4 (R1-R7 chiusi, verifica4 APPROVATA, impronta valida), revisore Claude 0 aperti (note N1 controllata: «innestato» su 85e0ba015; N2: una PR che cambia `scripts/giro-banco` si giudica dal diff e da `finale.test.mjs`). Da qui il giro intero si fa in CI.

## CI normale e nightly

### Esito

Implementazione su `claude/ci-matrice-2` alla base `e5483cbcc`, senza commit né push. CI e nightly divise. Il confronto con la CI sequenziale e la misura dei tempi su Actions restano al coordinatore.

### File e comportamento

Nel run sequenziale 50243283604 del brief, su circa 33 minuti, gli audit ordinari richiedevano 762 s e le due metà della suite 423 e 319 s. In [ci.yml](../../.github/workflows/ci.yml) e [nightly.yml](../../.github/workflows/nightly.yml) `piano` prepara 15 lavori. Il lavoro `verifica` parte in parallelo al piano. Ogni runner che usa i dati li genera dopo `npm ci`.

| Gruppo | Raccolta indipendente | Esecuzione |
|---|---|---|
| Suite principale | 2 metà come nella CI sequenziale | 4 shard Vitest |
| Audit degli effetti | 1 con l'intera configurazione | 4 shard con massimo 2 fork, più K9 e K10 ciascuno da solo con 1 fork |
| Isolati | 1 | 1 con `vitest.isolated.config.ts` |
| Verifica | Prove sintetiche del finale in entrambi i workflow | CI con validazione dati, tipi, lint, build e asset. Nightly con QA lingua, smoke e hook |

I quattro lavori di raccolta consentono di controllare il numero di prove senza eseguire due volte la suite. Sono indipendenti dagli undici lavori di esecuzione. Il costo aggiuntivo è l'installazione e l'importazione dei moduli su ciascun runner. Il tempo dipende dal file più lento di ogni shard e dalla disponibilità dei runner.

- [matrice.mjs](../../scripts/ci-matrice/matrice.mjs) stabilisce identificativi, configurazioni e argomenti. La nightly prima usava 1 anche su avvio pianificato. Ora estrae un solo seme se manca l'input manuale. Passa lo stesso valore a tutti i lavori, mescola solo i file della suite principale e riporta il seme anche nel riepilogo finale.
- [pacchetto.mjs](../../scripts/ci-matrice/pacchetto.mjs) usa `listFiles` senza partizioni per l'elenco completo di ogni configurazione e `collect` per rilevare anche le prove parametrizzate e gli skip dichiarati. Gli altri lavori salvano il JSON di Vitest. Ogni pacchetto scrive in `esito.json` identificativo, SHA del checkout pubblico o privato, tentativo, seme, cartella e codice di uscita.
- [finale.mjs](../../scripts/ci-matrice/finale.mjs) richiede `success` da ogni dipendenza, tutti i pacchetti e codice zero. Confronta i percorsi effettivi con quelli attesi e rileva anche i doppioni fra configurazioni. Controlla titoli completi, molteplicità e stati per file e confronta i contatori del reporter con le singole asserzioni. `numTotalTestSuites` conta anche i gruppi `describe`, perciò il numero dei file viene da `testResults`. I lavori finali **CI** e **Nightly** pubblicano il risultato nel riepilogo di Actions. Tutti i lavori respingono i rilanci prima del checkout.
- [ci-pubblica.sh](../../scripts/ci-pubblica.sh) aggiunge `scripts/ci-matrice/` da `CI_BASE` nel solo indice temporaneo per le punte che ne sono prive, se la base li contiene e il giro è ordinario. La ricerca del run per ramo e commit e il confronto con `completed success` sono invariati, come nome CI e filtro `ci/**`. Istruzioni in [COMANDI.md](../COMANDI.md#ci-normale-e-nightly), percorso in [MAPPA-APP.md §2.13](../MAPPA-APP.md).

Altri lettori controllati: `scripts/test-shuffle.mjs`, le tre configurazioni Vitest, il sequenziatore e il reporter JSON di Vitest 2.1.9, il blocco di attesa in `scripts/ci-pubblica.sh`, `giro-banco.yml` e la preparazione di Playwright per `scripts/smoke-build.mjs`.

### Test visti rossi prima del fix

- `finale.test.mjs` è fallito al primo import prima della creazione di `matrice.mjs`. Dopo l'implementazione degli script, «ci controlla ogni tentativo e ogni dipendenza del finale» e l'equivalente nightly sono falliti sui vecchi workflow privi di `finale`. I casi sintetici sono stati verificati sui singoli dati alterati dopo aver scritto il confronto.
- `raccolta.test.mjs` › «il piano indipendente coincide con il JSON Vitest delle fixture QA» è fallito in `DefaultReporter.shouldLog`. Disabilitato il reporter di console per la sola raccolta.

### Comandi eseguiti

- `node --test scripts/ci-matrice/raccolta.test.mjs` verde in 71,8 s. Con seme 42 coincidono tutte le 3.511 prove del file reale, di cui 3.479 superate e 32 saltate.
- `node --test scripts/ci-matrice/finale.test.mjs` verde, 30/30. Inclusi due finali verdi (CI e nightly), artefatti mancanti, codici errati, tentativi successivi, dipendenze non riuscite, SHA e seme discordanti, perdita o duplicazione di file e test anche a totali invariati, skip inatteso e contatori alterati. Provati anche il comando che produce la matrice, l'uscita del produttore con codici 0 e 7 e i due YAML letti con `js-yaml`. `actionlint` non disponibile.
- `vitest list --filesOnly` limitato a K9, K10 e ruleCoverage con le due esclusioni della matrice ha restituito solo ruleCoverage.
- `bash -n scripts/ci-pubblica.sh` verde.
- test:guardie: verde in 523 s, 6.257 superate e 35 saltate. Principale 96 file (6.048 e 32), audit 14 file (195 e 3), isolati 3 file (14 e 0). CIM negato dalla sandbox e autorizzazione non ottenuta. Prima dell'avvio letture ripetute di `Get-Process` hanno mostrato solo il vecchio Node 22712 con CPU ferma a 0,25 s.
- ESLint con `--no-ignore` sui 12 file, zero errori. Sette avvisi per Markdown, YAML e Bash privi di configurazione. `git diff --check` pulito.
- `npm.cmd run check:delegato -- --base lavoro/migliorie-6 --no-tsc --allow "…"` verde sui 12 file, incluse le fixture QA. Limite di due fork, senza audit.

### Checklist

1. Rosso prima della modifica, parziale. Dettagli nella sezione sui test rossi.
2. Stringhe bilingui, n.a. Solo messaggi operativi della CI.
3. Nomi inglesi a schermo, n.a. Nessun testo dell'app cambia.
4. Slug e ID, n.a. Nessun rilevatore di gioco.
5. Livello, n.a. Nessun effetto di gioco.
6. Pannello situazionale, n.a. Nessuna riga aggiunta.
7. Inventario, n.a. Nessun salvataggio modificato.
8. Desktop e mobile, n.a. Nessuna schermata interessata.
9. Doppia applicazione, n.a. Nessuna regola di gioco.
10. Report e codice, sì. Verificati 15 lavori nella matrice e conteggi sulle fixture.
11. Manuali e description, n.a. Nessun dato di gioco modificato.
12. Advisor, n.a. Strumento non disponibile.
13. Estensione ad altri oggetti, n.a. Nessun oggetto modificato.
14. Test dell'area, sì per il perimetro locale. Prove degli strumenti, guardie e YAML.
15. Lettori dello stesso dato, sì. Elencati sopra.
16. Collisioni, sì. Identificativi unici e controlli di doppioni a conteggi invariati.

### Non verificato

Nessuna pubblicazione, prova di rilancio reale o misura su Actions. Nessuna suite completa, build, audit separato, giro intero degli isolati o `tsc -b` sul PC. Il primo run spetta al coordinatore. Confrontare sulla **stessa punta** i conteggi della suite, degli isolati e dell'audit (sommando anche K9 e K10), inclusi gli skip. Misurare il tempo totale e i lavori più lenti rispetto all'obiettivo di 15 minuti. Per la ripetibilità usare due nuovi run con la stessa punta e, nella nightly, lo stesso seme. Verificare anche una punta con un difetto noto.

Con `isolate: false` cambia il raggruppamento dei file nei processi. Un difetto dipendente dall'ordine o dalle cache condivise può emergere in una sola delle due configurazioni. Un rosso intermittente resta da indagare anche a parità di conteggi.

### Da ricontrollare nel browser

Nessuna schermata dell'app interessata.

### Decisioni richieste

Nessuna.

### Advisor

Nessuna consultazione, strumento non disponibile.

### Lezione nuova

[test-tipi-lint.md](../lezioni/test-tipi-lint.md) — Con Vitest 2.1.9 la raccolta via `ctx.collect()` richiede un reporter che non dipenda dall'inizializzazione della console di `run`.

ESITO: CI divisa sì, nightly divisa sì, lavoro finale provato sì, guardie verdi sì

## Correttivo 1 della #812

Branch `claude/ci-matrice-2`, punta iniziale `96c6f3b6f`. Nessun commit o push. Ripristinata la sola riga di `docs/HANDOFF.md` diversa da `origin/lavoro/migliorie-6`. Il confronto ora è vuoto.

### File e comportamento

- **C2, C4.** In COMANDI è esplicito il limite del seme con più fork. Corretto il riferimento storico alle azioni di caricamento e scaricamento in questo report.
- **C3.** Dichiarato `js-yaml` 4.1.1 in `devDependencies` e nella radice del lockfile, la versione già installata.
- **R1, R8.** `pacchetto.mjs` raccoglie per file le suite compresa la radice, le suite todo e la sequenza dei titoli. `finale.mjs` confronta per shard totale e pendenti con il piano e per file la molteplicità di `[...ancestorTitles, title]` e stato. In Vitest 2.1.9 (`index.DsZFoqi9.js`, `JsonReporter.logTasks`) lo stato run della singola prova dà pending. Lo stato run di una suite aumenta invece `numPendingTestSuites`, come `mode === "todo"`, e lascia vero `success` se non ci sono fallimenti. Il rilievo riguarda il secondo caso.
- **R2–R4.** Ogni file deve superare almeno una prova. Le asserzioni fallite restano nel conteggio, gli stati sconosciuti danno errore senza interrompere lo shard. Un piano assente o parziale conserva i risultati e indica con `?` solo i totali non verificabili.
- **R5, R6.** Entrambi i workflow ripristinano la cartella dell'artefatto unico con un ID dell'elenco. Il finale gira anche dopo un errore al primo tentativo. La guardia YAML richiede download, percorso, ripristino, comando e `CI_NEEDS`.
- **R7, C1.** `ci-pubblica.sh` fissa lo SHA di base prima dell'innesto e aggiunge al commit ordinario i trailer CI-Punta, CI-Base e CI-Strumenti. I workflow ne mostrano i valori nel riepilogo, controllano l'intera matrice prodotta e pretendono i 15 esiti definiti nello YAML anche se la punta cambia il finale. Per i run diretti fuori da `ci/**` usano lo SHA del checkout e strumenti originali. Aggiornati COMANDI e MAPPA-APP §2.13.

### Test visti rossi prima del fix

- **C2–C4.** Controlli PowerShell sulle due frasi superate e sul confronto fra dipendenza diretta e versione installata, tutti e tre rossi prima della modifica.
- **R5–R7, C1.** Nove rossi in `finale.test.mjs` per i due YAML senza comando finale nella controprova, pacchetto unico K9, matrice ridotta o sostituita, base mobile e trailer assenti nei due casi. Con Git simulato il riferimento mobile compariva sia nella lettura dei workflow sia nel ripristino. Provati poi i trailer fino al riepilogo. Altri tre rossi sul piano con prova nulla e sulla mancanza di K9 nei due workflow.
- **R1–R4, R8.** Dieci rossi in `finale.test.mjs` prima del correttivo. Tre sui contatori delle suite, tre su K9, K10 e audit ordinario interamente saltati, uno sullo shard misto (ora 5/5 file, 9/10 prove, una fallita), due sul piano assente o con prima voce vuota, uno sulle due gerarchie con titolo concatenato A B C. Poi adattata la fixture al formato con titoli separati. Già verdi le controprove sulla singola asserzione pending e sul todo dichiarato. Anche `raccolta.test.mjs` è fallito sul dato reale, 321 suite nel JSON e nessun totale nel piano.

### Comandi eseguiti

- `node --test scripts/ci-matrice/*.test.mjs`, 55/55 in 73,09 s. Nella prova reale coincidono 321 suite e 3.511 prove (3.479 superate e 32 saltate).
- `node --test scripts/giro-banco/finale.test.mjs`, 55/55 in 7,99 s. `bash -n scripts/ci-pubblica.sh` verde.
- test:guardie: verde in 481 s. Principale 96 file (6.048 superate e 32 saltate), audit 14 file (195 e 3), isolati 3 file (14 e 0). In totale 6.257 superate e 35 saltate. CIM negato e richiesta di autorizzazione non riuscita. Prima dell'avvio due letture di `Get-Process` hanno mostrato solo il vecchio Node 22712 invariato a 0,25 s di CPU e 20.668.416 byte di memoria.
- Il confronto con `e5483cbcc` mostra che lo script di pubblicazione di quella punta non produce i trailer CI. Ho separato i tre test locali di pubblicazione in `pubblicazione.test.mjs`. Così la verifica del finale su Actions resta valida quando si innesta la cartella degli strumenti su una punta con un vecchio `ci-pubblica.sh`.
- Dopo la separazione, `node --test --test-concurrency=2 scripts/ci-matrice/*.test.mjs` ancora verde, 55/55 in 72,74 s.
- ESLint con `--no-ignore` sui 15 file, zero errori e dieci avvisi per i file YAML, Markdown, Bash e JSON senza configurazione. `actionlint` non disponibile. Gli YAML sono stati letti con `js-yaml` e i passi interessati provati su dati sintetici.
- `npm.cmd run check:delegato` verde sui 15 file con `--base 96c6f3b6f --no-tsc --allow`, senza audit, limite di due fork e fixture QA verde. `git diff --check` pulito.

Altri lettori controllati: `JsonReporter.logTasks`, `StatusMap` e `getSuites` di Vitest 2.1.9, i passi di piano, verifica e finale dei due workflow, il ripristino in `giro-banco.yml`, `scripts/giro-banco/revisione.mjs` e l'attesa del run pubblico.

### Checklist

1. Rosso prima della correzione, sì per i dodici rilievi. Le prove positive già verdi sono indicate sopra.
2. Bilinguismo, n.a. Messaggi operativi della CI.
3. Nomi a schermo, n.a. Nessuna stringa dell'app.
4. Slug e ID, n.a. Nessun identificativo di gioco.
5. Livello, n.a. Nessuna soglia di gioco.
6. Pannello situazionale, n.a. Nessun cambiamento.
7. Inventario, n.a. Nessun salvataggio.
8. Desktop e mobile, n.a. Nessuna modifica visiva.
9. Doppia applicazione, n.a. Nessun effetto di gioco.
10. Report e codice, sì. Controllati i 15 identificativi e i riepiloghi.
11. Manuali e description, n.a. Nessuna regola di gioco.
12. Advisor, n.a. Strumento non disponibile.
13. Estensione ad altri oggetti, n.a. Nessun oggetto coinvolto.
14. Test dell'area, sì. Matrice, banco, YAML e pubblicazione simulata.
15. Lettori dello stesso dato, sì. Elencati sopra.
16. Collisioni, sì. Gerarchie con lo stesso nome concatenato e lavori sostituiti a totale invariato.

### Non verificato

Nessuna pubblicazione o esecuzione reale su Actions. Nessuna suite completa, build, audit separato o `tsc -b` locale. Il reporter espone i totali delle suite per shard, senza identificarle singolarmente. La verifica dei lavori nello YAML non garantisce il contenuto delle prove eseguite dalla punta. Resta necessaria la revisione del diff.

### Da ricontrollare nel browser

Nessuna schermata interessata.

### Decisioni richieste

Nessuna.

### Advisor

Nessuna consultazione, strumento non disponibile.

### Lezione nuova

[shell-comandi.md](../lezioni/shell-comandi.md) — Con Git Bash avviato da Node su Windows, `/dev/stdout` può mancare. La prova del riepilogo usa un file nella cartella temporanea del test.

ESITO: rilievi chiusi 12 su 12 (rifiutati con prova 0), guardie verdi sì

## Correttivo 2 della #812

### Esito

R9 corretto su `claude/ci-matrice-2` a partire da `4e29b9c13`, senza commit.

### File e comportamento

`scripts/ci-matrice/finale.mjs` controlla ogni asserzione prima di comporre la gerarchia. Accetta `ancestorTitles` solo se è un array di stringhe, anche vuoto, e `title` solo se è una stringa. Se il controllo fallisce, il riepilogo diventa rosso, indica il file e il numero dell’asserzione e conserva le altre prove dello stesso file e dello shard. Lo stato dichiarato contribuisce al controllo dei contatori del JSON Vitest. La prova senza titoli validi resta esclusa dal confronto con il piano e dai totali mostrati.

Altri lettori controllati: `raccogli` in `pacchetto.mjs`, il confronto con il JSON Vitest in `raccolta.test.mjs` e le funzioni `chiavi` e `conta` in `finale.mjs`.

### Test visti rossi prima del fix

- `scripts/ci-matrice/finale.test.mjs` › ancestorTitles assente conserva le altre prove e il file successivo dello shard. Prima risultavano 3/5 file e 6/10 prove superate. Ora risultano 5/5 file, 9/10 prove superate e 5 saltate, senza falsi file mancanti o contatori incoerenti.
- `scripts/ci-matrice/finale.test.mjs` › rosso per ancestorTitles stringa con gli stessi caratteri dei gruppi attesi. Prima `"AB"` con titolo `"C"` passava per la gerarchia `["A", "B", "C"]`. Ora il finale segnala l’asserzione 1 e termina con codice 1.

### Comandi eseguiti

- `node --test --test-name-pattern=ancestorTitles scripts/ci-matrice/finale.test.mjs` ha dato due rossi prima della correzione e due verdi dopo.
- `node --test scripts/ci-matrice/*.test.mjs` ha superato 57/57 prove in 72,96 s, compreso il confronto col JSON reale delle fixture QA.
- `npx.cmd eslint --no-ignore scripts/ci-matrice/finale.mjs scripts/ci-matrice/finale.test.mjs docs/report/ci-matrice.md` ha dato zero errori e un avviso per il Markdown senza configurazione.
- `npm.cmd run check:delegato` verde sui tre file con `--base 4e29b9c13 --no-tsc --allow`, senza audit, limite di due fork e fixture QA verde.
- test:guardie: non ripetuto in questo correttivo della PR già aperta.

### Checklist

1. Rosso prima della correzione, sì per entrambi i casi.
2. Bilinguismo, n.a. Il messaggio è interno alla CI.
3. Nomi a schermo, n.a. Nessuna stringa dell’app.
4. Slug e ID, n.a. Nessun identificativo di gioco.
5. Livello, n.a. Nessuna soglia.
6. Pannello situazionale, n.a. Nessuna voce modificata.
7. Inventario, n.a. Nessun dato salvato.
8. Desktop e mobile, n.a. Nessuna schermata interessata.
9. Doppia applicazione, n.a. Nessun effetto di gioco.
10. Report e codice, sì. Verificati conteggi e diagnostica nel riepilogo.
11. Manuali e description, n.a. Nessuna regola di gioco.
12. Advisor, n.a. Strumento non disponibile.
13. Estensione ad altri oggetti, n.a. Nessun oggetto coinvolto.
14. Test dell’area, sì. Eseguiti tutti i test di `ci-matrice`.
15. Lettori dello stesso dato, sì. Elencati sopra.
16. Collisioni, sì. La stringa `"AB"` non coincide più con i due gruppi `"A"` e `"B"`.

### Non verificato

Nessun run su Actions, suite completa, build, audit o `tsc -b` locale.

### Da ricontrollare nel browser

Nessuna schermata interessata.

### Decisioni richieste

Nessuna.

### Advisor

Nessuna consultazione, strumento non disponibile.

ESITO: R9 chiuso sì, prove verdi sì
