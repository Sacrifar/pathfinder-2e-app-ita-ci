# Lotto D2: Mind Smith (B110) e Magia del Sangue d'archetipo (B209)

## Esito
- **Mind Smith**: M1, M2 (Mental Forge / Malleable Mental Forge) e parte di M3 (Visione Metallica, Proiettili Mentali) erano già nel codice (`780e10bf4`, `8829f4427`); il registro era rimasto indietro. Aggiunto qui il resto di M3 che cambia l'arma: **Runic Mind Smithing**, **Advanced Runic Mind Smithing** e **Ghost Blade**.
- **Magia del Sangue d'archetipo / Crossblooded**: la Dedizione sola non dà Blood Magic (era già così, `0c8b2574b`). **Correttivo della revisione**: con Advanced Blood Potency un archetipo può prendere Crossblooded Evolution («You know the blood magic effect of that bloodline»): `getSecondaryBloodline` ora accetta anche la Dedizione attiva e `knownBloodlines` mette in elenco il solo lignaggio di Crossblooded (modificatori opzionali inclusi). Test slug e `_id` in `sorcererBloodMagicEffects.test.ts`.
- Secondo correttivo: per l'archetipo, Crossblooded con lo stesso lignaggio della Dedizione («Choose another bloodline») non dà nulla (`getSecondaryBloodline` → undefined); test slug e `_id`.
- Correttivo: «Tocco Spettrale» (glossario); la scelta della runa non è offerta senza arma mentale; test con Mind Projectiles (danno extra della runa su entrambe le forme) e `_id` Foundry.

## Mind Smith: cosa fa il codice nuovo
- `src/utils/mindSmithWeapon.ts`: `getMindRuneOptions`, `getMindWeaponRune`, `isGhostBladeOn`, `getMindWeaponRunes`.
  - Runic Mind Smithing (liv. 10): runa del giorno tra corrosiva, infuocata, gelida, folgorante, tonante, vitalizzante. Advanced (liv. 16): aggiunge le forme maggiori e sacra/sacrilega. Senza scelta nessuna runa.
  - Ghost Blade (liv. 4): interruttore di scelta del momento, spento di default, che dà `ghostTouch` all'arma mentale (anche alla forma a distanza).
- `src/utils/featDailyPicks.ts`: la runa è una scelta giornaliera del pannello situazionale, Ghost Blade un interruttore (`kind: 'option'`).
- `src/utils/strikeData.ts`: le rune arrivano alle Strike dell'arma mentale (nome, danno da runa nel dettaglio).
- Builder: la scelta resta salvata anche sotto il livello del talento o senza il talento avanzato; si ignora in lettura e non si cancella (test).
- Test: `src/utils/mindSmithRunes.test.ts` (5 test).

## Verificato sulle regole
- Testo completo dei JSON: `runic-mind-smithing`, `advanced-runic-mind-smithing`, `ghost-blade`, `sorcerer-dedication` («You don't gain any other abilities from your choice of bloodline»: quindi **nessuna** Magia del Sangue del lignaggio dalla Dedizione, solo gli effetti dei talenti), `basic/advanced-blood-potency`, `crossblooded-evolution`.
- **Non riletti sui manuali .txt**: non ho consultato `Manuali txt` (i JSON portano il testo completo); da ricontrollare se serve.

## Non modellato (dichiarato)
- Runic Mind Smithing: il limite di rune («conta nel massimo come al solito») non è controllato: l'arma mentale non ha rune di potenza, quindi non c'è un limite da confrontare. Il cambio di runa a 10 minuti di Advanced è la stessa scelta giornaliera modificabile.
- **Mind Shards** (cono 15 piedi, danno mentale, TS contro CD maggiore), **Just the Tool**, **Malleable Movement**: restano azioni descrittive, il danno è nel testo del talento. Non fatti in questo lotto.
- Crossblooded: senza lignaggio secondario scelto vale la stirpe primaria (decisione già documentata e testata, `3cd1d732a`); il secondario si offre solo se scelto. Lo registro come comportamento voluto.

## Comandi
- `npx vitest run src/utils/mindSmithRunes.test.ts src/utils/mindSmithWeapon.test.ts` → 35 passati.
- `npx vitest run src/utils/sorcererBloodMagicEffects.test.ts sorcererCrossblood.test.ts archetypeSpellFeats.test.ts` → 62 passati.
- `tsc -b`, lint, `check:delegato` e suite completa: in CI sulla PR (vedi sotto).

## Termini nuovi per il glossario
- Nessuno nuovo. Le etichette inline del pannello: «runa dell'arma mentale», «Tocco Spettrale per 1 minuto (una volta all'ora)»; i nomi delle rune vengono da `weaponRunes.ts` (già IT).

## Da ricontrollare nel browser
- Scheda con Mind Smith (Dedizione + Runic Mind Smithing al 10, Ghost Blade al 4): nel pannello situazionale compaiono «runa dell'arma mentale» (scelta) e l'interruttore di Ghost Blade; in Armi la Strike «Arma mentale» mostra la runa e il suo danno extra.

## Decisioni richieste
- Mind Shards come azione con tiro di danno e CD: farlo in un lotto a parte?
