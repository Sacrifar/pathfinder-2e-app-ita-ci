# Test instabile: `BrowsePage.backgroundDescription.test.ts`

## Esito
Fatto. Branch `claude/fix-test-instabile-background`, base `origin/lavoro/migliorie-6` (70cdacbf2).

**Il dato mancante è `rawDescriptionIt`, non `rawDescription`** (log CI dei run 49021890513 e 49006532051: `AssertionError: it: … (undefined and string)`; l'inglese passa).

**Causa.** Un file con `vi.resetModules()` ricarica `data/i18n` con le mappe italiane vuote; l'import di `data/index.ts` (diretto o tramite un componente) chiama subito `getBackgrounds()`, e la cache della copia nuova del loader resta solo inglese. Con `isolate: false` quella copia resta nel worker per i file dopo: la successiva `loadContentTranslations()` non rifà le cache.

Sonda sui 14 file della suite principale con `vi.resetModules()` (cache italiane delle 7 categorie dopo ciascuno): 4 la lasciavano in inglese: `AllyOffersSection`, `SituationalOnlyIfText`, `SituationalPanelUnits`, `firebaseSync.twoDevices`. In CI il file che precedeva il rosso era verosimilmente `AllyOffersSection` (presente prima del test nei due run controllati).

**Fix (scelta consigliata dall'advisor).** In `src/data/i18n/index.ts` le mappe `contentTranslationFiles` stanno su `globalThis[Symbol.for(...)]`, come già i dati di gioco (`gameDataStore.ts`) e i dizionari. Corregge la classe di difetto e non i singoli file: nessuno dei quattro è cambiato, e nemmeno il test dei background. `loaded`/`loadPromise` restano di modulo. In produzione non cambia nulla (un solo modulo; in dev l'HMR riempie le stesse mappe).

## File e comportamento
- `src/data/i18n/index.ts`: mappe delle traduzioni condivise tra le copie del modulo.
- `src/data/i18n/index.test.ts` (config isolata): nuovo caso «loader rivalutato costruisce la cache in italiano».

## Comandi eseguiti (con risultato)
Riproduzione (rosso prima del fix, verde dopo, anche con `--no-cache`):

```
npx vitest run src/components/desktop/AllyOffersSection.test.tsx src/pages/BrowsePage.backgroundDescription.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --sequence.shuffle=false
```

- Prima: 1 rosso (`it: … undefined and string`, riga 29), 8 verdi. Dopo: 9/9, con `AllyOffersSection` eseguito per primo.
- `npx vitest run --config vitest.isolated.config.ts src/data/i18n/index.test.ts`: 2/2.
- Le quattro coppie «file che sporcava + sonda temporanea»: verdi dopo il fix (sonda poi cancellata).
- `loadSites`, `contentNameByBase`, `embedResolver`, `effectNamesIt`, `useLanguage.activeLanguage`, `useLanguage.saveError`, `testResetModulesScan`, `gradiAel.registrazione`, `backgroundDescription`: 62/62.
- Gli altri nove file della suite principale con `vi.resetModules()` (`ChunkBoundary`, `ChunkRecoveryNotice`, `CustomPetEditorLabels`, `firebase`, i tre `characterStorage*`, `moduleInitOrder`, `summonTexts.caricamento`), dopo il fix: 81/81.
- File di audit con `vi.resetModules()` (`testoIt`, `testoItEn`, `testoItLib`, `backgroundHeritageSuite`): letti, non eseguiti; tutti ricaricano le traduzioni dopo il reset, nessuno conta sulle mappe vuote. Aggiornato il commento in `src/audit/setup.ts`.
- `npx eslint` sui due file e `npx tsc -b`: puliti.
- test:guardie: non eseguito (richiesta del coordinatore: la CI la lancia lui). Nessuna suite completa, nessun `check:delegato`.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a. (nessun testo nuovo).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a. (nessuna modifica visibile).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, quelli elencati sopra, compresi tutti i 14 file della suite principale con `vi.resetModules()`; audit e resto in CI.
15. Tutte le strade dello stesso dato: sì. Lettori delle mappe: `translations.ts` (indice ricostruito sulla versione, `null` in una copia nuova), `prerequisitePhrasesIt.ts`; i test che le riempiono a mano (`contentNameByBase`, `embedResolver`) ripristinano.
16. Collisioni e doppioni: sì, chiave `Symbol.for('pf2e-app.contentTranslations')` nuova.

Altri lettori controllati: `translations.ts`, `prerequisitePhrasesIt.ts`, `useLanguage.tsx` (usa solo `areContentTranslationsLoaded`, invariato).

## Test visti rossi prima del fix
`src/data/i18n/index.test.ts › a re-evaluated loader copy (vi.resetModules) builds its cache in Italian without reloading the translations` (`expected undefined to be 'Acrobata'`).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Nulla.

## Non verificato
- Suite completa, `test:guardie`, audit e build: in CI.
- Il file che precedeva il rosso in CI non è certo: i log non dicono quale worker ha eseguito cosa. Il fix copre comunque tutti e quattro.

## Advisor
Due consultazioni. La prima ha spostato il fix dai quattro test sporcatori alle mappe di `data/i18n` e ha chiesto il test deterministico; la seconda ha fatto provare anche gli altri nove file con reset, leggere quelli di audit e completare il report.

## Candidato strumento
La suite dipende da cache «cotte» al primo accesso, e `vi.resetModules()` ne crea copie nuove: il prossimo stato di modulo non condiviso può sporcare allo stesso modo → a fine di un file con `vi.resetModules()`, un controllo (sonda nel setup o script) che le cache del loader rimaste siano italiane.
