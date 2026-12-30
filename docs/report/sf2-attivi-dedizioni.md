# Report sf2-attivi-dedizioni (Dedizioni e talenti d'archetipo inattivi)

Branch `lavoro/sf2-attivi-dedizioni` (da `lavoro/seguiti-finali-2`). Niente push. Il lotto 2 (`lavoro/sf2-attivi-motore`) non è toccato.

## Esito
Fatto. In `archetypeDedication.ts` i talenti d'archetipo INATTIVI (slot 'archetype' con Archetipo Gratuito spento, e figli concessi solo da loro) non contano più per: vincolo dei due talenti, tracking `archetypeDedications` e destini mitici (decisione del coordinatore, stessa regola dei talenti sopra il livello). Nessuna voce viene cancellata; riaccendendo la variante tutto torna. Le funzioni che modificano dati salvati restano sul grezzo.

## File e comportamento
`src/utils/archetypeDedication.ts` (import di `getActiveFeats` da `featSlotUsage`):
- `getMythicDestinies` (e quindi `findExtraMythicDestinies`, `isSecondMythicDestiny`, il filtro di FeatBrowser): lavora su `getActiveFeats`.
- `findIrregularDedications`: le `entries` della simulazione livello per livello vengono da `getActiveFeats`.
- `sameLevelReorderingResult`: `others` da `getActiveFeats` (stessa base della simulazione).
- `recalculateDedicationTracking` (usata da `reconcileDedicationTracking` a ogni ricalcolo e da `prepareStoredCharacter`): `sortedFeats` da `getActiveFeats`. È dato derivato, ricostruito a ogni ricalcolo, quindi il tracking segue la variante.
Lasciati sul grezzo: `migrateFeatIds`, rimozione dell'archetipo (`removeDedicationAndArchetypeFeats`), `removeSingleDedicationEntry`, il prune `handPicked` di `pruneGrantedDedicationTracking` (se leggesse gli attivi, riaccendere la variante farebbe perdere il tracking).

## Test
Nuovo `src/utils/archetypeDedicationInactive.test.ts` (8 test, scritti prima del fix: 4 rossi, poi verdi):
- vincolo: Wizard Dedication + Basic Wizard Spellcasting in slot archetype, poi Rogue Dedication in slot di classe: FA spento → nessuna irregolarità (`findIrregularDedications` vuota, `canSelectFeatWithDedicationConstraint` regolare, tracking senza `wizard`); FA acceso → Rogue irregolare con `wizard` che manca 1 talento (tracking `wizard {2, 2}`); A in slot di classe conta anche a FA spento.
- tracking: spento `{rogue}`, acceso `{wizard, rogue}`; `feats` resta di 3 voci e riaccendendo la variante il tracking torna.
- destini mitici (Apocalypse Rider / Archfiend, due Dedizioni reali): spento il destino in slot archetipo non conta e non scatta l'avviso «un solo destino»; acceso sì.

- Dedizione CONCESSA (correttivo del reviewer, 2 test): Rogue con racket Eldritch Trickster (`eldritchTricksterArchetype: 'wizard'`), FA spento. `ensureEldritchTricksterDedication` mette Wizard Dedication in slot 'archetype' con `grantedBy: 'eldritch-trickster'`; resta ATTIVA perché nessun talento ha quell'id (`isInactiveArchetypeFeat`, riga 28: il concedente non è una voce dei talenti). Con Basic Wizard Spellcasting in slot di classe il tracking è `wizard { dedicationLevel: 1, featsCount: 2 }` (uguale a FA acceso); una Rogue Dedication successiva in slot di classe resta irregolare (Wizard ha ancora bisogno di 1 talento) e `canSelectFeatWithDedicationConstraint` segnala Bard Dedication. Test totali del file: 10, verdi. Nessun file di `rogueEldritchTrickster`/`ensureGrantedFeat` toccato.

Fixture riallineate alla premessa «Dedizione a mano in slot 'archetype' ⇒ serve Archetipo Gratuito acceso» (nessuna asserzione cambiata, solo `variantRules.freeArchetype: true` aggiunto): `archetypeDedication.duplicate.test.ts` (build), `classArchetypeDedication.test.ts` (2 test), `dedicationRule.test.ts` (3 test Wrestler), `FeatBrowserDedicationFollowUp.test.tsx` (8 test), `FeatBrowserAdditionalFeats.test.tsx` (build). Prima della riga aggiunta fallivano proprio perché la Dedizione inattiva non conta più (comportamento voluto).

## Comandi eseguiti
- 142 file di test con `slotType: 'archetype'`/Dedication/archetypeDedication (fuori da `src/data` e `src/audit`): dopo le fixture, verdi (primo giro 2 file rossi → corretti → rilanciati verdi).
- `npx tsc -b`: 0 errori. `npx eslint` sui 7 file toccati: 0 problemi.
- `npm run audit:effects` (include archetype-testmatrix): 17 file verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<8 file>"`: VERDE.

## Da ricontrollare nel browser
1. FA spento, Wizard Dedication + un talento Wizard nello slot archetipo (barrati «inattivi»), poi Rogue Dedication in uno slot di classe: nessun avviso di Dedizione irregolare; riaccendendo Archetipo Gratuito compare l'avviso «Wizard ha bisogno di 1 talento».
2. FA spento con un destino mitico nello slot archetipo: nessun avviso «un solo destino mitico» anche con un secondo destino nello slot di classe.

## Non verificato
Suite completa; browser.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: i fixture con `slotType: 'archetype'` senza `freeArchetype: true` sono la causa ricorrente dei rossi quando un lettore passa a `getActiveFeats` (stesso schema nei lotti sf2-talenti-attivi e qui, 5 test file): un lint di test o un helper `heroWithArchetypeSlot` che imponga la variante accesa eviterebbe il giro.
