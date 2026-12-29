# Revisione #550: testi delle creature, sotto-lotto 4a

Commit `1bf0793a2`, branch `claude/testi-creature-4a`, base `lavoro/migliorie-6`. Il sotto-lotto contiene:
- 169 descrizioni in `n4a-01…04`;
- 2 testi di capacità in `creatures-tranche-texts/n4a-01` (Ti Shõn, Miasma);
- il report `testi-creature-4a.md`.

La PR porta con sé anche i commit della #541 (1a, strumenti dei lotti), già rivisti nelle revisioni 541 e 541b.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 171 voci;
- 9 voci lette per intero: augdunar, beiran, Spring-Heeled Jack, wailing dragon, pixiu, Krampus, bog dragon, Kuworsys, joseung saja; più excorion, cadaverous rake e benthic reaver per «undead»;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`;
- `sharedInternal.cjs` (frasi ripetute dentro 4a) e `shared.cjs` (coppie con gli altri sotto-lotti);
- **`dragons.cjs`**, nuovo: per ogni famiglia di draghi nominata nel testo inglese, controlla che l'italiano usi la resa di `dragonKinds`.

## Esito: 0 alte, 1 media, 1 bassa

## Controlli
- **Termini ricorrenti:** tutti rispettati.
  - Cielo 2, Universo 12, Primo Mondo, Ossario, Oltretomba, Terre Oscure, Abisso.
  - fate / fatati, mai «fey».
  - necromante, mai «negromante»; immondi; melme; drake.
  - Nessun Paradiso, Grande Oltre, Piano Materiale, «allineamento», Earthfall, Gravelands.
- **Unità:** tutte abbreviate («1,35 m», «200 e 300 kg», «15 m», «4,2 m», «500 kg»). I «piedi» segnalati da `chkLot` sono i piedi del corpo, non misure.
- **«undead» senza resa** in 5 voci: sono giuste.
  - Kuworsys: «mano non morta», «non è un non morto».
  - Excorion, benthic reaver e cadaverous rake: «non morta / non morte», «visione del mondo non morta».
  - Joseung saja: «diventa non morta».
- **Nomi senza voce in tabella:** restano in originale come da regola (Augdunar, Beiran, Kuworsys, Pixiu…). `keptNames`: nessun nome di tabella rimasto in inglese nella prosa.
- **Coerenza interna:** `sharedInternal` trova 56 frasi ripetute nello stesso file e 15 fra file diversi, **0 tradotte in modo diverso**. Il delegato le ha unite da script: buon lavoro.
- **Coppie con gli altri sotto-lotti** (solo numero, le allinea lo strumento della #541):

  | Coppia | Coppie diverse |
  |---|---|
  | 2a/4a | 3 su 3 (scheletri) |
  | 3c/4a | 2 su 2 (biloko / eloko) |
  | 4a/4b | 5 su 5 |
  | altre | 0 |

- **Campione letto:** traduzione fedele e scorrevole, nessun errore di senso. Buone scelte: «degno della propria pietra», «imbroglioni invernali», «Ghiacciaio Muro d'Inverno», l'aneddoto di Gretezi Valtros. Le cifre tornano: Krampus «poco più di 4,2 m», «quasi 500 kg».

## Rilievi

### M1: cinque famiglie di draghi nel testo non seguono `dragonKinds`
- **Dove:** `n4a-02`, voci dei draghi giovani e del pixiu.

  | Famiglia | Nel testo di 4a | `dragonKinds` (nome a schermo) | Correzione |
  |---|---|---|---|
  | Wailing | draghi urlanti (5) | Drago **Gemente** | draghi gementi |
  | Bog | drago / draghi di palude (5), arcidrago di palude | Drago **della Palude** | drago della palude |
  | Underworld | drago / draghi del sottomondo (5, anche nel pixiu) | Drago **del Sottosuolo** | drago del sottosuolo |
  | Sea | drago / draghi di mare (10) | Drago **del Mare** | drago del mare |
  | Delight | drago / draghi del diletto (6) | Drago **della Gioia** | drago della gioia |

- **Perché:**
  - `src/utils/creatureNames.ts:61-64` compone il nome a schermo da `dragonKinds`: il GM vede «Drago Gemente (Giovane, Incantatore)» e nella descrizione «draghi urlanti».
  - Il report del delegato dice che «il nome della creatura resta in originale», ma non è così.
  - Il brief vuole draghi = `dragonKinds` (vince la tabella).
- **Le altre famiglie** sono giuste: brina, esecutori, saggi, cielo, vorpal, giuramento, desiderio, sovrani, tempo, umbrali, visir, corona di tempesta. «Empireo» compare solo nel DA DIRE.
- **Correzione:**
  - sostituire le cinque rese in `n4a-02` (e «sottomondo» nel pixiu);
  - togliere la riga dei draghi dal DA DIRE del report, perché quei nomi sono già decisi.
- **Fuori ambito, stessa causa, in 2b** (`c41811be0`):
  - «draghi sussurranti» invece di «del Sussurro» (`whisper-dragon`);
  - «drago / draghi delle rune» invece di «Runico» (`rune-dragon`).

  Da correggere quando si tocca 2b, o con lo stesso giro.

### B1: «High Azlanti» reso «azlanti arcaico»
- **Dove:** `n4a-02`, `wailing-dragon-young-spellcaster`: «insegnare l'azlanti arcaico a un drago urlante».
- **Perché:** High Azlanti è la lingua antica degli Azlanti, mentre «azlanti arcaico» è la resa che il report dà ad *Archaic Azlanti*. Usarla qui confonde due nomi. Nessun altro sotto-lotto la rende.
- **Correzione:** «l'alto azlanti». Se si vuole un'unica forma, aggiungerla al DA DIRE.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 550`, `git log`;
- `node r535/chkLot.cjs <repo> 1bf0793a2 4a`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `shared.cjs` (con 1a…3c e 4b), `itgrep.cjs`, `showLot.cjs`, `dragons.cjs` (anche su 2b).

## Non verificato
- Nessun test eseguito: il delegato riporta verdi le guardie dei lotti, `glossarioVietati`, `creatureChunks` e le isolate dei lotti.
- Ho letto per intero 12 voci su 171; le altre solo con le scansioni.
- Nessuna prova nel browser.
