# Report: errore di salvataggio personaggi (localStorage)

## Esito
Chiuso. Il salvataggio locale non fallisce più in silenzio: l'errore è tipizzato e un avviso persistente resta finché un salvataggio non riesce di nuovo.

## Stato prima
`writeToStorage()` in `src/utils/characterStorage.ts` faceva già try/catch con solo `console.error`, tenendo cache e flag `dirty`. Nessuno lo segnalava all'utente.

## File e comportamento
- `src/utils/characterStorage.ts`: tipi `StorageSaveError` (`reason: 'quota' | 'unavailable'`) e `SaveResult`; `flushCharacterStorage()` e `saveCharacters()` (con `immediate`) restituiscono `SaveResult`, non lanciano; store `getStorageSaveError()` / `subscribeStorageSaveError()` con riferimento stabile; l'errore si azzera al primo write riuscito, su evento `storage` da altra scheda, su `clearLocalCharacters`. Stato in memoria e flag dirty restano: il tentativo successivo riscrive tutto. Immutabilità e comportamento a successo invariati.
- `src/components/common/StorageErrorNotice.tsx` (+ vista pura `StorageErrorNoticeView`), montato in `App.tsx` accanto a `PwaUpdateNotice` (vale per scheda e pagine con layout). Testo: modifiche NON salvate; azioni "Esporta i personaggi (JSON)" (usa `exportCharacterAsJSON` su ogni personaggio in memoria) e "Riprova a salvare".
- `src/styles/storage-error-notice.css` (nuovo, importato dal componente; stesso schema di `pwa-update-notice.css`, angolo in basso a sinistra, z-index 100001).
- `src/i18n/en.ts`, `it.ts`: 6 chiavi `storageError.*`.
- Test: `src/utils/characterStorage.saveError.test.ts` (5), `src/components/common/StorageErrorNotice.test.tsx` (3). Tutti verdi, stub ripristinati in afterEach.

Regola implementata: nessuna regola di gioco coinvolta.

