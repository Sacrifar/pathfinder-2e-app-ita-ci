# Eidolon: due basse (spazi nei testi inglesi, stile in linea)

## Esito
Fatto entrambi i punti. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/612. Branch `claude/fix-eidolon-testi` (base `origin/lavoro/migliorie-6` af17fb525): correzioni in 8e577483d e 8b162cf74, poi report, fixture, mappa e test.

## File e comportamento
1. **«1spirit damage»**: la causa è nel dato di Foundry (`class-features/summoner/demon-eidolon.json` scrive «additional 1spirit damage»), non nel pulitore. Manuale: Impossible Magic, Demon Eidolon, «Initial (1st)—Demonic Strikes»: «deal an additional 1 spirit damage». Corretto con un errata, senza toccare i JSON: `fixKnownClassFeatureDescription` in `src/data/errataSystem.ts`, chiamata da `classSpecializations.ts` (finestra dell'Evocatore, scelta della specializzazione) e da `classFeatures.ts` (privilegi di classe nel piano).
   - Scansione: unico numero incollato a una parola in class-features, feats, spells, equipment, actions, heritages, ancestries, backgrounds e conditions. L'italiano era già giusto («1 danno spirituale»).
   - Trovato un refuso gemello e corretto allo stesso modo: privilegio «Eidolon» dell'Evocatore, «coordinate your actions.You and your eidolon» (unica frase attaccata in tutti i privilegi di classe).
2. **Stile in linea**: tolto `style={{ whiteSpace: 'pre-line' }}` dai due paragrafi di `SummonerModal.tsx`; la regola è in `src/styles/summoner-modal.css`, `:where(.summoner-modal-content) .eidolon-description, … .eidolon-description-full`. Il tetto della guardia CSS resta 46.
3. `docs/MAPPA-APP.md`: aggiunto dove si correggono i testi dei privilegi di classe.
4. Fixture nuova `scripts/qa/fixtures/W-evocatore-eidolon-demone-L5.json` (Evocatore 5, Eidolon Demone).

Altri lettori controllati: `loadClassFeatures` (levelSections, PlanChoiceModal), `convertFoundryFeatToSpecialization` (SummonerModal, selezione), `embedResolver` (legge i file grezzi; non cambiato: l'unico `@Embed` verso questi privilegi è in `journals/classes.json`, che l'app non carica), audit `compagniEidolonLib` (legge taglia, sensi, attributi: non toccati).

## Comandi eseguiti (con risultato)
- 15 file di test dell'area (`--poolOptions.forks.maxForks=2`): 1252 verdi, 1 saltato.
- `qaFixtures.test.ts`: 2370 verdi, 30 saltati.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori; 1 avviso già presente in `errataSystem.ts` (`'bonus' is defined but never used`). I 2 avvisi di `SummonerModal` non ci sono più.
- test:guardie: tutto verde in 449 s (turno dato dal coordinatore; base `origin/lavoro/migliorie-6` già allineata).
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow …`: VERDE (area, residui, tipi, lint, fixture QA, test dei file cambiati).
- Dopo le guardie è stato aggiunto un solo caso al test nuovo (fixture W): file rilanciato (5 verdi), `eslint` e `tsc -b` puliti.

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo; si correggono solo testi inglesi.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., l'errata va per nome del privilegio.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, la finestra dell'Evocatore è la stessa nelle due schede; ricette sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (frase sopra).
12. Advisor: sì (sezione «Advisor»).
13. Estensione ad altri oggetti: sì, un solo caso in più (privilegio «Eidolon»), con il suo test.
14. Test di tutta l'area: sì, i file che citano finestra, CSS, privilegi di classe e specializzazioni.
15. Tutte le strade dello stesso dato: sì (vedi «Altri lettori controllati»).
16. Collisioni e doppioni: sì, nessuna chiave o testo tradotto dipende dall'inglese corretto (test `descrizioniInglesiConNomeIt` verde).

## Test visti rossi prima del fix
- `src/data/specializzazioniTestiIncollati.test.ts` › «Eidolon Demone, in inglese…», «nessuna specializzazione… in inglese», «privilegio «Eidolon»…» (quello italiano è nato verde: l'italiano non aveva il difetto).
- `src/components/desktop/SummonerModal.aCapo.test.ts` › tutti e tre.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `summoner-modal.css` perché vale solo per la finestra dell'Evocatore, e parte dal contenitore come chiede la guardia.
- Elementi toccati: `.eidolon-description` (linguetta Panoramica), `.eidolon-description-full` (linguetta Eidolon).
- La dichiarazione è la stessa di prima (`white-space: pre-line`); nessun'altra regola in `src` imposta `white-space` su questi paragrafi.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .eidolon-description | non misurato: nessun browser | non misurato | non misurato | non misurato |
| .eidolon-description-full | non misurato: nessun browser | non misurato | non misurato | non misurato |

## Da ricontrollare nel browser
Finestra dell'Evocatore: a 1440 clic sul nome della classe in alto; a 375 linguetta di costruzione, pulsante «Class features and choices».
1. `W-evocatore-eidolon-demone-L5.json`, inglese, 1440 e 375, linguetta «Eidolon» della finestra: il testo contiene «deal an additional 1 spirit damage to holy creatures»; «Critical Success:», «Success:», «Failure:», «Critical Failure:» iniziano ognuno una riga.
2. Stessa fixture, inglese, 1440 e 375, linguetta «Overview», riquadro «Your Eidolon: Demon Eidolon»: stessi quattro a capo, testo in corsivo.
3. `QLV-15-evocatore-L5.json` (nessun Eidolon scelto), inglese, piano di costruzione (a 375 nella linguetta di costruzione), livello 1, clic sulla riga «Eidolon»: il testo contiene «coordinate your actions. You and your eidolon share».

In italiano non cambia nulla: il testo dell'Eidolon Demone è un unico blocco, come prima (vedi «Seguito»).

## Seguito (non corretto, fuori dal brief)
- Bassa, preesistente: in italiano i gradi di successo di Eidolon Demone, Eidolon Pianta ed Eidolon Non Morto stanno di seguito nello stesso paragrafo, senza a capo (`classSpecializationDescriptionsIt.ts`); in inglese il Demone va a capo.

## Advisor
1 consultazione, a lavoro committato: ha chiesto di provare la fixture W con un test (aggiunto, verde) e di verificare l'atteso italiano della ricetta, che era sbagliato (tolto, e annotato il seguito).

## Non verificato
- Niente prova nel browser (non richiesta dal brief): aspetto coperto solo dal test sul CSS.
- La ricerca di frasi attaccate («actions.You») è girata sui privilegi di classe in inglese e sui testi italiani degli Eidolon (nessun caso), non su talenti, incantesimi e oggetti.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: parole incollate nei testi di Foundry («1spirit», «actions.You») trovate a mano con script nello scratchpad → una guardia che pulisca tutte le descrizioni inglesi (non solo le specializzazioni) e cerchi numero+parola e frase.Frase.
