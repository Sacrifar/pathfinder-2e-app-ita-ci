# Report QA finale R5 + R8 (mobile, fase 6)

Ricontrollo dei due percorsi rimasti a metà nel giro precedente ([report-ricontrollo-mobile.md](report-ricontrollo-mobile.md)). Solo report, nessuna modifica al codice dell'app.

- Branch di lavoro: worktree `buff3-u2-ffb29a` con `lavoro/fase7-buff-alleati` (punta 7690443c) unito.
- Porta: **5187** (dev server Vite avviato da questa sessione; stato a fine lavoro in fondo).
- Viewport: 375x812 touch (`isMobile`, `hasTouch`) su R5 e R8; R5 anche 390x844. Interfaccia in italiano, nessun accesso Google.
- Chromium: build in cache `chromium-1248`, Playwright 1.64.1 da un'altra cartella di lavoro (sola lettura). Profili puliti: `r5-*`, `r8` (nessun PG; un solo mostro copiato dall'archivio: Goblin Warrior).
- Script e uscite grezze nello scratchpad della sessione (`.../scratchpad/qa/r5.mjs`, `r8.mjs`, `r5-*.out`, `r8*.out`). Screenshot: `docs/gm-dashboard/qa/shots-finale-mobile/` (selezione).
- I dadi 3D erano attivi (pannello a schermo intero con il dado che rotola, totale che compare a dadi fermi). Il pannello che resta aperto a schermo intero su mobile è B448 (noto): chiuso con la X dove serviva.

## Riepilogo

| Percorso | Esito |
|---|---|
| R5 risalita | **OK**: la pagina non torna giù dopo il gesto dell'utente (oltre 25 prove tra tocco e rotella, 375 e 390). Nota di contesto: uno scorrimento già partito non si interrompe per ~400 ms (vedi R5) |
| R8 tiri singoli (statblock + cheat sheet) | **OK**: «…» / «In attesa dei dadi…» in volo, a dadi fermi totale ed esito coincidono; console pulita |
| R8 secondo tiro prima che il primo si fermi | **KO parziale (media)**: se il pannello dadi viene CHIUSO a metà volo e si lancia subito un altro tiro, il totale del secondo tiro compare come definitivo con un valore sbagliato e poi cambia (vedi R8-secondo-chiusura). Senza chiusura (pannello aperto) e sul cheat sheet: OK |

---

### R5 — Archivio mobile: risalita dopo il clic su una creatura
- Esito: **OK**
- Passi: 1) `/gm/monsters?tab=archive`, profilo pulito 2) clic sulla riga A: dopo 4 s il dettaglio è in cima alla finestra (`detailTop` 12 px, `scrollY` 1756 a 375 px, 1721 a 390 px, nessuno scorrimento orizzontale) 3) risalita a mano fino alla lista 4) clic sulla riga B e, dopo 50 / 100 / 150 / 200 / 250 / 300 / 350 / 400 ms, risalita manuale; `scrollY` registrato a ogni frame (`requestAnimationFrame`) per 2,6 s dal clic. Gesti provati: tocco reale (CDP `Input.dispatchTouchEvent`, scorrimento di 400 px), serie di 14 colpi di rotella da 90 px ogni 30 ms, rotella singola da 1500 px. Ripetuto in 375 touch (5 prove), 375 serie di rotella (5), 390 touch (5), 375 touch con CPU 4× più lenta (3), 375 rotella singola (6).
- Atteso: dopo il clic il dettaglio scorre in vista; se l'utente risale subito, la pagina NON torna giù da sola.
- Osservato:
  - **Dopo il gesto dell'utente la pagina non è mai tornata giù**: in tutte le prove il rialzo di `scrollY` misurato da 400 ms dopo la fine del gesto in poi è 0; la posizione finale è quella raggiunta dal gesto (es. 375 touch, +100 ms: 536; +300 ms: 1200; 390 touch, +100 ms: 0).
  - Con la risalita entro ~100 ms dal clic (prima che lo statblock sia pronto e parta il secondo scorrimento) la pagina va dritta verso l'alto, senza il saltello verso il dettaglio: la guardia del secondo scorrimento (`userMovedRef`, `GMCreatureBrowser.tsx` ~170-192) funziona.
  - Dopo ~130 ms dal clic il secondo scorrimento fluido è già partito (da 1114 verso 1756): se il gesto arriva a quel punto, lo scorrimento in corso **continua per altri ~400 ms** verso il dettaglio (fino a 1756) e solo dopo subentra il gesto dell'utente, che riporta la pagina su. Visto come "rimbalzo" dalla prima versione della misura, ma non lo è: avviene anche su una pagina semplice senza codice dell'app (prova di controllo: `scrollIntoView` fluido + stesso tocco a +50/+150/+250 ms: l'animazione arriva comunque al bersaglio e il tocco agisce solo dopo ~400 ms). È il comportamento del Chromium di prova (latenza del gesto durante un'animazione programmatica), non un difetto dell'app.
  - Con CPU rallentata 4× lo stesso esito (3/3).
  - Dettaglio mostrato dopo il secondo clic: nome della creatura B (es. «Angry Fox»), quindi il clic su B non viene perso.
