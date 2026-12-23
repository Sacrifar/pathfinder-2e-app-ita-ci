# Revisione #555: testi delle creature, sotto-lotto 5b

Commit `74665a77f`, branch `claude/testi-creature-5b`. Contiene 294 descrizioni e 4 testi di capacità in `n5b-01…04`, il merge della base con le frasi allineate e il report.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 298 voci;
- un campione di 10 voci lette per intero o in gran parte: Bogeyman, Bhanyada Scavenger / Behemoth, Wrath Riot, Xulgath Spinesnapper, Saurian Worldwatcher, Svaryr Soldier, Pesgahi, Urbulinex, Skull Fairy;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`, `dragons.cjs`, `sharedInternal.cjs`.

## Esito: 0 alte, 2 medie, 0 basse

## Controlli
- **Termini ricorrenti:**
  - rispettati: Inferno, Abisso, Terre Oscure, Primo Mondo, Universo, Ossario, Oltretomba, Grande Aldilà, Dominio del Nero; fate, immondi, necromante, melme, parassiti; scorribande (*rampages*);
  - nessun Paradiso, «status», «mucillagini»;
  - «di ogni indole» per *of all alignments* (saurian): giusto;
  - le eccezioni sono in M2.
- **Unità:** abbreviate («2,7 m, 175 kg»).
- **Coerenza interna:** 111 frasi ripetute nello stesso file e 48 fra file diversi, **0 diverse**.
- **Campione:** fedele e scorrevole, nessun errore di senso.

## Rilievi

### M1: nomi di creatura diversi dalle tabelle
| Voce | Nella prosa di 5b | Tabella / `dragonKinds` | Correzione |
|---|---|---|---|
| `bhanyada-scavenger` | «spazzino / spazzini bhanyada» | **Rovistatore Bhanyada** | «rovistatore / rovistatori bhanyada» |
| `bhanyada-behemoth` | «bhanyada bruti», «bruto» | **Behemoth Bhanyada** | «behemoth bhanyada» |
| `xulgath-spinesnapper` | «spezzaschiena» | **Spezzaspine Xulgath** | «spezzaspine» |
| `saurian-worldwatcher` | «guardiani del mondo» | **Vegliamondo Sauriano** | «vegliamondo» |
| `wrath-riot` | «sommossa dell'ira» | **Tumulto dell'Ira** | «tumulto dell'ira» |
| `urbulinex` | «Drago d'ombra divoratore adulto femmina» | Umbral = **Umbrale**; Ravener resta **in originale** (2c: «ravener»; tabella: «Guscio di Ravener») | «Ravener drago umbrale adulto femmina» |
| `bogeyman` | «spauracchio / spauracchi» (10) | **Babau** | vedi sotto |

- **Bogeyman, da decidere:**
  - la tabella dice «Babau», ma **Babau** è anche il nome di un demone, tenuto in originale. Lo stesso 5b scrive «demone babau», «i babau si formano dalle anime…», «bande… di babau» nel `wrath-riot`;
  - con «Babau» per il Bogeyman, il GM trova due creature diverse con lo stesso nome;
  - il 5a (Kingmaker) è già stato portato a «babau» per il Bogeyman.
  - **Consiglio:** correggere la tabella in **Bogeyman = Spauracchio**, come la prosa del 5b, e rimettere «spauracchio» nel 5a. Se la tabella resta «Babau», il 5b deve usare «babau», e il conflitto con il demone rimane.
- **Perché:** vince la tabella, regola 2 del manuale. I `[NOME?]` e `[RUOLO?]` di `chkLot` li indicano già; Pesgahi e Svaryr sono falsi allarmi (descrizioni brevi o del modello base).

### M2: «sabba» per *coven* e allineamento residuo
- **«sabba» (5 volte):** `n5b-01` `skull-fairy` (4: «un simile sabba», «unirsi a un sabba», «sabba di fate dei teschi») e `creeping-crone` («non può formare né unirsi a sabba»).
  - Glossario riga 230: **Coven = Congrega**. È lo stesso rilievo della #553: lì il 2c l'ha già corretto.
  - Correzione: «congrega / congreghe».
- **«immondi caotici malvagi»:** `n5b-03` `hurlilu` e `zashuvin` («Tutti i lilu sono immondi caotici malvagi che possono volare»).
  - È un allineamento pre-Remaster, vietato dal manuale. La regola `creature-allineamento` cerca solo la parola «allineamento», quindi non lo vede.
  - Correzione: «Tutti i lilu sono immondi che possono volare…», oppure «immondi malvagi» se si vuole tenere il tono.
- Volendo, aggiungere `\bsabba\b` e `caotic\w* (?:malvag|buon|neutral)` alle regole di `glossario-vietati` con `fileFilter` `creatures-descriptions/n`.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 555`, `git log`;
- `node r535/chkLot.cjs <repo> 74665a77f 5b`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`.

## Non verificato
- Nessun test eseguito.
- Ho letto per intero o in gran parte 10 voci su 298.
- Le rese del DA DIRE non le ho confrontate una per una con il repo, come invece ho fatto per 3b e 6a: le ho guardate solo nel campione.
- Le coppie con gli altri sotto-lotti le sistema `allinea`.
- Nessuna prova nel browser.
