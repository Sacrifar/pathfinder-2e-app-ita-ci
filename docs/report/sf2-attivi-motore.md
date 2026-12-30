# Report sf2-attivi-motore (lotto 2: motore e scheda leggono i talenti attivi)

Branch `lavoro/sf2-attivi-motore` (da `lavoro/seguiti-finali-2`, fast-forward all'avvio del lavoro). Niente push.

## Esito
Fatto. Cinque lettori che decidono «possiede / applica» ora passano da `getActiveFeats(character)` (`src/utils/featSlotUsage.ts`): un talento messo a mano nello slot 'archetype' con Archetipo Gratuito spento (e i figli concessi solo da lui) non produce più effetto. Nessuna voce viene cancellata (invariante builder: `character.feats` resta completo).

## File e comportamento
Migrati a `getActiveFeats`:
- `src/utils/deepLore.ts`: `hasDeepLore` (da cui `getDeepLoreExtraSpellsPerRank`, `canSelectSpellForDeepLore`, `setDeepLoreExtraSpell`) e `getDeepLoreSpellsForRepertoire` (incantesimi di Deep Lore nel repertorio). Il ricalcolo li toglieva già dalla copia di lavoro; ora anche la scheda/il picker, che leggono il personaggio salvato, non li vedono.
- `src/utils/dedicationSpellcasting.ts`: `getDedicationSpellcastingList` (le Dedizioni da incantatore e i loro gradi Basic/Expert/Master + Breadth) e `choiceStrings` (tradizione/lignaggio scelti nella Dedizione). Una Dedizione inattiva non dà più incantesimi.
- `src/utils/archetypeDomainFeats.ts`: `copiesOf` (base di `getPickedDomains`, `getGodlingDomain`, `getClaimedDomains`, `getActiveGodlingDomain`, `isGodlingOvercharged`, domini già presi nei picker).
- `src/utils/classSpellExtras.ts`: Versatile Font (`getCharacterFontSpells`) e Maker of Miracles (decimo slot in più).
- `src/utils/ancestryBackgroundEffects.ts`: `resolveLoreSkills` (Lore aggiuntiva di Additional Lore).

Il filtro di livello resta dov'era in ciascun lettore (l'helper applica solo la regola Archetipo Gratuito, come da report precedente).

### Lasciati sul grezzo (volutamente)
- `characterRecalculator.ts`: gli accessi a `character.feats` sono (a) nella fase di preparazione `ensure*`/`reconcile*`/`prune*`, che devono vedere tutto (piano, concessioni, Dedizioni), (b) il calcolo dell'insieme degli inattivi (`getInvalidAncestryFeats`, `getInactiveArchetypeFeats`) e il merge che rimette le voci al loro posto, (c) la riparazione degli slug con parentesi. Tutto ciò che sta dentro `recalculateCharacterInner` lavora GIÀ sulla copia senza gli inattivi: nessuna lettura del grezzo dopo il filtro, quindi nessuna migrazione.
- `characterAtLevel.ts`: costruisce una vista per il controllo dei prerequisiti (esclude i talenti sopra il livello e quello dello slot aperto, per indice in `character.feats`) e poi chiama `recalculateCharacter`, che filtra da sé. Gli indici devono riferirsi alla lista completa.
- `characterSelections.ts`: cambio di background/specializzazione: riscrive la lista dei talenti (aggiunge/toglie voci concesse). Modifica dati, deve vedere tutto.
- `archetypeDomainFeats.ts` `resetGodlingOverchargeOnRest`: azzera una scelta SALVATA; deve toccare anche le copie inattive.

