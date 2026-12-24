# SR18: B110 lotto M2, Mental Forge e Malleable Mental Forge

Esito: **M2 fatto** (2 punti, test verdi). M3 non toccato.

## Testo citato (`archetype/mind-smith/`, `system.rules` vuote)
- Mental Forge (liv. 4, prereq. Mind Smith Dedication): "Choose two of the following weapon traits to give your mind weapon: grapple, modular (B, P, or S), nonlethal, shove, or trip. Once chosen, these weapon traits can't be changed unless you spend 1 week retraining ..."
- Malleable Mental Forge (liv. 8, prereq. Mental Forge): "During your daily preparations, you can choose any two weapon traits from the Mental Forge feat to place on your weapon for 24 hours ... replacing the traits you chose from the Mental Forge feat. Each day you can swap the choices with any other options on the list."
- Dedication: "Each day during your daily preparations, you can decide if you want your weapon to deal bludgeoning damage and be in the club weapon group, ..." (testo che consente di portare il tipo di danno tra le scelte giornaliere).

## Punto 1: Mental Forge
- `src/data/featSupplementRules.ts`: due ChoiceSet su `mental-forge` (`mentalForgeTrait1`, `mentalForgeTrait2`) con le stesse 7 opzioni: grapple, modular-b, modular-p, modular-s, nonlethal, shove, trip. «Modular (B, P, or S)» è la sotto-scelta: tre opzioni distinte (slug `modular-b/-p/-s`, come `versatile-p`; la scheda li mostra «Modular B», «Modulare B» con `formatTraitLabel`).
- `src/utils/mindSmithWeapon.ts`: `getMindForgeTraits(character)` legge le due scelte e le aggiunge ai tratti dell'arma mentale (`getMindWeapon`), dopo quelli della forma, senza duplicati e scartando valori non validi. Sotto il livello 4 i tratti non compaiono ma le scelte restano in `choices` (invariante del builder).
- Etichette: EN in `foundryOptionLabelEn` (`featChoiceLabels.ts`), IT in `foundryOptionLabelTranslationsIt` (nomi dei tratti come in `TRAIT_IT`: Lotta, Modulare (contundente/perforante/tagliente), Non letale, Spinta, Sgambetto). Titoli degli slot EN/IT in `en.ts`/`it.ts` + `choicePrompt()`.

## Punto 2: Malleable Mental Forge e danno giornaliero
- `src/utils/featDailyPicks.ts` (`listFeatDailyPicks`): per `malleable-mental-forge` due scelte giornaliere (`malleableForgeTrait1/2`, `kind: 'daily'`, stesse 7 opzioni con `optionLabels` EN/IT, nessun default) nel pannello situazionale, salvate in `choiceMap`. Regola: **slot per slot** il tratto giornaliero sostituisce quello di Mental Forge; senza scelta giornaliera resta quello di Mental Forge. Sotto il livello 8 la voce non compare e i tratti sono quelli di Mental Forge (la scelta giornaliera resta salvata).
- Tipo di danno giornaliero della Dedizione: **spostato nel pannello** (flag `mindWeaponDamage`, `noPickIsDefault`, valore sempre presente, predefinito contundente). Il secondo ChoiceSet della Dedizione è stato tolto (non resta un doppione della scelta, come da regola del pannello). Compatibilità: i salvataggi con il vecchio secondo valore (`choices[1]`) restano letti (`getMindWeaponDamageType`: pick del pannello, poi `choices[1]`, poi contundente). Conseguenza: ora l'arma compare appena è scelta la forma (prima serviva anche il tipo di danno).
- `SituationalEffectsPanel.tsx`: una riga in più, `slotLabel` (nuovo campo opzionale di `FeatDailyPick`) mostrato dopo il nome del talento per distinguere «primo/secondo tratto» e «danno dell'arma mentale».

