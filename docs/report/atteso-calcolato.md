# Atteso calcolato: oracolo indipendente delle regole base

## Esito

Fatto. Branch `claude/atteso-calcolato-431e9e`, base `lavoro/migliorie-6`, PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/819.

Commit:
- `f8b8f9325`: progetto, cumulo dei bonus, 43 condizioni, guardia di cecità;
- `8866858e0`: numeri di base dalle scelte, maschera;
- `a49915aa9`: confronto oracolo/app, adattatore, Petrified;
- `5d65401d7`: report, ambiguità di Maldestro, termine «prova semplice»;
- `f30be39ff`: copertura per misura, Petrified in valore assoluto, maschera ristretta;
- `49264a724`: Eclectic Skill;
- `42718e360`, `1dca6b96d`: report ed esito della CI;
- `34b8977ac`: correttivo 1 (revisione Claude): maschera, limiti degli aumenti, assenze e discordanze;
- `a499946c6`: le ultime due correzioni del correttivo 1 (dedizioni, Avenger) e il correttivo 2 (revisione Codex, 19 rilievi);
- `91f9f8eb0`: report del correttivo 2;
- il commit di questo report: correttivo 3 (verifica 1 di Codex e del revisore Claude, 11 rilievi).

Risultato del confronto in locale sui 28 PG (rogue-01…16, bard-01…12), corsa 10: 134 196 chiavi giudicate (134 195 uguali), 20 784 mascherate, 4 736 fuori dominio, **una sola differenza**, 0 assenze, 0 discordanze copione/PG, 0 avvisi. La differenza è Infiacchito su un attacco accurato (rogue-06): per la decisione 1 del coordinatore vale la lettura del manuale, quindi è un **probabile difetto dell'app**; la scelta finale resta all'utente (sezione «Differenze fra oracolo e app»).

## Correttivo 1 (revisione Claude): rilievo → esito

| rilievo | esito | prova |
|---|---|---|
| M1, maschera delle abilità troppo larga (Assurance, Bardic Lore) | corretto | `maschera.test.ts › M1 …`: Assurance non maschera nulla, Bardic Lore solo la sua chiave, Skill Training solo l'abilità scelta, Additional Lore solo le Conoscenze. Visti rossi 10 test |
| B1, TS e Percezione mascherati da frasi che non danno competenza | corretto | `maschera.test.ts › B1 …`: Fascinating Performance, Group Coercion, Tame Animal, Battle Prayer non mascherano i TS; Weapon Proficiency non copre la Volontà |
| B2, predicati a riposo | corretto | `maschera.test.ts › B2 …`: `predicatoARiposo`; Spirit Warrior maschera il pugno, Poison Weapon e Stifle Flames no, Armored Stealth maschera Furtività |
| B3, un aumento di abilità oltre il limite del livello | corretto (cambio di requisito) | `calcola.test.ts › al 7° …`: l'aumento al 4° per maestro non vale (maestro dal 7°, leggendario dal 15°, PC Skill Increases). Prima il test voleva `training:stealth` 3, ora 2 |
| B4, avvisi e modalità severa | decisione mia | sotto, «Decisione B4» |
| B5, chiave assente dall'app contata come 0 | corretto (cambio di requisito) | `confronto.test.ts › una chiave assente dall’app è un’assenza …`: prima un'assenza era un uguale con 0, ora si conta a parte ed è un rosso nel severo |
| C1, guardia di cecità aggirabile | corretto | `cecita.test.ts › la guardia vede gli aggiramenti` (eval, Function, createRequire, module.require, letture con percorso letterale) |
| C2, armatura senza penalità | corretto | `calcola.test.ts › con un’armatura le abilità di For e Des e la Velocità non sono giudicate`: diventano fuori dominio |

Dopo `34b8977ac` la corsa 7 ha mostrato due errori miei, corretti in questo commit:
- **Dedizioni Bard, Druid e Magus.** Spegnere le frasi generiche quando le regole trattano le abilità smascherava l'abilità sostitutiva («you instead become trained in a skill of your choice»). Ne venivano differenze su rogue-10 (Arcana, Diplomazia dal 1° all'8°), rogue-14 (Acrobazia, Atletica dal 1° al 16°) e rogue-16 (Acrobazia dal 1° al 10°). Ora le frasi generiche si spengono solo con un ChoiceSet sulle abilità. Test: `maschera.test.ts › le dedizioni Bard, Druid e Magus mascherano tutte le abilità`, visto rosso.
- **Avenger Dedication** (rogue-05, rogue-06): l'app la salva con `grantedBy` (archetipo di classe), e l'adattatore la dava per «talento del copione non salvato». Ora il controllo copione → PG guarda tutti i talenti salvati. Test: `adattatore.test.ts › … grantedBy …`, visto rosso.

### Decisione B4