### `archetypeDedication.ts` (solo analisi, non toccato)
Cosa servirebbe, riga per riga (numeri del file attuale):
- 46-73 `migrateFeatIds`, 497 (rimozione dell'archetipo), 561-571 `removeSingleDedicationEntry`, 820 (`handPicked` nel prune del tracking): migrazioni/rimozioni, restano sul grezzo.
- 278-280 `getMythicDestinies`: decide «ha una Dedizione mythic destiny» → candidata a `getActiveFeats` (una Dedizione mythic in slot archetype con FA spento non dovrebbe contare). Dipende da chi la usa per effetti: da verificare prima.
- 642-646 e 689-695 (vincolo «due altri talenti dell'archetipo prima di una nuova Dedizione» / elenco delle Dedizioni in corso): oggi contano anche le voci inattive. Decisione di design necessaria: per la regola le voci inattive non esistono (slot che non c'è), ma la scheda le mostra barrate; servirebbe passare `getActiveFeats` nelle `entries` e aggiornare i test del vincolo (`dedicationRule`).
- 743-752 `reconcileDedicationTracking`/costruzione di `archetypeDedications`: gira nella fase di preparazione sul grezzo, quindi il tracking include le Dedizioni inattive. Chi legge `character.archetypeDedications` per applicare effetti le vedrebbe attive: servirebbe costruire il tracking da `getActiveFeats` (ma il prune 820 deve restare sul grezzo, altrimenti la variante riaccesa perderebbe il tracking). Non toccato: gestisce proprio le Dedizioni.

## Test
`src/utils/archetypeActiveReaders.test.ts` (6 test, talenti REALI in slot 'archetype', FA spento → effetto assente, `freeArchetype: true` → presente):
1. Wizard Dedication → `getDedicationSpellcastingList` (vuota / `wizard` arcano); stessa Dedizione in slot di classe sempre presente.
2. Wizard Dedication + Basic Wizard Spellcasting → niente slot da spenta, slot di rango 1 da accesa.
3. Deep Lore → `hasDeepLore` e `getDeepLoreSpellsForRepertoire`.
4. Godling Dedication con `godlingDomain: 'moon'` → `getGodlingDomain` / `getPickedDomains` (dominio d'archetipo).
5. Versatile Font → `getCharacterFontSpells` (`harm` solo da accesa).
6. Additional Lore → `resolveLoreSkills` (Cooking Lore solo da accesa).

## Correttivo (reviewer, 2 BASSE; sessione riserva-b3)
1. `classSpellExtras.ts` `getCharacterFontSpells`: Versatile Font ora riconosciuto anche per Foundry `_id` `yZ7EcM9CLddZz8Hl` (verificato in `src/data/pf2e/feats/class/cleric/level-2/versatile-font.json`), costante `VERSATILE_FONT_ID`. Test in `archetypeActiveReaders.test.ts` con `featId` = `_id`: FA spento in slot archetype → niente `harm`; FA acceso e slot di classe → `heal`+`harm`. Mutazione (tolto l'`_id`): test ROSSO; ripristinato.
2. `archetypeActiveReaders.test.ts` (ora 9 test):
   - figlio concesso: Wizard Dedication attiva (slot di classe) + Basic Wizard Spellcasting con `slotType: 'archetype'`, `source: 'bonus'`, `grantedBy: 'cleric-dedication'` (Cleric Dedication a mano, inattiva): FA spento → niente slot di rango 1 da quel grado, acceso → 1; con `grantedBy: 'wizard-dedication'` (attiva) resta 1. Godling con `grantedBy` una Dedizione inattiva: `getPickedDomains` vuoto da spento, `['moon']` da acceso.
   - giro completo con `recalculateCharacter`: Fighter L6 + Wizard Dedication + Basic in slot archetype, FA acceso → `knownSpells: ['spell-x']` → FA spento (`archetypeCasting` sparisce, `feats` 2 voci) → riacceso: `archetypeCasting` e `knownSpells` intatti.
   - Mutazioni a mano (poi ripristinate, `git diff` pulito sui file di produzione tranne la correzione 1): `dedicationSpellcasting.ts` con `character.feats` al posto di `getActiveFeats` → 3 test rossi (compreso il figlio); `archetypeDomainFeats.ts` `copiesOf` sul grezzo → 2 test rossi (figlio e Godling).
   - **Il giro completo con `recalculateCharacter` NON diventa rosso senza il filtro dei lettori**: il ricalcolo lavora già su una copia senza le voci inattive, quindi `knownSpells` resta intatto comunque. Il test protegge l'invariante del builder (le voci e gli incantesimi sopravvivono a spegni/riaccendi), non il filtro dei lettori, che è coperto dagli altri test.
- Fuori ambito, segnalato: `clericDivineFont.ts:88` (`hasVersatileFont`) riconosce Versatile Font solo per slug e non legge `getActiveFeats`; stessa lacuna dell'`_id` sul pannello del font.

## Comandi eseguiti
- `git merge lavoro/seguiti-finali-2`: fast-forward.
- `npx vitest run` sui test dei file toccati (archetypeActiveReaders, archetypeFeatInactive, archetypeDomainFeats, dedicationSpellcastingList, ancestryBackgroundEffects, characterAtLevel): 78 verdi.
- `npx vitest run` su tutti i 37 test con `slotType: 'archetype'` (fuori da `src/data`) + dedicationSpellcastingList + spellSources: 39 file verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 6 file toccati: 0 problemi.
- `npm run audit:effects`: 17 file verdi (un primo giro lanciato in parallelo a tsc/vitest era andato in timeout su più file: rilanciato da solo, verde).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<7 file>"`: VERDE (area, residui, i18n, tsc -b 0 errori, eslint 0 problemi su 6 file).

## Da ricontrollare nel browser
1. Personaggio con Archetipo Gratuito spento e Wizard Dedication scelta a mano nello slot archetipo: la scheda non mostra slot/incantesimi da Dedizione (Magia); riaccendendo la variante tornano.
2. Chierico/Bardo con Versatile Font o Deep Lore in slot archetipo e FA spento: il pannello del font / del repertorio non li considera; con FA acceso sì.
3. Additional Lore in slot archetipo con FA spento: la Lore non compare tra le abilità.

## Non verificato
Suite completa (competenza del coordinatore). Nessuna prova nel browser. `archetypeDedication.ts`: solo analisi.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: il test `archetype-testmatrix.audit.test.ts` potrebbe, per ogni lettore `has*/get*` esportato che accetta un `Character`, confrontare l'output con FA spento tra «talento in slot archetype» e «talento assente» (qui fatto a mano per 5 lettori).
