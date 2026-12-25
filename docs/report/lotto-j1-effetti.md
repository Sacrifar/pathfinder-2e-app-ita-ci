# Lotto J1 — nomi italiani dei 129 effetti ancora inglesi

## Esito
Fatto. Branch `claude/lotto-j1-effetti-828567`, PR in bozza verso `lavoro/migliorie-6` (link nel messaggio al coordinatore). Tutti i nomi di `docs/report/fix-qa-i4-effetti-senza-traduzione.txt` escono tradotti nei rimandi «Effetto: …»; l'unico residuo è il nome proprio Azarim (invariato per decisione).

## File e comportamento
- `src/data/effectNamesIt.ts` (nuovo): mappa unica `EFFECT_NAME_IT_OVERRIDES`, spostata da `effectLibrary.ts` (solo dati, nessun import: il parser è nel bundle d'avvio). Contiene 129 nomi del lotto: 16+ già presenti prima, 3 dai bestiari (Sepulchral Drain, Dragon Chill, Luminous Lure), 2 varianti di grafia (Phenom Verve, Show Off), Deck of Destiny (= «Il Mazzo del Destino», senza l'articolo del nome dell'oggetto), 18 derivati con fonte (sezioni A/B) e 84 nuovi (sezione C), tutti approvati (utente per C; coordinatore per A/B). Unica modifica rispetto al file proposto: «Forward March!» = «Avanti, Marsch!».
- `src/data/effectLibrary.ts`: importa la mappa (`effectNameIt` invariato nel comportamento).
- `src/utils/pf2eAnnotationParser.ts` (`parseUUIDAnnotation`): la mappa ha la precedenza sul resto del ripiego, come in `effectNameIt`: libreria Effetti e rimandi dicono lo stesso nome.
- Già ok col codice attuale (nessuna riga): Erraticannon, Ascend, Calm, Shillelagh. Invariati: Azarim (nome proprio), Qat (il nome; «Qat (Stage 1)» → «Qat (Stadio 1)»).
- `docs/GLOSSARIO-IT.md`: nuova sezione «Nomi degli effetti, lotto J1» (Rafforzare per Bolster, Liberare, Invocare, qualificatori nuovi, regola dei nomi di archetipo).
- `docs/report/lotto-j1-proposte.md`: elenco A/B/C/D approvato.
- Test: `src/data/effectNamesIt.test.ts` (parità libreria/rimandi per ogni voce + esempi), `src/data/effectNamesIt.residui.test.ts` (scansione permanente dei `*.it.json`: nomi ancora inglesi ≤ 1 e solo nomi propri).
- Altri lettori controllati: `effectNameIt` (libreria Effetti, `EffectLibraryUi.test`), `parseUUIDAnnotation` (testi del loader, `pf2eAnnotationParser.test`), `getContentNameItByBase`, `allyBuffCatalog`. Nessun JSON in `src/data/pf2e/` toccato.

## Comandi eseguiti (con risultato)
- `npx vitest run` (maxForks=2) su `effectNamesIt*`, `EffectLibraryUi`, `allyBuffCatalogC2`, `pf2eAnnotationParser`, `contentNameByBase`, `effectLibrary*`: 8 file, 159 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato` (senza `--audit`): vedi esito nel messaggio al coordinatore / sotto.
- test:guardie: esito: verde, 1m53s (37 file / 3183 test + 8 file audit / 74 test + 1 file isolato / 2 test).

## Checklist
1. Test rosso prima del fix: sì — la scansione dei residui con tetto 1 era rossa (104 nomi inglesi) prima di scrivere le traduzioni; il test di parità nasce dopo la mappa unica (vedi sotto).
2. Stringhe in entrambe le lingue: n.a. — solo nomi italiani di effetti (in inglese il nome resta il nome Foundry).
3. Nomi inglesi nell'interfaccia italiana: sì — è lo scopo del lotto; residuo solo Azarim (nome proprio).
4. Slug e `_id`: n.a. (nomi di effetti, non rilevatori).
5. Livello: n.a.
6. Pannello situazionale: n.a. (nessuna riga toccata).
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: n.a. (testi di descrizione; stessa fonte nei due layout).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì (conteggi dalla scansione `effectNamesIt.residui.test.ts`).
11. Regola dal manuale: n.a. (traduzioni).
12. Advisor: n.a. (strumento non consultato in questo lotto).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì — grep dei test che citano «Effetto:»/«Effect:» e lancio dei pertinenti (EffectLibraryUi, allyBuffCatalogC2, parser, effectLibrary*).

## Test visti rossi prima del fix
- `src/data/effectNamesIt.residui.test.ts › i nomi distinti ancora inglesi non superano il tetto`: rosso (104 > tetto 2, poi 2 → tetto 1) prima di aggiungere le traduzioni; verde dopo (1: Azarim).
- `src/data/effectNamesIt.test.ts`: nato insieme alla mappa unica (spostamento di codice, parità libreria/rimandi); non visto rosso: il secondo caso (nomi che prima restavano inglesi) avrebbe fallito sul parser precedente, ma non l'ho rieseguito sul codice vecchio.

## Da ricontrollare nel browser
- Scheda → descrizione di un oggetto con un rimando a un effetto (es. Bastone di Nyctessa, Carne Secca d'Uro, Tamper/Manomettere): il rimando deve dire «Effetto: <nome italiano>». Libreria Effetti (pannello Effetti): stessi nomi italiani dei rimandi. 1440 e 375 px.

## Non verificato
- Nessun controllo nel browser. Nessun `--audit`, nessuna suite completa né `test:isolated` (restano al coordinatore). Le proposte di nomi sono traduzioni non ufficiali.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i file di elenco in `docs/report/*.txt` hanno fine riga CRLF: un parser che li legge con `/=\d+.*$/` salta le righe (il `.` non prende `\r`); la scansione permanente dei `*.it.json` (`effectNamesIt.residui.test.ts`) sostituisce l'elenco a mano.
