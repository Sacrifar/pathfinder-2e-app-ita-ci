# L-K16-3b: gradi di successo su abilità, percezione e attacchi (analisi, sola lettura)

Data 2026-11-17. Base: `lavoro/k16-seguiti` (caa32a042). Nessun file di codice toccato. Scansione dei JSON grezzi `src/data/pf2e` con uno script in scratchpad (esclusi bestiari e avventure). Frasi controllate sulle `description` per i casi singolari (Savage Critical, Ageless Patience, Silvertongue Mutagen, Path to Perfection).

## 1. Quante sono e di che tipo

**Due conteggi che non coincidono, e va bene così.** L'audit (`audit-out/rule-coverage.json`) dice 259 occorrenze, di cui **106 non coperte** nelle sorgenti lette dai lettori generici (Atletica 24, qualsiasi prova 23, Acrobazia 14, Sopravvivenza 6, Diplomazia 5, Percezione 4, Artigianato 4, `strike-attack-roll` 4, Prestazione 3, `attack-roll` 3, Religione 3, Lore 2, + coda). La mia scansione dei JSON grezzi (senza `boons-and-curses` e `campaign-effects`) trova **160 regole non-TS** perché conta anche le varianti di grado degli oggetti (Silvertongue Mutagen ×4 gradi × 4 abilità) e le regole di effetti/incantesimi. Uso i 160 per la forma, i 106 restano il numero di chiusura dell'audit.

### Per gruppo di selettore (160)

| Gruppo | N | Selettori Foundry | Esempi (talento · aggiustamento) |
|---|---:|---|---|
| Abilità specifica | 95 | `athletics` 24, `acrobatics` 18, `diplomacy` 11, `performance` 10, `intimidation` 7, `survival` 6, `deception` 6, `crafting` 5, `religion` 4, `medicine` 2, `stealth` 1, `thievery` 1 | Sure Feet (Salire, successo → un grado meglio), Practiced Brawn (Spingere), Marine Marauder Dedication (Nuotare, successo → critico), Flexible Form / Slither (Strizzarsi), Forager (Sopravvivere, FC/F → S), Silvertongue Mutagen (FC → F su 4 abilità sociali), Sneak Adept (Furtività: F → S) |
| `skill-check` (ogni abilità) | 36 | `skill-check` | Aid (Proud Mentor, Practiced Guidance, Reliable Squire, Cooperative Soul), Recall Knowledge (Just the Facts, Tap the Past, Assured Identification), Learn a Spell (Magical Shorthand), Escape (Unfettered Halfling, Musetouched) |
| Lore | 4 | `lore-skill-check`, `legal-lore`, `games-lore` | Unmistakable Lore (Recall Knowledge, FC → F), Experienced Professional (Earn Income) |
| Percezione | 6 | `perception` | Disillusionment (Disbelieve), Ilverani Purist / The Inquisitor (Sense Motive), Ageless Patience, **Deafened** (qualsiasi esito → FC, solo se uditivo) |
| Attacchi | 12 | `strike-attack-roll` 6, `attack` 3, `attack-roll` 3 | Savage Critical, Piercing Critical, Keen Flair (19 naturale: successo → critico), Branched Tree of Pain, Final Shot, Desperate Swing (SC → un grado peggio); `attack`/`attack-roll` sono le regole di Aid e Escape fatte con un attacco |
| Altro | 7 | `{item\|…rulesSelections…}` (Path to Perfection ×3 del Monaco: è un **TS scelto**, perso da L-K16-3a; Pocket Library: abilità scelta), `all` (Warren Navigator), `pd-recovery-check`, `dying-recovery-check` | |

### Per tipo di predicato (cosa deve confermare il giocatore)

