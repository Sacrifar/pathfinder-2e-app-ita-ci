# sf2-slug-psychic: psychicSimpleFeats.ts a slug + _id, due effetti sbagliati corretti

## Esito
`src/utils/psychicSimpleFeats.ts`: i 39 confronti solo-slug di `featSlugOnly` sono a 0 (riga tolta da `featSlugOnly.known.ts`); nessuna riga psychic in `featSlugUnknown.known.ts` (gli slug storti, `no`, erano gia' stati corretti in sf2-slug-apostrofi): nessun slug inesistente residuo. I 44 rilevatori di talento passano tutti da `characterHasEffectiveFeatId` (alias `hasEffectiveFeat`): slug e Foundry `_id`, stessi filtri di prima (`getEffectiveFeats`). Non ho toccato nessun controllo di classe (`isPsychicClass`, `classId`): in questo file non ce ne sono, e `lavoro/sf2-audit-classid` non e' interessato.

## Cosa e' cambiato
- **Rilevatori (44)**: uno per ciascun talento di classe dello Psichico dei dati Remaster (44, il test lo verifica contro il loader, escludendo Cantrip Expansion e Steady Spellcasting che hanno il trait `psychic` ma sono talenti condivisi). Slug dai dati (`dark-persona's-presence`, `no!!!`…), nessun `_id` scritto a mano (prima `hasAmpFocus`, `hasTwinPsyche`, `hasAutonomicPsychicAction`, `hasConstantLevitation` ne avevano di scritti). Rimosso l'import di `getEffectiveFeats`. Nessun rilevatore su talenti inesistenti.
- **Chiamanti (controllati uno per uno)**: `PsychicModal.tsx` (badge dei talenti e 4 numeri), `PsychicBlastsPanel.tsx` (`hasPsiBurst`, `hasPsiStrikes`, `hasViolentUnleash`, `hasPsiCatastrophe`, `hasCranialDetonation`), `psychicUnleashPsyche.ts` (`hasTwinPsyche`), `recalcMovementSenses.ts` (`hasConstantLevitation`: Velocita di volo). Il riconoscimento per `_id` e' l'unica novita' per i rilevatori che erano solo-slug: le schede salvate per slug (dopo `migrateFeatIds`) funzionavano gia'.
- **Effetti controllati sulle descrizioni JSON** (due erano sbagliati, in `PsychicModal`):
  - **Mental Buffer** (resistenza mentale meta' livello, min 1; = livello con la Psiche scatenata) e **Psi Burst** (`ceil(livello/2)d4`): coerenti; ora provati anche con l'`_id`.
  - **Signature Spell Expansion** (livello 10): la descrizione dice «You gain two additional signature spells». Il badge mostrava `+1` (liv. 10) / `+2` (14) / `+3` (18): sbagliato. `getPsychicSignatureSpellExpansion` ora restituisce 2 se il talento e' presente (il filtro di livello del talento resta in `getEffectiveFeats`), altrimenti 0.
  - **Deep Roots** (livello 14): la descrizione dice «1d6 mental damage per rank of the spell» quando il bersaglio finisce i comandi; il badge mostrava `+N temp HP` (livello + Saggezza), inventato. Tolta `getDeepRootsTempHP` (unico chiamante: il badge) e il badge dice ora `1d6 mental / spell rank` (stringa inglese come gli altri `effect` del modale).
  - `hasConsciousSpellSpecializationBonus` (+1 CD) e gli altri derivati: non toccati, nessun chiamante.
- Nota: `hasConstantLevitation` (Velocita di volo) era gia' slug + `_id`; invariato.

## Test
`src/utils/psychicSimpleFeats.featId.test.ts` (nuovo, modello gunslingerWay): tabella dal sorgente (44, uguali ai talenti di classe dello Psichico nei dati); per ognuno `_id` dai dati → true, slug → true, assente/altro → false; sopra livello e archetipo inattivo → false; nessun confronto grezzo; piu' i numeri: Mental Buffer (livelli 1/7, Psiche scatenata, slug e `_id`), Psi Burst, Signature Spell Expansion = 2 (livelli 9/10/18, slug e `_id`), `getDeepRootsTempHP` non piu' esportata. 52 test verdi. Non rieseguito sul vecchio file; il rosso «prima» e' l'audit `featSlugOnly` (39 casi dichiarati → 0) e, per i due numeri, il valore atteso diverso dal vecchio (`+1/+2/+3`).

## Comandi eseguiti (2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2`: psychicSimpleFeats.featId, classSimpleFeats.activeFeats.e, flySpeedEngine, psychicActions, psychicAmpDamage, psychicAmps, psychicBlasts, psychicMind, psychicRemaster, slugApostrofi.featId, importCycles, rawFeatsReads.audit: 12 file, 168/168 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 40/40 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse). Browser: `PsychicModal` tocca solo due stringhe del badge (Deep Roots, Signature Spell Expansion): da vedere nel QA finale.

## Da ricontrollare nel browser
- Scheda Psichico con Signature Spell Expansion (livello ≥ 10) e Deep Roots (≥ 14): i badge mostrano `+2` e `1d6 mental / spell rank`.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i badge `effect:` di `PsychicModal` hanno testo inglese scritto nel componente e numeri duplicati rispetto alle regole (qui due erano sbagliati): un test che confronti ogni `effect` numerico con la descrizione del talento non esiste; vale la pena per i modali di classe.
- Lezione nuova: nessuna.
