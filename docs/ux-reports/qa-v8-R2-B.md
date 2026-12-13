# QA v8 – R2-B (solo report)

Ambiente: build di produzione `dist-final` servita con `vite preview` (porta 5502), Chromium 1366x768, `serviceWorkers: 'block'`, lingua IT, profilo nuovo. Fixture: Horatio (Investigatore L6/L10/L20, importato da Pathbuilder); Cineticista L5 e Taumaturgo L7 costruiti dalla UI. Nessun file sotto `src/` modificato. Gli errori `Service worker registration failed` in console sono un artefatto di `serviceWorkers: 'block'` e sono stati ignorati; nessun altro `console.error`/`pageerror` in tutte le sessioni.

Riepilogo: **HIGH 1, MEDIUM 2, LOW 4**.

## Problemi

### HIGH-1 – Modale talenti di classe/archetipo: 1–4 s di blocco all'apertura e a ogni filtro
- Passi: Horatio, aprire uno slot "Talento di classe" o "Archetipo gratuito" (livello 4+); poi scrivere nella ricerca o cambiare il filtro livello.
- Atteso: apertura e filtro in ~100–200 ms, come negli slot abilità/generale.
- Osservato (misura in pagina, click → 2 frame):

| Slot | Apertura | Note |
|---|---|---|
| Classe L4 / Archetipo L4 | ~0,9–1,0 s | |
| Classe L6 / Archetipo L6 (con Eldritch Archer / Scrollmaster) | ~1,5 s | sheet L6 |
| Classe L8 → L20 | 2,1 s → 4,0 s | cresce col livello dello slot (sheet L20) |
| Talento di abilità (qualsiasi livello) | 76–200 ms | OK |

  Nel modale classe di Horatio L20 (slot "Lancio di Incantesimi Base del Mago", ~300 voci) **ogni tasto digitato nella ricerca blocca il thread principale ~2 s**; lo stesso per filtro livello e "Svuota ricerca". "Nascondi non disponibili" non è stato misurato su questo slot. Il confronto sugli slot abilità dà 160–200 ms per le stesse azioni.
- Il blocco si vede anche dopo la chiusura: il click successivo su un'altra scheda attende lo stesso tempo (nessun long task registrato dal PerformanceObserver, ma gap di frame di 1,3–1,5 s).
- Ipotesi (non verificata nel codice): il calcolo dei prerequisiti al livello dello slot (`characterAtLevel` + `checkFeatPrereqs`, fix R5) viene rifatto per ogni voce a ogni render del modale, e non solo una volta per slot.
- Collegamento con la segnalazione utente (punto 4): il "menu che a volte si blocca ma il filtro funziona" è molto probabilmente questo congelamento: la lista non risponde, poi il filtro si applica con 2 s di ritardo. Non ho trovato nessun altro difetto del menu (vedi punto 4).

### MEDIUM-1 – Dopo toggle situazionale e cambio livello il thread resta bloccato ~250 ms
- Passi: Horatio L6/L10/L20, spuntare un effetto situazionale o premere livello −/+.
- Osservato: il feedback sincrono è rapido (handler 37–58 ms, badge livello aggiornato al primo frame, ~50–80 ms) ma ~300 ms dopo il click parte un blocco di 250–290 ms (gap frame 250–261 ms; long task 190–290 ms su L6, 250–290 ms su L10/L20; su L10/L20 ne compare uno anche da 57–94 ms). Succede anche per il semplice toggle di un checkbox, che non cambia il piano.
- Stato stantio: scendendo di livello (10→9) le card `future` risultano 63 al primo frame e 62 dopo la ricomputazione differita (una card in ritardo di ~270 ms). Salendo, i valori coincidono subito. Nessun flicker osservato (cambiamenti monotoni, un solo salto).
- La scheda resta reattiva nel senso che il clic viene registrato e dipinto subito; un secondo clic nei ~250 ms successivi viene però messo in coda.

