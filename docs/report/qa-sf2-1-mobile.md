# QA SF2-1 (mobile) — report

- Coordinatore destinatario: Coord-A. Commit sotto prova: 87156ec6f (branch lavoro/seguiti-finali-2, worktree coordinamento-progetto-0e2de3).
- **Porta usata: 5183** (la 5181 indicata nel brief era già occupata da un Vite di un altro worktree, `hungry-hellman-e2e756`, PID 40076: non toccata). Dev server avviato da questa sessione, da fermare a fine lavoro.
- Viewport: 375x812 touch (mobile) salvo dove indicato; desktop 1440x900 dove richiesto (P4, P6, P7).
- Playwright 1.64.1 nello scratchpad; script e scatti in `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\d09480d9-5487-4d3e-93ec-20c65d1ae358\scratchpad\qa` (shots/, console.log).
- Gli «avvisi» sono letti con un MutationObserver su `.action-notice` (ogni span aggiunto = un avviso).

## Percorsi

### P1 — Campo Livello: bozza + trascinamento +→− + Invio/blur
- Fixture: `A-guerriero-rune-incorporate-L5.json` (PG L5), tab Creazione, mobile.
- Esito: **OK**
- Passi: 1) clic nel campo, digitato 9; 2) mouse giù su +, spostato su −, rilascio; 3) digitato 12 + Invio; 4) digitato 7 + blur (clic sul campo Nome).
- Atteso / osservato: livello 9 subito e un solo avviso / campo 9, salvato 9, avvisi = [«Livello 9: 26 scelte da fare»] (uno). Invio 12 → 12, un avviso. Blur 7 → 7, un avviso.
- Screenshot: shots/p1-*.png
- File sospetto: -
- Gravità: -

### P2 — Campo Livello: clic destro su +/−, Ctrl+clic
- Esito: **OK** (con il limite: in Chromium headless il menu contestuale non si vede, si verifica solo che il livello non cambi e che l'avviso sia uno)
- Passi: 1) bozza 9, clic destro su +, poi clic destro su −; 2) clic sul campo Nome (blur); 3) Ctrl+clic su + a livello 9; 4) bozza 3 + Ctrl+clic su +.
- Atteso / osservato: livello invariato dal clic destro e bozza applicata al blur / dopo i due clic destri il livello è 9 (la bozza è stata applicata dal blur provocato dalla pressione destra, mai 10 né 8), un solo avviso «Livello 9: 26 scelte da fare». Ctrl+clic + a 9 → 10, un avviso; con bozza 3 → 4 (3+1), un avviso.
- Screenshot: shots/p2-*.png
- File sospetto: -
- Gravità: -

### P3 — Campo Livello: bozza, + premuto, uscita/rientro, limiti 1 e 20
- Esito: **OK** (dopo aver neutralizzato un artefatto dello script, vedi F1)
- Passi: 1) bozza 9, mouse giù su +, fuori dal pulsante, rientro, rilascio su +; 2) idem ma rilascio fuori; 3) + premuto con rilascio su −; 4) bozza 9 + clic +, clic −, TAP su +, tocco altrove; 5) livello 20 con bozza 15; livello 1 con bozza 5.
- Atteso / osservato: rientro+rilascio → un avviso «Livello 10» / OK («Livello 10: 29 scelte da fare», 1 avviso, salvato 10; mentre il mouse è fuori il livello salvato resta 5). Rilascio fuori → «Livello 9» / OK (9, 1 avviso). Rilascio su − → 9 (applica la bozza, non scatta −), 1 avviso. Bozza 9 + clic + → 10; + clic − → 8; TAP su + → 10 (tutti 1 avviso); tocco altrove → 9. Livello 20: + disabilitato, con bozza 15 diventa attivo e dà 16. Livello 1: − disabilitato, con bozza 5 attivo e dà 4.
- Screenshot: shots/p3-d-bozza15.png
- File sospetto: -
- Gravità: -

