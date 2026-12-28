# Controlli L9: stato e ricaricamento (K8)

Esito: **3 prove soddisfatte**, 2 bug veri trovati (come `it.fails`), nessun fix dell'app. Branch: `claude/ctrl-l9-2c3c1f` (base `test/controlli-audit`).

## File

- `src/utils/__fixtures__/maxState.ts` (nuovo): fixture "stato massimo" + elenco dei campi di stato + elenco "azzerato per regola".
- `src/utils/stateRoundTrip.test.ts` (nuovo): 32 test (2 sono `it.fails`).
- `docs/LEZIONI-AGENTI.md`: una riga di lezioni.
- `src/audit/sweep.audit.test.ts`: NON toccato (le fixture si riusano da lì quando serve; non serviva).

## Punto 1: fixture "stato massimo"

`MAX_STATE_FIXTURES`: Campione L6 con divinità (`champion`), Mago L6 scuola Magia da Battaglia (`wizard`), Guerriero L6 con scudo (`fighter-shield`), più la variante `champion-no-deity` (caso B002, senza anello perché con un innato il blocco `spellcasting` si conserva comunque e il bug non si vede).

Ogni fixture ha, a valori diversi dal default: PF attuali e temporanei, punti eroe, monete, 3 condizioni (con valore e durata), effetto attivo della libreria (Heroism), buff in pausa, interruttore situazionale, risorsa personalizzata, talento con uso giornaliero, riserva focus spesa (0/max), scudo ferito e alzato (`shieldState` + PF nell'oggetto) per Campione e Guerriero, slot spesi e slot preparati lanciati (Mago), anello personalizzato con uso di attivazione e incantesimo innato speso, lanci spesi di un oggetto ufficiale, e lo stato di altre classi (furia, mutageno, esoterica, amp psichico, forma selvatica, aura/reazioni del Campione, posizione e reazioni del Guerriero, Duro a Morire, bastone del Mago…).

Prova del punto 1: il test `contiene tutti i campi dell'elenco di ANALISI-BUCHI-AUDIT-2 §3` (una `it` per fixture) verifica che compaiano, annidati ovunque, tutti e 14 i nomi del §3 (`ammunitionRemaining`, `spellUses`, `focusPointsSpent`, `dailyScrollsUsed`, `dailyTalismansUsed`, `reactionUsesThisRound`, `durationRemaining`, `charges`, `maxCharges`, `currentFormId`, `activeFighterStance`, `tempHP`, `toughToKillUsed`, `guardianEverReadyUsed`). Un secondo test verifica che ogni campo di `STATE_FIELDS` sia valorizzato (non vuoto) nella fixture.

Scelta da confermare: ogni fixture contiene anche lo stato di meccaniche di altre classi (un Mago con `toughToKillUsed`, ecc.), come da dedizioni o cambio classe in builder, così "tutti i campi del §3" valgono per tutte e tre. Non sono realistici per classe ma esercitano la regola "nulla si perde da solo".

## Punto 2: `stateRoundTrip.test.ts`

Il test fa quello che fa la scheda: `JSON.stringify/parse` + `prepareStoredCharacter` (`migrateCharacter`, `migrateFeatIds`, `initializeSpellcastingForClass`, `recalculateCharacter`), poi:
- ricarica ripetuta (idempotenza) e ricalcolo senza ricarica;
- scesa di 3 livelli, salvataggio JSON, risalita;
- scesa a livello 1 con ricarica in mezzo, poi risalita.

Per ognuna: confronto a campi (`STATE_FIELDS`, errore leggibile per id) **e** confronto profondo dell'intero personaggio (`diffPaths`): qualunque percorso che cambia e non è in `RESET_BY_RULE` né nei bug noti fa fallire il test. Un campo assente nel salvataggio che il caricamento riempie col default non conta (non c'era stato da perdere).

Prova con il vecchio `updateFocusPool` (locale, non committata): ripristinati `updateFocusPool` (pre `b22f0dea`) e il `keep` di `initializeSpellcastingForClass` (pre `1033f2be`/`c7f74994`): **5 test rossi** su 32:
- `fighter-shield`: scendi di 3 livelli e risali; scesa a livello 1 e risalita; `B001` (focus 0/1 torna 1/1 dopo scesa sotto il talento + ricarica);
- `champion-no-deity`: dopo la ricarica `focus.current` 1 invece di 0; `B002` (0/1 torna 1/1).
Con il codice attuale: **tutto verde** (32 passati, di cui 2 `it.fails` che falliscono come previsto). Output del rosso: nello scratchpad `rosso-vecchio-focus.txt` (non nel repo). Ripristino fatto con `git checkout` dei due file, `git status` pulito a parte i miei due file nuovi.

