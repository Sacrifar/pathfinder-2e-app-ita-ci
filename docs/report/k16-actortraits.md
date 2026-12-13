# L-K16-2: tratti dell'attore (`ActorTraits`) nei fatti `self:trait:*`

Branch `claude/k16-actortraits` (base `origin/lavoro/k16-fix`). Esito: punti 0-3 fatti, nessun browser.

## Punto 0: campione e quante regole servono davvero

Le 36 occorrenze non coperte erano tutte reali: `buildSheetFacts` leggeva `self:trait:<x>` solo dai tratti dell'ascendenza, quindi nessun tratto concesso da una regola `ActorTraits` finiva nei predicati. Sono 24 talenti (Waterweave Tripkee, le Dedizioni mostruose, Fey Influence, Home in the Deep, Lich, Verdant Metamorphosis, Elemental Apotheosis, Bloodline Mutation, Icy Apotheosis, You Can't Kill an Idea) e 12 patrimoni.

I lettori di `self:trait:<x>` nei dati sono pochi: fuori da `holy`/`unholy` (Campione, 41 regole) leggono quei tratti solo ~12 oggetti/effetti (la maggior parte non raggiungibili, vedi sotto), e nessuna immunità/resistenza/debolezza di talento ne dipende. Dove i tratti concessi cambiano davvero un numero:

- **Axe of the Dwarven Lords** (oggetto, raggiungibile): `orc` (Dromaar) → Drained/Enfeebled 4 (condizioni «in memoria»); `dwarf` → vista nel buio superiore.
- **Aquatic Combat** (`amphibious`/`aquatic`: niente -2 agli attacchi taglienti/contundenti sott'acqua) e **Demortification Oil** (`undead` senza `incorporeal`: +1 CA oggetto): NON sono nella libreria effetti (`effect-library.json`), quindi oggi non raggiungibili dall'app.
- Effetti da bestiario non in libreria (Resonance, Static Field, Exalt the Little Ones, Nocturnal Charm…): idem.

Quindi utile ma piccolo: oggi un solo oggetto (Axe of the Dwarven Lords) ne cambia un numero; il valore sta nel rendere corretti i predicati per quando gli effetti entreranno in libreria (candidati: Aquatic Combat e Demortification Oil).

## Punto 1: implementazione

- `src/utils/actorTraits.ts` (nuovo, foglia): `resolveActorTraits(base, regole)` = tratti dell'ascendenza + `add` − `remove`. Regole: `remove` vince su qualunque `add` (anche di un'altra regola, in qualunque ordine); un riferimento a una scelta non fatta (`{item|flags.system.rulesSelections.traitOne}`) o vuoto non dà nulla; valori con `{...}` irrisolti ignorati.
- `src/utils/activeRules.ts`: `applyActorTraitRules` in `buildSheetFacts` (dopo i `RollOption`) prende `getActiveRules(character, ['ActorTraits'])` e tiene le regole il cui predicato è `pass` sui fatti già costruiti (un livello, senza ricorsione). `getActiveRules` esclude già i talenti sopra il livello (invariante builder: scendendo di livello i tratti spariscono, risalendo tornano). Le regole `ActorTraits` non si confermano a mano (aggiunta a `applyManualConfirmations`: altrimenti `buildSheetFacts` → `getActiveRules` → `buildSheetFacts` ricorrerebbe all'infinito).
- Fonti coperte: talenti attivi, patrimonio, sfondo, effetti attivi della libreria (Aura of Corruption…), oggetti indossati/investiti/impugnati. **Non** coperti: i privilegi di classe (Deity (Champion)/(Cleric): santificazione) e i privilegi d'ascendenza non difensivi (`ANCESTRY_FEATURE_RULE_KEYS`).
- **Santificazione**: `getChampionActorTraits` resta com'è (elenco nella scheda del Campione). Nella prima consegna `holy`/`unholy` non erano nei fatti; ora lo sono (L-K16-2b, vedi sotto). `celestial`/`fiend` del Campione (liv. 18) restano solo nell'elenco.
- `characterRecalculator.ts` **non toccato**.

Test (`src/utils/actorTraits.test.ts`, scritti prima, 11 verdi):
- Ghost Dedication → `undead`/`ghost`/`incorporeal`/`spirit` veri; senza il talento falsi; i tratti dell'ascendenza (`human`, `humanoid`) restano.
- Livello: talento di livello 4 con PG di livello 3 → falso; livello 4 → vero.
- `remove`: Verdant Metamorphosis (druido 14) → `plant` vero, `humanoid` falso anche se l'umano lo dà, `human` resta; a livello 13 il contrario.
- Aiuvarin → `elf` vero, senza il patrimonio falso.
- Bloodline Mutation senza il beneficio scelto → `amphibious` non vero (predicato non soddisfatto).
- Predicato di Demortification Oil (`self:trait:undead` e non `incorporeal`): Lich pass, Ghost fail, senza talenti fail.
- Unit di `resolveActorTraits`: add+remove, remove vince in entrambi gli ordini, scelta risolta/mancante/vuota/irrisolta, campi vuoti.

Frasi della description implementate:
- Home in the Deep: «Increase your swim Speed by 15 feet; you also gain the amphibious trait.»
- Icy Apotheosis: «You are immune to cold damage and gain the cold trait.» (il tratto; l'immunità è già altrove)
- Ghost Dedication: «You gain the ghost, spirit, and undead traits […] You also gain the incorporeal trait.»
- Aiuvarin: «You gain the elf trait, the aiuvarin trait, and low-light vision.» (qui solo `elf`, dalla regola ActorTraits; `aiuvarin` non è in `rules`)

Nota: `aiuvarin` come tratto non è concesso da nessuna `ActorTraits` (solo testo): invariato, nessun predicato lo legge.

## Revisione (R1-R3) e L-K16-2b

- **R1 prestazioni**: `buildSheetFacts` fa un solo `getActiveRules(character, ['RollOption','ActorTraits'])`, diviso per chiave tra `applyActorTraitRules` e `applyRollOptionRules` (che ora riceve le regole).
- **R2 ordine**: i tratti si applicano PRIMA dei `RollOption`, così un `RollOption` con predicato `self:trait:<x>` li vede. Limite documentato: un predicato `ActorTraits` che dipende da un `RollOption` non è deciso (un livello, nessuna ricorsione). Test con un talento finto (spy su `getFeatById`): `RollOption` con `self:trait:undead` spento senza il talento, acceso con Ghost Dedication.
- **R3 test**: Bloodline Mutation senza beneficio → `toBe('fail')`; talento salvato come slug; oggetto Faith Tattoo investito/non investito/scelta holy-unholy-none/nessuna scelta; regola confermata a mano (`rule:` in `activeToggles`) senza ricorsione. **Effetto della libreria**: nessun effetto della libreria ha una regola `ActorTraits` (verificato), quindi il test blocca solo questo fatto (se ne arrivano, va aggiunto un test) e il rilevatore K16 non marca più `effects` come coperto (ora `feats`/`heritages`/`equipment`).
- **Faith Tattoo**: la scelta dell'oggetto (`ChoiceSet` con `rollOption: faith-tattoo`) diventa un roll option per le regole dello stesso oggetto (`itemChoiceRollOptions`): predicato `{not:"faith-tattoo:none"}` → vero con holy/unholy, falso con none o senza scelta.
- **L-K16-2b santificazione**: Campione e Chierico hanno `holy`/`unholy` nei fatti `self:trait:*` dalla stessa sorgente di `getStrikeTraits` (`getChampionSanctificationTrait`, divinità `must`, oppure `can` con scelta in `character.sanctification`): nessun doppione (insieme di tratti). Aggiunto anche il roll option `sanctification:<holy|unholy|none>` dalla divinità, così Mortal Herald Dedication (`sanctification:holy` → tratto holy) funziona. Un Mago con la stessa divinità non ha il tratto (la regola Foundry è nei privilegi Deity (Champion)/(Cleric)). Test: Campione holy → `self:trait:holy` vero, `unholy` falso, `{nor:[holy,unholy]}` falso; unholy → l'opposto; senza divinità/`none` → entrambi falsi e `nor` vero; divinità `can` con/senza scelta; Chierico sì, Mago no; Mortal Herald.
  - Frasi delle description: Chaplain's Cudgel «It transforms into your deity's favored weapon, as the Shifting rune…» (la regola `AdjustStrike` aggiunge `holy`/`unholy` ai tratti con `self:trait:holy|unholy`); Chalice of Justice «If you're unholy, you're Drained 2 while holding a chalice of justice»; Relentless Reaction «It gains the relentless reaction benefit listed in your cause below your champion's reaction».
  - **Cosa si applica davvero**: il predicato `self:trait:holy|unholy` ora è deciso dal foglio. Ma `AdjustStrike` (Chaplain's Cudgel) e le `GrantItem` di condizioni «in memoria» (Chalice of Justice, Soulfeeding Mask, Unholy Plate: Drained/Enfeebled) NON hanno ancora un lettore generico (K16: `AdjustStrike` letta solo per il Monaco, `GrantItem` condizioni non lette), e `ItemAlteration` di Relentless Reaction idem: il tratto è nei fatti, l'effetto finale resta ai lotti K16 di quei tipi. Bracers of Devotion è un effetto non in libreria.
  - Nota: `getStrikeTraits` (tratto sulle armi dei Strike) usa la santificazione di chiunque abbia una divinità; qui il tratto del personaggio è limitato a Campione/Chierico (più i talenti che lo concedono).

## Punto 2: tratti a schermo

Non aggiunti. La scheda non ha un elenco dei tratti del personaggio (solo la scheda del Campione mostra i suoi `actorTraits` in `ChampionModal`); i browser di ascendenze/patrimoni mostrano i tratti della voce, non del PG. Un elenco nuovo sarebbe una UI nuova fuori dal perimetro (file non assegnati).

## Punto 3: audit

`ruleCoverage.ts`: forma `ActorTraits` → `null` per categorie `feats`/`heritages`/`effects`. `ruleCoverage.json` e `docs/report/copertura-regole.md` aggiornati (ActorTraits 36 → 0 non coperte; totale 1.331 → 1.295 nel JSON, 1.282 nella stima del report). `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts` verde (13 test).

## Verifiche

`npx tsc -b` pulito; eslint sui file toccati pulito; test: actorTraits (11), activeRules, equipmentPredicates, damageDiceRollOptions, featPlanCache, importCycles, championBlessings, auraSelfEffects, effectActivation, situational*: 93 verdi. Suite completa non lanciata (la fa il coordinatore).

## Da ricontrollare nel browser

Nessuna voce obbligatoria: il cambio non ha UI. Controllo a vista possibile: PG con patrimonio Dromaar che indossa la Axe of the Dwarven Lords → compaiono Drained ed Enfeebled 4 come da regola (1440 e 375 px).
