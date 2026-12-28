# Analisi: forme di battaglia in una tab a sé della scheda

Autore: sessione di analisi (sola lettura), 2026-11-16. Per Coord-B. Nessun file del repo modificato. Dati letti da `src/data/pf2e/` (pf2e 8.6.1) e da `docs/audit/copertura-effetti/REPORT.md` (solo su `origin/lavoro/seguiti-fase6`, letto con `git show`). Manuali: `PF 2e - Player Core.txt` (colonne interlacciate: le righe citate sono del .txt).

## 0. Sintesi (10 righe)

1. Esistono 74 effetti Foundry con regola `BattleForm` (67 `spell-effects`, 5 `feat-effects`, 2 `campaign-effects`), 105 regole `BattleForm` in tutto; 63 effetti hanno `brackets` per rango. Quasi tutto il numero che serve (CA, bonus attacco/danno, PF temporanei, Atletica, Velocità, sensi, taglia, resistenze) è già **strutturato** nel JSON: la tab si può costruire quasi solo da dati, non da testo.
2. Oggi l'app NON calcola nulla della forma: `druidWildShape` traccia solo famiglia/durata/bonus dei talenti (`druidWildShape.ts`, `getWildShapeACBonus` ritorna 0 di proposito) e `manualBattleForm` serve solo ad azzerare penalità/riduzione di velocità dell'armatura (`inventorArmor.ts`).
3. I dati delle forme **non sono nel bundle**: `scripts/generate-pf2e-data.mjs:78-92` impacchetta solo gli effetti elencati in `src/data/effect-library.json`, e quella libreria esclude per criterio TempHP/Strike/ItemAlteration (`effectLibrary.ts` r. 8-9; `activeEffects.test.ts` pretende che ogni voce cambi la scheda). Serve una lista separata (`battle-form-library.json`) e un estensione del generatore.
4. Raccomando stato dedicato `Character.battleForm` (non `activeEffects`), una funzione pura `computeBattleFormView(character)` che restituisce le statistiche della forma SENZA toccare il PG, e la tab come sola vista + comandi (attiva/scegli variante/rango/termina) + tiri col roller.
5. Il Cineticista e il Barbaro **non** hanno forme di battaglia nei dati: l'unico riferimento del Cineticista è «Impulses» (essere polimorfi in una battle form vieta gli impulsi, come gli incantesimi). Le fonti vere sono incantesimi (27), Druido Untamed Form, Mago (Form Retention), Stregone (Greater Physical Evolution), pochi talenti e oggetti.
6. 6 lotti piccoli proposti (sez. 5), nessuno >3 punti; 9 decisioni aperte con raccomandazione.

## 1. Fonti

### 1.1 Incantesimi con tratto polymorph + testo «battle form» (27 nei dati)

