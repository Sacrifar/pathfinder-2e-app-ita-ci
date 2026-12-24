# Lotto R1: seguiti delle regole (Claws of the Dragon, bacchette senza system.spell, Chromatic Armor Burst)

Branch `claude/lotto-r1-regole` (base `lavoro/migliorie-6` c60afc18a). Scritto prima leggendo codice e dati; **poi eseguiti** (dopo il via del coordinatore) i test pertinenti con maxForks=2, `tsc -b`, eslint e `test:guardie`: esiti nella sezione «Verifiche». Non eseguiti: suite completa, `test:isolated`, audit degli effetti, build, prova nel browser.

## Decisioni (coordinatore e utente, 2026-11-24)

**Claws of the Dragon, secondo paragrafo (d4→d6 e resistenza 10/15/20 sull'incantesimo): SOSTITUITO con la parte Remaster** (decisione dell'utente): description EN/IT che rimanda a Flurry of Claws / Raffica di Artigli; le regole `DamageDice` e `Resistance` di Dragon Claws sono tolte dal talento; l'artiglio 1d6 vale sempre. Nessuna regola inventata. Vedi 1a e 1b.

## 1. Claws of the Dragon (Dragon Disciple, livello 4)

**Fonti.** Description del talento (`src/data/pf2e/feats/archetype/dragon-disciple/claws-of-the-dragon.json`, Advanced Player's Guide, `remaster: false`): «Your claws are agile, finesse unarmed attacks that deal 1d6 slashing damage and are in the brawling weapon group. If you're a Draconic sorcerer, when you cast Dragon Claws, increase the spell's slashing damage die from d4 to d6 and increase the resistance to 10 at 1st level, 15 at 5th level, and 20 at 9th level.» Il manuale .txt non contiene il Dragon Disciple (grep «claws of the dragon» e «dragon disciple» sui .txt: nessuna riga). L'incantesimo: `01_PF2R - Player Core 2.txt` righe 16029-16032, Flurry of Claws (focus 1): «Make a spell attack roll against each creature … 1d8 slashing plus 1d4 additional damage … arcane force, divine spirit, occult mental, primal fire», senza durata, senza Colpo, senza resistenza. `src/data/pf2e/journals/remaster-changes.json`: «Dragon Claws → Renamed → Flurry of Claws».

### 1a. Primo paragrafo: gli artigli del talento (FATTO)

- **Prima:** il Colpo `Strike` del talento ha il predicato `nand: [self:effect:dragon-claws, or(feature:bloodline-draconic, feature:bloodline-wyrmblessed)]`. Il lettore dei predicati della scheda (`evaluateSheetPredicate`, `activeRules.ts:1083`) non conosce `nand`: lo legge «condizionale» e `getRuleGrantedStrikes` (`grantedUnarmedStrikes.ts:430`) scarta ogni Colpo il cui predicato non è `pass`. Risultato: **il talento non dava mai gli artigli fra i Colpi**.
- **Dopo:** in `errataSystem.ts` (`FEAT_RULE_SHAPE_FIXES['claws-of-the-dragon']`) la regola `Strike` del talento **non ha più alcun predicato**: l'artiglio (1d6 tagliente, agile, accurato, tratti del dato, gruppo rissa) vale sempre, perché Dragon Claws nel Remaster non esiste (un personaggio salvato con il vecchio interruttore `self:effect:dragon-claws` acceso non perde l'artiglio e non resta con un interruttore che non può spegnere). Una prima versione riscriveva il `nand` con De Morgan; la revisione l'ha sostituita con la rimozione del predicato.
- Perché non un `nand` generale nel lettore: lo usano anche Precision, Flurry, Outwit e Crossbow Crack Shot (`class-features/*.json`, `feats/class/gunslinger/level-1/crossbow-crack-shot.json`): avrebbe cambiato anche quelle regole.
- Le etichette `situational.situation.self:effect:dragon-claws` in en.ts e it.ts sono tolte (nessun altro le usa).
- Cambiati con il motivo scritto (decisione dell'utente 2026-11-24): `damageDiceOverrides.test.ts` (Claws of the Dragon esce dalla lista degli override del dado e c'è un controllo che non ha più DamageDice/Resistance e ha ancora lo Strike) e il commento di `src/audit/ruleCoverage.ts` (Claws of the Dragon non ha più l'override); `dragonDiscipleLabels.test.ts` non cerca più la riga di resistenza del talento.

### 1b. Secondo paragrafo: SOSTITUITO con la parte Remaster (decisione dell'utente, 2026-11-24)

**Fatto:** nella description del talento il paragrafo «If you're a Draconic sorcerer, when you cast Dragon Claws, increase … d4 to d6 … resistance 10/15/20» è sostituito, in EN da `FEAT_DESCRIPTION_FIXES['Claws of the Dragon']` (`errataSystem.ts`, `fixKnownFeatDescription`, chiamata dal loader; `src/data/pf2e` intatto) e in IT dall'override in `feats.it.json` (chiave `uMjczqcXuteoP7lf`), con un paragrafo che rimanda a @UUID Flurry of Claws («Raffica di Artigli», `spells.it.json`): l'incantesimo Remaster sostituisce Dragon Claws, non concede artigli né resistenza, il talento non aggiunge resistenza né modifica i dadi. Fonte: Player Core 2 righe 16029-16033 (Flurry of Claws, Focus 1, 2 azioni, 2 creature entro 3 m, 1d8 tagliente + 1d4 del tipo della stirpe, +1d8/+1d4 potenziato) e `remaster-changes.json` («Dragon Claws → Renamed → Flurry of Claws»); il talento è solo nell'APG (pre-Remaster). Test in `r1Regole.test.ts` (EN e IT: rimando presente, niente «d4 to d6» né «resistance to 10», primo paragrafo intatto).

**Regole tolte (decisione del coordinatore, stessa PR):** le regole `DamageDice` (`dragon-claw-damage`, override) e `Resistance` legate a `self:effect:dragon-claws` non fanno più parte del talento: `FEAT_RULE_SHAPE_FIXES['claws-of-the-dragon']` le marca con `dropRule` e `fixKnownFeatRules` le filtra (nuovo meccanismo, solo per le correzioni di forma). Resta la regola `Strike` (artiglio 1d6, senza predicato) e nient'altro del talento. L'interruttore `self:effect:dragon-claws` non è più letto da nessuna regola né mostrato nel pannello situazionale. Test adeguati con il motivo scritto: `damageDiceOverrides.test.ts` (tolto «Claws of the Dragon» dalla lista degli override e aggiunto il controllo che non ha più DamageDice/Resistance e ha ancora lo Strike), `dragonDiscipleLabels.test.ts` (da «riga di resistenza con il tipo del drago» a «nessuna riga di resistenza del talento e nessun gruppo `dragon-claws`»), commento di `ruleCoverage.ts` (Claws of the Dragon non ha più l'override). La resistenza della Dedizione resta.

Perché non si applicava il vecchio testo: la `DamageDice` (`dragon-claw-damage`) e la `Resistance` agivano sull'effetto di **Dragon Claws**, che nel Remaster non esiste più (Flurry of Claws: attacco con incantesimo su due bersagli, 1d8 tagliente + 1d4 del tipo del drago, senza artigli, durata né resistenza); «d4 → d6» non ha corrispondenza (il d4 è il danno aggiuntivo tipizzato) e le soglie 9/17 di `@actor.level` della formula Foundry erano i ranghi 5/9 dell'incantesimo vecchio. Il nome italiano del vecchio incantesimo nel testo è «Artigli del Drago (Dragon Claws)».

### Test (eseguiti, verdi)
`src/utils/r1Regole.test.ts`: con Dragon Disciple Dedication + Claws of the Dragon c'è un Colpo artiglio 1d6 tagliente, gruppo rissa, tratti agile/finesse/unarmed, anche con `self:effect:dragon-claws` salvato acceso; la regola `Strike` non ha predicato; senza il talento nessun artiglio; description EN/IT corretta.

## 2. Bacchette senza `system.spell`

**Elenco** (python sui JSON di `src/data/pf2e/equipment`, escluse quelle con `system.spell`):
- `category: wand` senza `system.spell`: le 9 Magic Wand (già generiche, flusso H8) e **Wand of Caustic Effluence**.
- `type: equipment` (categoria vuota) con «wand» nel nome: Cyrusian Wand (9), Wand of Continuation (8), Hybrid Form (8), Legerdemain (9), Mercy (9), Purification (8), Reaching (9), **Shattering Images**, **Spiritual Warfare** (2°, 4°, 6°, 8°), **Thundering Echoes** (3°-8°), Widening (generica, H8), più due non bacchette (Wand Cane, Wand Implement).

**Classificazione leggendo ogni description:**

| Gruppo | Descrizione | Esito |
|---|---|---|
| Spiritual Warfare | «Effect You cast @UUID[…Spiritual Weapon] at 2nd-rank», rango anche nel nome | fissa: Spiritual Weapon, rango dal testo/nome |
| Thundering Echoes | «Effect You cast @UUID[…Noise Blast] of the indicated level» | fissa: Noise Blast, rango dal nome |
| Shattering Images | «Effect You cast @UUID[…Mirror Image]» | fissa: Mirror Image, rango non scritto → rango base (2) |
| Caustic Effluence | «Effect You cast @UUID[…Grease], but the grease is caustic» | fissa: Grease, rango non scritto → rango base (1) |
| Purification | «contain either Cleanse Affliction, Clear Mind, or Sound Body, decided when the wand is created» | a scelta: resta senza incantesimo fisso |
| Cyrusian | «only ever contains an arcane spell with the illusion trait» | a scelta |
| Continuation, Reaching, Mercy, Hybrid Form, Legerdemain | «Effect You Cast the Spell» + modifica dell'incantesimo scelto | a scelta (modificano un incantesimo qualsiasi) |
| Widening, Magic Wand | già generiche (H8) | invariate |

- **Prima:** `namedWandSpell` leggeva solo `LoadedGear.fixedSpell` (`system.spell`, solo `category: wand`): le quattro fisse restavano senza incantesimo.
- **Dopo:** ripiego `wandSpellFromText` dentro `namedWandSpell` (`src/utils/namedWands.ts`): vale solo per oggetti col sovraccarico («plus overcharge») il cui primo «Effect» comincia con «You cast @UUID[…spells-srd.Item.X]»; il bersaglio è quello dell'@UUID (mai l'alias fra graffe). Rango: «at Nth-rank» del testo, o «(Nth-Rank Spell)» del nome, altrimenti `0` → vale il rango base dell'incantesimo (`Math.max` già in `namedWandSpell`). Tutto o niente: se l'incantesimo manca in `getSpells()` la bacchetta resta fuori. Nessun cambiamento al passo `slim` né al blob.
- **Rango di Shattering Images e Caustic Effluence (verificato):** `22_ Treasure Vault.txt` (righe 9833-9847, «WAND OF SHATTERING IMAGES, ITEM 6, 250 gp»; è una sola versione, senza le varianti «Type Nth-level spell» delle bacchette a più ranghi): «Effect You cast mirror image … Craft Requirements Supply a casting of mirror image», senza un rango indicato: vale il rango base di Mirror Image (2°). Caustic Effluence (Pathfinder Special: Fumbus!, livello 5, 160 gp) non è in nessun manuale .txt; la description del JSON dice «Effect You cast Grease, but the grease is caustic» e «Craft Requirements Supply a casting of grease», senza rango: vale il rango base di Grease (1°). Nessuno dei due scrive un rango diverso, quindi il rango base è l'unica lettura sostenuta dal testo.
- Test (eseguiti, verdi) in `r1Regole.test.ts`: le quattro fisse risolvono incantesimo e rango; lista chiusa delle bacchette a scelta che restano senza.

## 3. Chromatic Armor Burst

**Cos'è** (description di `wand-of-chromatic-burst-4th-rank.json` e `-7th-rank.json`): la Wand of Chromatic Burst lancia Chromatic Armor e «the target can use the Chromatic Armor Burst action»: 1 azione (concentrate, light, magical), requisito: sei sotto Chromatic Armor creata dalla bacchetta. «Choose one color of the Chromatic Armor the wand created for you. The spell ends and light of that color flashes brightly in a 20-foot emanation. Creatures in the area take 4d6 [8d6 al 7° rango] damage of the type associated with the color you chose, with a basic Reflex save against your spell DC.» I colori e i tipi vengono dall'incantesimo (Red fuoco, Orange acido, Yellow elettricità, Green veleno, Blue sonico, Indigo mentale, Violet forza).

- **Prima:** il lancio dell'incantesimo c'era (`system.spell`), l'azione a parte no (`docs/report/lotto-i3-bacchette.md`: «4d6 CD base, non coperto»).
- **Dopo:** `wandActionRolls` (`namedWands.ts`) legge il dado dopo il `<strong>Chromatic Armor Burst</strong>` (4d6 / 8d6) e dà un tiro per tipo; `getItemGrantedSpellEntries` lo mette in `wandAction` sulla riga della bacchetta; `InnateSpellsTab` mostra `WandRollButtons` con `action`: etichetta «Esplosione dell'Armatura Cromatica:» e sette pulsanti (fuoco, acido, elettricità, veleno, sonico, mentale, forza). Il colore lo sceglie il giocatore a tavolo, mai applicato da solo (regola scheda al tavolo fisico); il suggerimento ricorda azione, emanazione di 6 m, tiro base su Riflessi contro la CD dell'incantesimo. Testi `wand.burstHint` in en.ts/it.ts. Il tiro va nel registro come «bacchetta: azione: danno».
- **Nome italiano:** non è un termine nuovo (decisione del coordinatore): le description italiane di `equipment.it.json` usano già «Esplosione dell'Armatura Cromatica»; le due occorrenze «Esplosione di Armatura Cromatica» (bacchette 4° e 7° rango) sono state allineate. La bacchetta resta «Bacchetta della Raffica Cromatica».
- **Bacchetta rotta o distrutta (revisione):** l'Esplosione è un'azione di chi porta l'armatura («the target can use the Chromatic Armor Burst action», Treasure Vault), quindi dopo la rottura per sovraccarico resta sulla scheda: `getBrokenWandActions` (`itemGrantedSpellList.ts`) dà una riga ridotta (nome dell'azione, bacchetta «rotta o distrutta», sette pulsanti, nessun Lancia né usi né sovraccarico) che `InnateSpellsTab` mostra solo per bacchette rotte/distrutte con azione propria; la riga completa dell'incantesimo resta nascosta (nessun effetto su liste d'incantesimi e invocazioni, che leggono `getItemGrantedSpellEntries`). Ripristinata la bacchetta, torna la riga completa.
- **Limiti:** la CD e il tiro salvezza dei bersagli restano al GM/giocatore. Test in `i3Bacchette.test.tsx`: 7 tipi, 4d6 e 8d6, nessuna azione per altre bacchette, riga ridotta a bacchetta rotta e sparita dopo il ripristino. Aggiornata `docs/MAPPA-APP.md` riga «Bacchette nominate».