- **Azione (`action:shove`, `action:climb`, `action:balance`, `action:recall-knowledge`…)**: ~117 su 160. È il caso dominante: la condizione è «sto facendo quest'azione». L'app non ha pulsanti per azione di abilità (nessuna «Spingere» che tiri Atletica): il tiro parte dalla riga dell'abilità. La conferma è quindi la spunta (come i FlatModifier `action:climb` di oggi), non un contesto che l'app conosce.
- **Senza predicato: 22** (18 su abilità specifica: Silvertongue Mutagen, Discord Fulu, Orchestral Brooch, Uplifting Overture… tutte da effetti della libreria; più 3 Path to Perfection e Desperate Swing). Oggi non sono nemmeno elencate: `situationalEffects.ts` r.412 scarta le regole con `predicate === undefined`, e r.455 scarta quelle il cui predicato risulta già vero dai fatti della scheda (`outcome === 'pass'`, nessun toggle). Per i FlatModifier va bene (sono nei totali sempre accesi); per un AdjustDegreeOfSuccess significa **regola persa in silenzio**, non solo «promemoria».
- **Bersaglio/terreno/ambiente/livello/rango/oggetto**: `target:trait:fiend`, `terrain:forest`, `self:level > target:level`, `skill:diplomacy:rank >= 3`, `item:group:firearm`. Restano «Solo se:» sulla spunta (come ora per i FlatModifier); alcune (`rank`, `self:level`) si possono valutare dai fatti.
- **Sul d20 (6 regole)**: `check:roll:total:natural:19` (Savage Critical, Piercing Critical, Keen Flair, Branched Tree of Pain), `check:total:natural:1` + `check:total:delta >= -9` (Ageless Patience ×2), `check:outcome:success`. Qui la condizione si valuta **sul tiro**, non la conferma il giocatore: serve un'estensione di `adjustDegree`.

## 2. Dove parte il tiro oggi e cosa manca

Il meccanismo di L-K16-3a: `applyArmedModifiers(...)` restituisce `used`; il sito di tiro costruisce `buildSaveRollDegree(character, save, used)` e lo passa a `rollDice(..., { saveRoll })`; la finestra dadi (`GlobalDiceDisplay.tsx` r.661) monta `SaveRollOutcome` (campo CD digitato, `key={roll.id}`, stato locale) che chiama `resolveDegree`. La spunta nasce in `listOptionalRollModifiers` (`situationalEffects.ts` r.670) solo se `isSaveDegreeEffect` (tutti i selettori sono salvezze) e porta `degreeRule`.

| Tiro | Sito (file · funzione) | Selettore passato a `applyArmedModifiers` | CD/difesa già nota? | Cosa serve |
|---|---|---|---|---|
| Abilità, desktop | `components/desktop/CombatColumn.tsx` `handleSkillRoll` (r.157) | `skill-<slug>` (Lore: `skill-<x>-lore`) | no (la CD la dice il DM) | `buildCheckRollDegree(used)` + opzione `degreeRoll` in `rollDice` |
| Abilità e Percezione, mobile | `components/mobile/MobileCharacterSheet.tsx` `roll` (r.205), unico per TS/abilità/Percezione; ha già il ramo `selector === 'fortitude'…` | `skill-<slug>`, `perception` | no | stesso ramo, un'altra condizione |
| Percezione, desktop | `CombatColumn.tsx` `handlePerceptionRoll` (r.118) | `perception` | no | come sopra |
| Attacco con arma | `components/common/GlobalDiceDisplay.tsx` `handleWeaponAttackRoll` (r.467); le spunte stanno nella scheda arma e nella finestra (`OptionalModifierTicks` con `weaponData.optionalModifiers`, id con scope `weapon:<key>|…` da `weaponOptionalModifiers.ts`) | `attack` / `ranged-attack` | no: **nessuna CA del bersaglio** nell'app (grep `targetAc`: nulla) | campo «CA» (stessa meccanica del campo CD) |
| Attacco di incantesimo / impulso | `handleSpellAttackRoll` r.542, `handleImpulseAttackRoll` r.513 | `spell-attack`, `impulse-attack` | no | **nessuna regola AdjustDegreeOfSuccess li riguarda**: fuori lotto |
| Iniziativa con abilità | `useInitiativeRoll` (selettori `initiative` + `skill-x`) | | nessuna CD | **da escludere** (vedi rischi) |