## Comandi eseguiti
- `npx vitest run src/utils/characterStorage src/components/common/StorageErrorNotice.test.tsx`: 22/22 verdi (dopo aver mockato `characterExport` nel test del componente, per evitare l'import del dataset: timeout di 20 s).
- `npx tsc -b`: 0 errori.
- `npm run check:delegato -- --base origin/lavoro/affidabilita`: tutti OK tranne misure CSS (risolto da questa sezione).

## Correttivo dopo revisione
- `hasStorageSaveError()` esportato da `characterStorage.ts`.
- (1) Niente reload con errore attivo: `pwaUpdates.ts` (reload annullato, guard azzerato, retry possibile), `useLanguage.tsx` (cambio a «it»: cambia lingua senza reload), `ShareLinkImport.tsx` («replace»/save: dopo `upsertCharacter` immediate controlla `hasStorageSaveError()`, mostra l'errore `save` e non naviga; il try/catch morto resta come rete). Test: `pwaUpdates.test.ts` (+1), `useLanguage.saveError.test.ts` (2). ShareLinkImport senza test (nessun DOM nel progetto).
- (2) `beforeunload` con errore dopo il flush: `preventDefault()` + `returnValue=''`. Test in `characterStorage.saveError.test.ts`.
- (3) evento `storage` con errore attivo: cache, dirty ed errore restano. Test (anche il caso senza errore, invariato).
- (4) `StorageErrorNotice`: download scaglionati di 300 ms (`EXPORT_STAGGER_MS`); `characterExport.ts`: `revokeObjectURL` differito di 10 s (formato invariato). Test dello scaglionamento.
- (5) CSS: sotto 56rem l'avviso va in alto (`top`), `PwaUpdateNotice` resta in basso: non si sovrappongono.
- (7) Il test «compare/sparisce» ora esegue il componente reale (`useSyncExternalStore` sostituito da lettura diretta dello store, perché jsdom/testing-library non ci sono) e verifica HTML vuoto, avviso, di nuovo vuoto.
- Punto 6 (logout con errore) resta seguito: `clearLocalCharacters` azzera l'errore e cancella l'archivio, quindi con modifiche non salvate il logout le perde; serve una conferma/export prima del logout quando `hasStorageSaveError()`.

## Misure CSS
(aggiornamento: ora con media query `max-width: 56rem` che sposta `.storage-error-notice` in alto con `max-height: calc(100vh - 2rem)` e scroll; letto di nuovo CSS-MAPPA, regola nello stesso file proprio; non misurato, nessun browser)
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `storage-error-notice.css` (file nuovo con prefisso proprio `.storage-error-notice`, nessuna classe globale esistente toccata, nessun `!important`).
- Elementi toccati: `.storage-error-notice` (e `__actions`, `button`), `position: fixed` in basso a sinistra, visibile solo in caso di errore.
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .storage-error-notice | non misurato: nessun browser (non esisteva) | non misurato: nessun browser (max 28rem) | non misurato: nessun browser (non esisteva) | non misurato: nessun browser (100vw - 2rem) |

## Da ricontrollare nel browser
- Qualsiasi pagina (es. `/sheet/<id>`, `/characters`): in console `localStorage.setItem = () => { throw new DOMException('x','QuotaExceededError') }`, poi modifica un valore della scheda. Atteso: dopo ~0,4 s compare in basso a sinistra il riquadro rosso «Le modifiche NON sono salvate», non sparisce. A 1440 e 375 px: non copre in modo bloccante i controlli, pulsanti raggiungibili, nessuno scroll orizzontale; non si sovrappone male a `PwaUpdateNotice` (a destra).
- «Esporta i personaggi (JSON)»: scarica un file per personaggio (il browser può chiedere il permesso per download multipli).
- Ripristina (`delete localStorage.setItem` o ricarica senza stub) e premi «Riprova a salvare»: il riquadro sparisce.
- Z-index sopra modali/dadi: verificare che il riquadro resti visibile.

## Non verificato
- Nessun browser/dev server. Il test del componente non monta React in DOM (ambiente node): verifica vista statica e store, non la ri-render reattiva di `useSyncExternalStore`.
- Errore di scrittura dalle altre scritture non-personaggio: vedi sotto (non toccate).

## Seguito: altre scritture localStorage (non toccate)
Comportamento attuale all'errore, ricavato dal codice di `characterStorage.ts` e da grep:
- `pf2e-pending-deletes` / `pf2e-pending-saves` (`characterStorage.ts`): try/catch con solo `console.error`. Perdita = riprova cloud persa.
- Elenco da grep (non letto riga per riga il comportamento dentro ogni try, indicato dal sito di chiamata; il grep può essere incompleto per timeout):
  - Senza try/catch visibile sulla riga (possono lanciare): `useLanguage.tsx:27` (lingua; verificare il try attorno), `gmSession.ts:28,43,55,61,742,764,801` (sessione GM, outbox tiri), `gmSessionCharacterParty.ts:87`, `DesktopCharacterLayout.tsx:149` (try presente), `customPets.ts:63`, `customPack.ts:82`, `customGear.ts:47`, `gmEncounterLibrary.ts:144`, `gmMonsterStorage.ts:104`, `gmItemLibrary.ts:63`, `sessionMemberStorage.ts:9`, `googleDriveSync.ts:154`.
  - Con try/catch che inghiotte in silenzio: `gmEncounterLibrary.ts:32`, `gmSessionCharacterParty.ts:46`, `SheetInitiativePanel.tsx:55,86`, tombstones (`gmMonsterSync.ts:139`, `gmItemLibrarySync.ts:121`, `gmEncounterLibrarySync.ts:124`, ritornano `false`), `characterStorage.ts` pending-saves/deletes (solo `console.error`).
  - Proposta: helper unico `safeSetItem` che alimenti lo stesso store di avviso; priorità a custom gear/pack/pets (dati dell'utente).

## Lezioni / candidati
- Candidato strumento: `localStorage.setItem` sparsi nel codice senza passare da un wrapper unico → un test/lint (no-restricted-syntax o grep in check:delegato) che elenca le scritture dirette fuori dai wrapper.