Le **discordanze** fanno fallire la modalità severa, gli **avvisi** no.
- Una discordanza vuol dire che copione e PG non coincidono: un'abilità del copione non salvata, un aumento salvato diverso, un copione interrotto, una condizione non accesa. In quel caso l'oracolo calcolerebbe da scelte che non sono quelle volute, e un «uguale» non proverebbe niente.
- Un avviso è un limite dichiarato dell'oracolo, per esempio un Colpo che non descrive. Le chiavi relative sono già mascherate o fuori dominio, quindi non producono falsi uguali.

## Correttivo 2 (revisione Codex sulla punta `1dca6b96d`, 19 rilievi): rilievo → esito

Tutti i test citati stanno in `src/certificazione/oracolo/` o `src/certificazione/confronto/`.

| rilievo | esito | prova |
|---|---|---|
| R1 (medio), il severo accetta copioni interrotti | già chiuso in `34b8977ac` per l'interruzione (discordanza); aggiunto il conteggio dei livelli | `confronto.test.ts › un copione che non salva tutti i 20 livelli è incompleto`, visto rosso. Nel test cert: meno di 20 salvataggi è una discordanza |
| R2 (medio), condizioni perse dal loader o mai accese | corretto | `confronto.test.ts › condizioni dell’app e dei JSON: biunivoche …`, visto rosso. Nel test cert ogni condizione deve risultare accesa, col valore 2, dopo `prepareCharacterUpdate` |
| R3 (medio), senza la riga del pugno sparisce anche l'atteso | già chiuso in `34b8977ac` (pugno sempre); aggiunte unicità e controprova con lista vuota | `adattatore.test.ts › il pugno c’è sempre, una sola volta`, visto rosso |
| R4 (medio), Vincolato dalla Maledizione con Oracle Dedication | corretto: non giudicata | `situazioni.test.ts › Vincolato dalla Maledizione con Oracle Dedication …`, visto rosso. Fonte: `curse-of-ancestral-meddling.json` (Maldestro pari al valore) |
| R5 (medio), Prono con Nimble Crawl leggendario | corretto | `situazioni.test.ts › Prone con Nimble Crawl …`, visto rosso: leggendario → niente Impreparato; maestro → −2; grado non giudicato → CA mascherata; Afferrato resta −2. Fonte: `nimble-crawl.json` |
| R6 (medio), aumenti oltre il limite | già chiuso in `34b8977ac` (B3) | aggiunto `calcola.test.ts › limiti degli aumenti di abilità alle soglie` (2°, 6°, 7°, 14°, 15°): verde sul codice di `34b8977ac`, prova che la correzione regge alle soglie |
| R7 (medio), CraftingAbility maschera tutto su Alchemist Dedication | corretto | `maschera.test.ts › Alchemist Dedication …`, visto rosso: PF, CA, TS e pugno non mascherati. Il riepilogo dice ora perché un talento maschera tutto (JSON assente, regola sconosciuta, GrantItem non risolto, testo) |
| R8 (medio), Assurance maschera tutte le abilità | già chiuso in `34b8977ac` (M1) | `maschera.test.ts › Assurance …`, anche con la scelta salvata: verde |
| R9, Viking Shieldbearer maschera le abilità | già chiuso in `34b8977ac` (M1, segnaposto sulle armi) | `maschera.test.ts › Viking Shieldbearer …`: verde |
| R10, la Velocità del Pet maschera quella del PG | corretto (cambio di requisito) | `maschera.test.ts › Pet …`, visto rosso; il test di `calcola.test.ts` voleva `['speed']`, ora `[]`. La Velocità si legge frase per frase e quella dell'animale non conta |
| R11, Velocità mascherata per tutte le condizioni | corretto | `confronto.test.ts › la Velocità mascherata maschera solo la variazione di Encumbered`, visto rosso |
| R12, aumento esplicito del copione sostituito dal salvataggio | corretto | `adattatore.test.ts › … l’atteso usa il copione`, visto rosso |
| R13, sei modificatori non confrontati | corretto | `confronto.test.ts › i sei modificatori …`, visto rosso; nel test cert `readSheet(c).mods` contro l'oracolo a ogni livello |
| R14, la guardia filtra le estensioni prima di controllarle | corretto | `cecita.test.ts › ogni voce della cartella è un .ts in cima …`, visto rosso: `.mts`, `.cts`, `.js`, `.d.ts` e sottocartelle sono fuori formato |
| R15, la guardia della radice non vede le letture vere | corretto | `cecita.test.ts`: node:fs e node:path solo in `datiGrezzi.ts` e nella guardia; in `datiGrezzi.ts` vietati `__dirname`, `__filename`, `import.meta` e un secondo `process.cwd()`. Visti rossi due test |
| R16, la sintesi non distingue 0 da chiave omessa | il codice era già giusto; test aggiunto | `situazioni.test.ts › ogni condizione restituisce tutte le chiavi richieste …`. Controprova a mutazione: togliendo gli esiti invarianti da `variazioni` solo questo test diventa rosso, gli altri 31 restano verdi (il rilievo era giusto sui test) |
| R17, un PG inesistente in `CERT_ORACOLO_PG` è ignorato | corretto | `confronto.test.ts › un PG richiesto che non esiste nel piano è nominato`, visto rosso; il test cert fallisce subito |
| R18, terminologia | corretto | Furto (non Latrocinio), Impreparato, Immobilizzato, Accecato, Prono, Vincolato dalla Maledizione, Intrattenere nelle frasi italiane di `condizioni.ts`, dei test e di questo report; nel report anche Infiacchito e Maldestro (`docs/GLOSSARIO-IT.md`). I nomi inglesi restano solo come rimando alla fonte, per esempio «Clumsy (p. 442)» |
| R19 (cosmetico), commento di Eclectic Skill | corretto | il commento non attribuisce più Des alla fixture: dice solo che For è 0 |

