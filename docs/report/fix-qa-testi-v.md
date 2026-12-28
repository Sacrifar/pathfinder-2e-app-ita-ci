# Lotto V — testi dal QA sull'insieme 7c9d8e523

PR 660, branch `claude/fix-qa-testi`, base `lavoro/migliorie-6`. Revisione: `docs/report/revisione-660.md` (0/0/0). Termini approvati dall'utente (riferito dal coordinatore): Firmamento Distaccato, Ombra Ridente, trucco distintivo.

## Esito

- KO1: «incantesimo/trucco caratteristico» → «distintivo» in 6 descrizioni di talenti (Distintivo Versatile compreso) e nel pettorale del Raggio Prismatico; guardia `incantesimo-caratteristico`.
- F-9: 17 nomi di incantesimo in corsivo in maiuscolo; test su tutti i testi italiani (`<em>`), anche `it.ts` e `translations.ts`.
- F-16: «minacia» → «minaccia»; guardia `minacia-refuso`.
- F-17: Aloof Firmament = Firmamento Distaccato, Laughing Shadow = Ombra Ridente (anche etichette icone `icons/names.ts` e riga situazionale «Salto del Firmamento Distaccato»).
- `test:guardie`: esito verde in 441 s (senza `--skip-audit`).

## Checklist

1. Test rosso prima del fix: sì per KO1, F-9 e F-17 (visti rossi); F-16 nato insieme alla correzione (il refuso era già visibile in `it.ts`).
2. Stringhe in entrambe le lingue: n.a., solo correzioni di testi italiani.
3. Nomi inglesi nell'interfaccia italiana: sì, tolti «Aloof» e «Ridens».
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a. (cambia solo il nome di una riga esistente).
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: n.a. per il codice; schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, verificato con grep e test.
11. Regola dal manuale: n.a., sono rese italiane approvate.
12. Advisor: n.a. (non consultato).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, glossarioVietati, nomiIncantesimiNelleDescrizioni, magusItalianNames, classFeatureDescriptionsIt, magusStudies, prerequisitesMagusIt, formeTestiIt, caratteriSospetti, scansioneIt, src/icons, qaFixtures.
15. Tutte le strade dello stesso dato: sì, i nomi degli Studi sono allineati in classFeatureNamesIt, classSpecializations, magusHybridStudy, situationRowNamesIt, descrizione Studio Ibrido, icone.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `src/i18n/glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist» (6 hit di «caratteristico») e › «Distintivo Versatile … non «caratteristici»».
- `src/data/nomiIncantesimiNelleDescrizioni.test.ts` › «QA insieme F-9 …» (22 hit, poi 16 dopo aver escluso gli oggetti).
- `src/data/magusItalianNames.test.ts` › «gli Studi del Magus hanno un nome tutto italiano» e › ««Aloof» e «Ridens» non restano…».
- F-16: nato insieme alla correzione.

## Comandi eseguiti

- vitest mirati con `maxForks=2` (verdi); `npm run test:guardie`: verde in 441 s; `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` senza `--audit`: tutto OK tranne questo report mancante (aggiunto qui).

## Non verificato

- Browser (vedi sotto); `tsc -b` e lint sono nel check:delegato.

## Da ricontrollare nel browser

- Bardo 4° → «Distintivo Versatile»: «incantesimi distintivi». 1440 IT.
- Muro Cromatico: «Muro Cromatico rosso…viola».
- Finestra Campione → Panoramica: «alla minaccia del male».
- Magus → Studio Ibrido: «Firmamento Distaccato», «Ombra Ridente»; pannello situazionale «Salto del Firmamento Distaccato»; 375 senza a capo strani.
