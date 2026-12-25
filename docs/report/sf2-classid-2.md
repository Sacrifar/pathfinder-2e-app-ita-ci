# sf2-classid-2: audit classIdText esteso, id di classe a mano, dedizioni per slug e _id

## Esito
Fatto. Worktree dedicato `.claude/worktrees/sf2-classid-2`, branch `lavoro/sf2-classid-2` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push. Il worktree e il branch `lavoro/sf2-audit-classid` (uniti, senza modifiche) sono stati rimossi come da richiesta.

## 1. Audit `classIdText` esteso (`src/audit/classIdTextLib.ts`)
Oltre ai confronti, `.includes/.startsWith…`, array `.includes(classId)` e `classIds: […]` già coperti, ora riconosce:
- **`switch (…classId) { case 'x': }`** (corpo del blocco, `case` testo o id) — via `switch-case`;
- **costanti** `const X_CLASS_ID = '…'` / `const WORD = '…'` confrontate col classId (valore della costante) — via `constant`;
- **QUALUNQUE letterale uguale a un id di classe reale** in codice non di test (costanti, mappe, `case`, array, chiavi di oggetto, argomenti): è la forma più robusta e ha trovato anche ciò che il vecchio scanner non vedeva — via `id-literal`;
- **`className`** (anche con `.toLowerCase()`) confrontata con un letterale che NON è il nome esatto di una classe del loader (typo) oppure passata per `toLowerCase()` e confrontata con un letterale con maiuscole («Bard»): non scatta mai — kind `unknown-name`. I nomi risolti dai dati (`getClassNameById`, `selectedClass.name`) confrontati col nome ESATTO restano il modello e non sono casi.
- Test fissi: `classIdTextLib.audit.test.ts` 8 test (3 nuovi: switch, costante + id ovunque, className). `src/types/character.ts` (mappa di migrazione del vecchio id del Cineticista) non è scansionato (la radice `types` non è in elenco): tabella di migrazione, volutamente con id a mano.
- **Censimento con le estensioni: 82 casi** (81 id a mano + 1 `unknown-name`); **dopo le correzioni 78**, tutti voluti nel KNOWN.

## 2. Correzioni dal censimento
- `utils/alchemistResearchField.ts:84` `isAlchemist`: id dell'Alchimista scritto a mano → `!!character.classId && character.classId === getClassIdByName('Alchemist')` (come da revisione).
- `utils/wizardSimpleFeats.ts` (3 funzioni: `getWizardFeats`, `getWizardFeatsByLevel`, `hasWizardFeat`): `const wizardClassId = 'RwjIZzIxzPpUglnK'` a mano (trovato dal nuovo scanner, non dalla revisione) → `getClassIdByName('Wizard')` con il guard sul classId vuoto.
- Il risultato è identico (gli id erano giusti): sono correzioni di convenzione, quindi i test sono di non regressione (verdi prima e dopo), con scheda vera (Mago / Alchimista veri, altra classe, nome «Wizard»/«Alchemist» come classId, nessuna classe).

## 3. Le quattro `has*Dedication` (solo-slug, dalla revisione)
`hasGunslingerDedication`, `hasPsychicDedication`, `hasSwashbucklerDedication`, `hasThaumaturgeDedication` confrontavano `f.featId === '<slug>'`: una dedizione salvata con l'`_id` Foundry non era riconosciuta. Ora usano `hasEffectiveFeat(character, '<slug>')` (alias di `characterHasEffectiveFeatId`, nome riconosciuto dallo scanner). **Attivi o effettivi?** Stessa lista di prima, `getEffectiveFeats` (attivi e di livello ≤ al personaggio): è come lavorano le altre dedizioni già migrate (Ghost, Beast Lord, Dragon Disciple: `getActiveFeats` + `feat.level <= character.level`, cioè la stessa cosa); `hasWerecreatureDedication` resta ancora sul solo slug (non toccata, ha il suo conteggio nell'audit).
- **Effetti che si accendono:** con la dedizione per `_id`, `isGunslingerArchetype`, `isPsychicArchetype`, `isSwashbucklerArchetype`, `isThaumaturgeArchetype` (= dedizione && NON essere di quella classe) diventano veri per un personaggio di un'altra classe, come già con lo slug. Regola: la Dedication è il talento che dà l'accesso all'archetipo, quindi riconoscerla per `_id` è giusto; un personaggio della classe stessa non è «archetipo» (testato). Nessun altro effetto: cambia solo il riconoscimento dell'`_id`.
- `featSlugOnly.known.ts`: solo le quattro righe, ognuna −1 (gunslingerArchetype 7→6, psychicArchetype 7→6, swashbucklerArchetype 3→2, thaumaturgeArchetype 5→4).

