# QA H9: file vecchi dopo un deploy (#193, f027a190d)

Branch `claude/qa-h9` da `origin/lavoro/migliorie-6`. Nessun codice cambiato.

Setup: build A = 78338a5c6 (worktree temporaneo, `npm ci` proprio, `npm run build`); build B = f027a190d. Servite sulla STESSA porta (5190) da un server statico (`spa-server.mjs`, nello scratchpad) che imita `firebase.json`: file esistente → file; altrimenti `index.html` con 200 (rewrite `**`), cache `no-cache` per `sw.js`/manifest e `immutable` per `/assets/**`. Chromium headless Playwright, profilo nuovo per riga, 1440x900 e 375x812 (touch), italiano, personaggio di fixture Q01 nel localStorage, nessun login. Il service worker si è installato e controllava la pagina in tutte le prove (2 cache).

Nota sui dati di prova: tra A e B **tutti i chunk JS delle pagine hanno hash diverso, ma i 13 `*.it-*.js` hanno lo stesso nome** (le traduzioni non sono cambiate). Quindi A→B non rompe da sola le traduzioni; il caso «chunk sparito» l'ho provato in due modi: svuotando cache del service worker e cache HTTP prima di aprire una parte lazy (riga 2) e togliendo a mano i `*.it-*.js` da B (riga 4).

| # | Riga | Desktop 1440 | Mobile 375 | Esito |
|---|---|---|---|---|
| 1 | A installata e aperta sulla scheda → fermo A, avvio B → ricarico la pagina | OK | OK | OK |
| 2 | Scheda aperta da >20 s, poi un chunk lazy non si trova | OK | OK | OK (con nota) |
| 3 | Offline su B già installata | OK | OK | OK |
| 4 | Chunk `*.it` rotto anche in B | OK | OK | OK (con nota) |

## Dettagli

**1.** Dopo il reload: 1 sola navigazione (il reload stesso), nessun errore in console, app in italiano, personaggio aperto. Compare l'avviso già esistente «Nuova versione disponibile… Ricarica» (`PwaUpdateNotice`): il service worker A serve la shell dal precache e il nuovo è in attesa; nessun «Failed to fetch dynamically imported module». Nessuna ricarica automatica di H9 (non serviva: i chunk di A erano nel precache).

**2.** Con A aperta, B servita, 22 s dopo l'apertura, svuotate cache del service worker e HTTP, navigazione client-side verso `/browse` (chunk `BrowsePage-DBBxMMZM.js` della build A): il server risponde `index.html` → console «Failed to load module script … MIME type of "text/html"» / «Failed to fetch dynamically imported module». **Nessuna ricarica automatica** (navigazioni: solo la mia), sessionStorage senza segno. Compare la schermata di errore «Qualcosa è andato storto … Ricarica la pagina per continuare» con il pulsante «Ricarica». Cliccandolo la pagina si ricarica e **il personaggio è ancora nel localStorage** (1 personaggio, stesso id). A 375 px identico, nessun overflow orizzontale (375/375).

**3.** B installata (online), poi server fermato e DevTools offline: la scheda `/sheet/<id>` si apre in italiano dal precache, e anche la home. Nessun avviso di H9, nessun ricaricamento a ciclo. In console solo «Failed to load resource: net::ERR_FAILED» (richieste di rete esterne, atteso offline).

**4.** Con tutti i `*.it-*.js` tolti da B, pagina nuova (profilo vuoto): console «Failed to load module script … text/html» e «Italian translations failed to load … feats.it-BRSZjv3d.js» a 2,5 s; **una sola ricarica automatica** (segno `pf2e-chunk-reload` in sessionStorage), dopo la quale l'errore si ripresenta e compare l'avviso «Alcuni contenuti non si sono caricati perché l'app è stata aggiornata. Ricarica per vederli tutti (i personaggi salvati restano).» con «Ricarica». Dopo 25 s e dopo un mio ricaricamento manuale (entro 30 s dal segno) nessun altro ricaricamento automatico: solo l'avviso. Totale 3-4 navigazioni, nessun ciclo. A 375 px identico.

## Note
- **Bassa (riga 2):** quando a fallire è una pagina lazy, compare la schermata dell'ErrorBoundary («Qualcosa è andato storto» + «Ricarica») e non l'avviso `ChunkRecoveryNotice` (`data-testid=chunk-recovery-notice`, assente: 0 elementi): l'ErrorBoundary di primo livello sostituisce l'albero. L'utente ha comunque «Ricarica»; il testo generico non dice che l'app è stata aggiornata. Probabilmente accettabile.
- **Bassa (riga 4, mobile):** a 375 px l'avviso in basso copre in parte l'ultimo pulsante della home («Custom Pack»); come l'avviso di aggiornamento esistente, sparisce con «Ricarica». Nessun controllo essenziale coperto.
- **Osservazione (riga 2):** dopo «Ricarica» la pagina nuova mostra di nuovo «Nuova versione disponibile…» (avviso del service worker A/B), perché avevo svuotato le cache a mano; non è un ciclo (1 sola ricarica, avviso statico).
- Non provato: cambio lingua a inglese e poi italiano nella scheda vecchia con hash delle traduzioni cambiato (le traduzioni hanno stesso hash in A e B); coperto in parte dalla riga 4 (traduzioni mancanti). `firebase.json` (opzione b): non toccato e non provato qui.

## Pulizia
Worktree di prova A (con il suo `node_modules`), copie di `dist`, profili e server fermati e rimossi; nessun processo node chiuso in blocco (il server era un figlio dello script di prova).
