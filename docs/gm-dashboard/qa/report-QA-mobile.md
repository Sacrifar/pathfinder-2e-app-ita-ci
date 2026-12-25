# Report QA mobile fase 6 (branch lavoro/fase6-gm-dashboard, worktree del coordinatore)

- Porta: 5182 (dev server Vite, avviato da questa sessione; stato a fine lavoro: vedi in fondo)
- Viewport: 375x812 touch (`launch({mobile:true})`), 390x844 sui percorsi 5 e 6. Lingua IT. Profilo pulito (nessun PG seminato: i percorsi non ne hanno bisogno).
- Script e screenshot: cartella `.../scratchpad/qa/` (`shots/`, script `p*.mjs`); screenshot citati con percorso relativo a quella cartella.
- Tutte le prove di layout usano `overflow()` (scrollWidth vs innerWidth, ignorando elementi in contenitori con overflow-x gestito).

### P1 — Archivio creature
- Esito: OK con 3 difetti di layout/UX (nessuno bloccante)
- Passi: 1) `/gm/monsters?tab=archive` carica «6121 creature su 6121» 2) ricerche `goblin warrior` (3), `dragon -ancient -adult` (317), `zzzzzz` (0 + messaggio «Nessuna creatura corrisponde a ricerca e filtri.») 3) livello min 5 / max 2 → nota «Il livello minimo era maggiore del massimo: i due valori sono stati scambiati.» (31 risultati con «goblin») 4) «Azzera filtri» lascia la ricerca («goblin», 74) 5) min 3 + ricarica → ricerca «goblin» e min 3 restano (40) 6) livello gruppo 5: legenda a 5 pillole (colore + testo) e pillole con numero; 0, 21, 3.5 → bordo rosso (rgb 248,113,113), `aria-invalid=true`, messaggio «Scrivi un numero intero da 1 a 20. Il calcolo continua a usare 5.» 7) scorrimento fino in fondo della lista virtualizzata (244840 px): 0 sovrapposizioni su ~950 coppie di righe controllate, ultima riga «Liv. 25 / Treerazer» a filo del bordo del contenitore.
- Atteso / osservato: tutto come da lista; overflow orizzontale della pagina: nessuno in nessuno stato (iw=sw=375); target < 28 px: nessuno nei controlli dell'archivio. Osservazioni di layout:
  - (a) dopo lo scambio min/max i due campi continuano a mostrare «5» e «2» (la ricerca usa il valore scambiato, i campi no) — cosmetica/bassa. Screenshot: shots/p1-min5-max2.png
  - (b) su 375 px i filtri (Cerca, 2 livelli, 4 select, livello gruppo, legenda) occupano ~2,5 schermate: la lista è a ~1700 px dall'inizio della pagina — bassa. Screenshot: shots/p1-party5-list.png
  - (c) nomi lunghi tagliati con ellissi nella riga (es. «Animated Blade (PFS 3…», «Demonbred Bottlenose Dolphin»): voluto (overflow hidden), nessun nome intero leggibile a 375 senza aprire il dettaglio — cosmetica.
  - (d) con livello gruppo scritto a mano (5) l'etichetta dice «Auto: 5 · I colori…» (testo "Auto" anche se il valore è scritto dall'utente; profilo pulito, senza tabella di sessione) — da chiarire con il progetto, cosmetica.
- Screenshot: shots/p1-archivio-iniziale.png, p1-min5-max2.png, p1-party5-top.png, p1-party5-list.png, p1-party-0/21/3_5.png, p1-list-bottom2.png
- File sospetto: src/components/desktop/GMCreatureBrowser.tsx, stili gm (n.d. per il CSS)
- Gravità: cosmetica / bassa