- Screenshot: shots-finale-mobile/r5-375-touch-dettaglio-in-vista.png, r5-375-touch-rep2-dopo.png, r5-375-wheelseries-rep2-dopo.png, r5-390-touch-dettaglio-in-vista.png, r5-390-touch-rep2-dopo.png
- File sospetto: – (verifica fatta su `src/components/desktop/GMCreatureBrowser.tsx`)
- Gravità: –
- Da sapere per chi rifà la prova: nel Chromium di Playwright la rotella singola (`mouse.wheel`) viene ignorata se arriva mentre un `scrollIntoView` fluido è in corso; usa tocco reale (`Input.dispatchTouchEvent`) o una serie di colpi, e distingui il "rialzo dopo il gesto" da quello durante l'animazione già partita.

### R8 — Tiri con dadi 3D: «…» in volo ed esiti coerenti

Mostro: Goblin Warrior copiato dall'archivio, tab «Tavolo di Gioco & Combattimento». Per ogni tiro la pagina è ricaricata (stato pulito) e un registratore in pagina campiona ogni 40 ms: righe nuove dello statblock, esito del cheat sheet, totale e opacità del pannello dadi.

#### R8-1 — Tiri singoli dello statblock (Percezione, TS, attacco, danno, prova semplice)
- Esito: **OK**
- Passi: tap su Percezione (+2), Tempra (+5), attacco Dogslicer +7, «Tira danno», prova semplice «CD 5»; attesa fino a dadi fermi (2–4 s).
- Atteso / osservato (inline = riga accanto al pulsante; totale = TOTALE del pannello dadi; valori dei dadi non leggibili dal DOM, il totale è la somma fisica):

| Tiro | In volo | A dadi fermi | Pannello |
|---|---|---|---|
| Percezione | «= …» dal 1° campione (56 ms) fino a 3,4 s | «= 5» | TOTALE 5 (+2) ✓ |
| Tempra | «= …» fino a 2,8 s | «= 24» | 24 (+5) ✓ |
| Attacco +7 | «= …» fino a 3,8 s | «= 27» | 27, banner NATURALE 20! SUCCESSO CRITICO (20+7) ✓ |
| Danno | «Danno: …» fino a 2,2 s | «Danno: 4» | 4 ✓ |
| Prova semplice (CD 5) | «…» fino a 2,9 s | «d20 17 contro CD 5: successo» | 17 ✓ |

  In nessun caso un esito è comparso prima che i dadi si fermassero. Il totale del pannello resta a opacità 0 in volo e sale a 1 solo a dadi fermi (dissolvenza ~0,2 s).
- Screenshot: shots-finale-mobile/r8-percezione.png, r8-ts.png, r8-attacco.png, r8-danno.png, r8-flat.png
- File sospetto: –
- Gravità: –
- Nota (bassa/cosmetica): durante il volo il pannello contiene già nel DOM il totale "pre-tirato" (es. «22» / «17»), nascosto solo da `opacity: 0`, e a dadi fermi lo sostituisce con il valore fisico (es. «14» / «5»): un lettore di schermo o un «copia testo» durante il volo vedrebbe un numero che poi cambia. Visivamente non si vede. `src/components/common/GlobalDiceDisplay.tsx` ~596-620.

#### R8-2 — Cheat sheet, prova semplice
- Esito: **OK**
- Passi: «Apri» il cheat sheet → voce di indice «Prova semplice» → «Tira la prova semplice» con «Occultato (CD 5)» e poi «Nascosto (CD 11)».
- Atteso / osservato: «In attesa dei dadi…» per tutto il volo (46 ms → 4,7 s e → 3,3 s), poi «d20 14 contro CD 5: successo» (pannello TOTALE 14 ✓) e «d20 8 contro CD 11: fallimento» (pannello 8 ✓). Nessun esito durante il volo.
- Screenshot: shots-finale-mobile/r8-cheat-aperto.png, r8-cheat.png
- File sospetto: –
- Gravità: –

#### R8-3 — Secondo tiro lanciato prima che il primo si fermi
Tre varianti.

**a) Statblock, pannello lasciato aperto (clic via DOM a +250 ms su Tempra mentre Percezione è in volo)** — Esito: **OK**
- Osservato (4 prove): la riga della Percezione, sostituita, passa subito a un valore definitivo (es. «= 6» a +320 ms, mai «…» per sempre); la riga di Tempra resta «= …» fino a dadi fermi e poi coincide col totale del pannello (es. 13 / 24 / 7 / 15). Nessun valore cambia dopo essere comparso.
- Screenshot: shots-finale-mobile/r8-secondo-statblock.png

