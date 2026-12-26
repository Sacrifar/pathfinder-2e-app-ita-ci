# Revisione #554: testi delle creature, sotto-lotto 6a (avventure parte 2 e PFS)

Commit `eabceb6af`, un solo commit sopra `2a4e80b98` (#541). Contiene:
- 268 descrizioni in `n6a-01…04`;
- 4 testi di capacità in `creatures-tranche-texts/n6a-01` (Isqulugia, Miasma, Seiya! Soiya!, Wasshoi! Wasshoi!);
- il report `testi-creature-6a.md`.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 272 voci;
- un campione di 6 voci lette per intero: Otis, Tanglebriar Regent, The Putrid, Ioton, Grusk the Pusk, Sporespawn of Treerazer;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`, `dragons.cjs`, `sharedInternal.cjs`;
- **`dadire.cjs`**, nuovo: per 26 termini del DA DIRE conta le rese nei testi italiani fuori dal sotto-lotto (glossario, `translations.ts`, tutto `src/data/i18n`) e dentro il 6a.

Come chiesto, non conto come rilievi la forma «Variante del X: testo» né le virgole dentro le virgolette.

## Esito: 0 alte, 1 media, 3 basse

## Controlli
- **Termini ricorrenti:** tutti rispettati.
  - Cielo, Universo, Grande Aldilà, Oltretomba, Primo Mondo, Ossario, Fiume delle Anime.
  - Fratture Esterne per *Outer Rifts* (17).
  - Fate / fatati, mai «fey»; mannari; immondi; necromante.
  - Unità abbreviate: «da 3,6 a 4,8 m», «9 m», «60 cm», «2.250 kg», «4,5 m», «1.100 kg».
  - Nessun Paradiso, Piano Materiale, «allineamento».
  - `chkLot` segnala «Piano Astrale» come pre-Remaster, ma il Piano Astrale esiste anche nel Remaster (33 usi fuori dal lotto): va bene.
- **Draghi:** «drago cornuto / draghi cornuti», come in `dragonKinds` (Horned = Cornuto).
- **Nomi dalle tabelle:**
  - giusti nella prosa: Reggente / Custode Arboreo, Troll della Foresta, Catoblepa, Pusk;
  - Treerazer e Tanglebriar restano in originale, come negli altri 80 + 87 usi;
  - i due `[RUOLO?]` (Grusk, Sporespawn) sono falsi allarmi: la descrizione breve non nomina la creatura;
  - `keptNames` non trova nulla.
- **Coerenza interna:** 67 frasi ripetute nello stesso file e 58 fra file diversi, **0 diverse**.
- **Campione:** traduzione fedele e scorrevole. Le cifre tornano: troll, reggente arboreo, catoblepa.

## Rese del DA DIRE contro glossario, luoghi e nomi già in uso
| Resa del 6a | Già in uso fuori dal lotto | Giudizio |
|---|---|---|
| Piano del Legno | Piano del Legno (47) | giusta |
| Foresta Verduran | Foresta Verduran (7), «Foresta di Verduran» (6, equipaggiamento e incantesimi) | giusta; la forma senza «di» è la più usata |
| Cavaliere / Cavaliera Aquila | archetipo «Cavaliere Aquila» (`feats.it.json`: Dedizione del Cavaliere Aquila) | giusta. Fuori lotto ci sono anche 5 «Cavaliere dell'Aquila» nei collegamenti delle descrizioni dei talenti e in `allyBuffCatalog`: incoerenza preesistente, non del 6a |
| Piaga di Ayrzul | Piaga di Ayrzul (12) | giusta |
| Sfera Interna / Esterna | Sfera Esterna (9), Sfera Interna (3) | giusta |
| Mare d'Argento | Mare d'Argento (2) | giusta |
| Muro del Cielo | Muro del Cielo (1, il 4a) | giusta, coerente con Heaven = Cielo |
| Oratore Halcyon | Oratore Halcyon (2); Halcyon resta in originale nei talenti (Incantesimi Halcyon) | giusta |
| Caverne Ticchettanti | nessuna fuori; uguale al DA DIRE del 4a | giusta |
| Torre d'Ebano, Città dello Smog, Loggia della Trama di Radici | nessuna resa precedente | accettabili |
| pipistrello mannaro | pipistrello mannaro (11), regola «were-» del glossario | giusta |
| Fanciulla dello scudo, segugi vampiro, strego | nessuna resa precedente | accettabili |
| **Bestia Selvaggia** (Rough Beast) | **«La Bestia Rozza»**, titolo di Rovagug in `deities/240-319.it.json:681` | **da correggere: M1** |
| **bastoni solari** (sunrod) | Sunrod → **Glow Rod = «Bastoncino Luminoso»** (`remasterAliases`, `equipment.it.json`) | **da correggere: B2** |
| **Abate samsarana** | la voce è *Female samsaran abbott* | **da correggere: B3** |

## Rilievi

### M1: Rough Beast = «Bestia Selvaggia», ma il titolo di Rovagug è già «La Bestia Rozza»
- **Dove:** `n6a-01`, `rancorous-druids`; `n6a-02`, `rancorous-priesthood-spore-war`: «la devozione alla Bestia Selvaggia».
- **Perché:**
  - la scheda della divinità (`src/data/i18n/deities/240-319.it.json:681`) mostra «La Bestia Rozza»;
  - i sotto-lotti non ancora uniti usano una terza forma, «Bestia Brutale»: 4a (DA DIRE) e 3c;
  - lo stesso epiteto avrebbe tre nomi diversi nell'app.
- **Correzione:**
  - «Bestia Rozza» nel 6a;
  - la stessa correzione in 4a e 3c prima dell'unione;
  - aggiungere Rough Beast = Bestia Rozza ai «Termini ricorrenti» del manuale.

  Se si preferisce «Bestia Brutale», va cambiato anche il titolo nella scheda della divinità.

### B1: pusk «vili» per *vicious*
- **Dove:** `n6a-02`, `grusk-the-pusk`: «i miserabili pusk sono vili e crudeli».
- **Perché:** *vicious* vuol dire feroce o malvagio, non vigliacco. Il paragrafo è lo stesso del `pusk` di `n1a-03`, che dice «crudeli e malvagi».
- **Correzione:** usare la resa di `n1a-03`. Lo strumento di allineamento della #541 lo farebbe già, perché vince il lotto più basso.

### B2: «bastoni solari» per *sunrod*
- **Dove:** `n6a-04`, `watchtower-wraith`.
- **Perché:** nel Remaster il *sunrod* è il **Glow Rod**, che l'app chiama «Bastoncino Luminoso» (`remasterAliases.generated.ts:79`, `equipment.it.json`). Il GM non trova un «bastone solare» nell'equipaggiamento.
- **Correzione:** «bastoncini luminosi». Togliere *sunrod* dal DA DIRE.

### B3: «Abate samsarana» per una donna
- **Dove:** `n6a-04`, `abbot-tsujon`, *Female samsaran abbott*.
- **Correzione:** «Badessa samsarana».

## Comandi eseguiti
Leggono soltanto:
- `git log`, `git show` del report del delegato;
- `node r535/chkLot.cjs <repo> eabceb6af 6a`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`, `dadire.cjs`;
- `git grep` / Grep di Bestia Rozza, Cavaliere Aquila, Foresta di Verduran, Glow Rod.

## Non verificato
- Nessun test eseguito: il delegato riporta 0 conflitti con `allinea --verifica` e le guardie verdi.
- Ho letto per intero 6 voci su 272; le altre solo con le scansioni.
- Le coppie con gli altri sotto-lotti non le ho contate: il delegato ha già fatto girare `allinea --verifica`, con 0 conflitti.
- Nessuna prova nel browser.
