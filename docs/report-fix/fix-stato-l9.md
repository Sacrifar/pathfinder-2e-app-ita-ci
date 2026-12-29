# Fix stato L9 (branch fix/stato-l9, base test/controlli-audit)

## Esito

| Punto | Esito |
|---|---|
| 1. Slot spesi azzerati alla ricarica | FATTO, `it.fails` (a) diventato `it` verde |
| 2. Rango assente scendendo di livello perde gli slot spesi | FATTO, `it.fails` (b) diventato `it` verde |
| 3. PF: scesa a livello 1 e risalita | FATTO, voce `hitPoints.current` tolta da RESET_BY_RULE; 23/68 al ritorno |

Decisioni utente 2026-11-13 implementate: cambiare livello non ridà slot spesi e non cura (design del builder, nessuna frase Foundry).

## Punto 1

`spellcastingInitializer.ts`, `initializeSpellcastingForClass`: per la stessa classe `spellSlots[rank].used` viene conservato; tetto = maggiore fra massimo base e salvato (il salvato include gli extra di classe che il ricalcolo riaggiunge e limita di nuovo). Cambio di classe: slot freschi. Test: `stateRoundTrip.test.ts` (a) e "spent slots across initialization" in `spellcastingInitializer.test.ts`.

## Punto 2

