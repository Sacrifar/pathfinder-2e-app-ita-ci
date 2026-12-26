# SF2 lotto 4c, gruppo evocatori: letture di character.feats su getActiveFeats / getEffectiveFeats

## Esito
Fatto. Branch `lavoro/sf2-4c-evocatori` (base `lavoro/seguiti-finali-2`), un commit `fix(talenti-attivi-4c): ...`. Nessun push.
17 file del gruppo migrati; 17 righe tolte da PENDING (lotto 4c); nessuna regola di gioco cambiata.

## File e comportamento
Con Archetipo Gratuito spento i talenti in slot `archetype` (e i figli concessi solo da loro) non hanno piu' effetto in questi lettori; con il PG sotto il livello del talento nessun effetto (voce sempre conservata in `feats`).

Migrati a `getEffectiveFeats(character)` (il vecchio controllo di livello identico, `(f.level ?? 1) <= (character.level || 1)`, e' stato tolto perche' ora e' dentro l'helper): 13 letture
- `psychicAmps.ts` hasPsychicFeat; `psychicConsciousMind.ts` getParallelBreakthroughCantrip
- `eidolonFeats.ts` hasEvolutionFeat; `summonerSpells.ts` getEidolonDualStudiesSkill (anche i rilevatori Link Focus passano da hasEvolutionFeat)
- `kineticistReminders.ts` getKineticistReminders (+ rinominata la variabile locale `feats` in `featReminders`: `...feats]` era un falso positivo dello scanner)
- `necromancerThralls.ts` getWidespreadFascinations, getGraveSpells
- `runesmithInvocations.ts` getRunesmithInvocationInfo; `runeWard.ts` hasRuneWard
- `geomancerAttunement.ts` getTerrainAttunement; `companionStage.ts` featsUpToLevel (alimenta tutti i rilevatori di compagno: Mammoth Lord, Animal Trainer, specializzazioni, stadio)
- `animalCompanion.ts` hasFeatAtCurrentLevel; `leshyFamiliar.ts` hasActiveFeat

Migrati a `getActiveFeats(character)` : 8 letture
- Con controllo di livello gia' presente e MANTENUTO (tipo parziale senza `variantRules` obbligatorio, che `getEffectiveFeats` richiede, o semantica diversa): `kineticistBlast.ts` hasKineticistBlastFeat e hasSafeElementsFeat (`BlastCharacterLike` allargato a `Partial<Pick<Character,'variantRules'|'level'>> & { feats?: CharacterFeat[] }`), `kineticistDedicationElements.ts` (due letture: uscita anticipata e elenco, `level` e' un parametro), `necromancerThralls.ts` hasNecromancerFeat (tipo allargato con `Partial<Pick<Character,'variantRules'>>`), `mindSmithWeapon.ts` findActiveFeat (nuovo alias `MindSmithCharacter`), `runesmithFamiliar.ts` hasAny (il livello ripiega su 20 se manca: semantica diversa da getEffectiveFeats, tenuta).
- Contatore del builder: `summonerEidolon.ts` getEvolutionFeatCount («Evoluzioni selezionate»): non filtrava per livello e continua a non farlo.

Lasciate sul grezzo, con `// feats-grezzo:` (2 righe, `necromancerThralls.ts`): `getWidespreadFeatSlots` (indice nella lista completa) e `setWidespreadFascination` (riscrive la voce per indice). Nota: una copia inattiva di Widespread Fascination compare ancora tra gli slot e occupa la sua affascinazione tra le «gia' prese»: e' il comportamento di prima, l'indice deve restare quello della lista completa; non cambiato.

Test esistente toccato: `kineticistBlast.test.ts`, solo le due fixture `mk` (le voci ora sono `CharacterFeat` complete con `source: 'class'`, per il tipo allargato). Nessuna asserzione cambiata.

PENDING: tolte le 17 righe `utils/animalCompanion.ts`, `companionStage.ts`, `eidolonFeats.ts`, `geomancerAttunement.ts`, `kineticistBlast.ts`, `kineticistDedicationElements.ts`, `kineticistReminders.ts`, `leshyFamiliar.ts`, `mindSmithWeapon.ts`, `necromancerThralls.ts`, `psychicAmps.ts`, `psychicConsciousMind.ts`, `runeWard.ts`, `runesmithFamiliar.ts`, `runesmithInvocations.ts`, `summonerEidolon.ts`, `summonerSpells.ts`. Nessuna riga del gruppo resta (le due letture marcate non contano per lo scanner).

Prove: `src/utils/evocatori.activeFeats.test.ts` (nuovo, 43 test). Un talento REALE per ogni file toccato: conservation-of-energy, parallel-breakthrough, un talento con «evolution» nello slug, link-focus, dual-studies, safe-elements, weapon-infusion, Kineticist Dedication (Bardo), Kinetic Activation, Deathly Scream, Widespread Fascination, glyph-familiar, chain-of-words, rune-ward, Geomancer Dedication, Mind Smith Dedication, Mammoth Lord Dedication, Animal Trainer Dedication, Mature Animal Companion (Ranger), leshy-familiar / leshy-familiar-secrets (Druido). Per ognuno: (a) slot `archetype` con Archetipo Gratuito spento = nessun effetto, acceso = effetto, slot `class` = effetto; (b) livello 6 con PG a 4 = nessun effetto e la voce resta, PG a 6 = effetto.