Mappa selettori Foundry → selettori del tiro (esiste già in `recalcModifiers.ts`, `mapEquipmentSelector`): `athletics` → `skill-athletics`, `skill-check` → `skill-*` (`selectorMatches`), `lore-skill-check` / `*-lore` → `skill-*-lore`, `perception`/`perception-check` → `perception`, `attack`/`attack-roll` → `attack`, `strike-attack-roll` → `strike-attack` (risponde a `attack` e `ranged-attack`, non a incantesimi), `ranged-*` → `ranged-attack`. Non mappati (restano promemoria): `all`, `check`, `pd-recovery-check`, `dying-recovery-check`, selettori da scelta (`{item|…}`).

**Riuso di 3a, punto per punto.**
1. Spunta sul tiro: `isSaveDegreeEffect` diventa «ha un selettore mappabile a un tiro con CD» (funzione che restituisce i selettori di tiro per salvezza, abilità, Percezione, attacco). Resta un `OptionalRollModifier` con `degreeRule` + `degreeNote(It)`. Le regole che oggi finiscono in `unresolved` (promemoria) passano da sole ai tick (stessa riga r.462), e il filtro `situationalUnresolved` le toglie dalla lista.
2. Tiro: `saveRoll: SaveRollDegree` (`{ save, rules }`) si generalizza. Proposta: nuovo campo `degreeRoll?: { rules; dcLabel: 'dc' | 'ac' }` in `DiceRoll`/`useDiceRoller.tsx`/`types/dice.ts`, `SaveRollOutcome` → `RollOutcome` che accetta l'uno o l'altro; `saveRoll` resta com'è (nessun rinomino dei 17 file). Un `buildCheckRollDegree(used)` in un file nuovo accanto a `saveRollDegree.ts`.
3. Campo e vincoli identici a 3a: vuoto di default, stato nel componente con `key={roll.id}`, niente localStorage, senza CD nessun esito, un solo aggiustamento (ordine Foundry), d20 naturale prima della regola.
4. Il campo si chiama «CD» per abilità e Percezione, «CA» per gli attacchi (chiavi i18n `dice.attackAc` nuove, en+it).

## 3. Sottolotti proposti (in ordine)

### L-K16-3b-1: abilità e Percezione con CD digitata (infrastruttura generica)
Punti: (1) mappa selettori + `isSaveDegreeEffect` generalizzato in `situationalEffects.ts` (tick per abilità/Percezione/Lore); (2) `degreeRoll` in `types/dice.ts` + `useDiceRoller.tsx` + `RollOutcome` (campo CD) + `buildCheckRollDegree`; (3) collegamento ai tre siti (`CombatColumn.handleSkillRoll`, `handlePerceptionRoll`, `MobileCharacterSheet.roll`) escludendo l'iniziativa.
File probabili: `utils/situationalEffects.ts`, nuovo `utils/checkRollDegree.ts`, `types/dice.ts`, `hooks/useDiceRoller.tsx`, `components/common/SaveRollOutcome.tsx` (→ `RollOutcome.tsx`), `GlobalDiceDisplay.tsx` (una riga), `CombatColumn.tsx`, `MobileCharacterSheet.tsx`, `i18n/en.ts`+`it.ts`, `audit/ruleCoverage.ts` (rilevatore: abilità/Percezione non più `reminder-only`).
Prova attesa: personaggio con Sure Feet (Atletica, `action:climb`, successo → un grado meglio): tick «Sure Feet» armato su Atletica, tiro totale 18 contro CD 18 → «Successo critico (Sure Feet)»; senza spunta «Successo»; la stessa spunta non compare su Acrobazia né sulla scheda di un'altra abilità; un totale d20+mod = CD−1 con spunta → «Fallimento» (la regola non lo tocca). Abilità `skill-check` (Just the Facts, qualsiasi → un grado meglio) compare su ogni abilità. Test mobile: `roll('skill-athletics', …)` passa `degreeRoll`. Tiro d'iniziativa con Atletica non consuma il tick.
Rischio: **medio**. Il pannello situazionale e le righe di spunta si allungano (Atletica ha fino a 24 regole possibili, ma per personaggio ne ha poche); `modifierAppliesToRoll` con selettori `initiative`+`skill-x` consumerebbe la spunta senza CD (si risolve con `excludeSelectors: ['initiative']` come Deafened, già nel codice); 17 file importano `saveRoll`: non rinominarlo.

