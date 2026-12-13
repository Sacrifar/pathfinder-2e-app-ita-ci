# SF2 talenti attivi: residui dei lotti 3, 4a, 4b

## Esito
Fatto. Branch `lavoro/sf2-attivi-residui` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push. Le 10 righe sono uscite da PENDING dell'audit `rawFeatsReads.audit.test.ts`.

## File e comportamento
Tutte le letture «possiede/applica» passano ora da `getActiveFeats(character)` ([featSlotUsage.ts](../../src/utils/featSlotUsage.ts)): con Archetipo Gratuito spento un talento in slot `archetype` non conta più.
- `necromancerSimpleFeats.ts`: `has` (tutti i rilevatori `has…` del Necromante); il tipo del parametro ora include `variantRules`.
- `clericReminders.ts`: `getClericFeatReminders`.
- `clericSyncretism.ts`: `getSyncretismPicks` (seconda divinità, dominio, arma preferita).
- `clericWeapon.ts`: `hasDeadlySimplicity`.
- `druidWildShape.ts`: `hasFeatSlug` (Untamed/Insect/Elemental Shape, resistenze Forma Selvaggia).
- `alchemicalFamiliar.ts`: `hasAlchemicalFamiliar`, `hasImprovedFamiliar`.
- `alchemistBombs.ts`: `getBombRangeIncrement` (Far Lobber, Uncanny Bombs); un solo `activeFeats` per chiamata.
- `barbarianFeatEffects.ts`: `hasBarbarianFeat` (tutti gli effetti dei talenti del Barbaro); parametro con `variantRules`.
- `barbarianFuryFeat.ts`: in `ensureFuryBonusFeat` il possesso di una copia scelta a mano (`owned`) legge i talenti attivi: con FA spento una copia in slot archetipo non blocca la concessione dell'istinto (si riconcilia da sola quando la variante si accende). La lista completa resta letta grezza perché la funzione riscrive i `feats` (concessione + resto): riga marcata `// feats-grezzo: …` (accettato dall'audit, nessuna voce in ALLOWED).
- `exemplarIkons.ts`: `getMaxIkons` (Additional Ikon).

Audit: tolte da PENDING le righe dei lotti 3, 4a e 4b (restano 1, 2, 4c e successivi).

## Test
Nuovo `src/utils/activeFeatsResidui.test.ts`, 10 test, ognuno con la triade slot `archetype` + FA spento = no / slot `archetype` + FA acceso = sì / slot `class` + FA spento = sì (nessun falso negativo), su un talento reale del dataset: Reach of the Dead, Cast Down (promemoria), Syncretism, Deadly Simplicity, Untamed Form, Alchemical Familiar, Far Lobber, Sudden Charge, Additional Ikon, più il caso della concessione di Furia (1 / 0 / 0 voci concesse).
Nota: `improved-familiar` non esiste nel dataset (il rilevatore cerca quello slug): provato solo sul filtro, senza controllo sul dataset.

Mutazione a mano: ripristinate le 10 versioni originali dei file (senza filtro) → 10 test su 10 rossi; rimesse le versioni migrate → 10/10 verdi.

Nessuna fixture esistente è diventata rossa (nessun `freeArchetype:true` da aggiungere).

## Correttivo (revisione pf2e-reviewer)
Merge di `lavoro/seguiti-finali-2` (già allineato). Filtro di livello esplicito `(f.level ?? 1) <= (character.level || 1)` (la futura `getEffectiveFeats` lo assorbirà):
- MEDIA, `barbarianFuryFeat.ts`: `owned` ora guarda anche il livello della copia scelta a mano. Copia L2 con PG L1 → la concessione dell'istinto resta (1); PG L2 → nessun doppione (0).
- BASSA, `alchemicalFamiliar.ts`: tolto `hasImprovedFamiliar` (codice morto: cercava lo slug `improved-familiar`, inesistente, e nessuno leggeva il valore) e il campo omonimo di `getAlchemicalFamiliarInfo`; test corrispondente rimosso da `activeFeatsResidui.test.ts`.
- BASSA, `hasAlchemicalFamiliar` e `getBombRangeIncrement` (Far Lobber e, per coerenza, Uncanny Bombs): stesso filtro di livello. Talento sopra il livello → nessun effetto (gittata 20, nessun famiglio).
- Test aggiunti (13 totali nel file): Alchemical Familiar L4 con PG L2 → no / PG L4 → sì; Far Lobber L2 con PG L1 → 20 / PG L2 → 30; Furia come sopra.
- Mutazione a mano (versioni precedenti dei 3 file): falliscono esattamente i 3 test di livello; ripristinati → 13/13 verdi.

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito.
- `npx vitest run --maxWorkers=2` su nuovo file + test `barbarian*`, `cleric*`, `druidWildShape*`, `exemplar*`, `necromancer*`, `alchemistFixes`, `classSimpleFeats*`, `simpleFeats.activeFeats`, `rawFeatsReads.audit`, `NecromancerModal`: 34 file, 337 test verdi.
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts`: 10/10 verdi.
- `npm run audit:effects`: 17 file, 97 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale al coordinatore.

## Da ricontrollare nel browser
- Con Archetipo Gratuito spento, Dedizione/talento in slot archetipo: Alchimista con Far Lobber (gittata bombe 20 e non 30), Barbaro con un talento nel suo slot archetipo (nessun effetto), Esemplare con Additional Ikon in slot archetipo (massimo 3 ikon), Chierico con Deadly Simplicity/Syncretism/Cast Down in slot archetipo (nessun effetto né promemoria). Con FA acceso gli effetti compaiono. Nessun CSS toccato.

## Non verificato
- Nessuna verifica nel browser.
- La suite completa non è stata lanciata (spetta al coordinatore); i test pertinenti e l'audit effetti sono verdi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: l'audit `rawFeatsReads` conta per FILE; un controllo per riga (es. un `PENDING` con numero di righe grezze attese) segnalerebbe quando un file ne perde alcune ma non tutte.
- Nessuna lezione nuova.
