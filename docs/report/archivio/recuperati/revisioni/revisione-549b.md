# Revisione #549, seconda passata: sotto-lotto 4b a `b9cdd8737`

Branch `claude/testi-creature-4b`, rispetto alla prima revisione (`60b54a924`, `revisione-549.md`). Commit nuovi:
- `4d1fa7ebc`: correzioni della #549;
- `73b1e51eb`: merge della base e frasi allineate;
- `b9cdd8737`: organizzazioni tradotte (Società dei Pathfinder, Custodi della Quercia).

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs`;
- `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`;
- `names542.cjs` e `git grep` sulle tabelle al commit `b9cdd8737`.

Come chiesto, non conto i conflitti 4b↔5a: li risolve il coordinatore con `allinea --tutti`.

## Esito: 0 alte, 0 medie, 1 bassa

## Correzioni della #549: tutte fatte
| Rilievo | Stato a `b9cdd8737` |
|---|---|
| M1 oregorger → divoraminerali | fatto (2), 0 «oregorger» |
| M1 pirofagiano → pennuto di fuoco | fatto (8), 0 «pirofagian» |
| M1 trivellatori → perforatori delle api | fatto (2) |
| M1 roveto → boscaglia elementale | fatto (1) |
| M1 venti sbruffoni / buriane → burrasche impetuose | fatto (3), 0 residui |
| M1 percussore → colpitore di metallo celeste | fatto; la tabella `creatures-summon.json:2004` ora dice anche «Colpitore di Metallo Celeste»: coerente |
| M1 draghi della salamoia → di salamoia | fatto («draghi di salamoia di Kelizandrika») |
| B1 autostrade → strade maestre | fatto |

`chkLot` non trova più `[NOME?]` né `[RUOLO?]`. `keptNames` trova solo «guide» come nome comune, cioè un falso allarme.

## Organizzazioni
- **Società dei Pathfinder** (`n4b-02`, `ifrit-shuyookh`): giusta, come il glossario («Pathfinder Society = Società dei Pathfinder», organizzazioni tradotte dal 2026-12-06) e i background.
- **Custodi della Quercia:** giusta come termine. Il glossario dice «Oaksteward = Custode della Quercia (i Custodi della Quercia)». Vedi però B1 per il nome della creatura.

## Altri controlli
- **Coerenza interna:** 85 frasi ripetute nello stesso file e 37 fra file diversi, **0 diverse**.
- **Draghi:** nessuna famiglia fuori da `dragonKinds`.
- **Termini decisi:** nessun «sabba» né «caotico malvagio» nel 4b.

## Rilievi

### B1: «Esecutore Custode della Quercia» diverso dal nome in tabella
- **Dove:** `n4b-02`, `delphon` («Esecutore Custode della Quercia nano maschio») e `oaksteward-enforcer-gatehouse` («Esecutore Custode della Quercia maschio»).
- **Perché:** la tabella `creature-names/lotto-3.json:183` dà **Oaksteward Enforcer = «Esecutore dei Custodi della Quercia»**, ed è il nome che il GM vede nella scheda.
- **Correzione:** «Esecutore dei Custodi della Quercia, nano maschio» e «Esecutore dei Custodi della Quercia, maschio».

## Comandi eseguiti
Leggono soltanto:
- `git log`, `git diff --stat`;
- `node r535/chkLot.cjs <repo> b9cdd8737 4b`;
- `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `itgrep.cjs`, `names542.cjs`, `showLot.cjs`;
- `git grep` delle tabelle e del glossario.

## Non verificato
- Nessun test eseguito.
- Le frasi riallineate dal merge (`73b1e51eb`) non le ho lette una per una: lo strumento di allineamento l'ho già verificato nella #553.
- Nessuna prova nel browser.
