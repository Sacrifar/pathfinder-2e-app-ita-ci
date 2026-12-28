# QA affidabilità salvataggio (riquadro «Le modifiche NON sono salvate») — report

Brief: Coord-A. Solo report, nessun fix. Branch `lavoro/affidabilita`, punta `3cbc8a223`.
- Dev server: porta **5231** (fermato a fine lavoro, PID 31396). Chromium Playwright 1.64.1, un solo browser per script, profili `fresh`.
- Viewport: 1440x900 (P1, P3-P7), 375x812 touch (P2; emulato con `isMobile`), lingua IT salvo P6 (parte da EN).
- PG: fixture `A-guerriero-hardlight-buckler-L6` (aperto), più `D-evocatore-eidolon-L5` e `G-chierico-L5` (3 PG in `localStorage` per l'export).
- Errore simulato come da brief: `localStorage.setItem = () => { throw new DOMException('x','QuotaExceededError') }` (verificato: `setItem` lancia dopo lo stub; ripristinato con `delete localStorage.setItem`). Modifica usata: pulsante Livello «+» / «−».
- Dati grezzi: `risultati-desktop.json`, `risultati-desktop2.json`, `risultati-mobile.json`, `risultati-lingua.json`; console: `console-*.txt`; screenshot in questa cartella.
- Il `PwaUpdateNotice` non compare in dev (niente service worker): per la sovrapposizione l'ho **simulato** iniettando un `<aside class="pwa-update-notice">` con lo stesso testo e le stesse classi (CSS reale).

## Sintesi
| P | Esito | Nota |
|---|---|---|
| 1 | OK (con 2 osservazioni) | riquadro dopo ~0,8 s dal click (0,4 s debounce + render), persistente; **copre** parte della colonna sinistra e i pulsanti «Tira» di 7 abilità |
| 2 | OK con riserva | nessun overflow orizzontale, pulsanti raggiungibili; il riquadro (308 px = 38 % dell'altezza) **copre tutta l'intestazione** (Menu, dadi, tab) |
| 3 | OK | riquadro sopra modale e dadi 3D; con i dadi aperti nasconde il pulsante «d4» |
| 4 | OK | 3 file, scaglionati ~300 ms |
| 5 | OK | riquadro sparisce, livello scritto in storage |
| 6 | OK | nessun reload al cambio lingua, riga sulle traduzioni; un solo reload dopo «Riprova»; resta IT |
| 7 | OK | `beforeunload` con errore; nessuna conferma senza errore |
| 8 | OK | in console solo l'errore atteso dallo stub |

### P1 — Riquadro rosso a 1440 px
- Esito: OK; osservazioni di layout (bassa/media).
- Passi: 1) apro `/sheet/<id>` a 1440x900; 2) stub `setItem`; 3) clic su Livello «+»; 4) attendo il riquadro; 5) misuro; 6) inietto PwaUpdateNotice simulato; 7) aspetto 3 s; 8) clic su «−» con il riquadro aperto.
- Atteso / osservato:
  - Comparsa: riquadro `role=alert` visibile **827 ms** dopo il clic. Testo: «Le modifiche NON sono salvate / Lo spazio del browser è pieno… / Non chiudere questa pagina… / Esporta i personaggi (JSON) / Riprova a salvare». Persiste dopo 3 s.
  - Posizione: `fixed`, `z-index 100001`, rect `[16,662] 448x222` → in basso a sinistra, sopra tutto (`elementFromPoint` = riquadro). Nessun overflow del documento (`scrollWidth` 1440).
  - PwaUpdateNotice simulato: `[1008,731] 416x153` (in basso a destra): **nessuna sovrapposizione** (`overlap:false`), ma sul 1440 le due card occupano ~18 % dell'altezza e, a larghezze intermedie (tra 56 rem e ~900 px) ci si può chiedere dove le due card si tocchino: **non provato** (solo 1440 e 375).
  - «Non blocca i controlli»: **solo in parte.** Il riquadro sta sopra la colonna sinistra: copre «Nascondi piano» (a metà), gli slot «Talento di classe» / «Guerriero della Leggenda» e i pulsanti «Tira Medicina, Natura, Occultismo, Intrattenere, Religione, Società, Furtività» (x 423-455, dentro il bordo destro del riquadro a 464 px). Quei pulsanti sono irraggiungibili finché il riquadro è aperto, a meno di scorrere il pannello abilità (non verificato se lo scroll li porta fuori). I pulsanti del riquadro sono raggiungibili e dentro il viewport. Clic su «−» (fuori dal riquadro) funziona.