## Test
- `archetypeDedicationsSlugId.test.ts` (nuovo, 14): per le 4 dedizioni `_id` (dai dati) → true, slug → true, assente / altro talento → false; livello superiore non conta (né `_id` né slug); `isXArchetype` vero per un'altra classe (con `_id` e con slug), falso per la classe stessa; Alchimista e funzioni del Mago come sopra. **Rosso prima: 8 test** (dedizione e archetipo per `_id` × 4); gli altri 6 (Alchimista, Mago, ecc.) verdi prima e dopo.
- Audit `classIdText` 4 + `classIdTextLib` 8 verdi.

## KNOWN (`classIdText.known.ts`), 78 casi voluti
- `data/classProgressions.ts` (61): tabelle di dati indicizzate per id (progressioni, mappa id → nome); `data/spellSlotProgression.ts` (11): registro dei lanciatori con `classId`; `data/classResourceTemplates.ts` (5, per chiave): non può importare il loader (`moduleInitOrder.test.ts`); `utils/characterActions.ts::getCharacterActions::investigator`: `className` è qui lo SLUG costruito apposta (`toLowerCase().replace(/\s+/g,'-')`). Per ognuno il motivo è scritto nel file.

## Comandi eseguiti (2 fork, un comando alla volta)
- Audit (`vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`): `classIdText*` 12 verdi; `featSlugOnly` + `featSlugUnknown` 4 file / 40 verdi; **suite intera `audit:effects` 24 file / 153 verdi** (sweep invariato).
- `npx vitest run --maxWorkers=2` su archetypeDedicationsSlugId, classIdChecks, gunslinger*, psychic*, swashbuckler*, thaumaturge*, alchemist*, wizard*, classSimpleFeats, classFeatEntries, importCycles, rawFeatsReads.audit, dedication*, archetype*, featAvailability, prereq*, modali Alchemist/Wizard/Gunslinger/Psychic/Swashbuckler/Thaumaturge: 65 file / 967 verdi.
- `npx tsc -b` pulito; eslint sui file toccati 0; `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
Scheda con una Dedication d'archetipo (Pistolero, Psichico, Spadaccino, Taumaturgo) scelta dal selettore (salvata con l'`_id`), classe diversa: le voci dell'archetipo (talenti, incantesimi/risorse) compaiono come con lo slug. Per le schede già migrate in slug nessun cambio. Alchimista e Mago: nessun cambio visibile.

## Non verificato
Nessun browser. Lo scanner non riconosce confronti con variabili locali non costanti (limite dichiarato nell'intestazione).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — un id di classe reale scritto in un sorgente (anche in una costante locale `const wizardClassId = '…'`) lo trova l'audit `classIdText` con la regola «qualunque letterale uguale a un id di classe»: la scansione dei soli confronti con `classId` non basta.
- Candidato strumento: la stessa regola «qualunque letterale uguale a un id» per gli id di talento (slug/`_id` a mano in costanti e mappe), oggi coperta solo nei confronti e negli helper di `featSlugOnly`/`featSlugUnknown`.