### P4 — Comandante L1: riga «Tattiche base» e avviso di livello (mobile + desktop 1440)
- Fixture: nessun Comandante nei fixture → **creato dall'interfaccia** (desktop, Umano/Accolito/Comandante L1) e salvato come `commander-L1.json` nello scratchpad; il «folio pieno» è stato riempito dalla modale «Seleziona tattiche» (5 aggiunte) e salvato come `commander-L1-full.json`.
- Esito: **OK con una deviazione bassa (P4-b)**
- Passi: 1) mobile 375, tab Creazione: letta la riga; 2) riempito il folio; 3) desktop 1440x900, piano visibile: «+», poi «+» due volte; 4) «Nascondi piano» e stessi passi dalla barra in alto.
- Atteso / osservato:
  - «Tattiche base» → «0/5» a vuoto / OK («TATTICHE BASE | 0/5»); col folio pieno «5/5» / OK; il badge in cima scende da «8 scelte da fare» a «7» di conseguenza.
  - Avviso «Livello N: K scelte da fare» con K = badge / OK: L2 → 9 (badge 9), L3 → 11 (badge 11), L4 → 13 (badge 13).
  - «+» due volte di fila → un solo avviso del livello finale / **parziale**: con doppio clic e piano visibile un solo avviso («Livello 3: 11…»); con due clic separati di ~100 ms (piano visibile) o con doppio clic a piano **nascosto** compaiono due avvisi in sequenza («Livello 2: 9…» poi «Livello 3: 11…»): il secondo sostituisce il primo, ma un lettore di schermo li legge entrambi. Il livello finale è comunque corretto.
  - «Nascondi piano» → stesso K / OK (9 a L2 e 11 a L3, identici al badge a piano visibile).