### P2 — Statblock dall'archivio
- Esito: OK con 3 difetti di layout (nessuno bloccante)
- Passi: 1) Aapoph Granitescale: CA 24 con nota «(22 with shed scales)», PF 120, velocità «7,5 m», sensi «scent 9 m», sezione «Azioni e reazioni» con reazioni («Chipping Scales · Reazione», «Reactive Strike · Reazione»), nessun «ft/piedi» a schermo; avviso «Nomi e descrizioni sono in inglese…» presente 2) Dark Naga: blocco «Incantesimi» con «Incantesimi arcani spontanei CD 26, attacco +18» e «Incantesimi occulti innati CD 25, attacco +17»; clic su Blink → modale «Sfarfallio / Rango 4» con X di chiusura in vista, Esc la chiude 3) Angelic Chorus: righe «A volontà (4°)», «A volontà (3°)», «Costante (5°)» 4) clic rapido su 6 righe consecutive (goblin): lo statblock finale è quello dell'ultima cliccata («Goblin Warrior (PFS 1-01)»), mai la precedente.
- Atteso / osservato: come da lista. Overflow orizzontale: nessuno (aapoph, dark naga, blink, angelic).
  - (a) il pulsante «Tiro Segreto GM» accanto al titolo va a capo su 3 righe a 375 px («Tiro / Segr / eto GM»): testo spezzato a metà parola — bassa/media. Screenshot: shots/p2-aapoph-statblock.png
  - (b) i dadi cliccabili nel testo (`.gm-dice-link`, es. «1d4», «2d4») sono alti 18 px e larghi 26-29 px: sotto l'area di tocco consigliata (44 px) — media. Screenshot: shots/p2-darknaga-spells.png (il «1d4+1» in evidenza)
  - (c) su mobile il dettaglio compare SOTTO la lista (a ~1730 px dall'inizio) e dopo il clic su una riga la pagina non scorre: nessun feedback visibile finché non si scorre a mano (verificato: scrollY 832 prima e dopo il clic; il dettaglio parte a y=1731) — media/UX.
  - (d) bottoni dello statblock (Élite/Debole, Acrobatics +14…, Tira colpire +17/+12/+7) a capo e di dimensioni diverse ma tutti nel viewport; nessun testo tagliato (controllo `clipped` vuoto).
- Screenshot: shots/p2-aapoph-statblock.png, p2-darknaga-spells.png, p2-blink-dettaglio.png, p2-angelic.png
- File sospetto: src/components/desktop/GMMonsterStatBlock.tsx (Tiro Segreto GM), CSS .gm-dice-link / .gm-creatures-body
- Gravità: media (b, c), bassa (a)

### P3 — Élite/Debole
- Esito: KO sul layout (funzione OK)
- Passi: 1) archivio → Goblin Warrior → Élite → anteprima (livello -1→1, PF 6→16, CA 16→18, …) → «Salva Goblin Warrior (Élite) nel mio bestiario»: messaggio «Goblin Warrior (Élite) è stato aggiunto al tuo bestiario come copia modificabile.» e voce «Goblin Warrior (Élite) · Livello 1» nell'Editor 2) sul risultato dell'archivio il messaggio NON sparisce dopo 7 s (resta finché si cambia creatura: comportamento del codice dell'archivio, `copiedName`; il lista dice «~6 s», che vale per il bestiario) 3) nell'Editor: la copia Élite ha Élite e Debole disattivati con il motivo (testo visibile «Questa creatura è già élite o debole…» + title) 4) Goblin Warrior (liv. -1): Debole disattivato («Una creatura di livello -1 non può diventare più debole.») 5) copiata Aapoph Granitescale, nell'Editor → Debole → anteprima (6→5, PF 120→100, CA 24→22, nota CA…) → Salva: «Aapoph Granitescale (Debole) è stato aggiunto…», nuova voce nell'elenco (Mostri 3→4), l'originale resta; il messaggio sparisce entro 7 s 6) tab Combattimento: stessa barra Élite/Debole, anteprima identica.
- Atteso / osservato: funzione come da lista. DIFETTO DI LAYOUT (stesso in archivio, editor e combattimento): l'anteprima dell'aggiustamento (`.gm-adjust-preview` / `table.gm-adjust-changes`) allarga la pagina oltre i 375 px: scrollWidth 433 (Goblin Élite, archivio), 504 (Aapoph Debole, editor), 483 (Aapoph Élite, combattimento). Le righe lunghe della tabella («Abilità e bonus: Acrobatics +5, Athletics +2, …») escono dal pannello a destra e il pulsante principale «Salva … nel mio bestiario» va oltre il bordo destro (right = 433/460/504 px, in vista solo l'inizio del testo) → il pulsante di salvataggio non è raggiungibile/leggibile a 375 px senza scorrere la pagina lateralmente. «Annulla» è in vista. Dopo «Annulla» l'overflow dell'anteprima sparisce.
  - Altro difetto: nella tab Combattimento il select «Mostro selezionato» (`.gm-statblock-selector-card select`) è largo 354 px e va da x=45 a x=399 → scrollWidth 399 > 375 già prima di qualsiasi azione (overflow orizzontale permanente della tab, con 4 mostri in elenco).
- Screenshot: shots/p3-elite-anteprima.png (tabella e pulsante tagliati), shots/p3-editor-debole-preview.png, shots/p3-combat-elite-preview.png, shots/p3-combat-select-overflow.png
- File sospetto: CSS di `.gm-adjust-changes` / `.gm-adjust-actions` (tabella senza `table-layout:fixed`/`word-break`; il bottone con testo lungo senza `white-space: normal`), componente src/components/desktop/GMMonsterStatBlock.tsx; select in src/pages/GMMonstersPage.tsx (`gm-statblock-selector-card`)
- Gravità: alta (pulsante Salva fuori schermo + overflow di pagina, flusso principale della fase), media (select Combattimento)

### P4 — Tiri dello statblock
- Esito: OK con 4 note (nessuna bloccante)
- Passi: 1) Goblin Warrior, Dogslicer (agile): tre pulsanti «+7 / +3 / -1» (agile −4/−8 ✓), Shortbow (Letale d10): «+7 / +2 / -3» ✓; clic sui tre: il risultato compare inline («Tira colpire +7 = 12 +3 = 5 -1 = 4») 2) «Tira danno» → «Danno: 5»; «Critico» → «Critico: 6 (×2)», formula originale visibile nella riga («1d6 slashing») 3) Amalgamite (Warping Ray, Deadly-2d8): «Critico: 64 (×2)»; la nota «letale 2d8» compare solo nell'etichetta del pannello dadi («Amalgamite: Warping Ray - Danno critico (×2) · letale 2d8») e nel `title` del pulsante, NON nella riga inline 4) Prova semplice: CD 5 → «d20 11 contro CD 5: successo», CD 11 → «d20 3 contro CD 11: fallimento»; campo «Altra CD» parte con il valore 10 (non vuoto), svuotato / «abc» / 0 → «Tira» disattivato ✓, 15 → attivo, «d20 11 contro CD 15: fallimento» 5) dado cliccabile nel testo di un'azione (Aapoph, «1d4») → «1d4 (3)» inline.
- Atteso / osservato: funzione come da lista; nessun overflow orizzontale in nessuno stato. Osservazioni mobile:
  - (a) ogni tiro apre il pannello dadi a TUTTO SCHERMO (375x812, overlay `.dice-box-overlay` con pointer-events attivi) e NON si chiude da solo: resta (verificato 21 s) e intercetta ogni tocco sullo statblock finché non si preme la X (`.dice-box-close`). Per tirare tre colpi di fila l'utente deve chiudere il pannello ogni volta, e il risultato inline si vede solo dopo la chiusura — media (UX mobile; probabilmente voluto, ma da decidere). Screenshot: shots/p4-dice-overlay.png
  - (b) la nota «letale 2d8» (lista) non è visibile inline su touch: solo nel `title` (hover, assente su mobile) e nell'etichetta del pannello dadi — bassa/media. Screenshot: shots/p4-letale.png
  - (c) bersagli di tocco: pulsanti «CD 5» 103x46, «Tira» 96x46, campo 66x40 (ok); dadi cliccabili nel testo 18 px di altezza (già in P2).
  - (d) il valore predefinito 10 nel campo «Altra CD» non è «vuoto» come dice la lista: il caso «campo vuoto» si prova cancellando il 10 (funziona).
