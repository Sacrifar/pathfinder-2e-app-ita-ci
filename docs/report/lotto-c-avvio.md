# Lotto C3: peso dell'avvio (esito dell'analisi)

Base: `origin/main` 9645b0bd4. Esito: **nessun cambiamento al bundle**, solo strumenti di misura. I passi 2-4 richiedono un refactor troppo largo per un lavoro notturno senza supervisione; il passo 5 era già fatto.

## Numeri di partenza (`npm run build`, poi `npm run measure:dist`)

| Gruppo | Raw | Gzip |
|---|---|---|
| Chunk statici dell'ingresso (index, vendor, react-vendor, translations, pf2e-core, pf2e-classes) | 3,83 MB | 979 KB |
| `bootstrap` (caricato subito da `main.tsx` con `import()`) | 2,98 MB | n/d |
| Totale home | ~6,8 MB | ~2 MB |

Chunk grandi: `pf2e-core-data` 22,7 MB (solo dopo il gate dei dati), `pf2e-classes` 1,78 MB, `vendor` 803 KB (Firebase dentro), `bootstrap` 2,98 MB.

## Strumenti aggiunti (commit)

- `npm run measure:dist` (`scripts/measure-dist.mjs`): sola lettura su `dist/`; segue gli import statici dell'ingresso e stampa raw/gzip. **Limite**: non segue l'`import('./bootstrap')` dell'ingresso, quindi sottostima la home (ferma a 3,83 MB). Per il totale reale sommare `bootstrap` e i suoi import statici.
- `vite.analyze.config.ts`: stessa build, in cartella a parte (`ANALYZE_OUT`), scrive `ANALYZE_STATS` (moduli per chunk) e `*.graph.json` (grafo degli import dei moduli). Uso: `ANALYZE_OUT=<cartella> ANALYZE_STATS=<file.json> npx vite build --config vite.analyze.config.ts`. Non tocca `dist/`.

## Passo 3: `pf2e-classes` fuori dalla home. NON fattibile con un taglio piccolo

Prova (grafo dei moduli, cammino statico da `src/bootstrap.tsx` a `pf2e-loader.ts`): il motore delle regole entra nella chiusura statica attraverso più percorsi indipendenti, tutti sempre montati:

1. `App → GlobalDiceDisplay → spellText → pf2e-loader`
2. `App → useDiceRoller → optionalRollStore → situationalEffects → pf2e-loader`; e `useDiceRoller → gmSession → sessionGift → effectInstances → pf2e-loader`; e `useDiceRoller → thrownStrike → weaponRange → classMetadata → pf2e-loader`
3. `App → SessionQueue → gmSessionCharacter → data/index`
4. `App → StorageErrorNotice → characterExport → data/index`
5. `App → AuthContext → gmItemLibraryCloud → gmItemLibrary → customItems → data/index`

Togliendo in simulazione i primi 5 punti d'ingresso (GlobalDiceDisplay, SessionQueue, optionalRollStore, characterExport, gmSession) il loader resta comunque raggiunto da `useDiceRoller → thrownStrike → weaponRange`. Servirebbe spezzare `useDiceRoller` (il provider del tiro) e `AuthContext` e rendere lazy gran parte dell'interfaccia sempre montata. Cambiare solo `manualChunks` non basta: sposta i moduli ma non toglie la dipendenza statica. Prova fatta: isolando `safeStorage` in un chunk proprio l'ingresso scende da 3,83 MB a 990 KB, ma `bootstrap` ne importa comunque tutto, quindi la home scarica gli stessi byte; modifica scartata (nessun guadagno).

Proposta per un lotto dedicato: (a) `GlobalDiceDisplay` e `SessionQueue` dietro `lazy()` montati alla prima necessità; (b) spezzare in `useDiceRoller` la parte di stato dalla parte che usa regole (`optionalRollStore`, `thrownStrike`); (c) `AuthContext` senza import statici dei servizi cloud GM; (d) verificare con `src/gameDataModuleScan.test.ts` (isolato) e con `measure` che `bootstrap` non importi più `pf2e-core`/`pf2e-classes`.

## Passo 2: dizionario della lingua non attiva. Non fatto (rischio)

Nel grafo, `bootstrap` contiene `it.ts` (445 KB non minificati) ed `en.ts` (419 KB). Oltre a `useLanguage` altri 8 file di produzione li importano in modo sincrono per tutte e due le lingue (`rollLabel`, `gmEffectApply`, `monsterTextIt`, `printSheet`, `printStrikes`, `summonLocalization`, `GMMonsterStatBlock`, `StrikeEffectApply`) e `rollLabel` è raggiunto da `GlobalDiceDisplay`. Un registro sincrono con la sola lingua attiva li rompe (etichette nell'altra lingua, stampa, messaggi al GM) senza che i test lo vedano. Guadagno stimato: ~35 KB gzip. Conviene farlo dopo il passo 3, quando solo `useLanguage` resta nella chiusura di avvio.

## Passo 4: Firebase a richiesta. Non fatto (rischio)

`vendor` (803 KB minificati) è quasi tutto Firebase: `@firebase/firestore` 1,1 MB e `firebase` 245 KB non minificati. `services/firebase.ts` esporta `auth`/`db` sincroni; li usano 8 moduli (`gmSession`, `gmSessionNotesCloud`, `gmMonstersCloud`, `gmItemLibraryCloud`, `gmEncounterLibrary`, `firebaseSync`, `cloudSyncEngine`, `AuthContext`), tutti nella chiusura di avvio, con molti mock nei test. Rendere l'inizializzazione asincrona cambia la firma di ogni funzione cloud e tocca login, sincronizzazione e sessione GM: da fare in un lotto proprio, dopo aver tagliato gli import statici (passo 3).

## Passo 5: blob dei dati come JSON.parse. Già fatto

`scripts/generate-pf2e-data.mjs` genera già `export const data = JSON.parse("...")` (verificato su `src/data/generated/pf2e-data.generated.js`). Nessuna modifica.

## Verifiche

Solo strumenti (script Node e config di analisi, non usati dalla build): vedi sotto per i comandi eseguiti.

## Note

- Il comando del brief `git worktree add ../../.claude/worktrees/...` dalla radice crea la cartella fuori dal repo (`C:\.claude\worktrees\`): il worktree è stato rimosso e ricreato in `.claude/worktrees/lotto-c3-avvio`. Resta una cartella vuota `C:\.claude\worktrees` (e `C:\.claude`) da cancellare a mano; la rimozione è stata bloccata dal controllo di sicurezza.
- La giunzione `node_modules` del worktree punta a quella del checkout principale (stesso `package-lock.json` di `origin/main`).
