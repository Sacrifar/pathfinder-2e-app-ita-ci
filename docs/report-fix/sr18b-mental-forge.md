# SR18b: correzioni della revisione opus di SR18 (Mental Forge / Malleable)

Esito: **3 punti corretti**, test verdi. Base: `lavoro/seguiti-registro` (d4642245).

## 1. Modular è un tratto solo (media)
- Le opzioni di Mental Forge e delle scelte giornaliere di Malleable sono ora **5**: grapple, modular, nonlethal, shove, trip (`featSupplementRules.ts`, `MIND_FORGE_TRAITS` in `mindSmithWeapon.ts`). Etichette: `PF2E.SpecificRule.MentalForge.Modular` → EN «Modular» (`featChoiceLabels.ts`), IT «Modulare» (`translations.ts`); tolte le tre varianti B/P/S.
- Compatibilità: `normalizeForgeTrait` legge i salvataggi SR18 con `modular-b/-p/-s` (sia la scelta di Mental Forge sia la scelta giornaliera di Malleable) come `modular`.
- Prova: opzioni = 5 (parseFeatChoices, etichette EN/IT nel piano); `forge(['trip','modular-s'])` dà `['trip','modular']`; vale per b/p/s e per la scelta giornaliera.

## 2. Due tratti uguali (media-bassa)
- `mentalForgeTrait2` ha `distinctFromFlags: ['mentalForgeTrait1']` (le opzioni dello slot 2 non includono il valore dello slot 1; verificato anche nel piano EN/IT).
- Malleable: ogni slot offre le 5 opzioni **meno il tratto che l'altro slot ha ora** (`getMindForgeSlots` → `slots`). Se uno slot senza scelta giornaliera ripeterebbe il tratto dell'altro (Forgia grapple+trip, Malleable slot1=trip → slot2 sarebbe trip), prende l'altro tratto di Mental Forge (grapple): l'arma resta con due tratti `['trip','grapple']`. Ricalcolo stabile (test).
- Il test «`['shove','shove']`» (riga 128) è stato riscritto: ora la scelta doppia non è offerta; un doppione già salvato resta difeso in lettura (un solo tratto).

## 3. Basse
- La riga del danno giornaliero nel pannello compare solo se la forma è scelta (`getMindWeapon(character)` non nullo). Test: Dedizione senza forma → nessuna riga.
- Testo di aiuto `situational.dailyPicksHint` reso generico e corretto per tutte le scelte giornaliere (EN/IT): «Scelte dei preparativi giornalieri; senza scelta l'effetto non si applica (o resta la scelta fissa del talento).»
- Test con `_id` Foundry (`juikoiIA0Jy8PboY`, `yantkiDNmsT5ONZX`, `PccekOihIbRWdDky`: arma, tratti, righe del pannello, cambio del danno) e con la vecchia chiave `mind-smith-dedication_mindWeaponDamage_1` in `choiceMap` (letta; la scelta del pannello con chiave nuda vince).

## File toccati
`src/data/featSupplementRules.ts`, `src/data/translations.ts`, `src/utils/featChoiceLabels.ts`, `src/utils/mindSmithWeapon.ts` (+ `.test.ts`), `src/utils/featDailyPicks.ts`, `src/utils/featPlanChoices.stringsIt.test.ts`, `src/i18n/en.ts`, `src/i18n/it.ts`, questo report.

## Verifiche
mindSmithWeapon + featPlanChoices.stringsIt: 39 test verdi; vedi messaggio per tsc/eslint/check:delegato. Suite completa non lanciata.

## Da ricontrollare nel browser
- Mental Forge: nel selettore due slot con 5 opzioni (Lotta, Modulare, Non letale, Spinta, Sgambetto); il secondo non offre quella scelta nel primo.
- Malleable: nel pannello due righe «(primo/secondo tratto)»; scelto un tratto in uno, l'altro non lo elenca; l'attacco «Arma mentale» mostra due tratti diversi.
- Dedizione senza forma: nessuna riga «danno dell'arma mentale» nel pannello; con la forma compare. Il testo sotto «Scelte giornaliere» è quello nuovo.
