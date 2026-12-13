# SF2-UX L5: traduzioni nei piani

## Esito
Fatto (2 punti su 2). Branch `lavoro/sf2-ux-l5` (da `lavoro/seguiti-finali-2` 126451d87): un commit per punto.

## File e comportamento
- **S16** [featurePlanChoices.ts](../../src/utils/featurePlanChoices.ts): `skillLabel` usa `getLoreLabel` (knownLore.ts) quando il valore non è un'abilità della lista (sottotipi di Lore). Il background Guardia in IT mostra «Conoscenza (Legge)» / «Conoscenza (Guerra)», anche per il valore già salvato; il valore salvato resta il nome inglese («Warfare Lore»); in EN restano i nomi inglesi. Se il valore non è né abilità né Lore noto, comportamento invariato (`getName({ name })`). Frase di descrizione implementata: «Legal Lore or Warfare Lore skill» (background Guard). Test nuovo: [featurePlanChoices.lore.test.ts](../../src/utils/featurePlanChoices.lore.test.ts) (3 test).
- **S21** [spellText.ts](../../src/utils/spellText.ts): voce `'trained in at least one skill'` in `FIXED_PREREQUISITES_IT` → «addestrato in almeno un'abilità» (prerequisito di Assurance, `feats/skill/level-1/assurance.json`). Caso aggiunto in [dedicationPrerequisitesIt.test.ts](../../src/utils/dedicationPrerequisitesIt.test.ts).

## Comandi eseguiti (con risultato)
- `npx vitest run featurePlanChoices.lore + featurePlanChoices.featSlug`: 7/7 verdi (prima del fix: 2 rossi su 3).
- `npx vitest run dedicationPrerequisitesIt.test.ts`: 31/31 (prima del fix: 1 rosso).
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run check:delegato`: vedi sotto (eseguito a fine lavoro).

## Da ricontrollare nel browser
- Scheda con background Guardia, lingua IT, piano livelli → slot del background: le due opzioni sono «Conoscenza (Legge)» / «Conoscenza (Guerra)» (a 1440 e 375 px).
- Talento Assurance in IT, prerequisito mostrato come «addestrato in almeno un'abilità».

## Non verificato
Browser non aperto (brief: nessun browser). Suite completa non lanciata.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato hook: `cd src/data/pf2e && grep …` in Bash (sposta la cartella di lavoro della sessione, già in LEZIONI-AGENTI riga 27) → `( cd dir && cmd )` o grep con percorso.
