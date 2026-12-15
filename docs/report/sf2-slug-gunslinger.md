# sf2-slug-gunslinger: gunslingerSimpleFeats.ts ricondotto ai dati e a slug + _id

## Esito
`src/utils/gunslingerSimpleFeats.ts`: i confronti solo-slug dell'audit `featSlugOnly` (riga da 59) sono a 0; riga tolta da `featSlugOnly.known.ts`. I 61 rilevatori di talento passano tutti da `characterHasEffectiveFeatId` (alias locale `hasEffectiveFeat`, nome riconosciuto dallo scanner): slug e Foundry `_id`, stessi filtri di prima (talenti effettivi: attivi e a livello ≤ del personaggio, come `getEffectiveFeats`). Nessuna riga gunslinger in `featSlugUnknown.known.ts` (gli unici due slug storti del file, `come-at-me!` e `hit-the-dirt!`, erano gia' stati corretti in sf2-slug-apostrofi): nessun slug inesistente residuo. Le altre righe gunslinger (`gunslingerArchetype.ts` 7, `gunslingerWay.ts` 27) non sono toccate.

## Cosa e' cambiato
- **Rilevatori (61)**: `return hasEffectiveFeat(character, '<slug>')`. Slug letti dai dati (esistono tutti, trait `gunslinger`), apostrofi e `!` del loader compresi (`drifter's-juke`, `pistolero's-challenge`, `sniper's-aim`, `shooter's-camouflage`, `slinger's-reflexes`, `hit-the-dirt!`, `come-at-me!`). Nessun `_id` scritto a mano. Rimosso l'import di `getEffectiveFeats`.
- **Talenti inesistenti**: nessuno. Tutti i 61 slug sono nei dati Remaster; non c'e' nessun rilevatore morto su un talento che non esiste (a differenza di Monaco/Stregone).
- **Talenti dei dati senza rilevatore (7)**: Bullet and a Broadside, Seize an Advantage, Bullet Split, Grit and Tenacity, Stab and Blast, Blast Tackle, Unerring Shot. Non aggiunti (nessuno li chiama).
- **Commenti**: le descrizioni di una riga sopra ogni rilevatore erano riassunti generici non conformi al testo Remaster (es. Warning Shot «flat-footed»): lasciati solo nome e livello, con una nota in testa al file.
- **Chiamanti**: fuori da questo file e dai test solo `getGunslingerFeats` (`GunslingerModal.tsx`), invariato. `hasBlastLock` e `hasDeadeye` sono usati dal test `simpleFeats.activeFeats.test.ts`; `hasComeAtMe`/`hasHitTheDirt` da `slugApostrofi.featId.test.ts`. I 61 rilevatori hanno omonimi in `gunslingerWay.ts` (da cui importano gli altri moduli): qui sono codice senza chiamanti nell'app, tenuti (talenti reali, come per Monaco e Evocatore).
- **Effetti accesi**: nessuno. Nessun rilevatore e' chiamato dal codice dell'app, quindi riconoscere l'`_id` non cambia nessun numero della scheda (nessun test d'effetto necessario).

## Test
`src/utils/gunslingerSimpleFeats.featId.test.ts` (nuovo, modello summoner): tabella ricavata dal sorgente (61) e parametrica su tutti: `_id` dai dati → true, slug → true, assente → false, altro talento → false; sopra il livello e in slot archetipo con Archetipo Gratuito spento → false; slug tutti nei dati con trait `gunslinger`; i 6 privilegi di livello esclusi per elenco; nessun `featId ===` / `getEffectiveFeats` grezzo nel file. 65 test verdi. Nota: non rieseguito sul vecchio file; il rosso «prima» e' quello dell'audit `featSlugOnly` (59 casi dichiarati, ora 0).

## Comandi eseguiti (2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2`: simpleFeats.activeFeats, classFeatEntries, slugApostrofi.featId, gunslingerFighter.activeFeats, gunslingerPrecision, importCycles, rawFeatsReads.audit, gunslingerSimpleFeats.featId: 8 file, 174/174 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 40/40 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 3 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse), browser (nessuna UI toccata: `GunslingerModal` usa solo `getGunslingerFeats`).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: stessi 61+6 `has*` duplicati tra `gunslingerSimpleFeats.ts` e `gunslingerWay.ts` (omonimi): un controllo «stesso export in due moduli» li renderebbe visibili; da decidere quale dei due tenere.
- Lezione nuova: nessuna.
