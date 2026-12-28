# SF2 basse I, chiusura: mutazioni sui test di d0cb34812

## Esito
Fatto. Branch `lavoro/sf2-basse-i2` (da `d0cb34812`, punta di `lavoro/sf2-basse-i`). Le tre mutazioni hanno reso rossi i test; nella mutazione 2 il livello preselezionato non era misurato: test aggiunto. Codice di produzione identico a `d0cb34812` (`git diff` vuoto su `SpellsPanel.tsx`, `sourceNameLabel.ts`, `CharacterSheetPage.tsx`).

## File e comportamento
Nessuna modifica al codice di produzione. Cambia solo `src/pages/CharacterSheetPage.featPreselect.dom.test.tsx`: stub `open-slot-nolevel` (apre uno slot senza livello) e un test nuovo che osserva `titleLevel`.

## Mutazioni (ognuna applicata, provata, ripristinata)
| # | Punto | Mutazione temporanea | Test | Esito |
|---|---|---|---|---|
| 3 | `SpellsPanel.tsx:219` | lo storage dei ranghi si rilegge a ogni render (via `useMemo`) | `SpellsPanel.rankCollapse.dom.test.tsx` | ROSSO: «lo storage dei ranghi non viene riletto a ogni render» (2 letture invece di 0) e «al primo mount… una sola volta» (2 invece di 1). Il test misura. |
| 1 | `sourceNameLabel.ts` | `getStoredLanguage` torna a `resolveInitialLanguage()` | `sourceNameLabel.test.ts` | ROSSO: 2 test («senza preferenza…» atteso `en`, trovato `it`; «preferenza non valida o storage non disponibile»). |
| 2a | `CharacterSheetPage.tsx` `handleOpenSelection` | tolti entrambi i reset (`setPreSelectedFeatId(null)` e `…Level(null)`) | `featPreselect.dom.test.tsx` | ROSSO: «lo slot riparte da zero» (`'acute-vision'` invece di `null`). |
| 2b | idem | tolto solo `setPreSelectedFeatLevel(null)` | stesso file, test di `d0cb34812` | **VERDE: lacuna**: il livello non arriva al `FeatBrowser` se non come `titleLevel`, e con uno slot dotato di livello (`selectionLevel`) vince `selectionLevel`, quindi il test esistente (slot `('classFeat', 2, 1)`) non lo vede. |
| 2b | idem | stessa mutazione, dopo la correzione del test | stesso file + test nuovo | ROSSO: «il livello della voce cliccata (titleLevel) non segue l'utente a uno slot senza livello» (atteso `null`, trovato `4`). |

Correzione: aggiunto il test «il livello della voce cliccata (`titleLevel`) non segue l'utente a uno slot senza livello»: `open-feat` (livello 4 → `titleLevel` 4), poi apertura di uno slot senza livello → `preSelectedFeatId` e `titleLevel` `null`. Commento del test precedente aggiornato (diceva che il livello non è osservabile: lo è, con uno slot senza livello).

## Comandi eseguiti
- Tre mutazioni sopra, ognuna con `npx vitest run <file>`; ripristino verificato con `git diff`/`git status` (solo il file di test modificato).
- `npx vitest run CharacterSheetPage.featPreselect.dom.test.tsx sourceNameLabel.test.ts SpellsPanel.rankCollapse.dom.test.tsx`: 24 verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 5 file del diff: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "…"`: VERDE (area, residui, i18n, `tsc -b` 0 errori, eslint 0 problemi su 5 file).
- `npm install` non rieseguito (stesso worktree, stesse dipendenze, `node_modules` già presente).

## Da ricontrollare nel browser
Niente di nuovo: nessun cambio di codice di produzione. Eventuale controllo manuale dei punti di `d0cb34812`: scheda → Talenti, apro un talento già scelto, poi uno slot vuoto di un altro livello senza scegliere: il titolo del selettore porta il livello dello slot, non quello del talento.

## Non verificato
Suite completa; nessun browser.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: un test «sentinella» (valore atteso che cambia se si toglie un setState) non è riconoscibile a occhio: lo schema ripetuto è «test verde per sempre» (come la spia su `Storage.prototype` in happy-dom). Un controllo che lo vedrebbe è un piccolo script di mutazione per i test dom con spie (rimuove una riga nota e verifica il rosso), da lanciare a mano sui test con `vi.spyOn(Storage…)` o equivalenti.