## Correttivo 3 (verifica 1 di Codex e del revisore Claude sulla punta `91f9f8eb0`): rilievo → esito

Tutti i test nuovi sono stati visti rossi alla prima corsa: 12 su 104, poi 104 verdi.

| rilievo | esito | prova |
|---|---|---|
| Codex R2 (medio), condizione verificata sul salvataggio e non sulle condizioni effettive | corretto | `confronto.test.ts › una condizione è accesa se sta fra le condizioni effettive …`, con il caso di Nascosto salvato e tolto dalla lista effettiva. Il test cert usa `getEffectiveConditions(preparato)`, come il banco (`strati/situazioni.ts`) |
| Codex R5 (medio), Nimble Crawl maschera il grado di Acrobazia e Prono non si giudica mai | corretto | La soglia «If you're a master in Acrobatics» non maschera più. `maschera.test.ts › R5 …`; dall'inizio alla fine `calcola.test.ts › Nimble Crawl dal calcolo alla condizione …`: al 15° (leggendario) la CA con Prono non cambia, al 14° (maestro) −2. Sul banco il ramo giudicato non gira: rogue-07 e rogue-15 hanno il grado di Acrobazia mascherato (CA con Prono mascherata), bard-12 ha la CA giudicata e uguale. È provato dal test sintetico |
| Codex R15, la guardia accetta letture costruite con join da cartelle relative | corretto | `cecita.test.ts › la guardia vede gli aggiramenti`. Ogni `join` o `resolve` di `datiGrezzi.ts` deve partire da RADICE o da una variabile costruita così, e ogni lettura deve prendere un percorso nominato. Il caso di Codex, `readFileSync(join('src', …))`, ora è una violazione |
| Codex R20 (medio), la seconda copia di Skill Training cancella la maschera della prima | corretto | `calcola.test.ts › due copie di Skill Training …`: le maschere delle copie si sommano |
| Codex R21, copie proprie in più accettate | corretto | `adattatore.test.ts › talenti del copione contro talenti salvati …`: due copie proprie contro una del copione sono una discordanza |
| Codex R22 (medio), Commander Dedication maschera tutto per le tattiche del solo Commander | corretto | `maschera.test.ts › R22 …`. Un `GrantItem` con predicato falso a riposo non arriva, e `class:X` si confronta con la classe del PG. Le tattiche si risolvono anche per `_id` fra le azioni. Con due tattiche scelte, un Ladro ha PF, CA, TS e pugno giudicati. Sul banco (corsa 10) Commander Dedication e Multitalented hanno come motivo solo `firstTactic` e `secondTactic` non risolti: le tattiche dalla terza in poi non mascherano più. Ma le prime due non arrivano all'oracolo come scelte per flag, quindi la dedizione resta mascherata (vedi «Seguiti») |
| Codex R23, flag con il trattino basso troncato | corretto | `adattatore.test.ts › le scelte arrivano all’oracolo per flag …`: `quah-bond_grantPick_0_0` → `grantPick_0`, e anche il flag nudo resta intero |
| Claude N1, un modificatore di abilità spegne gli addestramenti del testo (falso uguale) | corretto | `maschera.test.ts › N1 …`: Kitharodian Actor maschera Società e Theater Lore, Blackjacket maschera Intimidire. Ora spengono i nomi del testo solo le regole che cambiano i gradi (ChoiceSet sulle abilità, percorso `system.skills`) |
| Claude N2, le abilità dell'apparizione di Animist Dedication | corretto | `maschera.test.ts › N2 …`: «apparition skills» maschera tutte le abilità. Sul banco lo raggiungono rogue-07 e rogue-08, che hanno Animist Dedication concessa al 1° |
| Claude C1, tratti nudi del pugno | corretto | `maschera.test.ts › C1 …`: `unarmed`, `agile`, `finesse`, `nonlethal`, `melee` veri sulle regole dei Colpi, falsi altrove |
| Claude C2, Bardic Lore maschera tutte le Conoscenze | corretto | `maschera.test.ts › C2 …`: se le regole nominano già la Conoscenza, la frase «Lore skill» non maschera le altre |

