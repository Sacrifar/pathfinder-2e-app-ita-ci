# Revisione #548: testi delle creature, sotto-lotto 3c

Commit `d760d9637` (testa), base `lavoro/migliorie-6`. Sopra `75a0f4a57` e `9c381b1a0` ci sono 2 commit:
- 347 descrizioni in `n3c-01…04`, tradotte da 4 subagenti, uno per file;
- 3 testi di capacità;
- il report `testi-creature-3c.md`.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 350 voci;
- un **campione di 25 voci** sparse nei 4 file, letto per intero;
- `itgrep.cjs` per i termini decisi;
- `terms.cjs`, `keptNames.cjs`, `shared.cjs` (confronto con gli altri sotto-lotti);
- **`sharedInternal.cjs`**, nuovo: confronta le frasi inglesi ripetute *dentro* il sotto-lotto, fra un file e l'altro;
- `names542.cjs`, per le rese del DA DIRE contro le tabelle `creature-names`.

## Esito: 0 alte, 2 medie, 1 bassa

## Controlli
- **Termini decisi:** tutti rispettati. Nei soli testi italiani di 3c ci sono:
  - 0 Piano Materiale, Grande Oltre, Paradiso, scorrerie;
  - 0 geniekin, Primogeniti, Dominion;
  - 0 «fey», Caduta della Terra, Terre dei Tumuli, Gravelands, Cocytus, Denti di Ferro;
  - 0 «allineamento», 0 Piano dell'Ombra;
  - 0 «metri», «chili» dopo i numeri.
  
  Ci sono invece Cielo, Universo, fate / fatati, «m» e «kg».
- **Misure:** nessuna unità imperiale rimasta. Le «cifre mancanti» (carnotaurus, mammoth land star) sono separatori delle migliaia spezzati dallo script.
- **Altri controlli automatici:**
  - 0 «di Tempra», 0 violazioni di `glossario-vietati`;
  - Piano Etereo va bene;
  - gli «incantesimi» in minuscolo sono prosa.
- **Campione di 25 voci:** traduzione fedele e scorrevole, nessun errore di senso. Esempi: cortigiane, bracconieri, nobile in fuga, giullare di corte, emerito arcano, folletti, demonologo.
- **Paragrafi di famiglia con gli altri sotto-lotti,** solo il numero di coppie diverse:

  | Coppia di sotto-lotti | Coppie diverse |
  |---|---|
  | 1a/3c | 2 su 36 |
  | 1b/3c | 14 su 14 |
  | 1c/3c | 15 su 15 |
  | 2a/3c | 1 su 1 |
  | 2b/3c | 3 su 3 |
  | 3a/3c | 1 su 5 |
  | 3c/`d…` | 15 su 15 |

## Rilievi

### M1: frasi ripetute tradotte in modo diverso da un file all'altro dello stesso sotto-lotto
- **Dove:** `sharedInternal.cjs` confronta le frasi inglesi di almeno 50 caratteri che compaiono in più voci di 3c.

  | | Frasi ripetute | Tradotte in modo diverso |
  |---|---|---|
  | Dentro lo stesso file | 46 | 0 |
  | Fra file diversi | 51 | **41** |

  - Per coppia di file: 01/02 30, 02/03 10, 03/04 1.
  - Per confronto, 2b (un solo traduttore) ha 3 frasi diverse su 110.
  - Sono i paragrafi di famiglia dei PNG e delle stirpi della NPC Core, che il GM vede uno dopo l'altro nella stessa galleria. Esempi:
    - «Since the majority of these NPCs are spellcasters…»:
      - 01: «Poiché la maggior parte di questi PNG è composta da incantatori, valuta l'uso di liste…»;
      - 02: «Dato che la maggior parte di questi PNG sono incantatori, valuta di usare liste…»;
      - 04: «Poiché la maggior parte di questi PNG sono incantatori, considera di usare…».
    - Elfi:
      - 01: «per dedicarsi allo studio, all'arte o all'esplorazione»;
      - 02: «per dedicarsi a studi, arte o esplorazione».
    - Halfling:
      - 01: «vivono dei piaceri semplici: farsi una pinta… scaldarsi i piedi accanto al camino»;
      - 02: «prosperano nei piaceri semplici: bere una pinta… godersi il tepore accanto al focolare».
    - Hobgoblin, 01 contro 02: «maestria / competenza», «atti di diplomazia / atti diplomatici».
    - Felinidi, tripkee, guaritori, mercenari: le stesse differenze di dettaglio.
