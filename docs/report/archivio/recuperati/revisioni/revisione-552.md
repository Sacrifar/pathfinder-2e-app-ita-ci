# Revisione #552: testi delle creature, sotto-lotto 3b

Commit `903c475eb`, branch `claude/testi-creature-3b`. Contiene:
- 194 descrizioni e 2 testi di capacità in `n3b-01…04`;
- i merge dell'1a corretto e della guardia con il titolo tollerato;
- il report `testi-creature-3b.md`.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 196 voci;
- un campione di 6 voci lette per intero: Narwhal, Crossroads Guardian, Plague Giant, Living Rune, Innkeeper, Kovintus Geomancer;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`, `dragons.cjs`, `sharedInternal.cjs`;
- **`dadire2.cjs`**, nuovo: per 20 termini del DA DIRE conta le rese nel repo (`lavoro/migliorie-6`: i18n, `translations.ts`, `deityTranslations.ts`, `it.ts`, glossario) e negli altri sotto-lotti aperti (1a, 4a, 4b, 5a, 5b, 6a).

## Esito: 0 alte, 1 media, 0 basse

## Controlli
- **Termini ricorrenti:** rispettati.
  - Inferno, Abisso, Terre Oscure (34), Primo Mondo, Universo, Fiume delle Anime, Oltretomba, Grande Aldilà, Dominio del Nero.
  - Fate / fatato, immondi, necromante, parassiti, melma.
  - Nessun «sabba», «mucillagini», «status», «allineamento» («alignment» reso «natura»: giusto).
  - L'unico «paradiso» è un nome comune («Questo paradiso andò perduto»), non Heaven.
  - Le «congregazioni» sono le comunità di fedeli (*congregation*), non *coven*: giusto.
  - Piano Astrale va bene (Remaster).
- **Unità:** abbreviate e giuste (narvalo «3 m», «4-5,5 m», «750-1.750 kg»).
- **Nomi dalle tabelle:** «rune viventi», «osti» e «Signori delle Rune» sono giusti; i `[NOME?]` sono falsi allarmi dovuti al plurale. `keptNames` non trova nulla.
- **Coerenza interna:** 46 frasi ripetute nello stesso file e 44 fra file diversi, **0 diverse**.
- **Campione:** fedele e scorrevole, nessun errore di senso.
- **DA DIRE giusti:**
  - Fuoco Radioso, Isola del Terrore e Regina dei Pirati: già usati una volta nel repo, uguali;
  - Mare d'Argento: uguale al 6a;
  - Fucina della Creazione: 13 usi nel repo, contro 7 di «Forgia»;
  - mazzo di Harrow, Dongun e Mantide Rossa: come il repo;
  - Gran Sarret, Regno Impossibile di Jalmeray, Conoscenza Ristretta: nuovi e accettabili.

## Rilievi

### M1: quattro rese del DA DIRE in conflitto con tabella, glossario o altri sotto-lotti
| Inglese | 3b | Altrove | Correzione consigliata |
|---|---|---|---|
| **Quintessivore** | «quintessivoro / quintessivori» (3) | `creature-names/lotto-5.json:240`: **in originale**, nella lista dei nomi tenuti; il GM vede «Quintessivore» | «quintessivore», invariato (vince la tabella) |
| **Horseman of Pestilence** (Apollyon) | «Cavaliere della Pestilenza» | glossario riga 401: **Rider of Disease Apollyon = Cavaliere della Malattia**; anche `oracle.ts:49` | «Cavaliere della Malattia» |
| **Winterwall Glacier** | «Ghiacciaio del Muro d'Inverno» | 4a: «Ghiacciaio Muro d'Inverno» | una sola forma per entrambi; consiglio «Ghiacciaio del Muro d'Inverno», più naturale, e il 4a si adegua |
| **Antipode** | «Antipodo» (3) | 6a (`ioton-f6`): «l'Antipode» | «Antipodo» in entrambi: il 6a si adegua |
| **Elder Mythos** | «Mito Antico» | 5a (`n5a-02`): «Elder Mythos» in originale | una sola scelta; consiglio «Mito Antico», e il 5a si adegua |

- **Perché:** la regola 9 vale anche per i nomi propri. Lo strumento `allinea` sistema solo frasi inglesi identiche, non lo stesso nome dentro frasi diverse. Il delegato stesso segnala il caso del Cavaliere.
- **Correzione:**
  - le prime due righe nel 3b;
  - per le altre tre, una decisione del coordinatore e una riga nei «Termini ricorrenti» del manuale, poi la stessa resa nei sotto-lotti indicati.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 552`, `git log`, `git show` del report del delegato;
- `node r535/chkLot.cjs <repo> 903c475eb 3b`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`, `dadire2.cjs`;
- `git grep` di Quintessivore e Cavaliere della Malattia.

## Non verificato
- Nessun test eseguito: il delegato riporta le guardie verdi.
- Ho letto per intero 6 voci su 196.
- Le coppie di frasi con gli altri sotto-lotti non le ho contate: le sistema `allinea` dopo l'unione.
- Nessuna prova nel browser.
