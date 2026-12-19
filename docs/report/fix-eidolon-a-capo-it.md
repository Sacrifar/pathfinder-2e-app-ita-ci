# Eidolon: gradi di successo a capo in italiano

## Esito
Fatto. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/613. Branch `claude/fix-eidolon-a-capo-it` (base `origin/lavoro/migliorie-6` 83361d55e). `check:delegato` e `test:guardie` verdi (vedi «Comandi eseguiti»).

## File e comportamento
- `src/data/classSpecializationDescriptionsIt.ts`: in Eidolon Demone, Pianta e Non Morto lo spazio prima di «Successo critico:», «Successo:», «Fallimento:» e «Fallimento critico:» è diventato un a capo, come in inglese. Parole invariate (controllato sul diff: rimettendo gli spazi le righe sono identiche a prima).
- Come in inglese, il testo che segue il fallimento critico (Demone: «La confusione…» e «Trascendenza (17°)»; Non Morto: «Trascendenza (17°)») resta nella riga del fallimento critico.
- `src/data/specializzazioniGradiDiSuccesso.test.ts` (nuovo).
- Scansione di tutte le 201 specializzazioni di tutte le classi: solo quei tre Eidolon hanno i gradi di successo a blocco, in inglese; le altre li citano dentro una frase.

## Dove si vede
- Finestra dell'Evocatore, Panoramica e linguetta Eidolon: `getEidolonType` prende il testo dalla specializzazione, il CSS ha già `white-space: pre-line`.
- Scelta dell'Eidolon dal piano (`PlanChoiceModal` con `RichDescription`): ogni grado è un paragrafo suo, con l'etichetta colorata come in inglese.
- Il «browser delle specializzazioni» del brief (`ClassSpecializationBrowser.tsx`) è codice morto: nessun componente lo disegna (`src/audit/testoItComponenti.ts`). Ha comunque `pre-line`.

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: dati invariati.
- 91 file di test che citano specializzazioni o finestra dell'Evocatore (`maxForks=2`): 1587 verdi. Giro fatto prima di rimettere tre spazi persi negli Edit e prima di due casi aggiunti al test nuovo.
- `specializzazioniGradiDiSuccesso.test.ts` (4 verdi), `eidolonElementaleBlocchi`, `classSpecializations.descriptionIt`: verdi.
- ESLint sui due file: pulito.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): VERDE (`tsc -b` 0 errori, ESLint, fixture QA, test cambiati).
- `test:guardie` (turno dato dal coordinatore, base non avanzata): tutto verde in 471 s (principale 4539 e 30 saltati, audit 160, isolati 7).

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo; l'inglese era già a posto.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: solo testo; ricette a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola cambiata.
12. Advisor: sì; ha chiesto di provare la strada della finestra dell'Evocatore (caso con la fixture W, aggiunto).
13. Estensione ad altri oggetti: n.a., la scansione non trova altri casi.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì (vedi «Dove si vede»).
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
`specializzazioniGradiDiSuccesso.test.ts` › «in italiano le righe dei gradi sono le stesse dell'inglese» e «nessuna etichetta di grado resta in mezzo a una riga». I casi della fixture W e della finestra di scelta sono stati aggiunti dopo il fix.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Tutto in italiano, a 1440 e 375. Finestra dell'Evocatore: a 1440 clic sul nome della classe in alto; a 375 linguetta di costruzione, pulsante «Privilegi di classe e scelte».
1. `W-evocatore-eidolon-demone-L5.json`, linguetta «Panoramica» della finestra: «Successo critico:», «Successo:», «Fallimento:», «Fallimento critico:» iniziano ognuno una riga.
2. Stessa fixture, linguetta «Eidolon»: stessi quattro a capo.
3. `QLV-15-evocatore-L5.json`, piano di costruzione, scelta dell'Eidolon, voce «Eidolon Pianta» e poi «Eidolon Non Morto»: quattro paragrafi con l'etichetta colorata.
4. Stesso personaggio dopo aver scelto l'Eidolon Pianta (e il Non Morto), finestra dell'Evocatore: quattro a capo.

## Non verificato
- Nessuna prova a schermo.
- I gradi di successo in `classFeatureDescriptionsIt/summoner.ts` (privilegi di classe, non specializzazioni) non sono stati guardati.
- Suite completa e build.

## Seguito (non corretto, fuori dal brief)
- Finestra dell'Evocatore, «Tutti gli Eidolon»: le schede leggono la descrizione di `EIDOLON_TYPES`, che non ne ha: mostrano solo nome e tradizione (in IT e in EN).
- `ClassSpecializationBrowser.tsx` è codice morto.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato hook: Edit con `old_string`/`new_string` che finiscono con uno spazio → lo spazio si perde (lezione già in `docs/lezioni/modificare-file.md`; ripetuto qui tre volte, visto dal `git diff --word-diff`) → rifiutare l'Edit o avvisare quando le due stringhe finiscono con uno spazio.
