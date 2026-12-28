# Report sf2-attivi-sistemi-b (lotto 4b: sistemi per classe, src/utils)

Branch `lavoro/sf2-attivi-sistemi-b` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
I lettori «possiede / applica» di ira, Dragon Disciple, Beast Lord, formule di Alchemical Crafting, Esemplare e requisiti del pacchetto custom passano da `character.feats` a `getActiveFeats(character)`: con Archetipo Gratuito spento un talento in slot 'archetype' (e i figli concessi solo da lui) non ha effetto; con `freeArchetype: true` sì. Nessuna voce viene cancellata.

## Modifiche (file toccati) e cosa è stato migrato
- `barbarianRage.ts`: `hasGuardsFury`, Raging Thrower in `getRageStrikeDamage`, `hasElementalEvolution`.
- `dragonDisciple.ts`: `hasDragonDiscipleDedication`, `getDragonDiscipleDedication`, `getDragonDiscipleType`, `hasBreathOfTheDragon`, `hasClawsOfTheDragon`, `hasShapeOfTheDragon`, `getDragonDiscipleFeats`.
- `beastLord.ts`: `hasBeastLordDedication`, `getBeastLordDedication`, `hasPackOfTheBeastLord` e la ricerca del talento branco in `getBeastLordCompanions`.
- `alchemicalCraftingFormulas.ts`: `getAlchemicalCraftingFormulaRules` legge i talenti attivi; `getAlchemicalCraftingFeatIndex` salta le voci inattive ma restituisce l'indice nella lista COMPLETA (lo usano `confirmAlchemicalCraftingFormula` e le letture di `choiceMap`, che riscrivono `character.feats` per indice).
- `exemplarSpark.ts`: `getOwnedImbueFeats`, `getSanctifiedSoulTrait`, `getEnergizedSparkTraits`.
- `exemplarImmanence.ts`: `ownedImbue` (dadi dei talenti ikon con interruttore) e la voce Leap the Falls in `ensureExemplarLeapFeats` (il concedere/togliere Powerful Leap e Quick Jump dipende dal talento attivo).
- `customPack.ts`: `getUnmetCustomRequirements` (requisito di talento: un talento solo in slot archetipo inattivo risulta mancante).

## Letture lasciate sul grezzo (di proposito)
- `customSlotRemoval.ts` (tutte): è piano/slot e modifica dei dati salvati (`findFeatInExtraSlot` ricostruisce l'assegnazione agli slot, `removeExtraFeatSlot` rimuove voci): deve vedere anche le voci inattive.
- `customPack.ts` `collectCustomDefinitionsUsed` (riga ~493): esporta le definizioni custom referenziate dal personaggio per l'export: l'export deve includere anche i talenti inattivi (riaccendendo la variante tornano). Le altre occorrenze di `.feats` in `customPack.ts` sono il pacchetto stesso, non il personaggio.
- `exemplarImmanence.ts` `ensureExemplarShieldBlock` e `ensureExemplarLeapFeats` (lista `feats`): passano a `ensureGrantedFeats`, che riscrive la lista dei talenti: serve la lista completa.

## Fixture riallineate (nessuna asserzione cambiata)
Premessa come in sf2-feats-archetipo-3 / sf2-talenti-attivi: una Dedizione a mano in slot 'archetype' richiede `freeArchetype: true`.
- `dragonDisciple.test.ts`: `base()` ora ha `variantRules: { freeArchetype: true }`.
- `alchemicalCraftingFormulas.test.ts` (test «Herbalist Dedication»): personaggio con `freeArchetype: true`.

## Test
`src/utils/sf2AttiviSistemiB.test.ts` (nuovo, 12 test, talenti reali in slot 'archetype', FA spento → effetto assente, FA acceso → presente, `feats` sempre completo):
- Barbarian Dedication → Raging Thrower (figlio e a mano): danno da ira sui tiri 0 / 2; Elemental Evolution e Guard's Fury rilevati solo con FA acceso; in slot di classe sempre attivi.
- Herbalist/Alchemist Dedication → Alchemical Crafting: regole `standard` vs `herbalist`, indice -1 vs 1, scelte lette solo con FA acceso.
- Dragon Disciple Dedication → artigli, tipo di drago, `getDragonDiscipleFeats`.
- Beast Lord Dedication → branco e compagni (`['Lupo','Orso']` solo con FA acceso).
- Esemplare: Sanctified Soul ed Energized Spark in slot archetipo.
- Correttivo del reviewer (BASSA): tolta l'asserzione vuota su `getOwnedImbueFeats` (Sanctified Soul/Energized Spark non sono talenti di impressione). Aggiunti 4 test con talenti di impressione veri (Leap the Falls, Mated Birds in Paired Flight, tabella `IMBUE_FEATS`): `getOwnedImbueFeats` (escluso con FA spento, incluso con FA acceso, sempre incluso in slot di classe); `ensureExemplarLeapFeats` non concede (e toglie) Powerful Leap/Quick Jump con FA spento; con due copie di Leap the Falls (una inattiva in slot archetipo, livello 8; una attiva di classe, livello 2) il livello della concessione è quello della voce attiva; `ownedImbue` (Mated Birds, dado extra con interruttore) assente con FA spento.
- **Mutazione a mano** (filtro `getActiveFeats` sostituito da `character.feats` nei tre punti, poi ripristinato; `git diff` dei sorgenti vuoto dopo il ripristino): con le tre mutazioni insieme falliscono 3 test (getOwnedImbueFeats, ensureExemplarLeapFeats, ownedImbue); con la sola mutazione di `leapEntry` (`exemplarImmanence.ts`) fallisce il test delle due copie («expected [] to deeply equal [2, 2]»). Nota: `leapEntry` è osservabile solo con due copie, perché `getActiveImbues` dipende già da `getOwnedImbueFeats`.
- Pacchetto custom: requisito di talento (Toughness) mancante con FA spento.

## Comandi eseguiti
- `npx vitest run src/utils/sf2AttiviSistemiB.test.ts`: 12/12 verdi.
- 58 file di test (barbarian*, bloodrager*, exemplar*, custom*, dragon*, beast*, alchem*, archetype*, classModalTextsB212, CraftingPanel, Exemplar modal, CustomPackModal, CustomEffectEditor, customHeritagePicker, sf2*): 615 verdi; due file (`archetypeDedication.removal`, `archetypeLabels`) in timeout di `fetch` del worker per carico macchina, rilanciati da soli: 55 verdi.
- `npm run audit:effects`: verde (17 file, 97 test).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 10 file, 11 file cambiati; area saltata, nessun `--allow`).

## Non verificato
Suite completa, `tsc -b`/lint integrati (competenza del coordinatore); nessuna prova nel browser. Gli altri lettori dei consumatori (componenti Modal, `*SimpleFeats`, recalculator) non sono in questo lotto.

## Da ricontrollare nel browser
1. Barbarian con Archetipo Gratuito spento e Dedizione Barbarian + Raging Thrower in slot archetipo: i tiri con arma da lancio non ricevono il danno da ira; con la variante accesa sì.
2. Personaggio con Herbalist Dedication in slot archetipo e FA spento: nel Crafting la scelta delle formule di Alchemical Crafting non compare; accesa, sì.

Lezione nuova: nessuna.
