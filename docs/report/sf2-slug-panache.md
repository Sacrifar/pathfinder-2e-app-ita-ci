# sf2-slug-panache: Investigator Expertise come livello + rilevatori di Panache e Werecreature per slug e _id

## Esito
Fatto. Branch `lavoro/sf2-slug-panache` (da `lavoro/seguiti-finali-2` al commit `fe49df9e2`), commit sul branch, nessun push.

## 1. `investigator-expertise`: tolto il controllo sul talento (decisione del coordinatore)
- Investigator Expertise è un **privilegio di classe del 9° livello**, non un talento (Player Core 2: tabella dell'Investigatore «Investigator Expertise 9th» e «Your circumstance bonus from Pursue a Lead increases to +2»). La regola è già `level >= 9`.
- Sorgenti: `investigatorPursueALead.ts` e `investigatorDeviseStratagem.ts` (`getPursueALeadBonus`) e `investigatorVials.ts` (bonus di Just One More Thing in `getInvestigatorSituationalModifiers`) usano solo il livello; i commenti che rimandavano a `featSlugUnknown.known.ts` e ai test sono riscritti.
- Test riscritti sul livello (`investigatorGroup.activeFeats.test.ts`): `getPursueALeadBonus` L1 → 1, L8 → 1, L9 → 2, L20 → 2; Just One More Thing: L5 e L8 → 1, L9 → 2. Il titolo dei due casi non parla più di «talento attivo ed effettivo». In più due asserzioni provano la rimozione: una voce salvata con lo slug `investigator-expertise` non cambia nulla (a L5 dà 1, a L9 dà 2).
- Rosso prima: con il controllo ancora presente le asserzioni di rimozione davano 2 invece di 1 (2 test rossi su 66); verdi dopo.
- `investigatorSimpleFeats.featId.test.ts`: `KNOWN_NOT_IN_DATA` ora `['whodunnit']` (titolo e commento aggiornati). `featSlugUnknown.known.ts`: tolte le 3 righe `investigator*` (Devise, PursueALead, Vials) e la costante `INVESTIGATOR_EXPERTISE`; resta la riga per caso `whodunnit`.

## 2. `swashbucklerPanache.ts` (10) e `werecreatureArchetype.ts` (7)
- I 10 rilevatori del Panache (Flashy Dodge, Extravagant Parry, Stunning/Bleeding/Dual Finisher, Vivacious Bravado, Cheat Death, Panache Paragon, Illimitable Finisher, Precise Finisher) e i 7 della Werecreature (Dedication, Beastkin Resilience, Rapid Hybridization, Wings of the Moon, Dire Growth, Feral Senses, Undying Beast; `isWerecreatureArchetype` passa dalla Dedizione) usano `hasEffectiveFeat(character, 'slug')` (alias di `characterHasEffectiveFeatId`): slug e `_id` Foundry in ogni combinazione, solo voci attive e al livello del PG. Nessun `_id` scritto a mano (non ce n'erano). `hasPanache` legge lo stato dello stile, non un talento: invariato.
- Slug inesistenti: nessuno (audit `featSlugUnknown`: 0 casi per i due file; il test lo conferma).
- **`types/character.ts` e il rischio di ciclo**: `types/character.ts` nomina `hasBeastkinResilience` ecc. solo come campi del tipo dello stato (`werecreatureArchetype.feats`), non importa `werecreatureArchetype.ts`; `importCycles.test.ts` verde dopo la migrazione.
- **Rilevatori usati dall'app o no**: i 7 della Werecreature sono usati (`WerecreatureArchetypeModal` e `getWerecreatureArchetype`: i flag dei talenti e la debolezza all'argento, mezzo livello oppure 0 con Beastkin Resilience). I 10 del Panache **non hanno chiamanti nell'app**: sono copie, solo da test, di quelli di `swashbucklerSimpleFeats.ts` (già migrato, gli stessi slug), che l'app usa; il test controlla che le due copie diano lo stesso risultato per slug e `_id`. Non sono stati tolti (esistono su talenti reali; i test del gruppo li importano).
- **Regola dell'unico effetto vivo (Werecreature), verificata sulla `description`**: Werecreature Dedication: «You gain the Toughness feat but also a weakness to silver equal to half your level»; Beastkin Resilience: «You no longer gain silver weakness from Werecreature Dedication». La formula del codice (`floor(livello / 2)`, 0 con Beastkin Resilience) coincide, e il test la fissa (5 al L10, 0 con la resilienza).
- **Limite preesistente da conoscere (non corretto, fuori brief)**: `getWerecreatureArchetype` restituisce lo stato SALVATO quando c'è (`character.werecreatureArchetype`) e non ricalcola né i flag dei talenti né `silverWeakness`. Lo stato nasce come istantanea alla scelta del tipo (`featPlanChoices.ts`: `{ ...getWerecreatureArchetype(character), selectedType }`), e `updateWerecreatureArchetypeState` / `initializeWerecreatureArchetype` non hanno chiamanti fuori dai test. `WerecreatureArchetypeModal` legge il riepilogo (`getArchetypeSummary`) da quello stato. Conseguenze: (a) la migrazione degli id agisce sull'istantanea iniziale e sul percorso senza stato salvato (quello testato); (b) una scheda con lo stato già salvato dal vecchio codice e un talento salvato per `_id` ha flag falsi congelati; (c) in generale la debolezza all'argento mostrata non si aggiorna con livello o con Beastkin Resilience presi dopo la scelta del tipo. Da decidere: chiamare `updateWerecreatureArchetypeState` nel ricalcolo oppure derivare flag e debolezza al volo nel riepilogo.
- Effetti controllati sulla `description` JSON (Panache): Panache Paragon («permanently Quickened. You can use the extra action only to perform a bravado action») e Cheat Death («stay at 1 HP and gain panache, but become Doomed 1») concordano con i commenti del file; nessuna discrepanza da segnalare.
- `featSlugOnly.known.ts`: tolte le righe `swashbucklerPanache.ts` (10 → 0) e `werecreatureArchetype.ts` (7 → 0). Altre righe non toccate.

## Test
- `src/utils/panacheWerecreature.featId.test.ts` (nuovo, 22 test): tabella ricavata dai sorgenti dei due file (10 + 7, indipendente dalla forma del corpo; `hasPanache` escluso); ogni rilevatore ha un letterale che è un talento dei dati; `_id` dai dati → true, slug → true, assente / altro → false; Cheat Death sopra il livello no (slug e `_id`); Werecreature Dedication in slot archetype con Archetipo Gratuito spento no / acceso sì (anche `isWerecreatureArchetype`); le 10 copie del Panache concordano con quelle di `swashbucklerSimpleFeats`; effetto: `getWerecreatureArchetype` (flag dei talenti e debolezza all'argento 5 al L10, 0 con Beastkin Resilience) per slug e `_id`.
- **Rosso prima**: sul codice originale 20 test rossi su 22 (17 `_id`, accordo con le copie, slot archetipo, effetto Werecreature); verdi sul nuovo.

## Comandi eseguiti (un comando alla volta, `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`)
- `git worktree add -b lavoro/sf2-slug-panache … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok. Prima: audit con `AUDIT_OUT`: 17 casi slug-only e 0 slug ignoti per i due file.
- `npx vitest run --config vitest.audit.config.ts … src/audit`: audit completo, 24 file / 153 test verdi.
- `npx vitest run … src/utils/investigator src/utils/swashbuckler src/utils/werecreature src/components/desktop/{WerecreatureArchetypeModal,SwashbucklerModal,InvestigatorModal,InventorInvestigatorModals} src/utils/{classSimpleFeats,slugApostrofi,situationalToggleCoverage,rawFeatsReads.audit,recalcIdempotent,importCycles,panacheWerecreature.featId}`: 21 file / 374 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 10 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<11 file>"`: VERDE (11 file cambiati: area, residui, stili, CSS, i18n, dati, tsc -b 0 errori, eslint 0 problemi su 10 file).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- Scheda con archetipo Werecreature (Dedizione + Beastkin Resilience scelti dal selettore, salvati con l'`_id`): il WerecreatureArchetypeModal mostra la Dedizione e la debolezza all'argento a 0.
- Investigatore L8 → L9: il bonus di Pursue a Lead mostrato passa da +1 a +2.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: i 10 rilevatori del Panache in `swashbucklerPanache.ts` sono copie senza chiamanti di quelli di `swashbucklerSimpleFeats.ts`: potrebbero inoltrare a quelli (come `hasAgileGrace` in fighterSimpleFeats) invece di duplicare lo slug.
