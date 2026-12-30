# Revisione #560: sotto-lotto 4c

Branch `claude/testi-creature-4c`, testa `5f642cce5`, merge-base `7527efc01`. Report del delegato: `docs/report/testi-creature-4c.md`, con 205 descrizioni e 4 testi di capacità. La revisione è in sola lettura.

## Esito: 0 alte, 3 medie, 4 basse

## Metodo
- Script dello scratchpad (`r535/`) su `5f642cce5`:
  - `final6` (termini decisi), `terms`, `keptNames`, `chkLot`, `notitle`, `dragons`, `sharedInternal`;
  - `wdiff` e `rewrites` contro `7527efc01`, per le voci di n5a/n5c riscritte da `allinea --tutti`;
  - `feyfol` / `folsent`: confronto fra *fey* nell'inglese e «folletti» nell'italiano.
- Letti per intero i testi lunghi: urdefhan (`urdefhan-high-tormentor-pfs-4-11`), skelm (`reaper-of-reputation`), naga (`jamimpi`), kishi (`miavri`).

## Controlli puliti
- `final6`: 0 riscontri, cioè:
  - sickened / quickened, Sbarramento di Forza, Bomba di Colla;
  - Tiranno Sussurrante, berretto rosso, eone, ennositi;
  - roccaforte, deformazione della carne, Città dello Smog;
  - parole attaccate.
- **Shadow Plane:** il 4c dice «l'Oltretomba», che è corretto (riga 141 del manuale).
- **Altre riscritture di allinea:** corrette. Sono «soldati semplici» → «fanti» (urdefhan death-scout e lasher), «se» → «sé» e i sinonimi di `oversized-chimera`.
- **Falsi allarmi:**
  - i flag RUOLO/NOME di `chkLot`;
  - i riscontri di `notitle`, che sono le righe Innesco/Effetto dei testi di capacità.
- **Maschera di Norgorber:** coerente con `lotto-2` e con `l52` (5 occorrenze, stessa forma).

## Rilievi

### M1: «Fenditure Esterne» invece di «Fratture Esterne» (3)
- **Dove:** `eumenid`, `keribos`, `omorphos`.
- **Correzione:** «Fratture Esterne», il termine deciso per Outer Rifts.

### M2: «raccoglitore/i di cervelli» invece di «collezionista/i di cervelli» (6)
- **Perché:** l'app usa già «collezionista di cervelli» 12 volte. Lo usano anche il glossario, le tabelle «Collezionista di Cervelli Non Morto» e «Veleno del Collezionista di Cervelli».
- **Correzione:** «collezionista / collezionisti di cervelli» in tutte e 6 le occorrenze. Vale anche come risposta al DA DIRE.

### M3: *fey* reso «folletti», propagato da allinea nei lotti già uniti
- **Il termine deciso:** fey = fata / fatato. «Folletto» va bene solo per sprite / pixie (glossario riga 87, tabella `lotti-testi-creature` riga 156).
- **Nel 4c**, dove l'inglese dice *fey* e non c'è nessuno sprite o pixie:

  | Voce | Ora | Correzione |
  |---|---|---|
  | `shanty-chanter` (3) | «Questi capricciosi folletti…», «i nidi di questi folletti», «i folletti offesi» | «queste capricciose fate…», «queste fate», «le fate offese» |
  | `rusalka` | «Questi folletti androgini» | «Queste fate androgine» |
  | `miavri` (kishi) | «I kishi sono folletti ingannevoli…» | «fate ingannevoli…». Nella stessa voce, più avanti, c'è già «Come la maggior parte delle fate» |
  | `weak-leaf-leshy-q19` | «Creati in origine da potenti folletti» | «potenti fate» |
  | `germinated-mandragora` | «unicorni, folletti o stregoni» | «unicorni, fate o stregoni» |
  | `arcadian-lurker-in-light` | «Questi folletti malevoli e strani appaiono come fate…» | «Queste fate malevole e strane hanno l'aspetto di folletti…» (*appear as fairies*), oppure «…appaiono come fatine» |
  | `meddlesome-scrit` | «I gremlin sono folletti malevoli», «degli altri folletti» | «fate malevole», «delle altre fate» |

- **Propagato da allinea** (a `7527efc01` queste voci non avevano «folletti»):
  - `n5a-02` `mandragora-swarm`: da «fate» a «folletti»;
  - `n5c-01` `scrit` e `gnagrif`: da «esseri fatati» a «folletti».
- **Correzione:** si corregge nel 4c, che è il lotto sorgente, poi si rilancia `allinea --tutti`. Così tornano a posto anche n5a e n5c.
- **Va bene così:** `commodore-sticky-fingers` («dispettosi draghetti folletto… cugini folletti»), perché lì l'inglese parla di sprite.