- Screenshot: shots/p4-m-vuoto.png, p4-m-pieno.png, p4-d-L4.png, p4-d-piano-nascosto.png
- File sospetto (solo per P4-b): src/components/desktop/DesktopCharacterLayout.tsx:270-283 (l'effetto annuncia appena il piano è pronto: se il piano è nascosto lo costruisce subito per ogni livello, quindi nessun accorpamento)
- Gravità: bassa (P4-b)

### F2 (trovato sul percorso P4) — Selettore «Seleziona tattiche» in inglese nell'interfaccia italiana
- Esito: **KO**
- Passi: Comandante, mobile 375 (e stessa modale su desktop), Creazione → riga «Tattiche base» → modale.
- Atteso / osservato: nomi e descrizioni in italiano come sulla scheda («Coordinare le Manovre», «Ritirata Difensiva», «Radunarsi a Me!» sono tradotti in `actions.it.json`) / nel selettore le voci e il pannello di dettaglio sono in inglese («Coordinating Maneuvers», «Defensive Retreat», «Gather to Me!», «Naval Training», «Your instructions make it easier for you and your allies to swim…»).
- Screenshot: shots/p4-m-modale-pieno.png
- File sospetto: src/components/desktop/TacticBrowser.tsx (mostra `tactic.name`/`description` senza i nomi/descrizioni localizzati; vedi le chiamate a `useLocalizedName`/`useLocalizedDescription` nel pannello Tattiche)
- Gravità: media (testo inglese in IT con traduzione disponibile)

### F1 (trovato sul percorso P1-P3) — Toccare la tab già attiva fa rigiocare l'animazione di scorrimento al primo ridisegno successivo
- Esito: **KO** (difetto cosmetico fuori dalla lista dei percorsi)
- Passi: mobile, scheda aperta sulla tab Creazione; tocco sulla tab «Creazione» (già attiva, nessun effetto visibile); poi qualunque cambio di stato (clic su +, primo carattere digitato nel campo Livello). Misurato con `document.getAnimations()`: classe `mobile-slide-prev` assente a riposo, dopo il tocco sul + compare e `mobile-slide-prev` gira per 220 ms.
- Atteso / osservato: nessun movimento / tutto il pannello sfuma da opacità 0 e scivola da −40 px a 0 in 220 ms, al primo cambio di stato dopo il tocco sulla tab attiva (se ci si trova a premere un pulsante in quei 220 ms il bersaglio è spostato; nel mio script ha falsato un test di trascinamento).
- Causa probabile: `chooseTab` (MobileCharacterSheet.tsx:152-159) imposta `slideDirection.current` a `'prev'` anche quando `tab === activeTab` (l'indice non è «>»); `setActiveTab` con lo stesso valore non ridisegna, la classe viene applicata al ridisegno seguente.
- File sospetto: src/components/mobile/MobileCharacterSheet.tsx:152-153 (direzione vuota se la tab è già quella attiva)
- Gravità: bassa

## Ripresa (seconda sessione): porta 5185, script in `...\1605a888-1af4-4049-b8b6-5ef16b249bb2\scratchpad\qa` (prep.mjs deriva in memoria i PG; p5*.mjs)

### P5 — Tab Talenti: dettaglio a tutto schermo, swipe, «Modifica», due Assurance
- Fixture: derivato da `A-guerriero-rune-incorporate-L5.json` con due `assurance` (skill, liv. 2 Atletica e liv. 4 Furtività), mobile 375x812 touch, IT.
- Esito: **OK** (con una nota sul gesto «indietro» del browser)
- Passi: 1) tab Talenti, tocco su «Assicurazione (Atletica)»; 2) swipe orizzontale (CDP touchStart/Move/End) a sinistra e a destra sull'overlay; 3) «Modifica» su ciascuna delle due Assurance; 4) apro la seconda (Furtività), chiudo, cambio livello (+1 → 6, −2 → 4, −1 → 3, +3 → 6) tornando ogni volta in Talenti e riaprendo la seconda.
- Atteso / osservato:
  - dettaglio a tutto schermo / OK (`.detail-modal` 0,0 375x812; titolo «Assicurazione», sottotitolo con la scelta «Atletica»/«Furtività»; footer con «Modifica»).
  - swipe orizzontale non cambia tab / OK: tab attiva resta «Talenti» con swipe a sinistra, destra, dall'alto, dal basso, dal footer, breve. **Nota**: lo swipe verso DESTRA (partito da x=40) chiude il dettaglio: Chromium lancia la navigazione «indietro» (popstate subito dopo touchend, nessun gestore dell'app coinvolto) e `useBackToClose` chiude il dettaglio come previsto per il tasto Indietro. Non è un difetto dell'app; su un telefono vero il gesto indietro parte dal bordo.
  - «Modifica» apre lo slot giusto / OK: Atletica → «Talento di abilità – Livello 2», Furtività → «Talento di abilità – Livello 4» (filtro abilità presente). Esc chiude selettore e dettaglio, nessun resto aperto.
  - due Assurance, cambio livello → il dettaglio non salta sulla prima / OK: ogni riapertura della seconda mostra «Furtività» (a 6, 4, 6). A livello 3 la voce di livello 4 non è in lista (invariante builder: resta nei talenti, torna a 6).
  - Limite: con il dettaglio aperto (overlay a tutto schermo) il livello non si può cambiare dall'interfaccia, quindi il caso «aggiornamento del personaggio a dettaglio aperto» è coperto solo dal test di unità; qui verificato riaprendo dopo il cambio.
- Screenshot: shots/p5-dettaglio.png, p5-dopo-swipe.png, p5-modifica1.png, p5-modifica2.png
- File sospetto: -
- Gravità: -

