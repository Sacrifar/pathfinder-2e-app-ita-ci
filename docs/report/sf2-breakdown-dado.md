# sf2-breakdown-dado: una sola fonte del dado nel riepilogo del danno

Branch `lavoro/sf2-breakdown-dado` (base `lavoro/seguiti-finali-2`), nessun push.

## Esito

1. **Riepilogo del danno = tiro** (4f27d1b1d). `calculateDamageBreakdown` (la riga del Colpo sulla scheda, la stampa, l'anteprima delle opzioni) legge ora i dadi da una sola fonte, la nuova `getWeaponDiceProfile` in `weaponCalculations.ts`, che chiama `calculateWeaponDamage` (il tiro) e ne ricava il numero di dadi dell'arma, il dado della presa e i dadi di striking. Il riepilogo non ricalcola più tratto two-hand, Giostra, Studio del Magus, Humble Strikes, né la progressione automatica: `getGripWeaponDamage` usa la stessa funzione. Il `total` della scomposizione ha lo stesso bonus fisso del tiro.
2. **Pulizia** (12ce511cb): tolti il parametro `hands` di `getFighterStrikeModifiers` e `weaponGripDamage` (la versione pura, solo tratto); `fighterStrikeModifiers.ts` torna a leggere il dado dal `damage` dell'arma che riceve (se lo dà `getGripWeaponDamage`, come fa `weaponOptionalModifiers.ts`). I test che li usavano sono passati a `getGripWeaponDamage` con valori letterali (`sf2GuerrieroPresa`, `sf2JoustingPresa`): nessuna copertura persa.

## Differenze trovate tra le due funzioni (prima della correzione)

Probe su 40 casi (Guerriero, Barbaro in Furia, Ladro Furfante, Magus, Esemplare, armi a una/due mani, rune, bonus, condizioni, progressione automatica 1-20); tutto il resto coincideva.

| | Tiro (`calculateWeaponDamage`) | Riepilogo (prima) | Corretto |
|---|---|---|---|
| Dado: Shield Warfare, Everstand Stance | sì (Boss d6 → d8 → d10) | no (d6) | sì, dalla fonte comune |
| Dadi con la progressione automatica dei bonus | tabella di GM Core: due dadi dal 4°, tre dal 12°, quattro dal 19° («Devastating attacks») | `floor(livello / 6)` al massimo 3: sbagliato ai livelli 4, 5 (1 dado invece di 2) e 18 (4 invece di 3) | sì |
| Bonus fisso: piatto delle capacità di classe (Arcane Cascade...) | sommato con `sumStrikeFlat` | mostrato nella riga ma non in `total` | `total` lo include con `sumStrikeFlat` |
| Danno extra personalizzato (piatto) | non incluso (la finestra dadi lo aggiunge a parte) | incluso in `total` | incluso nel `total` (ripristinato dopo l'unione, vedi sotto: il `total` è il piatto che si tira davvero con la finestra). Nella riga: di un altro tipo si vede a parte (`+2 fire`); dello stesso tipo dell'arma la riga lo somma al modificatore principale (`1d8+3`), che è coerente con il tiro vero: la finestra dadi aggiunge il piatto extra al danno completo (`WeaponsPanel` `fullDamage`: `1d8 + 1 + 2`); `calculateWeaponDamage` da solo dà `1d8 + 1`. Com'era (test che lo fissa) |
| Rune di striking di Cuore della Foresta (Radici e Rampicanti) | **incluse** (il tiro non conosce l'eccezione) | escluse | invariato: vedi la domanda sotto |
| Dado, bonus fisso (forza, specializzazione, Furia, bonus di stato, penalità, Ladro, armi a distanza/propulsive) | uguale | uguale | uguale |

## Cambio di comportamento visibile

- **Progressione automatica dei bonus attiva**: la riga del danno sulla scheda cambia ai livelli **4 e 5** (da 1 dado a 2 dadi dell'arma: prima mostrava un dado in meno del tiro) e al livello **18** (da 4 dadi a 3: mostrava un dado in più). Il tiro era già giusto.
- **Scudo**: la riga del danno del Boss, delle Punte e del Bash dello scudo mostra ora il dado che il tiro usa con Shield Warfare ed Everstand Stance (prima il dado di base).
- **Arcane Cascade**: il `total` interno guadagna il piatto della cascata (la riga lo mostrava già).

## Domanda aperta (file fuori elenco)

**Cuore della Foresta**: il talento dice che gli attacchi «don't gain additional damage from striking runes». Il riepilogo lo rispetta (escluse); il tiro (`calculateWeaponDamage` in `pf2e-math.ts`) no. Percorso vero: Radici e Rampicanti sono un Colpo `unarmed`, e `resolveUnarmedRunes` (`fistStrike.ts`, usata da `getStrikeLine` e dalla finestra dadi) dà loro le rune dei Fasce (Handwraps of Mighty Blows) senza escludere le rune di striking; poi `calculateWeaponDamage` aggiunge i dadi (4d8 con greater striking → `6d8`) e con la progressione automatica a 12° lo stesso. Il riepilogo mostra `4d8` (eccezione locale in `damageBreakdown.ts`). Il probe usava un'arma sintetica con l'id `stance-forest-roots` e le rune passate a mano; la conclusione sul percorso vero viene dalla lettura di `resolveUnarmedRunes`, non da una prova sulla scheda. Per una sola fonte serve che il tiro conosca l'eccezione (modifica a `pf2e-math.ts` o a `resolveUnarmedRunes`: da chiedere); con la progressione automatica il testo dice «striking runes»: da decidere se vale anche per i bonus automatici.

## Correzione dopo l'unione: il danno extra personalizzato torna nel `total`

Dopo l'unione `weaponCustomOptionsIntegration.test.ts` («danno extra a dadi e flat tipizzati compaiono sempre nel testo») era rosso: si aspetta che `total` salga di 2 con un extra piatto «2 cold» (3 invece di 5). Avevo tolto il piatto extra dal `total` per allinearlo a `calculateWeaponDamage`, che non lo include. Prove: grep sui lettori di `total` (`breakdown.total`, `.total` dei riepiloghi del danno): l'unico lettore di produzione è `DamageBreakdown.tsx`, che non è importato da nessuna parte (solo commenti in `GlobalDiceDisplay.tsx` lo citano); gli altri sono test. Quindi non c'è un lettore sfuggito, ma tenere l'extra nel `total` è comunque la scelta migliore: la finestra dadi lo aggiunge al danno completo (`WeaponsPanel` `fullDamage`), quindi `total` = il piatto che si tira davvero e coincide con la riga (`1d8+3`). **Ripristinato il comportamento precedente** (`customExtraFlat` di nuovo nel `total`), nessuna asserzione indebolita; aggiornato il mio test (`1d8 + 3`) e il suo commento. Il bonus fisso del confronto con `calculateWeaponDamage` resta quello senza extra (i casi di coincidenza non hanno extra).

## Il `total` interno non si vede

Il `total` di `DamageBreakdown` non è visibile a schermo: il componente `DamageBreakdown.tsx` non è importato da nessuna parte e la riga del Colpo usa `formatDamageInline`, che ricostruisce il testo dai componenti. Il `total` è tenuto uguale al bonus fisso del tiro per coerenza e per i test, ma nessun utente lo legge; le differenze visibili sono quelle della riga (dadi, progressione automatica, scudo).

## Il bonus fisso non è ancora una fonte unica

I dadi hanno una sola fonte. Il bonus fisso no: la scomposizione lo elenca voce per voce (forza, specializzazione, Furia, capacità di classe, bonus e penalità) e il `total` è risommato da quelle voci con le stesse funzioni che chiama il tiro (`getWeaponSpecializationDamage`, `getRageStrikeDamage`, `sumStrikeFlat`, `getBuffBonus`...), non letto dal tiro: nulla in produzione legge il `total` e prenderlo dal tiro renderebbe il test una tautologia. Una vera fonte unica del bonus richiede che il tiro esponga le sue parti: è la stessa domanda su `pf2e-math.ts`.

## File toccati

`src/utils/damageBreakdown.ts`, `weaponCalculations.ts` (`getWeaponDiceProfile`), `weaponJousting.ts` (tolta `weaponGripDamage`), `fighterStrikeModifiers.ts` (tolto `hands`), `weaponOptionalModifiers.ts` (solo un commento ormai falso); test: `sf2BreakdownDado.test.ts` (nuovo, 29), `sf2GuerrieroPresa.test.ts`, `sf2JoustingPresa.test.ts` (casi spostati su `getGripWeaponDamage`); questo report. `pf2e-math.ts` non toccato. Nessun tipo, nessun CSS.

## Prove

- Test scritti prima: `sf2BreakdownDado.test.ts` aveva **4 test rossi su 28** (il 29° è il piatto extra dello stesso tipo, aggiunto in chiusura) prima della correzione: Boss in Everstand (d6 invece di d8/d10), Bash con Shield Warfare (d4 invece di d6), progressione automatica ai livelli 4, 5, 18, Arcane Cascade (`total` 1 invece di 2); i 24 casi di coincidenza (bastarda 1H/2H, Lancia, striking, bastone con Humble Strikes, bastone del Magus, specializzazione, bonus personalizzato, forza, armi a distanza e propulsive, Ladro, bonus di stato, Spossato, Furia, progressione a 12°...) erano già verdi e restano guardie. I casi rossi hanno valori letterali (dadi attesi) per non essere tautologici, e dopo la revisione anche i casi di coincidenza più esposti (Humble Strikes `1d6`/`1d10`, bastone del Magus `1d6`/`1d8`, greater striking `3d8`: il confronto col tiro da solo sarebbe vero per costruzione; il confronto del bonus fisso resta); il confronto parte dalla riga della scheda (`getStrikeLine(...).damageText`) e dal tiro con i tratti e le rune che la finestra usa.
- «Bonus fisso» nei test = tutto il piatto del Colpo: il modificatore dello stesso tipo, quelli di altro tipo e quello di precisione (che la riga mostra a parte) sommati; i dadi extra (rune di proprietà) e il danno extra personalizzato non ne fanno parte.
- Verificato che `importCycles` resta verde con il nuovo import (`damageBreakdown.ts` → `weaponCalculations.ts`).

## Comandi eseguiti

`npm install`, `npm run generate:pf2e-data`; vitest (3 fork), un comando alla volta: `sf2BreakdownDado` + `damageBreakdown` + `importCycles` (47 verdi), poi 132 file / 3172 test (3 skipped già presenti): fighter*, monk*, exemplar*, sf2*, weaponOptionalModifiers, championBlessings, inventor*, classFeatureStrikes, importCycles, rawFeatsReads, featSlug*, WeaponsPanel e stampa, `__reference__`, strikeData, situational*, rogue*, optionalRoll*, guardian*, magus*, weaponCalc*, damageBreakdown, pf2e-math, hooks, gunslinger*, strikeMap, barbarian*; `tsc -b` 0 errori; `eslint` 0 problemi sui file cambiati; `check:delegato --base lavoro/seguiti-finali-2 --allow` dei 9 file (5 sorgenti, 3 test, report): VERDE (esito completo nel messaggio al coordinatore).

## Non verificato

- Le schermate (vedi sotto): nessun browser. Suite completa non eseguita.
- Più capacità di classe con bonus piatto dello stesso tipo bonus nello stesso Colpo: il `total` le impila come il tiro (`sumStrikeFlat`), le righe della scheda le mostrano ancora una per una (somma grezza nella riga): nessun caso reale trovato nel probe, non testato.

## Da ricontrollare nel browser

La scomposizione del danno si vede in tre punti (tutti passano da `calculateDamageBreakdown` / `formatDamageInline`; grep su `*.ts` e `*.tsx`: `getStrikeLine` è usata da `WeaponsPanel` e da `printStrikes.ts`; `WeaponsPanel` chiama anche direttamente `calculateDamageBreakdown` per l'anteprima delle opzioni; la scheda mobile non importa `WeaponsPanel` direttamente: se mostra il pannello armi lo fa in un altro componente, da guardare a 375 px), a 1440 e a 375 px:
1. **Scheda armi** (`WeaponsPanel`, riga del danno di ogni arma): Guerriero con Shield Warfare + Everstand Stance e Boss dello scudo: la riga dice `1d10`; Lancia a 1H `1d6`, a 2H `1d8`; con la progressione automatica attiva ai livelli 4/5 e 18 i dadi della riga coincidono con quelli del tiro nella finestra dadi.
2. **Foglio di stampa** (righe dei Colpi: `printStrikes.ts` → `getStrikeLine`): stessi dadi della scheda.
3. **Anteprima delle opzioni dell'arma** (`WeaponsPanel` dialog, anteprima `formatDamageInline`): stesso dado dopo un passo di dado personalizzato o un'altra opzione.
Controllare anche che il testo della riga non vada a capo in modo diverso (nessun CSS toccato).

## Advisor

2 consultazioni.
1. Prima di scrivere: un solo helper in `weaponCalculations.ts`, dado dal tiro, scomposizione e componenti corretti non solo `total`, probe allargato sul bonus fisso, test con valori letterali e dalla riga della scheda per non essere tautologici, Cuore della Foresta come domanda, tabella ABP di GM Core verificata, pulizia con grep su tutto `src`.
2. In chiusura (lavoro già committato): corretti la conclusione su Cuore della Foresta (ora dal percorso vero, `resolveUnarmedRunes`), la dichiarazione che il bonus fisso non è una fonte unica, un commento falso in `weaponOptionalModifiers.ts`, la frase sul piatto extra dello stesso tipo (con un test) e l'elenco dei punti dove si vede il riepilogo (grep anche su `*.ts`).
