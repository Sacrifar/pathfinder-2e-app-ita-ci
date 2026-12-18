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
- `piano.ts` usa lo stesso piano del banco, senza ricostruire i livelli. `campionePer` serve scheda, comandi e pannelli. Numeri e scelte pianificano le stesse classi nello stesso ordine con seme 1. `finale.mjs` controlla per ogni strato identità, parte, punta, codice, completezza, unicità e scarti. L'esito unico omette gli orari, così due giri sulla stessa punta si possono confrontare direttamente.
- La divisione delle scelte rinvia due verifiche al confronto globale. Il finale ricompone le righe `CERT_L8` e `CERT_L8_PROPRIETA`, passa il log a `CERT_L8_RISPOSTE` e pretende che Vitest abbia superato l'unico test di aggregazione delle varianti e delle cause superate. Anche il fallimento di un lavoro della matrice o di preparazione rende rosso il riepilogo.
- `scripts/ci-pubblica.sh` separa i rami `ci-banco/**` e registra la punta sorgente nel trailer `Banco-Punta` del commit pubblico. Senza trailer vale lo SHA del checkout. Nell'indice temporaneo prende workflow e strumenti da `CI_BASE` e, per revisioni senza `scripts/giro-banco/` come la #810, anche il registratore `progresso.ts`. Nessun cambio ai confronti della revisione sotto esame. `ATTENDI=1` scarica e stampa il riepilogo. Istruzioni in [COMANDI.md](../COMANDI.md), percorso in [MAPPA-APP.md §2.13](../MAPPA-APP.md).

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

1. Pubblicare `85e0ba015` due volte con nomi distinti. Attesi 57/57 in tutti e sette gli strati, zero scarti e due `esito.json` finali identici. Registrare durata e tempi per pacchetto.
2. Reintrodurre un difetto noto su una punta di prova e confrontare il rosso sullo stesso PG in locale e in CI. Un possibile caso è R35 su bard-09, indice 45 del piano, parte 6 di 13 per i comandi.
3. Mantenere il PC come riferimento finché entrambe le prove non sono superate. Uno scarto intermittente resta un rosso.

### Decisioni richieste

Nessuna.
