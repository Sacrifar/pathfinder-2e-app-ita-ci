# QA finale desktop (QA-E), fase «Seguiti del registro»

- Commit provato: fc4f53e4 (branch lavoro/seguiti-registro), worktree del coordinatore.
- Dev server: porta 5196 (avviato con `vite.js` del repo principale, cwd nel worktree). Viewport 1440x900 (1024x768 dove indicato), lingua IT, tema predefinito.
- Chromium: `chromium-1248` (il 1228 indicato nel brief non è installato): `QA_CHROMIUM_EXE=C:\Users\sacri\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe`.
- Cartella di lavoro e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\84ff51bb-98cf-4cf2-8089-15058311342e\scratchpad\qa` (`shots/`, `out/` con i testi della pagina, `console.log`).
- PG seminati da JSON in `localStorage` (seed di una sessione precedente: `chars/p2a-monaco10`, `p2b-guerriero10`, `p7-runefabbro`, `p4b-bardo18`, `p8b-ninelives-defy`; altri derivati da fixture).

## Percorsi

### P1 — (sr21) Innati e Focus: Guerriero 10 Blessed One + Student of Perfection + Perfect Ki; Monaco 10 Qi Spells + Perfect Ki
- Esito: OK per gli Innati; Focus del Guerriero DIVERSO dall'atteso del brief (vedi sotto, probabilmente atteso errato)
- Passi: 1) seed `p2b-guerriero10` (Guerriero 10, retaggio 3F5ffk7cmnrBhPcT, talenti blessed-one-dedication, student-of-perfection-dedication, perfect-ki-adept, perfect-ki-expert) e `p2a-monaco10` (qi-spells + gli stessi); 2) tab Incantesimi → sottotab «Incantesimi innati» e «Incantesimi di focalizzazione»; lettura del testo.
- Atteso / osservato:
  - Guerriero, Innati: due strisce «Incantesimi innati (Occulto)» Car +4, Attacco +18, CD 28, Esperto e «Incantesimi innati (Divino)» Car +4, Attacco +16, CD 26, Addestrato / OK (esattamente così).
  - Monaco, Innati: una sola striscia «Incantesimi innati» Car +2, Attacco +16, CD 26, Esperto / OK.
  - Guerriero, Focus: atteso «una sola striscia (Occulto) … Esperto» / osservate DUE strisce: «Incantesimi di focalizzazione (Divino)» Car +4, +16, CD 26, Addestrato e «(Occulto)» Sag +0, Attacco +14, CD 24, Esperto. La striscia Divino compare perché Blessed One concede «Imposizione delle Mani» (incantesimo di focalizzazione divino): sembra corretto per le regole, quindi probabilmente è l'atteso del brief a essere impreciso. Da confermare da Coord-A.
  - Monaco, Focus (fuori atteso del brief): due strisce «(Divino)» e «(Occulto)» con valori identici (Sag +3, +17, CD 27, Esperto). Nota informativa.
- Screenshot: shots/p1-p2b-innati.png, shots/p1-p2b-focus.png, shots/p1-p2a-innati.png, shots/p1-p2a-focus.png
- File sospetto: n.d. (eventuale: la logica delle strisce di statistiche degli incantesimi di focalizzazione)
- Gravità: bassa (solo se l'atteso del brief è quello giusto)

### P2 — (sr22) Modale Monaco: danni e velocità in IT; prerequisito Jalmeri Heavenseeker Dedication
- Esito: OK (con due residui inglesi fuori atteso, vedi anomalie)
- Passi: 1) seed `qa-e-p2-monaco-stances` (Monaco 10 di p2a + Mountain/Crane/Dragon/Tiger Stance); 2) clic su `.character-class` → modale «Gestione Monaco» → tab Posizioni; 3) clic sulla card «Posizione della Montagna» (la rende attiva) → tab Panoramica; 4) `/browse/feats`, ricerca «Jalmeri», apertura del dettaglio.
- Atteso / osservato: tab Posizioni, chip dei danni «1d8 perforante» (Lupo), «1d8 tagliente» (Tigre), «1d6/1d8/1d10 contundente» (Gru, Drago, Montagna…) / OK. Posizione della Montagna: testo «Tutte le tue Velocità sono ridotte di 1,5 m», chip «Velocità -1,5 m», «+4 CA (oggetto)», «Cap Des +0» / OK. Panoramica con Montagna attiva: «DANNO 1d8 contundente», «VELOCITÀ -1,5 m», «MOVIMENTO INCREDIBILE +4,5 m» / OK. Talento Jalmeri Heavenseeker Dedication: «Prerequisiti: Dedizione dell'Allievo della Perfezione, oppure hai seguito l'addestramento di un campione della Sfida del Cielo e del Paradiso» / OK, tutto IT.
- Screenshot: shots/p2-stances.png, shots/p2-overview-after.png, shots/p2-jalmeri.png
- File sospetto: n.d.
- Gravità: nessuna (OK)

### P3 — (sr23) Custom Pack: effetto «Imposta competenza», CD incantesimi / Attacco incantesimi con tradizione «Nessuna»
- Esito: OK
- Passi: 1) home → Custom Pack → tab Talenti → «+ Nuovo»; 2) nome «QA Competenza CD», «Aggiungi effetto» = Imposta competenza; 3) Categoria = «CD degli incantesimi»: la Tradizione parte su `none` («Nessuna (il blocco di lancio)»); 4) stesso per «Attacco con incantesimo»; 5) Salva.
- Atteso / osservato: nessun errore di campo vuoto (nessun testo con «obbligatorio/vuoto/richiesto»), «Salva» abilitato in entrambi i casi / OK. Il talento si salva e compare nell'elenco («QA Competenza CD Livello 1»).
- Screenshot: shots/p3-spell-dc-nessuna.png, shots/p3-spell-attack-nessuna.png, shots/p3-after-save.png
- File sospetto: n.d.
- Gravità: nessuna (OK)

### P4 — (bf1) Parcheggio degli slot spesi: Guerriero con dedica Mago ↔ Stregone; Mago con dedica Chierico livello 4→1→4
- Esito: OK (entrambi i casi)
- Passi (4a): 1) Guerriero 6 con `wizard-dedication` (L2) e `basic-wizard-spellcasting` (L4), INT portata a 16 (altrimenti la dedica Mago non è riselezionabile: prerequisito INT +2, comportamento corretto); 2) slot di rango 2 segnato speso (`used:1`, scritto in `localStorage`, la scheda lo mantiene dopo il ricaricamento); 3) dal piano: Dedizione del Mago → Dedizione dello Stregone, Lancio Base del Mago → Lancio Base dello Stregone; 4) di nuovo Dedizione dello Stregone → Dedizione del Mago, Lancio Base dello Stregone → Lancio Base del Mago; 5) lettura di `spellcasting.spellSlots`.
- Atteso / osservato (4a): con lo Stregone gli slot sono `{1:{max1,used0}, 2:{max1,used0}}`; dopo il ritorno al Mago `{1:{used0}, 2:{max1, used1}}`, e ancora `used:1` dopo il ricaricamento della pagina / OK, lo slot torna speso.
- Passi (4b): Mago 4 con `cleric-dedication` + `basic-cleric-spellcasting`, slot di rango 1 della dedica speso (`archetypeEntry.spellSlots[1].used=1`); livello 4 → 3 → 2 → 1 → 2 → 3 → 4 con i pulsanti del selettore livello; poi ricaricamento.
- Atteso / osservato (4b): a livello 1 la dedica è parcheggiata (`dormantArchetypeEntries[0].dormantSlotsUsed = {1:1}`); a livello 4 `archetypeEntry.spellSlots[1] = {max1, used1}`, e identico dopo il ricaricamento / OK.
- Screenshot: shots/p4a-mago-di-nuovo.png, shots/p4b-liv1.png, shots/p4b-liv4.png
- File sospetto: n.d. (src/utils/recalcSpells.ts, area del fix)
- Gravità: nessuna (OK). Nota: lo slot «speso» è stato impostato modificando il JSON in `localStorage` invece di lanciare un incantesimo dalla scheda (preparare e lanciare dal pannello non è stato esercitato).

### P5 — (bf3) Incantesimo con danno nella descrizione: riga senza parentesi esterne, bottone che tira i dadi
- Esito: OK (con una nota)
- Passi: 1) Bardo 18 (seed p4b-bardo18), tab Incantesimi → «+ Aggiungi incantesimo» → «Holy Host» (IT «Schiera Sacra», rango 8) → «+ Impara incantesimo»; 2) clic sull'icona delle azioni della riga (apre la finestra dadi); 3) lettura del titolo del bottone «Danno»; 4) clic su «Danno».
- Atteso / osservato: Retreat Among the Rains è un rituale e non ha riga di lancio, quindi ho usato Holy Host (formula `(4d10+16)` nel testo). Titolo del bottone: «Tiro del danno: 8d6 + 4d6 + 2d6 + 6d6 + 4d10+16 + 6d10»: nessuna parentesi esterna. Il clic tira: finestra «Tiro del danno: Schiera Sacra», TOTALE 135, bonus +16 / OK.
- Nota: la colonna DANNI della riga resta «—» (usa solo `spell.damage`; la formula dalla descrizione vale solo per la finestra dadi) e la formula somma TUTTE le alternative del testo (fuoco, mentale, spirito, tagliente, sonoro, guarigione…): comportamento non nuovo, ma il totale è poco sensato per Schiera Sacra (media/bassa, fuori dal lotto).
- Screenshot: shots/p5-damage-roll.png, shots/p5-after-cast.png
- File sospetto: n.d.
- Gravità: nessuna per il lotto (OK)

### P6 — (bf7) Layout a 1440 e 1024 (IT, e EN per le intestazioni): colonna del piano, Difesa/Abilità, tabella incantesimi
- Esito: OK
- Passi: 1) Bardo 18, viewport 1440x900 e 1024x768, IT e EN; 2) schermate base, tab Difesa, tab Incantesimi (con spell table scorsa fino alle intestazioni); 3) rilevatore DOM (scrollWidth > clientWidth con overflow, testo fuori dall'antenato con overflow, font < 11 px) + lettura degli screenshot.
- Atteso / osservato: colonna sinistra del piano con etichette leggibili (STIRPE, RETAGGIO, «LINGUE CONOSCIUTE 1/2 · …» a capo, «Scelta richiesta» / «Choice required») / OK. Abilità con nomi interi e sigle T/E/M/L leggibili sia nella colonna Abilità sia nella striscia di Difesa (Senza armatura/Leggera/Media/Pesante) / OK. Intestazioni tabella incantesimi: «AZIONI», «GITTATA», «DANNI» (e a 1440 «DURATA»/«AREA») in IT; «ACTIONS», «RANGE», «DAMAGE» in EN: interi, scrollWidth = clientWidth, nessun taglio (a 1024 Durata/Area sono nascoste per design) / OK. Nessun elemento di testo con troncamento a 1440; a 1024 il rilevatore segnala le voci della barra intestazione come «fuori dall'antenato» ma negli screenshot la barra è intera e leggibile (falso positivo dovuto al contenitore con overflow).
- Residuo cosmetico: la «H» dell'intestazione della colonna incantesimi potenziati (`.spell-row-heightened`) è a 10 px, sotto il minimo di 11 px dichiarato da BF7 (10 occorrenze in tab Incantesimi, a ogni larghezza).
- Screenshot: shots/p6-1024-it-base.png, shots/p6-1024-it-difesa.png, shots/p6-1024-it-incant.png, shots/p6b-1440-en-spelltable.png, shots/p6b-1024-en-spelltable.png
- File sospetto: src/styles/ (regola di `.spell-row-heightened`) per la «H» da 10 px
- Gravità: cosmetica

### P7 — (bf8) Modale «Gestione Fabbro di Rune» + Bardo Courageous Anthem
- Esito: PARZIALE / non concluso (budget di sessione esaurito)
- Fatto: seed `p7-runefabbro` (Runefabbro 17, nessuna runa), aperto il modale dal nome classe, esaminate le 3 tab (Panoramica, «Rune (0/12)», «Talenti (0)») senza rune: nessun bottone con testo tagliato (scrollWidth ≤ clientWidth per tutti, compreso «Aggiungi»), nessun elemento con sfondo chiaro nel modale (rilevatore di luminosità sul DOM). Screenshot: shots/p7-tab0-Panoramica-0.png, p7-tab1-Rune__0_12_-0.png, p7-tab2-Talenti__0_-0.png.
- Bardo con Courageous Anthem (parte del percorso): OK. Sulla scheda del Bardo 18 il pannello «Effetti situazionali» mostra «+1 Stato – Tutti i tiri salvezza (Inno Coraggioso; solo se: Paura)» e la finestra dadi dello Schiera Sacra mostra «+1 Inno Coraggioso»; in EN «(Courageous Anthem; only if: Fear)». Nessun «(solo se: …)» in inglese in IT.
- NON verificato: con rune incise/tracciate le etichette «Traccia», «Cancella», «Invoca», «Incidi» (scrollWidth ≤ clientWidth), «Incidi» disabilitato spento ma leggibile, fondi chiari nelle tab dopo aver aggiunto rune. Per riprendere: il flusso collaudato (sessione precedente, script `p7h.mjs` nello scratchpad di local_4c89255f) è: aprire la scheda, clic sul nome «Runefabbro», tab Rune (`button.runesmith-tab` nth 1), nel select scegliere la runa (es. «Cruonign», «Ochygholl») + «Aggiungi», poi «Incidi» (nth 0 e 1), e misurare i bottoni (`scrollWidth > clientWidth`).
- Gravità: n.d.

### P8 — (sr10b) Catfolk Nine Lives con Adopted Ancestry (Orc) + Defy Death: CD di recupero a Morente 2
- Esito: NON PROVATO (budget di sessione esaurito)
- Seed pronto: `chars/p8b-ninelives-defy.json` (id `qa-c-16-p8b-ninelives-defy`) nello scratchpad di local_4c89255f e copiato nella mia cartella di lavoro `chars/`. Passi da fare: seminare, aprire la scheda, mettere la condizione Morente 2 (+Condiz.), cercare la CD di recupero (10 + valore Morente? atteso 10 con Defy Death) in scheda o nel tiro di recupero.

## Anomalie fuori lista (una riga l'una)
- Tab Posizioni del Monaco: il chip del danno della Posizione della Pioggia di Braci mostra «1d4 fire» (tipo di danno in inglese; atteso «fuoco»); anche nelle descrizioni di Posizione dell'Arciere Monastico («Stance: Monastic Archer Stance») e Kaiju («shattering earth») restano termini inglesi (media/bassa, traduzioni).
- Tab Incantesimi di focalizzazione del Monaco: la riga «Sconvolgimento Interiore» mostra nella colonna GITTATA le parole inglesi «force / spirit / vitality / void» (letto dal testo della pagina, non esaminato oltre).
- Holy Host: la colonna DANNI della riga resta «—» e il bottone Danno somma tutte le alternative del testo (vedi P5).
- `H` dell'intestazione della tabella incantesimi a 10 px (vedi P6).
- Console: nessun errore nuovo; solo i soliti warning `[proficiency] Exemplar: …` dei validatori di sviluppo (rumore noto). Il file completo è `console.log` nella cartella di lavoro.

## Cosa NON è stato verificato
- P7 con rune incise/tracciate e i pulsanti Traccia/Cancella/Invoca/Incidi; P8 interamente.
- P1: il confronto Focus del Guerriero con l'atteso del brief (due strisce osservate, vedi P1).
- Lo slot «speso» di P4 è stato impostato a mano in `localStorage`, non lanciando un incantesimo dalla scheda.
- Tema scuro e lingua IT usati come da brief; nessun mobile (fuori brief).

## Chiusura
- Dev server sulla porta 5196: fermato (PID 13700, `Stop-Process`). Nessun Chromium mio rimasto aperto.
- File modificati nel repo: solo questo report (e `docs/LEZIONI-AGENTI.md`).

---

# Ripresa QA-G: P7 e P8 (sessione QA-G, commit 7296d715, dev server 5196)

- Chromium `chromium-1248`, viewport 1440x900 (P7 anche 375x812 con emulazione mobile), IT, tema scuro. PG seminati da JSON in `localStorage` (`p7-runefabbro`, `p8b-ninelives-defy`, derivato `p8c-ninelives-nodefy` = stesso PG senza `defy-death`).
- Cartella di lavoro e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\073a23c7-ac9d-4172-83ed-d456725e1837\scratchpad\qa` (`shots/p7b-*`, `shots/p8-*`, `out/`).

