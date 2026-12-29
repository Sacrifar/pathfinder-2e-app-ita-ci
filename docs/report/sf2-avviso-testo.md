# SF2-avviso-testo: l'avviso di memoria piena nomina le categorie fallite

Branch `lavoro/sf2-avviso-testo` (da `lavoro/seguiti-finali-2`). Seguito delle revisioni B607/B608.

## Cosa fa
- Prima: l'avviso «solo chiavi custom» diceva sempre «oggetti, pacchetti o compagni personalizzati», anche quando falliva il bestiario GM, una coda cloud o la coda dei tiri.
- Ora: `describeFailedCustomKeys(chiavi, t)` ([storageFailureText.ts](../../src/utils/storageFailureText.ts)) ricava dalle chiavi fallite le categorie e compone «Non salvati in questo browser: bestiario GM e salvataggi cloud dei personaggi.» (en: «Not saved in this browser: GM bestiary and characters' cloud saves.»).
- Mappa chiave → categoria: oggetti, pacchetto, compagni personalizzati; bestiario / oggetti / incontri GM (le lapidi contano nella stessa categoria); `pf2e-pending-saves` (salvataggi cloud), `pf2e-pending-deletes` (cancellazioni cloud), `pf2e-session-roll-outbox` (tiri della sessione).
- Chiave sconosciuta: se è l'unica, testo generico «Alcune modifiche non sono salvate in questo browser.»; se si somma a chiavi note, si aggiunge «altri dati».
- Le chiavi nel modulo sono stringhe letterali (importare i moduli di storage porterebbe i dati dei mostri nel guscio dell'app); un test le confronta con le costanti originali (OUTBOX ora è esportata: vedi «Seguito»).
- Componente: [StorageErrorNotice.tsx](../../src/components/common/StorageErrorNotice.tsx), nuova prop `failedKeys` sulla vista (usa `customError.keys`). Solo la variante «custom»; il testo per i personaggi non cambia.
- i18n: `storageError.customUnsaved` (ora generico), `customUnsavedList`, `listAnd`, `cat.*` in en.ts e it.ts. Nessuna modifica a safeStorage.ts né ai moduli di storage.

## Prove
- Nuovo `storageFailureText.test.ts`: ingresso `[GM_MONSTERS_KEY, 'pf2e-pending-saves']` → testo che nomina «bestiario»/«salvataggi cloud dei personaggi» (it) e «GM bestiary»/«characters' cloud saves» (en); chiave sconosciuta → testo generico; nota + sconosciuta → «altri dati»; costanti dei moduli = chiavi della mappa; categorie senza doppioni; ogni categoria tradotta in en e it. Sul codice di partenza il test non poteva passare (il modulo non esisteva; il testo era fisso).
- `StorageErrorNotice.test.tsx` aggiornato: le prove con chiave `pf2e-custom-gear`/`pf2e-custom-pets` ora si aspettano «custom items»/«custom companions».
- `npx vitest run` dei due file: 23 test verdi. `npx tsc -b`: pulito. eslint sui file toccati: 0 errori (6 avvisi `react-refresh` preesistenti).

## Da ricontrollare nel browser
- Con localStorage pieno (o scrittura che fallisce) su una chiave GM (bestiario) e su una coda cloud: l'avviso espanso mostra i nomi giusti in italiano e in inglese, il testo non va a capo in modo strano a 375 px; compatto e «Espandi» invariati.
- Con fallimento della sola chiave sconosciuta: testo generico.

## Non verificato
- Nessuna prova nel browser; suite completa non lanciata (spetta al coordinatore).

## Seguito (branch `lavoro/sf2-avviso-seguito`)
- Testo: «Non salvati in questo browser: {list}.» non concordava al singolare («…: bestiario GM»). Ora it «Dati non salvati in questo browser: {list}.», en «Data not saved in this browser: {list}.» (chiave `storageError.customUnsavedList`; i test usano le chiavi del dizionario, nessun letterale da aggiornare).
- `OUTBOX` ora esportata da [gmSession.ts](../../src/services/gmSession.ts) (valore invariato). Usata in `storageFailureText.test.ts` e in `gmSessionStorageQuota.test.ts` (assegnata in `beforeAll` insieme agli altri import dinamici, perché il file fa `vi.resetModules`). Prova: con il valore cambiato in locale in `…-outbox-X` il test «i nomi delle chiavi nel modulo coincidono…» diventa rosso; valore ripristinato.
- `StorageErrorNotice.test.tsx`, test «con personaggi E chiavi custom»: aggiunto `not.toContain('custom items')` (l'avviso dei personaggi non deve usare la variante custom).
- Prove: i 3 file di test pertinenti, 34 test verdi.

## Lezioni
Nessuna lezione nuova. (Nota per chi scrive test: un import di costante dal modulo sbagliato non fa errore in vitest ma `undefined`; `tsc -b` lo coglie.)