### B1: «draghi Bianchi» (`sezelrian-warg`)
- **Correzione:** «draghi bianchi», minuscolo come le altre famiglie di draghi.

### B2: «Charme» come nome dell'incantesimo (`miavri`)
- **Cosa:** «possono lanciare Charme». In `translations.ts`, *Charm* = «Ammaliamento».
- **Correzione:** «possono lanciare Ammaliamento».
- **Fuori lista:** «Charme» compare anche in `n3b-02`, `lotto-2` e `l75`. Da verificare se si riferisce all'incantesimo.

### B3: rese da rivedere nei testi lunghi
| Voce | Ora | Proposta |
|---|---|---|
| `jamimpi` (naga) | «la turbante fisiologia dei naga» | «l'inquietante fisiologia» (*unsettling*: «turbante» si legge come il copricapo) |
| `reaper-of-reputation` (skelm) | «dalle loro nobili opinioni» | «dalle loro opinioni altezzose» (*lofty* qui è spregiativo) |
| `reaper-of-reputation` | «abbigliandosi con ornati sfarzi» | «vestendosi con abiti sontuosi» |
| `reaper-of-reputation` | «bramano rispetto per paura» | «bramano un rispetto timoroso» |
| `urdefhan-high-tormentor-pfs-4-11` | «le somiglianze con i lignaggi di superficie» | «con le stirpi di superficie» (Ancestry = Stirpe, glossario riga 22; lo skelm del 4c dice già «stirpe») |
| `urdefhan-high-tormentor-pfs-4-11` | «la sua carne si raggrinzisce» | «si rapprende» (*curdles*) |
| `miavri` | «dopo essere state tagliate fuori dall'aria» | «una volta private dell'aria» |

- Per il resto i quattro testi sono completi e fedeli, frase per frase.

### B4: titoli di variante in una forma diversa dalla regola
- **Cosa:** 14 «… di sesso maschile», tutti nel 4c, per esempio «Variante dello skelm di palazzo di sesso maschile.». Gli altri lotti dicono «maschio»: nel 4c stesso c'è «Variante del kishi maschio.».
- **Correzione:** «Variante maschile dello skelm di palazzo.», oppure «Skelm di palazzo maschio, variante.». L'importante è uniformare a «maschio / maschile».
- **Nota:** i 5 titoli «Variante d'élite del/della X.» del 4c rispettano la regola «Variante di X.». La forma breve «X élite.» resta comunque preferibile. Sono `n4c-02` ×4 e `n4c-03` ×1; altri 2 sono in `n6c-01`, già unito.

## Rese consigliate per i DA DIRE
| Voce | Resa | Motivo |
|---|---|---|
| eroe-dio / eroi-dei | **sì** | già in uso |
| Guardiano Stigio | **sì** | già nella tabella dei termini |
| Paludi della Memoria / Radure dell'Euforia | **sì** | |
| Pioggia degli Dei | **sì** | 2 usi già esistenti |
| leccamorte | **sì** | |
| Presa al Volto (Faceglomph) | **no: «Faceglomph» invariato** | Il names map del bestiario ha già «Faceglomph» invariato, come Splorch. Se si vuole tradurlo, vanno cambiati entrambi i posti |
| Scossodrillo (Shockodile) | **sì** | il names map esistente ha valore vuoto: va riempito con «Scossodrillo» |
| raccoglitore di cervelli | **no: «collezionista di cervelli»** | M2 |

## Voci n5a / n5c riscritte da allinea
- Corrette: fanti, sé, sinonimi della chimera.
- Da rifare dopo la correzione di M3 nel 4c:
  - `n5a-02` `mandragora-swarm`;
  - `n5c-01` `scrit` e `gnagrif`.

## Nota per il glossario
`GLOSSARIO-IT.md` riga 195 dice «Shadow Plane = Piano delle Ombre (Oltretomba è il Netherworld)». Contraddice la riga 167 e la riga 141 del manuale, secondo cui Shadow Plane / Netherworld = Oltretomba. Va allineata. Non è un difetto del 4c.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git show`, `git grep`;
- gli script node in `r535/`: `final6`, `terms`, `keptNames`, `chkLot`, `notitle`, `wdiff`, `rewrites`, `showLot`, `feyfol`, `folsent`.

## Non verificato
- Nessun test eseguito (guardie del glossario comprese).
- Nessuna prova nel browser.
- Dei 205 testi ho letto per intero solo i 4 lunghi indicati. Il resto è coperto dagli script e da campioni.
