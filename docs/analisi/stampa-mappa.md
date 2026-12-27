# Mappa campo per campo: scheda ufficiale (4 pagine) -> dati dell'app

Solo proposta (niente codice L2/L3). Layout nostro con la stessa struttura e densità della scheda, senza loghi/grafica Paizo.
Immagini di riferimento: C:\Users\sacri\AppData\Local\Temp\claude\1230b9fa84b6bbaf\791d3eb7-771e-4b71-8d7c-27c4b6e6f00f\scratchpad\ref\p1-p4.png

Legenda stato:
- **DATO**  = campo di `Character` (src/types/character.ts), si legge e basta.
- **PURA**  = funzione pura già esistente (importabile senza React).
- **ESTR**  = la logica esiste ma sta dentro un componente/hook: va estratta in una funzione pura (L2), poi il pannello la riusa.
- **MANCA** = non c'è un dato nel modello: si lascia il riquadro vuoto da compilare a mano, oppure si aggiunge il campo (lotto dedicato).
- **VERIF** = non verificato fino in fondo, da controllare all'implementazione.

Principi di stampa (valgono per tutte le pagine): valori già sommati (come i bonus «+7»); componenti in piccolo sotto il totale quando la scheda ufficiale li ha (es. `Des 3 · Prof 7 · Obj 0`); caselle T/E/M/L e quelle da annerire = proficiency ≥ rango (pieno nero = rango raggiunto); riquadri con righe/altezza fissa e testo troncato con «…» se troppo lungo; testo nero su bianco; font a 8-9 pt; niente token dark.
Una sola funzione di ingresso consigliata: `buildPrintSheet(character, language): PrintSheetData` (compone le funzioni sotto) con il localizzatore puro `(e) => language==='it' && e.nameIt ? e.nameIt : e.name` (la logica di `useLocalizedName`, useLanguage.tsx:62, è già banale: non serve l'hook). Input condivisi che oggi nascono nel layout (DesktopCharacterLayout.tsx:204-218): `conditionPenalties = calculateConditionPenalties(getEffectiveConditions(character))` (conditionModifiers.ts) e `armorPenaltyInfo` (getEffectiveArmorPenalties, inventorArmor.ts:126, con try/catch su getArmor): ESTR in `getSheetContext(character)`.

---
## Pagina 1 — Statistiche

### Intestazione
| Campo | Sorgente | Stato |
|---|---|---|
| Nome personaggio | `character.name` | DATO |
| Nome giocatore | `character.player` | DATO |
| Livello | `character.level` | DATO |
| PE (XP) | `character.xp` | DATO |
| Punti eroe (3 esagoni) | `character.heroPoints` (SurvivalHeader.tsx li mostra) | DATO (max 3: regola) |
| Stirpe | `ancestries.find(id===character.ancestryId)` + nome localizzato | PURA (data/index) |
| Retaggio e tratti | `character.heritageId` -> heritage; tratti stirpe `selectedAncestry.traits` | PURA/VERIF (nome retaggio calcolato in DesktopCharacterLayout.tsx:195 con `getName`) |
| Taglia | `character.ancestrySize` (+ regole di taglia derivate) | DATO/VERIF |
| Background | `backgrounds.find(id===character.backgroundId)` | PURA |
| Note background | nessun campo | MANCA (riquadro vuoto) |
| Classe (+ duale) | `classes.find(id===classId)`, `secondaryClassId` (displayClassName, Layout:196) | PURA |
| Note classe (sottoclasse: dottrina, causa, ecc.) | `character.classSpecializationId` (+ nome da `classSpecializationRules`) e scelte dei privilegi (`PlanChoiceSummary` / `useChoiceSummary` in CharacterChoiceModal) | ESTR (riassunto scelte oggi è un hook: `useChoiceSummary`) |

### Caratteristiche (6)
| Campo | Sorgente | Stato |
|---|---|---|
| Punteggio e modificatore | `character.abilityScores` + `getAbilityModifier` (pf2e-math.ts:52) | PURA |
| «Partial Boost» (caselle) | nessun campo esplicito (VERIF: `abilityBoosts`, `abilityBaseScores`) | MANCA/VERIF (lasciare vuote) |

### Difese
| Campo | Sorgente | Stato |
|---|---|---|
| CA totale | `getAC(character, conditionPenalties)` (sheetStats.ts:146) | PURA |
| Componenti CA (Des cap · Prof · Obj) | `character.armorClass {base, proficiency, itemBonus, acBonus, dexCap}`; scomposizione completa `getArmorClassBreakdown` (armorClassBreakdown.ts:50, oggi usata solo da ArmorOptionsModal) | PURA parziale: per l'armatura indossata va chiamata con i valori del form -> ESTR un wrapper `getAcComponents(character)` |
| Armatura indossata e categoria (competenze «Untrained/Light/Medium/Heavy») | `character.equippedArmor`, `getEquippedArmorEntry`, `character.armorProficiencies` | DATO/PURA |
| Scudo: Durezza / PF max / PF rottura / PF attuali | `character.equippedShield` + `getShieldDisplayStats` (shieldStats.ts:26), `getEquippedShieldMaxHp` (sheetStats.ts:125), `character.shieldState` | PURA/VERIF (PF attuali in shieldState) |
| Tempra / Riflessi / Volontà totali | `calculateSavingThrow(character, 'fortitude'|'reflex'|'will')` (pf2e-math.ts:568) | PURA (solo totale) |
| Componenti dei tiri salvezza (Car/Prof/Obj) | `character.saves[x]` (rango), abilità da `getAbilityModifier`, bonus oggetto/ABP `getABPBonuses` | ESTR: `getSaveBreakdown(character, save)` (oggi `calculateSavingThrow` restituisce solo il numero) |
| Note difese | nessun campo (testo libero) | MANCA |
| PF massimi / attuali / temporanei | `character.hitPoints {max, current, temporary}` | DATO (stampare max; attuali/temp riquadri vuoti per la penna: scelta di design) |
| Morente / Ferito (caselle) | `getEffectiveConditions(character)` valori di `dying`, `wounded` (conditionModifiers.ts:196) e max morte `dyingMax` (character.ts:1868) | PURA |
| Resistenze e immunità | `character.resistances`, `immunities`, `weaknesses`, `fastHealing`; etichette `localizeDefenseType` (defenseTypeLabel.ts:47) | DATO/PURA (la composizione in testo oggi è inline in DefensePanel ~520-560: ESTR `getDefenseLines`) |
| Condizioni | `getEffectiveConditions(character)` + nome (ActiveConditions.tsx) | PURA/ESTR (nome localizzato condizione: VERIF dove) |

### Abilità (16 + 2 Sapienze)
| Campo | Sorgente | Stato |
|---|---|---|
| Totale, rango, componenti (Car/Prof/Obj/Armatura) | `calculateSkills(character, conditionPenalties, armorPenaltyInfo)` -> `SkillDisplay {modifier, proficiency, breakdown{ability,proficiency,item,armor,other}}` (sheetStats.ts:217, skill.ts) | PURA — esattamente la riga «3 · 0 · 0 · 0» |
| Sapienze (Lore) | già dentro `calculateSkills` (sheetStats.ts:219-221, filtro `/\blore$/i`) | PURA |
| Nome abilità localizzato | `SkillDefinition` + `nameIt` | PURA |
| Note abilità | nessun campo | MANCA |

### Colonna destra
| Campo | Sorgente | Stato |
|---|---|---|
| Linguaggi | `character.languages` (+ nomi it: `LANGUAGE_NAMES_IT`, characterChoices.ts) | DATO/PURA |
| Percezione (totale, rango, componenti) | `getPerceptionMod(character, conditionPenalties)` (sheetStats.ts:39), rango `character.perception.proficiency` | PURA (totale); componenti ESTR |
| Sensi e note | `character.senseDetails` / `senses` (recalcMovementSenses.ts) | DATO |
| Velocità (piedi/metri) | `character.speed.land`; formattazione `formatDistance` (utils/formatDistance) | DATO/PURA (UI italiana in metri) |
| Movimento speciale | `speed.swim/climb/fly/burrow/...` | DATO |
| Strikes mischia (3 righe) e distanza (2 righe): Arma | `character.equipment` impugnate/equipaggiate (la logica `equippedWeapons` è in WeaponsPanel.tsx ~563) | ESTR `getStrikeRows` |
| – bonus colpire e sua scomposizione (Car · Prof · Obj) | `getWeaponAttackBonus(character, weapon, runes/customization)` (pf2e-math.ts:370; WeaponsPanel.calculateAttackBonus :177 lo chiama) | PURA (totale); componenti ESTR |
| – Danni (dado + modificatore + tipo B/P/S) | `calculateWeaponDamage` (pf2e-math.ts:444) + dadi extra: `getAppliedDamageDice`, `getClassFeatureStrikeDamage`, rune elementali, extra personalizzato: oggi tutto in `handleOpenWeaponDiceBox` (WeaponsPanel.tsx ~229-316) | ESTR (il punto più delicato di L2) |
| – Tratti e note | `getStrikeTraits` (championSanctification.ts), traits `LoadedWeapon`, `formatTraitLabel`/`traitNameIt` | PURA |
| Competenze armi (Untrained/Simple/Martial/Advanced/Other) | `character.weaponProficiencies` | DATO |
| Specializzazioni critiche | `getWeaponCritSpec` (data/weaponCriticalSpecialization) + condizioni inline WeaponsPanel ~1058 (`hasAutoCriticalSpecialization`, `isRangerPreyCritSpecOn`, `hasBrutalityCritSpec`...) | ESTR (in `getStrikeRows`: campo `critSpec`) |
| CD di classe (totale + Car/Prof/Obj) | `getClassDC(character, selectedClass, conditionPenalties)` (sheetStats.ts:64) / `calculateClassDC` (classProficiency.ts:84) | PURA |
| «Promemoria» (tabella proficiency, icone azioni) | testo fisso della scheda | non stampare (o legenda breve) |

---
## Pagina 2 — Abilità e inventario

### Tabella per livello 1-20 («Ancestry and General Feats» | «Class Feats and Features»)
| Campo | Sorgente | Stato |
|---|---|---|
| Righe/slot per livello (tipi: stirpe, generale, abilità, classe, archetipo, bonus-caratteristiche) | `getAllFeatSlotsUpToLevel`, `hasAbilityBoostAtLevel`, `getSkillIncreaseLevels` (levelingSchedule.ts) | PURA — danno anche gli slot VUOTI (righe da riempire a penna) |
| Talento nello slot | `character.feats[]` (`level`, `slotType`/`source`, `featId` slug o `rawId`!, `choices`) risolto con `getFeats()` (id o rawId) | DATO + PURA; la mappatura slot->talento è `buildLevelSections` (levelSections.ts:117, righe ~411-430) mescolata a UI (onClick, icone) -> ESTR `getFeatsByLevel(character, language)` |
| Capacità stirpe e retaggio (lvl 1) | `selectedAncestry` privilegi + heritage | PURA/VERIF |
| Privilegi di classe per livello | `selectedClass.features` (livello per privilegio) + privilegi concessi da talenti (`getActiveRules('GrantItem')`, levelSections.ts:~58) | ESTR (stessa funzione) |
| Segno «Boosts» | `hasAbilityBoostAtLevel` | PURA |
| Scelte dentro il talento (es. «Extended Kinesis», elemento) | `feat.choices` + `getFeatPlanChoicesCached` (levelSections.ts) / `featChoices.ts` | VERIF (riassunto breve: stampare solo il nome della scelta) |

### Inventario
| Campo | Sorgente | Stato |
|---|---|---|
| Oggetti in mano | `equipment` con `wielded` | DATO |
| Consumabili | `equipment` filtrati per categoria (`getGear()` category consumable) | VERIF: la classificazione (consumabili/indossati/gemme) vive in GearPanel.tsx (1458 righe): ESTR `getInventoryGroups` |
| Oggetti indossati (investito, ingombro) | `equipment.worn`, `invested`, `bulk` | DATO |
| Gemme e opere d'arte | categoria treasure in `getGear()` | VERIF |
| Ingombro per riga | `getEquipmentItemBulk` (encumbrance.ts:14), `formatBulk` (bulk.ts:26), contenitori `containerId`/`isContainer` | PURA |
| Totale Ingombro, soglia carico, max | `getBulkStatus(character)` -> `currentBulk`, `encumberedBulk`, `maxBulk` (encumbrance.ts:29) | PURA |
| Max oggetti investiti | 10 (regola) e conteggio `equipment.filter(invested)` | DATO |
| Ricchezza PR/PA/PO/PP | `character.currency {cp,sp,gp,pp}` | DATO |
| Riquadri a tema («Backpack», «Bedroll»…) con quantità | `equipment[].quantity`, `name` (+ `getEnhancedWeaponName`/`armorName.ts`/`shieldName.ts` per runa/nome) | PURA |

---
## Pagina 3 — Note e azioni

| Campo | Sorgente | Stato |
|---|---|---|
| Schizzo del personaggio | `biography.avatarUrl` (URL esterno: potrebbe non caricarsi in stampa) | DATO/VERIF (consiglio: riquadro vuoto, immagine solo se data-URL) |
| Etnia, Nazionalità, Luogo di nascita | `biography.ethnicity/nationality/birthplace` | DATO |
| Età, Genere e pronomi, Altezza, Peso | `biography.age/gender/pronouns/height/weight` | DATO |
| Aspetto | `biography.appearance` | DATO |
| Atteggiamento | `biography.attitude` | DATO |
| Divinità o filosofia | `character.deityId` (deitiesData) + `biography.beliefs` | DATO/PURA |
| Editti / Anatema | dati divinità (`deitiesData`: campo `edicts`, `anathema` VERIF) | PURA/VERIF (valori della divinità scelta, non scritti dal giocatore) |
| Piaceri / Odi / Motti | `biography.likes/dislikes/catchphrases` | DATO |
| Note di campagna | `character.notes` | DATO |
| Alleati / Nemici / Organizzazioni | nessun campo | **MANCA** (3 nuovi campi opzionali in `CharacterBiography` + riga in BiographyPanel + `migrateCharacter`: lotto proprio) |
| Azioni e attività (4 riquadri: nome, azioni, tratti, pagina, effetti) | memo `allActions` in ActionsPanel.tsx:240-406 (fonti: azioni base, di classe `getActionsByClass`, concesse da talenti `getFeatGrantedActionNames`/`getAncestryGrantedActionNames`, abilità): 160 righe inline | **ESTR** `getCharacterActions(character, language)`; per la stampa escludere le azioni base e le abilità generiche (restano quelle di classe/talento) |
| – numero di azioni | `LoadedFeat.actionType` / `Action.actions` + `ActionIcon` (utils/actionIcons) | PURA (stampa in testo: «1», «2», «3», «Libera», «Reazione») |
| – tratti | `traits` del talento/azione + `formatTraitLabel` | PURA |
| – pagina | nessun dato di pagina | MANCA (colonna vuota; oppure fonte `source` del Foundry se presente: VERIF) |
| – effetti (descrizione) | `description` / `descriptionIt` (HTML con @UUID/@Damage: usare il parser di PF2E-ANNOTATIONS.md, convertire in testo semplice e troncare ~4 righe come sul modulo) | ESTR: `htmlToPlainText` per stampa (VERIF se esiste già un helper) |
| Azioni gratuite e reazioni (4 riquadri, con «Trigger») | stesso `getCharacterActions` filtrato `actionType` free/reaction; trigger dal testo del talento (campo `trigger`? VERIF nel JSON Foundry `system.trigger`) | ESTR/VERIF |

---
## Pagina 4 — Incantesimi (solo se il PG ha incantesimi/focus/innati/rituali)

| Campo | Sorgente | Stato |
|---|---|---|
| Tradizione (Arcane/Occult/Primal/Divine) e tipo (preparato/spontaneo) | `character.spellcasting.tradition`, `spellcastingType` | DATO |
| Attacco incantesimo e CD (+ componenti Car/Prof) | `getSpellcastingStats(character, source)` -> `keyMod, profBonus, spellAttack, spellDC, proficiency` (spellStats.ts:50) | PURA |
| Slot per giorno / rango (1-10) | `spellcasting.spellSlots` per rango (max/used); incantatori con slot ristretti `restrictedSlots` | DATO |
| Slot rimasti | max − used (stesso oggetto) | DATO (stampare vuoti per segnare) |
| Trucchetti: elenco e rango | `knownSpells` con rango 0 (SpellsPanel `knownSpellsByLevel` :556), rango trucchetto = ceil(livello/2) | ESTR `getSpellPrintData` |
| Trucchetti per giorno | numero conosciuti (limite `cantripsKnownLimit` SpellsPanel :524) | ESTR/VERIF |
| Incantesimi (due colonne: nome, azioni, rango, preparato) | spontaneo: `knownSpells`/`heightenedSpells`; preparato: `preparedSlots[rango]` (slot per slot) + `wizardSpellbook`; ranghi/azioni da `getSpells()` (LoadedSpell) | ESTR (`knownSpellsByLevel` :556, `validKnownSpells` :448 inline) |
| Incantesimi focus: Punti focus, rango focus, nomi | `spellcasting.focusPool` (current/max), `calculateMaxFocusPoints` (focusCalculator.ts:202), `focusSpells`+`archetypeFocusSpells`+`devotionFocusSpells`+`customFocusSpells` (SpellsPanel `focusSpells` :570) | PURA (punti) + ESTR (elenco) |
| Incantesimi innati (nome, azioni, frequenza) | `spellcasting.innateSpells` (:608) + oggetti `itemSpellRows` (:630) + `getInnateSpellStats` (innateSpellStats.ts:107) | ESTR |
| Rituali (nome, rango, costo) | `spellcasting.rituals` (id) + `getRituals()` (RitualsPanel.tsx) | PURA/ESTR (join semplice) |
| Più voci di incantesimi (archetipo caster, doppia classe) | `spellcasting.archetypeCasting` + altre voci (character.ts ~1082) | VERIF: stampare un blocco aggiuntivo o rimandare |

---
## Lotti proposti (2-3 punti ciascuno, con la prova attesa)

Regola di tutti i lotti: estrazione = spostamento senza cambiare comportamento; il pannello chiama la funzione nuova; i test dei pannelli esistenti restano verdi.

### L2a — «Punti di ingresso comuni» (util puro `src/utils/printSheet/`)
1. `getSheetContext(character)` (conditionPenalties + armorPenaltyInfo, da DesktopCharacterLayout:204-218; il Layout lo usa) e localizzatore puro `localizedName(entity, language)`.
2. `getSaveBreakdown`, `getPerceptionBreakdown`, `getAcComponents` (componenti Car/Prof/Obj; stesse formule di `calculateSavingThrow`/`getAC`).
3. `getDefenseLines(character, t, language)` (resistenze/immunità/debolezze/guarigione rapida/condizioni in righe di testo, da DefensePanel ~520-560).
Prova: per il chierico L5 e il cineta L12 (fixture `scripts/qa/fixtures`) il totale dei componenti è uguale al totale mostrato: es. chierico CA 17, Tempra +9/Riflessi +7/Volontà +10, Percezione +10 (valori visti nel PDF); un test per salvezza dove somma(componenti) === `calculateSavingThrow`.

### L2b — «Strikes» (`getStrikeRows`)
1. Estrarre da WeaponsPanel: elenco armi impugnate/equipaggiate con mano/distanza (`equippedWeapons` :563), bonus colpire con componenti, tratti (`getStrikeTraits`).
2. Estrarre il danno completo (blocco :229-316: base + dadi di regole + rune + extra personalizzato) in `getStrikeDamage(character, weapon, equippedItem, twoHanded)`; `handleOpenWeaponDiceBox` lo chiama. Aggiungere `critSpec` (`getWeaponCritSpec` + eccezioni inline ~1058).
Prova: stessi valori dell'app per 4 PG: chierico «Pugno +7, 1d4 contundente»; test «righe stampa === dati inviati al dado» (la funzione condivisa è l'unica fonte, quindi si confronta il payload `WeaponRollData`); regressione dei test di WeaponsPanel.

