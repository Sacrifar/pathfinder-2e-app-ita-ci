# sf2-slug-apostrofi: scanner con alias locali + correzione degli slug con apostrofo e punteggiatura

## Esito
Fatto. (1) Lo scanner `featSlugUnknown` segue gli alias e gli helper locali che inoltrano lo slug. (2) Corretti 31 rilevatori che da sempre erano falsi con lo slug vero del loader, 9 forme storiche tenute di proposito (in KNOWN), 1 voce di registro spuria rimossa e 1 slug in piu' trovato e corretto (`magusSpellcasting.ts`). Audit: da 204 a 173 casi (15 voluti, 158 di debito: 126 sono `monkSimpleFeats.ts` 43 e `sorcererSimpleFeats.ts` 83, righe lasciate com'erano). Audit completo (config `vitest.audit.config.ts`) 22 file, 141/141 verdi.

## 1) Scanner (`src/audit/featSlugUnknownLib.ts`)
- Alias locale `const has = characterHasEffectiveFeatId;` (o `featIdMatches`/`characterHasFeatId`/`getFeatById`, o un altro helper di rilevamento): tutti gli argomenti contano.
- Funzione o freccia breve (≤ 8 righe) che inoltra un PARAMETRO a un helper di base (`featIdMatches(f.featId, slug)`): contano solo i letterali nelle posizioni dei parametri inoltrati. Senza questa regola `grantSourceKey('feat', id)` (etichetta in prima posizione) e `findFeat(c, which === 'greater' ? …)` davano falsi positivi.
- Nuovi controlli: argomenti confrontati con una variabile (`which === 'x'`) non sono id; proprieta' `slugs: [...]` (tabella `CONFLUX_FEATS`).
- Con questo `monkSimpleFeats.ts` torna a 43 casi (come atteso da n5): riga in KNOWN con motivo «in correzione, lavoro/sf2-monk-slug-remaster». `sorcererSimpleFeats.ts`: riga invariata (83).
- Prove fisse: 23 test in `featSlugUnknownLib.audit.test.ts` (alias, inoltro, posizioni, condizioni, `slugs:`).

