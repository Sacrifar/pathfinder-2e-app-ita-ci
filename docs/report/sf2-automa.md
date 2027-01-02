# SF2 Automa B601: scelta delle migliorie dell'Automa

## Esito
FATTO (implementazione), branch `lavoro/sf2-automa` (da `lavoro/seguiti-finali-2`, f83ea930f). La proposta sotto è stata approvata e implementata.

### Implementazione (file toccati, tutti dichiarati)
- `src/utils/featChoiceParsing.ts`: `choices: "flags.system.automaton.enhancements.lesser|greater"` → `optionsSource: 'automatonEnhancements'` + `enhancementList`; nuova `getEnhancementPicks(feat, choices)` (tutte le scelte `rollOption: enhancement` di un talento: Greater ne ha due).
- `src/utils/featChoiceOptions.ts`: `getAutomatonEnhancementOptions` (talenti Automaton posseduti e attivi con l'`ActiveEffectLike` della lista, meno le migliorie già scelte) e etichetta = nome del talento.
- `src/utils/activeRules.ts`: `SheetFacts.enhancements` (insieme di tutte le scelte, Lesser e Greater non si sovrascrivono); atomo `enhancement:<slug>` = pass se nell'insieme, altrimenti fail (mai conditional). In più: una scelta vuota (sotto-scelta nascosta) non imposta più il roll option (prima la sotto-scelta vuota di Greater sovrascriveva il «all» di Lesser).
- Punto 4 (sotto-scelte nascoste): NON serve un 5° file di UI. `featPlanChoices.ts` (già usato da FeatsPanel/PlanChoiceSummary/modale) nasconde un ChoiceSet se il suo `predicate` è `fail`; era `conditional` (quindi sempre visibile) e con l'atomo pass/fail ora funziona. Provato col test DOM.
- Test: `src/utils/automatonEnhancements.test.ts` (7), `src/components/desktop/PlanChoiceSummary.automaton.dom.test.tsx` (2). Nessuna stringa nuova (en.ts/it.ts non toccati).

### Frasi della description implementate
- Lesser Augmentation: «You gain the enhancement benefits of one of your 1st- or 5th-level automaton ancestry feats.» · Greater Augmentation: «...one of your 1st-, 5th-, 9th-, or 13th-level automaton ancestry feats.»
- Magical Resistance: «you gain resistance 5 to the remaining two damage types ..., or your chosen resistance increases to a value equal to 1 + half your level.» · Automaton Lore: «Increase your proficiency rank in your choice of either Arcana or Crafting to expert. If you were already an expert ..., master.»

### Correttivo (revisione pf2e-reviewer)
1. `activeRules.ts`: `'enhancement:'` in `CLOSED_CHOICE_PREFIXES`: le sotto-scelte a tre segmenti (`enhancement:magical-resistance:all|increase`, automaton-lore, arcane-locomotion) senza scelta (assente o `''`) sono fail, non più conditional. Test: `automatonEnhancements.test.ts` (it.each undefined/''): nessuna resistenza condizionale né applicata, `not <atomo>` = pass.
2. Correzione larga sostituita da quella stretta: una scelta `''` tiene la chiave ma non sovrascrive un valore non vuoto dello stesso roll option (in `featSelections` e in `buildSheetFacts`). Test: Lesser «all» + Greater sotto-scelta vuota → `choiceOptions['enhancement:magical-resistance']` = «all».
3. `featPlanChoices.ts` (file in più): l'etichetta dell'opzione `automatonEnhancements` usa `labels.getName(feat)` (nome IT del talento). Test con `getName` IT.
4. `src/data/errataArcaneLocomotion.test.ts` (file in più, riscrittura confermata dal coordinatore): le tre aspettative sulle conferme manuali (ripiego B590, quando le migliorie non si potevano scegliere) sono sostituite con la regola nuova: senza Greater Augmentation nessuna conferma manuale e terrestre 25; con «increase» scelta: terrestre +5 e velocità scelta (climb/swim) a 30 da sole, nessuna conferma manuale; con «swim» (feat climb): entrambe le velocità, terrestre 25. **Questo chiude anche B602** (tre conferme slegate di Arcane Locomotion, comprese due migliorie che si escludono): il test «increase» verifica che non resti nessuna conferma manuale.
- Verifiche: 33 file / 395 test verdi (feat choice, activeRules, plan, recalcDefenses, rollAtom, situationalEffects, Arcane Locomotion, componenti plan), `tsc -b` pulito.

## Stato precedente (analisi)
Analisi fatta prima dell'implementazione. Nota: il punto 4 dell'analisi («nessun componente legge il predicate») era sbagliato: lo legge `featPlanChoices.ts`; il bug era che l'atomo era `conditional`.

## Analisi (regola)
- Fonte: description dei talenti Automaton (Guns & Gears, Foundry pf2e 8.6.1). Le migliorie NON si attivano e non sono un toggle: sono una **scelta permanente** fatta dai talenti **Lesser Augmentation** (liv 9) e **Greater Augmentation** (liv 17).
  - Lesser Augmentation: «You gain the enhancement benefits of one of your 1st- or 5th-level automaton ancestry feats. ... You can spend one week of downtime to change the enhancement you gain with this feat.» Il suo stesso «Enhancement» (Greater la migliora): «You gain the enhancement benefits of another 1st- or 5th-level automaton ancestry feat.»
  - Greater Augmentation: «You gain the enhancement benefits of one of your 1st-, 5th-, 9th-, or 13th-level automaton ancestry feats. ... one week of downtime to change.» Con Lesser Augmentation migliorata (rule `enhancement:lesser-augmentation`) ne sceglie anche una seconda dalla lista lesser (1°/5° livello).
  - Magical Resistance, Enhancement: «resistance 5 to the remaining two damage types ... or your chosen resistance increases to a value equal to 1 + half your level.» Automaton Lore, Enhancement: Arcana o Crafting a esperto (o maestro se già esperto).
- Nei dati i talenti Lesser/Greater hanno i `ChoiceSet`: (1) `choices: "flags.system.automaton.enhancements.lesser|greater"`, `rollOption: "enhancement"` (valore = slug del talento migliorato); (2) sotto-scelte per talento (`rollOption: enhancement:magical-resistance` = all|increase; `enhancement:automaton-lore` = arc-expert|cra-expert|arc-master|cra-master; `enhancement:arcane-locomotion` = climb|swim|increase), visibili con `predicate: enhancement:<slug>`. La lista delle scelte possibili è costruita dai talenti Automaton posseduti (rule `ActiveEffectLike` su `flags.system.automaton.enhancements.lesser/greater`, con `not enhancement:<slug>` = una volta scelto sparisce).
- Manuali .txt: Guns & Gears non è tra i manuali verificati finora; non ho aperto i .txt (la fonte è la description Foundry, ORC).

## Stato del codice (cosa manca)
1. `featChoiceParsing.parseFeatChoices`: `choices` stringa `flags.system.automaton.enhancements.*` non è gestita (come `flags.system.exemplar.ikons` / `surki.evolutions`, che hanno `optionsSource` dedicato): il primo ChoiceSet di Lesser/Greater Augmentation non ha opzioni.
2. `activeRules.buildSheetFacts`: `choiceOptions` è `rollOption → un solo valore`; Lesser e Greater impostano entrambe `enhancement` (e Greater due volte), quindi l'ultima scrittura vince. Servono più valori.
3. `activeRules.atomOutcome`: `enhancement:<slug>` senza scelta cade nel ramo finale → `'conditional'` (B601). Con le sotto-scelte funziona già «`option in choiceOptions`», senza scelta è `conditional`.
4. La visibilità di un ChoiceSet via `predicate` non risulta letta dalla UI delle scelte (`grep` su `src/components`: nessun uso): le sotto-scelte di Lesser/Greater comparirebbero sempre.

## Proposta (da approvare: non è una soluzione ovvia)
- **Dati/logica (file: `featChoiceParsing.ts`, `featChoiceOptions.ts`, `activeRules.ts`, nuovo test `automatonEnhancements.test.ts`)**:
  - `optionsSource: 'automatonEnhancements'` per `flags.system.automaton.enhancements.lesser|greater`: opzioni = talenti Automaton posseduti (livello ≤ soglia) che hanno quella `ActiveEffectLike`, meno le miglior già scelte (per Greater con Lesser Augmentation migliorata, anche `lesser-augmentation`).
  - `activeRules`: insieme `enhancements` (tutte le scelte `rollOption: 'enhancement'` di tutti i talenti attivi) e atomo `enhancement:<slug>` = in insieme (`pass`) oppure `fail` (mai `conditional`); gli atomi a due segmenti restano da `choiceOptions` e `fail` senza scelta.
  - Livello scende sotto il talento e risale: la scelta resta in `feats[].choices` (invariante builder), l'effetto è ignorato sopra il livello (già gestito: `cf.level > character.level`).
- **UI**: nessuna UI nuova, se la scelta generica dei talenti (già presente per ChoiceSet) mostra un menu per opzione calcolata. Da verificare/da risolvere: visibilità delle sotto-scelte (punto 4), possibilmente filtrandole in `parseFeatChoices`/UI generica.
- **Prova**: PG Automaton liv 9 con Magical Resistance (liv 5) e Lesser Augmentation: senza scelta → resistenza solo al tipo scelto, nessun bonus enhancement; con Lesser = magical-resistance + sotto-scelta `all` → resistenze 5 ai tre tipi; con `increase` → resistenza scelta a 1+metà livello; livello 7 (sotto il talento) → nessun effetto, a 9 → di nuovo applicato, scelta intatta in `feats`.
- File da dichiarare: `src/utils/featChoiceParsing.ts`, `src/utils/featChoiceOptions.ts`, `src/utils/activeRules.ts`, `src/utils/automatonEnhancements.test.ts` (4 file). Più eventuale 5° per la visibilità delle sotto-scelte (`DefensePanel`? no: solo UI generica delle scelte, da individuare).

## Comandi eseguiti
- `npx vitest run src/utils/automatonEnhancements.test.ts`: 7 verdi (senza scelta: solo resistenza base e atomo fail; `all`: 5 ai tre tipi; `increase`: 1+metà livello (5 a L9, 7 a L13); L7 nessun effetto, L9 torna con scelta intatta; opzioni; Lesser+Greater su due migliorie diverse attive; sotto-scelte nascoste).
- `npx vitest run src/components/desktop/PlanChoiceSummary.automaton.dom.test.tsx`: 2 verdi (senza scelta 1 riga; con Magical Resistance 2 righe, Automaton Lore assente).
- Test vicini (featChoice*, activeRules*, featPlan*, recalcDefenses, useRollAtomFormatterEnhancement, errataArcaneLocomotion, situationalEffects, rollAtom*): 28 file, 361 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file: 0 errori (2 warning `any` preesistenti in featChoiceOptions.ts:214-215).

## Da ricontrollare nel browser
Scheda Automaton L9 con Magical Resistance + Lesser Augmentation (1440 e 375): il menu della scelta su Lesser Augmentation elenca Magical Resistance (e gli altri talenti Automaton con miglioria posseduti); dopo la scelta compare la sotto-scelta (tutti i tipi / aumenta) e la resistenza appare nel pannello difese; Automaton Lore non compare finché non è scelto.

## Non verificato
Browser/UI reale; suite completa e test:all (solo il coordinatore). Greater Augmentation con più sotto-scelte (Arcane Locomotion) provata solo per l'insieme delle migliorie, non per l'effetto di velocità.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un `ChoiceSet` con `predicate` su un atomo che il foglio non sa valutare diventa `conditional` e quindi sempre visibile → un audit che elenchi i ChoiceSet di talenti con predicate non decidibile dal foglio.