**Diff delle maschere fra `a499946c6` e questa punta**, sui 466 talenti del piano: 33 cambiati.
- **26 smascherano la propria abilità.** Sono talenti di abilità che la nominano solo come soglia («If you're legendary in Intimidation, …»: Battle Cry, Rolling Landing, Environmental Guide, That's Not Natural, Break Curse, Backup Disguise e altri). Ho letto le frasi di grado di tutti e 26. Nessuno ha regole, salvo Battle Cry (due `Note`). Le frasi danno solo effetti d'azione, di durata o bonus di circostanza in una prova precisa: nessuna cambia un grado o un numero della scheda a riposo.
- **6 allargano la maschera (N1, N2), nel verso prudente:** Armored Stealth, Crystal Healing, Forager, Acrobatic Performer, You're Next, e Animist Dedication su tutte le abilità.
- **Bardic Lore** non maschera più le altre Conoscenze (C2).

**Controlli del correttivo 3:** `check:delegato` VERDE (`tsc -b` 0 errori, eslint 0 problemi). CI pubblica su `14c55215a`: VERDE, https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/50619253100 (il commit successivo tocca solo il report).

**Corsa 10 sui 28 PG (dopo il correttivo 3):**
- 134 196 giudicate (134 195 uguali), 20 784 mascherate, 4 736 fuori dominio;
- 1 differenza, la stessa (Infiacchito, rogue-06); 0 assenze, 0 discordanze, 0 avvisi; test verde.
- **Copertura:** le abilità giudicate scendono da 4 119 a 3 963 (gradi da 4 127 a 3 963). È l'effetto di N1 e N2: meglio non giudicato che un falso uguale.
- **Condizioni:** 2 CA con Prono sono mascherate, una su rogue-07 e una su rogue-15 (corse di controllo dei soli PG con Nimble Crawl). Tutti e due hanno Nimble Crawl e i gradi di abilità tutti mascherati da altri talenti (Animist Dedication su rogue-07): è il caso «grado non giudicato» di R5. bard-12, il terzo PG con Nimble Crawl, ha la CA con Prono giudicata e uguale all'app; non ho controllato se il suo ramo sia quello leggendario.
- **Mascheranti, corsa 9 contro corsa 10:**
  - crescono Animist Dedication (0 → 2 036, N2) e Multifarious Muse, Automatic Writing e Zoophonic Composition (attesi da N1, non controllati uno a uno);
  - cresce Multitalented (1 477 → 1 793): maschera già tutto prima e dopo, quindi la crescita non apre né chiude chiavi; non ho controllato da quali chiavi venga;
  - escono Bardic Lore (C2), Tattoo Artist ed Environmental Guide (soglie);
  - Quah Bond e Skill Training non cambiano: il nuovo `flagDi` (R23) non sposta le loro maschere sul banco.
- **Talenti che mascherano ancora tutto:** Cleric Dedication, Commander Dedication e Multitalented, tutti per `GrantItem` non risolti (vedi «Seguiti»).

## File e comportamento

Progetto: [docs/certificazione/oracolo.md](../certificazione/oracolo.md), aggiornato in §4, §5 e §6.

### Cartella cieca `src/certificazione/oracolo/`

Non importa nulla da fuori della cartella. La guardia è `cecita.test.ts`:
- legge l'albero sintattico di TypeScript di ogni file della cartella, senza filtro per estensione;
- prova 13 forme vietate sintetiche e gli aggiramenti (eval, Function, createRequire, module.require, letture con percorso letterale, seconda radice).

- `tipi.ts`: `Scelte` è l'ingresso, solo scelte del giocatore e nessun valore calcolato. `Esito` vale giudicata, mascherata o fuori dominio.
- `modificatori.ts`: cumulo dei bonus e delle penalità tipizzati (PC p. 400-401).
- `abilita.ts`: abilità e caratteristica (PC p. 233); le Conoscenze usano Int.
- `classi.ts`: tabelle di Ladro (PC p. 165-168) e Bardo (PC p. 95-100) scritte dal manuale, con sottoclassi, specializzazione con l'arma e dadi furtivi.
- `calcola.ts`:
  - modificatori dagli aumenti (PC p. 19);
  - gradi, con il limite degli aumenti di abilità (maestro dal 7°, leggendario dal 15°);
  - PF, CA, TS, Percezione, iniziativa, CD di classe e di incantesimo, abilità, Colpo col pugno;
  - talenti modellati;
  - con un'armatura, abilità di For e Des e Velocità fuori dominio;
  - maschera per gli altri talenti, con il perché di chi maschera tutto.
- `maschera.ts`: per un talento non modellato, le misure che può toccare, dalle `system.rules` grezze (scelte salvate risolte, predicati a riposo, concessioni ricorsive) e dalla descrizione frase per frase (oracolo.md §5).
- `condizioni.ts`, `situazioni.ts`, `profili.ts`: le 43 condizioni (PC p. 442-447), con i talenti che ne cambiano l'effetto (Oracle Dedication, Nimble Crawl), e la variazione attesa di ogni chiave della `misura()` del banco.
- `datiGrezzi.ts`: unico lettore di file, dei JSON di Foundry in `src/data/pf2e/`, in sola lettura.