### P7 (ripresa) — (bf8) Modale «Gestione Fabbro di Rune» con rune incise e tracciate
- Esito: OK a 1440 e a 375 px
- Passi: 1) seed Runefabbro 17 senza rune; 2) dal modale (desktop: clic sul nome classe; a 375 px: pulsante «Privilegi e scelte di classe»), tab Rune → select «Nome della runa» + «Aggiungi» per Atryl, Ranshu, Lyskel, Ledria, Cruonign (Liv. 9), Ochygholl (Liv. 17), Av- (diacritico) = repertorio 7/12; 3) «Incidi» su Atryl, Ranshu, Lyskel, Cruonign (incise 4/6); 4) «Traccia» su Atryl e Ranshu (tracciate 2); 5) «Invoca» su Atryl (compare il riquadro «Invocata: Atryl…, 9d8 Fuoco · base Tempra contro CD 34»); 6) tab Panoramica e Talenti; per ogni stato screenshot del modale a scroll 0 / metà / fondo e rilevatore DOM sul modale (bottoni con scrollWidth > clientWidth, elementi con sfondo di luminosità > 0,6, scorrimento orizzontale del documento, contrasto dei bottoni disabilitati).
- Atteso / osservato:
  - Fondi chiari: nessuno in nessuna tab né in nessuno stato (rune incise, tracciate, invocata, Panoramica, Talenti) / OK.
  - «Traccia», «Cancella», «Invoca» (e «Svanisce», «Fai svanire tutte (fine turno)», «Rimuovi», «Aggiungi», «Chiudi»): scrollWidth ≤ clientWidth per tutti, a 1440 e a 375 px (es. Traccia 74/74, Cancella 83/83, Invoca 70/70) / OK.
  - «Incidi» disabilitato (runa già incisa, e anche il diacritico Av-): spento ma leggibile, colore rgb(154,154,154) su rgb(37,37,37) con opacità 0,6, rapporto di contrasto 5,45 (sopra il minimo 4,5). Lo stesso vale per «Traccia» disabilitato sulle rune già tracciate / OK.
  - 375 px: «Invoca» e «Svanisce» vanno a capo su due righe, il titolo «Repertorio runico (7/12)» va a capo; nessun overflow orizzontale del documento né del modale, nessun testo troncato / OK. Tab Panoramica a 375 px: schede in colonna singola, tutto intero / OK.