### L2c — «Livelli, azioni, inventario»
1. `getFeatsByLevel(character, language)`: slot per livello (levelingSchedule) + talento nello slot (id o rawId) + privilegi di classe + capacità di stirpe/retaggio, estratti da `buildLevelSections` senza le parti UI.
2. `getCharacterActions(character, language)` da ActionsPanel:240-406, con filtro «escludi azioni base» e campi `actions`, `traits`, `descriptionPlain`, `trigger`.
3. `getInventoryGroups(character)`: in mano / consumabili / indossati(+investiti) / gemme-arte, con ingombro per riga e totali da `getBulkStatus`.
Prova: il PG di test Investigator L10 (Multitalented + Wizard Dedication) mostra Multitalented al livello giusto e la dedica nello slot archetipo; un talento salvato con `_id` e uno con slug appaiono entrambi; per ogni azione di classe del chierico c'è una riga; l'ingombro totale coincide con `getBulkStatus.currentBulk` e con la barra dell'Equipaggiamento.

### L2d — «Incantesimi» (`getSpellPrintData`)
1. Estrarre da SpellsPanel: `knownSpellsByLevel`, `focusSpells`, `innateSpells`, `itemSpellRows`, `rituals`, slot e preparati in un oggetto `{tradition, type, attack, dc, slots, cantrips, spells, focus, innate, rituals}`.
2. Più voci di incantesimi (archetipo/duale): array di voci.
Prova: chierico L5 (preparato) e un PG spontaneo e il cineta L12 (focus/innati): per ogni elenco il conteggio e i nomi coincidono con le liste visibili in SpellsPanel (test con gli stessi dati); slot max/used uguali; un PG senza incantesimi → `null` (pagina 4 omessa).