### Lato app, `src/certificazione/confronto/`

- `adattatore.ts`: copione + PG → `Scelte` (oracolo.md §4).
  - Dal copione: sottoclasse, aumenti, abilità con nome, aumenti di abilità espliciti.
  - Dal PG, solo le scelte aperte; le scelte dei talenti per flag.
  - Le differenze fra copione e PG sono discordanze; i limiti dell'oracolo sono avvisi.
- `confronto.ts`: funzioni pure.
  - Confronto chiave per chiave, con le assenze e le chiavi fissate in valore assoluto.
  - Sei modificatori, livelli salvati, corrispondenza delle condizioni, Velocità delle condizioni, PG mancanti.
- `oracolo.cert.test.ts`: il confronto sui PG del banco, spento senza `CERT_ORACOLO=1` e fuori dal giro.
  - Modalità severa: fallisce su differenze, assenze e discordanze.
  - Controprova sul PG vero.

L'app non è toccata, e nemmeno il banco congelato, L12 e `cert-prova`.

## Copertura del confronto (corsa 9: 28 PG, livelli 1-20)

La tabella è della corsa 9, dopo il correttivo 2. Nella corsa 10, dopo il correttivo 3, cambiano solo le abilità (3 963 giudicate, 6 676 mascherate) e la CA con Prono (2 mascherate); il resto è uguale (sezione «Correttivo 3»).

Totale: 134 515 chiavi giudicate (134 514 uguali), 20 465 mascherate (12,8%), 4 736 fuori dominio. Prima del correttivo 1 (corsa 5, 24 PG): 104 424 giudicate e 22 204 mascherate.

| misura di base (28 PG × 20 livelli) | giudicate | mascherate | fuori dominio |
|---|---|---|---|
| sei modificatori (nuovo, R13) | 3 360 | 0 | 0 |
| PF massimi | 512 | 48 | 0 |
| CA | 512 | 48 | 0 |
| TS (tre) | 1 536 | 144 | 0 |
| Percezione | 496 | 64 | 0 |
| iniziativa | 496 | 64 | 0 |
| CD di classe | 282 | 278 | 0 |
| Velocità | 435 | 125 | 0 |
| dadi furtivi | 363 | 197 | 0 |
| attacco, danno, dadi del pugno | 466 ciascuno | 94 | 0 |
| penalità per attacchi multipli | 1 398 | 282 | 0 |
| abilità (valore) | 4 119 | 6 520 | 0 |
| abilità (grado) | 4 127 | 6 512 | 0 |
| gradi di competenza | 6 388 | 1 372 | 640 |
| attacco e CD degli incantesimi | 13 + 13 | 227 + 227 | 320 + 320 |
| trucchetti, Focus, slot, repertorio, lingue, sensi, Ingombro | 0 | — | — |

- **Abilità dopo M1:** giudicate 4 119 su 10 639 (38,7%). Nella corsa 5 erano 1 411 su 9 046 (15,6%). Mascherano ancora soprattutto i talenti che addestrano o usano un'abilità a scelta non salvata come scelta per flag, e le dedizioni: Cleric, Magus, Bard, Druid, Arcane Tattoos, Quah Bond, Rallying Anthem, Assured Knowledge, Clever Improviser, Consult the Spirits, Bardic Lore.
- **Variazioni delle condizioni:** tutte giudicate salvo la Velocità con base mascherata. Dopo R11 quelle mascherate sono 10 (solo Sovraccarico), contro le 559 della corsa 8. La magia del Ladro senza dedizione resta fuori dominio.
- **Talenti che mascherano tutto e perché:**
  - `cleric-dedication`: `GrantItem` della divinità non risolto;
  - `commander-dedication` e `multitalented`: `GrantItem` delle tattiche non risolti.

  Alchemist Dedication non maschera più tutto (R7): con `CraftingAbility` letta, maschera 864 chiavi invece di 1 478.
- **Controlli del banco:**
  - nessun copione interrotto o corto;
  - le 43 condizioni sono biunivoche con i JSON, e tutte risultano accese dopo `prepareCharacterUpdate`;
  - nessun avviso dell'adattatore.

## Differenze fra oracolo e app

