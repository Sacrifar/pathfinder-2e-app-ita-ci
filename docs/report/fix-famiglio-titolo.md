# Fix «Capacità del Famiglio» e «familiare» (QA #290)

Branch `claude/fix-famiglio-titolo` da `origin/lavoro/migliorie-6` (35f3ceacf).

## Cambiato
- `WitchModal.tsx`: titolo della Panoramica «Abilità del Familiare» → **«Capacità del Famiglio»** (termine del glossario D2); «Il tuo familiare è uno spirito con il tratto spirito» → «Il tuo famiglio…».
- `translations.ts`: **Alchemical Familiar** = «Famiglio Alchemico» (era «Familiare Alchemico»); nella descrizione «familiare» → «famiglio», «abilità del familiare» → «capacità del famiglio» (aggiornato anche `useLanguage.names.test.ts`).
- `equipment.it.json`: due «familiare» (compagno) → «famiglio» («hai un famiglio o un compagno animale», «gli occhi e le orecchie del tuo famiglio…»).
- Inglese non toccato.

## Grep di «familiare/i» nei testi italiani rimasti
`it.ts`: nessuno. Restano solo i significati validi di «familiare» (parente o aggettivo): «legami familiari», «un amico o un familiare» (background), «stirpe familiare» (rituali), «pantheon familiare di Torag», «linea familiare», «somiglianza familiare», «ti è familiare» (talenti e incantesimi). Il vecchio «tuo familiare» di `backgrounds.it.json` è un parente.

## Guardie
- Regola nuova `familiare-famiglio` in `glossario-vietati.json` (JSON e `it.ts`): «abilità/capacità del familiare», «familiare alchemico/spirituale», «familiare o compagno animale»; non prende il significato di parente.
- `nomiModaliParita.test.ts`: nessun componente (`src/components/**`, escluse le prove) contiene «familiare/i» (copre i ternari `it ? … : …` che la scansione del glossario non vede).

## Da portare al coordinatore (fuori perimetro)
Resta «abilità del famiglio» (non «capacità») in testi generici: `it.ts` (`pets.familiar.abilitiesHint`, `witch.patronDescription`), `alchemicalFamiliar.ts:34`, `characterActions.ts:87` («Abilità del Famiglio»), descrizioni di talenti. Il termine «Capacità del Famiglio» del glossario D2 vale per le card della Strega: l'allineamento del resto è una decisione di nome.

## Verifiche
`tsc -b` pulito, eslint pulito; 59 file pertinenti (920 test) e `test:guardie` verdi. Non verificato nel browser: titolo della Panoramica della Strega in italiano.
