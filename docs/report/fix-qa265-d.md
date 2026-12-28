# fix-qa265-d: tre voci basse del Comandante (QA n265, «Fuori lista» 4, 5 e punto doppio)

## Esito

Fatto: le tre voci sono corrette. Branch `claude/fix-qa265-d` da `origin/lavoro/migliorie-6` @19f08b2a3.

SPEC-FIRST non si applica: sono testi a schermo, nessuna regola e nessun numero cambia.

## File e comportamento

| Voce | File | Comportamento |
|---|---|---|
| Punto doppio nell'avviso di tattica | `TacticSignalNotices.tsx` | Se il nome mostrato finisce con `.`, `!`, `?` o `…`, la frase non aggiunge il punto: «Mara segnala Colpire Forte! Se sei…», «Mara signals Strike Hard! If…», «Aspetta... Se…» |
| Spunta «Più Sono Grandi» | `allyBuffCatalog.ts`, `sourceNameLabel.ts`, `situationalEffects.ts` | Un effetto ricevuto da un alleato (voce `rules`) usa il `nameIt` della propria voce: «Più Grandi Sono» nella spunta e nell'etichetta del tiro. Il talento da Spadaccino resta «Più Sono Grandi» |
| «Offensivo» | `CommanderModal.tsx` | Filtro, Panoramica e riga della tattica usano `t('commander.offensive')` / `t('commander.mobility')`: «Offensiva» |
| Mappa | `docs/MAPPA-APP.md` | Una riga sul nome degli effetti ricevuti dagli alleati |

Causa della spunta: la fonte è `kind: 'effect'` senza nome italiano, quindi chi la mostra cercava il nome inglese da solo, e il talento omonimo viene prima. Tra le voci `rules` del catalogo con `nameIt` solo «The Bigger They Are» aveva un nome diverso.

Altri lettori controllati: `OptionalModifierTicks`, `SituationalEffectsPanel`, `optionalRollStore` (etichetta del tiro), `checkRollDegree`, `PersistentStrikeButtons`, `RollOutcome` leggono `sourceIt` / `nameIt` del modificatore, che ora è valorizzato. `proficiencyTicks` (spunta di competenza di Ombre) riscrive il `nameIt` con il suo «(competenza)»: un test nuovo lo conferma.

## Comandi eseguiti

- `npx vitest run`, `maxForks=2`: 59 file che citano i moduli toccati (1149 test) verdi; poi altri 42 file che citano i dati toccati (`sourceIt`, `proficiencyTicks`, Ombre, Condividi Cacciatore), con `qaFixtures.test.ts`: 4254 verdi, 32 saltati.
- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori, 60 avvisi; `npx eslint` sui soli file toccati è senza avvisi.
- test:guardie: non lanciato in locale (brief: lo fa la CI). `check:delegato` idem.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì; nessuna chiave nuova, casi IT ed EN nei test.
3. Nomi inglesi nell'interfaccia italiana: sì, nessuno.
4. Slug e `_id`: n.a. (nessun rilevatore di talento o oggetto).
5. Livello: n.a. (testi).
6. Righe inerti nel pannello situazionale: n.a. (nessuna riga nuova).
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, componenti e funzioni condivisi; da guardare a 1440 e 375.
9. Doppia applicazione: n.a. (nessun numero).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a. (testi).
12. Advisor: sì.
13. Estensione ad altri oggetti: la correzione del nome vale per tutte le 59 voci `rules` del catalogo con `nameIt`; il test a tabella le passa una a una. Confrontate anche con l'etichetta di prima (`localizeSourceName`): cambia solo «The Bigger They Are» («Più Sono Grandi» → «Più Grandi Sono»).
14. Test di tutta l'area: vedi «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì; è la collisione corretta. Il test verifica anche che un effetto di libreria omonimo di una voce `rules` abbia lo stesso nome italiano.

## Test visti rossi prima del fix

Casi a tabella: 70 (punto doppio 8, nome della spunta 60, «Offensiva» 2), di cui 9 rossi prima del fix (6 + 2 + 1). Il test «Ombre: la spunta di competenza…» è una controprova aggiunta dopo, verde da subito (nessun difetto lì).

- `TacticsPanel.signal.dom.test.tsx` › «italiano: chi segnala…», «inglese, da una scheda senza nome», «punteggiatura dopo il nome» (en/it Strike Hard!, en/it Wait For It...): 6 rossi; le due righe di Roaring Charge sono la controprova (verdi prima e dopo).
- `tacticOffers.test.ts` › «Più Grandi Sono: in italiano la spunta ha il nome della tattica…» e «effetto ricevuto «The Bigger They Are»…»: 2 rossi. L'asserzione sull'etichetta del tiro è stata aggiunta insieme alla correzione: da sola non è stata vista rossa (il test si fermava già sulla prima).
- `CommanderModalIt.qaN261.dom.test.tsx` › «it: filtro e riga della tattica…»: 1 rosso; il caso EN è la controprova.

