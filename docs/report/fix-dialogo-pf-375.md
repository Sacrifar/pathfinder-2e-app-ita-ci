# Dialogo «Gestisci punti ferita» a 375 px (anomalie del QA di #298)

## Esito
Fatto. Branch `claude/fix-dialogo-pf-375` da `origin/lavoro/migliorie-6` (79f38b7e5). Fonte: `docs/report/qa-fix-ux-gm-telefono.md` (PR #299), anomalie fuori lista 2–4. Coordinatore: `local_c238f055-0182-4e36-8c0b-f20fad1ce587`.

## File e comportamento
Solo CSS, più un test: `desktop.css` (regole di base del dialogo, punti 1 e 2, a ogni larghezza) e `mobile-character-sheet.css` (misure da tocco e punto 3, dentro `@media (max-width: 767px)`, selettori sotto `body:has(.mobile-sheet-host) .hp-modal-content`).
1. **Casella «Guarigione magica»**: stava sopra l'etichetta perché l'etichetta ha la classe `.hp-controls-section`, che è `flex-direction: column`. Ora è su una riga: casella 24×24 a sinistra, testo accanto (a 375 va su due righe), riga alta 48 px tutta toccabile.
2. **Riga gialla su «Applica»**: è **dell'app**, non dello strumento del QA. È il puntatore del righello (`.hp-ruler-pointer`, `top: 0; bottom: 0` dentro `.hp-ruler-container`, che contiene anche «Applica»). Righello e puntatore ora stanno nella stessa cella di una griglia e il pulsante in quella sotto: la riga è alta quanto il righello. Non è un bordo né un outline; il puntatore resta, perché indica il valore scelto.
3. **Scorrimento con la maledizione**: intestazione `padding 16px 20px → 8px 16px`, corpo `padding 20px → 12px 16px` e `gap 16px → 10px`. A 375×812, negli stati provati (sotto), il dialogo sta tutto senza scorrere, compresa l'ultima sezione (PF massimi).

Altri lettori controllati: il markup (`HPManageModal.tsx`) non è cambiato; i chiamanti sono `SurvivalHeader` (desktop: riceve le regole di base di casella e righello) e `MobileCharacterSheet` (regole di base più quelle mobile).

## Prova nel browser (375×812, dev locale)
Fixture `Q21c-oracolo-potere-dotato-L6.json` con mistero Vita, `curseboundValue` 1 (malus −6) e PF 30/68, come nel QA.
- Contenuto del dialogo / altezza visibile: **806/778 prima, 778/778 dopo** (nessuno scorrimento).
- Caso più alto provato: casella spuntata, PF temporanei con la riga «Attuale», tocco con messaggio «−10: PF 30 → 27 · PF temporanei 7 → 0»: sempre 778/778; l'ultima sezione finisce a y=708.
- Riepilogo y 74–145, pulsanti −10/−5/+5/+10 y 397–441, «Applica» del righello y 323–367, campo personalizzato e suo «Applica» y 451–502.
- Il righello seleziona ancora il valore: spostato di 5 tacche dà −5, con il centro del puntatore e della tacca attiva entrambi a x=188.

## Decisioni
- Primo giro solo su mobile; poi, su richiesta del coordinatore, casella e puntatore corretti anche sul desktop spostando le regole in quelle di base del dialogo (un'unica fonte per le due larghezze). La compattazione dei margini resta solo mobile.
- Compattati solo i margini: nessuna sezione nascosta o spostata, pulsanti da 44 px invariati.

## Comandi eseguiti
- Test del dialogo (primo giro, file allora chiamato `hpDialogMobile.css.test.ts`): 3 rossi prima della correzione CSS. Secondo giro, `src/styles/hpDialog.css.test.ts`: 3 rossi prima dello spostamento, 7 verdi dopo.
- Secondo giro: test:guardie ripetuto sullo stato finale, VERDE (3385 passati e 11 saltati, audit 78, isolata 2), dopo aver atteso la fine dei test di un'altra sessione.
- Primo giro: test che leggono il CSS mobile o le aree di tocco, `HPManageModal*`, `src/components/mobile` (2 fork): 12 file, 152 test verdi (per il secondo giro: 16 file, 186, sotto).
- test:guardie: esito VERDE (principale 45 file / 3385 passati, 11 saltati; audit 9 file / 78; isolata 1 file / 2), lanciato col controllo processi a 0.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lavoro>"` (senza `--audit`): VERDE in entrambi i giri; nel secondo su 4 file, 2 dei quali CSS (area, residui, stili, misure CSS, `tsc -b` 0 errori, eslint 0 problemi, fixture QA).

## Secondo giro: stessi due difetti sul desktop (richiesta del coordinatore)
- Le correzioni di casella e puntatore sono passate nelle **regole di base del dialogo** in `desktop.css` (caricato anche sul telefono): `.hp-controls-section.hp-magical-healing`, `.hp-magical-healing > input`, `.hp-ruler-container` (+ `> .hp-ruler`, `> .hp-btn`) e `.hp-ruler-pointer` (via le ancore `top`/`bottom`/`left`/`transform`). Nessuna regola globale: le classi `hp-ruler*` e `hp-magical-healing` esistono solo in `HPManageModal.tsx` (grep).
- Dal foglio mobile sono state tolte le copie: restano riga da 44 px, casella 24×24 con colore e margini compatti.
- Test rinominato in `src/styles/hpDialog.css.test.ts`.
- Prova a 1440: casella accanto al testo; righello spostato di 5 tacche → −5, centro del puntatore e della tacca attiva a x=720; «Applica» ha applicato il −5 (PF 30 → 25). Nessuno scorrimento orizzontale.
- **375 invariato rispetto al primo giro**: confrontate posizione e dimensione di tutti i 44 elementi del dialogo (escluse le tacche del righello e l'interno delle icone) prima e dopo lo spostamento: **0 differenze**.
- Test: 16 file che leggono i CSS (`desktop.css`, foglio mobile, aree di tocco), `HPManageModal*` e `src/components/mobile` = 186 verdi.

Le sezioni «Decisioni» e «Misure CSS» qui sotto e sopra sono aggiornate allo stato finale.

## Checklist
1. Test rosso prima del fix: sì, in entrambi i giri (3 test sul CSS ogni volta). La guardia «dentro la media query» non è mai stata rossa sul foglio vero; il suo controllo è provato su casi che devono dare «no». I test controllano le regole scritte, non il layout: il layout è misurato nel browser.
2. Stringhe in entrambe le lingue: n.a. (nessun testo).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: sì; sul desktop cambiano solo casella e puntatore (misure sotto).
9. Doppia applicazione: n.a.
10. Report conforme al codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: due consultazioni, una per giro. Prima: la guardia controlla che ogni regola nuova stia dentro la media query; tolti dal test i valori estetici esatti; aggiunti lo stato non provato e il corpo nelle misure. Seconda: ristretto il test che vietava ogni regola mobile sul righello; allineati report e PR; dichiarato il caso desktop senza maledizione.
13. Estensione ad altri oggetti: n.a.
14. Test dell'area: sì (sopra).
15. Strade dello stesso dato: n.a.
16. Collisioni: i selettori toccati usano solo classi del dialogo PF (`hp-ruler*`, `hp-magical-healing`, e sul mobile `.hp-modal-content …`), assenti altrove.

## Test visti rossi prima del fix
- Primo giro (`hpDialogMobile.css.test.ts`): «la casella «Guarigione magica» sta accanto all'etichetta…», «il puntatore del righello sta nella cella del righello…», e quello sulla compattazione (rinominato «intestazione e corpo del dialogo hanno margini propri sul mobile»: quando era rosso fissava anche i valori esatti, poi tolti).
- Secondo giro (`src/styles/hpDialog.css.test.ts`): «la casella «Guarigione magica» sta accanto all'etichetta», «il puntatore del righello sta nella cella del righello…» (sulle regole di base), «il foglio mobile non ripete le regole del righello».

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; le regole di base del dialogo PF stanno già in `desktop.css` (caricato a ogni larghezza), quelle solo da telefono in `mobile-character-sheet.css` accanto alle altre del dialogo (`.hp-modal-overlay` non è `.modal-overlay`, quindi servono i selettori sotto `.hp-modal-content`). Nessun `!important`, nessuno stile in linea nuovo.
- Misure con `getBoundingClientRect()` sul dev locale, dialogo con la maledizione. «375 prima» è il dialogo prima di questo lavoro (base 79f38b7e5); «375 dopo» è lo stato finale, identico a quello del primo giro (0 differenze su 44 elementi). «1440 prima» è misurato prima di toccare `desktop.css`; «1440 dopo» è lo stato finale.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.hp-modal-content` (contenuto/visibile) | 500×481 (479/479) | 500×462 (460/460) | 375×780 (806/778) | 375×780 (778/778) |
| `.hp-modal-header` | 498×65 | 498×65 | 365×77 | 373×61 |
| `.hp-modal-body` | 498×414 | 498×395 | circa 365×729 (calcolato: contenuto 806 − intestazione 77) | 373×658 |
| `.hp-magical-healing` | 458×43 | 458×24 | 325×43 | 341×48 |
| `.hp-magical-healing input` | 458×13 (sopra il testo) | 13×13 (accanto al testo) | 325×13 (sopra il testo) | 24×24 (accanto al testo) |
| `.hp-ruler` | 458×68 | 458×68 | 325×68 | 341×68 |
| `.hp-ruler-pointer` | 2×99 (y 389–488, «Applica» y 464–487) | 2×68 (y 379–447, «Applica» da y=455) | 2×120 (fino a y=418, «Applica» y 374–418) | 2×68 (fino a y=315, «Applica» da y=323) |
| `.hp-ruler-container > .hp-btn` | 458×23 | 458×23 | 325×44 | 341×44 |
| `.hp-quick-buttons` | 458×36 | 458×36 | 325×44 | 341×44 |
| «Applica» del campo personalizzato | 164×23 | 164×23 | non misurato | 76×44 |

Le larghezze «prima» a 375 sono 8 px più strette (365 e 325) per la barra di scorrimento verticale, che dopo il fix non c'è più. Nessuno scorrimento orizzontale (`scrollWidth` 375).

## Da ricontrollare nel browser
- 375×812, Oracolo con mistero Vita e maledizione attiva: Difesa → PF: casella accanto al testo, nessuna riga gialla su «Applica», niente da scorrere; trascinando il righello il numero scelto resta sotto la riga gialla.
- 1440, stesso personaggio e un personaggio senza maledizione: casella accanto al testo, riga gialla solo sul righello, trascinamento del righello e «Applica» funzionano.

## Non verificato
- Lo stato più alto possibile non è stato provato: con «PF massimi» modificati a mano compare anche il pulsante di ripristino sotto il campo; insieme alla riga «Attuale» dei PF temporanei l'ultima sezione potrebbe richiedere di scorrere. Riepilogo, −/+ e «Applica» restano comunque in vista (finiscono a y=502).
- Telefono vero e schermi più bassi di 812 px: non misurati. Per calcolo, a 375×667 si scorrerebbe ancora per l'ultima sezione (finisce a y=708), mentre riepilogo, −/+ e i due «Applica» (fino a y=502) resterebbero in vista.
- 1440 **senza** maledizione (il caso comune): non misurato dopo la modifica. Per deduzione resta 500×422, come misurato per #298: nella prova con la maledizione il contenitore del righello è rimasto alto 99 px e a cambiare l'altezza del dialogo è solo la riga della casella, che lì non c'è.
- Con la maledizione il dialogo desktop è 19 px più basso di prima (481 → 462), perché la riga della casella passa da 43 a 24 px.
- Suite completa, `test:isolated`, audit, build.
