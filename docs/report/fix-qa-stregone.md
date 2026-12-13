# Fix QA Stregone (BRIEF U): F-1, F-3, F-10

Branch `claude/fix-qa-stregone` da `origin/lavoro/migliorie-6` (7c9d8e523). Fonte: `qa-insieme-7c9d8e523.md`.

## Esito
- **F-1** Ali Possenti, Respiro del Discepolo, Nube Deviante (Discepolo del Drago) ora selezionabili con lo Stregone draconico che ha l'incantesimo di lignaggio richiesto. Causa vera: il prerequisito «dragon wings sorcerer bloodline spell» finiva nel controllo delle ascendenze, perché «s**orc**erer» contiene «orc» → «Requires orc ancestry» sempre. Ora `prereqValidator.ts` ha un gestore dedicato («<incantesimo> sorcerer bloodline spell» = tra gli incantesimi di lignaggio dello Stregone, iniziale sempre, avanzato con Stirpe Avanzata, superiore con Stirpe Superiore) prima del controllo ascendenze, e il controllo ascendenze cerca la parola all'inizio (`\b`).
- **F-3** Riserva di Focalizzazione: Stregone (e Oracolo, stesso meccanismo: Player Core 2, «Revelation Spells … Advanced Revelation, Greater Revelation») con 1 punto per ogni incantesimo di lignaggio/rivelazione, massimo 3 (`classExtraFocusPoints`). Riserva unica, tetto 3, anche con la Classe Doppia (Stregone primo o secondo).
- **F-10** Riserva che cresce: i punti nuovi partono disponibili (1/1 → 2/2; 0/1 → 1/2). Per non rompere l'invariante «scendere di livello e risalire non rifà piena la riserva» il punto speso che non entra più nel massimo sceso è ricordato in `focusPool.spentBeyondMax` (campo nuovo, opzionale, conservato da `migrateCharacter`, tolto da Riposo/Rifocalizza).

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe EN/IT: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: sì, i talenti dei test usano slug e `rawId` (Discepolo del Drago con `_id` Foundry; `classFeat` con `rawId || id`).
5. Livello: sì, F-3 provato a 5°/9°/10° con i talenti a livello 6 e 10 (sopra il livello ignorati, risalendo tornano); F-10 provato con discesa e risalita.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a. (nessuna UI toccata).
9. Doppia applicazione: sì, controllato che Stirpe/Rivelazione Avanzata non diano già un punto in `FOCUS_FEAT_NAMES`, `DEVOTION_SPELL_SOURCES`, `archetypeSpellFeats` (no); i punti dei talenti Dedica restano calcolati da `getArchetypeFeatFocusPoints` sul totale.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: Player Core 2 (Oracolo, «Revelation Spells … can gain more by selecting the Advanced Revelation, Greater Revelation…»; Advanced Bloodline: «You gain the advanced bloodline spell»); Discepolo del Drago (APG) **non è nei manuali txt**: non verificato sul manuale, ho usato la `description` completa del JSON («This has the effects of your Dragon Breath sorcerer bloodline spell», «If you spend 1 Focus Point to cast Dragon Wings»).
12. Advisor: consultato prima di F-10 (suggerito il campo `spentBeyondMax`, il controllo Oracolo, le fixture e la portata della regex).
13. Estensione ad altri oggetti: Oracolo (Rivelazione Avanzata) incluso, test `Oracolo: lo stesso conteggio…`. La regex `\b` sulle ascendenze cambia l'esito di 22 prerequisiti nei dati, tutti falsi positivi su «orc»/«elf» dentro altre parole: i 3 del Discepolo del Drago, «exorcist dedication» (4 talenti), «pure legion enforcer dedication» (9; «enforcer» contiene «orc»), «sorcerer dedication» (3), «basic/expert sorcerer spellcasting» (3). Ora passano per il controllo del talento per nome (`prereqValidatorFeatNames` verde).
14. Test di tutta l'area: lanciati `focus*`, `rifocalizza*`, `prereq*`, `prerequisites*`, `dragonDisciple`, `unmetFeatPrereqs`, `stateRoundTrip`, `bf2Parcheggio`, `dormantSlots`, `clericDomains`, `classSpells`, `archetypeSpellFeats`, `psychicRemaster`, `wizardArcaneSchool`, `animistAudit`, `qaFixtures` (tutti verdi).
15. Lettori seguiti: `calculateMaxFocusPoints` → `updateFocusPool` (`recalcSpells.ts`) → `spellcasting.focusPool` → `migrateCharacter` (sanitize) e `spellcastingInitializer` (blocco tenuto se `spentBeyondMax`); `withFocusCurrent`/`restFocusPool`.
16. Collisioni: nessuna chiave o deduplica toccata.

