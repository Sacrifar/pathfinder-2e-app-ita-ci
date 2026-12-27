# SF2-B588-render: accordo dell'articolo davanti a @Template nel testo mostrato

## Esito
Fatto, con un punto aperto (vedi «Decisioni richieste»). Branch `lavoro/sf2-articoli-render` (da `lavoro/seguiti-finali-2`).

## File e comportamento
- Nuovo `src/utils/italianArticles.ts`: `agreeIndefiniteArticleWithNoun(before, nome)` accorda l'articolo indeterminativo che chiude `before` col genere del nome: femminile+vocale → «un'», femminile+consonante → «una», maschile → «un». Parte da «un», «un'» (anche con spazio, anche apostrofo tipografico), «una», «uno»; conserva la maiuscola. Elenco chiuso dei generi (`GENERE_NOMI_TEMPLATE`): esplosione, emanazione, linea, area, zona (f); cono, cilindro, cubo, quadrato, raggio, diametro, sentiero (m). Nome fuori elenco (o numerico): testo invariato.
- `src/utils/pf2eAnnotationParser.ts`: `agreeItalianArticleBeforeTemplate(before, content, label?)` usa la prima parola dell'etichetta `{…}` se c'è, altrimenti la traduzione della forma (`ITALIAN_TRANSLATIONS`). `processAnnotations` lo applica ora anche con etichetta (prima era saltato: buco di B588).
- `src/data/pf2e-loader.ts` (`cleanTemplateReferences`): anche il ramo con etichetta restituisce `rewriteBefore` (stesso accordo), quindi `stripHtml` in IT accorda «un @Template[burst…]{esplosione di 3 m}» → «un'esplosione di 3 m».
- Cambio di comportamento voluto dal brief: «una» + vocale → «un'» (es. «una @Template[emanation…]» → «un'emanazione»), prima restava «una emanazione». Testo inglese invariato.
- Test: `italianArticles.test.ts` (28 casi) e nuovi casi in `pf2eAnnotationParser.test.ts` (16 per ognuna delle due vie, `cleanDescriptionForDisplay` e `stripHtml`): i 5 ingressi del brief («un @Template[cone|distance:15]» → «un cono di 4,5 m», «un @Template[burst…]» → «un'esplosione di 3 m», «un' @Template[cone…]» → «un cono…», «una @Template[emanation…]» → «un'emanazione…», «un @Template[line…]» → «una linea…») più etichette, maiuscole, nomi fuori elenco e inglese.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/italianArticles.test.ts src/utils/pf2eAnnotationParser.test.ts`: verdi (28 + 118).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (3 warning `any` preesistenti nel loader).
- `src/i18n/scansioneArticoliIt.test.ts`: 1 test ROSSO («un'» davanti a nome maschile, righe 94-95): il test usa la funzione del loader per i template senza etichetta, e il loader ora accorda «un'cono» → «un cono», quindi la violazione sintetica attesa non c'è più. File fuori dall'elenco consentito: chiesto a Coord-A.

## Da ricontrollare nel browser
Nessuno (solo testi, coperti dai test).

## Non verificato
- Suite completa e `check:delegato` (da rilanciare dopo la decisione sul file di scansione).
- Quanti testi reali cambiano a render con «una» + vocale → «un'» (46 occorrenze circa senza etichetta nei JSON IT): non contate in dettaglio.
- Nomi di etichetta fuori elenco restano com'erano.

## Modifica a `src/i18n/scansioneArticoliIt.test.ts` (ok di Coord-A)
Motivo: lo scanner simulava il loader solo per i template senza etichetta. Ora il loader accorda l'articolo a render anche con l'etichetta e anche «un'» davanti a un maschile, quindi la scansione simula lo stesso accordo per tutti i template (`agreeItalianArticleBeforeTemplate(before, content, etichetta)`) e i casi sintetici «in un'@Template[cone…]», «in un'@Template[line…]», «un @Template[burst…]{esplosione…}» passano da 1 a 0 violazioni: fissano la correzione a render.
La capacità di vedere un errore resta provata da un caso nuovo che resta a 1 violazione: articolo sbagliato in testo semplice, senza @Template («entro un esplosione di 3 m», «Un emanazione di 9 m…»), che il loader non può correggere; resta anche il caso con «un'esplosione» corretta (0).
Esito: `npx vitest run src/i18n src/data/i18n src/utils/italianArticles.test.ts src/utils/pf2eAnnotationParser.test.ts` → 13 file, 224 test verdi (la scansione dei JSON reali resta verde, lista note vuota).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un test che renda davvero i JSON IT con `stripHtml(…, true)` e controlli gli articoli sul testo reso, invece di simulare il loader dentro il test di scansione (oggi la scansione duplica la logica del loader).
