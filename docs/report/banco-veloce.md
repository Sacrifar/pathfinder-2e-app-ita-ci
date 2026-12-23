# Giro del banco più veloce, senza togliere prove (23/12/2026)

## Esito

Fatto. Il giro intero passa da **47,3 a 28,3 minuti**, verde, 57/57 PG e 0 scarti in tutti i 15 strati. Stesse 322 prove del banco vecchio, nessuna differenza nel confronto. I minuti di macchina si dimezzano, da 1.450 a 735.

La durata dipende anche dai processori che GitHub assegna: con 30 macchine lo stesso banco è durato 35,1 minuti in un giro e 29,7 in un altro. Con 36 macchine c'è un giro solo: la simulazione sui tempi misurati dà fra 26 e 29 minuti nell'80% dei casi.

Ramo `claude/banco-veloce` da `origin/lavoro/migliorie-6` (`1da6e590e`). Nessuna PR e nessuna unione: le fa il coordinatore. Nessun file dell'app toccato.

| Giro | Revisione | Che cosa prova |
|---|---|---|
| [51425927095](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51425927095) | `b2d267c30` | banco vecchio, verde: termine di paragone |
| [51437590451](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51437590451) | `524e6d9a5` (ramo tolto) | prova piccola con 1, 2, 3 e 4 processi |
| [51444128674](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51444128674) | `abe023a7f` | banco nuovo con 30 macchine, verde |
| [51451093616](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51451093616) | `c96e846e0` (ramo tolto) | tre guasti messi apposta, rosso |
| [51456644251](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51456644251) | `7deb84cef` | **banco nuovo con 36 macchine, verde: è quello consegnato** |

Fra `b2d267c30` e `1da6e590e` cambiano solo `docs/DECISIONI-UTENTE.md` e `docs/HANDOFF.md`: il confronto è sullo stesso codice dell'app.

### Prova piccola: quanti processi per macchina

Gli stessi sei pacchetti da uno o due PG, su runner da 4 vCPU e 16 GB, `NODE_OPTIONS` a 6144 MB per processo.

| Pacchetti | Processi | Durata | CPU | Memoria libera al minimo | Processore |
|---|---|---|---|---|---|
| `comandi` | 1 | 2.722 s | 33% | 8.798 MB | EPYC 7763 |
| `comandi` | 2 | 1.154 s | 63% | 3.001 MB | EPYC 9V45 |
| `comandi` | 3 | runner spento dopo 17 min | | | EPYC 7763 |
| `comandi` | 4 | runner spento dopo 97 s | | | EPYC 9V45 |
| `copie` | 1 | 1.390 s | 27% | 10.576 MB | Xeon 8573C |
| `copie` | 2 | 868 s | 48% | 7.461 MB | EPYC 9V74 |
| `copie` | 3 | 1.045 s | 71% | 5.343 MB | EPYC 9V74 |
| `copie` | 4 | 820 s | 79% | 2.048 MB | EPYC 9V74 |
| `apertura` | 1 | 1.059 s | 28% | 10.678 MB | EPYC 9V45 |
| `apertura` | 2 | 852 s | 53% | 7.907 MB | Xeon 6973P-C |
| `apertura` | 3 | 1.025 s | 77% | 5.534 MB | EPYC 7763 |
| `apertura` | 4 | 802 s | 85% | 1.867 MB | EPYC 9V74 |

- I processori cambiano da un lavoro all'altro, quindi si confrontano solo righe con lo stesso processore. Le tre di `copie` su 9V74 dicono che oltre due processi il guadagno sparisce: ognuno rallenta gli altri quanto aggiunge.
- Scelti **2 processi**, con l'heap di prima. Con tre `comandi` il runner si spegne con «shutdown signal» e codice 143. Il log non nomina la memoria: è la spiegazione più probabile, visto che un processo arriva a **5,2-5,3 GB** (5.215 MB nel giro 51456644251, 5.301 MB nel 51451093616). Di solito il più grande sta fra 4,6 e 4,8 GB.
- Il margine: due processi da circa 4,6 GB insieme hanno lasciato liberi 2,4-2,6 GB. Con due al picco di 5,3 ne resterebbero circa 1,2 (conto, non misura). L'heap di 6 GB per processo non protegge il runner. La soglia per intervenire, 1.500 MB liberi, è in [COMANDI](../COMANDI.md).

### Tempi

| | Vecchio | Nuovo, 30 macchine | Nuovo, 36 macchine |
|---|---|---|---|
| Durata totale | 47,3 min | 35,1 min | **28,3 min** |
| Minuti di macchina | 1.450 | 717 | 735 |
| Lavori | 174 | 52 | 58 |
| Primo browser avviato | 32,1 min | 4,2 min | 3,6 min |
| Ultimo browser finito | 45,8 min | 20,4 min | 23,6 min |
| Lavoro più lungo | 33,3 min (`comandi 4/13`) | 31,9 min (mediana 18,6) | 23,3 min (mediana 17,4) |
| Memoria libera al minimo | non misurata | 2.380 MB | 2.578 MB |

