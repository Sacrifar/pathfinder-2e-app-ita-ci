# Lotto K3: payload dei tiri in sessione (D7)

## Esito
`sessionRollPayload` ora pubblica in `rolls`/`gmRolls` solo i campi che i lettori usano. Nessuna modifica a `firestore.rules` (validano solo uid, id, visibility, kind e timestamp). PR in bozza verso `lavoro/migliorie-6`.

## Lettori dei documenti `rolls` e campi letti
- **Registro del GM** (`SessionPanel`): `visibility`, `characterName`, `rollerName`, `label`/`labelParts`/`initiativeSkill` (via `localizedRollLabel`), `id`, `isCritSuccess`, `isCritFailure`, `outcomeDegree` e `rolls[].sides/results` (via `naturalWithoutDegree`), `total`, `typedExtras`, `createdAt`/`timestamp` (ordine).
- **`rollDiceText`** (`gmRollsLog.ts`): `formula`, `total`, `doubled`, `damageFactor`, `undoubledText`, `typedExtras`, `rolls[].results/discarded`. Critico ×2/×3 e prova secca passano da qui.
- **`isDamageRoll`** (icona del danno): `damage`, oppure (vecchi documenti) `weaponData`/`impulseData`/`spellData`/`element` + `formula`. Nei nuovi documenti la presenza di quei dati è sostituita dal flag `damage`, calcolato alla pubblicazione con la stessa regola.
- **`TypedExtras`**: `typedExtras`.
- **Iniziativa e tavolo** (`initiativeOrder`, `monsterInitiativeEntry`, `monsterRollStatus`, `showMonsterRoll`, `syncMonsterInitiative`, `gmGroupInitiative`, `gmRollSecrets`): `uid`, `kind`, `total`, `modifier`, `timestamp`, `initiativeSkill`, `label`/`labelParts`, `groupResult`, `monsterId`, `monsterName`, `monsterDex`, `rolls[].sides/total/results`.
- **Correzione dei dadi 3D / mostri** (`gmSessionMonsterRolls`): `rolls[].sides/total`, `total`, `monsterId`, `kind`, `timestamp`, `id`, `visibility`.
- **Persistenti con tipo, incantesimo, bacchetta**: nessun campo proprio, solo `label`/`labelParts`, `formula`, `total`, `typedExtras`, `damage`.
- Non letti da nessuno: `weaponData` (oltre all'icona), `spellData`, `impulseData`, `saveRoll`, `degreeRoll`, `rollTwice`, `rollTwiceCancelled`, `halved`, `undoubledDice`, `undoubledFlat`, `critOnNatural`, `manual`, `landed`, `element`, `groupInitiative` (consumato prima di pubblicare).

## File cambiati
- `src/services/gmSessionLogic.ts`: liste `SESSION_ROLL_FIELDS`, `SESSION_ROLL_DICE_FIELDS`, `sessionRollPayload` ridotto, flag `damage`.
- `src/services/sessionRollPayload.test.ts` (nuovo): payload ⊆ lista ammessa, campo futuro escluso, non regressione su Colpo (natural 20 con e senza grado), danno arma, critico ×2/×3, persistente con tipo ed extra, incantesimo e bacchetta, prova secca segreta, iniziativa di gruppo, mostro, documento vecchio con `weaponData`.
- `docs/MAPPA-APP.md`: D7 risolto.

## Tipo dei documenti (miglioria del revisore)
`SessionRoll` (tipo di `watchRolls` e di tutti i lettori dei documenti `rolls`/`gmRolls`) non estende più `DiceRoll`: è `Pick<DiceRoll, campi di SESSION_ROLL_FIELDS>` più identità e campi del mostro. Leggere un campo tolto è un errore di `tsc` (test con `@ts-expect-error`). `tsc -b` è passato senza altre modifiche: nessun lettore usava un campo tolto, quindi nessun lettore ha bisogno del `DiceRoll` pieno.

## Comandi
- `npx vitest run` su 7 file pertinenti (sessionRollPayload, gmSessionLogic, gmSessionMonsterRolls, gmRollsLog, lottoG0VisibilitaTiri, SessionPanelTypedExtras, useDiceRollerLabelParts), maxForks=2: 134 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.

## Non verificato
- `npm run test:guardie` non lanciato (attende il via del coordinatore). Suite completa, isolated e audit: CI/coordinatore.
- Nessuna prova nel browser con i due login.

## Da ricontrollare nel browser (QA con i due login)
Giocatore tira e il GM guarda il registro «Tiri della sessione»: Colpo con 20 naturale (pillola «20 naturale»/critico), danno dell'arma con icona del tipo, critico ×2 e ×3 («(2d10+7) ×2 + 1d10 = 45»), persistente con tipo (icona), incantesimo e bacchetta, prova secca (segreta e pubblica), iniziativa di giocatore e di mostro, tiro di mostro corretto dai dadi 3D. Tiri già presenti nella sessione (payload vecchio) ancora leggibili.

## Lezione nuova
Nessuna.