1. **Infiacchito con un attacco accurato: probabile difetto dell'app.** Caso: rogue-06 (Avenger, al 20° For +5, Des +4), `condizione/enfeebled` (valore 2), chiave `attack:fist-0`. L'app dà −2, l'oracolo −1.
   - **Lettura A** (oracolo, dal testo del manuale):
     - Enfeebled (PC p. 443) dà una penalità di stato ai tiri e alle CD basati sulla Forza.
     - Finesse (PC p. 282) permette Des al posto di For nei tiri per colpire, e il pugno è accurato.
     - Con Infiacchito 2 l'attacco con For vale +3, quello con Des +4: il giocatore sceglie Des e perde 1.
     - Archives of Nethys (Traits.aspx?ID=602, Conditions.aspx?ID=71) riporta lo stesso testo, senza errata né FAQ. L'ordine fra scelta e penalità non è scritto, ma il testo implica che un tiro fatto con Des non è «basato sulla Forza».
   - **Lettura B** (app e Foundry): Foundry sceglie la caratteristica dal modificatore grezzo migliore, prima delle penalità, e applica Enfeebled al dominio `str-based` (`src/data/module/actor/helpers.ts`, righe 354-372, codice legacy in sola lettura). Risultato: For 5 − 2 = +3, cioè −2.
   - **Decisione 1 del coordinatore:** vale la lettura del manuale. Nell'oracolo resta la A e la differenza si dichiara come probabile difetto dell'app; la scelta finale resta all'utente. Il confronto resta spento nel giro.
   - **Portata:** nei 28 PG solo rogue-06 ha For > Des, quindi la differenza non può comparire altrove.
   - **Caso simmetrico:** Maldestro su un attacco accurato con Des > For entro il valore della condizione; nei 28 PG non si vede.

**Differenze nuove dopo la correzione della maschera (M1, B1, B2):** nessuna, nella corsa finale. Le chiavi in più giudicate sono tutte uguali all'app. Le abilità, per esempio, passano da 1 411 su 24 PG (corsa 5) a 4 119 su 28 PG (corsa 9).

Le sole differenze nuove uscite in mezzo erano errori miei, non dell'app, entrambi nella corsa 7:
- 115 sulle abilità di rogue-10, rogue-14 e rogue-16: le dedizioni Bard, Druid e Magus non mascheravano più l'abilità sostitutiva. La regola è il testo delle dedizioni: se l'abilità era già addestrata, se ne sceglie un'altra.
- 2 discordanze dell'Avenger, salvato con `grantedBy`.

Corretti tutti e due (correttivo 1, sopra). Le correzioni del correttivo 2 non hanno portato differenze nuove (corsa 9).

## Ambiguità di regola dichiarate

- **Maldestro (e Sovraccarico, che implica Maldestro 1) sul danno basato su Des.** Ambiguità aperta, segnalata dal coordinatore il 2026-12-20.
  - **Lettura A**, adottata: nessuna penalità al danno. Clumsy (PC p. 442) dice solo «Dexterity-based rolls and DCs», mentre Enfeebled (p. 443) nomina i tiri per i danni. Foundry e il banco fanno lo stesso.
  - **Lettura B:** il danno del Thief con Des (PC p. 166) sarebbe un tiro basato su Des e prenderebbe la penalità.
  - Nell'oracolo: `condizioni.ts`, Clumsy senza i danni; test `situazioni.test.ts › Clumsy 2: … non il danno`.
  - Esito: nessuna differenza, l'app segue la stessa lettura.

## Correzioni dell'oracolo e dell'adattatore dopo i confronti

- **Petrified (oracolo):** la CA diventa 9 (PC p. 445), giudicata in valore assoluto. L'app era giusta. Test: `situazioni.test.ts › Petrified …`.
- **Mastermind (adattatore):** la scelta sta in `mastermindSkill`, non in `classSkillChoice`. L'app era giusta. Test: `adattatore.test.ts › Mastermind …`.
- **Eclectic Skill (oracolo):** modellato (PC p. 103-104); vale il migliore con Untrained Improvisation. L'app era giusta. Test: `calcola.test.ts › Eclectic Skill …`.
- **Dedizioni Bard, Druid e Magus, Avenger Dedication:** vedi il correttivo 1. L'app era giusta.

## Checklist

1. Test rosso prima del fix: sì, elenco sotto. Fanno eccezione i test che provano rilievi già chiusi (R6, R8, R9), verdi sul codice di `34b8977ac`, e R16, dove il codice era giusto: il test nuovo è stato visto rosso con una mutazione temporanea del codice.
2. Stringhe in entrambe le lingue: n.a., nessun testo di interfaccia.
3. Nomi inglesi nell'interfaccia italiana: n.a.; nelle spiegazioni dell'oracolo i termini seguono il glossario (R18).
4. Slug e `_id`: l'adattatore risolve `featId` con `getFeatById`; il controllo copione → PG conta anche i talenti con `grantedBy`.
5. Livello: un talento sopra il livello è ignorato; gli aumenti di abilità rispettano il limite del livello; ogni livello dal 1° al 20° è salvato e confrontato.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a., l'oracolo non scrive sul PG.
8. Desktop e mobile: n.a., app non toccata.
9. Doppia applicazione: le condizioni implicate passano dal cumulo tipizzato; con Nimble Crawl cade solo l'Impreparato che viene da Prono.
10. Il report dice quello che fa il codice: conteggi dal JSON d'uscita della corsa 9.
11. Regola dal manuale: libro e pagina, o file JSON, in ogni `regola` e qui. Nel repo nessuna frase intera copiata.
12. Advisor: consultato alla fine di ogni correttivo (sezione «Advisor»).
13. Estensione ad altri oggetti: le regole della maschera valgono per tutti i talenti; gli esempi sono provati uno a uno in `maschera.test.ts` e `calcola.test.ts`.
14. Test di tutta l'area: tutti i test di `src/certificazione/oracolo` e `confronto`.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: le condizioni doppie e il pugno doppio sono discordanze.

