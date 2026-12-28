# QA v8 – R3-V1 (solo report: ripetizione di R2-B / R2-C dopo i fix)

Ambiente: build di produzione `dist-v8b` servita con `vite preview` (porta 5601), Chromium 1366x768 (Playwright, un solo browser, `serviceWorkers: 'block'`), lingua IT (un passaggio EN), profilo nuovo a ogni script. Nessun file sotto `src/` toccato; unico file scritto nel repo: questo report. Script e log in `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\5432afdf-14c4-4cd6-8891-277c633b91ea\scratchpad\` (`b1.mjs` prestazioni, `b2/b3.mjs` blocchi, `b4/b5.mjs` prerequisiti/ordine/scroll, `b7/b10/b12.mjs` Cineticista/Taumaturgo, `b15.mjs` EN/browse).
Fixture: Horatio (Investigatore, import Pathbuilder, `horatio-6/10/20`) + personaggi **sintetici** clonati dal template di Horatio (stessa procedura di R2-C: stessi punteggi/abilità, talenti vuoti, `classId` cambiato): Guerriero L10, Mago L10, tre Guerrieri con Dedizione del Mago per i casi dei prerequisiti, Cineticista L10 e Taumaturgo L10 (questi due riempiti dalla UI, slot per slot, fino al livello 10). Il contatore "Selezionate: 9/6 – 10/6" in "Addestramento abilità" dei sintetici è un artefatto della clonazione (abilità copiate da Horatio), non conteggiato.
Console: 0 `console.error`/`pageerror` in tutti gli script (ignorato solo "Service worker registration failed", artefatto del blocco SW).

## Riepilogo: HIGH 0 – MEDIUM 3 – LOW 5

## 1) HIGH-1 (prestazioni modali talento): RISOLTO

Misure click → 2 frame (ms), build `dist-v8b`, IT. Slot "Talento di classe" / "Archetipo gratuito" (righe nel modale):

| Scheda / slot | Apertura | Ricerca "sp" (2 tasti) | Svuota | Filtro livello | Nascondi non disp. | Click riga | Click "Seleziona" |
|---|---|---|---|---|---|---|---|
| H-6 L4 classe (253) | 233 | 74 | 77 | 48 | 49 | 95 | 434 |
| H-6 L4 archetipo (229) | 130 | 51 | 53 | 38 | 42 | 65 | 420 |
| H-10 L4 classe | 167 | 85 | 102 | 65 | 73 | 171 | 736 |
| H-10 L4 archetipo | 149 | 56 | 57 | 43 | 44 | 94 | 581 |
| H-10 L8 classe (299) | 203 | 75 | 76 | 48 | 50 | 95 | 520 |
| H-10 L8 archetipo (262) | 197 | 69 | 65 | 61 | 42 | 90 | 531 |
| H-20 L4 classe | 160 | 63 | 63 | 46 | 55 | 82 | 557 |
| H-20 L4 archetipo | 147 | 68 | 64 | 42 | 49 | 88 | 554 |
| H-20 L8 classe | 174 | 61 | 64 | 44 | 48 | 74 | 552 |
| H-20 L8 archetipo | 161 | 56 | 58 | 38 | 47 | 87 | 565 |
| **H-20 L20 classe (300)** | **177** | 69 | 52 | 48 | 50 | 64 | 562 |
| **H-20 L20 archetipo (296)** | **191** | 68 | 64 | 49 | 48 | 94 | 545 |

- Apertura 130–233 ms (max 233 su H-6 L4, prima apertura a freddo), contro 0,9–4,0 s in R2-B; nessuna crescita col livello (L20: 177/191 ms). Atteso <300 ms: OK. Ricerca/filtro/hide ~40–100 ms (erano ~2 s per tasto). Click riga 64–171 ms (atteso ~50, ok; unico 171 ms = H-10 L4 classe, cold). "Seleziona" 420–736 ms, mai >1 s (atteso ~570).
- Appunto: il "Seleziona" è la parte più lenta (~0,55 s, include ricalcolo + chiusura); nessuna segnalazione, solo da monitorare.

## 2) MEDIUM-1 (blocco dopo toggle/livello): PERSISTE (livello ± peggiore di R2-B su L10/L20)

Gap massimo tra frame con un rAF loop attivo, 1,2 s di osservazione, Horatio:

| Azione | L6 | L10 | L20 |
|---|---|---|---|
| Livello − | gap 293 ms (long task 77+292) | gap 489 (+143) (long task 141+485) | gap 522 (+196) (long task 191+519) |
| Livello + | 270 (71+270) | 478 (+123) (118+474) | 529 (+175) (169+525) |
| Toggle stato (es. "Colpo Incantevole", "Inseguire una Traccia") | 273 | 328–417 (L20: 417, 328) | |
| Checkbox situazionali ("+1 Stato", "+2 Circostanza"…) | ~10 ms, nessun long task | ~10 ms | ~10 ms |

Il feedback sincrono (handler) è rapido, ma subito dopo parte un long task 270–530 ms (R2-B: 250–290 ms). Sui livelli alti (L10/L20) è quasi raddoppiato. I checkbox *situazionali* puri sono a posto; i toggle che cambiano lo stato del personaggio (attivazione del talento) e il cambio livello no. Gravità invariata: **MEDIUM** (nessuna perdita di dato, solo scatti).

## 3) Prerequisiti al livello dello slot

Casi positivi e negativi verificati (Guerriero sintetico L10 con "Dedizione del Mago" a L2, nello slot "Archetipo gratuito"):
- **Negativo OK**: senza Arcana di Base, "Arcana Avanzata" ha classe `prereq-unmet`, tooltip/dettaglio "⛔ Prerequisiti mancanti: Arcana di Base" e "Seleziona" **disabilitato**. Con Arcana di Base a L4 (`qa-fig-pos`) "Arcana Avanzata" a L6 è selezionabile e "Arcana di Base" risulta "già selezionato".
- Altri negativi (Guerriero/Mago, L4 e L8, classe e archetipo): "Chi Bara Prospera → Colpo Sporco", "Colpo Triplo → Colpo Doppio", "Dedizione del Barbaro → Forza +2", "Danza d'Incantesimi di Helt → esperto in Intrattenere" ecc.: tutti segnati, con motivo, "Seleziona" disabilitato; le righe soddisfatte lo abilitano.
- **Ordine "soddisfatti per primi"**: in tutte le 14 liste esaminate nessuna riga soddisfatta compare dopo la prima non soddisfatta (0 "met-after-unmet"). Ordinamento per "Livello 1-20" (EN) non decrescente nel gruppo soddisfatto. Le righe già possedute restano nel gruppo soddisfatto, quelle troppo di livello (🔒) finiscono nel gruppo non soddisfatto senza motivo (vedi LOW-3).
- Slot basso su sheet alto (R5): "Arcana Avanzata" (L6) nello slot L4 è `level-too-high`+`prereq-unmet`, nello slot L6 è disponibile se c'è il prerequisito. OK.

### MEDIUM-2 – Un talento ottenuto a un livello più alto soddisfa il prerequisito di uno slot più basso
- Passi: Guerriero sintetico L10 con solo "Dedizione del Mago" a **L8** (`qa-fig-late`, slotType class); aprire lo slot "Archetipo gratuito" di **L4**.
- Atteso: "Arcana di Base" (richiede Dedizione del Mago) non soddisfatto a L4, perché a quel livello il personaggio non ha ancora la dedizione (coerente con il fix R5 `characterAtLevel`).
- Osservato: "Arcana di Base" è soddisfatto e selezionabile (`class=""`, "Seleziona" abilitato). Lo stesso su Horatio: Dedizione del Mago ottenuta a L9 (Multitalented) e "Arcana di Base" selezionabile negli slot di classe/archetipo di L4 (H-6/H-10/H-20) e di L8. Il motivo probabile (da verificare): `characterAtLevel` ricalcola proficienze/abilità ma `character.feats` contiene ancora i talenti dei livelli successivi, e il controllo "possiede il talento X" non guarda il livello della voce.
- Impatto: in builder-mode, riordinando i livelli si possono creare catene incoerenti (talento figlio a livello più basso del padre).

### MEDIUM-3 – "Ampiezza Arcana" non richiede "Lancio di Incantesimi Base del Mago"
- Passi: Guerriero sintetico L10 con solo Dedizione del Mago (`qa-fig-neg`), slot "Archetipo gratuito" di L10, riga "Ampiezza Arcana" (L8; prerequisito nel dato: Basic Wizard Spellcasting; il dettaglio mostra "Prerequisiti: Lancio di Incantesimi Base del Mago").
- Atteso: segnata come prerequisito mancante (il personaggio non ha Basic Wizard Spellcasting).
- Osservato: riga soddisfatta, nessun avviso (`⚠` né `⛔`), "Seleziona" abilitato. Stesso risultato con Arcana di Base presente (`qa-fig-pos`) e con Dedizione a L8 (`qa-fig-late`). Probabile causa: il testo del prerequisito (nome del talento incantatore) non viene riconosciuto e finisce come "soddisfatto" invece che come "non verificabile". Da confrontare con Arcana Avanzata (stesso tipo, nome di talento) che invece funziona.

## 4) Ordinamento, scroll, filtri in IT

- **Ordine "Nome A-Z" sul nome localizzato: OK.** In IT le righe seguono il nome visualizzato (Horatio L8 classe: "Acquisto Predittivo, Ampiezza Arcana, Arcana di Base, Armeggiatore della Risonanza del Wayfinder, Avvelenamento Personalizzato, …"; Mago: "Ablazione Energetica…"), verificato con `Intl.Collator('it')` su 14 liste (gruppo soddisfatto e non soddisfatto, entrambi ordinati). In EN ordine inglese coerente.
- **scrollTop a 0: OK** dopo ricerca, svuota ricerca, filtro livello, cambio ordinamento, "Nascondi non disponibili" (partendo da scrollTop 1500 su H-20 L20 classe, altezza scorrevole 12 241 px).
- **Filtri categoria in IT: OK.** Nei modali slot della scheda non ci sono filtri categoria (tutti con `filterCategory`); nel browser `/browse/feats` le opzioni sono "Tutti, Stirpe, Bonus, Classe, Generale, Abilità" e sezioni "Stirpi, Classi, Background, Talenti, …": nessuna stringa inglese. Non ho riverificato il picker mobile (390 px) di R2-C.

## 5) Esc, Cineticista 9+, Taumaturgo 9+

- **Esc chiude `DetailModal`: OK** (card "Escogitare uno Stratagemma" → Esc → chiuso; R2-B LOW-1 risolto per i dettagli).
- **Cineticista (costruito dalla UI fino a L10, Portale singolo, elemento Aria, soglie L5 e L9, "Espandi il portale", Giunzioni "Aria: Giunzione aura"/"Aria: Colpo critico", impulsi Quattro Venti/Sussurro nel Vento)**: piano L1–L20 completo e coerente (soglia a 5/9/13/17, "Maestria Cinetica", "Portale Finale"), ogni card L1/L5/L9/L10 si apre senza testo sporco, `ClassModal` ("Gestione cineticista": Panoramica + Impulsi (5)) a L9 e L10 senza errori, riepilogo soglie "Liv. 5 … Liv. 9 …", tab Impulsi/Talenti/Risorse/Creazione 46–150 ms. Il modale si chiude con Esc. **Non provato**: Doppio portale oltre la prima scelta (selezione "Doppio portale" a L1 ok, compaiono "Elemento 1/2", ma non completato), soglie L13/L17.
- **Taumaturgo (UI fino a L10; Amuleto)**: piano L1–L20 coerente ("Secondo Implemento" L5, "Adepto dell'Implemento" L7, "Intensificare la Vulnerabilità"/"Esperienza Taumaturgica" L9…), card L9–L10 senza testo sporco. `ThaumaturgeModal` ("Gestione Taumaturgo": Panoramica, Implementi, Vulnerabilità, Talenti) a L9 e L10 senza errori; "Implementi posseduti (1/2)": il secondo implemento si sceglie da lì (select), non dal piano.
- Nessun errore console in tutte le sessioni.

## 6) Altri problemi

### LOW-1 – Esc non chiude il modale dei talenti (`FeatBrowser`)
- Passi: aprire uno slot talento (classe, archetipo, abilità…), premere Esc.
- Osservato: il modale resta aperto (IT ed EN); si chiude solo con × / Annulla. I `DetailModal` ora chiudono con Esc, `PlanChoiceModal` anche: incoerenza solo qui.

### LOW-2 – Liste tagliate a 300 senza avviso
- `filteredFeats` fa `slice(0, 300)`. Guerriero sintetico L8, slot classe: 300 righe mostrate, 303 totali (somma dei filtri per livello); Horatio L20 classe 300 e archetipo 296/300. Le righe escluse sono in fondo (non soddisfatte, ordine alfabetico), quindi a prima vista invisibili; si trovano solo con ricerca/filtro livello. Nessun indicatore tipo "mostrati 300 di N".

### LOW-3 – Righe "troppo di livello" 🔒 senza motivo e filtro livello con voci vuote
- Le righe `level-too-high` sono anche `prereq-unmet`, ma tooltip e dettaglio non indicano il motivo (es. "Ampiezza Arcana" a L6: titolo vuoto, nessun ⛔). Nel filtro livello compaiono livelli a 0 risultati (Guerriero L8 classe: "Livello 3: 0, Livello 5: 0, Livello 7: 0").

### LOW-4 – Residui inglesi in IT
- Motivo prerequisito non tradotto: "Dedizione del Mago Catartico → Prerequisiti mancanti: Charisma +2 or ability to cast spells from spell slots".
- `ThaumaturgeModal`, "Competenza Taumaturgica (9)": opzioni "Arcana / Nature / Occultism / Religion" in inglese.
- Retaggi "Battle-Trained Human (BB)" / "Warden Human (BB)" (lista retaggi Umano) in IT.
- Unità miste nei testi IT: "ft" (es. "emanazione di fumo di 10 ft", "entro 15 ft") accanto a "m" ("+3 m di bonus alla Velocità"; "3 metri (10 ft)").

### LOW-5 – Cold start della prima apertura
- La prima apertura a freddo dopo il caricamento di Horatio è la più lenta (233 ms su H-6 L4; riga 171 ms su H-10 L4): ancora ampiamente sotto 300 ms, solo per memoria.

## Esito per punto richiesto
1. HIGH-1: **risolto** (apertura 130–233 ms; ricerca/filtro/hide <110 ms; riga 64–171; Seleziona 420–736 ms; max 736 ms). Blocco dopo toggle/livello: **persiste** (MEDIUM-1, 270–530 ms; peggio a L10/L20).
2. Prerequisiti al livello dello slot: positivi e negativi **OK** con motivo e "Seleziona" disabilitato; ordine "soddisfatti per primi" **OK**; trovati MEDIUM-2 (talenti di livello superiore soddisfano i prerequisiti) e MEDIUM-3 (Ampiezza Arcana). Verificati su Horatio, Guerriero e Mago.
3. A-Z in IT sul nome localizzato **OK**; scrollTop a 0 **OK**; filtri categoria IT **OK** (browse).
4. Esc su `DetailModal` **OK**, su `FeatBrowser` **no** (LOW-1); Cineticista 9+ e Taumaturgo 9+ **OK** (piano, modali, class modal, zero errori).
5. Console: **0 errori**.

## Non verificato
- Mago/Guerriero **costruiti dalla UI**: sono cloni sintetici del template di Horatio (talenti vuoti). Il Mago non ha un caso negativo "Arcana Avanzata" (un Mago non può prendere la propria dedizione): per quello ho usato un Guerriero con Dedizione del Mago. Casi negativi di competenze (Lore Politica solo addestrato, armi non expert) non riprovati.
- Cineticista: Doppio portale completo e soglie L13/L17; Taumaturgo: scelta del secondo implemento/Adepto dal `ThaumaturgeModal` (solo letto il testo).
- Viewport mobile e picker mobile; EN solo per lo slot classe L8 di Horatio L20 (apertura 273 ms, A-Z, ordine per livello, etichette, Esc).
- Tutte le misure sono su Chromium headless con GPU software e una sola macchina: valgono come ordini di grandezza. Gli ms di "Seleziona" includono ricalcolo + chiusura + 2 frame; gli "handler" di Playwright includono i controlli di azionabilità.
- La build `dist-v8b` non è stata rifatta né confrontata con il sorgente corrente (ipotesi sulle cause in MEDIUM-2/3 non verificate nel codice).