- Osservazione minima (non è un difetto visibile): a 1440 in tab Panoramica `.runesmith-overview` e `.runesmith-formulas` hanno scrollWidth 463 vs clientWidth 434 (overflow visibile di 29 px), ma negli screenshot le righe delle formule («Runa Potenza +1 · Arma · Liv. 2») sono intere e non tagliate.
- Screenshot: shots/p7b-1440-etched-s0..s2.png, p7b-1440-traced-s0..s2.png, p7b-1440-invoked-s0..s2.png, p7b-1440-tab0-s0..s2.png, p7b-1440-tab2-s0.png; gli stessi con prefisso p7b-375-.
- File sospetto: nessuno
- Gravità: nessuna (OK)
- Non coperto: tab Talenti con talenti Runefabbro posseduti (il seed ha `feats: []`, la tab mostra «Talenti (0)»); i diacritici applicati da menu a una runa incisa (select «diacritico: Nessuna» lasciata invariata); «Tatuaggio runico».

### P8 (ripresa) — (sr10b) Catfolk «Felinide dalle Nove Vite» con Stirpe Adottata (Orc) + Defy Death: CD di recupero a Morente 2
- Esito: OK
- Passi: 1) seed `qa-c-16-p8b-ninelives-defy` (Guerriero 5, Felinide, retaggio «Felinide dalle Nove Vite», talenti `adopted-ancestry` [scelta orc] e `defy-death`); 2) «+Condiz.» → ricerca «Morente» → selezione → campo Valore = 2 → «Aggiungi condizione»; 3) lettura della riga informativa sotto la condizione; 4) stesso flusso sul PG senza `defy-death` (`qa-g-p8c-ninelives-nodefy`).
- Atteso / osservato:
  - Con Defy Death: «CD della prova di recupero 10 - muori a morente 5» (condizione salvata `{"id":"yZRUzMqrMmfLu0V1","value":2}`) / OK, CD = 10.
  - Senza Defy Death (confronto): «CD della prova di recupero 10 - muori a morente 5» / identica, come atteso (Nine Lives toglie il valore di morente dalla CD, la prova lo riaggiunge: 10 con Defy Death e 10 senza).
- Nota: dopo il caricamento compare anche `diehard` tra i talenti salvati (non presente nel seed): è il motivo del «muori a morente 5»; l'app lo aggiunge da sola (non verificato da quale fonte, probabilmente il retaggio). Non è un difetto di questo percorso.
- Screenshot: shots/p8-p8b-ninelives-defy-morente2.png, shots/p8-p8c-ninelives-nodefy-morente2.png (e condmodal/condsel/valore2 per ciascuno)
- File sospetto: nessuno (src/utils/generalFeatEffects.ts `getRecoveryCheckDC` dà il risultato atteso)
- Gravità: nessuna (OK)
- Non coperto: Defy Death senza Nine Lives e Morente a valori diversi da 2 (non richiesti dal brief).

## Chiusura QA-G
- Console: nessun errore a pagina nei run (solo i warning dei validatori di sviluppo, già noti).
- File modificati nel repo: solo questo report e `docs/LEZIONI-AGENTI.md`.
