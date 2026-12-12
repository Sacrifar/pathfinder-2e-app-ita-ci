# QA H9b: avviso e ripiego locale per i chunk mancanti; avvisi impilati (#195, 773269f66)

Branch `claude/qa-h9b` da `origin/lavoro/migliorie-6`. Nessun codice cambiato. Build di 773269f66 (`npm run build`), servita da un server statico che imita `firebase.json` (file esistente → file, altrimenti `index.html` 200), Chromium headless Playwright 1440x900 e 375x812 (touch), italiano, personaggio Q01 nel localStorage, nessun login.
Chunk «irraggiungibile»: in una copia di `dist` ho rinominato `ActionsPanel-*.js` (lazy della tab Azioni) e `RestModal-*.js`; il server risponde `index.html` (come dopo un deploy). Riga 1 con service worker bloccato (così le cache non servono il chunk), riga 2 con service worker attivo: copia di `sw.js` con un commento in più per avere «Nuova versione disponibile», cache SW e HTTP svuotate a mano prima di aprire la tab.

| # | Riga | Desktop 1440 | Mobile 375 | Esito |
|---|---|---|---|---|
| 1 | Scheda >20 s, tab con chunk mancante: riquadro «Questa parte non si è caricata — Ricarica», resto visibile, niente «Qualcosa è andato storto»; Ricarica; altra tab | OK | **KO** | desktop OK, mobile difetto |
| 2a | Due avvisi insieme impilati, non sovrapposti | OK | OK | OK |
| 2b | Home a 375 px con avvisi: ultimo pulsante raggiungibile | – | **un avviso OK; due avvisi KO** | difetto con due avvisi |
| 3 | A 1440 un avviso da solo: stessa posizione e larghezza di prima | OK | – | OK |

## Dettagli

**1 desktop.** Dopo 22 s sulla tab Difesa, apro Azioni: il chunk non si carica. Compare il riquadro `.chunk-fallback` «Questa parte non si è caricata. Ricarica» (x 492, y 622, 932×88) e l'avviso in basso a destra; le 9 tab e il nome del personaggio restano visibili; **nessuna** schermata «Qualcosa è andato storto»; nessuna ricarica automatica. Passando a Difesa il riquadro sparisce e torna il contenuto (l'avviso resta). Dal riquadro «Ricarica»: 1 navigazione, il personaggio è ancora nel localStorage (1 personaggio, stesso id).

**1 mobile (difetto, media).** Stessa prova a 375 px: il riquadro compare ma **al posto dell'intera scheda** (riquadro a x 0, y 0, 375×88; le tab mobili sono 0, il nome non c'è): il resto della scheda NON resta visibile e non si può passare a un'altra tab; resta solo «Ricarica» (che funziona) e l'avviso. Il boundary locale non copre il contenuto delle tab nel layout mobile (probabilmente quello della rotta, `resetKey` = pathname, prende l'errore). Screenshot: `h9b-r1-fallback-m.png` (nello scratchpad, non nel repo).

**2a.** Desktop: «Nuova versione disponibile» (x 1008, y 608, 416×153, fondo 761) e l'avviso dei chunk (y 769, 416×115, fondo 884): distanza 8 px, nessuna sovrapposizione. Mobile 375: 343 px di larghezza, y 479-652 e 660-796, distanza 8 px, nessun overflow orizzontale (375/375).

**2b.** Home a 375 px, scorsa in fondo (`scrollTo` alla fine):
- un avviso (173 px alto, in basso a 796): `padding-bottom` 160 px; il «Custom Pack» (ultimo pulsante nel flusso) finisce a 619, l'avviso comincia a 623: **raggiungibile**, margine di 4 px;
- due avvisi (317 px il contenitore, comincia a y 479): `padding-bottom` 272 px (17rem); il «Custom Pack» (a fine scorrimento 476-540) risulta **coperto** per circa 60 px e non c'è altro scorrimento: servirebbero ~333 px (altezza del contenitore + 1 rem). Le altezze reali (173 e 136 px a 375) sono più alte di quanto assunto dal CSS (10rem/17rem).
- Il pulsante lingua «Italiano» (in basso, fuori dal flusso, 738-788) è sotto l'avviso anche con uno solo: preesistente, da stesso comportamento dell'avviso fisso, non nuovo.

**3.** Un avviso da solo a 1440: x 1008, larghezza 416 (= 26rem), destra 1424 (= 1440 − 1rem), fondo 884 (= 900 − 1rem): identico alla regola originale (`bottom: 1rem; right: 1rem; width: min(26rem, 100vw − 2rem)`). Non ho una misura «prima» in un browser: il confronto è con il CSS di 643ce1054.

## Fuori elenco
- Dopo «Ricarica» nella prova H9 il service worker può riproporre «Nuova versione disponibile» (visto anche qui con cache svuotate a mano): non è un ciclo.
- Le tab desktop usano un boundary locale; il layout mobile no (vedi riga 1 mobile): se è voluto, il testo del brief («una tab della scheda») vale solo a 1440.
- Non provato: modale lazy (RestModal) mancante, `silent`: nessuna schermata intera; non ho fatto il giro perché la tab bastava a mostrare il comportamento.

## Pulizia
Build di prova, copie di `dist`, profili del browser e server fermati e rimossi.