**b) Cheat sheet, prova semplice due volte (2° clic a +300 ms)** — Esito: **OK**
- Osservato: «In attesa dei dadi…» → «d20 16 contro CD 5: successo», pannello TOTALE 16 ✓; nessun valore intermedio.
- Screenshot: shots-finale-mobile/r8-secondo-cheat.png

**c) Statblock, pannello CHIUSO a metà volo (X a +250 ms su Percezione) e subito tap su Tempra (~200 ms dopo)** — Esito: **KO (media)**
- Passi: tap Percezione → +250 ms clic sulla X del pannello dadi → +150 ms tap su Tempra → attesa 7 s. Ripetuto 11 volte (1 + 3 + 4 + 3, le ultime tre con la traccia di opacità, tutte con lo stesso schema).
- Atteso: la riga di Tempra resta «= …» finché i dadi non si fermano, poi mostra il valore fisico e non cambia più; la riga di Percezione (sostituita) mostra un valore definitivo.
- Osservato:
  - Percezione: «= …» → valore definitivo al momento della chiusura (es. «= 21», il valore pre-tirato): OK.
  - **Tempra: in 8 prove su 11 il totale compare come definitivo con un valore sbagliato e poi cambia senza nuovo «…»**. Esempi (statblock | totale pannello): «= …» → «= 15» (a 4,9 s) → «= 22» (a 5,6 s); «= 23» (a 3,2 s) → «= 24» (a 5,8 s); «= 6» (a 4,2 s) → «= 21» (a 5,7 s); «= 18» → «= 22»; «= 23» → «= 14»; «= 23» → «= 25». Il pannello fa lo stesso: la dissolvenza arriva a opacità 1 sul valore sbagliato (es. 6, 23) e dopo 0,6–2,5 s il numero cambia da solo (opacità invariata, nessuna nuova attesa). Il valore finale (coerente col dado) è comunque quello giusto, e riga e pannello coincidono sempre a dadi fermi; in 3 prove su 11 il totale è comparso una volta sola (corretto).
  - Dopo la chiusura il volo dura più del normale (3,2–5,8 s invece di 2,8 s).
- Ipotesi (non verificata nel codice): `handleClose` (`GlobalDiceDisplay.tsx` ~394-405) azzera `diceBoxRef` e reinizializza il dado, ma la vecchia istanza può ancora chiamare `onRollComplete` (~278) per i dadi del primo tiro e `updateLastRollWith3DResults` applica quel risultato all'ULTIMO tiro (il secondo): da qui un totale "definitivo" sbagliato prima di quello vero.
- Screenshot: shots-finale-mobile/r8-secondo-chiusura.png (l'ultima delle prove: pannello a dadi fermi con NATURALE 20, 25 = 20 + 5; il valore sbagliato transitorio è nei log, non negli scatti)
- File sospetto: src/components/common/GlobalDiceDisplay.tsx (chiusura del pannello e `onRollComplete`), src/hooks/useDiceRoller.tsx (`updateLastRollWith3DResults`, `createPendingRollTracker`)
- Gravità: **media** (un esito mostrato e poi corretto ~1-2 s dopo; il GM potrebbe leggere un totale sbagliato, e il tiro ha già raggiunto il registro/la sessione? non verificato)

#### R8 — Console
- Nessun `error`/`warning` rilevante in tutte le sessioni R5 e R8 (i warning `[proficiency]` dei validatori in dev e quello su `apple-mobile-web-app-capable` sono noti e fuori lista).

## Anomalie fuori lista
- Il pannello dadi è a schermo intero e blocca i clic sullo statblock finché non si chiude (B448, noto).
- Durante il volo il DOM del pannello dadi contiene il totale pre-tirato nascosto da `opacity: 0` (vedi R8-1, cosmetica).
- La riga dell'esito critico nello statblock si legge «= 22· Crit!» nel testo (nessuno spazio prima di «·»): probabile solo effetto di `innerText` tra due elementi; non verificato a schermo. Cosmetica.

## Non verificato
- Il valore fisico dei dadi (3D, canvas): si è confrontato solo il totale del pannello con la riga accanto al pulsante, non le facce dei dadi.
- Se il totale transitorio sbagliato di R8-3c sia già stato pubblicato nel registro tiri/sessione (serve una sessione remota Firebase, non disponibile qui).
- Desktop (1440 px) per R5/R8: fuori da questo giro.

## Stato a fine lavoro
Dev server sulla porta 5187 avviato da questa sessione e fermato a fine lavoro (vedi messaggio al coordinatore); Chromium chiuso da `done()` in ogni script.
