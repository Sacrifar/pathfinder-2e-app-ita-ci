# Accordi sbagliati con «fata/fate»

## Esito
Corretto. Branch `claude/fix-accordo-fata`, base `origin/lavoro/migliorie-6` (8479a9954). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/619. Due commit separati di correzioni:

- 4b0d0283d: accordi al femminile (il compito del brief);
- 6f3d5e136: «fatato» usato come sostantivo o come nome del tratto. È il rovescio della stessa riga «Fey» del glossario: se non lo vuoi, si toglie da solo (porta con sé la regola `fata-sostantivo` e il suo test).

## File e comportamento (solo testi italiani)

### Accordi (4b0d0283d)
- Spiriti domestici (`creatures-descriptions/n2a-02`, `n2a-03`, `n2a-04`): «fate timide … furibonde», «fate dotate», «Se trattate …, queste fate», e «Se offeso, però, lo spirito domestico».
- `n2a-04` kelpie: «anfibie e malevole».
- `n3a-01`: «Molte fate sembrano imbarazzate», «contro le creature non fatate», korred «fate riservate».
- `n3a-02`: «Queste fate … assassine», «litigiose», «Queste fate malevole e strane appaiono come fatine … sono state viste», «ancora vive», «questa minuscola … fata», nereidi «acquatiche», «tutte le fate», «lasciata».
- `n5a-01`: «ancora vive», «tutte le fate», «lasciata».
- `n4c-03`: la copia del lurker in light, «sono state viste» (vista da `creatureDescriptionsShared.test.ts`, non dalla scansione).
- `n3a-04`: «delle altre fate». `n4c-02`: «sono alte», «i termini «fata» o «fatina»».
- `n5b-02` (3 testi): «malevole fate imbroglione». `n5c-02`: «colleriche». `n5c-03`: «tutte le creature non fatate».
- `spells.it.json` (`pZc8ZwtsyWnxUUW0`): «una fata».

### «fatato» sostantivo o tratto (6f3d5e136)
- `backgrounds.it.json`: «dalle potenti fate», «il tratto fata».
- `equipment.it.json`: «della misteriosa fata» (inglese: *the mysterious fey's power*), «i tratti fata».
- `feats.it.json`: «una fata» (al posto di «un fatato», 3 testi), «il tratto fata», «delle fate», «tutte le fate», «la fata» (3 volte nel patto), «dalle fate», «con le fate ingannatrici», «con le fate che prediligono», «altre fate».
- `spells.it.json`: «il tratto fata», «in aggiunta a fata», «una fata burlona».

### Glossario
- `src/i18n/glossario-vietati.json`: regole `fata-accordo` (articolo o determinante maschile attaccato a «fata/fate», «tutti (le) fate», «malevoli fate», «fate» + pochi aggettivi maschili) e `fata-sostantivo` («tratto/tratti fatato», «i/dai/dei/ai/nei/sui fatati»). Restano fuori «lo/li fate» e «fate di tutto» (verbo) e «tratti fatati» (fattezze).
- `src/i18n/glossarioVietati.test.ts`: campioni vietati e ammessi per le due regole. Whitelist invariata.

## Lasciati come sono
- «Fatato» come lingua; i nomi approvati (Evoca Fata, Fata dei Denti, Fata dei Teschi, Conoscenza (Fate)…).
- Accordi che seguono un altro soggetto: osservatori «sono alti» (`n5c-04`), «essere lasciato in pace» (`backgrounds.it.json` riga 754), «fate del ghiaccio, sono sadici» (gli imbroglioni), «le fate più crudeli …, visti» (i nuckelavee).
- `heritageDescriptionsIt.ts`, Gnomo Toccato dalle Fate: «rendendoti davvero uno di loro» (il «tu» generico al maschile).

## Comandi eseguiti
- `glossarioVietati.test.ts` (`maxForks=2`) con le regole e prima delle correzioni: rosso, 24 testi segnalati, 23 veri e 1 falso positivo («tratti fatati» = fattezze), poi escluso dalla regola.
- Dopo le correzioni: 42/42 al primo commit, 43/43 al secondo.
- Scansione di tutti i `fata/fate` in `src/` (esclusi `pf2e`, `generated`, test): lette le frasi, poi ricerca mirata dei determinanti maschili e delle copie degli stessi paragrafi.

- `glossarioVietati`, `feyTerminology.it`, `caratteriSospetti`, `creatureDescriptionsShared` (`maxForks=2`): `creatureDescriptionsShared` rosso sulla copia in `n4c-03`; dopo la correzione 68/68.
- `test:guardie`: tutto verde in 430 s (principale 4582 e 30 saltati, audit 160, isolati 7).
- Cercate le frasi vecchie nei test, nelle fixture e in `scripts/`: compaiono solo nei campioni vietati del test del glossario.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): verde (`tsc -b`, ESLint, area, fixture QA, test cambiati).

## Checklist
1. Test rosso prima del fix: sì, la scansione del glossario segnalava i testi.
2. Stringhe in entrambe le lingue: n.a., cambiano solo testi italiani esistenti.
3. Nomi inglesi nell'interfaccia italiana: no, nessuno aggiunto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a. per il layout (stesso testo); schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato con `git diff --word-diff`.
11. Regola dal manuale: n.a., fa fede la riga «Fey» di `docs/GLOSSARIO-IT.md`.
12. Advisor: sì, prima delle modifiche (elenco da correggere e da lasciare, forma delle regole) e a fine lavoro.
13. Estensione ad altri oggetti: sì, i paragrafi copiati in più creature sono corretti tutti.
14. Test di tutta l'area: sì, cercate le frasi vecchie nei test e lanciati i quattro file dei testi toccati più `test:guardie`.
15. Tutte le strade dello stesso dato: sì, ogni testo sta in un solo campo `it`; cercate le copie.
16. Collisioni e doppioni: no, nessuna chiave cambiata.

## Test visti rossi prima del fix
`glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Lingua IT, 1440 e 375:
- descrizioni delle creature Domovoi, Kelpie, Korred, Grimstalker, Nereide, Brughadatch;
- il talento «Pact of the Fey Paths» (`bSalPlHitGbYvsZM`): «la fata ruba», «la fata revoca».

## Non verificato
Suite completa, audit completo degli effetti, build, resa dei testi nel browser. Le frasi che si riferiscono alle fate senza nominarle (come «sono stati visti») sono controllate solo nei paragrafi corretti e nelle loro copie.

## Lezione nuova
`docs/lezioni/testi-creature.md`: dopo una correzione di accordo nelle descrizioni lanciare `creatureDescriptionsShared.test.ts`.

## Seguito (visto e non corretto: non riguarda «fata»)
- `creatures-descriptions/n5b-01` (fate dei teschi): «un simile congrega» → «una simile congrega».
- `feats.it.json` (`dIIqejy4JAVuF0I8`): «a un potente magia fatata» → «a una potente magia fatata».
- `n3a-02` e `n5a-01`: «dei sanguinari baobhan sith» mentre il resto dice «una baobhan sith».