Copertura aggiunta anche su `focusPoolReload.test.ts` e `focusPoolLevelChange.test.ts` (esistenti, restano verdi: 53 test insieme).

## Punto 3: elenco "azzerato per regola"

`RESET_BY_RULE` in `maxState.ts` (ogni voce ha percorso, motivo, ambito):
1. `.feats[n].featId`: `migrateFeatIds` riscrive ogni `_id` Foundry nello slug (AGENTS.md).
2. `.feats[n].slotType`: il caricamento assegna lo slot ai talenti salvati senza `slotType`.
3. `.hitPoints.current`, solo nella scesa fino al livello 1: i PF attuali sono ridotti al massimo (`recalcDefenses.ts:109-121`) e un valore uguale al massimo "segue" il nuovo massimo, quindi 23/68 → L1 → 68/68. È la regola scritta nel codice ("full HP follows the new max"); lo segnalo come scelta di design da confermare, perché in builder-mode scendere a livello 1 e risalire "cura" il PG.

Prova del punto 3: i test di ricarica e di scesa/risalita (3 livelli) passano senza altri percorsi cambiati; un percorso fuori elenco farebbe rosso (per costruzione di `expectNoUnexpectedChanges`).

## Bug trovati (come `it.fails`, nessun fix)

1. **Slot incantesimo spesi azzerati alla ricarica** (`spellcasting.spellSlots[n].used` → 0). Causa: `initializeSpellcastingForClass` (nel percorso di `prepareStoredCharacter`, `spellcastingInitializer.ts` ~r.229) sostituisce `spellSlots` con `calculateSpellSlots(classId, level)`, a differenza di `updateSpellSlotsForLevel` (r.261) che conserva `used`. Riproduzione: Mago L6 con un slot rango 1/2/3 speso (`used: 1`), salva, ricarica → 0/0/0. Test: `wizard — BUG: gli slot incantesimo spesi sopravvivono alla ricarica` (`it.fails`). Non è nel registro dei bug (B-nuovo, classe `stato-persistenza`). Da verificare sul browser: lancia un incantesimo, ricarica la pagina. Gli slot preparati lanciati (`preparedSlots[].expended`) e gli usi degli innati sopravvivono.
2. **Scendendo di livello e risalendo, gli slot spesi di un rango che a livello basso non esiste tornano pieni** (rango 3 a livello 3). Il ricalcolo ricostruisce `spellSlots` senza il rango 3; risalendo `used` riparte da 0. Stesso schema di B001 (focus) ma sugli slot; l'invariante builder-mode ("nulla si perde per il livello") lo vorrebbe conservato. Test: `wizard — BUG: scendendo e risalendo senza ricarica gli slot spesi restano` (`it.fails`). **Decisione di design da confermare**: se invece gli slot freschi al ritorno sono voluti, va spostato in `RESET_BY_RULE` con il motivo.

## Fixture e campi non ancora coperti

I campi di stato di molte altre classi (compositi, panache, equilibrio dell'Eidolon, thralls, ecc.) non sono nella fixture: `STATE_FIELDS` si estende aggiungendo la voce (e il valore alla fixture); il confronto profondo li vedrebbe comunque cambiare se il caricamento li perdesse, ma solo se la fixture li contiene.

## Verifiche eseguite

- `npx vitest run src/utils/stateRoundTrip.test.ts`: 32/32 (2 `it.fails` attesi).
- Insieme a `focusPoolReload` e `focusPoolLevelChange`: 53/53.
- `npx tsc -b`: pulito. `npx eslint` sui due file nuovi: pulito.
- `npm run check:delegato -- --base test/controlli-audit --allow "..."`: vedi sotto.
- Non eseguito: suite completa (compito del coordinatore), browser.

## Da ricontrollare nel browser

- Mago con incantesimi preparati e slot: lancia un incantesimo di rango 1, ricarica la pagina (F5): lo slot resta speso? (bug 1: oggi tornerebbe disponibile).
- Mago L6 con slot di rango 3 spesi: scendi a livello 3 e risali: lo slot di rango 3 resta speso? (bug 2).
- Guerriero con il talento di livello 4 che dà il focus, punto speso: scendi a 3, F5, risali a 4: riserva 0/1 (B001, già coperto da test).
