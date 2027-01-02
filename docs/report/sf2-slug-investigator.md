# sf2-slug-investigator: rilevatori dell'Investigatore per slug e _id

## Esito
Fatto. Branch `lavoro/sf2-slug-investigator` (da `lavoro/seguiti-finali-2` al commit `50fc71f0d`), commit sul branch, nessun push.

## File e comportamento
Quattro file: `investigatorSimpleFeats.ts` (38 casi `featSlugOnly`), `investigatorPursueALead.ts` (8), `investigatorDeviseStratagem.ts` (5), `investigatorVials.ts` (1): tutti passano da `hasEffectiveFeat(character, 'slug')` (alias di `characterHasEffectiveFeatId`, `featIdMatch.ts`; nome riconosciuto dagli scanner degli slug): slug e `_id` Foundry in ogni combinazione, solo voci attive e al livello del PG (stessa regola di prima, `getEffectiveFeats`). Nessun `_id` scritto a mano.
- `investigatorSimpleFeats.ts`: 45 rilevatori `has*` (38 dell'audit + 7 che avevano già un `_id` scritto a mano: That's Odd, Detective's Readiness, Scalpel's Point, Whodunnit?, Empiricist's Eye, Make 'Em Sweat, Everyone's a Suspect). Le doppie scritture `'detective\'s-readiness' || "detective's-readiness"` erano la stessa stringa. `getInvestigatorFeats` (elenco dei talenti di classe, legge `character.feats`) invariato.
- `investigatorPursueALead.ts`: 8 `has*` + il controllo di Detective's Readiness in `getInvestigationBonusWithReadiness` + `getPursueALeadBonus`.
- `investigatorDeviseStratagem.ts`: 5 `has*`, `detectivesReadinessApplies`, e le quattro chiamate del vecchio helper locale `hasFeat(character, slug, rawId)` (Takedown Expert, Strategic Repose, Certain Stratagem, Ongoing Strategy): erano usate dall'app (`getStratagemStrikeModifiers`, modificatori di Strike per i tiri); gli `_id` a mano erano tutti veri, ora si risolvono dai dati.
- `investigatorVials.ts`: le liste `[slug, _id]` (Alchemical Discoveries, Athletic Strategist, Takedown Expert, Just One More Thing) diventano chiamate dirette; il bonus di Just One More Thing e le formule dell'Alchemical Sciences passano dal nuovo controllo.

### Slug inesistenti (audit `featSlugUnknown`)
- **Tolto**: `getEmpiricismSkill` (`investigatorDeviseStratagem.ts`): cercava un talento `empiricism-methodology` che non esiste (l'Empiricismo è una metodologia, `character.investigatorMethodology`, non un talento) e non ha chiamanti nell'app. Tolti anche il suo caso nel test del gruppo (`investigatorGroup.activeFeats.test.ts`, «Empiricism Methodology…», 4 asserzioni sul rilevatore tolto) e l'import.
- **`whodunnit`** (`hasWhodunnit`): lo slug del loader è «whodunnit?»; ora `hasEffectiveFeat(character, 'whodunnit?', 'whodunnit')`: la forma senza punto interrogativo resta per le schede salvate in passato (riga per caso VOLUTO in `featSlugUnknown.known.ts`, invariata).
- **Tolti** gli id finti dei controlli di Investigator Expertise: `investigator-expertise-level-9` (nessun talento) e `PFvB79O2VFdiAeSj` (nessun talento ha quell'`_id`: verificato dal test). Effetto: nessuno per le schede reali.
- **Dubbio, resta in KNOWN con motivo**: `investigator-expertise` (in `getPursueALeadBonus` dei due file e in `getInvestigatorSituationalModifiers`). Non è un talento ma un **privilegio di classe del 9° livello** (verificato in Player Core 2: tabella dell'Investigatore «Investigator Expertise 9th» e testo «Your circumstance bonus from Pursue a Lead increases to +2»): il controllo di livello `>= 9` che c'è già accanto È la regola. Il controllo sul talento è inerte per le schede reali, ma i test esistenti (`investigatorGroup.activeFeats.test.ts`, 5 asserzioni: «Investigator Expertise: bonus Pursue a Lead +2 solo se il talento è attivo ed effettivo» e il bonus di Just One More Thing) lo asseriscono con un talento finto: non li ho riscritti. **Decisione da prendere** (coordinatore): togliere il controllo e riscrivere quei test sul livello (`level >= 9`).
- KNOWN: `featSlugOnly.known.ts` tolte le 4 righe investigator* (38+8+5+1 → 0); `featSlugUnknown.known.ts`: le 3 righe (Devise 4 → 1, PursueALead 3 → 1, Vials 2 → 1) ora con il motivo `INVESTIGATOR_EXPERTISE`; riga per caso `whodunnit` invariata. Altre righe non toccate.

### Rilevatori morti tolti
`getEmpiricismSkill` (vedi sopra). Altri candidati senza chiamanti fuori da test ma su talenti che ESISTONO (non tolti, il brief chiede solo quelli su talenti inesistenti): `getInvestigationBonus`, `getInvestigationBonusWithReadiness` (testata), `detectivesReadinessApplies` (testata) e quasi tutti i `has*` di `investigatorSimpleFeats.ts`, usati da `InvestigatorModal` o solo dai test.

## Regole controllate sugli effetti che si accendono
Usati dall'app: `InvestigatorModal` (tutti i `has*` di Pursue a Lead e Devise a Stratagem, `getPursueALeadBonus`, `hasAlchemicalDiscoveries`, `hasThatsOdd`, `hasDetectivesReadiness`) e i tiri (`getStratagemStrikeModifiers`, `getInvestigatorSituationalModifiers`, `getAthleticStrategistBonus`, `getInvestigatorFormulaAllowance`). Controllato che salvando il talento per `_id` l'effetto si accenda come con lo slug (sezione Test). Regole lette in Player Core 2 (Pursue a Lead e Investigator Expertise: +1 → +2 al 9°; Detective's Readiness: il bonus vale anche per i TS; Strategic Strike/Devise a Stratagem invariati).

## Test
- `src/utils/investigatorSimpleFeats.featId.test.ts` (nuovo, 70 test, sul modello degli altri `*.featId.test.ts`): tabella nome → slug ricavata dai SORGENTI dei tre file con rilevatori (45 + 8 + 6, con `detectivesReadinessApplies`; indipendente dalla forma del corpo); ogni rilevatore ha un letterale che è un talento dei dati; i letterali non nei dati sono solo `investigator-expertise` e `whodunnit` (noti); per ciascuno: `_id` dai dati → true, slug → true, assente / altro talento → false; Whodunnit? anche con la forma legacy; i 13 `_id` che le vecchie versioni scrivevano a mano erano quelli veri (e `PFvB79O2VFdiAeSj` non è di nessun talento); sopra il livello no (slug e `_id`); slot archetype FA spento no / acceso sì; **effetti** (slug e `_id`): modificatori di Strike di Strategic Repose / Certain Stratagem / Ongoing Strategy, Takedown Expert (clava a una mano e modificatore «nonlethal»), Detective's Readiness sui TS, Just One More Thing (bonus 1 sotto il 9°, 2 dal 9°), Athletic Strategist (+4 con Int 18/Str 10), Alchemical Discoveries (formule 6 → 10 al livello 5).
- **Rosso prima**: sul sorgente originale **54 test rossi su 70** (verdi i 16 che non dipendono dall'`_id`: tabella, copertura, livello, ecc.); verdi sul nuovo. Prova eseguita con backup dei 4 file in cartella temporanea, `git checkout HEAD -- …` dei 4 file, esecuzione, ripristino dal backup (verificato con `git status` e `grep`).
- Test del gruppo: `investigatorGroup.activeFeats.test.ts` perde il solo caso «Empiricism Methodology» (funzione tolta).

## Comandi eseguiti (un comando alla volta, `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`)
- `git worktree add -b lavoro/sf2-slug-investigator … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok. Prima: audit con `AUDIT_OUT`: 52 casi slug-only, 10 casi slug ignoti nei 4 file (poi 4: 1 per file di Expertise + whodunnit).
- `npx vitest run --config vitest.audit.config.ts … src/audit`: audit completo, 24 file / 150 test verdi.
- `npx vitest run … src/utils/investigator src/components/desktop/InventorInvestigatorModals src/components/desktop/InvestigatorModal src/utils/classSimpleFeats src/utils/slugApostrofi src/utils/situationalToggleCoverage src/utils/rawFeatsReads.audit.test.ts src/utils/recalcIdempotent.test.ts src/utils/importCycles.test.ts src/utils/alchemicalCraftingFormulas`: 16 file / 285 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sugli 8 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<9 file>"`: VERDE (9 file cambiati: area, residui, stili, CSS, i18n, dati, tsc -b 0 errori, eslint 0 problemi su 8 file).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- Scheda Investigatore con Detective's Readiness o Strategic Repose scelti dal selettore (salvati con l'`_id`): InvestigatorModal mostra il bonus ai tiri salvezza e l'opzione «Strategic Repose» tra i modificatori dei danni, come con lo slug.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: per la copia di sicurezza prima di un `git checkout`, creare prima la cartella con un comando a parte (un `mkdir` dentro un comando composto rifiutato lascia la copia senza destinazione).