### P6 — Slot incantesimi: icone + «n/m», anello di focus, Invio/Spazio, clic sul contatore, tooltip
- Fixture: `G-chierico-L5.json` (Fonte divina, 5 slot, rango 3) e `utente-test1-investigator-L5.json` derivato a livello 10 (`set.level: 10`: ha Eldritch Archer Dedication + Basic Eldritch Archer Spellcasting e Wizard Dedication + Basic Wizard Spellcasting, quindi gruppi d'archetipo con 1 slot per rango 1-3). Mobile 375x812 e desktop 1440x900, IT.
- Esito: **OK** (nessuna deviazione; una nota informativa sul Tab desktop)
- Passi: 1) tab Incantesimi, misura dei `.slot-icons` (icone e contatore sulla stessa riga, larghezza, overflow orizzontale della pagina); 2) Tab da tastiera fino alla prima icona-pulsante; 3) stile di focus su icona libera e su icona usata; 4) Invio e Spazio sull'icona; 5) clic sul contatore; 6) title/aria-label delle icone.
- Atteso / osservato:
  - icone + «2/3» senza andare a capo a 375 e 1440 / OK: Chierico «Fonte divina – Rango incantesimo 3» = 5 icone + «5/5», larghezza 99 px (375) / 113 px (1440), una sola riga (tutti i figli con lo stesso `top`), nessun overflow di pagina; i gruppi normali («3/3», «2/2») e quelli d'archetipo («1/1» ×3, una icona-pulsante ciascuno) idem a entrambi i viewport.
  - Tab fino alle icone → anello di focus visibile anche su icona usata / OK: `:focus-visible` vero, `outline: solid 3px rgb(255,255,255)` sia su icona libera sia su usata (scatto p6-inv-mobile-focus-usata.png: riquadro bianco attorno all'icona).
  - Invio/Spazio spende/ripristina / OK: Chierico 5/5 → Invio 4/5 → Spazio 3/5 (entrambi spendono perché l'icona col focus è ancora una libera: le usate stanno in coda, come dice l'etichetta); icona usata col focus + Invio → ripristina (3/5 → 4/5). Archetipo 1/1 → Invio 0/1 (focus resta sull'icona, ora «used») → Spazio 1/1.
  - clic sul contatore non fa nulla / OK (3/5 prima e dopo, 1/1 prima e dopo).
  - tooltip libera/usata / OK: libera «Slot disponibile: usa» (title = aria-label), usata «Slot usato: ripristina».
  - Nota informativa (non difetto): sul desktop a livello 10 il piano livelli precede gli incantesimi e servono ~150 Tab dal corpo pagina per arrivare alle icone d'archetipo (a 375 px ne bastano 17).
- Screenshot: shots/p6-chierico-m.png, p6-chierico-m-focus.png, p6-inv-mobile-focus-usata.png, p6-chierico-d.png, p6-inv-d.png
- File sospetto: -
- Gravità: -

### P7 — Finestra PF (HPManageModal) da tastiera: mobile (tab Difesa) e header desktop
- Fixture: Guerriero L3 derivato da `A-guerriero-rune-incorporate-L5.json` (`set.level: 3`). Mobile 375x812 e desktop 1440x900, IT.
- Esito: **mobile OK; desktop KO** (F3, la barra PF dell'header non è raggiungibile né apribile da tastiera)
- Passi: mobile: 1) tab Difesa, focus sul pulsante `.mobile-hp-bar` e Invio; 2) 25 Tab e 25 Maiusc+Tab; 3) Esc. Desktop: 1) ricerca di un controllo PF focalizzabile nell'header; 2) apertura col mouse per provare il resto; 3) 25 Tab, 25 Maiusc+Tab, Esc.
- Atteso / osservato:
  - mobile, aperta da tastiera il focus entra / OK: pulsante `BUTTON.mobile-hp-bar` («PF 38/38»), Invio apre, il focus passa al cursore «Regolazione veloce» (dentro il dialogo).
  - Tab/Maiusc+Tab circolano / OK mobile e desktop: 25 Tab e 25 Maiusc+Tab, il focus non esce mai dal dialogo (ordine mobile: Subisci 10, Subisci 5, Recupera 5, Recupera 10, PF personalizzati, PF temporanei, PF massimi −/campo/+, Chiudi).
  - Esc chiude / OK (mobile e desktop).
  - il focus torna al pulsante PF / mobile OK (`.mobile-hp-bar`); **desktop KO**: dopo Esc il focus è su `BODY`.
  - desktop, aperta da tastiera / **KO**: la barra PF è un `<div class="hp-bar-container" onClick>` senza `role`, `tabindex` né tasto; nell'header gli unici controlli focalizzabili sono «Riposo», «+Condiz.», «+Bonus». Da tastiera la finestra PF non si può aprire (da screen reader o solo tastiera nemmeno la si trova). Con il mouse la finestra funziona.
