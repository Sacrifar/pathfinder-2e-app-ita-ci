# Evocatore: descrizione nelle schede «Tutti gli Eidolon»

## Esito
Fatto. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/616. Branch `claude/fix-eidolon-schede`, base `origin/lavoro/migliorie-6` (partito da 630ca470f, unita 91aa0029e senza conflitti).

**Scelta:** la descrizione c'è, ed è la **prima frase** della specializzazione. La finestra aveva già lo stile del campo (`.eidolon-desc`), quindi il testo era previsto. Il primo paragrafo intero è troppo lungo per 15 schede, e in italiano non si può tagliare lì: il testo è quasi tutto di seguito («… Tradizione: … Tratti: …»).

## File e comportamento
- `src/utils/summonerEidolon.ts`: `getAllEidolonTypes()` abbina ogni tipo alla specializzazione (`specializationKeys`) e ne prende la prima frase, inglese e italiana (quella italiana è già in metri). Nessun testo nuovo scritto a mano; `EIDOLON_TYPES` invariato.
- `src/components/desktop/SummonerModal.tsx`: le schede usano quella funzione.
- `src/components/desktop/SummonerModal.schede.dom.test.tsx` (nuovo): finestra disegnata in IT e in EN, 15 schede, ognuna con l'inizio del testo della propria specializzazione.
- `docs/MAPPA-APP.md`: una riga su chi produce e chi legge la descrizione dell'Eidolon.

Altri lettori controllati: `EIDOLON_TYPES` è letto anche da `getEidolonType` (invariata: Panoramica e linguetta Eidolon col testo intero) e dai test `eidolonTypes`, `nomiModaliParita`, `feyTerminology`.

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: invariato.
- Test nuovo: 3 rossi prima del fix, 3 verdi dopo.
- 14 file di test su Evocatore, Eidolon e specializzazioni (`maxForks=2`), prima dell'unione della base: 168 verdi.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`), dopo l'unione di 91aa0029e: VERDE (`tsc -b` 0 errori, ESLint, fixture QA, test cambiati).
- test:guardie: tutto verde in 462 s (principale 4539 e 30 saltati, audit 160, isolati 7), dopo l'unione della base 91aa0029e.
- Prova nel browser (Vite 5195, poi fermato; fixture tolta dal `localStorage`): `W-evocatore-eidolon-demone-L5.json`, 15 schede; a 1440 scheda 410×168, a 375 311×189, niente testo fuori dalla scheda, nessun errore in console.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì, provate IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: no, le 15 frasi italiane sono state rilette.
4. Slug e `_id`: n.a., l'abbinamento parte dall'elenco delle specializzazioni.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, viste a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola.
12. Advisor: sì, due volte: prima del codice (prima frase invece del paragrafo, test sulla finestra disegnata) e prima del push (righe del report da aggiornare, ricetta EN).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì (vedi «Altri lettori controllati»).
16. Collisioni e doppioni: no, le chiavi delle schede restano gli id dei tipi.

## Test visti rossi prima del fix
`SummonerModal.schede.dom.test.tsx` › «in «it» ogni scheda ha la prima frase della propria specializzazione», «in «en» …» e «le frasi sono quelle intere, in italiano e in inglese».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Fixture `W-evocatore-eidolon-demone-L5.json`. Finestra dell'Evocatore: a 1440 clic sul nome della classe in alto; a 375 linguetta di costruzione, pulsante «Privilegi di classe e scelte». Poi linguetta «Eidolon», in fondo «Tutti gli Eidolon».
1. IT, 1440 e 375: 15 schede con nome, tradizione e una frase; «Eidolon Melma» dice «Il tuo eidolon è una semplice creatura di protoplasma tenuta insieme dalla magia e dalla tua mente.»; «Eidolon Demone» è evidenziata.
2. EN (pulsante della lingua in alto a destra, «IT» col mappamondo, premuto con la finestra chiusa; poi riaprirla; a 375 il pulsante delle scelte avrà il nome inglese), 1440 e 375: «Ooze Eidolon» dice «Your eidolon is a simple creature of protoplasm held together by magic and your mind.»

## Non verificato
- Nel browser l'inglese non è stato guardato (lo copre il test).
- Suite completa, audit e build.

## Seguito (non corretto, fuori dal brief)
- Il testo italiano dell'Eidolon Fatato dice «una fata» ed «eidolon fata», mentre il nome è «Eidolon Fatato».
- Nella linguetta «Eidolon» il testo intero dello scelto sta sopra le schede: per arrivarci si scorre molto (circa 1.500 px a 1440).
