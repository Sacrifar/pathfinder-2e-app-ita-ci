# Report sf2-feats-archetipo-2 (correttivo di sf2-feats-archetipo)

Branch: `lavoro/sf2-feats-archetipo-2` (da `eeb6bc92a`). Niente push.

## Esito
Entrambi i punti fatti. `check:delegato -- --base lavoro/seguiti-finali-2` VERDE; suite completa `npx vitest run`: 861 file, 12168 test verdi (4 skipped).

## Punto 1 (media): figli concessi da una Dedizione inattiva
- `src/utils/featSlotUsage.ts`: `isInactiveArchetypeFeat(character, feat)` ora segue il concedente. Una voce con `grantedBy` e `slotType: 'archetype'` cerca il concedente in `character.feats` (slug E `_id`, via `getFeatById(...).id`): è inattiva se TUTTE le voci concedente trovate sono a loro volta inattive (ricorsione con insieme dei visitati: nipoti sì, cicli no). Se nessuna voce concedente esiste (Eldritch Trickster, privilegio di classe, `specialization:`, `classarch:`) o il concedente è attivo / fuori dallo slot archetipo → resta esente, come prima.
- La firma accetta `Pick<Character,'variantRules'> & { feats? }`: i chiamanti esistenti (FeatsPanel, test) passano già il personaggio.

## Punto 2 (bassa): il ricalcolo legge la stessa regola
- `src/utils/characterRecalculator.ts`: nuova `getInactiveArchetypeFeats(character)` (stessa funzione helper del pannello). `recalculateCharacter` la unisce (Set, senza duplicati) a `getInvalidAncestryFeats`: le voci vengono tolte dalla vista del ricalcolo e rimesse dopo; `character.feats` non cambia, riaccendendo Archetipo Gratuito gli effetti tornano.
- Piccola correzione collegata, nello stesso blocco: la reinserzione delle voci messe da parte avveniva in CODA (`[...result.feats, ...invalidFeats]`), cosa che con voci d'archetipo a metà lista cambiava l'ordine posizionale degli slot (Nth feat per tipo/livello). Ora tornano all'indice originale (stesso schema di `restoreInactive`).

## Test
- Nuovo `src/utils/archetypeFeatInactive.test.ts` (7 test): figlio di Wrestler Dedication a mano con FA spento inattivo (concedente per slug e per `_id`), FA acceso nessuno inattivo, concedente concesso/fuori slot/non-talento → figlio esente, catena e ciclo; ricalcolo con Toughness in slot archetipo: PF max −5 a FA spento (+1/livello, L5), presente a FA acceso, `feats` identico, torna riaccendendo; Toughness in slot di classe mantiene l'effetto; l'ordine dei talenti non cambia.
- Effetto collaterale voluto (punto 2): 8 test già esistenti costruivano talenti a mano in slot `archetype` con Archetipo Gratuito spento (default) e contavano sui loro effetti. Ora si dichiara `freeArchetype: true` nei builder di prova (nessuna asserzione cambiata): `classArchetypeDedication.test.ts` (tierFeat), `__reference__/dedications.test.ts` (takeAll), `featSkillGrantWalk`, `skillChoiceFeatsLotC`, `skillChoiceFeatsT1`, `spellPanelStats`, `spellSources`, `spellSourcesResidui`.

## NON verificato / note
- Non provato nel browser (nessun cambio di layout/CSS). `npm run audit:effects` non eseguito: se l'audit costruisce personaggi con talenti a mano in slot archetipo senza FA, potrebbe segnalare effetti spariti.
- Un test con `source: 'bonus'` + `grantedBy: 'eldritch-trickster'` sparisce da `feats` per un altro passo di pulizia già esistente (non toccato): per questo il caso "concesso" è coperto solo a livello di helper, non di ricalcolo.
- Impatto utente: schede esistenti con FA spento e talenti presi a mano nello slot archetipo perdono ora i loro effetti (come già mostrato dal «Inattivo»): decisione Coord-A.
- Il diff di `check:delegato` conta 15 file perché include anche i commit di `lavoro/sf2-feats-archetipo`.

Lezione nuova: nessuna. Candidato strumento: un test che elenchi i fixture con slot `archetype` ma FA spento (i builder di prova ripetevano lo stesso schema in 8 file).