- Screenshot: shots/p4-goblin-attacco.png, p4-danno-critico.png, p4-prova-semplice.png, p4-dado-testo.png, p4-letale.png, p4-letale-dadi.png, p4-dice-overlay.png
- File sospetto: src/components/desktop/GMMonsterStatBlock.tsx (nota deadly solo in title), DiceRoller overlay (n.d. file)
- Gravità: media (a), bassa (b, c, d)

### P5 — Ricerca rapida (375 e 390 px)
- Esito: OK (la ricerca); l'overflow della pagina che compare in questa tab è del select dello statblock (vedi P3), non della ricerca
- Passi (identici a 375 e 390): 1) tab «Tavolo di Gioco & Combattimento», ricerca rapida: «palla di fuoco» → Incantesimo «Palla di Fuoco» (rango 3), «spaventato» → Condizione «Spaventato», «magic missile» → «Sbarramento di Forza» (EN→Force Barrage ✓), «a» → Talento «A Corto di Personale» con nota «14662 corrispondenze: mostrate le prime 50. Restringi la ricerca per ridurle.», `zzzzqqq` → «Nessun risultato per "zzzzqqq".» 2) tastiera su «fuoco» (108 corrispondenze): Giù → «Fuoco alle Polveri!», Giù → «Fuoco Appiccicoso», Su → torna a «Fuoco alle Polveri!», Invio → il dettaglio diventa «AZIONE / Fuoco alle Polveri!», Esc → pannello richiuso (aria-expanded=false, torna il suggerimento iniziale), riscrivere «palla» → il pannello riappare con i risultati 3) posizione: il pannello (y 659-1561) sta SOPRA lo statblock (y da 1805), `position: static`: non lo copre.
- Atteso / osservato: come da lista. Il pannello dei risultati ha righe alte e a tutta larghezza (ottimo per il tocco), nessun target < 28 px, nessun testo tagliato dentro la ricerca. `overflow()`: a 375 sw=399, a 390 sw=399, sempre per un solo elemento: `SELECT` «Mostro selezionato» (354 px, x 45-399) fuori dal viewport, già riportato in P3 (non causato dalla ricerca).
  - Nota: la ricerca rapida è in cima alla tab e lo statblock 2 schermate più sotto: con un risultato aperto l'utente non vede lo statblock senza scorrere (voluto per mobile, annotato solo).
