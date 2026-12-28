# Fix: gmSession.test.ts rosso nella suite completa

**Esito**: corretto (solo test, nessun codice di produzione).

## Causa
`gmSession.ts:25` registra `onAuthStateChanged(auth, …)` all'import solo se `typeof window !== 'undefined'`.
`gmSession.test.ts` mocka `./firebase` (auth finto) ma NON `firebase/auth`. Con `isolate:false` un file precedente
dello stesso worker può lasciare `window` definito (molti test usano `vi.stubGlobal('window', …)`): al `import('./gmSession')`
del `beforeAll` il vero `onAuthStateChanged` riceve l'auth finto e lancia
`getModularInstance(...).onAuthStateChanged is not a function`. Da solo il file passa perché `window` non esiste ancora a quel punto.
I fratelli `gmSessionLeave/Removed.test.ts` mockavano già `firebase/auth`.

## Correzione
`src/services/gmSession.test.ts`: aggiunto `vi.mock('firebase/auth', () => ({ onAuthStateChanged: vi.fn(() => () => {}) }))`,
così il file è autosufficiente indipendentemente dal worker.

## Prova
- Repro deterministica: con `globalThis.window = { dispatchEvent() {} }` in testa al file, prima del fix → `TypeError … onAuthStateChanged is not a function` (10 test skipped); dopo il fix → 10/10 verdi. La riga di repro è stata tolta.
- Il file colpevole che lascia `window` non è unico (non una sola sorgente): il fix sta nel test che dipendeva dall'ordine.

## Verifiche
- `npx vitest run` (suite completa, dopo il merge di lavoro/fase3-chiusura): 516 file passati, 6077 test passati, 1 skipped, 165 s.
- Non verificato: `tsc -b`/lint su tutto il repo (toccato solo un file di test; lo copre `check:delegato`).