- **Perché:** è la regola 9 *dentro* il sotto-lotto. Non è il caso dei paragrafi fra sotto-lotti, che lo strumento della #541 allinea dopo l'unione: qui il sotto-lotto stesso è incoerente.
- **Correzione:**
  - prima dell'unione, in `n3c-02…04`, sostituire ogni frase ripetuta con la resa di `n3c-01`, il file più grande e il primo nell'ordine di lavoro;
  - lo strumento `allinea` della #541 o lo script `tail(id, frase)` del report 1a lo fanno già;
  - poi rilanciare `sharedInternal` (scratchpad del revisore) o la guardia proposta in #541 M3: atteso 0 diverse.

### M2: rese del DA DIRE e della prosa diverse dalle tabelle dei nomi (vince la tabella)
| Voce | Nella prosa di 3c | Nella tabella | Correzione |
|---|---|---|---|
| `crime-kingpin` | «I boss» | Capobanda Criminale | «I capibanda criminali» |
| `deific-champion-of-iomedae` | «campione deifico» | Campione **Divino** di Iomedae | «campione divino» |
| `deific-vessel-of-urgathoa` | «vaso deifico» | Vaso **Divino** di Urgathoa | «vaso divino» |
| `enchanting-ritualist` | «ritualisti ammalianti» | Ritualista **Ammaliatore** | «ritualisti ammaliatori» |
| `mist-bear` | «orso di nebbia» (3) | Orso **della** Nebbia | «orso della nebbia» |
| `blooming-guardian` | «guardiano / i in fiore» (2) | Guardiano **Fiorito** | «guardiano fiorito» |
| `sky-fisher` | «pescatore / i dei cieli» (5) | Pescatore **del Cielo** | «pescatore del cielo» |
| `stargut-hydra` | «idre budellastella» | Idra **Stargut** | «idre stargut» |
| `giant-coppermouth` | «I boccarame» | **Coppermouth** Gigante | «I coppermouth» |
| `skin-shifter` | «I mutapelle» | **Cangiapelle** | «I cangiapelle» |
| `therizinosaurus` | «therizinosaurus» (3) | Terizinosauro | «terizinosauro» |
| `carnotaurus` | «un carnotaurus» | Carnotauro | «un carnotauro» |
| `thruneosaurus-rex` | «uova di tyrannosaurus rex» | Tirannosauro | «uova di tirannosauro» |
| `decapod-dinghy` | «Tehialai-Thief-Of-Ships» | Tehialai-Ladra-di-Navi | «Tehialai-Ladra-di-Navi» |

- **Perché:** la regola 2 del manuale e l'avviso del coordinatore («se una creatura ha un nome base in tabella, vince la tabella»). Il GM legge nella scheda «Capobanda Criminale», «Pescatore del Cielo», «Idra Stargut», e nella descrizione un altro nome.
- **Altre rese del DA DIRE:** vanno bene.
  - Coincidono con le tabelle: direttore di dipartimento, cantastorie halfling, idra prismatica, scialuppa decapode, uccello lira virtuoso, ape speziale, grifone asceso, pitone corazzato, basilisco reale, scoiattolo delle caverne taldano, rana da concerto, Custodi delle Caverne e delle Tane / degli Oceani e dei Fiumi / delle Vette e dei Cieli, nessari.
  - Senza voce in tabella, quindi accettabili:
    - **rovistapiume** (Scroungefeather), falena / verme malefico (Hexmoth, hexworm), acaro di ciottolo;
    - Sbiancamento, gambelunghe, maralictor da campo, Bestia Brutale, Monti Spezzati, Isola di Kortos, Madre Cervo / Foresta di Pietre;
    - Fiume Sfinge, Altopiani di Terwa, Occhio di Abendego, Terre dei Re Linnorm, Bosco Sussurrante, Monti Kodar / Oceano Okaiyo, Sovrano Nero, Occhi di Megera, diabolista, fiume Stige, bocca di leone.
  - «Cattiveria» per *unkindness* (il nome collettivo dei corvi) è un gioco di parole reso bene.

### B1: inglese residuo in `grand-inquisitor`
- **Dove:** `n3c-02`, «reti di intelligence troppo zelanti».
- **Correzione:** «reti di spionaggio troppo zelanti».

## Comandi eseguiti
Leggono soltanto:
- `git log` dell'intervallo;
- `node r535/chkLot.cjs <repo> d760d9637 3c [--sample 25]`;
- `itgrep.cjs`, `sharedInternal.cjs` (anche su 2b, per confronto), `terms.cjs`, `keptNames.cjs`, `shared.cjs`, `names542.cjs`, `showLot.cjs`.

## Non verificato
- Nessun test eseguito: il delegato riporta `test:guardie` tutto verde e 63 test pertinenti verdi dopo le ultime correzioni.
- Ho letto per intero 25 voci su 350. Le altre le ho controllate con le scansioni.
- `sharedInternal` allinea le frasi per posizione solo nelle voci in cui inglese e italiano hanno lo stesso numero di frasi, quindi le frasi diverse potrebbero essere un po' di più.
- Nessuna prova nel browser.