## Test visti rossi prima del fix

Correttivo 1:
- `maschera.test.ts`: 10 test (M1, B1, B2), più quello delle dedizioni Bard, Druid e Magus;
- `calcola.test.ts › al 7° …` (B3) e `› con un’armatura …` (C2);
- `cecita.test.ts`: i due test degli aggiramenti (C1);
- `confronto.test.ts`: 3 test (B5, variazioni con assenze, famiglie);
- `adattatore.test.ts`: discordanze e Avenger con `grantedBy`.

Correttivo 3, 12 test rossi alla prima corsa, verdi dopo la correzione:
- `maschera.test.ts`: N1, N2, R5, C1, C2, R22;
- `calcola.test.ts`: R20, R5 dal calcolo alla condizione;
- `confronto.test.ts`: R2;
- `adattatore.test.ts`: R21 (nel test dei talenti), R23 (nel test dei flag);
- `cecita.test.ts`: R15 (nel test degli aggiramenti).

Correttivo 2, 18 test rossi alla prima corsa, verdi dopo la correzione:
- `confronto.test.ts`: R1, R2, R11, R13, R17;
- `adattatore.test.ts`: R3, R12;
- `situazioni.test.ts`: R4 e R5; R16 alla prima corsa era rosso per un mio errore nel test (`thief` non definito), poi l'ho visto rosso con la mutazione descritta in tabella;
- `maschera.test.ts`: R7, R10, `ignote`;
- `calcola.test.ts`: Pet (R10) e talento sconosciuto con `ignote`;
- `cecita.test.ts`: R14 e i due di R15.

## Comandi eseguiti