Mutazione a mano (tutti i lettori rimessi sul grezzo `character.feats ?? []`, poi `git checkout -- src/utils`): 34 test rossi su 43. La faccia (a) diventa rossa per TUTTI i 17 lettori. La faccia (b) diventa rossa dove il file usa getEffectiveFeats; resta verde (come atteso) dove il controllo di livello e' del file (kineticistBlast, kineticistDedicationElements, hasNecromancerFeat, runesmithFamiliar, mindSmithWeapon) e per getTerrainAttunement, dove `rollOptionPickValues(..., character.level)` filtra gia' per livello la scelta.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-4c-evocatori lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run src/utils/evocatori.activeFeats.test.ts`: 43 passati (prima correzione di un'aspettativa mia sul tipo di danno).
- `npx vitest run` su 57 file (test dei 17 file, test che li importano via grep, ImpulsePanel, NecromancerModal, petsPanelLogic, impulse*, kineticist*, psychic*, runesmith*, `__reference__` evocatori, `rawFeatsReads.audit.test.ts`, `importCycles.test.ts`): 57 file, 751 test passati.
- `npx tsc -b`: exit 0. `npx eslint` sui file toccati: exit 0.
- Mutazione descritta sopra, poi ripristino e controllo `git status` pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: VERDE al momento della consegna del gruppo.
- Correttivo (2026-11-19, coordinatore): in `evocatori.activeFeats.test.ts` il test «getRunesmithInvocationInfo (Chain of Words)» usava l'ID Foundry di Runesmith scritto a mano; ora usa `getClassIdByName('Runesmith')` (come gli altri casi del file). Nessuna asserzione cambiata. Riverifiche (dopo il correttivo, con `--base` sul merge-base `0aed81402` perche' `lavoro/seguiti-finali-2` e' avanzato con altri gruppi uniti): vedi il messaggio al coordinatore.

## Non verificato
- Suite completa, `test:all`, `tsc` di altri worktree: non lanciati (compito dice di no). Browser non aperto.
- I chiamanti che passano `{ ...character, feats: getActiveFeats(character) }` (ImpulsePanel righe ~300/333) ora filtrano due volte: innocuo, non toccato (fuori gruppo).
- Fixture dei test esistenti con talenti in slot `archetype` senza Archetipo Gratuito: nessuna e' diventata rossa in questo gruppo.

## Da ricontrollare nel browser
- Scheda di un Cinetista (o personaggio con Kineticist Dedication in slot archetipo) con Archetipo Gratuito spento: pannello impulsi e blast senza opzioni dei talenti inattivi; acceso, tornano.
- Evocatore (Summoner) con Link Focus / Dual Studies / evoluzioni in slot archetipo: Archetipo Gratuito spento = niente focus pool ne' abilita' dell'eidolon da quei talenti; il contatore «Evoluzioni selezionate» non conta gli inattivi.
- Druido/Ranger con Leshy Familiar, Mature Animal Companion o Dedizioni di compagno (Mammoth Lord, Animal Trainer) in slot archetipo: Archetipo Gratuito spento, niente famiglio leshy / stadio / specializzazioni.
- Negromante con grave spell da talento in slot archetipo: Archetipo Gratuito spento, la lista degli incantesimi di tomba non li ha.
- Runesmith con Rune Ward / Glyph Familiar / invocazioni, Geomante con Geomancer Dedication, Mind Smith Dedication: Archetipo Gratuito spento, nessun effetto; il pannello situazionale di Rune Ward non offre il toggle.
- Psichico con Conservation of Energy / Parallel Breakthrough in slot archetipo: Archetipo Gratuito spento, nessun effetto.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — scanner `rawFeatsReads.audit.test.ts`: `[...criticalBlasts, ...feats]` conta come lettura grezza (falso positivo): rinomina la variabile locale invece di segnare la riga.
- Candidato strumento: il pattern alias di `rawFeatsReads.audit.test.ts` (`\.\.\.` + `[\w?.]+\.feats`) dovrebbe richiedere un identificatore prima di `.feats` (es. `\b\w[\w?.]*\.feats`), cosi' `...feats]` non e' piu' un falso positivo. Fuori ambito qui (non si tocca lo scanner).
- Candidato strumento: `getEffectiveFeats` richiede `variantRules` non opzionale (`Pick<Character,'variantRules'>`): per i tipi parziali (`BlastCharacterLike`, `Pick<Character,'feats'|'level'>`) si e' dovuto ricadere su getActiveFeats piu' controllo di livello proprio; allargare la firma a `Partial<Pick<Character,'variantRules'>>` in featSlotUsage.ts toglierebbe i duplicati.
