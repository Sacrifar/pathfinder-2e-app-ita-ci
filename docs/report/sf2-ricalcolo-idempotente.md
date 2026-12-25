# sf2-ricalcolo-idempotente: test «ricalcolo idempotente»

## Esito
Fatto. Branch `lavoro/sf2-ricalcolo-idempotente` (da `lavoro/seguiti-finali-2` al commit `2ce4ff883`), commit sul branch, nessun push.
Test nuovo `src/utils/recalcIdempotent.test.ts`: per **982 schede** `recalculateCharacter(recalculateCharacter(c))` è uguale a `recalculateCharacter(c)` (JSON, confronto simmetrico). **Nessun difetto aperto trovato**: `KNOWN_UNSTABLE` è vuoto. Durata del campione: 23 s a macchina libera, 44 s con la macchina carica (file a parte; test intero 50-76 s con il caricamento dei dati). Il brief chiedeva < 60 s: il calcolo è sotto, ma sotto carico si avvicina: la soglia del test è 120 s (non diventa instabile con la suite in parallelo); se il campione cresce va diviso in un secondo file (la famiglia `arch/`, 502 schede, è metà del tempo).

## File e comportamento
Solo `src/utils/recalcIdempotent.test.ts` (nessun file di produzione toccato).

Campione (982 schede):

| Famiglia | Schede | Cosa |
|---|---|---|
| `qa/` | 33 | JSON di `scripts/qa/fixtures` (esclusi i pacchetti custom), caricati con `migrateCharacter` |
| `fix/` | 8 | JSON di `src/utils/__fixtures__/char-*.json` |
| `maxstate/` | 4 | fixture «stato massimo» (`maxState.ts`) |
| `gen/` | 174 | una scheda per classe (29) a L1, L10, L20 × Archetipo Gratuito spento/acceso, con una Dedizione di un'altra classe nello slot `archetype` |
| `rich/` | 174 | per classe a L10, L20 e L6 (con i talenti fino a 20, invariante builder) × FA spento/acceso: stirpe con il primo retaggio, background, prima scelta di ogni tipo di specializzazione, fino a 10 talenti di classe reali (a turno per slug e per `_id` Foundry) + Dedizione; il Guerriero ha anche Warrior of Legend |
| `arch/` | 502 | una scheda per ogni Dedizione d'archetipo (Guerriero L12) con fino a 2 talenti dello stesso archetipo nello slot `archetype`, FA spento/acceso |
| `trans/` | 87 | transizioni: scheda ricca L20 ricalcolata una volta, poi FA acceso/spento o discesa a L6, poi il confronto (è il caso del Diehard: un passo che legge lo stato del ricalcolo precedente) |

Totale 982 = 33 + 8 + 4 + 174 + 174 + 502 + 87 (conteggi per famiglia nel file di rapporto `RECALC_IDEM_OUT`, campo `families`).

Controlli del file (7 test): il campione contiene le famiglie attese; nessun errore lanciato dal ricalcolo; **ogni percorso instabile non elencato in `KNOWN_UNSTABLE` rende il test rosso** (con nome del percorso e fino a 3 schede); una riga di `KNOWN_UNSTABLE` non più osservata rende il test rosso (l'elenco non invecchia); formato «passo del ricalcolo: motivo»; il confronto vede davvero un'instabilità (sorgenti finti: valore che cambia, campo che compare o sparisce solo al secondo giro, indici normalizzati, date ignorate); tempo < 120 s. Rapporto per caso: `RECALC_IDEM_OUT=<file.json> npx vitest run src/utils/recalcIdempotent.test.ts` (campi instabili → schede).

Campi ignorati nel confronto: solo chiavi di data/ora (`updatedAt`, `createdAt`, `lastModified`, `lastUpdateDate`, `sourceDate`, `timestamp`); nessuno è risultato necessario nel campione.

## Difetti trovati
Nessuno aperto. Prova che il test sa vedere un difetto (mutazione a mano, poi ripristinata, `git status` pulito sui file di produzione): tolto da `characterRecalculator.ts` il rilancio di `applyGeneralFeatEffects` dopo `applyWarriorOfLegend` (correzione di `sf2-ricalcolo-wol`), il test diventa rosso con `.generalStats.dyingMax` su 4 schede (`rich/Fighter-L10-noFA`, `rich/Fighter-L10-FA`, `rich/Fighter-L20-noFA`, …): lo stesso caso del Diehard, passo responsabile `applyGeneralFeatEffects` (riga 196) prima di `applyWarriorOfLegend` (199).
Non è stato corretto nessun caso (nessuno aperto), quindi il «massimo 2 correzioni» non è stato usato.

## Comandi eseguiti
- `git worktree add -b lavoro/sf2-ricalcolo-idempotente … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- Esplorazioni con `RECALC_IDEM_OUT` (219 → 335 → 393 → 895 → 982 schede): tutte stabili, 0 errori.
- Mutazione (vedi sopra): 1 test rosso, ripristinata.
- `npx vitest run src/utils/recalcIdempotent.test.ts`: 7 test verdi (982 schede, 0 errori, 0 percorsi instabili).
- `npx vitest run src/utils/importCycles.test.ts`: verde. `npx tsc -b`: 0 errori. `npx eslint src/utils/recalcIdempotent.test.ts`: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/utils/recalcIdempotent.test.ts,docs/report/sf2-ricalcolo-idempotente.md"`: VERDE.

## Non verificato
- Il campione non copre: schede con scelte dei talenti compilate a mano (`choices`), equipaggiamento specifico, incantesimi preparati a mano, stati attivi (ira, condizioni), effetti della libreria accesi, Custom Pack, pet/eidolon con dati reali oltre alle fixture JSON. Un'instabilità legata a quei dati non si vedrebbe; l'estensione naturale è aggiungere altre schede JSON a `scripts/qa/fixtures`.
- Suite completa e browser non eseguiti.

## Da ricontrollare nel browser
Niente (solo test).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: stesso test con più campioni «da tavolo» (schede di giocatori reali esportate) quando saranno disponibili in `scripts/qa/fixtures`; l'audit è pensato per crescere: una scheda che non si assesta compare con il percorso del campo.
