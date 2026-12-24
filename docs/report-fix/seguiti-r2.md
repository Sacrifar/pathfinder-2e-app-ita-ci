# Report R2 — dominio, impulso composito, tratti d'arma giornalieri

Esito: punti 1 e 2 fatti; punto 3 NON fatto (fermato, vedi sotto). Nessun commit.

## Punto 1 — Holy Bloom / Holy Flower: FATTO
- `archetypeDomainFeats.ts`: due voci in `ARCHETYPE_DOMAIN_FEATS` (`holyBloomDomain`, initial, domini freedom/zeal; `holyFlowerDomain`, advanced, base `Holy Bloom`). Stesso meccanismo del lotto B: scelta, copie distinte, avanzato solo tra i domini scelti con Bloom.
- `archetypeSpellFeats.ts`: due righe in `ARCHETYPE_SPELL_FEATS` (tradizione divina).
- **Decisione da confermare**: Holy Bloom usa `pool: 'ifNone'`, non `'add'` come chiedeva il brief ("riserva +1"). Il testo dice "If you don't have one, you gain a focus pool of 1 Focus Point": un PG con già una riserva (es. chierico) non guadagna un punto; la seconda copia non ne aggiunge. Holy Flower: nessun punto (`'none'`). Se si vuole `'add'`, è un cambio di una parola in `archetypeSpellFeats.ts`.
- Non modellato: "diventi addestrato in attacco/CD incantesimi, attributo Saggezza" (campo `subfeatures.proficiencies.spellcasting` del dato; non verificato se il motore lo legge per questi talenti).

## Punto 2 — Elemental Overlap: FATTO
- `featSupplementRules.ts`: regola `elemental-overlap` (ChoiceSet `elementalOverlap` + GrantItem), `distinctAcrossCopies`.
- `featChoiceParsing.ts`: nuovo atomo di filtro `{ lt: ['item:level', 'slot-level'] }` → `filter.belowSlotLevel` (livello stretto inferiore al livello dello slot che ha preso il talento).
- `featChoiceOptions.ts`: gestione di `belowSlotLevel` (usa `halfLevelBasis` = `entry.level`); riferimento tratto `{actor|kineticist.elements}` (elementi del cineta via `getKineticistElements`); `distinctOwnerFeatId` ora vale anche per le scelte di tipo talento (prima solo per `options` predefinite) — altera solo i talenti con `distinctAcrossCopies` e scelta di talento, oggi solo questo.
- `featPlanChoices.ts` + `en.ts`/`it.ts`: etichetta `featChoice.compositeImpulseFeat`.
- Elemento: con più elementi (porta doppia) il filtro accetta impulsi con almeno uno dei propri elementi; il prerequisito del talento ("esattamente un elemento") resta quello del dato.
- Non modellato: "puoi usare l'impulso anche se non puoi canalare tutti i suoi elementi" (verificare nel browser che l'impulso concesso sia utilizzabile / non nascosto dal browser degli impulsi, `KineticistImpulseBrowser.tsx`).

## Punto 3 — Malleable Mental Forge: NON FATTO (fermato)
Nel codice non esiste nulla per l'archetipo Mind Smith: né Dedication, né Mental Forge (talento con scelta permanente di due tratti tra grapple/modular/nonlethal/shove/trip), né un'"arma mentale" a cui attribuire tratti. Malleable Mental Forge non ha dove scrivere i tratti scelti. Servirebbe prima un lotto dedicato: modello dell'arma mentale (Mind Smith Dedication) + Mental Forge (scelta permanente) + poi la scelta giornaliera che la sostituisce. Decisione al coordinatore.

## File cambiati
`src/utils/archetypeDomainFeats.ts`, `archetypeSpellFeats.ts`, `featChoiceParsing.ts`, `featChoiceOptions.ts`, `featPlanChoices.ts`, `src/data/featSupplementRules.ts`, `src/i18n/en.ts`, `it.ts`; nuovo `src/utils/seguitiR2.test.ts` (11 test). Tutti gli edit su file condivisi sono inserimenti puntuali.

## Comandi
- `npx vitest run seguitiR2 + advancedMulticlassFeats + archetypeDomainFeats + featChoiceParsing`: 4 file, 78 test verdi.
- `npm run check:delegato`: VERDE sull'intero worktree condiviso (34 file, comprese le modifiche delle altre sessioni): residui ok, nessun `!important`, chiavi i18n allineate, dati intatti, `tsc -b` 0 errori, eslint 0 problemi. Area non verificata (manca `--allow`). La nota "aspetto toccato" riguarda il CSS di un'altra sessione, non il mio lavoro.

## Non verificato
Suite completa, browser, `tsc -b`/lint a parte quanto incluso in check:delegato.

## Da ricontrollare nel browser
1. PG Guerriero L8 con Rose Warden Dedication + Holy Bloom (L4): aprire il talento → scelta "Dominio" con Libertà/Zelo; scelto uno, nei focus compare l'incantesimo iniziale e la riserva è 1.
2. Secondo Holy Bloom: offre solo il dominio rimasto. Holy Flower (L10): offre solo i domini presi con Bloom.
3. Cineta (porta singola, es. fuoco) L12 con Elemental Overlap a L8: la scelta elenca solo impulsi compositi con fuoco di livello < 8; il talento scelto compare tra i talenti e l'impulso è usabile; una seconda copia non offre quello già scelto; scendere di livello non cancella la scelta.