## 2) Correzioni (slug vero del loader; test parametrico `src/utils/slugApostrofi.featId.test.ts`)
Il test prende lo `_id` dai dati (`getFeatById(slug).rawId`, mai a memoria) e per ogni rilevatore verifica slug → true, `_id` → true, scheda vuota → false. Rosso prima su tutti i 24 rilevatori e sul contatore magus.
- **Ranger (9)** `rangerSimpleFeats.ts`: `hunter's-aim`, `companion's-cry`, `ranger's-bramble`, `warden's-boon/focus/guidance/reload/step`, `wolf-in-sheep's-clothing`.
- **Commander (5)** `commanderSimpleFeats.ts`: `banner's-inspiration`, `commander's-companion`, `officer's-education`, `officer's-medical-training`, `standard-bearer's-sacrifice`; stesso slug nella lista `parents` del grant di Battle Medicine (la chiave `grantedBy` `feat:officers-medical-training:battle-medicine` resta com'e': e' un identificativo salvato nelle schede).
- **Magus (5)** `magusSimpleFeats.ts` (contatore dei talenti di classe): `magus's-analysis`, `distant-waterbird's-poise`, `striker's-scroll`, `conjurer's-countermeasure`, `whirlpool's-pull`. Extra: `magusSpellcasting.ts` `CONFLUX_FEATS` aveva `conjurers-countermeasure` (corretto in `conjurer's-countermeasure`, tenuto lo slug storico `cascade-countermeasure`).
- **Barbarian (2)** `barbarianRageBlasts.ts`: `dragon's-rage-breath`, `spirit's-wrath` passati a `hasBarbarianFeat` (gli id `RageBlastId` dell'app restano `dragons-rage-breath`/`spirits-wrath`: sono i nomi delle carte e delle chiavi i18n, non del talento).
- **Bard (1)** `bardFeatEffects.ts`: `enigma's-knowledge`.
- **Con `!`/`?` (9)**: `guardianSimpleFeats.ts` `clang!`, `get-behind-me!`, `not-so-fast!`; `gunslingerSimpleFeats.ts` `come-at-me!`, `hit-the-dirt!`; `inventorSimpleFeats.ts` `just-the-thing!`, `no!-no!-i-created-you!`, `you-failed-to-account-for...-this!`; `psychicSimpleFeats.ts` `no!!!`. Dove il rilevatore confrontava solo lo slug (gunslinger, inventor, psychic) ora usa `characterHasEffectiveFeatId` (slug e `_id`).

### Forme storiche tenute (9, in `KNOWN_UNKNOWN_SLUG_GAPS` con motivo)
Il confronto ha gia' lo slug vero accanto: `guards-fury` (barbarianRage), `versatileFont` ×2, `domainFocus`, `ultimateFlexibility`, `advancedWeaponTraining` ×3, `whodunnit`. Non sono bug; tolti dal debito per non mescolarli ai veri.

### `devotionSpellSources.ts` `champion-advanced-devotion`: NON portata allo slug vero
Il talento vero (`advanced-devotion`, `feats/archetype/champion/`) non concede Lay on Hands: la descrizione dice «You gain one champion feat» (come Basic Devotion). Portare la chiave allo slug vero avrebbe acceso un incantesimo di devozione senza regola. La voce non e' mai scattata (slug inesistente), quindi l'ho rimossa (nessun cambio di comportamento) e ho corretto i commenti. Il registro resta per slug; i chiamanti (`featId` o `getFeatById(...).id`) non cambiano. Decisione di design, da confermare: se si vuole il Lay on Hands con la Dedizione del Campione, serve un'altra regola (non questa).

## 3) Effetti accesi sulle regole (controllo sulle descrizioni JSON)
Quasi tutti i rilevatori non hanno consumatori fuori dal proprio file (resta solo il contatore/riepilogo). Quelli con effetto:
- **Officer's Medical Training** (`recalcAbilitiesSkills.ts`): Medicina usa Intelligenza. Descrizione: «can use your Intelligence modifier in place of your Wisdom modifier for Medicine checks»: coerente. Test d'effetto: scheda con il talento per slug e per `_id` → `ability: 'int'` dopo il ricalcolo, senza il talento no. E Battle Medicine concesso al livello del talento (es. L5) con la scheda salvata per slug.
- **Dragon's Rage Breath / Spirit's Wrath** (`getRageBlasts`): cono 30 ft, danno livello d6, CD di classe; vespa 120 ft, 4d8 + Cos spirituale, +2 oggetto: gia' implementati sulla descrizione e coperti da test; ora scattano anche con lo slug vero e con l'`_id` (nuovo test).
- **Enigma's Knowledge** (`bardFeatEffects.ts`): solo la nota di Automatic Knowledge sul Ricordare Conoscenze; descrizione coerente.
- Gli altri (ranger, guardian, gunslinger, inventor, psychic, commander minori): nessun effetto numerico collegato oggi.

## 4) Test esistenti con slug inventati (corretti)
Alcuni test salvavano il talento con lo slug sbagliato che il rilevatore accettava (`officers-medical-training`, `hunters-aim`, `dragons-rage-breath`, `spirits-wrath`): non esistono nel loader, quindi con il rilevatore corretto non scattavano piu'. Aggiornati ai soli slug veri (non per ottenere verde: lo slug vecchio non puo' essere salvato da nessun percorso dell'app, `migrateFeatIds` e `featChoices` scrivono lo slug del loader o l'`_id`): `commanderSimpleFeats.test.ts`, `commanderFixes.test.ts`, `classSimpleFeats.activeFeats.a.test.ts`, `ensureGrantedFeat.activeCopies.test.ts`, `grantedFeatLevels.audit.test.ts`, `barbarianRageBlasts.test.ts` (costanti con lo slug vero).

## KNOWN
- `featSlugUnknown.known.ts`: GAPS 15 (3 iniziali + 2 Hierophant's Power + 9 storiche + `cascade-countermeasure` di `magusSpellcasting.ts`); debito 158 casi in 19 file. Righe rimosse: barbarianRage, barbarianRageBlasts, bardFeatEffects, classSpellExtras, clericDivineFont, clericDomainSystem, commander, fighterCombatFlexibility, fighterWeaponSpecialization, guardian, gunslinger, inventor, investigatorSimple, psychic; ridotte: devotionSpellSources 2→1, magusSimpleFeats 7→2, rangerSimpleFeats 11→2; aggiunta monk 43.
- `featSlugOnly.known.ts`: tolta solo `magusSimpleFeats.ts` (5→0, era il Set con gli slug storti); la riga di `championSimpleFeats.ts` non e' toccata.

## Comandi eseguiti
- `npx vitest run --config vitest.audit.config.ts` (completo): 22 file, 141/141 verdi.
- 38 file di test (classi toccate, devotionSpellSources, importCycles, rawFeatsReads.audit, ensureGrantedFeat, grantedFeatLevels.audit, situationalToggleCoverage.audit, slugApostrofi.featId): 522/522 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 22 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e browser (nessun CSS/UI toccati). 
- Non scansionati `src/components` e `src/pages`.

## Da ricontrollare nel browser
- Scheda Commander con Officer's Medical Training aperta da un salvataggio (slug del loader): Medicina con Intelligenza e Battle Medicine concesso.
- Scheda Barbarian istinto Drago/Spirito con Dragon's Rage Breath / Spirit's Wrath: carta dello scoppio presente.

## Correttivo (revisione del coordinatore: 1 media, 1 bassa)
- Merge di `lavoro/seguiti-finali-2` in questo branch (conflitto solo in `featSlugUnknown.known.ts`): riga monk/sorcerer tolte (chiuse nell'altro branch), riga summoner tolta (gia' a 0 dopo l'unione del lotto summoner), `fighterSimpleFeats.ts::hasReactiveStance::reactive-stance` aggiunto come caso VOLUTO per chiave (esatto per costruzione; motivo: non e' un talento Remaster, vedi `sf2-slug-fighter.md`).
- **MEDIA** `barbarianRageBlasts.ts`: Dragon's Rage Breath e Spirit's Wrath hanno il tratto `rage` (dati JSON) e ora hanno `available: isRaging(character)` come Elemental Explosion. `BarbarianBlastCards.tsx`: il tiro d'attacco di Spirit's Wrath e' disabilitato quando non disponibile e il suggerimento `barbarian.blastNeedsRage` vale anche per il tipo attacco (prima solo per i tiri salvezza). Test: senza Ira non disponibili, in Ira si' (entrambi).
- **BASSA** `recalcAbilitiesSkills.ts`: Officer's Medical Training («can use your Intelligence modifier in place of your Wisdom modifier») usa la migliore tra Int e Sag: `int` solo se Int > Sag, altrimenti Medicina resta su Sag. Test (`commanderFixes.test.ts`): Sag +4 / Int +3 → `wis`; Int +4 / Sag +2 → `int`; senza il talento resta `wis`. Il vecchio test dava `int` con 10/10 (comportamento «sempre Int»): aggiornato; anche `slugApostrofi.featId.test.ts` parte ora da Int 16 / Sag 10.
- Verifiche (2 worker, un comando alla volta): 11 file di test (blasts, barbarian, commander ×3, slugApostrofi, ensureGrantedFeat, grantedFeatLevels.audit, importCycles, rawFeatsReads.audit) 286/286; audit featSlugOnly + featSlugUnknown (maxForks=2) 40/40; `tsc -b` e eslint puliti. Browser non provato (pulsante disabilitato e suggerimento in `BarbarianBlastCards`): da ricontrollare.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `GuardianModal.tsx` (`ownedFeats`) confronta `f.featId === feat.id` con le voci di `getGuardianFeatsByLevel()` (id del catalogo interno, solo slug, tre con id senza `!`): una scheda salvata per `_id` non mostra i talenti di Guardiano; lo scanner non vede `feat.id` (variabile, non letterale). Estendere l'audit alle liste `{ id: 'slug' }` usate come cataloghi di talenti e passare il confronto a `featIdMatches`.
- Candidato strumento: i 2 `_id` inventati di `rangerSimpleFeats.ts` (`67qjW2R4hN7dI7b3`, `3fZ5K9hJxG8pL2m1`) e il resto del debito (monk, sorcerer, investigator, bard, alchemist) restano in KNOWN.
- Lezione nuova: docs/lezioni/test-tipi-lint.md — `LoadedFeat.rawId` e' opzionale nel tipo: nei test usa `if (!feat?.rawId) throw` prima di `return feat.rawId`, altrimenti `tsc -b` fallisce (TS2322).
