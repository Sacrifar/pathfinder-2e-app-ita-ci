# sf2-bonus-fisso: una fonte sola del bonus fisso del danno

Branch `lavoro/sf2-bonus-fisso` (base `lavoro/seguiti-finali-2`), nessun push.

## Esito

- **`getWeaponDamageParts`** (`pf2e-math.ts`) è la fonte unica delle parti del danno di un Colpo: dadi (propri, dado della presa con tutti i passi, dadi e grado di striking) e **bonus fisso** diviso in caratteristica (con la decisione: Forza, Destrezza del Ladro, mezza Forza propulsiva, nessuna), specializzazione, Furia, piatto delle capacità di classe (voce per voce e impilato come nel tiro), bonus e penalità netti, bonus personalizzato, e la loro somma. `calculateWeaponDamage` ora **solo formatta** le parti (`formatWeaponDamage`): il testo del tiro resta identico (fissato con valori letterali prima del refactor).
- **Il riepilogo** (`calculateDamageBreakdown`) legge dalle parti tutti i numeri (dadi, striking, caratteristica e la sua etichetta, specializzazione, Furia, capacità di classe, bonus netti, bonus personalizzato) e li elenca una per una; il suo `total` è `formatWeaponDamage(dadi, parti.fixed + danno extra personalizzato)`. Tolto il calcolo parallelo (le sue chiamate a `getRageStrikeDamage`, `getWeaponSpecializationDamage`, `getBuffBonus`, `usesThiefDexDamage`, `weaponDamageUsesStrength`...).
- `getWeaponDiceProfile` (`weaponCalculations.ts`) legge dalle parti e non interpreta più il testo del tiro.
- `getWeaponAbilityDamage` ora è il valore di `getWeaponAbilityDamageParts` (valore + decisione): l'etichetta del riepilogo e il numero vengono dalla stessa decisione (prima il riepilogo rifaceva i controlli su ranged e thrown con i tratti in minuscolo).

## Le parti rimaste fuori dal tiro (dichiarate, non tradotte in una seconda funzione)

1. **La divisione per tipo di bonus** (stato, circostanza, oggetto, resto) delle righe viene ancora da `calculateActiveModifiers`: è solo come si elencano i bonus netti (il numero netto è delle parti: la riga «resto» assorbe la differenza), non un secondo calcolo del numero.
2. **Il piatto delle capacità di classe** (decisione del coordinatore: oggi le righe restano così; se un dato introdurrà due piatti dello stesso tipo, le righe vanno mostrate già impilate): le righe lo elencano voce per voce (somma grezza), il `total` e le parti lo impilano come il tiro (`sumStrikeFlat`: di ogni tipo di bonus conta il più alto). Non sono riuscito a costruire un caso con due piatti dello stesso tipo bonus (circostanza/stato/oggetto) in un Colpo (nessuna capacità di classe nel codice lo produce: solo regole dei dati lo potrebbero): se capitasse, la somma delle righe supererebbe il `total`. Nessuna seconda funzione di impilamento scritta.
3. **Il danno extra personalizzato** non è nel tiro (la finestra dadi lo aggiunge): resta fuori dalle parti e il riepilogo lo somma al suo `total`.

## Prove