- Screenshot: shots/p7-mobile-aperta.png (la desktop è stata aperta col mouse: p7-desktop-aperta.png)
- File sospetto: src/components/desktop/SurvivalHeader.tsx:104-110 (`.hp-bar-container` è un div cliccabile; serve un `<button>` o `role="button" tabIndex={0}` con Invio/Spazio e `aria-haspopup="dialog"`, come fa `.mobile-hp-bar` in MobileCharacterSheet.tsx:380; il ritorno del focus al pulsante lo darebbe poi `useBackToClose`/chiusura se esiste un elemento focalizzabile)
- Gravità: media (accessibilità da tastiera dell'header desktop)

### P8 — Guerriero L3 al tavolo: 3 round (PF, Spaventato, Afferrato, riposo breve, ricarica, «Rimuovi» arma)
- Fixture: Guerriero L3 derivato da `A-guerriero-rune-incorporate-L5.json` (`set.level: 3`; per il caso «arma concessa» `equipment.5.grantedBy: "fleet"` sull'Accetta Fungicida; per il riposo breve Medicina addestrata data dall'interfaccia, riga «Addestramento abilità»). Mobile 375x812, IT. PF 38, CA 18.
- Esito: **OK** (nessun difetto; due note sul comportamento)
- Passi e osservato (valori letti dal DOM e da `localStorage`):
  - Round 1: finestra PF (tab Difesa) «Subisci 10 danni» + «Subisci 5 danni» → barra «PF 23/38», salvato 23. «Aggiungi condizione» → Spaventato valore 2 → CA 18 → 16, Tempra/Riflessi/Volontà +7 → +5 (penalità di stato a CA e TS, come da regola); compare «Rimuovi effetto» con − e +.
  - Round 2: tasto «−» (fine turno) → Spaventato 1, CA 17; «Rimuovi effetto» → CA 18, TS +7. «Recupera 5 PF» → 28/38. Afferrato → CA 16 (impreparato −2), nessun cambio ai TS; rimosso → CA 18.
  - Round 3: «Subisci 10» poi «Recupera 10» → 28/38. Spaventato 1 + Afferrato insieme → CA 15 (−1 −2). Riposo e recupero → «Riposo breve» = «Curare ferite» (finestra con CD, grado di successo, totale dadi): senza Medicina addestrata il menù CD mostra solo «—», «Applica curare ferite» resta disabilitato e compare «Richiede Medicina addestrata»; con Medicina addestrata (CD 15, Successo, dadi 9) con PF 18 e Ferito 1 → PF 27 e Ferito rimosso. Ricarica pagina (`page.reload`) con PF 28 + Spaventato 1 + Afferrato → stato identico (PF, condizioni, CA 15).
  - «Rimuovi» arma (tab Attacco): arma normale → rimossa subito, nessun `confirm()` (6 → 5 voci di equipaggiamento). Arma concessa (`grantedBy`) → `confirm()` «Concesso da un talento o da un'origine: Accetta Fungicida. Se lo elimini, NON ti verrà ridato. Continuare?»: annulla → resta (6), conferma → rimossa (5).
- Note: (1) «Riposo breve» da solo non azzera nulla (non ricarica PF né condizioni, a parte Ferito con Curare ferite): coerente con le regole, ma chi cerca un riposo breve «che ricarica» trova solo Curare ferite. (2) Il testo della conferma per l'arma concessa non mostra il nome della fonte tra parentesi perché la fonte del mio `grantedBy` inventato («fleet») non è una voce nota; con un talento reale compare.
- Screenshot: shots/p8-r1.png, p8-r2-afferrato.png, p8-r3-entrambe.png, p8-r3-riposo.png, p8-r3-reload.png, p8-curare.png, p8-rimuovi.png
- File sospetto: -
- Gravità: -

## Sintesi (completa, P1-P8)
- Percorsi coperti: 8 su 8. Esiti: P1 OK, P2 OK, P3 OK, P4 OK con deviazione bassa (P4-b), P5 OK, P6 OK, P7 mobile OK / desktop KO (F3), P8 OK. NON COPERTO: nessuno (il caso «aggiornamento del personaggio a dettaglio aperto» di P5 non è raggiungibile dall'interfaccia: coperto riaprendo dopo il cambio livello).
- Difetti trovati: **0 alti, 2 medi (F2, F3), 2 basse (F1, P4-b)**, 0 cosmetici.
  - F2 media: selettore tattiche del Comandante in inglese (TacticBrowser.tsx) — già in correzione.
  - F3 media (nuovo, P7): la barra PF dell'header desktop (`.hp-bar-container`, SurvivalHeader.tsx:104-110) è un div cliccabile, senza ruolo né tabindex: la finestra PF non si apre da tastiera e dopo Esc il focus finisce su `BODY`. Mobile (`.mobile-hp-bar`, button) corretto.
  - F1 bassa: tocco sulla tab attiva → animazione di scorrimento rigiocata al primo cambio di stato (MobileCharacterSheet.tsx:152) — già in correzione.
  - P4-b bassa: due «+» rapidi con piano nascosto (o separati ~100 ms) → due avvisi di livello in sequenza invece di uno (DesktopCharacterLayout.tsx:270-283) — già in correzione.
- Note non difetti: swipe verso destra su un dettaglio mobile lo chiude (gesto «indietro» di Chromium + `useBackToClose`); ~150 Tab dal corpo pagina per arrivare agli slot d'archetipo sul desktop a livello 10; «Riposo breve» = Curare ferite (non ricarica altro).
- Console: nessun errore; solo i `[proficiency]` del validatore di regole in dev e l'avviso `apple-mobile-web-app-capable` (noti, non legati ai percorsi). Vedi `console.log` nello scratchpad.
- Dev server: avviato dalla prima sessione sulla porta 5183 (fermato in precedenza o da fermare dal coordinatore: non verificato); questa ripresa ha usato la 5185 e l'ha fermata a fine lavoro.
- Anomalie fuori lista: due clic DOM sincroni su «+» nello stesso tick danno +1 invece di +2 (irrilevante per un utente umano, solo script).

### Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: dev-server-browser.md — la porta 5181 indicata dal playbook può essere già occupata da un Vite di un altro worktree (`netstat -ano | grep :5181`): scegliere un'altra porta (usata 5183).
- Lezione nuova: dev-server-browser.md — nel mobile, dopo un tocco sulla tab già attiva (o `mtab` di lib/helpers) il pannello rigioca 220 ms di slide al primo ridisegno: nei test di trascinamento attendere ≥ 600 ms prima di misurare coordinate.
- Candidato hook: `sed -i` su un file dello scratchpad → bloccato dall'hook (anche fuori dal repo): usare Edit.
- Lezione nuova (ripresa): dev-server-browser.md — un fixture seminato non rispecchia `skills[]` dopo il primo aggiornamento (la ricalcolazione le ricostruisce da zero): per dare un'abilità addestrata a un PG derivato usare la riga «Addestramento abilità» dell'interfaccia, non `set.skills.N.proficiency`.
- Lezione nuova (ripresa): dev-server-browser.md — nel desktop a livello alto il piano livelli precede il resto: `Tab` dal corpo pagina non raggiunge le icone slot in 150 pressioni (e un Invio a vuoto può aprire un modale di aumento caratteristica): partire dal controllo che precede le icone con `.focus()` + un Tab.
- Candidato hook: `cat >> file <<EOF` su `prep.mjs` nello scratchpad → bloccato dall'hook B5: usare Edit.
- Candidato strumento: un helper `lvlField/notices` per il campo Livello mobile e l'osservatore degli avvisi (`h.mjs`) potrebbe finire in `scripts/qa/` per le prossime QA.