- Screenshot: `p1-1440-riquadro.png`, `p1-1440-con-pwa.png`.
- File sospetto: `src/styles/storage-error-notice.css` (larghezza `min(28rem, …)`, `left:1rem`; nessun arretramento del contenuto).
- Gravità: bassa/media (il riquadro è un avviso che l'utente deve poter chiudere risolvendo il problema; copre però 7 pulsanti di tiro).

### P2 — Stesso a 375 px
- Esito: OK con riserva (media).
- Passi: contesto mobile 375x812; stub; Livello «+»; misure; PwaUpdateNotice simulato; `scrollTo(500,0)`; tap su «Riprova» con stub attivo; tap su «Esporta».
- Atteso / osservato:
  - Riquadro `fixed` in alto: rect `[16,16] 343x308` (testo a capo, 4 blocchi). Larghezza 343 = 375-32 → nessun overflow orizzontale (`docScrollW 375`, `scrollX` resta 0).
  - Pulsanti «Esporta…» `[34,220] 223x39` e «Riprova» `[34,267] 147x39`: dentro il viewport, raggiungibili al tap (`reachable:true`). Il riquadro ha `overflow-y:auto` ma non scorre (scrollHeight = clientHeight 304).
  - **Copertura dell'intestazione**: copre **tutta** l'intestazione (0-67 px: Menu, titolo, taglia, dadi) e la riga delle tab (CREAZIONE, DIFESA, ATTACCO, EQUIPAGGIAMENTO), il campo Nome e la riga Livello −/+ (276 px). Cioè in alto non si raggiunge né il Menu né il cambio tab finché l'errore c'è; si arriva solo ai controlli sotto 324 px. Il riquadro occupa ~38 % dell'altezza.
  - Sul mobile il PwaUpdateNotice simulato sta in basso (`[16,623] 343x173`) senza toccare il riquadro (`overlap:false`).
  - Tap su «Riprova» con lo stub ancora attivo: il riquadro resta (corretto, il salvataggio continua a fallire). Dopo `delete setItem` e tap su «Riprova»: sparisce, livello 7 in storage.
- Screenshot: `p2-375-prima.png`, `p2-375-riquadro.png`, `p2-375-con-pwa.png`.
- File sospetto: `src/styles/storage-error-notice.css` (media query `max-width: 56rem`: `top:1rem; bottom:auto; max-height: calc(100vh - 2rem)`).
- Gravità: media (si può risolvere con il riquadro, ma Menu e tab restano coperti; un riquadro più basso o che scorra con la pagina, o collassabile, ridurrebbe l'impatto).

### P3 — Modale e dadi 3D con errore attivo
- Esito: OK.
- Passi: 1440 px, errore attivo; «+Bonus» (modale `modal-overlay z=1000`); Escape; «Tira Acrobazia» (pannello `dice-box-overlay z=10000` + canvas 3D).
- Atteso / osservato: riquadro (z 100001) resta in cima in entrambi i casi (`elementFromPoint` sul riquadro = riquadro, `onTop:true` anche dopo 3,5 s). Con il pannello dadi aperto il riquadro **copre il pulsante «d4»** del tiro rapido e l'angolo sinistro di «Cancella tutti i tiri» (pannello dadi `[322,…] 796 px`): il d4 non è cliccabile finché l'errore resta (si può usare d6-d20; bassa). Con il modale +Bonus il riquadro non nasconde il contenuto principale.
- Screenshot: `p3-modale-1440.png`, `p3-dadi-1440.png`, `p3-dadi-1440-dopo.png`.
- File sospetto: n.d. (comportamento voluto dello z-index; solo la sovrapposizione col d4 è cosmetica).
- Gravità: cosmetica/bassa.

### P4 — «Esporta i personaggi (JSON)»
- Esito: OK.
- Passi: clic sul pulsante con 3 PG in `localStorage`; ascolto gli eventi `download` per 2,5 s.
- Atteso / osservato: **3 download**, uno per personaggio, a +94 ms, +356 ms, +656 ms (passo ~300 ms = `EXPORT_STAGGER_MS`): `character-e014a319-….json`, `character-f7c101a0-….json`, `Chierico Protezione QA.json`. Nota: nome file non uniforme (due `character-<uuid>.json` e uno col nome del PG): vedi anomalie. Il riquadro resta dopo l'export (corretto, l'errore non è risolto).
- File sospetto: `src/utils/characterExport.ts` (nome file solo per la parte non anonima).
- Gravità: cosmetica.

### P5 — Ripristino e «Riprova a salvare»
- Esito: OK.
- Passi: (prova forte) livello 6 → «+» con stub (storage resta 6, UI 7); `delete localStorage.setItem` (verifica: `setItem OK`); clic «Riprova a salvare».
- Atteso / osservato: riquadro presente prima del clic (1), **assente dopo** (0) entro 1 s; storage livello **7** dopo il retry (era 6 con errore): il valore non salvato è stato scritto. Prima prova (`p5-dopo-retry.png`, livello 7→6 e ritorno) coerente.
- Gravità: n.a.

### P6 — Cambio lingua EN → IT con errore, poi «Riprova»
- Esito: OK.
- Passi: `pf2e-language=en`; apro la scheda (UI inglese: «Your changes are NOT saved…», «Export characters (JSON)», «Try saving again»); metto `window.__marker`; stub; Livello «+»; clic sul pulsante lingua (è un toggle EN↔IT, non un menu); attesa 2,5 s; `delete setItem`; clic «Riprova a salvare»; attesa 10 s.
- Atteso / osservato:
  - Al cambio lingua: **nessuna navigazione** (0 `framenavigated`), `window.__marker` ancora «vivo», UI e riquadro in italiano. Il riquadro mostra la riga aggiuntiva «Alcune traduzioni compariranno dopo il salvataggio delle modifiche (la pagina poi si ricarica da sola).». Contenuti di gioco ancora in inglese in quella fase (es. «Shield Bash» nelle card Armi, come previsto).
  - `pf2e-language` in `localStorage` resta `en` finché lo stub è attivo (la scelta non viene scritta: coerente col fallimento).
  - Dopo ripristino + «Riprova»: **1 sola navigazione** (reload), marker perso, `pf2e-language = it`, livello 7 in storage, nessun riquadro. Nessun secondo reload entro 10 s. Interfaccia in italiano; tab Talenti: «Piè Veloce», lista «1 totali»; Armi: l'italiano dei contenuti del cambio non è stato ricontrollato nella card Armi dopo il reload (la fixture le mostra come «Colpo di Scudo» in IT, vista nei P1).
- Screenshot: `p6-1-errore-en.png`, `p6-3-dopo-cambio-lingua.png` (nota «Shield Bash» ancora in EN), `p6-4-finale-talenti.png`.
- File sospetto: n.d.
- Gravità: n.a.

### P7 — Chiusura / ricarica con errore (`beforeunload`)
- Esito: OK.
- Passi: stub, modifica, `page.reload()` e `page.close({runBeforeUnload:true})` con handler `dialog`; poi un reload senza errore come controllo.
- Atteso / osservato: con errore compare il dialogo di tipo **`beforeunload`** in entrambe le prove; **senza** errore nessun dialogo (`[]`). Accettando il dialogo la modifica non salvata va persa (livello 7 dopo il reload invece di 6): voluto.
- Gravità: n.a.

### P8 — Console
- Esito: OK. In tutti i giri compare solo `[error] Failed to persist characters (storage full or unavailable) QuotaExceededError: x` (atteso: è lo stub) e due avvisi WebGL «GPU stall due to ReadPixels» (dadi 3D, headless). Nessun `pageerror`, nessun errore React. (Warning dev `[proficiency] …` dei validatori: rumore noto, tolto da `console-desktop.txt`.)

## Anomalie fuori lista (non indagate)
1. Nome del file di export non uniforme: due personaggi esportati come `character-<uuid>.json`, uno come `Chierico Protezione QA.json` (probabilmente per assenza del nome nei primi due: «Avventuriero sconosciuto»).
2. Mobile: due pulsanti «+» nel DOM, il primo non visibile (selettore `getByRole('button',{name:'+'}).first()` non cliccabile): probabile elemento della versione desktop nascosto, non è un difetto per l'utente.
3. Con il riquadro di errore aperto su 1440 la card «Colpo di Scudo» in basso a destra è parzialmente coperta dal PwaUpdateNotice (già noto/atteso quando compare l'avviso aggiornamento).

## Non verificato
- Larghezze intermedie (768-1024 px) e la sovrapposizione col PwaUpdateNotice reale (solo simulato).
- Export su mobile (tap simulato ma download non ascoltato su 375).
- Errore `unavailable` (setItem che lancia altro) vs `quota`: usato solo `QuotaExceededError`.
- Stub su `Storage.prototype` (come blocco del browser): usato l'override sull'istanza come da brief.
- Altre schede aperte (evento `storage` fra tab).

---

# Ricontrollo (avviso riducibile, punta `4d2614dcb`)

Brief: Coord-A. Solo report, nessun fix. Dev server porta **5231** (fermato a fine lavoro), Chromium Playwright 1.64.1, un solo browser per script, profili `fresh`, lingua IT. PG: fixture `A-guerriero-hardlight-buckler-L6`. Stub e modifica come nel primo giro (`setItem` che lancia `QuotaExceededError`; Livello «+», sul mobile `aria-label="Aumenta: Livello"`, su desktop «Sali di livello»). «Raggiungibile» = `elementFromPoint` al centro del pulsante è il pulsante (o suo discendente) e il pulsante sta nel viewport. Dati grezzi: `ric-r1.json`, `ric-r2.json`, `ric-r2b.json`, `ric-r2c.json`, `ric-r2d.json`, `ric-r3.json`, console `ric-console-*.txt`; screenshot `ric-*.png`.

## Sintesi
| R | Esito | Nota |
|---|---|---|
| R1 | OK | 375 px: espanso in basso (343×318, y 478-796), Menu/dadi/tab raggiungibili; ridotto 343×46 (≤48), con Riprova ed Espandi; Menu → Personaggi funziona |
| R2 | OK con 1 riserva | 1440 px: ridotto 448×46 (y 839-884); «Nascondi piano» e «Tira» cliccabili, **ma l'ultima riga delle abilità («Tira Furto») resta coperta dalla barra anche a fine scorrimento** (bassa/media) |
| R3 | OK | «Riprova» fa sparire la barra; nuovo errore → ricompare ESPANSO |
| R4 | OK | in console solo l'errore atteso dello stub (e 2 avvisi WebGL «GPU stall» quando si aprono i dadi 3D, headless) |

### R1 — 375 px
- Esito: OK (nessuna regressione rispetto all'atteso; il «Prima» era: avviso in alto, 343×308, copriva intestazione e tab).
- Passi: contesto mobile 375×812 touch; stub; Livello «+»; misure; «Riduci»; misure; Menu; «Personaggi».
- Atteso / osservato:
  - Espanso: rect `[16,478] 343×318` → **in basso** (bottom 796), l'intestazione (`.mobile-sheet-header`, y 0-67) è libera. `elementFromPoint` sul pulsante Menu = Menu (`hit:true`), pulsante dadi (`.free-dice-roller__toggle`) `hit:true`, tab CREAZIONE / DIFESA / ATTACCO `hit:true` e nel viewport. «EQUIPAGGIAMENTO» `hit:true` ma `inView:false` (la riga delle tab sporge a destra anche senza avviso: è la riga scorrevole, non l'avviso). Nessun overflow orizzontale (`scrollWidth` 375).
  - «Riduci» → barra `[16,751] 343×46` (bottom 796, **≤ 48 px**), bottoni `["Riprova","Espandi"]`, `scrollWidth` 375. Menu ancora raggiungibile.
  - Dalla barra: Menu → drawer con «Torna alla home / **Personaggi** / Sfoglia talenti / …»; clic su «Personaggi» → `/characters` («I miei personaggi», «1 personaggi salvati», PG a LIV. 7). La barra resta (corretto: errore ancora attivo) `[16,751] 343×46`, anche con il drawer aperto.
- Screenshot: `ric-r1-375-espanso.png`, `ric-r1-375-ridotto.png`, `ric-r1-375-menu-aperto.png`, `ric-r1-375-elenco.png`.
- Osservazione (bassa, cosmetica): con il drawer del Menu aperto la barra copre le ultime ~48 px del drawer (l'area «Importa da JSON / Incolla il JSON qui…» sta dietro la barra; il drawer scorre, quindi non è bloccante, ma l'area di incolla è mezza nascosta a riposo).

### R2 — 1440 px (900 di altezza)
- Esito: OK con 1 riserva.
- Atteso / osservato:
  - Espanso: `[16,652] 448×232`. «Nascondi piano» `hit:true`; **«Tira Medicina» `hit:false`, coperto dal pulsante «Riduci»** dell'avviso (come nel primo giro erano coperti vari «Tira», ora uno solo perché il pulsante Riduci cade proprio su x 423-455).
  - Ridotto: `[16,839] 448×46` (bottom 884), `scrollWidth` 1440.
  - **«Nascondi piano»**: `[4,875] 122×21`, `hit:true` sia espanso che ridotto che senza avviso (sta sopra l'angolo in basso a sinistra della barra, sovrapposizione di ~9 px, cosmetica). Clic funziona: testo → «Mostra piano», contenuto del piano nascosto (3801 → 1360 caratteri); secondo clic ripristina.
  - **«Tira»**: 16 pulsanti `.skill-dice-btn`. A riposo (ridotto) 2 sono coperti dalla barra: «Tira Società» (y 828-857) e «Tira Furtività» (y 862-891); altri (y ≥ 896) sono sotto il bordo del viewport. L'elenco `.skills-list` scorre dentro di sé (scrollTop max 79, 461 px visibili su 540): dopo lo scorrimento Società, Furtività, Sopravvivenza diventano raggiungibili, **ma «Tira Furto» (ultima riga, y 851-880) resta coperto** dal pulsante «Espandi» della barra (bar y 839-884, x fino a 464; il pulsante sta a x 423-455) anche a fine scorrimento (`hit:false`, elemento sopra = `BUTTON.`). Senza l'avviso (controllo `ric-r2c`) tutti e 4 sono raggiungibili dopo lo scorrimento (`hit:true`) → è effetto dell'avviso, non del layout.
  - Clic su «Tira Furtività» (fatto dopo lo scorrimento): si apre il pannello dadi 3D con il tiro. Aperto, il pannello dadi (`.dice-box-overlay`) copre «Nascondi piano» e Escape non lo chiude (prima di aprirlo il clic su Nascondi funziona): non è l'avviso, solo da sapere per chi prova i due insieme.
- Screenshot: `ric-r2-1440-espanso.png`, `ric-r2-1440-ridotto.png`, `ric-r2b-1440-dopo-scroll.png`, `ric-r2c-1440-senza-avviso-dopo-scroll.png`, `ric-r2d-1440-ridotto-nascondi.png`.
- File sospetto: `src/styles/storage-error-notice.css` (barra ridotta larga quanto l'avviso espanso, 28 rem = 448 px; basta una larghezza a contenuto, es. ~330 px, per liberare la colonna dei «Tira» a x 423-455, oppure `padding-bottom` della colonna abilità quando l'avviso c'è).
- Gravità: bassa/media (un solo pulsante «Tira», raggiungibile da tastiera o ridimensionando la finestra; il resto è libero).

### R3 — Ridotto, Riprova, nuovo errore
- Esito: OK.
- Passi: 1440 px; stub; modifica; «Riduci» (`compact:true`); `delete localStorage.setItem` (verifica `setItem` ok); «Riprova» nella barra; rimetto lo stub; Livello «+».
- Atteso / osservato: dopo «Riprova» il riquadro sparisce (0 elementi `.storage-error-notice`); dopo stub + modifica ricompare **espanso** (`compact:false`, pulsanti «Riduci», «Esporta i personaggi (JSON)», «Riprova a salvare»).
- Screenshot: `ric-r3-1440-espanso.png`, `ric-r3-1440-dopo-riprova.png`, `ric-r3-1440-ricomparsa.png`.

### R4 — Console
- Esito: OK. In tutti i giri solo `[error] Failed to persist characters (storage full or unavailable) QuotaExceededError: x` (atteso: è lo stub) e, solo quando si aprono i dadi 3D (R2), due avvisi WebGL «GPU stall due to ReadPixels» (headless). Nessun `pageerror`, nessun errore React, nessun errore nuovo. File: `ric-console-r1.txt`, `ric-console-r2.txt`, `ric-console-r2b.txt`, `ric-console-r2c.txt`, `ric-console-r2d.txt`, `ric-console-r3.txt`.

## Non verificato nel ricontrollo
- 375 px con `PwaUpdateNotice` reale (in dev non compare) e larghezze intermedie.
- Altezze di viewport diverse da 900 a 1440 px (la copertura dell'ultimo «Tira» dipende dall'altezza).
- Scorrimento del drawer del Menu fino in fondo con la barra visibile.