Remaster (Player Core / PC2 / Impossible Magic / War of Immortals / Dark Archive R.): Pest Form (r1), Animal Form (r2), Insect Form (r3), Aerial Form (r4), Dinosaur Form (r4), Fey Form (r4), Elemental Form (r5), Plant Form (r5), Aberrant Form (r5), Dragon Form (r6), Sacred Form (r6, PC2), Daemon/Demon/Devil Form (r6), Angel Form (r7), Cosmic Form (r7), Monstrosity Form (r8), Element Embodied (r10), Nature Incarnate (r10), Primal Herd (r10, PC2), Avatar (r10), Devouring Dark Form (r1, War of Immortals), The Everfull Moon (r2).
Legacy (pre-Remaster): Ooze Form (r3, Secrets of Magic), Elephant Form (r4, #177), Familiar Form (r4), Apex Companion (r10, #150).

Varianti per spell effect (una voce JSON per variante): Animal Form 13 (Ape, Bear, Bull, Canine, Cat, Crab, Crocodile, Deer, Frog, Orca, Seal, Shark, Snake), Insect Form 6, Dinosaur Form 6 (Ankylosaurus, Brontosaurus, Deinonychus, Stegosaurus, Triceratops, Tyrannosaurus), Element Embodied 6 (aria, terra, fuoco, metallo, acqua, legno), Demon Form 5, Devil Form 4, Aerial Form 4 (pipistrello, uccello, pterosauro, vespa), Angel Form 3, Daemon Form 3, Plant Form 3 (Arboreal, Flytrap, Shambler), Monstrosity Form 2 (+ Kaiju L20), tutte le altre 1.
**Senza effetto Foundry (nessuna statistica strutturata):** Avatar, Familiar Form, Apex Companion, The Everfull Moon. Per queste resta solo l'interruttore manuale (o testo).

I valori per rango stanno nei `brackets` (`start` = rango dell'incantesimo): es. Animal Form brackets 2,3,4,5; Dragon Form 6 e 8; Pest Form 4 (fly 20).

### 1.2 Talenti / privilegi

- **Druido, Untamed Form** (talento di ordine, `feats/class/druid/level-1/untamed-form.json`; incantesimo focus `spells/focus/untamed-form.json`): famiglie di forme aggiunte da talenti (`WILD_SHAPE_FORMS` in `druidWildShape.ts`: Pest, Animal, Insect, Aerial, Dinosaur, Elemental, Plant, Dragon, Monstrosity; Humanoid NON è battle form). Si lancia «da una versione dell'incantesimo potenziata al rango di Untamed Form» (rango = ceil(livello/2), `getUntamedFormRank`). Pest 10 min, le altre 1 min. Se il PG usa il proprio bonus di attacco invece di quello della forma: **+2 status all'attacco** (regola dell'incantesimo; l'effetto `spell-effect-untamed-form.json` ha `FlatModifier` +2 con predicato `battle-form:own-attack-modifier`, non su Pest Form). Talenti correlati già in parte gestiti: Ferocious/Soaring Shape (+1 status Atletica/Acrobazia), Elemental/Plant/Dragon Shape (resistenze 5), Form Control, Perfect Form Control.
- **Mago, Form Retention** (L8): prepari la forma in uno slot +2 e dura 10 min (nessun beneficio di potenziamento). **Stregone, Greater Physical Evolution** (L12): una volta al giorno lanci una forma comune come incantesimo firma. Entrambi solo condizioni di lancio/durata.
- Talenti con effetto `BattleForm`: Rat Form (PC2 L9: «effetti di Pest Form ma forma di ratto Tiny», nessun effetto proprio), Worm Form (#194), Spirit Guide Form (L14, Gatewalkers), A Little Bird Told Me… (blog), Rampaging Form + variante Frozen Winds Kitsune (Ancestry Guide, L17), campagna: Boar Form, Tiger Form (#167). Altri talenti che citano «battle form» solo nel testo: Animal Shape, Skeletal Transformation, Malleable Form, Form Up!, Transcend the Azimuth, Heart of the Kaiju (nessuna regola `BattleForm`).
- **Cineticista**: nessuna battle form. «Impulses» dice solo che essere polimorfi in battle form blocca gli impulsi come gli incantesimi. **Barbaro**: nessun risultato nei dati (nessun privilegio/talento con «battle form»). Il brief li citava: non sono fonti, ma conviene che la tab mostri l'avviso «impulsi bloccati» per il Cineticista in forma.
- **Oggetti** con tratto polymorph e battle form: Wand of Hybrid Form (rango 2-9, 8 oggetti), Bloodhammer Reserve (3 gradi), Apricot of Bestial Might; solo testo, senza regola `BattleForm` strutturata (da trattare come fonte manuale o lanciare l'incantesimo sottostante).

### 1.3 Quali sono Remaster

74 effetti: Remaster = tutti i `spell-effects` Player Core/PC2/Impossible Magic/War of Immortals/Dark Archive R.; `pre-remaster`: Ooze Form, Elephant Form, Boar/Tiger Form (campagna), Rampaging Form, Worm Form. Raccomando di includerli comunque (decisione 9.1).

## 2. Modello dati Foundry `BattleForm`

Schema (`src/data/module/rules/rule-element/battle-form/rule-element.ts`, codice legacy da non importare, solo da leggere):

```
{ key:'BattleForm', brackets:[{start:<rango>, value:{...override...}}], overrides:{
    armorClass:{ modifier:'16 + @actor.level', ignoreCheckPenalty, ignoreSpeedReduction, ownIfHigher? },
    tempHP, size, traits[], senses{slug:{acuity,range}}, speeds{land,swim,climb,fly,burrow},
    skills{athletics|acrobatics|stealth:{modifier, ownIfHigher}}, strikes{slug:{ability,baseType,category,damage{dice,die,damageType,modifier},traits,modifier,range,label,predicate,ownIfHigher}},
    resistances[], weaknesses[], immunities[] }, hasHands, canCast, ownUnarmed, predicate }
```
I `brackets[].value` si fondono (deep merge) sugli override per il rango >= `start` (`findLast`). Formule: solo `@actor.level` (CA) e `@item.level` (altrove); nessun altro simbolo nei 74 effetti. Chiavi viste nei dati (conteggi su 105 regole): `strikes` 103, `speeds` 104, `senses` 105, `traits` 96, `armorClass` 58, `size` 58, `tempHP` 42, `skills` 44, `resistances` 40, `weaknesses` 36, `immunities` 10; `hasHands:true` su 37 regole, `canCast` 1 volta, `ownUnarmed` mai. Skill toccate: athletics 36, acrobatics 10, stealth 2. Velocità: land 98, fly 29, swim 23, climb 15, burrow 5. Sensi: darkvision, low-light, scent (acuity+range), tremorsense, motion-sense, echolocation.

Regole accanto a `BattleForm` nello stesso effetto (da gestire a parte): `ChoiceSet` 15 (variante: tipo di danno del Drago, Demon/Devil/Angel/…), `Note` 22, `FlatModifier` 14, `DamageDice` 57 (danni extra tipici: veleno, fuoco persistente), `Resistance` 5, `BaseSpeed` 3, `GrantItem` 9, `ItemAlteration` 3, `DamageAlteration` 2, `Aura` 8 (Element Embodied), `AdjustStrike` 2, `RollOption` 4, `CreatureSize` 1, `AdjustModifier` 1, `Strike` 1. 42 regole BattleForm hanno un `predicate` legato alle scelte (es. `dragon-form:*`): serve `evaluateSheetPredicate` di `activeRules.ts:691`.

### Cosa viene sostituito / mantenuto (semantica Foundry, coerente col testo di Player Core)

| Voce | Comportamento |
|---|---|
| CA | **Sostituita**: `16 + livello` ecc. Restano solo bonus status/circostanza e penalità (`#filterModifier`: tipo ability/item/proficiency scartati). Ignora penalità armatura e riduzione Velocità (già implementato). `ownIfHigher` sulla CA esiste ma nei dati non è mai usato (0/105). |
| Attacchi | Solo gli Strike della forma (unarmed, magici). **Usa il tuo se più alto**: `ownIfHigher` vale per default; se il modificatore della forma è >= al tuo unarmed vale quello della forma, altrimenti il tuo e scatta `battle-form:own-attack-modifier` (da cui +2 status di Untamed Form). Danno: dadi della forma + bonus danno della forma + solo bonus status/circostanza; scartati bonus numerici non status/circostanza, modificatore di caratteristica e dadi extra (rune ecc.), tranne quelli marcati `battle-form`. |
| Atletica/Acrobazia/Furtività | Modificatore della forma, ma **usa il tuo se più alto** (`ownIfHigher` default true); eccezione: Pest Form Atletica −4 con `ownIfHigher:false` (si applica sempre). |
| PF temporanei | `TempHP` impostato UNA volta all'attivazione, non si sommano (vince il più alto). Già modellato in `effectActivation.ts` (`effectTempHp`, `activateEffect` → `hitPoints.temporary`). Uscendo restano finché li spendi. |
| Velocità | `land` sostituita; fly/swim/climb/burrow aggiunte o sostituite; i modificatori sono filtrati come la CA. |
| Sensi | Aggiunti (forzati). |
| Taglia/tratti | `size` sostituita; `traits` aggiunti (animal, dragon…) + tratto polymorph/battle-form per i predicati. Se la taglia aumenta serve spazio, altrimenti l'effetto fallisce. |
| Resistenze/debolezze/immunità | Aggiunte (le debolezze con `override`). |
| **Resta del PG** | PF massimi/correnti, tiri salvezza, Percezione (per sé), competenze, CD degli incantesimi (ma non si lanciano), lingue (non si parla). Iniziativa viene ricalcolata sulle abilità/Percezione. Non si perde l'equipaggiamento: gli oggetti sono «assorbiti», le abilità costanti funzionano, ma non si possono attivare oggetti. |
| Mani | Senza `hasHands` niente azioni manipolare che richiedono mani; con `hasHands` (37/105: Elemental Form, Sacred Form, Dragon Form, Angel/Demon/Devil…) si possono usare. Il Foundry ricalcola le «mani libere». |

### Regole Player Core (parafrasi; il testo stampato è in due colonne, citare per righe del .txt)

- Polymorph, battle form (`PF 2e - Player Core.txt` r. 23088-23106, indice «polymorph (trait) 301»): le statistiche speciali della forma si possono modificare solo con bonus di circostanza, bonus di status e penalità; salvo diversa indicazione la forma impedisce di lanciare incantesimi, parlare e usare la maggior parte delle azioni manipolare che richiedono mani; l'equipaggiamento è assorbito (restano le abilità costanti, non si attivano oggetti); se la taglia cresce serve spazio. Un bersaglio non può essere sotto più di un effetto polymorph: il secondo prova a contrastare il primo. Gli Strike concessi da un effetto polymorph sono magici.
- Animal Form r. 24151-24160 e Pest Form (testo e valori per rango): AC = 16 + livello (r2); 5 PF temp; attacco +9 e danno +1 («usa il tuo se più alto»); Athletics +9; potenziato (3°/4°/5°) cambiano AC, PF temp, bonus.
- Untamed Form (focus, r. 29470-29490): la forma si ottiene «come l'incantesimo potenziato al rango di Untamed Form»; +2 status all'attacco quando si usa il proprio bonus.
- Form Retention (r. 15708-15712), Greater Physical Evolution (PC2 r. 9471), Rat Form (PC2 r. 2030), Sacred Form (PC2 r. 15164-15172: ha mani, può usare manipolare), Primal Herd (PC2 r. 15096).

## 3. Attivazione, durata, fine forma, stato

Oggi:
- Druido: `DruidModal.tsx` (tab «Forma», r. 349-380) → `activateWildShape/deactivateWildShape` (`druidWildShape.ts:132/156`) scrivono `Character.druidWildShape` (`character.ts:1676`) + buff/resistenze dei talenti (source `druid:wildshape`); la durata scala a fine turno in `turnEffects.ts:91 tickWildShape` (rounds, 1 min = 10).
- Altre fonti: `Character.manualBattleForm` (`character.ts:1856`, `setManualBattleForm` in `inventorArmor.ts:60`), riga nel pannello situazionale (`SituationalEffectsPanel.tsx:104,236`) visibile solo con `hasBattleFormSource` (`inventorArmor.ts:98`); `getEffectiveArmorPenalties` (`inventorArmor.ts:~137`) azzera penalità/Velocità/rumorosa quando `isInBattleForm`. Le righe (B373) dicono che è già sul pannello e non sulla tab.
- Libreria effetti (`effectLibrary.ts`, `ActiveEffect` `character.ts:569`: `rank`, `choices`, `roundsRemaining`; `activateEffect` in `effectActivation.ts`) ha già rango/ChoiceSet/TempHP/durata, **ma** non include Strike/TempHP per criterio e il bundle contiene solo le voci della libreria.
- Interazioni: `recalculateCharacter` non sa nulla di battle form (nessun `BattleForm` in `activeRules.ts`/utils). Una forma attiva non deve sovrascrivere nulla: coerente con la decisione utente. Incantesimi/impulsi bloccati, forma Umanoide (Anthropomorphic Shape) NON è battle form.

Stato proposto (D1 sotto): `Character.battleForm?: { formId: string /* Foundry _id dell'effetto-variante */; rank: number; choices?: Record<string,string>; source: 'spell' | 'untamed-form' | 'feat' | 'item'; startedAt?: string; roundsRemaining?: number /* -1 = senza scadenza */ }`. `druidWildShape` resta come è (famiglia/talenti/durata del Druido); la tab Druido lo incrocia con `battleForm`.

## 4. Proposta della tab «Forma» (desktop e mobile)

**Visibilità**: la tab compare se `isInBattleForm(character)` oppure `hasBattleFormSource(character)` (riuso di `inventorArmor.ts`) oppure `druidWildShape.isActive`. (Come Impulsi/Compagni in `CharacterTabs.tsx`: aggiungere `'form'` a `TabId`, `hasForm` ai props; in `DesktopCharacterLayout.tsx` blocco `activeTab === 'form'`.) Mobile: aggiungere `'form'` a `tabs` di `MobileCharacterSheet.tsx:46` con filtro come `spells/pets` (r. 79) e pannello via `panels`.

**Contenuto** (in ordine):
1. Intestazione: nome forma + variante + rango, tratti (animal, dragon…), taglia, durata rimasta (rounds → min), pulsanti «Termina forma» (dismiss) e «Cambia».
2. Selettore (solo se nessuna forma attiva): famiglia → variante → rango (per Druido: rango fisso = Untamed rank, solo famiglie sbloccate da `getAvailableWildShapeForms`; per altri: ranghi >= rango dell'incantesimo noto/preparato) → eventuali `ChoiceSet` (tipo di drago ecc.).
3. Riquadro statistiche della forma, tutte calcolate, mai scritte sul PG: **CA** (`formula + livello`, + bonus status/circostanza del PG), **PF temporanei concessi** (valore e stato attuale `hitPoints.temporary`), Velocità (tutte), sensi, taglia/portata, **resistenze/debolezze/immunità**, **Atletica/Acrobazia/Furtività** (forma vs tuo, mostra il maggiore con etichetta di origine), tiri ammessi, avvisi (mani sì/no, niente incantesimi, impulsi bloccati per Cineticista, niente oggetti attivabili, serve spazio).
4. **Attacchi**: per ogni Strike: bonus di attacco totale = max(forma, tuo unarmed [+2 status Untamed se vale il tuo]), dado di danno + bonus danno, tipo, tratti (agile, reach-N, deadly…), pulsanti «Attacco» e «Danno» col roller `useDiceRoller().rollDice(formula, label, {labelParts})` (stesso uso di `CombatColumn.tsx:104,121`; i tiri 3D). Danni extra (DamageDice veleno/fuoco persistente) come seconda riga con tiro, o testo se condizionali.
5. Note/testo italiano completo dell'incantesimo (riuso descrizione + `useLocalizedDescription`).

**Da dove arrivano i campi** (esistente → nuovo):
- Formula CA, brackets, speeds, strikes: JSON dell'effetto → nuovo `src/data/battleForms.ts` (loader `getBattleForms()`, `getBattleFormById`) + nuovo `battle-form-library.json` e ramo del generatore.
- Valutazione formule: `formulaEvaluator.ts` (`@actor.level`); predicati con scelte: `evaluateSheetPredicate` (`activeRules.ts:691`).
- Attacco proprio: calcolo unarmed esistente (`pf2e-math.ts` `calculateWeaponAttack`/`getWeaponAttackBonus`; pugno base in `WeaponsPanel.tsx`); da verificare quale funzione restituisce il bonus del pugno.
- Atletica/Acrobazia propria: `calculateSkills` (`characterRecalculator.ts`, già escluso dalle penalità armatura in forma).
- PF temporanei: `effectActivation.ts effectTempHp/activateEffect` (stessa regola: alza e basta).
- Durata/tick: `turnEffects.ts` (come `tickWildShape`), `roundsRemaining`.
- Famiglie Druido e sblocco: `druidWildShape.ts` (`WILD_SHAPE_FORMS`, `getAvailableWildShapeForms`, `getUntamedFormRank`, `calculateWildShapeDuration`).
- Nomi IT delle varianti: `translations.ts`/`getContentNameIt` per incantesimi; mancano «(Orso)», «(Tirannosauro)»… da aggiungere (terminologia nuova → GLOSSARIO-IT, decisione 9.7).

**Mobile 375**: schede impilate: intestazione + statistiche in griglia 2 colonne (CA, Velocità, PF temp, taglia), attacchi come righe-cartellina con due pulsanti ≥44 px, selettore a passi con `select` nativi, durata e «Termina» in barra fissa in basso. Seguire la lezione CSS di `LEZIONI-AGENTI.md` (strip dei tab e `min-width:0` sotto `.mobile-sheet-host`); stili propri in `src/styles/battle-form-tab.css` (+ riga in `docs/CSS-MAPPA.md`).

**Rapporto con l'esistente**: con `battleForm` attivo la riga manuale del pannello situazionale va nascosta (come già per Forma Selvatica); `isInBattleForm` = Forma Selvatica OR `battleForm` OR `manualBattleForm`. `manualBattleForm` resta per le fonti senza dati (Avatar, Familiar Form, Apex Companion, Everfull Moon, oggetti).

## 5. Lotti proposti (piccoli, con prova attesa)

**L1 — Dati: catalogo delle forme** (2 punti)
- `battle-form-library.json` con i 74 path e ramo in `scripts/generate-pf2e-data.mjs` (bundle `data.battleForms`); `src/data/battleForms.ts` con tipi `BattleFormDef` (famiglia, variante, rank brackets già fusi, strikes, speeds, senses, resistenze…) e `getBattleFormAtRank(def, rank)`.
- Prova: `battleForms.test.ts`: Animal Form (Bear) rango 2 → AC `16 + @actor.level`, tempHP 5, land 30, jaws 2d8 piercing mod 9/danno 1, claw agile 1d8; rango 4 → size lg, tempHP 15, mod 16/danno 9, reach; rango 5 → tempHP 20, jaws dice 4, claw dice 2, huge. Dragon Form rango 6 vs 8. 74 effetti caricati, nessuno con `BattleForm` mancante. **Nota**: restart dev dopo modifica dati.

**L2 — Funzione pura della vista** (3 punti)
- `src/utils/battleFormView.ts`: `computeBattleFormView(character, state)` → {ac, tempHp, size, speeds, senses, skills (forma vs tuo), strikes (attacco = max, +2 Untamed, danno), resistenze/debolezze/immunità, flags (hasHands, noCast)}.
- Valutazione di `ChoiceSet`/predicate con scelte (Dragon Form tipo danno).
- Prova: Mago L5 INT/For 10 Animal Form (Bear) rango 2: AC 16+5=21, attacco +9, danno +1; con proprio unarmed +12 mostra +12 (e +14 con Untamed); Atletica del PG 12 > 9 mostra 12; Pest Form Atletica −4 vince anche se il PG è più alto.

**L3 — Stato, attivazione, durata** (3 punti)
- `Character.battleForm` + `migrateCharacter` (sanifica); `activateBattleForm/deactivateBattleForm` con TempHP una tantum (riuso `effectTempHp` o regola identica) e tick in `turnEffects.ts`; `isInBattleForm` esteso.
- Prova: Mago in Armatura Completa attiva Animal Form → `getEffectiveArmorPenalties` 0/0, `hitPoints.temporary` 5; secondo attivazione con 8 temp esistenti resta 8; termina → campo sparito, temp rimangono; round scaduti → spegne; riga manuale nascosta.

**L4 — Tab desktop** (3 punti)
- `TabId 'form'`, `BattleFormTab.tsx` (+ CSS, i18n en/it), selettore famiglia/variante/rango, pulsanti attacco/danno col roller, avvisi.
- Prova: `renderToStaticMarkup` della tab (EN/IT) per Mago con forma attiva; PG senza fonti → nessuna tab. Browser 1440: attiva, tira un attacco, termina.

**L5 — Tab mobile + QA 375** (2 punti): `'form'` in `MobileCharacterSheet.tsx`, CSS 375; QA con lista chiusa.

**L6 — Druido: Untamed Form → tab** (3 punti): DruidModal «Attiva forma» chiama anche `battleForm` (rango = Untamed, famiglie sbloccate, durata 10/1 min, Form Control), +2 status quando vale il proprio bonus, resistenze dei talenti ancora via `druidWildShape`. Prova: Druido L9 con Dragon Shape: forme disponibili, Dragon Form rango 5 non disponibile (serve 6), Elemental Form rango 5 sì con AC 19+9=28.

**L7 (dopo) — Residui di forma**: `DamageDice` di forma (veleno, fuoco persistente), Aura (Element Embodied), Resistance/predicate da ChoiceSet, effetti campagna/feat; forme senza dati (Avatar…) manuali.

Ordine: L1 → L2 → L3 (indipendenti per file solo L1; L2 dipende da L1, L3 da L2) → L4 → L6 → L5 → L7. L1 e il pezzo di dati di L3 possono andare in parallelo a L4 solo dopo che L2 ha fissato i tipi.

## 6. Decisioni di design aperte (con raccomandazione)

| # | Decisione | Raccomandazione |
|---|---|---|
| D1 | Stato: `battleForm` dedicato o `activeEffects` della libreria | **Dedicato.** La libreria esclude per criterio TempHP/Strike, `activeEffects.test.ts` impone che ogni voce cambi la scheda, e la tab non cambia le statistiche del PG. |
| D2 | `manualBattleForm` | **Tenerlo** per le fonti senza dati (Avatar, Familiar Form, Apex Companion, Everfull Moon, oggetti); nascondere la riga quando `battleForm` è attivo. |
| D3 | Rapporto con `druidWildShape` | **Non fonderli ora**: `druidWildShape` resta per famiglia/durata/talenti, `battleForm` porta variante+rango; DruidModal chiama entrambe le funzioni. Valutare la fusione dopo L6. |
| D4 | PF temporanei | **Scrivere in `hitPoints.temporary` una volta all'attivazione** (come `effectActivation.ts`), perché sono uno stato consumabile e l'utente li vuole mostrati nella tab; la tab mostra anche il valore concesso. Non è una sovrascrittura delle statistiche. |
| D5 | Attacco «tuo se più alto» | Mostrare entrambi i valori e usare il maggiore con etichetta; +2 status Untamed solo se vale il tuo. Richiede di individuare il bonus unarmed esistente (domanda aperta per L2). |
| D6 | Forme legacy (Ooze, Elephant, Rampaging, Worm, Boar/Tiger) | **Includerle** (regola già in JSON), con etichetta «legacy» come altrove. |
| D7 | Nomi delle varianti in italiano | Decido io con la forma «Forma Animale (Orso)», animali/elementi/draghi tradotti dai termini già in `translations.ts`; registrare in GLOSSARIO-IT e riportare a fine tornata (terminologia nuova, regola del coordinatore). |
| D8 | Danni extra e `Aura`/`GrantItem` (Dragon breath, Element Embodied) | **Rimandare a L7**; in L4 mostrarli come testo descrittivo, non automatici (coerente con «effetti situazionali: toggle o descrittivi»). |
| D9 | Pannello situazionale e tab | Nessuna riga nuova sul pannello: la tab è la sede; la riga manuale resta solo per le fonti senza dati. |

## 7. Cosa NON è verificato

- Nessun codice eseguito oltre ai conteggi sui JSON (script nel scratchpad); i numeri 74/105/63 vengono da `JSON.parse` dei file locali pf2e 8.6.1.
- Non ho letto tutte le descrizioni dei 27 incantesimi per eccezioni di testo oltre ad Animal, Pest, Dinosaur, Elemental, Untamed Form; Dragon/Aerial/Insect/Plant/Monstrosity/Sacred/Fey/Cosmic/Demon/Devil/Angel/Daemon/Aberrant hanno comportamenti propri (soffi, tratti, tradizioni) da leggere per intero nel lotto L7.
- Non verificato quale funzione calcoli il bonus unarmed del PG (L2) né la compatibilità del layout con la tab «Forma» sul mobile reale.
- Numeri di pagina: Player Core indicizza «polymorph» a p. 301 ma i numeri di pagina stampati non sono recuperabili dal .txt; ho citato le righe del file. Nessun testo copiato dai manuali.
