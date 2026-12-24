# Revisione #549: testi delle creature, sotto-lotto 4b

Commit `60b54a924`, branch `claude/testi-creature-4b`, base `lavoro/migliorie-6`. Il sotto-lotto contiene:
- 170 descrizioni in `n4b-01…04`;
- il testo di capacità Miasma in `creatures-tranche-texts/n4b-01`;
- il report `testi-creature-4b.md`.

Come la #550, la PR porta con sé i commit della #541, già rivisti.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le voci;
- un campione di 13 voci lette per intero: death coach, talos gadgeteer, murajau, kizidhar, amelekana, elder thing, Miasma, più le 6 dei nomi e saltborn stalkers;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`;
- `sharedInternal.cjs`, `shared.cjs`, `dragons.cjs`.

## Esito: 0 alte, 1 media, 1 bassa

## Controlli
- **Termini ricorrenti:** tutti rispettati.
  - Universo 25, Primo Mondo, Terre Oscure.
  - Piani del Legno / Metallo / Aria / Terra / Fuoco / Acqua.
  - Discendenti dei geni (geniekin), fate / fatate.
  - Necromante, immondi, parassiti.
  - Nessun Paradiso, Piano Materiale, «allineamento», «fey», Grande Oltre.
- **«undead» senza resa** in 6 voci: sono giuste («un non morto vendicativo», «non vita», «forma non morta», «non morte»).
- **Unità:** tutte abbreviate («da 3 a 3,6 m», «1,8 m … 2,1 m», «2,7 m … 1.000 kg»). I «piedi» di `chkLot` sono piedi del corpo, o «piedi di neve» (EN *feet of snow*), che è una resa letterale ma comprensibile.
- **Nomi di tabella nella prosa, giusti:** redivivo, straniero pallido, inseguitore silenzioso, carrozza della morte, cosa antica, lich dell'orda, scimmia verde. I «Wisp» elementali restano «wisp», come in tabella.
- **Miasma:** fedele. «Nauseata 2/4» è la condizione dell'app (`sickened` = Nauseato); 6 m; la regola su animali, fate e piante è giusta.
- **Coerenza interna:** `sharedInternal` trova 85 frasi ripetute nello stesso file e 36 fra file diversi, **0 tradotte in modo diverso**.
- **Coppie con gli altri sotto-lotti** (solo numero, le allinea lo strumento della #541):

  | Coppia | Coppie diverse |
  |---|---|
  | 1a/4b | 8 su 8 |
  | 1b/4b | 4 su 4 |
  | 1c/4b | 1 su 1 |
  | 2a/4b | 1 su 1 |
  | 2b/4b | 2 su 3 |
  | 3c/4b | 1 su 1 |
  | 4a/4b | 5 su 5 |

- **Campione letto:** traduzione fedele e scorrevole, nessun errore di senso. Le cifre tornano in tutte le voci lette.

## Rilievi

### M1: nomi di creatura diversi dalla tabella (vince la tabella)
| Voce | Nella prosa di 4b | Nella tabella / `dragonKinds` | Correzione |
|---|---|---|---|
| `oregorger` | «Gli oregorger», «un oregorger» | **Divoraminerali** | «I divoraminerali», «un divoraminerali» |
| `pyrefowl` | «il pirofagiano», «i pirofagiani» | **Pennuto di Fuoco** | «il pennuto di fuoco» |
| `bee-borer` | «i trivellatori delle api» | **Perforatore delle Api** | «i perforatori delle api» |
| `elemental-thicket` | «un roveto elementale» | **Boscaglia Elementale** | «una boscaglia elementale» |
| `blustering-gale` | «i venti sbruffoni», «buriane» | **Burrasca Impetuosa** | «le burrasche impetuose», e «burrasche» per *gales* |
| `skymetal-striker` | «un percussore di metallo celeste» | **Colpitore di Skymetal** | «un colpitore di metallo celeste», vedi sotto |
| `saltborn-stalkers` | «draghi della salamoia» | Drago **di Salamoia** | «draghi di salamoia» |

- **Perché:** la regola 2 del manuale e il brief («nomi dalle tabelle»). Il GM legge nella scheda «Divoraminerali», «Pennuto di Fuoco» e nella descrizione un altro nome. `keptNames` coglie solo «oregorger»; gli altri li segnala `chkLot` come `[NOME?]` / `[RUOLO?]`.
- **Skymetal, da decidere:**
  - la tabella dice «Colpitore di **Skymetal**»;
  - `equipment.it.json` e il 3c dicono «metallo celeste» (4 + 2 «metalli celesti»; un solo «skymetal»).
  - Consiglio: nel testo «colpitore di metallo celeste», e correggere la tabella in «Colpitore di Metallo Celeste» nel giro dei nomi. Altrimenti, se la tabella resta, «colpitore di skymetal» anche nel testo.

### B1: «autostrade» per *highways*
- **Dove:** `n4b-01`, `death-coach`: «il proprio commercio di rapina su varie autostrade».
- **Perché:** è un anacronismo in un mondo fantasy.
- **Correzione:** «su varie strade maestre».

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 549`, `git log`;
- `node r535/chkLot.cjs <repo> 60b54a924 4b`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `shared.cjs` (con 1a…4a), `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`;
- `git grep` di `skymetal` e `sickened`.

## Non verificato
- Nessun test eseguito: il delegato riporta verdi le guardie.
- Ho letto per intero 13 voci su 171; le altre solo con le scansioni.
- Nessuna prova nel browser.
