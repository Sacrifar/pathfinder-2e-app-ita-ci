# B378: gli slot del Bardo non seguono il livello nel ricalcolo

Sessione: riserva-b3, branch `claude/riserva-b3-7fee79` (base `lavoro/fase5`).

## Esito

`recalculateCharacter` ricostruisce ora da solo gli slot per livello per tutti gli incantatori.

## Causa

`processClassSpellExtrasCore` (`src/utils/classSpellExtras.ts`) ricostruiva la tabella base solo per Psichico, Evocatore e per il gruppo Chierico/Mago/Necromante/Magus/Stregone/Oracolo/Strega/Druido. Il **Bardo** aveva un ramo che applicava solo Perfect Encore / Studious Capacity sopra gli slot già salvati, e l'**Animista** usciva dalla funzione senza toccare gli slot: in entrambi gli slot restavano quelli del livello precedente, e solo `updateSpellSlotsForLevel` (chiamato dalla scheda) li riallineava.

Elenco per classe (prima del fix, slot base ricostruiti dal ricalcolo?): Bardo NO, Animista NO; Chierico, Druido, Strega, Magus, Stregone, Oracolo, Mago, Necromante, Psichico, Evocatore SÌ.

Effetto collaterale trovato: con Perfect Encore, `applyBardPerfectEncore` aggiungeva +1 al massimo del 10° rango letto dai dati salvati, quindi a ogni ricalcolo consecutivo il massimo cresceva (1 → 2 → 3). Nel percorso della scheda lo mascherava `updateSpellSlotsForLevel`.

## Fix (`src/utils/classSpellExtras.ts`)

- Nuova funzione pura `rebuildBaseSlots(character)`: slot della tabella di classe per il livello corrente, usati conservati con tetto al nuovo massimo (`Math.min(used, max)`); non tocca incantesimi noti/preparati/repertorio. I ranghi che spariscono scendendo di livello li parcheggia come per le altre classi `carryDormantSlotUses` (invariante builder: gli usati tornano risalendo).
- Bardo: `applyBardStudiousCapacity(applyBardPerfectEncore(rebuildBaseSlots(character)))`.
- Ogni altro incantatore senza ramo dedicato (oggi l'Animista, e quelli futuri): `rebuildBaseSlots`. Per l'Animista segue `processApparitionSpellcasting` (idempotente), altrimenti `updateSpellSlotsForLevel` toglieva lo slot di 10° rango di True Channel Spell (bug preesistente nel percorso della scheda, trovato dal test).
- Non toccati: curriculum del Mago, Fonte Divina (`restrictedSlots`), slot delle dediche (`processDedicationSpellcasting`), 10° rango extra: i rami dedicati restano com'erano.

## Punto 2: `CharacterSheetPage.tsx:131`

La chiamata a `updateSpellSlotsForLevel` NON è ridondante e resta. Oltre agli slot (ora ridondanti), `updateSpellSlotsForLevel` aggiunge i focus spell e i trucchetti concessi dalla classe al livello (`getClassGrantedFocusSpells` / `getClassGrantedCantrips`) e ri-deriva la tradizione dello Stregone: `recalculateCharacter` non lo fa (solo `initializeSpellcastingForClass` e `updateSpellSlotsForLevel` leggono quei dati). Toglierla farebbe perdere i trucchetti/focus di classe che arrivano salendo di livello. File non modificato.

## Prove (`src/utils/spellSlotsRecalc.test.ts`)

- Bardo L20 → `level: 1` + `recalculateCharacter` → `{1: 2}`; risalendo a 20 torna `{1..9: 3, 10: 1}` (rosso prima del fix: teneva gli slot di L20).
- Per ognuna delle 12 classi incantatrici: L20 → L1/L5/L11 = tabella del livello, e risalita = stato iniziale (rossi prima del fix: Bardo, Animista; verdi gli altri).
- Bardo: slot spesi conservati col tetto (3/3 → 2/2 a L1), repertorio `knownSpells` intatto.
- Bardo con Perfect Encore: due ricalcoli consecutivi tengono il 10° rango a 2 (prima 3).
- Animista L20 con True Channel Spell: 10° rango presente dopo ricalcolo e dopo `updateSpellSlotsForLevel`; assente a L19.

Verificati: `spellSlotsRecalc`, `bardAudit`, `psychicMind`, `__reference__/` (375 test), `dormantSlots`, `schoolSlotsLevelChange`, `spellcastingInitializer`, `spellcastingFromFeatsReset`, `animistAudit`, `animistApparitions.malformed`, `bardFeatEffects`, `bardComposition`, `wizardCurriculumSlot`, `clericPhase2`, `summonerSpells`, `preparedSlots`, `dedicationSpellcastingList`, `magusSummoner`, `oracleExtras`, `sorcererEvolutions`: tutti verdi. `npx tsc -b` e `eslint` sui file toccati puliti. Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser

- Scheda di un Bardo L20 (Perfect Encore se possibile): scendere a livello 1 dal Plan → tab Incantesimi mostra solo 2 slot di 1° rango; risalire a 20 → 3 slot per rango 1-9 e il 10° a 1 (2 con Perfect Encore). Desktop e 375 px.
- Scheda di un Animista L20 con True Channel Spell: il 10° rango compare e non sparisce dopo un cambio qualsiasi sulla scheda.