## Prove (test)
`src/utils/mindSmithWeapon.test.ts` (sezione M2): 7 opzioni e etichette IT; due tratti nei tratti dell'attacco (d6 + trip + modular-s → `finesse, trip, modular-s`); ripetuti/non validi scartati; sotto il livello 4 niente tratti e `choices` invariate, a livello 4 tornano; Malleable sostituisce (due slot, un solo slot, nessuna scelta, valore non valido); sotto il livello 8 invariato e `choiceMap` salvato; pannello: due voci giornaliere, cambio → tratti cambiano, doppio `recalculateCharacter` stabile e `choiceMap` conservata, azzerando torna il tratto di Mental Forge; senza Malleable il pannello non offre i tratti; tipo di danno (pick, ripiego `choices[1]`, valore non valido → contundente, ricalcolo). `featPlanChoices.stringsIt.test.ts`: titoli e opzioni EN/IT dei due slot e della forma (il vecchio test sullo slot `mindWeaponDamage` è stato riscritto: lo slot non esiste più, per scelta del brief).

## Limiti e decisioni
- **Traduzioni IT**: «Forgia Mentale» e «Forgia Mentale Malleabile» già in `feats.it.json`; usati. Nuove stringhe: «Forgia Mentale: primo/secondo tratto dell'arma», «Modulare (contundente/perforante/tagliente)»; «Arma mentale» come da brief. Da confermare dall'utente.
- **Modular**: il tratto `modular` permette di cambiare tipo di danno a ogni Colpo; il tratto sull'arma c'è, ma non c'è un selettore per-Colpo (il tipo di danno è comunque il pick giornaliero). Solo testo/tratto.
- Il testo di aiuto del pannello (`situational.dailyPicksHint`) è generico («Scegli il tipo di danno del giorno; senza scelta la resistenza non si applica»): per i tratti non è preciso, non modificato (fuori area).
- Ritraining di una settimana per cambiare Mental Forge: non modellato (si cambia la scelta nel selettore, come per gli altri talenti).
- Nessun test DOM del pannello: la riga viene verificata solo tramite `listFeatDailyPicks`.

## File toccati
`src/utils/mindSmithWeapon.ts` (+ `.test.ts`), `src/utils/featDailyPicks.ts`, `src/data/featSupplementRules.ts`, `src/data/translations.ts`, `src/utils/featChoiceLabels.ts`, `src/utils/featPlanChoices.ts` (+ `featPlanChoices.stringsIt.test.ts`), `src/i18n/en.ts`, `src/i18n/it.ts`, `src/components/desktop/SituationalEffectsPanel.tsx` (una riga, fuori elenco ma necessaria per `slotLabel`), `docs/LEZIONI-AGENTI.md` (una riga), questo report.

## Verifiche
`npx vitest run` su mindSmithWeapon, featPlanChoices.*, archetypeLabels, auditClassPromotion, choiceLabel, featChoice*, situational*, initiativeSubstitution, archetypeDomainFeats, featOptionPicks, kineticistFeats, recalcDefenses, spellDamageMaterial, geomancer/terrainAttunement: verdi (le due ultime erano rosse per bundle dati vecchio nel worktree, rigenerato). `npx tsc -b` 0 errori; eslint sui file toccati 0 problemi; `check:delegato` vedi messaggio. Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
- Scheda con Mind Smith Dedication (liv. ≥ 2): nel selettore del talento c'è solo «Forma dell'arma mentale» (niente più tipo di danno); nel pannello situazionale compare «Dedizione del Fabbro Mentale (danno dell'arma mentale)» con le 3 opzioni e nessuna voce vuota; cambiandola il Colpo «Arma mentale» cambia tipo di danno.
- Con Forgia Mentale (liv. ≥ 4): due slot «Forgia Mentale: primo/secondo tratto dell'arma» con 7 opzioni (1440 e 375 px); scelti due tratti, la scheda dell'arma mentale li mostra tra i tratti (es. «Sgambetto», «Modulare S»).
- Con Forgia Mentale Malleabile (liv. ≥ 8): nel pannello due righe «(primo tratto)/(secondo tratto)» con «— nessuna —» e i 7 tratti; scegliendone uno i tratti dell'arma cambiano subito, azzerando tornano quelli della Forgia.