Per strato, in minuti sommati. Le colonne non misurano la stessa cosa: nel vecchio giro è la durata dei lavori, compresi circa 65-75 s di preparazione ciascuno. Nel nuovo è quella dei processi, che vanno in due sulla stessa macchina e quindi sono più lenti uno per uno. Il guadagno si legge nei minuti di macchina qui sopra.

| Strato | Vecchio: lavori, somma, ultima fine | Nuovo, 30 macchine: processi, somma | Nuovo, 36 macchine: processi, somma |
|---|---|---|---|
| `comandi`, `pannelli` | 13, 346, al min 42,5 | 58, 394 | 58, 413 |
| `copie` | 38, 297, al min 39,6 | 39, 187 | 39, 197 |
| `rimozione` | 29, 213, al min 19,8 | 30, 166 | 30, 171 |
| `apertura` | 29, 184, al min 35,3 | 30, 123 | 30, 130 |
| `stato` | 19, 101, al min 30,9 | 20, 70 | 20, 77 |
| `oggetti` | 10, 94, al min 40,7 | 20, 71 | 20, 77 |
| `scelte`, `proprieta` | 3, 28, al min 12,3 | 6, 27 | 6, 31 |
| `offerta` | 6, 28, al min 32,7 | 7, 18 | 7, 22 |
| `numeri`, `situazioni` | 2, 20, al min 12,6 | 5, 18 | 5, 19 |
| `scheda` | 2, 15, al min 11,1 | 3, 15 | 3, 14 |
| `scenari` | 1, 8, al min 11,1 | 1, 9 | 1, 9 |
| `salvataggio` (lavori) | 10, 23, al min 3,6 | 10, 23, al min 4,1 | 10, 20, al min 3,5 |
| `browser` (lavori) | 10, 94, al min 45,8 | 10, 90, al min 20,4 | 10, 92, al min 23,6 |

## File e comportamento

- `scripts/giro-banco/prove.json` (nuovo): il nome di ogni prova del banco. Nei nove file divisi sta in `suiPG` o in `difetti`, negli altri in un elenco solo.
- `scripts/giro-banco/matrice.mjs`: le parti eseguono solo le prove `suiPG` (`-t`), un pacchetto `parte-<gruppo>-difetti` esegue una volta tutto il resto del file e i file di supporto. `macchine` divide i pacchetti fra 36 lavori, dal più lungo al più corto sulla macchina meno carica: a parità di costi la divisione è sempre la stessa. `comandi` passa da 13 a 57 parti, `scelte` da 3 a 6, `numeri` da 2 a 4, `oggetti` da 10 a 19.
- `scripts/giro-banco/macchina.mjs` (nuovo): esegue i pacchetti assegnati, due per volta, ognuno con la sua cartella. Un processo che muore non ferma gli altri. Stampa memoria libera al minimo, processo più grande e uso della CPU.
- `scripts/giro-banco/pacchetto.mjs`: porta in `esito.json` ogni prova registrata con il suo stato. Rosso se una prova richiesta non è superata, se le prove registrate non sono quelle di `prove.json`, o se fra i difetti una prova scrive l'avanzamento di un PG.
- `scripts/giro-banco/finale.mjs`: pretende ogni pacchetto e ogni prova, una per una, e rifà il confronto con `prove.json`. La stessa differenza vista da tutti i pacchetti di un file fa una riga sola. Riporta le `mancanze` scritte dal pacchetto e indica la macchina di ogni pacchetto rosso.
- `scripts/giro-banco/costi.json` e `costi.mjs` (nuovi): secondi misurati per pacchetto, depurati dalla velocità del runner. Decidono solo dove gira un pacchetto.
- `.github/workflows/giro-banco.yml`: i lavori `pacchetto` diventano `macchina`. Il browser dipende solo dai salvataggi, come prima, ma ora trova posto subito.
- `vitest.cert.config.ts`: `cache: false`, perché due processi scriverebbero lo stesso file di cache.
- `src/certificazione/strati/scheda.cert.test.ts`: la prova «R14–21» diventa due prove, una per `rogue-01`/`bard-02` e una per `rogue-02`/`bard-01`. I PG si prendono per nome dal piano (`casiDelPiano` in `scheda.ts`), non dalla parte.

Altri lettori controllati: `scripts/qa/piano-browser.mjs`, `scripts/progresso-banco.mjs`, `scripts/ci-pubblica.sh` e `scripts/audit/inventario-copertura.mjs` non leggono la matrice né i nomi dei pacchetti.