Dopo la revisione finale: `CommanderModalIt.qaN261` controlla anche la categoria mobilità (con «Gather to Me!» preparata). Prova di guasto: con il `case 'mobility'` puntato a `commander.offensive` 2 rossi, con l'`<option>` mobilità puntata alla stessa chiave 2 rossi; ripristinato, verde. In `tacticOffers.test.ts` le etichette del tiro passano da un aiuto che pulisce spunte e lingua prima e le ripristina sempre.

Due asserzioni esistenti di `TacticsPanel.signal.dom.test.tsx` fissavano la forma sbagliata («!.»): aggiornate, come da brief.

## Da ricontrollare nel browser

Non ho aperto il browser (brief). Ogni ricetta a 1440 e 375, in IT ed EN.

Personaggio A: fixture `scripts/qa/fixtures/Q21a-comandante-L5.json` (folio vuoto). Personaggio B: fixture `scripts/qa/fixtures/SC2-guerriero-alleato-scudo-L5.json`. Le ricette 1 e 2 vogliono i due nella stessa sessione (`scripts/qa/sessione-finta.mjs`).

1. **Avviso di tattica.** A: nel piano, riga «Tattiche», aggiungi al folio «Colpire Forte!» e «Carica Ruggente»; linguetta Tattiche, preparale; su «Colpire Forte!» premi «Avvisa gli alleati». Atteso in B: «<nome di A> segnala Colpire Forte! Se sei tra i compagni segnalati, puoi agire.» / «… signals Strike Hard! If you are one of the signaled squadmates, you can act.». Poi «Avvisa gli alleati» su «Carica Ruggente»: il punto resta («segnala Carica Ruggente. Se…»).
2. **Nome della spunta.** A: porta il livello a 17; nel piano aggiungi al folio «Più Grandi Sono» (tattica maestra), preparala; «Le mie offerte» → «Più Grandi Sono» con «Compagni che aiutano» 3. B: accetta, apri «Modificatori opzionali per un tiro». Atteso: «+3 Circostanza – Atletica (Più Grandi Sono; …)»; spuntata, tira Atletica: l'etichetta del tiro dice «(+3 Più Grandi Sono)». In EN «The Bigger They Are».
3. **Categoria.** A con «Colpire Forte!» preparata: apri «Gestione Comandante», linguetta «Panoramica»: sulla scheda della tattica «Offensiva». Linguetta «Tattiche»: il filtro «Categoria» offre «Tutte / Mobilità / Offensiva» e la riga di «Colpire Forte!» dice «Offensiva». In EN «All / Mobility / Offensive» e «Offensive».

## Non verificato

- Browser, `test:guardie`, `check:delegato`, `test:isolated`, suite completa e build: CI e QA. `test:isolated` conta perché `sourceNameLabel.ts` e `situationalEffects.ts` ora importano da `data/allyBuffCatalog`.
- Le ricette non sono state eseguite.

## Visto di passaggio

- Le finestre del Comandante hanno ancora molti testi con `language === 'it' ? … : …` invece di `t()`: nessun difetto visto, non toccati.
- Gli altri tre bassi del QA n265 (tasto di Cry Havoc!, chiave React doppia, esempio «es. Guerra») non sono in questo lotto.

## Decisioni

- Il punto si toglie anche dopo `.` e `…`: «Aspetta...» dava «Aspetta....», stesso difetto.
- Il nome si corregge alla fonte (nome della voce `rules` per le fonti `effect`), senza cambiare l'ordine di `lookupSourceNameIt`: il talento omonimo tiene il suo nome.
- Termine scelto: «Offensiva», già in `it.ts` (`commander.offensive`) e nel testo «tattica di mobilità o offensiva».

## Advisor

Due consultazioni. Prima di scrivere: correggere il nome della spunta alla fonte e limitarlo alle voci `rules`, trattare anche «...», aggiungere il test a tabella. Prima della PR: provare la spunta di competenza di Ombre, confrontare le etichette con quelle di prima, lanciare i test scelti per dato, riscrivere le ricette con le fixture.

## Candidato hook

B4 ha bloccato `npx eslint $(git diff --name-only …)` leggendo la sostituzione di comando come se fossero percorsi.
