# QA di fine lotto, mobile 375x812 (report parziale, sessione a fine budget)

Branch `lavoro/effetti-stampa-forme`, dev server porta 5182, un Chromium (Playwright 1.64.1 con chrome 1248 via `QA_CHROMIUM_EXE`), lingua IT. Script e screenshot nello scratchpad della sessione (`...\scratchpad\qa`, `shots/`). Fixture: `stampa-incantesimi-L9`, `G-chierico-L5`, `D-strega-famiglio-L5`, `D-evocatore-eidolon-L5`; per i percorsi forme il Chierico L5 portato a livello 13 con 5 incantesimi di forma aggiunti ai conosciuti (non committato, solo nello scratchpad). Sessione fermata dal limite di budget: i percorsi 5 e 7 sono PARZIALI.

## Riepilogo

| # | Percorso | Esito |
|---|---|---|
| 1 | Stampa `/sheet/<id>/print` a 375 | KO (media): contenuto tagliato a destra |
| 2 | Pannello effetti: suggerimento, picker, «Subiti» | OK |
| 3 | Forma di battaglia, righe extra dei Colpi | OK con 3 difetti minori |
| 4 | Carta Tocco della Tempesta «tutte le velocità» | OK |
| 5 | Riposo / famiglio / Evoca | PARZIALE: Strega Riposo e Compagni visti, Evocatore ed «Evoca…» NON provati |
| 6 | Riga Rigenerazione in Difese | OK |
| 7 | Console | Solo parziale (vedi sotto) |

## 1. Stampa a 375 — KO (gravità media)
- Passi: seed `stampa-incantesimi-L9`, `/sheet/g0000009-.../print`, scorrimento, tap sul pulsante.
- Atteso: pagina apribile, scorrevole, leggibile.
- Osservato: la pagina si apre e scorre, nessun blocco, 4 pagine A4, `scrollWidth` documento 375, nessun errore. MA ogni `.ps-page` è larga 794 px (x=0) in una viewport di 375: la metà destra di ogni pagina è tagliata e irraggiungibile (`body` ha `overflow: hidden auto`, viewport `maximum-scale=1`, nessuno zoom/scroll orizzontale). Pagina 1: si vede solo la colonna sinistra (caratteristiche, CA, salvezze, percezione, PF, difese), manca la colonna destra; pagina 2 (tabella 20 livelli) taglia la colonna dei talenti; pagina 3 (biografia) taglia i campi «Aspetto fisico», «Atteggiamento»...; pagina 4 (incantesimi) mostra solo la colonna sinistra dei nomi. Lo scrollbar verticale arriva a ~3601 px su 4610 (altezza totale).
- Pulsante «Stampa / Salva come PDF»: 195x32 px (sotto i 40 px), click funziona (`window.print` chiamato 1 volta, stub). Dialogo di stampa reale non provato.
- Screenshot: `shots/p1-top.png`, `p1-page2.png`, `p1-page4.png`, `p1-endscroll.png`.
- File sospetto: stili `@media screen` di `PrintSheet`/`print-sheet-root` (nessuna scala o `transform: scale` sotto 794 px). Il PDF/stampa reale non è toccato (usa A4); è l'anteprima a schermo stretto.