- Screenshot: shots/p5-375-palla.png, p5-375-palla_di_fuoco.png, p5-375-a.png, p5-375-zzzzqqq.png, p5-390-*.png
- File sospetto: n.d. per la ricerca; select: src/pages/GMMonstersPage.tsx (`gm-statblock-selector-card`)
- Gravità: nessuna per la ricerca

### P6 — Cheat sheet (375 e 390 px)
- Esito: OK (con 2 note minori)
- Passi (identici a 375 e 390): 1) apertura dal pannello (tab Combattimento, pulsante «Cheat sheet»): modale a schermo intero (375x812 / 390x844, left 0, top 0), titolo, ricerca, indice a strip orizzontale (14 voci, scorre in orizzontale: `overflow-x:auto`, 1968 px di contenuto), pulsante chiudi 32x32 a destra 2) indice che evidenzia la sezione mentre si scorre: inizio «CD per livello», a metà «Forzare», in fondo «Prova semplice» ✓ 3) ricerca «caduta» → solo la sezione «Caduta»; «zzzz» → «Nessuna voce corrisponde a «zzzz».» ✓ 4) sezione Caduta: «circa 1,7 per ogni metro, cioè 1 ogni 0,6 m…», tabella 3 m → 5 … 450 m → 750; nessun «ft/piedi/feet» ✓ 5) prova semplice (Occultato CD 5 / Nascosto CD 11 / Altra CD, «Tira la prova semplice» 221x40): esito «d20 N contro CD 11: successo/fallimento» e riga nel registro/pannello dadi con etichetta «Prova semplice, CD 11» ✓ 6) «Cancella tutti i tiri» nel pannello dadi: l'esito nel cheat sheet resta e il modale resta aperto ✓ 7) clic su testo non focalizzabile (focus su BODY) poi Esc → il modale si chiude ✓ 8) riaperto: 45 pressioni di Tab restano sempre dentro il modale (0 fuori) ✓; Esc chiude e il focus torna al pulsante di apertura ✓ 9) tabelle: 11 tabelle in `div role=region tabindex=0`; quelle larghe («Livello rispetto al gruppo» 676, «Porte, muri e saracinesche» 659, «Guadagnare reddito» 645 px) scorrono DENTRO la tabella (wrapper 351/364 px, `overflow-x:auto`, scrollLeft 296 provato), la pagina del modale non scorre in orizzontale; in «Guadagnare reddito» la prima colonna è `position: sticky`, intestazione «LIVELLO» e celle allineate (left 13 px entrambe) ✓.
- Atteso / osservato: come da lista. Il solo overflow riportato da `overflow()` (sw 399) è il select di P3 della pagina SOTTO il modale, non del cheat sheet.
  - (a) con la colonna fissa e lo scorrimento, accanto alla colonna «Livello» restano visibili frammenti delle colonne scorse («RTO», «o») — comportamento tipico di una colonna sticky, cosmetica. Screenshot: shots/p6-375-reddito-scroll.png
  - (b) l'esito della prova semplice può cambiare dopo il tiro: letto a 3,5 s «d20 14 contro CD 11: successo», dopo la chiusura del pannello dadi lo stesso esito risultava «d20 3 contro CD 11: fallimento» (a 375 px; a 390 px invariato 14) — il risultato sembra assestarsi con l'animazione dei dadi 3D; da confermare (vedi anomalie fuori lista).
  - (c) pulsante chiudi 32x32 px, sotto i 44 px: bassa.
  - (d) con la ricerca «prova semplice» l'indice evidenzia «Morte e morente» mentre il corpo mostra «Prova semplice» in fondo (scroll sincronizzato solo allo scorrimento manuale?) — cosmetica.