- **Prima del refactor** (ordine voluto): i test del testo del tiro (15 casi con valori letterali) e quelli del riepilogo (`total` = testo del tiro, somma delle righe = bonus fisso, dadi della riga, etichette) erano **verdi sul codice vecchio**; erano **rossi solo i 17 test delle parti** (`getWeaponDamageParts` non esisteva).
- **Revisione (2 basse sui test, corrette)**: (1) la riga della scheda ora è confrontata davvero: tolti i dadi, i numeri con segno del testo (anche il piatto di un tipo a parte, es. `+1 force`) sommano al bonus fisso delle parti, per ogni caso; l'asserzione che controllava solo la fixture (`k.parts.fixed`) è tolta. (2) Casi nuovi sulle parti, con valori letterali: runa di striking, maggiore e suprema (`ownDice`, `die`, `strikingDice`, `strikingGrade`, `diceCount`: 1d8 → 2d8/3d8/4d8), arma con più di un dado proprio (grado sì, dadi no), progressione automatica (2 dadi dal 4, 3 dal 12, 4 dal 19, e la runa nello slot non si somma), Colpo senz'armi (Pugno d4: `1d4 + 4` con Forza 18, 2d4 con striking), Spossato 2 su Colpi che non usano la Forza (arco corto e Ladro Furfante con Destrezza: penalità 0, tiro `1d6 + 4`) contro il Colpo di Forza (−2). Mutazione: grado di striking forzato a 0 nelle parti → 4 dei nuovi test rossi; ripristinato.
- Dopo: 70 test (`sf2BonusFisso.test.ts`) verdi. I casi hanno **valori letterali per ogni parte**: Furia (spada lunga 1d8 + 3: Forza 1 + Furia 2; pugnale agile: Furia dimezzata 1), specializzazione (esperto +2 e maggiore +6), arma propulsiva (Forza 18: +2; Forza 8: −1 intero), arma a distanza non propulsiva (nessuna Forza), Arcane Cascade (+1 di classe), bonus personalizzato (+3), bonus di stato (+2), Spossato con Forza 18 (penalità −2), Ladro con Destrezza (+4), Forza 18, Boss con Shield Warfare ed Everstand, bastone con Humble Strikes, e il danno extra personalizzato (stesso tipo: tiro `1d8 + 1`, riepilogo `1d8 + 3`; altro tipo e dadi; con Furia e bonus personalizzato: tiro `1d8 + 6`, riepilogo `1d8 + 8`). Per ogni caso: parti, testo del tiro, `total` del riepilogo, somma delle righe, etichetta della caratteristica; passano dalla riga della scheda (`getStrikeLine`) e dal tiro con i tratti e le rune della finestra.
- **Prima/dopo su tutto il catalogo** (sweep non committato, funzioni presenti da entrambe le parti: `calculateWeaponDamage`, `calculateDamageBreakdown`, `formatDamageInline`, `getStrikeTraits`): tutte le armi con dadi (989) × 2 prese × 6 personaggi (Forza 18, Forza 8, Barbaro in Furia, Ladro Furfante con Destrezza, Magus in Arcane Cascade, Spossato) = **11867 combinazioni**, eseguito con i tre file sorgente della base e poi con i miei: **zero differenze** nel testo del tiro, nella riga del riepilogo (`formatDamageInline`) e nel `total`. Il refactor non cambia niente di visibile, nemmeno dove il vecchio riepilogo rifaceva i controlli su arma a distanza, lanciata, propulsiva e agile con i suoi confronti in minuscolo.
- **Il riepilogo segue le parti** (mutazione): ho sommato 1 alla Furia dentro `getWeaponDamageParts`: **63 test su 65** diventano rossi insieme (testo del tiro, parti, `total`, righe, somma, etichette, righe intere); ripristinato. Nessun calcolo parallelo che «concorda per caso».
- Giavellotto lanciato aggiunto ai casi letterali: con Forza 18 la Forza intera (+4), in Furia nessuna Furia (è un Colpo a distanza), il riepilogo uguale.
- Le righe una per una, con valori letterali (3b): Furia `+2` (spada lunga) e `+1` (pugnale agile dimezzata), specializzazione `+2` e `+6`, propulsiva `+2` e `-1`, Arcane Cascade `+1` con il tipo `force`, bonus personalizzato `+3`, danno extra `+2` con il suo tipo (`fire`), bonus di stato `+2`, Spossato `-2` come riga «Penalities»; e tre righe intere della scheda (`1d8+1 slashing +1 force`, `1d8+2 piercing`, `1d8+3 slashing`).
- Un danno senza dado non ha parti (`getWeaponDamageParts` null) e il tiro lo restituisce com'è.
- Nessuna regressione: batch mirato 168 file / 3740 test verdi (damageBreakdown*, sf2Breakdown*, weaponCustomOptions*, baseRunes, strikeData, `__reference__`, WeaponsPanel, importCycles, classFeatureStrikes, runesmith, thaumaturge...); `tsc -b` 0.

## File toccati

`src/utils/pf2e-math.ts` (`getWeaponDamageParts`, `formatWeaponDamage`, `getWeaponAbilityDamageParts`, `WeaponDamageParts`), `damageBreakdown.ts`, `weaponCalculations.ts`, `sf2BonusFisso.test.ts` (nuovo, 70), questo report. Nessun tipo, nessun CSS, nessun dato.

## Non verificato

Browser (la riga del danno nel pannello armi, la stampa e l'anteprima delle opzioni a 1440 e 375 px: stesso testo di prima, provato sul calcolo) e suite completa.

## Da ricontrollare nel browser

La riga del danno di ogni arma (pannello armi desktop e mobile), il foglio di stampa e l'anteprima delle opzioni dell'arma: **invariate** rispetto a prima del lavoro, con la Furia, la specializzazione, un'arma propulsiva, l'Arcane Cascade e un danno extra personalizzato.

## Advisor

Prima: 1 consultazione prima di scrivere (ordine dei test: testo del tiro fissato per primo e verde, solo l'API delle parti rossa; una funzione che dà le parti e il tiro solo le formatta; `getWeaponDiceProfile` che legge le parti; l'etichetta della caratteristica dalla stessa decisione; il `total` col danno extra fuori dal tiro; i due punti fuori dal tiro da dichiarare). Dopo (a lavoro committato): 2 consultazioni in tutto; la seconda ha chiesto di provare che la riga della scheda non cambia (sweep prima/dopo su 11867 combinazioni: zero differenze), di asserire le righe una per una con i tipi, di provare che il riepilogo segue le parti (mutazione: 63 test su 65 rossi insieme), di fissare righe intere della scheda e il giavellotto lanciato, e di dichiarare in testa le parti fuori dalla fonte (sopra).

Esito del check: `check:delegato --base lavoro/seguiti-finali-2 --allow` dei 5 file (pf2e-math, damageBreakdown, weaponCalculations, sf2BonusFisso.test, report): vedi il messaggio al coordinatore.
