# Report S1: opzioni dei talenti, scelte predefinite

## Esito
1. **Discerning Strike**: fatto. Senza scelta l'1d6 di precisione è offerto, niente sanguinamento; con "thorough-reports" 1d6 + sanguinamento 1.
2. **Counterclockwork Focus**: fatto, con una precisazione. Senza scelta vale come "none" (nessun AdjustStrike dei materiali). I +2d6 contro i costrutti NON erano offerti in nessun caso (nemmeno con la scelta): il selettore `firearm-weapon-group-damage` non è tra quelli leggibili come modificatore e la regola veniva scartata. Ora compare come effetto "damage-dice" nel pannello con la sola condizione "bersaglio costrutto" da confermare (non come tick sul tiro: dice di gruppo arma, non c'è un tick per arma).
3. **Web Walker**: fatto. Senza scelta (e con "other-snaring") nessuna riga del talento; con "webbing" la riga "Modifica del grado di successo" compare senza "solo se".

## Meccanismo (generale, niente `if` sul nome)
- `DEFAULT_OPTION_PICKS` in `featDailyPicks.ts`: tabella opzione → scelta predefinita (`discerning-strike: recall-knowledge`, `counterclockwork-focus: none`). `rollOptionSelections`/`rollOptionPickValues` la usano quando non c'è scelta; il pannello la mostra selezionata (`noPickIsDefault`, niente voce vuota).
- `featRuleReadsEmptyPick` / `isFeatOwnOptionAtom` (stesso file): una regola che legge `<opzione>:<valore>` di una scelta ancora vuota (senza toggle richiesti) non è elencata; gli atomi della scelta del talento non sono più "condizioni del tiro" da confermare.
- `situationalEffects.ts`: le DamageDice con selettore `<gruppo>-weapon-group-damage` non vengono più scartate.

## File cambiati
`src/utils/featDailyPicks.ts`, `src/utils/situationalEffects.ts`, `src/utils/featOptionPicks.test.ts` (3 test nuovi). `SituationalEffectsPanel.tsx` invariato.

## Comandi
- `npx vitest run src/utils/featOptionPicks.test.ts`: 15/15.
- 35 file di test che usano collectSituationalEffects/featDailyPicks/listOptionalRollModifiers: 464/464 (un fallimento intermedio, Dire Growth/Werecreature, corretto limitando lo skip alle regole senza toggle richiesti).
- `npm run check:delegato`: VERDE (tsc 0, eslint 0, i18n allineato).

## Non verificato
Niente suite completa né browser. Gli altri 18 talenti della tabella: non regressione coperta da Do You Know Who I Am?, Rearing Display, Lethal Finisher, Death from Above (test esistenti verdi).

## Da ricontrollare nel browser
- Pannello situazionale, PG con Discerning Strike: select già su "Recall Knowledge"; il d6 è nei tick danno; scegliendo "Thorough Reports" compare il sanguinamento 1.
- PG con Counterclockwork Focus: select su "Nessuno"; riga +2d6 (3d6 dal 18) con condizione "costrutto".
- PG anadi con Web Walker: nessuna riga finché non si sceglie; con "Ragnatele" la riga di grado di successo senza "solo se".

## Correzione dopo revisione (Counterclockwork Focus)
Il bypass `groupDice` della prima versione è tolto: produceva una riga senza dadi che non cambiava nulla.
1. **Dadi di gruppo arma ora consumati**: `weaponGroupDamageSelector` (`situationalEffects.ts`) mappa `<gruppo>-weapon-group-damage` su `group-<gruppo>-damage`; `readDamageDice` lo restituisce, quindi la riga ha `dice`/`value`/`selectors` ed è un tick per arma. `weaponOptionalModifiers.ts` aggiunge al filtro il selettore del gruppo dell'arma (`group-<group>-damage`): il tick arriva solo alle armi di quel gruppo. `getAppliedDamageDice` salta i dadi di gruppo (come gli unarmed-only): nessun dado è aggiunto a ogni tiro, solo il tick (spento = nessun dado). Etichetta del selettore in `selectorLabel.ts` (stesso testo dei `*-weapon-group-damage`).
2. **Quattro talenti**: il bypass valeva solo per `DamageDice`, e tra i quattro lo è solo Titan Slinger (override upgrade, che `readDamageDice` scarta ancora). Loose Cannon, Crossbow Crack Shot e Warrior of Legend Dedication sono FlatModifier: percorso invariato, nessun cambiamento e nessuna riga nuova.
- **Test** (`featOptionPicks.test.ts`): Flintlock Pistol → tick 2d6 con condizione "costrutto" per senza scelta / none / cold-iron; Longsword → nessun tick; livello 18 → 3d6; `getAppliedDamageDice` → []; per i quattro talenti nessuna riga damage-dice senza dadi.
- **Comandi**: 41 file affini 523/523 (prima di selectorLabel), featOptionPicks + fighterWarriorOfLegend 26/26 dopo; `check:delegato` VERDE.
- **Sovrapposizione**: una riga in `weaponOptionalModifiers.ts` (area T2) e una in `selectorLabel.ts`, entrambe inserimenti minimi.
- **Da ricontrollare nel browser**: scheda con Counterclockwork Focus e una pistola a polvere nera: nelle opzioni del tiro danno compare "+2d6" con condizione "costrutto"; su una spada no.

## Seconda correzione (Slinger's Precision e doppio conteggio)

- **Esito**: doppio conteggio NON presente, codice di produzione invariato. Causa: `collectSituationalEffects` itera `getActiveRules` + `getAppliedClassFeatureRules`, e quest'ultimo filtra su `APPLIED_CLASS_FEATURES` (`classFeatureChoices.ts`), che non contiene `slingers-precision`: le sue regole non entrano mai nel pannello né nei tick di gruppo. Il 1d4 / +2 resta applicato una volta sola da `getSlingerPrecision` (`classFeatureStrikes.ts`).
- **Test di protezione** (`featOptionPicks.test.ts`, "no double counting: Slinger's Precision..."): Gunslinger L1 con Flintlock Pistol: nessuna voce con fonte Slinger in `listOptionalRollModifiers`, nessun effetto situazionale con fonte Slinger's Precision, nessun tick Slinger in `getWeaponOptionalModifiers`. Counterclockwork Focus: test esistente verde (2d6 su Flintlock Pistol, niente su Longsword).
- **Rischio latente**: se qualcuno aggiunge `slingers-precision` ad `APPLIED_CLASS_FEATURES` il test fallisce.
- **Altri selettori `*-weapon-group-damage`** (grep sola lettura): feat `crossbow-crack-shot`, `loose-cannon`, `titan-slinger`, `warrior-of-legend-dedication`, `counterclockwork-focus`; `feat-effects/effect-energy-shot` (FlatModifier, non letto da `readDamageDice`); azione `siegebreaker` (DamageDice, ma è un'azione, non una fonte di regole attiva); class-feature solo `slingers-precision`. Titan Slinger è l'unico DamageDice tra i talenti ed è un override scartato da `readDamageDice`. Nessun altro doppio conteggio.
- **Comandi**: `npx vitest run src/utils/featOptionPicks.test.ts` 16/16; `npx tsc -b` pulito; `npx eslint src/utils/featOptionPicks.test.ts` pulito.
