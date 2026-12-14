# SF2-strumenti: scansione delle scritture su localStorage fuori da safeSetItem

## Esito
Fatto. Test nuovo `src/utils/storageWritesScan.test.ts` (6 test, verdi). Branch `lavoro/sf2-scan-storage` (da `lavoro/seguiti-finali-2`).

## File e comportamento
- `src/utils/storageWritesScan.test.ts`: scansiona `src/**/*.ts(x)` (test e `.d.ts` esclusi; esclusi anche i dati e il codice legacy Foundry `src/data/{pf2e,custom-items,module,scripts,util}`, non compilato) e fallisce se trova una scrittura su storage non coperta da un elenco chiuso di eccezioni.
- Cosa riconosce (commenti ignorati): ogni `.setItem` (anche `storage.setItem`, `store?.setItem`, `window.localStorage.setItem`, `sessionStorage.setItem`), `['setItem']`, scrittura per indice o proprietà su `localStorage`/`sessionStorage`, destrutturazione `{ setItem } = localStorage`. Letture, `removeItem` e `safeSetItem` non scattano (3 test sul rilevatore).
- Ogni eccezione ha file, frammento di riga, **numero esatto di righe** (una scrittura in più nello stesso file fa fallire; un'eccezione obsoleta fa fallire), tipo e motivo. Tipo `DA-CORREGGERE` → motivo che inizia con «DA CORREGGERE Bnnn» (il numero lo assegna il coordinatore: non esiste ancora un bug nel registro per queste scritture). Chi corregge una scrittura toglie la riga e il test resta verde.
- Prova a mano: file sonda `src/utils/sondaStorageTmp.ts` con `window.localStorage.setItem(...)` → test rosso («scrittura fuori da safeSetItem e fuori dall'elenco»); sonda rimossa → verde.

## Elenco delle eccezioni
- **wrapper**: `utils/safeStorage.ts:52`.
- **gestione propria**: `utils/characterStorage.ts:225` (archivio personaggi: `setSaveError`, avviso, retry).
- **comodità** (try/catch che ignora l'errore, nessun dato perso): `DesktopCharacterLayout.tsx:149`, `SheetInitiativePanel.tsx:55,86`, `useLanguage.tsx:37,147` (lingua; il flusso di ricarica riscrive e attende gli errori custom), `services/creatureSearch.ts:282`, `gmCombatStrip.ts:50`, `gmFollowTurn.ts:60`, `gmMobileView.ts:57`, `gmRollsLog.ts:101`, `gmStatSections.ts:53`, `gmTrackerColumns.ts:45`, `sidebarCollapse.ts:81`, `monsterConditionRolls.ts:152` (sessionStorage), `services/gmEncounterLibrary.ts:32`, `gmSessionCharacterParty.ts:46,87`.

## Scritture critiche NON passanti dal wrapper (DA CORREGGERE Bnnn, in eccezione, non corrette qui)
| file:riga | cosa | rischio |
|---|---|---|
| `src/utils/characterStorage.ts:98` | coda cancellazioni cloud in sospeso | quota piena: solo `console.error`, nessun avviso; una cancellazione persa fa «risorgere» il personaggio dal cloud |
| `src/utils/characterStorage.ts:128` | coda salvataggi cloud in sospeso | idem: un PG modificato offline non viene più caricato |
| `src/utils/gmMonsterStorage.ts:104` | bestiario GM | ritorna `false` e i pannelli mostrano un errore locale, ma niente avviso comune né retry; `GMMonstersPage.tsx:155` chiama `saveGMMonsters` senza controllare l'esito: perdita silenziosa |
| `src/utils/gmItemLibrary.ts:63` | libreria oggetti GM | `false` + errore locale del chiamante, niente avviso comune né retry |
| `src/utils/gmEncounterLibrary.ts:144` | libreria incontri GM | idem |
| `src/utils/gmMonsterSync.ts:139`, `gmItemLibrarySync.ts:121`, `gmEncounterLibrarySync.ts:124` | lapidi (cancellazioni da propagare al cloud) | `false` ignorato dal sync: una lapide persa fa risorgere l'elemento |
| `src/services/gmSession.ts:28` | `activateSession` (sessione attiva) | senza try/catch: su quota piena lancia dopo aver creato/unito la sessione |
| `src/services/gmSession.ts:43,55,61` | `pf2e-last-session-code` | senza try/catch: lancia PRIMA di `activateSession`, l'ingresso fallisce |
| `src/services/gmSession.ts:742,764` | coda tiri (OUTBOX) | `shareSessionRoll` lancia e il tiro non viene accodato; la rimozione dopo l'invio lancia nel `then` (tiro rispedito) |
| `src/services/gmSession.ts:801` | membro locale `pf2e-session-member` | lancia prima dell'`updateDoc`: la scheda non arriva al GM |
| `src/utils/sessionMemberStorage.ts:9,14` | `joinWithSessionMember` | lancia prima di `join()` o nel ripristino (nasconde l'errore originale) |
| `src/utils/turnEffects.ts:144` | `claimTurnMark` (da `useTurnEffects`) | lancia dentro l'effetto del turno; il segno non resta, l'effetto può ripetersi |
| `src/utils/googleDriveSync.ts:154` | token Google Drive | rischio basso: lancia nella callback OAuth (token ri-ottenibile) |

Nota: le chiavi custom (`customGear`, `customPets`, `customPack`) usano già `safeSetItem`; nessuna scrittura dei personaggi (`CHARACTERS_STORAGE_KEY`) è fuori dal proprio meccanismo.

## Comandi eseguiti
- `npm install` ok. `npx vitest run src/utils/storageWritesScan.test.ts`: 6/6 verdi sull'albero attuale; con la sonda: 1 rosso (atteso), sonda rimossa.
- `npx tsc -b`, `npx eslint`, `npm run check:delegato`: vedi sotto (aggiornato a fine compito).

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Niente (solo test).

## Non verificato
- Il rilevatore è basato su regex per riga (commenti tolti con regex): un `setItem` spezzato su due righe (`.\nsetItem(`) o un alias per riferimento (`const w = storage.setItem; w(...)` è comunque preso da `.setItem`) non sono coperti al 100%; `removeItem` e `clear` non sono controllati (fuori dal compito).
- Non ho verificato uno per uno i chiamanti delle librerie GM oltre quelli elencati.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: simmetrico per `removeItem`/`clear` su chiavi critiche (`pf2e-characters`, custom) → stesso test con elenco chiuso, se un bug di cancellazione silenziosa compare.
