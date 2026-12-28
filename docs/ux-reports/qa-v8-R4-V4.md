# QA v8 – R4-V4 (solo report: ricontrollo fix MEDIUM-1/2/3 e picker talenti su `dist-v8c`)

Ambiente: build di produzione `dist-v8c` (index `index-BG55JB8K.js`) servita con `vite preview` su **porta 5631** (non 5601: vedi nota), Chromium 1366x768 (Playwright, un solo browser, `serviceWorkers: 'block'`), lingua IT, profilo nuovo a ogni script. Fixture: Horatio (import Pathbuilder, `horatio-6/10/20`) + Guerrieri sintetici clonati dal template di Horatio (stessa procedura di R3-V1, talenti vuoti o con Dedizione del Mago/Bardo piazzata nel livello indicato). Nessun file sotto `src/` toccato; unico file scritto nel repo: questo report. Script e log in `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\95fc53df-5ae4-4f68-9059-ac489996fa93\scratchpad\` (`m1/m5/m6.mjs` livello+toggle, `m4.mjs` latenza aggiornamento, `b4/n1.mjs` prerequisiti, `p4/p6/p7/p9.mjs` picker, `b1/r1.mjs` prestazioni picker, `m5old.mjs` confronto con la build vecchia).

**Nota ambiente (importante)**: la porta 5601 indicata era già occupata da un `vite preview` della **vecchia `dist-v8b`** (PID 21632, non mio; hash bundle `index-DJLRcQk0`, diverso da v8c). Non l'ho terminato; ho servito v8c su 5631 e ripetuto tutto da zero (le prime misure fatte per errore sulla 5601 sono state scartate). Il mio server 5631 è stato fermato a fine lavoro (kill riuscito). Alla fine ho usato la 5601 (vecchia build) solo come **riferimento** per confrontare i toggle (`m5old.mjs`).
Console: **0 `console.error`/`pageerror`** in tutti gli script (ignorato solo "Service worker registration failed", artefatto del blocco SW).

## Riepilogo: HIGH 0 – MEDIUM 1 – LOW 4

## 1) MEDIUM-1 (blocco dopo toggle/livello): RISOLTO, con un residuo a freddo nel tab Talenti (MEDIUM-4)

Gap massimo tra frame (rAF loop) + long task, 1,5 s di osservazione, Horatio. Tab "Armi" (predefinito):

| Azione | L6 | L10 | L20 | atteso |
|---|---|---|---|---|
| Livello − (1ª azione dopo il caricamento, a freddo) | 100 | 110 | 113 | <150 (L20 <200) |
| Livello − / + (cicli successivi, 3 cicli) | 69–90 | 78–129 | 115–143 | idem |
| Livello −/+ (script `m1`, dopo i toggle) | 66 / 87 | 98 / 83 | 144 / 150 | idem |
| Toggle "Colpo Incantevole" ON / OFF | 17 / 10 | 120 / 100 | 154 / 123 | idem |
| Toggle "Inseguire una Traccia" ON / OFF | 84 / 61 | 95 / 88 | 134 / 157 | idem |

- Tutto **<150 ms su L6/L10, <200 ms su L20** (max assoluto 157 ms: "Inseguire una Traccia" OFF a L20). In R3-V1 erano 270–530 ms; con la build vecchia (`dist-v8b`, stessa macchina, ripetuto ora) i toggle davano 345–504 ms: il fix è confermato a parità di condizioni. R6c dichiara 91–136: coerente.
- **Aggiornamento immediato e coerente**: con un probe a 30 ms, livello, CA e **piano** cambiano nello stesso istante (L6: 92–122 ms, L10: 157–188 ms, L20: 226–239 ms dal click), il valore salvato in `localStorage` segue dopo ~0,5 s (debounce di salvataggio, non un dato stantio). Nessun disallineamento scheda/piano.
- **Nessun dato stantio**: livello −2/+2 riporta esattamente allo stato iniziale (livello, CA, PF, Percezione, attacchi, numero talenti 55, hash testo del piano); Livello − confrontato con lo stesso piano dopo reload: identico; dopo Liv −/+ il piano coincide con quello salvato/ricaricato su L6/L10/L20 (`planHash equal true`).
- **Regressione livello**: su/giù non perde talenti (55/55 a ogni passaggio, tab Talenti compreso), CA/PF/attacchi seguono il livello (es. L6→5: CA 21→20, PF 80→68, attacchi +12/+13→+11/+12).
- **Regressione toggle**: "Inseguire una Traccia" ON → Percezione +2 (L6 13→14, L10 20→22, L20 33→35), OFF ripristina lo stato identico; "Colpo Incantevole" ON → compaiono le righe di danno extra "2d6 Mentale" (L10/L20; a L6 il testo del danno non cambia nelle mie regex, come sulla build vecchia), OFF ripristina. Risultati **identici alla build vecchia** (nessun cambio di comportamento, solo i tempi). Osservazione invariata (non regressione): l'iniziativa non segue la Percezione con "Inseguire una Traccia" ON (+22 resta +22 a L10).

### MEDIUM-4 – Primo cambio livello con il tab "Talenti" aperto: 366–530 ms (poi 40–95 ms)
- Passi: Horatio L6/L10/L20, aprire il tab **Talenti**, attendere 1,2 s, premere Livello − (poi +, ripetuto 3 volte).
- Atteso: <150 ms (L20 <200), "il tab Talenti aperto durante il cambio livello non si blocchi".
- Osservato (gap rAF, ms), due serie indipendenti:

| Scheda | 1° Liv − | 1° Liv + | cicli successivi |
|---|---|---|---|
| L6 | 366 / 428 | 390 / 327 | 41–64 |
| L10 | 453 / 444 | 76 / 78 | 66–89 |
| L20 | 530 / 514 | 83 / 67 | 72–95 |

  Con il tab Armi lo stesso primo Livello − è 100–113 ms: il costo è specifico del tab Talenti ed è un costo "a freddo" (calcolo del pannello al primo cambio livello; a L6 anche il primo "+"). Nessuna perdita di dato, 55 talenti sempre presenti, nessun errore. Un blocco di ~0,4–0,5 s una tantum, ma sopra soglia. Gravità **MEDIUM** (residuo di MEDIUM-1, solo con Talenti aperto e solo la prima volta).

## 2) MEDIUM-2/3 prerequisiti: RISOLTI

Slot "Archetipo gratuito" (IT), Guerriero sintetico L10:

| Caso | L4 | L6 | L8 | L10 |
|---|---|---|---|---|
| Dedizione del Mago a **L8** (slot di classe) – "Arcana di Base" | **non selezionabile** ("Prerequisiti mancanti: Dedizione del Mago") | non selezionabile | selezionabile | selezionabile |
| Horatio (Dedizione del Mago a **L9**) – "Arcana di Base", H-10/H-20 | non selezionabile (L4 classe e archetipo, H-6/H-10/H-20) | – | non selezionabile (H-10 e H-20, classe e archetipo) | selezionabile (H-20 L10 e L12) |
| Dedizione del Mago a L2 + Arcana di Base a L4 – "Arcana Avanzata" | – | selezionabile (L6) | – | – |
| Dedizione del Mago a L2, senza Arcana di Base – "Arcana Avanzata" | `prereq-unmet`+`level-too-high` ("Richiede Livello 6 · Prerequisiti mancanti: Arcana di Base") | `prereq-unmet` | – | `prereq-unmet` |

- **"Ampiezza Arcana"** (Mago, L8): senza "Lancio di Incantesimi Base del Mago" è segnata come mancante in tutti i casi (qa-fig-neg L6/L10, qa-fig-pos, qa-fig-late, Horatio L8): "⛔ Prerequisiti mancanti: Lancio di Incantesimi Base del Mago", "Seleziona" disabilitato. Con Dedizione del Mago a L2 + Basic Wizard Spellcasting a L4: L6 non disponibile ("Richiede Livello 8"), **L8 e L10 selezionabile**. Con Basic Wizard Spellcasting a L8: L6 non disponibile, L8/L10 selezionabile. Horatio L20 L10/L12: "Ampiezza Arcana" già posseduta (OWNED), coerente.
- **Campione "Basic X Spellcasting"** (Bardo): Dedizione del Bardo a **L8** → "Lancio di Incantesimi Base del Bardo" non selezionabile a L4 e L6 ("Prerequisiti mancanti: Dedizione del Bardo"), selezionabile a L10; con Dedizione a L2 selezionabile a L4/L6; senza dedizione: assente dall'elenco (non offerto), "Dedizione del Bardo" segnata "Carisma +2" come attesto.
- **Talento che occupa lo slot stesso (limite noto, confermato)**: con "Dedizione del Mago" a L8 *nello slot archetipo gratuito di L8* (`wiz-late-arch`), aprendo quello stesso slot a L8 "Arcana di Base" e "Lancio di Incantesimi Base del Mago" risultano selezionabili (il talento attualmente nello slot conta come posseduto). Idem con Basic Wizard Spellcasting a L8 nello slot di L8: "Ampiezza Arcana" a L8 selezionabile. Sostituendo il talento dello slot si romperebbe il prerequisito. **LOW-1** (limite noto, builder-mode).
- **Casi già OK non regrediti**: "Arcana Avanzata" (negativo/positivo), "Colpo Triplo → Colpo Doppio", "Chi Bara Prospera → Colpo Sporco", "Dedizione del Barbaro → Forza +2", "Danza d'Incantesimi di Helt → esperto in Intrattenere": tutti segnati con motivo e "Seleziona" disabilitato; righe soddisfatte lo abilitano. **Ordine "soddisfatti per primi"**: 0 righe soddisfatte dopo la prima non soddisfatta in tutte le liste (L4/L6/L8, classe/archetipo, Guerriero/Mago/Horatio). **A-Z sul nome IT**: `Intl.Collator('it')` OK su gruppo soddisfatto e non soddisfatto in tutte le liste. **scrollTop**: dopo ricerca, svuota ricerca, filtro livello, cambio ordinamento, "Nascondi non disponibili" torna a 0 (da 1500 su H-20 L20 classe).

## 3) Picker talenti

- **Esc chiude: OK.** Una sola chiusura per pressione (picker aperto → Esc → chiuso; con focus nella casella Cerca; con una riga selezionata; Esc ulteriore non fa nulla, URL invariato). **Con un DetailModal sopra** (aperto forzando via JS il click sulla card "Escogitare uno Stratagemma" dietro l'overlay, perché dalla UI non c'è un percorso per sovrapporlo): Esc#1 chiude solo il DetailModal (picker resta), Esc#2 chiude il picker. Nello scenario forzato il DetailModal risulta visivamente *sotto* il picker (artefatto del click programmatico, non raggiungibile da un utente).
- **Avviso "Mostrati 300 di N": OK.** Guerriero L8 classe: "Mostrati 300 di 303: affina la ricerca per vedere gli altri" (in fondo alla lista); Horatio L20 classe: "Mostrati 300 di 370…". Assente quando la lista ha <300 righe (H-20 L20 archetipo 296, H-10 L4 253) e sparisce dopo ricerca/"Nascondi non disponibili" (rows 41/229).
- **Motivo "Richiede Livello N": OK.** Sulle righe `level-too-high` (archetipo gratuito L4/L6 con Dedizione del Mago): 14/14 e 13/13 righe hanno il motivo, e il livello nel testo coincide sempre con quello della riga ("Liv 8" ↔ "Richiede Livello 8"; combinato con "· Prerequisiti mancanti: …" quando c'è anche il prerequisito). Nessuna riga non-too-high con quel motivo.
- **LOW-2 – Filtro livello con voci a 0 risultati (residuo di R3 LOW-3)**: Guerriero L8 slot classe: opzioni "Livello 1…8" incluse Livello 3, 5, 7 con 0 righe (somma per livello 303 = totale: 1:10, 2:217, 3:0, 4:32, 5:0, 6:27, 7:0, 8:17); selezionarle dà lista vuota. Marginale.
- **Prestazioni apertura**: 190–300 ms nei 12 slot di `b1` (L4/L8/L20, classe e archetipo), con due valori a freddo sopra 300: **399 ms** (H-10 L8 classe, prima apertura) e 300 ms (H-20 L8 classe). Ripetuto (4 aperture consecutive sullo stesso slot): H-10 L8 classe **449** 268 175 182; H-20 L8 classe 247 159 151 178; H-20 L20 classe 229 206 189 175. Quindi <300 ms a caldo, la 1ª apertura a freddo può arrivare a ~450 ms (**LOW-3**, solo a freddo; la macchina era carica da altre sessioni parallele).

## 4) Tempi picker rispetto a QA-V1 (R3-V1)

| Voce | R3-V1 | R4-V4 |
|---|---|---|
| Apertura | 130–233 | 190–300 (399 cold) |
| Ricerca "sp" | 51–85 | 67–206 (206 = H-10 L8 cold; resto 67–119) |
| Svuota | 52–102 | 70–103 |
| Filtro livello | 38–65 | 40–65 |
| Nascondi non disp. | 42–73 | 48–171 (171 = H-20 L4 isolato; resto 48–92) |
| Click riga | 64–171 | 64–123 |
| Seleziona | 420–736 | 390–683 |

Ordine di grandezza invariato (Seleziona 390–683 ms, sempre <736). L'apertura risulta ~+50–70 ms rispetto a R3-V1 e può dipendere dal carico della macchina (molte sessioni QA in parallelo); nessun incremento col livello (L20 228/268 ms). **LOW-4** (informativo): apertura in media un po' più alta di R3-V1, da non confondere con una regressione senza ripetere su macchina scarica.

## 5) Console
0 errori in tutti gli script.

## Esito per punto
1. MEDIUM-1: **risolto** su Armi (≤157 ms, L20 ≤157<200; aggiornamento scheda+piano immediato e coerente, nessun dato stantio, regressioni livello/toggle OK). Residuo **MEDIUM-4**: primo cambio livello col tab Talenti aperto 366–530 ms.
2. MEDIUM-2/3: **risolti** (Dedizione del Mago a L8/L9 → "Arcana di Base" bloccata a L4/L6/L8(Horatio), sbloccata da L8 (Guerriero)/L10; "Ampiezza Arcana" bloccata senza Basic Wizard Spellcasting e selezionabile con; Bardo OK; casi esistenti non regrediti). Limite noto dello slot-occupante confermato (LOW-1).
3. Picker: Esc **OK** (anche con DetailModal sopra: scenario simulato), avviso "Mostrati 300 di N" **OK**, motivo "Richiede Livello N" **OK**, apertura <300 ms a caldo (cold 399/449 ms).
4. Tempi invariati nell'ordine di grandezza (apertura +50–70 ms, Seleziona 390–683).
5. Console: **0 errori**.

## Non verificato
- EN (solo IT; in R3-V1 c'era un passaggio EN) e viewport mobile.
- Il DetailModal sopra il picker è stato ottenuto solo via click programmatico (non esiste un percorso UI per sovrapporlo).
- Mago costruito dalla UI (solo cloni sintetici dal template di Horatio, talenti vuoti o con dedizione piazzata); Cineticista/Taumaturgo non rivisti (non richiesti).
- Il tab Talenti non è stato confrontato prima/dopo il fix sulla build vecchia (per MEDIUM-4 non so se prima fosse peggiore o uguale); le misure sono Chromium headless con GPU software, su macchina con altre sessioni attive: valgono come ordini di grandezza.
- Non ho verificato che le altre `dist-*` in esecuzione (porte 5503…5653) fossero spente: ho fermato solo il mio server 5631.
