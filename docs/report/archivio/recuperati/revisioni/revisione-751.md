# Revisione PR #751: buff ai servitori (parte 1)

- Punta: 9a900448f, ramo `claude/feat-servitori-buff`.
- Diff: `origin/lavoro/migliorie-6...9a900448f`, 26 file, +1662 −46.
- Report del delegato: `docs/report/feat-servitori-buff.md`.
- Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

## Esito

**Approvabile dopo due correzioni piccole: 0 bloccanti, 0 alte, 0 medie, 2 basse, 1 cosmetica.**

## Rilievi

### B1 (bassa): un incantesimo «per i tuoi alleati nell'area» che non include chi lo lancia non arriva mai al servitore

- **Dove:** `src/utils/minionModifiers.ts`, `sharedWithMinions`. Il filtro tiene solo `entry.category === 'composition' || entry.includesSelf`, sia per le offerte di `getAllyOffers` sia per le carte proprie.
- **Scenario.**
  - Inno Valoroso (Valiant Anthem, `spell:valiant-anthem`, Shining Kingdoms): emanazione di 30 piedi, «Your allies in the area gain … a +1 status bonus to attack rolls». Il servitore è un alleato nell'area.
  - Il PG offre l'Inno agli alleati, e l'offerta compare in `getAllyOffers`. Il compagno però non riceve il +1 ai Colpi, mentre lo riceve con l'Inno Coraggioso, che è una composizione.
  - Gli altri due casi della stessa forma non cambiano i numeri del servitore: Chiamata alle Armi dà bonus all'iniziativa e PF temporanei, Diluvio dà resistenza.