### L2e — «Campi mancanti» (piccolo)
1. `CharacterBiography` += `allies`, `enemies`, `organizations` (opzionali) + campi in BiographyPanel (it/en) + `migrateCharacter`.
Prova: round trip export/import JSON conserva i campi; vecchi salvataggi senza i campi si aprono.

### L3a — Rotta e pagina 1 (`/sheet/:id/print`, lazy in App.tsx, senza layout)
1. Rotta + componente `PrintSheet` con CSS dedicato (`src/styles/print-sheet.css`; mm/pt, `@page A4` fuori da `@media`, una `<section>` per pagina con `break-after: page`), anteprima a schermo identica alla carta; la voce Menu «Stampa / Salva come PDF» apre la rotta e lancia `window.print()`.
2. Pagina 1 completa dalle funzioni L2a/L2b.
Prova: `print-pdf.mjs` esteso (modalità `route`): PDF = esattamente 4 (o 3) pagine, 0 pagine vuote, angoli bianchi, testo atteso della P1 (nome, CA, PF, ogni abilità, ogni Strike) sui 4 PG; scatto dell'anteprima 1440 e confronto visivo con p1.png.

### L3b — Pagine 2 e 3
1. P2: tabella livelli 1-20 + inventario + ricchezza (da L2c); righe vuote per gli slot non scelti.
2. P3: biografia/note/azioni (da L2c/L2e), troncamento testi a N righe per riquadro.
Prova: P2 contiene i talenti noti del PG di test al livello atteso e tutti gli oggetti con l'ingombro; P3 contiene ogni azione di classe; il numero di pagine resta fisso.

