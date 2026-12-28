# Stampa L2c: seguiti della revisione

Branch `claude/stampa-L2c-seguiti` (base `origin/lavoro/effetti-stampa-forme`), 3 commit, niente push.

## Esito
Fatti i 3 punti, ciascuno con test. `tsc -b` 0 errori, eslint 0 problemi, 5 file test di stampa verdi (55 test).
`check:delegato` ROSSO solo per `public/assets/themes/default/{default,theme.config}.json` (fine riga dopo `npm install`, già noti in LEZIONI, non committati da me).

## Punto 1: azioni solo da talenti validi
- `src/utils/characterActions.ts`: `getCharacterActions` ora parte da `getEffectiveFeatIds(character)`: voci di `character.feats` con `level <= character.level`, non ancestry sbagliata (`getInvalidAncestryFeats`) e non archetipo senza dedica (`getUnmetDedicationFeats`): gli stessi due controlli della sidebar. Se lo stesso talento ha più voci basta una valida.
- Nota: la correzione sta in `getCharacterActions` (fonte unica), quindi vale anche per il pannello Azioni a schermo, non solo per la stampa: prima il pannello mostrava le stesse azioni non valide. `getPrintActions` non è cambiata.
- Invariante builder: le voci restano in `character.feats` (il test lo verifica), tornando al livello l'azione ricompare.
- Test (`printActions.test.ts`): Shield Block a L3 con voce di livello 4 → assente (pannello e stampa), a L4 presente, due voci (4 e 1) → presente; Goblin Scuttle su Nano → assente, su Goblin → presente; archetipo con prerequisito Dedica senza dedica → assente, con dedica → presente.
- Rinforzati i test deboli (`printActions.test.ts`, riga Shield Block): il testo contiene «Hardness»/«Durezza», non contiene la riga di innesco, innesco IT contiene «scudo».

## Punto 2: segnali «non valido» nei livelli
- `src/utils/printLevels.ts`: `PrintLevelSlot.invalid?: 'ancestry' | 'dedication'`, stessi controlli e stesso ordine di `levelSections.ts` (ancestry solo per slot ancestry, poi dedica mancante). Assente se il talento è valido o lo slot è vuoto, quindi i `toEqual` esistenti non cambiano.
- Test: Nano con Goblin Scuttle a L1 → `invalid: 'ancestry'`; talento archetipo senza dedica nello slot classe a L4 → `invalid: 'dedication'`; valide e vuote senza segno; parità riga per riga col flag `warning` della sidebar (`buildLevelSections`); aggiungendo la dedica il segno sparisce.
- Il componente di stampa (React, fuori area) non legge ancora `invalid`: serve un segno sulla riga (decisione vostra, vedi sotto).

## Punto 3: bombe alchemiche
- `src/utils/printInventory.ts`: `isConsumableWeapon(id)` (arma con `group === 'bomb'` o tratto `consumable`) → gruppo `consumables`. Un'arma impugnata resta in `held`; un'arma normale non impugnata resta in `other`.
- Motivazione: nei dati le bombe sono armi, non gear, quindi `category` non le vede. GearPanel non ha una sezione per loro (un'arma non impugnata è solo «pronta»), quindi non dà un'indicazione; su carta si consumano come pozioni ed elisir, perciò consumabili.
- Test rinforzati in `printInventory.test.ts`: riga completa della pozione (key, nome, quantità, bulk, invested), bulk `L` / `-` / `1`, container; nomi IT letti dai dati (`nameIt` di spada lunga e pozione), non solo «non contiene Longsword»; nuovo test bombe (consumabili con quantità 3, impugnata in `held`, spada lunga non impugnata in `other`).

## Annotazione
Combat Flexibility esclusa dalla carta (`COMBAT_FLEXIBILITY_SOURCE` in `printLevels.ts`): non toccata.

## Preesistente, non mio
Su `origin/lavoro/effetti-stampa-forme` (fde5d7de6, verificato in un worktree pulito) falliscono già:
- `src/utils/importCycles.test.ts`: componente ciclico nuovo/ingrandito con `data/battleForms.ts`, `data/pf2e-loader.ts`, `types/character.ts`, `utils/witchClass.ts`, `witchPatron.ts`, `oracleMystery.ts`, `oracleCurseEffects.ts`, `barbarianRage.ts`, `conditionModifiers.ts`, `formulaEvaluator.ts`, `specializationKeys.ts`, `customGear/Materials/Pack.ts` ecc. Nessun file di questo giro ne fa parte. Probabile origine: forme di battaglia.
- `src/components/desktop/LevelSidebar.test.tsx`: `cleanDescriptionForDisplay is not a function` in `classSpecializations.ts:182` (stesso ciclo, ordine di inizializzazione).

## Da ricontrollare nel browser
Nessuno richiesto per la logica. Se si aggiunge il segno `invalid` alla stampa livelli (componente): aprire `/sheet/<id>/print` a 1440 e 375 px con un PG con talento ancestry sbagliato.

## Decisioni richieste
1. Come mostrare `invalid` nella tabella dei livelli stampata (icona/asterisco/testo «non valido»)? Componente React, fuori dalla mia area.
2. Conferma che il filtro in `getCharacterActions` valga anche per il pannello Azioni a schermo (scelta fatta: sì, fonte unica).

## Ritocchi revisione
- **R1 (M) azioni da GrantItem.** `getCharacterActions` ora passa a `getFeatGrantedActionNames` solo le voci di `getEffectiveFeatEntries` (stesso insieme di `getEffectiveFeatIds`: livello, stirpe, dedica), non più tutto `character.feats`. `featGrantedActions.ts` non cambia (la sua firma accetta già `{feats, level}`).
  Test (`printActions.test.ts`): talento di archetipo passivo con azione concessa da `GrantItem` e prerequisito Dedica: senza dedica azione assente, con dedica presente, con la voce sopra il livello assente. Candidato scelto dai dati (nessun nome fissato).
- **R2 (B) `isOwnedClassFeatAction`** usa `getEffectiveFeatIds`. Test: azione di database con nome uguale a un talento di classe (non archetipo): voce a livello 6 con PG a L3 → non conta nel filtro «Classe»; a L6 sì; voce a livello 2 sì.
- Verifica: `printActions.test.ts` 11 verdi; tsc 0. Non ho provato i test sul codice vecchio (scritti dopo la correzione, che è piccola e letta riga per riga).