## Test visti rossi prima del fix
- `src/utils/prereqBloodlineSpell.test.ts` › «Ali Possenti e Nube Deviante: soddisfatti con Lignaggio Maggiore» («Requires orc ancestry»), «Respiro del Discepolo: soddisfatto con Lignaggio Avanzato».
- `src/utils/focusPoolBloodlineSpells.test.ts` › «draconico: 1 al 1°, 2 con Stirpe Avanzata, 3 con anche Stirpe Superiore», «builder: i talenti sopra il livello attuale…», «Classe Doppia: una sola Riserva, al massimo 3» (Oracolo: aggiunto dopo, verde subito perché usa la stessa funzione).
- F-10, stesso file › «riserva piena 1/1, arriva il secondo incantesimo: 2/2, non 1/2», «il punto speso davvero resta speso», «terzo punto da 2/2: 3/3; da 1/2: 2/3» (visti rossi con la prima versione `current + crescita`, poi con `spentBeyondMax`).
- Test esistenti cambiati (decisione, da confermare): `focusPoolLevelChange.test.ts` › «2/2 con current 0…»: la forma intermedia ora contiene `spentBeyondMax: 1` (modifica meccanica); › «current 2 e massimo che scende a 1»: l'ultima riga passa da `current 1` a `2/2` (nessun punto era speso: prima il punto non speso si perdeva in una discesa di livello e risalita; è lo stesso stato 1/1 → max 2 del bug F-10). Aggiunto il caso «1/2 giù e su resta 1/2».
- Fixture QA rigenerate con `QA_FIXTURES_WRITE=1`: O3S4 (Oracolo con Rivelazione Avanzata: max 2), Q21d e QFA-21 (Psichico), SS1 (Bardo), SS3 (Mago + Stregone): `current` ora uguale al massimo.

