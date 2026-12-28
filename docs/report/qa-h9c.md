# QA H9c: boundary per tab sul layout mobile; spazio sotto la home (#197, 354ea97c4)

Branch `claude/qa-h9c` da `origin/lavoro/migliorie-6`. Nessun codice cambiato. Build di 354ea97c4, servita da un server statico che imita `firebase.json`; Chromium headless Playwright a 1440x900 e 375x812 (touch), italiano, personaggio Q01 nel localStorage, nessun login. Chunk mancante: copia di `dist` con `ActionsPanel-*.js` e `FighterModal-*.js` rinominati (il server risponde `index.html`). Righe 1 e 4 con service worker bloccato; righe 2 e 3 con service worker attivo e una copia con `sw.js` modificato per avere «Nuova versione disponibile» (cache SW e HTTP svuotate a mano prima di aprire la tab).

| # | Riga | Desktop 1440 | Mobile 375 | Esito |
|---|---|---|---|---|
| 1 | Tab Azioni senza chunk (>20 s): solo il riquadro locale; barra tab e nome visibili; altre tab cliccabili; swipe | – | OK | OK |
| 2 | Home con uno e con due avvisi: Custom Pack e pulsante lingua raggiungibili e non coperti | – | OK | OK |
| 3 | Home a 1440: non si sposta con un avviso; pulsante lingua dov'era | OK | – | OK |
| 4 | (facoltativa) Modale di classe con chunk mancante | – | OK (nota) | OK |

## Dettagli

**1.** Dopo 22 s sulla tab Difesa apro Azioni: compare il riquadro `.chunk-fallback` «Questa parte non si è caricata. Ricarica» dentro `.mobile-sheet-content` (x 12, y 124, 351×108); la barra delle tab (y 55-112, 9 tab) e il nome «Arsenale QA» restano visibili; nessuna schermata «Qualcosa è andato storto»; l'avviso dei contenuti mancanti è presente. Le altre 5 tab provate (Difesa, Attacco, Equipaggiamento, Abilità, Talenti) si aprono e mostrano il loro contenuto, senza riquadro. **Swipe** (touch CDP): da Azioni verso sinistra passa a Iniziativa (tab successiva), verso destra torna ad Azioni; nessun riquadro sulla tab nuova. «Ricarica» dal riquadro: la pagina si ricarica e il personaggio resta (1). Nessun overflow orizzontale (375/375).

**2.** Home a 375 px, scorsa fino in fondo, misure con `getBoundingClientRect`:
- un avviso (stack: top 623): `padding-bottom` 205 px (variabile scritta in px dal ResizeObserver, = 173 + 16 + 16); «Custom Pack» bottom 533 < 623; pulsante lingua (ora `position: static`, nel flusso) 557-607 < 623: **nessuno dei due coperto**;
- due avvisi (stack: top 479, alto 317): `padding-bottom` 349 px; «Custom Pack» bottom 389 < 479, lingua 413-463 < 479: **non coperti**; scroll totale 1009 px, nessun overflow orizzontale.

**3.** A 1440 px la home, misurata con e senza avviso dopo un ricaricamento della pagina: «Custom Pack» identico (x 624-816, y 580-646) e pulsante lingua identico (x 661-779, y 826-876, `position: fixed`); `padding-bottom` 32 px in entrambi i casi (le regole di spazio valgono solo sotto i 1024 px); l'avviso a x 1008-1424 non tocca il pulsante lingua. Nota di metodo: la prima misura, fatta dopo una navigazione client-side verso `/`, dava il «Custom Pack» in altra posizione (x 861); è una differenza fra navigazione client-side e pagina caricata da zero, non dell'avviso (con il ricaricamento prima e dopo l'avviso le posizioni sono uguali).

**4.** Layout mobile, tab Creazione, pulsante «Privilegi e scelte di classe» con `FighterModal` mancante: **solo l'avviso** (343×136 in basso), nessun riquadro locale (la scheda `.chunk-fallback` non compare perché il modale è `silent`), nessuna schermata «Qualcosa è andato storto», la scheda resta (9 tab, nome visibile, tab attiva Creazione). Nota: il brief diceva «mostra il riquadro»; il comportamento è quello del lotto («solo l'avviso»).

## Fuori elenco
- Il pulsante «Meccaniche di classe» citato nei passi è in realtà il pulsante «Privilegi e scelte di classe» della tab Creazione mobile (il titolo «Meccaniche di classe» sta sull'intestazione solo a 1440).
- Misurazioni a 375 px con altezza avvisi come nel QA H9b (173 e 136 px).
- Non provato: `SessionQueueGate` e `CombatantConditions` (segnalati dal lotto come da seguire).

## Pulizia
Build di prova, copie di `dist`, profili e server rimossi.