- Screenshot: shots/p6-375-aperto.png, p6-375-scorrimento.png, p6-375-search-caduta.png, p6-375-search-zzzz.png, p6-375-caduta.png, p6-375-flat.png, p6-375-flat-roll.png, p6-375-reddito-0.png, p6-375-reddito-scroll.png (e i corrispondenti p6-390-*)
- File sospetto: src/components/desktop/GMCheatSheet.tsx (n.d. per i punti sopra)
- Gravità: bassa/cosmetica

### P7 — Incontri preparati (tab «Incontri» in Combattimento, raggiungibile senza accesso)
- Esito: OK (funzione), con difetti minori di layout/testo
- Passi: 1) Nuovo incontro con nome vuoto → «Scrivi un nome per l'incontro.», editor resta aperto ✓ 2) nome «Imboscata nel bosco», 2× Aapoph Granitescale con nota, pericolo «Trappola a lame» liv. 3 Semplice, appunti → Salva → voce in elenco («2 creature · 1 pericoli»); «Avvia nella sessione» disattivato senza sessione (messaggio «Per avviare un incontro apri prima una sessione…») 3) Duplica → «Imboscata nel bosco (copia)» ✓ 4) Rinomina → «Rinominato QA» ✓ 5) Elimina con conferma «Eliminare «…»? Non si può annullare.» (Elimina 44 px, Annulla 46 px) ✓ 6) Esporta su file → `dl/pf2e-gm-library-2026-11-15.json` (17443 byte, JSON valido: kind, version, exportedAt, monsters 4, encounters 2) ✓ 7) Importa lo stesso file → anteprima «Creature: 0 nuove, 0 diverse…, 4 già identiche. Incontri: 0 nuovi… 2 già identici. Niente da importare» ✓ 8) file modificato (1 incontro nuovo + 1 con nota diversa): anteprima «Incontri: 1 nuovi, 1 diversi dai tuoi, 1 già identici» con pulsanti «Importa solo i 1 nuovi» / «Importa e sovrascrivi i 1 diversi» / «Annulla»; «solo nuovi» → «Importazione fatta: 1 nuovi, 0 sovrascritti.» e la nota dell'esistente NON cambia; poi «sovrascrivi» → «1 nuovi, 1 sovrascritti» e la nota diventa «NOTA MODIFICATA nel file» ✓ 9) file non JSON (e .txt) → «Questo file non è un JSON valido, quindi non può essere una copia di quest'app. Non è stato importato nulla.» ✓
- Atteso / osservato: funzione come da lista. Layout:
  - (a) «1 pericoli», «1 nuovi», «1 diversi»: plurali non gestiti (testo) — cosmetica. 
  - (b) nell'editor i campi «Nome», «Nota», «Nome (facoltativo)», «Quante», «Livello del pericolo» sono alti 25 px (267x25 / 80x25): sotto l'area di tocco consigliata — bassa/media. Screenshot: shots/p7-editor-compilato.png
  - (c) l'anteprima d'importazione e i pulsanti stanno a ~1900-2000 px dall'inizio della pagina (sotto la lista): dopo la scelta del file la pagina non scorre all'anteprima — bassa/UX. Screenshot: shots/p7-import-modificato.png (pulsanti 54-321 px: in vista orizzontalmente, nessun taglio)
  - (d) overflow della pagina 399 px in tutti gli stati: sempre il select «Mostro selezionato» di P3, non l'editor (select dell'editor 54-353 px, in vista).
- Screenshot: shots/p7-incontri-vuoto.png, p7-nome-vuoto.png, p7-editor-compilato.png, p7-lista-1.png, p7-duplica-editor.png, p7-import-anteprima.png, p7-import-modificato.png, p7-dopo-solo-nuovi.png, p7-non-json.png, p7-elimina-conferma.png
- File sospetto: src/components/desktop/GMEncounterLibrary.tsx, GMEncounterLibraryBackup.tsx (stringhe i18n gm.enclib.* senza plurale); CSS .gm-encounter-field
- Gravità: bassa