## Seguito della revisione #662
- B1 (bassa): nel ramo `wasEmpty` di `updateFocusPool` ora `spentBeyondMax` si azzera (il punto speso è già nel ricordo `dormantCurrent`). Test visto rosso prima: `focusPoolLevelChange.test.ts` › «B1 revisione #662: 1/2, giu` a max 1, giu` a 0, su a 2 (1/2) e una terza fonte: 2/3, non 1/3».
- Aggiunto il test sui prerequisiti F-1 con lo Stregone draconico come seconda classe (`prereqBloodlineSpell.test.ts` › «Classe Doppia…»): verde subito, il codice già lo gestiva (non era un fix).
- Rilanciati verdi: i 5 file `focusPoolLevelChange`, `focusPoolBloodlineSpells`, `prereqBloodlineSpell`, `focusPoolReload`, `rifocalizzaDualClass`; eslint 0; `tsc -b` 0 errori.
- B1-bis (bassa): l'azzeramento sopra rompeva il ritorno da 0 a un massimo più basso (livelli 8 → 5 → 3 → 5 → 8 davano 2/2 invece di 1/2). Rimedio del revisore: quando il massimo scende a 0 (e il pool non era già vuoto) i punti spesi del pool si sommano a `spentBeyondMax`; al ritorno da 0 `spentBeyondMax = max(0, spentBeyondMax - (max - current))`. Valori: 2/3 nel caso B1, 1/2 nel B1-bis. Test visto rosso prima: `focusPoolLevelChange.test.ts` › «B1-bis revisione #662…» (1/1 senza `spentBeyondMax` al ritorno al livello 5). Conseguenza di rappresentazione: la riserva a 0 porta ora anche `spentBeyondMax` (es. spesa 0/1 → `{current 0, max 0, dormantCurrent 0, spentBeyondMax 1}`): ho aggiornato di conseguenza l'asserzione del test «stesse sequenze con featId = Foundry _id» (decisione da confermare, come le due precedenti). Limite noto, non peggiorato: tornando da 0 a un massimo più alto di quello di prima (es. da 2 a 3) il punto nuovo non è aggiunto da questo ramo.
- B1-ter (bassa): 1/1 pieno al 5°, 3°, poi 8° dava 1/2 invece di 2/2 (il ramo «ritorno da 0» ripartiva da `dormantCurrent`, riferito al massimo di prima). Rimedio del revisore, che **sostituisce** quello di B1-bis (la somma dei punti spesi in `spentBeyondMax` alla discesa a 0 e la sottrazione al ritorno sono tolte): nuovo campo `FocusPool.dormantMax` (massimo che la riserva aveva scendendo a 0, scritto insieme a `dormantCurrent`); al ritorno la riserva è trattata come `{max: dormantMax, current: dormantCurrent}` e passa agli stessi rami di crescita e discesa. Gestito dove c'è `dormantCurrent`: `migrateCharacter`, `spellcastingInitializer` (blocco da tenere), `withFocusCurrent` (lo toglie). Senza `dormantMax` (schede salvate prima) vale il comportamento precedente. Valori: B1 2/3, B1-bis 1/2, B1-ter 2/2; e 1/2 → 3° → 8° con terza fonte 2/3 (limite noto di B1-bis, ora chiuso).
- Test visti rossi prima (21 casi con `dormantMax` ignorato): `focusPoolLevelChange.test.ts` › «B1 revisione #662…», «B1-ter…» (due) e la tabella «passare per lo 0 equivale al percorso diretto» (tutti i percorsi di 3-4 livelli tra 3°, 5° e 8°, che partono da 5° o 8°, pieni o con un punto speso: via lo 0 = percorso senza le tappe a 3°).
- Asserzioni aggiornate per il nuovo campo (decisione da confermare, come le precedenti): `focusPoolLevelChange.test.ts` «stesse sequenze con featId = Foundry _id» e `focusPoolReload.test.ts` (la riserva a 0 ora è `{current 0, max 0, dormantCurrent 0, dormantMax 1}`, e `dormantMax` deve sopravvivere alla ricarica).
- Rilanciati verdi: tutti i 62 file di test che citano `focusPool`/`dormantCurrent` (1979 test), più qaFixtures; eslint 0; `tsc -b` 0.

## Comandi e esito
- `npx vitest run` mirati (maxForks=2): tutti verdi (ultimo giro: file di area + `qaFixtures` 2524 test).
- `npx eslint` sui file toccati: 0 problemi.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): tsc -b 0 errori, eslint 0, fixture QA verde, test dei file cambiati verdi; unico rosso la sezione di consegna, risolta da questo report.
- test:guardie: lanciato senza `--skip-audit` dopo l'unione con `origin/lavoro/migliorie-6` (0f6e84dd5, nessun conflitto): exit 0 (83 file/4752 test, 12 file/160 test, 3 file/14 test, tutti verdi). Coperti anche cicli di import e `gameDataModuleScan` per l'import `prereqValidator` → `sorcererBloodlineSpells`. `check:delegato` senza `--audit`: ESITO VERDE.

## Da ricontrollare nel browser
- Stregone draconico 18° con Dedica del Discepolo del Drago + Stirpe Avanzata e Superiore: classFeat18-0 → «Ali Possenti», «Respiro del Discepolo», «Nube Deviante» selezionabili; senza Stirpe Avanzata/Superiore restano bloccati con il messaggio «Manca: incantesimo del lignaggio stregonico …».
- Stesso PG: Incantesimi → focalizzazione: 3 incantesimi, riserva 3; a 6° con Avanzata 2; a 10° 3.
- Mago + Campione 5° con divinità, o Mago + Druido 12°: riserva da 1 a 2 parte 2/2; spendi un punto, scendi di livello e risali: resta speso.
- Oracolo con Rivelazione Avanzata: riserva 2.

## Non verificato
- Discepolo del Drago sul manuale (APG non nei .txt): solo `description` JSON.
- Suite completa, audit effetti, QA nel browser.
- Dedica dello Stregone + Basic Bloodline Spell come fonte del prerequisito «sorcerer bloodline spell»: non considerata (il Discepolo del Drago richiede il Stregone draconico).
- Altri punti-focus dell'Oracolo (Domain Acumen/Fluency) non toccati.
