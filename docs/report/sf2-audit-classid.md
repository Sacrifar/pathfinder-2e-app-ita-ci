# sf2-audit-classid: controlli di classe su testo invece che con getClassIdByName / isXxx

## Esito
Fatto. Worktree dedicato `.claude/worktrees/sf2-audit-classid`, branch `lavoro/sf2-audit-classid` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push. Il worktree e il branch `lavoro/sf2-slug-swashbuckler` (uniti, senza modifiche) sono stati rimossi come da richiesta.

## 1. L'audit `classIdText` (src/audit)
- `classIdTextLib.ts` (scanner puro), `classIdText.audit.test.ts` (scansione di `src/utils`, `components`, `hooks`, `pages`, `services`, `data`; test e dati Foundry esclusi; grezzo in `audit-out/classIdText.json`), `classIdText.known.ts` (KNOWN a conteggi esatti, per caso con chiave `file::ambito::letterale` e per file), `classIdTextLib.audit.test.ts` (5 test con sorgenti finti: cosa riconosce e cosa no). Struttura copiata da `featSlugUnknown`.
- **Riconosce**, su un'espressione che finisce in `classId` (`character.classId`, `c?.classId`, una variabile `classId`, anche con `.toLowerCase()` dopo): confronti `===`/`!==`/`==`/`!=` con un letterale (anche a sinistra); `.includes/.startsWith/.endsWith/.indexOf('x')`; `['a','b'].includes(classId)`; proprietà `classIds: ['id', …]`. Tipo: `text` (il letterale non è un id di classe del loader: parola, nome, slug) o `hardcoded-id` (id Foundry reale scritto a mano, funziona ma si rompe se i dati cambiano id: AGENTS.md «never hard-code class Foundry IDs»).
- **Non riconosce** (limiti dichiarati nell'intestazione): `switch (classId) { case 'x': }`, confronti con variabili o costanti (es. la vecchia `SORCERER_CLASS_ID`, trovata a mano e corretta), template string, `className`. I nomi risolti dai dati (`getClassNameById`, `selectedClass.name`) sono il modello del repo e NON sono casi.
- **Censimento iniziale: 55 casi** (18 `text`, 37 `hardcoded-id`) in più di 30 file. **Dopo le correzioni: 5**, tutti voluti (sotto).

## 2. Bug veri trovati (rosso prima, con la scheda vera)
`classIdChecks.test.ts` (nuovo, 14 test): per ogni `isXxx` esportato, `classId` = id Foundry da `getClassIdByName`: vero con l'id della classe, falso con un'altra classe, con il nome («Inventor»), con il nome minuscolo, vuoto, senza classe. **Prima: 11 su 14 rossi.**
- **Sempre falsi con l'id reale (8):** `isInventor` (inventorSimpleFeats), `isSummoner` (summonerEidolon), `isGunslinger` (gunslingerSimpleFeats), `isGunslingerClass` (gunslingerArchetype), `isSwashbuckler` (swashbucklerSimpleFeats), `isSwashbucklerClass` (swashbucklerArchetype), `isPsychicClass`, `isThaumaturgeClass`. Causa: `const classId = character.classId?.toLowerCase()` poi `classId === 'Z9li154CPNmun29Q'` (id a maiuscole miste: mai uguale dopo il `toLowerCase()`), oppure solo `includes('psychic')` sul nome, senza id.
- **Accettavano anche il nome (3):** `isCommander`, `isGunslinger` (gunslingerWay), `isWitchClass` (`'witch'`): `includes('commander')` ecc. Tolto il ripiego sul testo.
- **Id sbagliati scritti a mano:** `ClericModal` usava `'IYmaHJH5EbsSrCr'` (15 caratteri, id inesistente: la classe vera è `EizrWvUPMS67Pahd`); `spellHeightening.isBardClassId` includeva `'XwfcJuskrhI9GIjX'`, che è l'id dell'**Alchimista**, non del Bardo.
- `isDraconicSorcerer` (`classId === 'sorcerer'`, mai vero, nessun chiamante): **rimosso**.

## 3. Correzioni (tutte con `getClassIdByName('<Classe>')`, nel modello `!!character.classId && character.classId === getClassIdByName('X')`)
- **Utils (21 file):** animistApparitions, championAuraSystem (3 punti), championBlessingSystem, championSimpleFeats, commanderTactics, guardianTaunt, gunslingerArchetype, gunslingerSimpleFeats, gunslingerWay, inventorSimpleFeats, psychicArchetype, rogueRacket (2), spellHeightening (Bardo, Oracolo, Psichico e la costante dello Stregone, ora inline), summonerEidolon, swashbucklerArchetype, swashbucklerPanache, swashbucklerSimpleFeats, swashbucklerStrike, thaumaturgeArchetype, witchClass, wizardSpellbook; più la rimozione di `isDraconicSorcerer` in dragonDisciple.
- **Componenti e pagina (10):** ChampionModal, ClericModal, DruidModal, FighterModal, RangerModal, WizardModal, DesktopCharacterLayout (Tattiche del Comandante), ImpulsePanel (azioni degli impulsi), WeaponsPanel (`isCommander`), CharacterSheetPage (scelta delle tattiche).
- **Voluti, in KNOWN (5):** `data/classResourceTemplates.ts` `classIds: [...]` (Chierico, Alchimista, Campione, Stregone e un'altra classe): registro di dati che per `moduleInitOrder.test.ts` non può importare il loader (né `classMetadata`); gli id sono reali (l'audit lo verifica) e `alchemistFixes` / `specialistsExtras` li leggono.

## 4. Effetti che si accendono (verificati)
- **`canActTogether` → riga «Agire insieme ✓» nella `SummonerModal`** per un vero Evocatore dal 1° livello: giusto per le regole (Act Together è un privilegio del 1° livello dell'Evocatore). Prima non compariva mai.
- Gli altri correttivi non cambiano numeri a schermo: `inventorSimpleFeats`, `gunslingerSimpleFeats`, `summonerEidolon` (le altre funzioni di livello) e gli `isXxx` degli archetipi non hanno chiamanti esterni vivi (le schede usano `inventorInnovation` / `gunslingerWay`, già corretti; `psychic/thaumaturge/swashbucklerArchetype.isXxxArchetype` = dedica && !classe: per chi non ha quella classe era già vero). Quindi nessun rischio di effetti non voluti.
- `isCleric` in ClericModal non è usato a schermo (solo `level`): corretto ma invisibile.

## Comandi eseguiti (limite 2 worker/fork, un comando alla volta)
- `npx vitest run --maxWorkers=2` su `classIdChecks` (14 verdi dopo, 11 rossi prima), utils di classe (commander, gunslinger, inventor, summoner, swashbuckler, psychic, thaumaturge, witch, rogue, guardian, wizard, animist, champion, spellHeight, bardAudit, dragonDisciple, classFeatEntries, classSimpleFeats), ClassModals/Champion/Cleric/WeaponsPanel/ImpulsePanel, importCycles, rawFeatsReads.audit: 76 file / 907 verdi. Secondo giro (characterRecalculator, recalc*, sheetStats, situational*, classFeature*, kineticist, focusCalculator, spellSources, pages, Desktop layout, Druid/Fighter/Ranger/Wizard): 35 file / 463 verdi.
- `npx vitest run --config vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` (suite `audit:effects` intera): 24 file / 143 verdi, sweep invariato (9 + 102, 112 rilievi report-only come prima); include i due nuovi file `classIdText*` (9 test).
- `npx tsc -b` pulito; eslint sui file toccati 0 errori (4 warning preesistenti); `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi esito nel messaggio al coordinatore.

## Da ricontrollare nel browser
- Scheda di un **Evocatore** (≥ 1° livello) → modale Evocatore: compare «Agire insieme ✓» accanto agli attacchi/azioni condivisi.
- Scheda di un **Comandante**: scheda → tab Azioni → pannello Tattiche presente; nella scelta delle tattiche al livello (CharacterSheetPage) la selezione appare; armi → pannello delle tattiche delle armi.
- Un **Cineticista**: tab Azioni → le azioni degli impulsi compaiono (ImpulsePanel).
- Modali di **Campione, Chierico, Druido, Guerriero, Ranger, Mago**: si aprono come prima (nessun cambio visibile).

## Non verificato
Nessun browser. `switch (classId)` e costanti non sono coperti dallo scanner (limite dichiarato); una passata a mano ha trovato solo `SORCERER_CLASS_ID`.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `character.classId` passato per `toLowerCase()` e confrontato con un id Foundry a maiuscole miste non è mai uguale; i controlli di classe usano `!!character.classId && character.classId === getClassIdByName('X')` (e l'audit `classIdText` li guarda).
- Candidato strumento: estendere `classIdText` a `switch (classId)` e alle costanti `const X_CLASS_ID = '...'` (oggi trovate a mano).