### P8 — Regressioni e console
- Esito: OK
- Passi: 1) `/gm/monsters` (profilo pulito, mobile): nessun `console.error`/`pageerror` né avvisi (a parte i noti `[proficiency]` dei validatori dev) prima e dopo aver aperto l'archivio 2) rete: prima di aprire l'archivio vengono richiesti solo `gm-creatures.css`; l'indice (`creature-index.generated.js`, `creatureIndex.ts`, `creatureSearch.ts`, `GMCreatureBrowser.tsx`) parte solo dopo il clic su «Archivio creature» ✓ 3) `/browse` (stirpi) si carica, tab «Talenti»: 6486 risultati, filtri Livello/Tipo/Rarità, ricerca «toughness» → 1 risultato «Robustezza», clic → modale di dettaglio «Robustezza / Livello 1 / Generale» ✓, Esc chiude; nessun overflow orizzontale; nessun errore in console.
- Screenshot: shots/p8-browse.png, p8-browse-talenti.png, p8-browse-ricerca.png, p8-browse-dettaglio.png
- Gravità: nessuna

## Difetti trasversali emersi (priorità per il coordinatore)
1. **ALTA** — l'anteprima Élite/Debole (archivio, editor, combattimento) allarga la pagina a 433-504 px e spinge il pulsante «Salva … nel mio bestiario» fuori dallo schermo (P3).
2. **MEDIA** — nella tab Combattimento il select «Mostro selezionato» (354 px) esce dallo schermo: overflow orizzontale permanente di 24 px a 375/390 px (P3, P5, P6, P7).
3. **MEDIA** — le 3 tab principali (`.gm-mode-tab`: «Tavolo di Gioco & Combattimento», «Editor Bestiario», «Archivio creature») hanno `overflow:hidden` e il testo più largo del box (scrollWidth 186>130, 132>84, 129>89): etichette TAGLIATE a 375 px («Tavolo di G… & Combattim…»). Screenshot in qualunque shot p7-import-modificato.png / p1-archivio-iniziale.png.
4. **MEDIA** — dettaglio dell'archivio sotto la lista senza scorrimento automatico (P2c); dadi cliccabili nel testo alti 18 px (P2b); pannello dadi a schermo intero che resta aperto e blocca i tocchi (P4a).
5. **BASSA** — «Tiro Segreto GM» a capo su 3 righe (P2a); campi dell'editor incontri alti 25 px (P7b); plurali (P7a); valori min/max non scambiati nei campi (P1a); nota letale solo nel title (P4b).

## Anomalie fuori lista (una riga l'una, non indagate)
- Il totale mostrato nel pannello dadi non coincide con quello inline letto subito dopo il tiro (es. inline «+3 = 5» vs pannello «TOTALE 17 +3»; prova semplice 14→3 cambia da successo a fallimento a 375 px): sembra che il risultato inline si aggiorni quando i dadi 3D si fermano; da verificare (potrebbe essere artefatto del Chromium headless).
- Attacco di Amalgamite: tratti «Deadly-2d8», «Range 30 m» non tradotti in IT (mentre Goblin Warrior mostra «Letale d10», «Incremento di gittata 18 m»).
- `/browse` (lista stirpi) mostra «HP 8» in IT (D3, già noto).
- Il livello gruppo scritto a mano mostra «Auto: 5 · …» (P1d).
- `/browse/feats` (URL diretto) non esiste: la pagina resta sulle stirpi (probabilmente voluto: le categorie sono tab).

## Non verificato
- Sessione GM remota e qualsiasi percorso che richieda l'accesso Google (fuori lista).
- Nessun PG seminato: niente prove sulle schede.
- Il QA è stato in dev mode su Chromium headless (rete e animazioni dadi 3D più lente che in produzione); 360 px e rotazione non provati.
- Il controllo «tabella Guadagnare reddito» è stato verificato a 375 e 390; P1-P4, P7, P8 solo a 375.

## Chiusura
- Porta 5182: dev server avviato da questa sessione (task in background); fermato a fine lavoro (vedi nota nel messaggio al coordinatore). Chromium: ogni script chiude il contesto in `done()`; profili in `qa/m1`, `qa/m8`.