### L3c — Pagina 4 e rimozione del ripiego
1. P4 da L2d (nascosta se non incantatore; blocco aggiuntivo per più voci).
2. Il vecchio `window.print()` della scheda viva (L1) resta come ripiego per Ctrl+P finché L3 non copre tutto; poi `characterExport.ts:179` e il blocco `@media print` di index.css si possono ridurre (decisione del coordinatore).
Prova: giro `print-pdf.mjs` modalità route sui 4 PG: pagine attese, testo atteso, nessun overflow (nessun testo oltre il riquadro: controllo `scrollHeight <= clientHeight` sui riquadri a altezza fissa nel DOM), Chrome stabile + Chromium.

Ordine consigliato: L2a -> L2b -> L2c -> L2d (indipendenti tra loro dopo L2a; L2b e L2d toccano file diversi quindi parallelizzabili su sessioni distinte, mai due scrittori su WeaponsPanel/SpellsPanel/ActionsPanel insieme) -> L2e -> L3a -> L3b -> L3c.

## Rischi / da decidere
- Danni dei colpi (L2b) e liste incantesimi (L2d) sono i punti con più fonti (rune, regole, classi, archetipi): estrarre in due passi (prima sposta, poi riusa) e mai duplicare la formula.
- Descrizioni HTML con annotazioni Foundry (@UUID, @Damage): servirà un convertitore in testo semplice (VERIF se esiste).
- Immagine del personaggio: URL esterni in stampa non affidabili.
- Voci mancanti nel modello: Note background, Note classe, Note difese, Note abilità, Alleati/Nemici/Organizzazioni, «Partial Boost»: scelta di design = lasciare riquadri vuoti (zero modello nuovo) tranne L2e (alleati/nemici/organizzazioni) se l'utente li vuole compilabili nell'app.
- Lingua: i nomi (abilità, talenti, incantesimi) devono essere localizzati; le etichette fisse della pagina con chiavi `t()` in en.ts/it.ts (nuove: «Caratteristiche», «Difese»… molte → regola i18n: aggiungere a entrambi).