### L-K16-3b-2: regole senza predicato o già vere dai fatti (applicate da sole)
Punti: (1) in `collectSituationalEffects` (r.412 e r.455) lasciare passare le `AdjustDegreeOfSuccess` senza predicato di una **fonte attiva** (effetto della libreria acceso, equipaggiamento in uso) e quelle il cui predicato è già `pass`, producendo regole **statiche** (come `staticSaveDegreeRules`), non spunte: l'effetto acceso dal giocatore è già la conferma; (2) generalizzare `buildCheckRollDegree` per aggiungerle in cima; (3) Desperate Swing e Path to Perfection (TS scelto, sblocca anche il 3a: selettore da `rulesSelections`).
File probabili: `utils/situationalEffects.ts`, `utils/checkRollDegree.ts`, `utils/saveRollDegree.ts` (Path to Perfection), test dei due.
Prova attesa: effetto «Silvertongue Mutagen (Lesser)» acceso, Diplomazia, totale = CD−10 (fallimento critico) → «Fallimento (Silvertongue Mutagen)» senza spuntare nulla; stessa regola spenta → «Fallimento critico»; Orchestral Brooch (successo → un grado meglio) su Prestazione; Monaco con Path to Perfection scelto Tempra, L7: Tempra successo → critico, Riflessi no.
Rischio: **medio-alto**: toccare i `return` iniziali può far comparire, o raddoppiare, voci di altri FlatModifier/DamageDice. Limitare la deroga a `rule.key === 'AdjustDegreeOfSuccess'` e coprire con un test «nessuna variazione sulle altre regole» (snapshot di `collectSituationalEffects` su 3 personaggi di prova). Decisione di design da confermare: queste regole auto-applicate vanno contro la regola «mai sempre attivi» solo in apparenza (l'effetto è acceso dal giocatore); se si preferisce, si tengono come spunta (più rumore, nessuna deroga).

### L-K16-3b-3: attacchi con la CA digitata
Punti: (1) i tick di grado per `attack` / `strike-attack-roll` entrano nei modificatori della scheda arma (serve `weaponPredicate: e.predicate` nel push del tick: oggi `filterConditionsForWeapon` lo ignora senza; verificare che l'atomo `item:proficiency:rank:N` e `item:group:firearm` siano valutati dal filtro arma); (2) `handleWeaponAttackRoll` costruisce `degreeRoll` con etichetta CA (colpisce se ≥ CA, critico a +10, 20/1 naturale); (3) sostituire il promemoria testuale di Savage Critical (`fighterStrikeModifiers.ts` r.128, `degreeNote` con selettore `attack`) con la regola reale, senza doppione.
File probabili: `utils/situationalEffects.ts`, `utils/weaponOptionalModifiers.ts`, `utils/fighterStrikeModifiers.ts`, `GlobalDiceDisplay.tsx`, `RollOutcome.tsx`, i18n, test.
Prova attesa: Final Shot su una pistola (firearm): tick presente sulla pistola, assente su una spada; attacco totale = CA con tick → «Successo critico (Final Shot)»; Desperate Swing (effetto acceso): attacco che sarebbe critico → «Successo (Desperate Swing)». Guerriero con Savage Critical: una sola voce sulla scheda arma (non due).
Rischio: **medio**. Nessuna CA nell'app: il campo è nuovo; il flusso delle spunte per arma ha già molte parti (class features per arma); l'attacco con MAP porta già il suo totale, quindi l'esito usa il totale col MAP. Verificare a mano che il campo CA non copra i pulsanti danno nella finestra (misure CSS: l'area `.save-outcome*` in `components.css`).

### L-K16-3b-4: condizioni sul d20 (19 naturale, 1 naturale, delta, esito)
Punti: (1) `DegreeAdjustmentRule.when?: { natural?: number; outcome?: DegreeKey; deltaGte?: number }` valutato in `adjustDegree` (con `natural` e `total − dc` già disponibili in `resolveDegree`), e parser degli atomi `check:roll:total:natural:N`, `check:total:natural:N`, `check:total:delta`, `check:outcome:X`; (2) togliere quegli atomi dal «Solo se:» della spunta (sono valutati dal tiro, non confermati); (3) regole: Savage Critical, Piercing Critical, Keen Flair, Branched Tree of Pain (attacchi), Ageless Patience (abilità e Percezione).
File probabili: `utils/degreeOfSuccess.ts`, `utils/situationalEffects.ts`, `utils/checkRollDegree.ts`, test.
Prova attesa (`degreeOfSuccess.test.ts`): regola `{ success → critical }` con `when.natural = 19`: d20 = 19, totale 21 contro CD 20 (successo) → critico; d20 = 18 con lo stesso totale → successo; d20 = 19 e fallimento → resta fallimento. Ageless Patience (testo: «don't automatically reduce your degree of success on a natural 1 (you get a critical failure only if your result is 10 lower than the DC)»): d20 = 1, totale = CD−3 → fallimento (il 1 naturale porta a FC, la regola «un grado migliore» lo riporta a F); d20 = 1, totale = CD+2 → successo (non declassato); d20 = 1, totale = CD−12 (delta < −9) → fallimento critico, regola non applicata.
Rischio: **medio**: la semantica degli atomi `check:*` è di Foundry (il testo di Ageless Patience conferma la lettura); sono 6 regole in tutto. Se il budget stringe si lascia per ultimo senza danni.

### L-K16-3b-5 (opzionale): residui e chiusura
Punti: (1) `Deafened` (qualsiasi esito → FC sulle prove di Percezione uditive; condizione non fatta di regole attive, va nel tick a mano di `getDeafenedRollModifiers` accanto al −2); (2) `check`/`all` (Warren Navigator, due regole di Grandmother Spider: qualsiasi tiro) come selettore «ogni tiro d20 con CD»; (3) aggiornare `docs/report/copertura-regole.md`, chiudere il rilevatore `ruleCoverage.ts` (sono `ignored` solo `pd-recovery-check`/`dying-recovery-check` con motivo scritto) e i documenti.
Prova attesa: Assordato + Percezione uditiva con spunta → FC; audit `AdjustDegreeOfSuccess` non coperte: 106 → 0–3 con motivo per le rimaste.
Rischio: **basso**.

## 4. Decisioni di design emerse (da riportare al coordinatore)
1. **Auto-applicare o spuntare** le regole da effetti accesi senza predicato (3b-2). Raccomandazione: auto-applicare (l'effetto acceso nella libreria è la conferma; una spunta in più per ogni tiro di Diplomazia con Silvertongue sarebbe solo rumore). Alternativa: spunta.
2. **Un solo aggiustamento per tiro** resta come in 3a (Foundry); con le abilità capiterà più spesso di avere due regole (es. Sure Feet + Spelunker su Salire, entrambe «successo → un grado meglio»): effetto di un solo passo, già testato.
3. **Nome del campo**: «CD» per abilità/Percezione, «CA» per attacchi (italiano: Classe Armatura/CA). Nuove chiavi `dice.attackAc`.
4. **Fuori lotto, da dichiarare**: attacchi di incantesimo/impulso (nessuna regola), tiri di recupero (`pd-recovery-check`, `dying-recovery-check`: hanno una CD nota dall'app ma sono 2 regole), tiri dei mostri/GM.

## 5. Da ricontrollare nel browser dopo ciascun lotto
3b-1: riga Atletica con un personaggio con Sure Feet (desktop 1440 e mobile 375, campo CD non sfora); spunta nel pannello situazionale; iniziativa con Atletica non perde la spunta. 3b-3: finestra dadi di un attacco, campo CA e pulsanti danno. 3b-2/3b-4: un solo percorso di verifica ciascuno con personaggio seminato.

## 6. Non verificato
Nulla eseguito oltre alle letture (nessun test lanciato). I numeri per predicato vengono dal mio script di classificazione (euristica sugli atomi), non dal rilevatore dell'app; le frasi complete delle `description` sono state rilette solo per i casi citati. Il comportamento reale dei filtri arma sugli atomi `item:proficiency:rank:N` e `item:group:*` va verificato in 3b-3.

Lezione nuova: nessuna.
