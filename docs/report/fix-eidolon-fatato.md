# «fata» aggettivo → «fatato» (Eidolon Fatato)

## Esito
Corretto. Branch `claude/fix-eidolon-fatato`, base `origin/lavoro/migliorie-6` (287ba5458). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/618.

## File e comportamento
- `src/data/classSpecializationDescriptionsIt.ts` e `src/data/classFeatureDescriptionsIt/summoner.ts`: «Gli eidolon fatati», «il tuo eidolon fatato» (2 volte).
- `src/data/i18n/equipment.it.json` (2 descrizioni) e `feats.it.json` (1): «creature fatate», «creatura fatata».
- `src/data/i18n/creatures-descriptions/n5b-04.it.json`: le norn sono «potenti donne fatate».
- `src/i18n/glossario-vietati.json`: regola `fata-aggettivo` (`eidolon|creatura|donna` seguito da «fata/fate»); il suggerimento della regola `eidolon-folletto` diceva ancora «Eidolon Fata».
- `src/i18n/glossarioVietati.test.ts`: campioni della regola; la scansione ora legge anche le descrizioni delle specializzazioni (`FOUNDRY_SPEC_DESCRIPTIONS_IT`), che prima non vedeva.

Lasciati come sono: i sostantivi («una fata», «piccole fate»), il tratto («Tratti: eidolon, fata») e i nomi approvati (Evoca Fata, Conoscenza (Fate), Polvere di Fata, Fata dei Denti, Fata dei Teschi).

## Comandi eseguiti
- Test del glossario prima delle correzioni: rosso con 6 testi segnalati.
- `glossarioVietati`, `feyTerminology.it`, `caratteriSospetti` (`maxForks=2`): 53 verdi.
- ESLint sul test: pulito.
- Browser (Vite 5195, poi fermato; `localStorage` riportato a `[]`): scheda dell'evocatore con Eidolon Fatato a 1440, il testo nuovo compare e «eidolon fata» non c'è più. La prova ha trovato spazi persi dalle mie sostituzioni («fatatoha»), corretti in bbd592de8; dopo il riavvio il testo è stato controllato in quello servito da Vite, non a schermo.
- 21 file di test che leggono i testi toccati (`maxForks=2`), dopo l'unione di 179694589: 1512 verdi, 1 saltato.
- test:guardie: tutto verde in 496 s (principale 4575 e 30 saltati, audit 160, isolati 7), dopo l'unione di 179694589.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): area, `tsc -b`, ESLint, fixture QA e test cambiati OK; l'unico rosso era la sezione «Checklist» mancante qui.

- Poi unita b8f92e466 (conflitto in `equipment.it.json` per righe vicine: presa la versione della base e riapplicate le due correzioni): rilanciati i 21 file (1512 verdi, 1 saltato) e `check:delegato`; `test:guardie` non rilanciato dopo questa unione.

## Checklist
1. Test rosso prima del fix: sì, la scansione del glossario segnalava i 6 testi.
2. Stringhe in entrambe le lingue: n.a., cambiano solo testi italiani esistenti.
3. Nomi inglesi nell'interfaccia italiana: no, nessuno aggiunto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: vista solo a 1440; è lo stesso testo anche a 375, non guardato.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato con `git diff --word-diff` contro la base.
11. Regola dal manuale: n.a., fa fede la riga «Fey» di `docs/GLOSSARIO-IT.md`.
12. Advisor: sì, due volte: prima delle modifiche (elenco da correggere e da lasciare, raccolta delle specializzazioni) e prima del push (righe del report).
13. Estensione ad altri oggetti: sì, stessa correzione su altri testi, uno per riga: Eidolon Fatato (specializzazione e privilegio), due oggetti di `equipment.it.json`, un talento di `feats.it.json`, le norn.
14. Test di tutta l'area: sì, i 21 file qui sopra.
15. Tutte le strade dello stesso dato: sì, il testo dell'eidolon sta in due file e sono corretti entrambi.
16. Collisioni e doppioni: no, nessuna chiave cambiata.

## Test visti rossi prima del fix
`glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Fixture `W-evocatore-eidolon-demone-L5.json` con `classSpecializationId` = `J2Oi9MxW2e2gjrKC` (Eidolon Fatato), lingua IT: clic sulla classe in alto, Panoramica: «Gli eidolon fatati nascono», «il tuo eidolon fatato ha», «il tuo eidolon fatato piega».

Gli altri testi cambiati (IT): oggetti `LbRuAXvoACxPqHqn` e `9wwCHxuCfBA9w6Ik` di `equipment.it.json` («creature fatate per 1 ora / 8 ore»), talento `FWCULKnVXhSPL0ST` («una creatura fatata in una situazione sociale»), descrizione della norn in `creatures-descriptions/n5b-04.it.json` («potenti donne fatate che tengono»).

## Non verificato
Suite completa, audit completo degli effetti, build.

## Seguito (non corretto: errori di accordo, non uso aggettivale)
In `src/data/i18n/`, «fata» trattato da maschile (elenco non esaustivo: la ricerca mostrava solo le parole vicine a «fata», non tutta la frase):
- `creatures-descriptions/n2a-02`, `n2a-03`, `n2a-04`: «fate timidi», «fate dotati», «questi fate»; `n2a-04` anche «fate mutaforma anfibi e malevoli».
- `n3a-01`: «contro i non fate», «fate riservati»; `n5c-03`: «tutti i non fate».
- `n3a-02`: «Questi fate… assassini», «Questi fate malevoli», «fate acquatici», «questo minuscola ed emaciata fata».
- `n5b-02`: «malevoli fate imbroglione» (3 volte).
- `spells.it.json` riga 2279: «un fata».

## Lezione nuova
`docs/lezioni/modificare-file.md`: Edit può togliere lo spazio finale di `new_string`.