- **Perché è bassa:** è un solo incantesimo, raro, e si può aggirare a mano con «+ Effetto», perché la libreria ha `spell-effect-valiant-anthem`.
- **Fix consigliato:** un campo sulla voce del catalogo, per esempio `reachesMinions: true` o `areaAllies: true`, messo sulle voci ad area «alleati nell'area» (per ora Inno Valoroso). Il filtro diventa `composition || includesSelf || areaAllies`.
  - Gli incantesimi a bersaglio (Resistere all'Energia, Protezione, Benedizione della Sfida) devono restare fuori: lì i bersagli li sceglie chi lancia.

### B2 (bassa): «Senza mente» invece del termine approvato «Privo di mente»

- **Dove:** `src/i18n/it.ts`, `minion.mindless`: «Senza mente: gli effetti mentali non si applicano».
- **Regola del glossario:** `docs/GLOSSARIO-IT.md` riga 372, «**Mindless** (tratto) = **Privo di mente**»; vale anche in `traitLabel.ts:119`.
- **Scenario:** un'evocazione priva di mente con un effetto mentale. Lo stesso statblock scrive il tratto «Privo di mente» e il riquadro sotto scrive «Senza mente».
- **Fix:** «Privo di mente: gli effetti mentali non si applicano». Il testo EN «Mindless: …» va bene. Ricetta 6 del report da aggiornare.

### C1 (cosmetica): l'aura di Athamaru Speranzoso non è segnata mentale

- **Dove:** `aura:heritage:hopeful-athamaru` in `allyBuffCatalog.ts` non ha `traits: ['mental']`. Il testo Foundry dice «this is an emotion and mental effect».
- **Effetto:** su un'evocazione priva di mente compare la carta con la spunta «+1 ai TS contro la paura» senza l'avviso. I numeri restano giusti, perché una creatura priva di mente è comunque immune alla paura.
- **Fix:** aggiungere `traits: ['mental']`.

## I punti chiesti

### 1. Regole

- **Tirapiedi come alleati e turno del padrone.** Player Core, «Minions»: «Your minion acts on your turn in combat». Sono creature amiche sotto il tuo controllo, quindi alleati per gli effetti «tu e i tuoi alleati».
  - Le durate legate al turno del padrone sono coerenti con questa regola. «Fino alla fine del prossimo turno del bersaglio» che segue il turno del padrone è una decisione dell'utente, applicata in `minionTurnEnd`.
- **Privi di mente e immunità ai mentali.** `getPetNature` legge `mindless` dai tratti dello statblock oppure `mental` dalle immunità. Gli effetti si bloccano per tratto.
  - Le 16 voci segnate `mental` le ho controllate tutte sul JSON:
    - incantesimi con tratto `mental`: Bless, Benediction, Courageous/Rallying Anthem, Song of Strength, Triple Time, Valiant Anthem, Call to Arms, Zealous Conviction;
    - talenti con tratto `mental`: Aura of Confidence, Enlightened Presence, Cavalier's Banner;
    - nella description: Commander's Banner («This effect has the aura, emotion, mental, and visual traits»), e quindi anche Glorious Banner, che lo potenzia; Marshal's aura («emotion, mental, and visual traits»);
    - oggetto con tratto `mental`: Standard of the Primeval Howl.
  - Per gli effetti messi a mano, i tratti si leggono dall'incantesimo o dal talento d'origine: Eroismo è `mental`, quindi su un privo di mente viene bloccato.
- **Linguistici solo con una lingua.** Nessuna voce del catalogo è `linguistic`; resta la lettura dai tratti dell'origine.
- **Le scelte del delegato sono corrette.**
  - **Famiglio.** Player Core, «Familiars → Communication»: «It doesn't understand or speak languages normally, but it can gain speech from a familiar ability». Quindi capisce solo con `fam_speech`, che è l'id del loader.
  - **Compagno animale:** nessuna lingua, non è privo di mente.
  - **Costrutto.** Guns & Gears (Remastered): «roughly as intelligent as a normal animal». Non è privo di mente: il talento a riga 1563 parla del costrutto che «would become confused». Una lingua l'ha solo con Miracle Gears («learns a language of your choice»).
  - **Evocazione:** capisce se lo statblock ha almeno una lingua. «Common (can't speak any language)» conta come capire, ed è giusto.
- **Eidolon e spirituali fuori:** in `PetsPanel` `nature` è `undefined` per l'eidolon; gli spirituali non sono `Pet` con carta.

### 2. Durate

`mapMinionStates` applica gli stessi passi del PG a una vista del servitore:

| Momento | PG (`turnEffects.ts`) | Servitore |
|---|---|---|
| Inizio turno | `markSeenTurn`, `tickActiveEffects`, … | `markSeenTurn` + `tickActiveEffects` (dentro `applyTurnStartEffects`) |
| Fine turno | `markSeenTurn`, `tickConditions`, `endActiveEffects`, … | gli stessi tre (in coda a `tickTurnEffects`) |
| Fine scontro | `endOneRoundActiveEffects` + `endEncounterEffects` | gli stessi (in `applyCombatResetEffects`) |
| Riposo lungo | `applyLongRestToConditions` + `endTimedEffectsOnRest` | condizioni in `RestModal` (moltiplicatore 1, giusto: quello del PG viene dai suoi talenti); effetti dentro `endTimedEffectsOnRest` |

- **Nessun conteggio doppio.**
  - Ogni passo è in un solo punto. `useTurnEffects` chiama ogni funzione una volta per turno, protetta da `claimTurnMark`.
  - La vista ha `minionStates: undefined`, quindi la ricorsione in `endTimedEffectsOnRest` si ferma al primo livello.
  - `RestModal` chiama `endTimedEffectsOnRest` una sola volta (riga 143).
  - Della vista si riscrivono solo `activeEffects` e `conditions`: buff, offerte e PF temporanei del PG non vengono toccati.
- **Pulizia.**
  - L'evocazione tolta o congedata col riposo si porta via il suo stato (`withoutSummonStates`); lo stesso vale per il pet cancellato (`removeMinionState`).
  - Uno stato rimasto orfano, per esempio di un compagno di classe tolto, è innocuo.

### 3. Numeri

- **I calcolatori non contengono già i bonus.** `petStats.ts`, `companionStats.ts` e `inventorConstruct.ts` non leggono `buffs`, `activeEffects` né `conditions`. Le viste si applicano solo nel lettore, quindi non c'è doppia applicazione.
- **Aura del PG e buff uguale.**
  - Se c'è una carta propria con lo stesso effetto, la carta condivisa salta (`ownEffects`). Lo stesso vale tra offerta e carta propria del PG (`offered`).
  - Una voce `rules` senza `def` potrebbe comparire due volte, ma i bonus tipizzati passano da `combineSelectedBuffs`, che tiene il migliore per tipo.
- **Statblock già modificato.**
  - Il +1 di stato dei resti intatti viene passato come `baked` a CA, TS, abilità, Colpi e attacco degli incantesimi, con `delta = combine(match+baked) − combine(baked)`. La Percezione non lo riceve, e i resti infatti non la toccano.
  - Gli altri modificatori dell'evocazione (Elemento Primordiale, Forma Pensiero) non sono bonus tipizzati.
- **Carta e tiro coincidono.**
  - Per compagno e costrutto, `PetAttackRolls` riceve l'attacco della vista.
  - Per l'evocazione, `GMMonsterStatBlock ownerRoll` legge lo statblock della vista.
- **Stampa e iniziativa** (`printCompanions.ts`, `InitiativeMinions`) mostrano ancora i numeri senza modificatori: è dichiarato per la PR 2, quindi non lo conto come rilievo. Va chiuso lì.
- **Decisione 4** (bardatura + bonus d'oggetto di un effetto): oggi è un caso teorico, perché nessun effetto «tu e i tuoi alleati» dà bonus d'oggetto alla CA. Si può correggere in seguito passando la bardatura come `baked` a `check('ac')`.

### 4. Salvataggio

- `sanitizeMinionStates` tiene solo id stringa, numeri finiti e spunte stringa. Toglie le voci vuote e il campo vuoto.
- `sanitizeActiveEffects` è estratta senza cambiare comportamento: confrontata riga per riga con il blocco tolto.
- **Dati vecchi:** il campo manca e resta assente.
- **Firestore:** nessun `undefined`, perché `withMinionState` costruisce solo i campi pieni e `firebaseSync` serializza in JSON. I documenti dei personaggi non hanno `hasOnly` in `firestore.rules`.
- **Nessun dato calcolato:** si salvano solo carte, condizioni e spunte.
- **Invariante di livello:** niente viene cancellato per livello. Le aure seguono il livello del padrone tramite `getAllyOffers`.

### 5. Il fix di Spaventato

- **Cosa cambia:** `tickConditions` ora confronta `getConditionSlug(c.id) === 'frightened'`. L'unico id mappato su `frightened` è `TBSHQspnbcqxsmjL`, quello di Foundry; il ripiego per nome dà lo stesso slug.
- **Altre condizioni:** non si spostano. Il ramo `duration` è invariato. Cambia solo il caso Spaventato con id dei dati, che prima non scendeva mai.
- **Niente doppia discesa:** `END_OF_TURN_DROP` di `gmCombatantConditions.ts` lavora solo sui combattenti del GM (`session.monsters[].conditions`), non sulle condizioni del PG.

### 6. Testi, telefono, pannello situazionale

- **IT/EN:** 16 chiavi `minion.*` in entrambi i dizionari. «Tirapiedi» non serve nei testi. Unica correzione: B2.
- **Telefono:** sotto i 768 px i tasti «+ Condizione», «+ Effetto», «−», «+» e «×» sono larghi e alti almeno 44 px, e la riga della spunta è alta 44 px (l'etichetta intera si tocca).
- **Il tasto Indietro sulle finestre sovrapposte:**
  - nel selettore delle condizioni ci sono due voci di storia (`MinionEffects` e `ConditionBrowser`): un Indietro chiude il selettore, e la seconda voce viene tolta da `release`;
  - nel selettore degli effetti ce n'è una sola;
  - il clic sullo sfondo si ferma nel contenuto della finestra sotto.
  - Resta da guardare nel browser la posizione della finestra annidata dentro la finestra dell'Inventore e del Ranger (ricetta 8).
- **Pannello situazionale:** nessuna riga nuova. Le spunte vivono solo sulla carta del servitore e cambiano davvero i suoi numeri.

## Non verificato

- Non ho lanciato test né suite e non ho aperto il browser.
- Le ricette 1-10 del report restano al QA, in particolare la 8 (finestre annidate a 375) e le 9-10 (turni con la sessione).
- AoN non consultata: per i punti di regola sono bastati i manuali .txt e le description del JSON, che coincidono.

---

## Ricontrollo mirato: #751 alla punta c7a8a6c5c e #752 alla punta 489d1e3ea

Ho letto i commit di correzione al netto delle unioni della base:
- fdd72ab8c: B1, B2 e C1 della #751;
- 519edbd18: B1 della #752;
- 0f0958ade: Giuramento del Difensore;
- c7a8a6c5c: test;
- 8d4f3ead3 e 489d1e3ea: stampa.

**Esito: entrambe approvabili dopo 1 bassa (B3, in comune, nel codice della #752).** 0 bloccanti, 0 alte, 0 medie. B1, B2 e C1 della #751 e B1 della #752 sono chiuse.

### 1. `areaAllies` (B1, B2, C1 della #751): chiuse
Le 9 voci sono state confrontate con le description:

| voce | testo | area |
|---|---|---|
| Inno Valoroso | «Your allies in the area» | emanazione di 30 ft |
| Chiamata alle Armi | «Each ally in the area» | emanazione di 20 ft |
| Scudi dello Spirito | «While one of your allies is in your champion's aura» | aura del campione |
| Scudi Frantumati | «You and allies in your kinetic aura» | aura cinetica |
| Accendere le Fiamme Interiori | «as do your allies while they're in your kinetic aura» | aura cinetica |
| Spettri nella Tempesta | «your allies while they're in your kinetic aura» | aura cinetica |
| Guardiani del Vetro Marino | «you and your allies within your kinetic aura» | aura cinetica |
| Resistenza del Frutteto | «You and your allies in your kinetic aura» | aura cinetica |
| Nimbo Termico | «You and allies in your kinetic aura» | aura cinetica |

Tutte e 9 sono emanazioni o aure centrate su chi le usa, quindi corrette.

**Nessuna voce dello stesso tipo manca.** Ho scansionato tutte le voci del catalogo che non sono aure né composizioni e non hanno `includesSelf`/`areaAllies`, cercando nei commenti «allies», «emanation», «aura», «burst», «creatures in». Restano solo:
- Sicurezza e Fresh Produce: l'alleato o la creatura si sceglie;
- Protezione: dal grado 3 gli alleati entro 3 m dal *bersaglio* scelto, non da chi lancia;
- Diluvio: «Creatures in the area», ma è uno scoppio di 30 ft piazzato fino a 120 ft (dati: `area: burst`, `range: 120 feet`);
- Difesa a Tappeto: la condizione è essere adiacenti alla fine del proprio turno.

Tenerle fuori è coerente con il criterio «area centrata su chi la usa».

Gli altri punti:
- `sharedWithMinions` accetta `areaAllies` sia per le offerte sia per la carta accesa sul PG: le posture si accendono dalla barra con lo stesso effetto di libreria.
- Il grado di una postura che scala con il livello prende `master.level` (`rankIsLevel`).
- B2: «Privo di mente» in `it.ts`.
- C1: `traits: ['mental']` sull'Athamaru Speranzoso.

### 2. Resistenze, debolezze, immunità (B1 della #752): chiusa
- `defensesOf` legge le regole Resistance, Weakness e Immunity delle carte. Usa le scelte (`ruleTypes`, come il PG) e il livello del servitore per le formule.
- Una carta bloccata (privo di mente, lingua) non dà nulla.
- `highestDefenses` tiene la più alta per tipo.
- **Debolezze:** vale la stessa regola, ed è giusta. Player Core: «If you have more than one weakness that would apply to the same instance of damage, use only the highest applicable weakness value». Non si sommano, come sul PG.
- **Immunità:** la chiave è il tipo, quindi niente doppioni tra carte. Contro le proprie, `mergeDefenses` scarta quella data se il servitore ha già lo stesso tipo (0 ≥ 0).
- **Resistenze proprie:**
  - compagno ed eidolon: `combat.resistances`, «fire 5»;
  - famiglio: le sue abilità, con il qualificatore che le tiene distinte;
  - costrutto: `constructStats.resistances`;
  - evocazione: lo statblock, tramite `mergeStatblockDefenses`.
  - Su tutte vince la propria se è più alta o uguale.
- **Nessun doppio conteggio:**
  - la carta dice cosa dà (`cardDefenseLines`), la riga delle statistiche dice il totale unito;
  - le resistenze solo contro certe fonti (`custom`, `situational`) restano fuori dal totale;
  - una regola con una condizione che le scelte non decidono resta testo.
- Stampa: compagno, famiglio e costrutto usano le stesse fusioni della scheda. Dopo 489d1e3ea la riga del costrutto ha la stessa forma della sua. Le evocazioni passano da `statblockView`.

### 3. Giuramento del Difensore: corretto
- Dati: il talento è «Allies in your champion's aura, not including you, get resistance 2 to damage dealt by creatures with the chosen trait», che sale di 1 ogni 5 livelli dopo il 2°. L'effetto ha due regole `custom`: la base (`not self:effect:champions-resistance`) e quella della reazione.
- Sul servitore le spunte `self:effect:` valgono spente: resta la base. A livello 12: 2 + floor(10/5) = 4, come nel test.
- Essendo `custom` sta solo sulla carta, non nella riga delle resistenze. È giusto: vale solo contro le creature del tratto giurato.

### B3 (bassa, latente): sulle evocazioni le resistenze e immunità di più parole non si uniscono
- **Dove:** `minionDefenses.ts`, `mergeStatblockDefenses` / `parseOwnResistance`.
- **Causa:** lo statblock scrive i tipi con gli spazi (`foundryCreatureToGMMonster.ts:39`, `words()`: «all damage», «death effects», «cold iron»). Le regole delle carte li danno con il trattino (`ruleTypes`: `all-damage`, `death-effects`). Il confronto `o.type === entry.type` fallisce.
- **Scenario:** un'evocazione incorporea con «all damage 5 (except force…)» riceve da una carta una resistenza a tutti i danni di valore 3. La riga dello statblock diventa «all damage 5 (except …), all-damage 3»: due voci per lo stesso tipo, la più bassa non scartata e lo slug con il trattino a vista. Lo stesso succede con un'immunità di più parole che la creatura ha già. Le carte che danno questi tipi sono rare.
- **Fix consigliato:**
  - in `parseOwnResistance` (o nel confronto di `mergeDefenses`) normalizzare il tipo con `toLowerCase().replace(/[\s_]+/g, '-')`;
  - in `mergeStatblockDefenses` scrivere il tipo dato con gli spazi (`type.replace(/-/g, ' ')`), come il resto dello statblock;
  - test: «all damage 5» più `all-damage` 3 dà una voce sola, «all damage 5».

### Fuori da queste PR (preesistente)
Le 14 immunità proprie del costrutto (`inventorConstruct.ts:378`: sanguinamento, effetti di morte, veleno…) non compaiono né nella finestra dell'Inventore né in stampa, e `mergeDefenses([], …)` non le conosce. Un'immunità data da una carta che il costrutto ha già compare come se fosse nuova. Non è un doppione visibile, ma la lista è incompleta.

### Non verificato
Nessun test lanciato, niente browser: la CI la fa girare il coordinatore.