## 2. Pannello effetti a 375 — OK
- Percorso: Difesa → «Aggiungi bonus personalizzato» → tab «Effetti».
- Suggerimento: riquadro «Suggeriti per questo personaggio» con «Protezione» (Incantesimi, Livello 1, «Dall'incantesimo Protezione»), testo corretto in italiano. Non provato un effetto «non comune» in particolare (il Chierico ne suggerisce solo uno comune).
- Picker: «Tocco della Tempesta» → titolo «Penalità alla Velocità», select con «Successo: -1,5 m» e «Fallimento / Fallimento critico: -3 m» (metri e gradi di successo corretti), «Cosa fa: -1,5 m Circostanza tutte le velocità», «Testo originale (inglese)», pulsante Attiva 76x44.
- Chip «Subiti»: testo «Effetti che subisci da altri... Non vengono mai suggeriti», 34 effetti, qualificatori in italiano («Trappola del Peso Morto (Fallimento/Fallimento critico)», «Polvere di Fata (Fallimento critico)», «Vendetta dell'Arboreo (Penalità alla Velocità)»); tutti i chip e le righe ≥ 44 px.
- Overflow orizzontale: nessuno (`scrollWidth` 375, nessun elemento fuori). Note estetiche: grande spazio vuoto tra elenco (1 risultato) e riquadro dettaglio in basso.
- Screenshot: `p2-effetti.png`, `p2-subiti.png`, `p2-tocco.png`.

## 3. Forma di battaglia — OK con difetti minori
Setup: tab «Forma» compare con incantesimi di forma conosciuti. Anteprima di varie forme (senza attivarle), tutte senza overflow (`scrollWidth` 375).
- Insect Form (Scorpione): riga «+1d4 Veleno persistente (×2 con un colpo critico)» + pulsante «Tira 1d4» (93x44) leggibile, a capo corretto.
- Dinosaur Form (Triceratopo): «Con un colpo critico: +1d6 Sanguinamento» + «Tira 1d6», leggibile.
- Animal Form (Serpente, rango 5): «4d4+7 Perforante + 2d6 Veleno», pulsante «Danni 4d4+7+2d6».
- Demon Form (Babau): spunta condizionale «+2d6 Precisione / Bersaglio: Impreparato» sotto ogni colpo.
- Dragon Form: resistenze «Contundente 10», nessuna riga extra. Screenshot: `p3-Insect-Form.png`, `p3-Demon-Form.png`, `p3-Dinosaur-Form.png`, `p3-Dragon-Form.png`, `p3-Animal-Form.png`.
Difetti (non bloccanti):
 a. (bassa/media) Demon Form: nel capo riga del colpo il bonus «+22» va a capo spezzato («+2» sopra, «2» sotto) perché il danno lungo («2d4+10 Tagliente + 1d6 Spirituale») stringe la colonna. File: `src/styles/battle-form-tab.css` (`.battle-form-strike-head` / `.battle-form-row-bonus`, serve `white-space: nowrap` o a capo del danno).
 b. (bassa) Riga condizionale: «+2d6 Precisione» e «Bersaglio: Impreparato» sono attaccati senza spazio («PrecisioneBersaglio:») perché i due `<span>` non hanno separatore; la casella di spunta è piccola (<40 px di area toccabile). File: `BattleFormTab.tsx` (`battle-form-strike-extra`, `battle-form-strike-extra-when`) + CSS.
 c. (bassa) Colpo «Longspear» in inglese e tratto «Portata 10» in piedi (la UI italiana deve dare i metri: 3 m). File sospetto: `STRIKE_NAME_IT` in `battleFormTab.ts` e etichetta del tratto reach in `localizeTrait`.
 Nota di terminologia: la riga dice «Impreparato» per flat-footed; il report forme L7 parla di «sguarnito»: verificare con GLOSSARIO-IT.

## 4. Carta «Tocco della Tempesta» attivata — OK
Attivata con «Fallimento / Fallimento critico»: la carta nella tab Difesa dice «Tocco della Tempesta / -3 m Circostanza tutte le velocità». Nessun «all-speeds»/«all speeds» nel DOM. Screenshot `p2-after-attiva.png`.

## 5. Riposo / famiglio / Evoca — PARZIALE
- Strega L5, dialogo «Riposo e recupero» a 375: tab «Riposo breve» (Curare ferite, Ricentrarsi con «Punti concentrazione: 0 / 1») e «Riposo lungo» («Verrà ripristinato: Punti ferita 38 → 38 / 38, Slot incantesimo: Tutti gli slot ripristinati, Punti concentrazione: 1 / 1»). Testi italiani, nessun overflow, pulsanti tutti ≥ 44 px (Applica curare ferite, Ricentrarsi, Esegui Riposo Lungo, Annulla 309x46). Il riposo lungo non elenca le evocazioni in fine (già annotato da Coord-A: l'anteprima non lo dice; non rilevante senza evocazioni attive).
- Strega, tab Compagni: «Famigli & Compagni», «+ Aggiungi famiglio», «+ Aggiungi evocazione», scheda «Mimì / Famiglio / Abilità del famiglio: Mano del Mago, Olfatto», statistiche in metri («Velocità: 7,5 m»); nessun overflow, nessun pulsante < 40 px. Tab Incantesimi: sottotab «Famiglio (1)» presente.
- NON provati: Evocatore con eidolon (fixture `D-evocatore-eidolon-L5`), pulsante «Evoca…» sugli incantesimi di evocazione, famiglio in tab con più contenuto, riposo lungo con evocazione attiva.

## 6. Riga Rigenerazione in Difese — OK
Effetto «Rigenerare» (spell effect Regenerate, rango 7-10, `Rigenerazione 15`) attivato dal picker effetti: la carta attiva dice «Rigenerazione 15 (disattivata da acido, fuoco)» e il riquadro «Resistenze e immunità» della Difesa mostra la riga «Rigenerazione (disattivata da acido, fuoco) 15» con fonte «Rigenerare». Nessun overflow. Nota estetica: la riga va a capo e il valore «15» cade sulla seconda riga (testo lungo in 351 px). Screenshot `p6-resist.png`.

## 7. Console
Con `launch()` sono state raccolte solo righe `[warning]` del validatore dev (`[proficiency] ... reaches expert/master at level ...`, rumore noto) e il warning `<meta name="apple-mobile-web-app-capable">` deprecato. Nessun `[error]` o `[pageerror]` visto sui percorsi 1-4 e 6 nell'unico confronto fatto (primo giro di p1, ricorsi con filtro `grep -v proficiency` vuoti). Per la strega/riposo (percorso 5) il log non è stato riletto. Non verificato in modo sistematico.

## Non verificato
Evocatore/eidolon; «Evoca…» e schede evocazione; riposo lungo con evocazioni; attivazione reale di una forma (solo anteprima); effetto non comune nel suggerimento; dialogo di stampa reale e PDF; console completa su 5; confronto a 1440.

## Fuori lista (una riga)
Dev server `vite --port 5182` avviato come task in background di questa sessione: va fermato (PID da cercare con `Get-CimInstance Win32_Process` su `port 5182`).
