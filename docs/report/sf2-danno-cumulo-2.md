# sf2-danno-cumulo-2: ragnatela senza danno nella tab Forma; cumulo dei bonus tipizzati sui tiri di incantesimi e impulsi

## Esito
Fatto. Branch `lavoro/sf2-danno-cumulo-2` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## 1. Tab Forma: attacco senza dadi (ragnatela, Insect Form ragno)
- `BattleFormTab.tsx`: la formula del danno nell'intestazione dell'attacco e il pulsante «Danni» compaiono solo se l'attacco ha dadi (`damage.dice > 0`) o dadi extra sempre attivi. La web (dati: `damage: { modifier: 0 }`, nessun dado) non mostra più «0» né il pulsante che tirava «0»; i morsi sì.
- Test: `BattleFormTab.test.tsx` (nuovo caso): web senza `battle-form-strike-damage` e senza pulsante «Damage»; fangs con entrambi.

## 2. Impulsi e incantesimi: `existing = []` in GlobalDiceDisplay
Regola (Player Core 1, «Bonuses», già in `stackOptionalBonus`): bonus dello stesso tipo non si sommano, vale il più alto; la penalità peggiore; tipi diversi si sommano; senza tipo si sommano. Analisi per tiro, con UN solo punto di riduzione ciascuno:

| tiro | spunte possibili | punto di riduzione | cosa cambia |
|---|---|---|---|
| attacco con incantesimo | generiche da `listOptionalRollModifiers` (es. `vindication-spell-attack`, status +1/+2, `classFeatureChoices.ts:391`), Inno Coraggioso | al tiro: `existing` = buff `attack`/`spell-attack` non condizionali e senza filtro d'arma + penalità di condizione (`getSpellAttackExistingBonuses`) | **corretto**: prima una spunta di status si sommava a uno status già nel bonus |
| danno / cura con incantesimo | Potenza stregonesca, Inno, Elemental Fury, Blood Magic, Magical Trickster, Blood Rage | a monte, nelle spunte: `resolveSpellDamage().alwaysOnStatus` → `reduceStatusOptionalDamage` / `anthemModifier`. L'`alwaysOnStatus` include la Psiche scatenata, che NON è un buff, quindi non si può rappresentare come `existing` | **invariato, di proposito** (commento nel codice): passare anche `existing` ridurrebbe due volte (Potenza rango 3 con status +1: spunta già +2, totale 3; con `existing` varrebbe solo +1, totale 2). Le altre spunte sono senza tipo o di precisione: nessun cumulo |
| attacco / danno d'impulso | solo l'Inno Coraggioso (`ImpulsePanel`: `anthem.modifiers`) | a monte (`getCourageousAnthemScopedRollModifiers`, Cos 2 azioni, Consume Power) | **invariato, di proposito** (commento): nessun'altra spunta da cumulare |

- Nessuna doppia riduzione per l'Inno sull'attacco: è offerto (+1) solo se non c'è già uno status all'attacco (`1 − alwaysOn ≤ 0` → non offerto), quindi `existing` non lo riduce ancora; altra spunta di status armata insieme all'Inno: totale +1, non +2.
- File: `spellRollModifiers.ts` (`getSpellAttackExistingBonuses`), `types/dice.ts` (`SpellRollData.existingAttackBonuses`), `SpellsPanel.tsx` (lo riempie con la caratteristica chiave del tiro: innato/focus/principale), `GlobalDiceDisplay.tsx` (lo passa al tiro per colpire; due commenti sui `[]` voluti).
- Test (`spellRollExisting.test.ts`, 9): buff e penalità contano / condizionali e filtrati no; spunta status +1 con status +1 → 0, +2 → +1, circostanza → +1; Spaventato 1 con spunta −1 → 0, −2 → −1; Maldestro solo con Des; Inno non offerto con status all'attacco, intero senza, con altra spunta +1 totale +1; Inno ai danni ridotto a monte e tiro `2d6+1`; Potenza rango 3 con status +1 ai danni: spunta +2, tiro `6d6+1+2` (totale +3 con il buff, non +1 né +5); senza buff intera `+3`.

## Comandi eseguiti (con risultato)
- `npx vitest run --maxWorkers=2` su bard*, battleForm*, impulse*, optionalRoll*, sorcerer*, spell*, strike*, BattleFormTab, SituationalBattleForm, ImpulsePanel, SpellsPanel*, GlobalDiceDisplay*: 57 file, 746 test verdi.
- `npx tsc -b`: pulito. eslint sui file toccati: 0 errori (3 warning react-refresh preesistenti).
- `npm run audit:effects`: 17 file, 97 test verdi (lo sweep «report-only» segnala 112 rilievi di robustezza, come nel suo giro normale: non asserzioni).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: VERDE (nota d'aspetto su BattleFormTab: da controllare a 1440 e 375 px, vedi sotto).

## Da ricontrollare nel browser
- Scheda → tab Forma con Insect Form (Ragno) attiva: la riga «web» mostra solo il bonus d'attacco e i pulsanti d'attacco, senza «0» e senza pulsante «Danni»; l'intestazione della riga non si rompe (CSS non toccato, ma una `span` in meno nella riga flessibile) a 1440 e 375 px. I morsi mostrano ancora danno e pulsante.
- Incantesimi → un incantesimo con tiro per colpire, con un bonus di status +1 all'attacco già attivo (buff) e una spunta di status opzionale al tiro (es. effetto Vindication del Ranger): il bonus del tiro non si somma (totale = status più alto).
- Bardo: Inno Coraggioso spuntato sull'attacco con incantesimo senza altri status: +1; con Eroismo attivo non è offerto. Stregone: Potenza spuntata con un bonus di status ai danni già attivo: si somma solo la differenza (come prima).

## Non verificato
- Il collegamento in `GlobalDiceDisplay`/`SpellsPanel` (una riga ciascuno) non ha un test di componente: i test coprono l'helper e le regole di cumulo con lo stesso `applyArmedModifiers` del tiro. Nessun browser.
- Misure CSS: nessun `.css` toccato.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: ogni nuova spunta tipizzata (status/circostanza/oggetto) con selettore di tiro d'incantesimo o d'impulso deve dichiarare dove si riduce (a monte o al tiro): un test di scansione sui `OptionalRollModifier` con `bonusType` tipizzato e selettori `spell-*`/`impulse-*` che verifichi di non finire in entrambi.