### MEDIUM-2 – Ordine "Nome A-Z" nei modali talenti calcolato sul nome inglese
- Passi: IT, aprire "Talento di classe" di Horatio; ordinamento predefinito "Nome A-Z".
- Osservato: "Dedizione dell'Acrobata, Scoperte Alchemiche, Dedizione dell'Alchimista, Dedizione del Duellante Aldori, Dedizione dell'Addestratore di Animali, Dedizione dell'Animista, Incantesimo della Scuola Arcana, Dedizione dell'Archeologo, …": ordine alfabetico dei nomi inglesi (Acrobat, Alchemical Discoveries, Alchemist, Aldori Duelist, Animal Trainer, Animist, Arcane School Spell, Archaeologist…).
- Atteso: ordine alfabetico del nome visualizzato in italiano (le "Dedizione di/del …" andrebbero ordinate per il sostantivo, o almeno coerentemente con ciò che l'utente legge). Rende difficile scorrere la lista. Stesso comportamento nello slot di Taumaturgo.

### LOW-1 – Escape non chiude i modali di dettaglio
- Passi: scheda Cineticista, cliccare "Impulsi" (modale di dettaglio), premere Esc.
- Osservato: il modale resta aperto (si chiude solo con ×). Il `PlanChoiceModal` gestisce Esc, ma i `detail-modal` no.
- Atteso: coerenza con gli altri modali.

### LOW-2 – Offset di scorrimento della lista non azzerato dopo filtro
- Passi: aprire un modale talenti, scorrere la lista (scrollTop 600), poi applicare filtro livello o ricerca.
- Osservato: lo `scrollTop` resta quello di prima (es. 1000 con lista che passa a 2506 px; ricerca + livello su "talento generale" L3: da 1000 a 1300). Con liste molto corte la vista parte dal fondo.
- Atteso: tornare in cima quando cambia il filtro.

### LOW-3 – Terminologia Cineticista non uniforme
- "Doppio portale" (opzione di scelta) vs "portale doppio" (testo della descrizione); "Aria: Giunzione aura" come nome opzione, mentre lo slot si chiama "Giunzione del Portale".
- "Portale cinetico" è usato in modo coerente nella UI (titoli, slot "Portale Cinetico — Scelta/Elemento 1/Talento Impulso"). Il termine "implemento" nel Taumaturgo è coerente ("Implemento — Scelta", "Potenziamento dell'implemento", "Adepto dell'implemento", "Secondo implemento").

### LOW-4 – Contatore addestramenti abilità oltre il massimo (Horatio)
- Modale "Addestramento abilità" (L1): "Selezionate: 10/8". Probabilmente effetto dell'import Pathbuilder (abilità da più fonti), non verificato se per costruzione. Segnalato come osservazione.

## Esito per punto richiesto

1. **Prerequisiti al livello dello slot (fix R5): OK.**
   - Horatio L6 e L20 con Eldritch Archer e Scrollmaster rimossi: nello slot "Talento di classe" L6 "Dedizione dell'Arciere Arcano" è selezionabile (non `prereq-unmet`); nello slot "Archetipo gratuito" L6 "Dedizione del Maestro di Pergamene" è selezionabile. Stesso risultato con scheda a livello 20.
   - Scheda a 20, slot abilità L2: 151 voci, **nessuna** con livello ≥ 7 sbloccata; nello slot abilità L20 sono sbloccate 25 voci di livello 7–15 (es. "Guida Leggendaria", "Teoria Unificata").
   - Scheda a 5: il piano mostra lo slot di livello 6 ma non è cliccabile (come previsto).
   - Builder-mode: Horatio L6 portato a 4 e di nuovo a 6: l'elenco `feats` in localStorage (featId@livello) è identico prima, dopo la discesa e dopo la risalita. Nessuna scelta cancellata.
   - Non verificato: i casi negativi (Politics Lore solo addestrato, armi non expert), perché il ricalcolo riderivava le competenze dai progressi e le modifiche alla fixture venivano sovrascritte; nessun personaggio alternativo costruibile in tempo ragionevole dalla UI. Quindi non ho confermato che il prerequisito **blocchi** quando non è soddisfatto (solo il caso positivo e il caso "slot basso non sblocca livelli alti").
2. **Prestazioni (fix R6):**
   - Tab Talenti/Azioni: 20–41 ms click→ritorno (Horatio L6/L10/L20), frame successivi 6–11 ms. Altre tab (Difesa, Incantesimi, Dettagli, Armi): 23–57 ms. Nessun long task. Caricamento iniziale scheda: 2,2–2,5 s.
   - Toggle situazionale e livello ± : vedi MEDIUM-1 (primo feedback ~50–80 ms, poi blocco differito 250–290 ms).
   - Apertura modali talento per slot: vedi HIGH-1.
3. **Cineticista e Taumaturgo (costruiti da zero dalla UI):** nessun errore in console.
   - Cineticista L5: scelta "Portale singolo", elemento Aria, 2 impulsi (Boomerang Aereo, Cuscino d'Aria), "Soglia del Portale — Scelta" → "Espandi il portale", poi "Giunzione del Portale" (Aria: Giunzione aura) e "Talento Impulso" (Quattro Venti): tutto assegnabile; i dettagli "Impulsi", "Soglia del Portale", "Esplosione Elementale" si aprono con testo italiano coerente. Non provato: doppio portale e Cineticista a livelli 9+.
   - Taumaturgo L7: "Implemento — Scelta" (Amuleto) e 3 talenti di classe assegnati; slot "Adepto dell'implemento" presente al 7. Non aperto il modale dedicato ThaumaturgeModal; la scelta "Taumaturgo — Abilità di classe" non è stata completata (select con 4 opzioni, funziona come `<select>`).
4. **Menu a scorrimento della scelta skill:** nessun difetto riproducibile nel `<select>` del `PlanChoiceModal` (4 opzioni per il Taumaturgo; nessuno slot di Horatio ha > 20 opzioni, quindi il campo di ricerca del select non è comparso). Il modale "Addestramento abilità" è una griglia di pulsanti, il modale "Aumento abilità" una lista di pulsanti (scorre). Il comportamento "bloccato ma il filtro funziona" è spiegato da HIGH-1: ricerca e filtro nei modali di classe/archetipo bloccano ~2 s per tasto. La rotella scorre correttamente in 4 slot diversi (abilità, generale, stirpe, archetipo gratuito), anche con filtro attivo.

## Non verificato
- Casi negativi dei prerequisiti (vedi sopra).
- Doppio portale del Cineticista e livelli oltre il 5; ThaumaturgeModal e Taumaturgo a 9+.
- Viewport mobile e lingua inglese.
- Il dev server non è stato usato (Node 24): tutte le misure sono sulla build `dist-final` fornita; i tempi su dev server possono differire.
- Misure di tempo prese in Chromium headless con GPU software, su una singola macchina: usare i numeri come ordini di grandezza, non come soglie assolute.
