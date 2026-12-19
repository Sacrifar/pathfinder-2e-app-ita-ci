# Report SF2: scansione articoli davanti ai segnaposto @Template (B588)

Branch `lavoro/sf2-scan-articoli` (da `lavoro/seguiti-finali`).

## Cosa è stato fatto
- Nuovo test `src/i18n/scansioneArticoliIt.test.ts`: `findArticoliDisaccordati(testo)` scansiona i `src/data/i18n/*.it.json` e segnala un articolo indeterminativo (un / un' / una / uno) non accordato col nome che il template rende:
  - nome = prima parola dell'etichetta `{…}` se c'è, altrimenti `ITALIAN_TRANSLATIONS[forma]` (esplosione, emanazione, linea, cono, cilindro, quadrato…);
  - genere da una tabella `NOME_GENERE` (nomi sconosciuti: non controllati);
  - femminile con «un»/«uno» → errore; «un'» davanti a femminile con consonante («un'linea») → errore; maschile con «un'»/«una» → errore («un'cono»);
  - **riuso della logica B539**: per i template SENZA etichetta il test applica `agreeItalianArticleBeforeTemplate` (la stessa che usa il loader a render), quindi «un @Template[emanation…]» non è segnalato (il loader lo rende «un'emanazione»). Con l'etichetta il loader non accorda nulla (`cleanTemplateReferences` e `processAnnotations` la saltano): è esattamente il buco di B588;
  - in più rileva «un esplosione» / «un emanazione» scritti per esteso.
- Test della funzione (5 casi sintetici: «un esplosione» per esteso, etichetta femminile con «un», «un'cono»/«un'linea», template senza etichetta OK, etichette maschili «raggio»/«diametro») + scansione dei JSON reali.

## Prova (rosso → verde)
- Prima delle correzioni: il test sui JSON era rosso con **5** violazioni (le 4 note di B588 + 1 nuova).
- Dopo: `npx vitest run src/i18n src/data/i18n src/utils/pf2eAnnotationParser.test.ts` → 12 file, 179 test verdi.

## Correzioni nei JSON i18n (5, sotto il tetto di 15; lista nota vuota)
1. `equipment-combat.it.json` (4cOXKB8NcL6JzGeI): «un @Template[burst…]{esplosione di 3 m}» → «un'@Template…»
2. `equipment.it.json` (E7BcwZy8nTpTLYf1): «un @Template[burst…]{esplosione con raggio di 4,5 m}» → «un'@Template…»
3. `feats.it.json` (PYRx4lCIQXyW8tz8): «un @Template[emanation…]{emanazione di 9 m di raggio}» → «un'@Template…»
4. `spells.it.json` (kVNo3ga0lwLKPrem): «un'@Template[cone…]» → «un @Template[cone…]» (B588 «un'cono»)
5. NUOVA, `equipment.it.json` (9UGxCsNE778Y5rk0): «un'@Template[emanation…]{raggio di 6 m}» → «un @Template…» («un'raggio»)

## Verifiche
- `npm run check:delegato -- --base lavoro/seguiti-finali`: VERDE (tsc 0, eslint 0, dati intatti).
- Suite completa non eseguita (compito del coordinatore); niente prova nel browser (solo testi).

## Non verificato / note
- Il test controlla solo gli indeterminativi davanti a `@Template`. Non copre i determinativi (il/la/l': 2 occorrenze, tutte giuste) né altri segnaposto (`@Damage`, `@Check`).
- «una esplosione» senza elisione (46 occorrenze senza etichetta) è accettata: l'italiano la ammette; il test non la segnala.
- Nomi di etichetta non in `NOME_GENERE` (oggi solo «4,5» e simili numerici) non sono controllati: aggiungere il nome alla tabella se compare un'etichetta nuova.

## Lezione nuova
Nessuna.

## Candidato hook
Nessuno.

## Candidato strumento
Estendere il loader: `agreeItalianArticleBeforeTemplate` accordi anche con l'etichetta (prima parola) e «un'» davanti a nome maschile, così B588 si risolve a render e non nei JSON. Fuori ambito di questo compito.