### Confronto con il banco vecchio

Confrontati gli artefatti, non i riepiloghi. Il risultato è lo stesso per tutti e due i giri verdi del banco nuovo.

- **Uguali**: 57 PG in ognuno dei 15 strati, scarti e comandi del browser per PG, 345 elenchi dei rilievi con le stesse 141 voci, 322 prove distinte superate con gli stessi nomi.
- **Diverse, volute**: le esecuzioni passano da 3.715 a 820, perché difetti sintetici e regressioni non si ripetono più in ogni parte.
- **Diversa, da sapere**: i difetti della scheda si provano su `rogue-01` e `bard-02`. Prima giravano in entrambe le parti, quindi anche con `rogue-02` e `bard-01`. I difetti sono gli stessi.

### I tre rossi veri in CI

Nel giro 51451093616 il finale ha segnalato questi tre guasti e nient'altro:

1. **Scarto in un PG** (`bard-07`, `stato`): «parte-stato-5 stato bard-07 scarti 1».
2. **Difetto sintetico mancante** («spendi» dipende solo dal seme): «parte-stato-difetti prova sparita». La macchina era verde: l'ha visto solo il finale.
3. **Processo morto senza esito** (`oggetti`, parte 3): «parte-oggetti-3 senza esito», con i tre PG mancanti nominati.

## Comandi eseguiti (con risultato)

- `node --test scripts/giro-banco/*.test.mjs`: 165 su 165, lanciate in sei parti insieme (31 + 26 + 21 + 21 + 21 + 45).
- Pacchetto `scheda-difetti` vero sul PC: 13 prove superate, uscita 0, comprese le due coppie, e nessun avanzamento per PG.
- Pacchetto `stato-difetti` vero sul PC con una prova in più che scorre `gruppo` senza `progresso()` (modifica temporanea, tolta): Vitest esce con 0 e 16 prove superate, il pacchetto con 1 e «prova non classificata in prove.json».
- `node --test scripts/qa/certificazione.test.mjs`: 20 su 20.
- test:guardie: esito verde, 6.280 prove passate, 35 saltate, circa 9 minuti.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"`: verde.
- `git diff --check`: pulito.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: sì, nessuna prova gira sia nelle parti sia fra i difetti, controllato per ogni gruppo.
10. Il report dice quello che fa il codice: sì, i numeri vengono dagli artefatti dei giri.
11. Regola dal manuale: n.a.
12. Giro di critica: sì. Ha portato a escludere tre processi, a depurare i costi e alla guardia sulle prove per PG non dichiarate.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, tutte le prove di `scripts/giro-banco` e quelle del browser.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, cartelle e file di avanzamento distinti per processo.

## Test visti rossi prima del fix

I rossi delle regole nuove sono prove permanenti in `scripts/giro-banco/finale.test.mjs`, su artefatti sintetici guastati apposta:

- «rosso se un difetto sintetico manca, si salta o fallisce», per ognuno dei nove gruppi divisi;
- «rosso se una parte non esegue una prova sui PG o la perde», idem;
- «la macchina esegue tutti i suoi pacchetti, pochi per volta, anche se uno muore senza scrivere l'esito»;
- «il pacchetto dei difetti è rosso se una prova scrive l'avanzamento di un PG»;
- «pacchetto rosso per una prova nuova che prove.json non classifica»: il caso del revisore, che prima usciva con 0;
- «rosso per una prova nuova non classificata o tolta dal sorgente, in una riga sola», per ognuno dei nove gruppi divisi;
- «il finale riporta le mancanze scritte dal pacchetto, una volta sola, con la sua macchina».

Tre di questi casi sono stati visti rossi anche in CI, nel giro 51451093616.

## Da ricontrollare nel browser

Niente: l'app non cambia.

## Non verificato

- Che lo spegnimento con tre e quattro processi sia dovuto alla memoria: è dedotto dai consumi, il log non lo dice.
- Se la classificazione è giusta: una prova sui PG scritta apposta fra i `difetti`, e che non chiama `progresso()`, girerebbe su due PG soli. Ora però va dichiarata a mano, e si vede nel diff.
- Un ramo con gli script vecchi e il workflow nuovo (B3): il rosso nel lavoro `piano` è ricavato leggendo i due script, non provato in CI.
- Il comportamento con altri rami in coda: i 40 posti sono comuni a tutti, e un secondo giro insieme allungherebbe entrambi.
- `costi.json` invecchia se cambiano il piano o le prove: il giro resta corretto, solo più sbilanciato.

## Decisioni richieste

Nessuna.

## Lezione nuova

Una riga in `docs/lezioni/test-tipi-lint.md`: più processi Vitest sullo stesso runner GitHub.
