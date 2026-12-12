# Bug minori (21 novembre): B500, B467, B466, B490, B509, B719, B604, Patto Daimonico, impulsi

Branch `claude/peaceful-franklin-c0b017` (base `lavoro/migliorie-6`), PR in bozza #126, un commit per punto.

**Correttivo dopo la revisione di #126** (1 media, 4 basse):
1. B500: l'ordine dell'array è l'ordine di acquisto, non di investitura. Nuovo campo `EquippedItem.investedAt` (contatore `nextInvestedAt` messo da `toggleItemInvestment` e dal pulsante di GearPanel, tolto con la spunta); `applyApexItem` ordina per `investedAt`; dati vecchi senza il campo: vale l'array (vengono prima di chi ha `investedAt`). Test: Cintura poi Corona, investo Corona poi Cintura → resta la Corona.
2. Un apice soppresso dalla forma (Vapor Form / Body of Air) resta il primo investito: il secondo non lo sostituisce. Test in `armorFormEffects.test.ts` (5b).
3. B604: `dice-vendor-*.js` (~2,6 MiB) ora è in precache (tolto da `globIgnores`, tolta la rotta runtime): precache ≈ 11,4 MiB (calcolato, non rimisurato in locale: la build gira in CI).
4. B490: «corretto in parte»; la doppia resa del +1 TS dell'Aura di Vita è la voce nuova B728 (aperta, da verificare).
5. «Daemon Form» = «Forma Daimonica» (prima «Forma di Demone», uguale a Demon Form); glossario aggiornato.

| Punto | Esito | Commit | Cosa è cambiato |
|---|---|---|---|
| B500 | corretto | a9a19122f | `applyApexItem` (equipmentRules.ts) usa il primo oggetto apice investito dell'elenco equipaggiamento (non c'è un campo «data di investitura»: l'ordine dell'array è il proxy). Test aggiornati (Belt/Crown, Heroic). |
| B467 | corretto | dbb7ef794 | `parseAttackEffects` (monsterAbilityGlossary.ts): «Push or Pull 5 feet» dà le due voci push e pull, stessa distanza. La resa italiana già gestiva «o». |
| B466 | NON fatto | - | Serve una voce nuova in `allyBuffCatalog.ts` (la variante Lingering Composition), file vietato dal brief: lo farà la sessione delle aure. Registro annotato. |
| B490 | già corretto | 091ef776d | L'etichetta passa da `signedModifierValue` (B532): con i selettori reali dell'Aura (`land-speed`,`fly-speed`) dà «+3 m». Aggiunto solo il test. La seconda parte del bug (+1 TS dell'Aura di Vita mostrato due volte) NON verificata. |
| B509 | corretto | 696165428 | Non era un doppione identico: «Zephyr Hawk» (Monster Core) e «Zephyr Hawk (BB)» (Beginner Box). `dedupeByName` ora unisce «X (BB)» e «X» preferendo la non-BB. Effetto: Summon Animal R1 passa da 39 a 36 voci (test aggiornato). |
| B719 | corretto | 2532fe54e | `fixKnownFeatDescription` (errataSystem.ts), chiamata da `transformFeat`: «surging splash (mental)» → «(bludgeoning)». |
| B604 | corretto | bc4a6abc3 | vite.config.ts: precache di `assets/dice-box/**/*.{json,jpg,wasm}` + rotta runtime CacheFirst `pf2e-dice-vendor` (il chunk della libreria era escluso dal precache e senza rotta: senza di esso i dadi offline non partono). Precache: 152→156 voci, 8763,55 KiB dopo (prima ≈ 8273 KiB, calcolato dalla dimensione dei 4 file, +~490 KiB). Non provato offline nel browser. |
| Patto Daimonico | corretto | b5f6c83b5 | `Daemonic Pact` = «Patto Daimonico», `Demonic Pact` resta «Patto Demoniaco»; coppia tolta dalla whitelist; riga nel GLOSSARIO-IT (il glossario lascia «daemon» invariato per le creature: «daimonico» è l'aggettivo del rituale, deciso dal coordinatore). |
| impulsi | corretto | 92eccc245 | Nuova progressione `impulse-proficiency` in classAbilityProgressions.ts; `getImpulseProficiencyRankForLevel` la legge con `getProgressionValue`. Test su tutti i livelli 0-25 contro la vecchia soglia. |

## Verifiche
- Test mirati dei file toccati: verdi.
- `tsc -b`: verde (dopo l'interruzione per l'aggiornamento di Windows `node_modules` risultava integro).
- Lint dei file toccati: 0 errori (4 warning preesistenti).
- Suite completa, `check:delegato --audit`: vedi sotto.

## Da ricontrollare nel browser
- Offline: dopo la prima visita, svuotare la rete e tirare un dado (tema + libreria dadi).
- Selettore «Evoca Elementale» R5 aria: una sola riga «Falco Zefiro».

## Lezione nuova
Nessuna.
