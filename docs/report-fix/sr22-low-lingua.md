# SR22: tre LOW di lingua/campo (QA mobile P2 note a/b, P5)

Branch di base: `lavoro/seguiti-registro` (91acc66a). Esito: 3 punti chiusi, test verdi, `tsc -b` e eslint puliti.

## Punto 1: Posizioni del Monaco in italiano
- `src/utils/monkStances.ts`: nuova `localizeStanceDamageType(tipo, lingua)` (bludgeoning/piercing/slashing → contundente/perforante/tagliente, solo con `it`); il testo di Mountain Stance dice «ridotte di 1,5 m» (era «1,5 metri», unica occorrenza di «metri»).
- `src/components/desktop/MonkModal.tsx`: i due punti che stampavano `{damageDice} {damageType}` crudo (tab Overview e tab Posizioni) usano l'helper.
- Test (`monkStances.test.ts`): `piercing`+`it` → `perforante`, `en` invariato; per ogni posizione con dado di danno il tipo IT non finisce in «-ing»; nessun `descriptionIt` contiene «metri»/«piedi».

## Punto 2: prerequisito Jalmeri Heavenseeker Dedication
- `src/utils/spellText.ts` (`localizePrerequisite`): nuovo ramo per «<Nome> Dedication, or you've trained with a champion of the Challenge of Sky and Heaven». Il nome del talento passa da `featNameIt` (nome IT esistente: «Dedizione dell'Allievo della Perfezione»).
- Risultato: «Dedizione dell'Allievo della Perfezione, oppure hai seguito l'addestramento di un campione della Sfida del Cielo e del Paradiso».
- **Terminologia nuova proposta** (nessun nome di talento inventato): «Challenge of Sky and Heaven» = «Sfida del Cielo e del Paradiso» (coerente con «Posizione di Cielo e Paradiso» e con Heaven = Cielo del glossario). La clausola libera è resa con «oppure hai seguito l'addestramento di un campione di …» (neutra nel genere). Da annotare in GLOSSARIO-IT se il coordinatore la accetta.
- Test nuovo `src/utils/jalmeriPrerequisiteIt.test.ts`: frase esatta, nessuna parola inglese residua, il testo reale del talento viene tradotto e in inglese resta invariato.

## Punto 3: campo «Portata (m)» dell'arma personalizzata
- Causa: `ItDistanceInput` (`DistanceInput.tsx`) teneva il testo digitato («-») anche dopo il blur, con il valore salvato a 0 (sotto il minimo di 5 ft).
- `src/utils/formatDistance.ts`: nuova `normalizeDistanceOnBlur(testo, piedi, {min,max,isWord})`: testo non numerico e non ammesso → valore salvato valido; fuori limiti → minimo/massimo; vuoto senza valore → resta vuoto; parola ammessa (`land`) invariata.
- `DistanceInput.tsx`: `onBlur` nel ramo italiano, che applica il risultato (testo + `onFeetChange`). Il ramo inglese è un `type=number` e non ha il problema. Il componente è condiviso: vale anche per gli altri campi distanza (CustomItemModal, velocità, ecc.).
- Test (`DistanceInput.test.tsx`): «-» con salvato 0 e min 5 → `{draft:'1,5', feet:5}`; «-»/«abc» con salvato 30 → «9»/30; 600 m oltre il tetto → tetto; vuoto invariato; `land` invariato.

## File cambiati
`src/utils/monkStances.ts`, `src/utils/monkStances.test.ts`, `src/components/desktop/MonkModal.tsx`, `src/utils/spellText.ts`, `src/utils/jalmeriPrerequisiteIt.test.ts` (nuovo), `src/utils/formatDistance.ts`, `src/components/desktop/DistanceInput.tsx`, `src/components/desktop/DistanceInput.test.tsx`, questo report. Nessun CSS/className toccato, `en.ts`/`it.ts` non toccati.

## Comandi
- `npx vitest run` su: `DistanceInput.test.tsx` (8 verdi), `monkStances.test.ts` (3), `jalmeriPrerequisiteIt.test.ts` + `dedicationPrerequisitesIt.test.ts` + `spellText.test.ts` (39 verdi in tutto).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: vedi messaggio al coordinatore.

## NON verificato
Nessun browser: il comportamento del blur nel campo reale e la resa a schermo delle Posizioni sono provati solo da test su funzioni pure / `renderToStaticMarkup`. Suite completa non lanciata.

## Da ricontrollare nel browser
- Home → Custom Pack → Arma personalizzata → Tipo «Distanza» (IT), 375 e 1440 px: scrivi «-» in «Portata (m)» ed esci dal campo → ci si aspetta «1,5» (minimo 5 ft), non «-».
- Scheda Monaco (IT) → modale Monaco → tab Posizioni e Overview con una posizione attiva: i tag di danno dicono «perforante»/«contundente», mai «piercing»/«bludgeoning». Mountain Stance: «Velocità ridotte di 1,5 m».
- Talenti → Jalmeri Heavenseeker Dedication (IT), 375 e 1440 px: il prerequisito è tutto in italiano.