- `npx vitest run src/certificazione/oracolo src/certificazione/confronto --poolOptions.forks.maxForks=1`: 6 file, 104 test verdi dopo il correttivo 3 (95 dopo il correttivo 2).
- `npx eslint src/certificazione/oracolo src/certificazione/confronto`: pulito. `npx tsc --noEmit -p tsconfig.json`: nessun errore nei file della certificazione.
- Confronto in locale (`CERT_ORACOLO=1 CERT_ORACOLO_PG=… CERT_ORACOLO_USCITA=… npx vitest run --config vitest.cert.config.ts src/certificazione/confronto/oracolo.cert.test.ts --poolOptions.forks.maxForks=1`), 28 PG:
  - corsa 7 (dopo `34b8977ac`): 117 differenze (dedizioni e Infiacchito), 2 discordanze (Avenger);
  - corsa 8 (dopo le due correzioni): 1 differenza, 0 discordanze;
  - corsa 9 (dopo il correttivo 2): 1 differenza (Infiacchito), 0 assenze, 0 discordanze, 0 avvisi; test verde.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow "src/certificazione/oracolo/**,src/certificazione/confronto/**,docs/certificazione/oracolo.md,docs/report/atteso-calcolato.md"` su `a499946c6`: VERDE. Area, residui, `tsc -b` con 0 errori, eslint con 0 problemi su 19 file, test dei file cambiati verdi.
- R17 dal vivo: `CERT_ORACOLO=1 CERT_ORACOLO_PG=rogue-01,bard-99 …`. Fallisce subito con «CERT_ORACOLO_PG nomina PG che il piano non ha: bard-99», prima di confrontare rogue-01.
- Diff delle maschere fra `34b8977ac` e `a499946c6` sui 466 talenti del piano: 11 talenti cambiati.
  - Tre perdono `speed`, e la perdita è giusta. Pet: la Velocità è dell'animale. Aerobatics Mastery e Thorough Search: la sola frase sulla Velocità dice «non più della tua Velocità» o «un quarto della tua Velocità», non un aumento; la vecchia regola prendeva «increase» o «bonus» da un'altra frase.
  - Otto allargano la maschera, il verso prudente. Sono le dedizioni Bard, Magus, Necromancer, Wizard, poi Keen Follower, Cooperative Soul, Assured Knowledge e Bardic Lore, con le abilità sostitutive o le Conoscenze. È l'effetto della correzione delle dedizioni.
  - `CraftingEntry` non toglie chiavi a nessun talento del piano.
- CI ordinaria (`ATTENDI=1 bash scripts/ci-pubblica.sh origin/claude/atteso-calcolato-431e9e atteso-calcolato`) su `a499946c6`: VERDE, https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/50614447318. Il commit successivo tocca solo questo report.

## Da ricontrollare nel browser

Niente, perché l'app non è cambiata. Se la differenza 1 si giudica un errore dell'app, va vista nella riga del Colpo col pugno di un PG con For > Des e Infiacchito 2.

## Non verificato

- 29 PG su 57 non confrontati: rogue-17…37 e bard-13…20. Il confronto non è nel giro.
- Suite completa e `test:guardie`: in CI. `tsc -b` l'ha eseguito anche `check:delegato`, con 0 errori.
- R4 guarda lo slug `oracle-dedication` fra i talenti salvati in `feats[]`. Se l'app salvasse la dedizione concessa da Multitalented solo come scelta, senza una voce in `feats[]`, R4 non la vedrebbe. Non l'ho controllato: Multitalented oggi maschera comunque tutto, per il `GrantItem` non risolto.
- Abilità: il 62,7% resta mascherato nella corsa 10 (6 676 su 10 639), per i talenti con scelte di abilità non modellate e, dopo N1 e N2, per Animist Dedication e per gli addestramenti scritti nel testo. Una differenza su quelle chiavi non si vede.
- R4 e R5 sono provati dai test sintetici. Fra i 28 PG nessuno ha Oracle Dedication (dai talenti del piano). Hanno Nimble Crawl rogue-07, rogue-15 e bard-12: per i primi due la CA con Prono è mascherata, per bard-12 è giudicata e uguale.
- Colpi diversi dal pugno e CA con armatura: l'oracolo non li descrive; i PG del banco non hanno equipaggiamento.
- Talenti che cambiano l'effetto di una condizione: modellati solo Oracle Dedication e Nimble Crawl. Altri darebbero una differenza da giudicare; nei 28 PG non ne è comparsa nessuna.
- L'oracolo si fida del numero di scelte salvate (abilità iniziali, abilità da Int, talenti concessi): non giudica se l'app ne concede troppe o troppo poche, lo fa già il banco.
- Chiavi della #818 (`situationDeltas`): non coperte finché la #818 non è unita.

## Seguiti (casi che il banco di oggi non raggiunge o che restano mascherati)

- **Tattiche di Commander Dedication** (anche tramite Multitalented): nel banco le scelte delle tattiche non arrivano all'oracolo come scelte per flag (`firstTactic`, `secondTactic`), quindi la dedizione maschera ancora tutto. Bisogna capire dove l'app le salva (`commanderTactics.ts`) e passarle dall'adattatore. Fino ad allora: non giudicato.
- **Cleric Dedication:** la divinità concessa non si risolve (`{item|…deity}`) e maschera tutto. Stesso rimedio: passare la divinità salvata come scelta.
- **Kitharodian Actor e Blackjacket** (N1) non sono fra le dedizioni del banco: la correzione è provata solo dai test sintetici.
- **Altre soglie scritte senza «if»** («When you're legendary in …», «at master proficiency»): restano mascherate, nel verso prudente. Si possono restringere solo leggendole una a una.

## Decisioni richieste

1. Infiacchito con accurata: il coordinatore ha scelto la lettura del manuale (A, −1), quindi l'app ha un probabile difetto (−2). Resta all'utente la conferma finale. Con la B, l'oracolo calcolerebbe l'attacco con la caratteristica migliore prima delle penalità: una riga in `situazioni.ts`.
2. Maldestro e danno basato su Des: la lettura A resta provvisoria. Con la B cambiano una riga in `condizioni.ts` e il test di Clumsy.
3. Accendere il confronto nel giro, con un pacchetto in `matrice.mjs` ed eventualmente `CERT_ORACOLO_SEVERO`: consiglio prima un giro intero in CI sui 57 PG.
4. Usare le variazioni dell'oracolo per i `delta` dei `situationDeltas` della #818, dopo che sarà unita.

## Advisor

Consultato prima della prima consegna e dopo il commit `a499946c6`. Punti applicati:
- prima consegna: copertura per famiglia di misura, Petrified in valore assoluto, Infiacchito con accurata presentato con due letture;
- dopo `a499946c6`:
  - diff delle maschere contro `34b8977ac`, per controllare che la nuova regola della Velocità e `CraftingEntry` non nascondano un aumento vero (esito sopra);
  - push verificato;
  - prova dal vivo di R17;
  - report corretto: esito di `check:delegato`, `tsc -b`, questa sezione, il limite di R4 con Multitalented.
- dopo `14c55215a` (correttivo 3):
  - lette le frasi di grado di tutti e 26 i talenti smascherati dalla soglia;
  - individuati i PG con Nimble Crawl e lanciati da soli, per sapere quali CA con Prono sono mascherate;
  - confrontati i mascheranti fra le corse 9 e 10;
  - letti i motivi di Commander Dedication e Multitalented sul banco;
  - dichiarato che R5 e R22 sul banco non sono giudicati.

## Lezione nuova / Candidato strumento

- **Lezione:** la scelta di abilità del Mastermind sta in `Character.mastermindSkill`, non in `classSkillChoice`.
- **Lezione:** Avenger Dedication si salva con `grantedBy` (archetipo di classe): un controllo «talento del copione salvato» deve guardare anche i talenti concessi.
- **Lezione:** le regole `FlatModifier` con predicato non sono sempre situazionali (`proficiency:untrained` di Eclectic Skill è vero a riposo).
- **Candidato strumento:** il confronto con l'oracolo come pacchetto del giro (decisione 3).