- `types/character.ts`: `spellcasting.dormantSlotsUsed?: {rank: used}`; `migrateCharacter` lo ripulisce (solo numeri finiti > 0).
- `classSpellExtras.ts`: `carryDormantSlotUses(before, after)`: gli `used` dei ranghi che dopo la ricostruzione non esistono (max 0) vengono parcheggiati; quando il rango torna vengono ripristinati limitati al massimo e il parcheggio si svuota. `processClassSpellExtras` e' ora un wrapper che lo applica a ogni ricalcolo (tutti i rami: Psichico, Evocatore, ramo generico); `updateSpellSlotsForLevel` lo applica con lo stato precedente.
- Modello: `focusPool.dormantCurrent`. Variante `{max:0, used:N}` scartata come da decisione.
- `KNOWN_BUGS` del test svuotato: l'esclusione di `spellSlots.used` non serve piu' (confronto piu' stretto, verde).

## Punto 3

- `types/character.ts`: `HitPoints.dormantCurrent?`; `migrateCharacter` lo valida.
- `recalcDefenses.ts` (blocco PF): se il nuovo massimo limita PF non pieni (`current > max`), `dormantCurrent = current`. Al ricalcolo successivo, se i PF attuali sono ancora `min(dormantCurrent, vecchio max)` (nessuna modifica dell'utente) allora `current = min(dormantCurrent, nuovo max)` e il campo resta finche' `dormantCurrent > max`; se i PF sono stati cambiati il campo e' scartato. Un PG a PF pieni segue ancora il massimo (test dedicato). Limite noto: un utente che a livello 1 porta i PF esattamente al valore limitato e' indistinguibile da "non toccati".
- `__fixtures__/maxState.ts`: tolta la voce `hitPoints.current` da RESET_BY_RULE.
- Test: sezione "PF: cambiare livello non cura" in `stateRoundTrip.test.ts` (23 -> L1 -> 23/max; PF cambiati sotto livello = vale la scelta; PG pieno segue il massimo).
- Nessun test esistente trovato che fissi il contrario.

## Comandi

- `npm run generate:pf2e-data` + `git checkout public/assets/themes` (worktree nuovo).
- `npx vitest run stateRoundTrip spellcastingInitializer focusPoolReload focusPoolLevelChange schoolSlotsLevelChange preparedSlots`: verdi.
- Giro piu' ampio: tutti i test che citano `hitPoints|spellSlots|processClassSpellExtras|migrateCharacter` (esito nel messaggio finale).
- `npx tsc -b`, eslint, `check:delegato`: esito nel messaggio finale.

## Giro 2 (riepilogo)

- Il riposo svuota i parcheggi (`clearDormantSlotUses`, `dormantSlotsUsed` del blocco principale e delle voci di dedica) e `longRest` scarta `hitPoints.dormantCurrent`.
- Dedica parcheggiata: lo slot speso di una dedica sopra il livello resta nella voce dormiente e torna con la dedica.
- Calo parziale del massimo: l'eccedenza dei `used` e' parcheggiata e ripristinata (limitata al massimo) quando il massimo risale.
- Prosciugato (Drained) escluso: il calo dei PF per condizione non parcheggia `dormantCurrent`.

## Giro 3 (branch fix/stato-l9-giro3)

Frase/decisione: utente 2026-11-13, cambiare livello non ridà slot spesi né cura; il riposo lungo libera tutto (nessuna frase Foundry).

| Punto | Esito |
|---|---|
| 1. Parcheggio orfano alla rimozione della dedica | FATTO |
| 2. Riposo azzera anche voci di dedica, parcheggiate, riservati | FATTO |
| 3. Slot riservati e slot dell'Animista parcheggiati | FATTO |

- Punto 1 (`recalcSpells.ts`, `types/character.ts`): nuovo campo opzionale `spellcasting.dormantSlotsFor` = slug della dedica a cui appartengono i `dormantSlotsUsed` del blocco principale (scritto da `tagParkedSlots`). Una dedica diversa non li eredita; nemmeno gli `used` attivi passano da una dedica A a una B quando B prende il blocco (`switched`). La stessa dedica che torna li riprende. Dati vecchi senza il campo: fiducia se il blocco ha gia' `archetypeCasting`. Test: Guerriero L6, Wizard -> nessun talento -> Sorcerer (e sostituzione diretta) = used 0; Wizard che torna = spesi tornano.
- Punto 2 (`dormantSlots.ts`): `restoreAllSlotUses(sc)` azzera `used` di blocco principale, `restrictedSlots`, `archetypeEntry`, `archetypeEntries`, `dormantArchetypeEntries`, `apparitionEntry` e toglie ogni parcheggio. E' l'unico helper: lo usano `resetSpellSlotUsage` (riposo desktop via RestModal e "ripristina slot" mobile, `restoreSheetSpellSlots` ora delega) e `RestModal.handleLongRest`. Prima il desktop lasciava `used` alle voci di dedica e ai riservati. Test: Mago L4 con Cleric Dedication, voce speso, scende a L1 (voce parcheggiata), riposa, torna a L4 = libero; riposo a L4 = libero.
- Punto 3: `parkRestrictedUses` (stesso criterio di `parkSlotUses`, chiave `source`) applicata in `carryDormantSlotUses` (`classSpellExtras.ts`), cosi' copre in un punto solo Fonte Divina, Conjurer of Corpses, Unholy Resurrection, evoluzioni dello Stregone e Gifted Power dell'Oracolo (i builder `sorcererEvolutions.ts`/`oracleExtras.ts` restano invariati). Campo nuovo `spellcasting.dormantRestrictedUsed` (+ `migrateCharacter`). Animista: `processApparitionSpellcasting` passa `apparitionEntry` da `parkEntrySlotUses`. Test: Chierico L5 Fonte 5/5 -> L4 (4) -> L5 = 5/5, anche dopo JSON; utente che ripristina uno slot a L4: il parcheggio decade; Animista L8 rango 4 speso 2 -> L4 -> L8 = 2.
- Limite noto: lo slot di rango 10 del blocco principale dell'Animista (True Channel Spell) tolto sotto il livello 20 non e' parcheggiato (max 1, fuori area di questo giro). Una dedica A sostituita da B poi ripristinata ritrova i `used` solo se resta nel blocco parcheggiato prima di B (dopo B la voce dormiente di A conserva gli slot nello `spellSlots` della voce).

Comandi: `npx vitest run src/utils/dormantSlots.test.ts` (12 verdi); giro ampio sui test che citano hitPoints/spellSlots/processClassSpellExtras/migrateCharacter/dormantSlotsUsed/longRest/mobileSheetUpdates/dedicationSpellcasting/restrictedSlots/apparition: 95 file, 1382 test verdi; `npx tsc -b` 0 errori; eslint 0 problemi; `check:delegato` VERDE.

## Non verificato

Suite completa; browser.

## Da ricontrollare nel browser (giro 3)

- Chierico L5: spendi tutti e 5 gli slot della Fonte Divina, scendi a L4 e risali a L5: 5/5 spesi; fai un riposo a L4 e risali: liberi.
- Mago L4 con Dedica del Chierico e Incantesimi Base del Chierico: spendi lo slot della dedica, scendi a L1, riposa (desktop e "ripristina slot" mobile), torna a L4: libero. Riposo a L4 con la dedica attiva: libero anche quello.
- Guerriero con Dedica del Mago e incantesimi base, slot spesi; togli i talenti e prendi Dedica dello Stregone: gli slot da Stregone sono liberi.
- Animista: spendi uno slot di un rango alto dell'apparizione, scendi di livello e risali: speso come prima.

## Da ricontrollare nel browser

- Mago: lancia un incantesimo (slot speso), ricarica la pagina: lo slot resta speso.
- Mago L6 con slot di rango 3 spesi: scende a L3 e risale a L6: gli slot di rango 3 restano spesi.
- PG ferito (es. 23/68) che scende a livello 1 e risale: 23/68 (non 68/68); curarlo a livello 1 e risalire: vale il valore scelto.