## File cambiati
`src/data/errataSystem.ts`, `src/utils/namedWands.ts`, `src/utils/itemGrantedSpellList.ts`, `src/components/desktop/spells/{WandRollButtons,InnateSpellsTab}.tsx`, `src/i18n/{en,it}.ts`, `src/utils/i3Bacchette.test.tsx`, `src/utils/r1Regole.test.ts` (nuovo), `docs/MAPPA-APP.md`, questo report.

## Verifiche (dopo il via del coordinatore)
- Test pertinenti (maxForks=2), ultima corsa dopo la revisione: `r1Regole`, `i3Bacchette`, `dragonDiscipleLabels`, `damageDiceOverrides`, `localizedEntityTextScan`, `src/components/desktop/spells`, `src/i18n`: 35 file, 357 test verdi (inclusi i nuovi: artiglio 1d6 anche con l'interruttore vecchio acceso, le quattro bacchette, la lista chiusa, 7 tipi dell'Esplosione, la riga ridotta a bacchetta rotta).
- `tsc -b` pulito; eslint: solo un avviso preesistente in `errataSystem.ts:599`.
- `test:guardie`: verde sulle teste precedenti (`52496c1c3`, `23b50617f`: principale 42 file / 3209 test, audit 8 / 74, isolati 1 / 2; la prima corsa aveva trovato `localizedEntityTextScan`, corretto con un ripiego sul nome). Dopo la revisione (riga ridotta, predicato tolto, chiavi i18n tolte) NON rilanciato: aspetta il via.
- NON eseguiti: suite completa, `test:isolated`, audit effetti, build, prova nel browser.

## Da ricontrollare nel browser
Dragon Disciple + Claws of the Dragon (Colpi), Wand of Spiritual Warfare/Thundering Echoes/Shattering Images/Caustic Effluence (riga negli Innati), Wand of Chromatic Burst (pulsanti della Raffica e voce nel registro).
