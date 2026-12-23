# B377: il Ranger non risulta addestrato in Natura

Esito: corretto. Branch di lavoro: `claude/riserva-b2-272751` (partito da `lavoro/fase5` bfd9d46d).

## Regola implementata
Player Core r. 11953-11954: il Ranger è addestrato in Natura e Sopravvivenza (il Vindicator ha Religione al posto di Natura).
Nei dati (`ranger.json`) Natura sta solo in una regola `ActiveEffectLike` (`system.skills.nature.rank`, upgrade a 1, predicato `not feature:vindicator`), mentre `trainedSkills.value` ha solo `survival`.

## Cosa è cambiato
- `src/data/pf2e-loader.ts`: nuova `classRankUpgradeSkills(rules)` (esportata). Legge le `ActiveEffectLike` di classe in modalità `upgrade` su `system.skills.<abilità>.rank` con valore ≥ 1, senza segnaposto `{item|…}` (quelli sono i ChoiceSet già gestiti da `skillChoices`) e con predicato assente o singolo `not feature:<slug>`; ogni altro predicato fa scartare la regola. `transformClass` aggiunge queste abilità a `trainedSkills` e registra in `LoadedClass.trainedSkillsUnlessFeature` (nuovo campo) la funzione che le spegne (`{ nature: 'vindicator' }`). Nessun nome di classe cablato.
- `src/utils/classTrainedSkills.ts` (nuovo): `getClassTrainedSkills(classData, character)` = `trainedSkills` meno le abilità spente da un talento/privilegio del PG. Oggi riconosce solo `vindicator` (via `isVindicator`, già usata da `specializationSkills.ts`).
- Lettori delle abilità di classe che ora passano dall'helper (così il Vindicator non ha Natura doppia con Religione): `recalcAbilitiesSkills.ts` (ricalcolo competenze), `skillTrainingSlots.ts` (slot, sovrapposizioni, scelte libere), `SkillTrainingModal.tsx`, `CharacterSheetPage.tsx` (due punti di retrocessione delle abilità tolte).
- `src/utils/specializationSkills.ts`: corretto il commento (Vindicator = Religione al posto di Natura; Natura è nei dati di classe e viene tolta dall'helper). La logica resta `isVindicator ? ['Religion'] : []`.

## Altre classi con regole dello stesso tipo
Scansione di tutti i JSON di classe per `ActiveEffectLike` su `system.skills.*`: Commander (override su `warfare-lore`: già gestito a parte nel loader, non cambia), Fighter e Runesmith (path con segnaposto `{item|…}`, già coperti da `skillChoices`: non cambiano), Ranger (unica che cambia). Un test fissa che solo il Ranger ha `trainedSkillsUnlessFeature` e che Fighter, Commander e Runesmith restano com'erano.

## Non toccato (da sapere)
- `characterSelections.ts` (`applyBackgroundSelection`, `applyClassSelection`) e `featurePlanChoices.ts` leggono ancora `classData.trainedSkills` senza il PG: al momento della scelta della classe il Filo del cacciatore non è ancora scelto, quindi Natura conta (corretto per il non Vindicator). Un Vindicator con sfondo che addestra Natura può vedere un avviso di sovrapposizione in più nel piano finché non si ricalcola con `getSkillOverlapSlots` (che invece usa l'helper). Se serve, si passa il PG anche lì.
- `src/utils/__reference__/` non toccato: la spec del Ranger con la known `skill:nature` la sistema il coordinatore.

## Test
`src/utils/classTrainedSkills.test.ts` (nuovo, 11 test): parser delle regole (upgrade fisso, predicato `not feature`, scarto di segnaposto/Lore/override/predicati ignoti); Ranger L1 non Vindicator con Natura e Sopravvivenza addestrate e Religione no; Ranger senza specializzazione con Natura; Vindicator con Religione e Sopravvivenza e Natura no; slot libere 4 + Int e zero sovrapposizioni in entrambi i casi; sfondo che addestra Natura = 1 slot di sovrapposizione per il non Vindicator e 0 per il Vindicator; Guerriero invariato (nessuna abilità fissa), Commander e Runesmith invariati.
Comandi: `npx vitest run src/utils/classTrainedSkills.test.ts src/utils/specializationSkills.test.ts src/utils/skillTrainingSlots.test.ts` → 35 verdi; `npx tsc -b` pulito; eslint sui file toccati: 0 errori.

## Da ricontrollare nel browser
- Builder, nuovo Ranger (desktop 1440 e mobile 375): aprire Allenamento abilità: Natura e Sopravvivenza risultano già addestrate (non scelte libere) e il numero di abilità libere è 4 + Int.
- Stesso Ranger con Filo del cacciatore "Vindicator" (edge_vindication): Religione e Sopravvivenza addestrate, Natura selezionabile come scelta libera, nessuna Natura addestrata.
- Ranger con sfondo che addestra Natura (es. un sfondo con Natura fissa): compare una abilità libera in più (sovrapposizione).

## Giro 2 (note della revisione opus)
Esito: corretto. Regola: la scelta di sovrapposizione sfondo/classe (`skillIncreases[0]`) vale solo se lo sfondo addestra una abilità che la classe addestra PER QUEL PG (`getClassTrainedSkills`), non sull'elenco grezzo `classData.trainedSkills`.
- `src/utils/classTrainedSkills.ts`: `findBackgroundClassSkillOverlap` spostata qui (pura, nessun ciclo di import con il ricalcolatore; `characterSelections.ts` la riesporta, i chiamanti esistenti non cambiano) e nuova `hasBackgroundClassOverlap(classData, character, backgroundSkills)`.
- `featurePlanChoices.ts`: la scelta `background-overlap` usa le abilità effettive del PG. Vindicator + sfondo con Natura: nessuna scelta nel piano.
- `characterSelections.ts`: `applyBackgroundSelection` (sovrapposizione e validità del bonus) e `applyClassSelection` usano le abilità effettive.
- `recalcAbilitiesSkills.ts`: `skillIncreases[0]` addestra l'abilità solo se la sovrapposizione esiste davvero. Decisione: il ricalcolo IGNORA la scelta non più giustificata, senza cancellarla (regola builder-mode: nessun dato tolto per un cambio di scelta; tornando a un Filo non Vindicator la scelta riprende effetto). Il cambio di Hunter's Edge (`applyClassSpecializationSelection`) non tocca quindi `skillIncreases`.
- Test (5 nuovi in `classTrainedSkills.test.ts`): piano con/senza scelta (non Vindicator sì, Vindicator no); ricalcolo Vindicator con bonus salvato = Natura, Religione, Sopravvivenza e nessuna abilità extra, non Vindicator = bonus applicato; passaggio non Vindicator → Vindicator → non Vindicator (bonus assente poi di nuovo presente, dato intatto); cambio sfondo da Vindicator toglie la scelta orfana; non Vindicator invariato.

### Non toccato (fuori dai file assegnati)
- `skillTrainingSlots.ts` `getSkillTrainingPicks`: la scelta dormiente (Vindicator con `skillIncreases[0]` residuo) resta nell'insieme delle abilità "gratuite" e quindi quella abilità non compare tra le scelte libere del modale finché il Filo resta Vindicator. Effetto minimo; correggere con `findBackgroundClassSkillOverlap` sui dati effettivi se serve.
- `intBonusSkills.ts:114` (`autoTrainedSkills = classData?.trainedSkills`): per un Vindicator Natura risulta "addestrata dalla classe" quando si toglie una scelta di Intelligenza (non scende a non addestrata). Da passare a `getClassTrainedSkills`.
