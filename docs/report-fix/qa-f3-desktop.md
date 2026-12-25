# QA browser desktop, fix fase 3 (F3-A, F3-B, F3-C, layout 768)

Sessione: riserva-b4 (Sonnet), solo report. Coordinatore: Coord-B.
- Branch/punta: `lavoro/fase3-chiusura` @ 8ff69fc1. Dev server porta **5211**, un solo Chromium (Playwright 1.64.1, cartella di lavoro nello scratchpad `…\56a179ba-…\scratchpad\qa`; scatti in `…\scratchpad\qa\shots\`).
- Viewport 1440x900 salvo D8 (768 e 1024). Lingua IT.
- PG seminati in `localStorage` (script `seed.mjs`, derivati dalla fixture `F-guerriero-monk-dedication-L16` con classe/livello/talenti cambiati): `qa-ladro-a` (Ladro L4, nessun talento), `qa-ladro-b` (Ladro L4, Magia Minore al L2), `qa-mago-canny` (Mago L3, Canny Acumen nello slot generale L3), `qa-bardo` (Bardo L12: Dedica Magaambyan L2, Uzunjati Storytelling L6, Adept Storyteller L12, Performance addestrata→aumento al L3), `qa-bardo-vp` (Bardo L8 con Esecutore Virtuoso L7), `qa-nome-lungo` (nome lungo, L3).

## Esito sintetico
(aggiornato a fine sessione)

## Percorsi

### D1 — Selettore talenti, scheda "Tutti"
- Esito: OK (con una parte non osservabile: talento `level-too-high`)
- Passi: 1) `qa-ladro-a`, riga "Talento di classe" del livello 2 → selettore. 2) Schede: Classe 17 · Dedizioni 189 · Talenti di archetipo 3 · Archetipi di classe 13 · **Tutti 222** (ultima, conteggio = somma). 3) Clic su Tutti: 222 righe, di cui 86 normali e 136 grigie (`prereq-unmet`). 4) Clic sulla prima grigia (Dedizione Corsaro Sottomarino): il dettaglio si apre, "Prerequisiti mancanti" in rosso, **"Seleziona" disabilitato**. 5) Ricerca di una stringa inesistente su Tutti: "Nessun risultato trovato", nessun suggerimento "altre schede". 6) Ricerca "Magia" su Tutti: resta sulla scheda Tutti, 1 risultato, nessun suggerimento. 7) Slot di classe del livello 1 (un solo tipo): nessuna scheda Tutti (voluto). 8) Slot del livello 4: Tutti 254 = 33+205+3+13.
- Atteso / osservato: come da report F3-A / come atteso. Non osservato: talento grigio per `level-too-high`, perché nessuno slot offre talenti sopra il proprio livello (solo livelli 1-2 nello slot L2, 1-4 nello slot L4): resta coperto solo dal test unitario.
- Screenshot: `shots/d1-tutti.png`, `shots/d1-gray-detail.png`, `shots/d1-search-tutti.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)

### D2 — Riga "Fonte: …" nel dettaglio
- Esito: OK
- Passi: dettaglio di Assalto Subdolo (selezionabile) e di Dedizione Corsaro Sottomarino (grigio).
- Atteso / osservato: riga "Fonte: Pathfinder Player Core" / "Fonte: Pathfinder Lost Omens Hellfire Dispatches" subito sotto i tratti livello/classe/rarità, sopra "Regole". `div.detail-source` presente in entrambi.
- Screenshot: `shots/d2-detail-fonte.png`, `shots/d1-gray-detail.png`
- File sospetto: n.d.
- Gravità: n.d.
- Nota cosmetica: "Fonte:" è resa in grassetto e della stessa taglia del testo di regole (nel gray-detail pare più grande delle etichette del livello): non è un difetto di funzione.

### D3 — Filtro livello, slot di classe di livello 2
- Esito: OK
- Passi: select "Tutti i livelli" nello slot L2 (schede Classe e Tutti), poi scelta di ogni livello su Tutti.
- Atteso / osservato: opzioni solo `Tutti i livelli / Livello 1 / Livello 2` (nel slot L1: solo `Livello 1`; nello slot L4: 1/2/4, nessun livello 3 perché senza risultati). Su Tutti: Livello 1 = 7 righe, Livello 2 = 215 righe (7+215 = 222).
- Screenshot: n.d.
- File sospetto: n.d.
- Gravità: n.d.

### D4 — Plan: tendina di Canny Acumen (Mago 3)
- Esito: OK
- Passi: 1) `qa-mago-canny`, riga figlia "ACUME ASTUTO — SCELTA" nel livello 3 (generale). 2) Prima della scelta: tendina con segnaposto "Seleziona…" + opzioni Tempra/Riflessi/Volontà/Percezione, classe `unanswered`, riga con "⚠ Scelta richiesta" (screenshot `d4-plan-unanswered.png`). 3) Scelte in sequenza Tempra → Volontà → Riflessi → Percezione → Tempra; dopo ogni scelta letti valore della tendina a 0/0,3/1/3 s e salvezze/percezione dalla testata. 4) Ricarica della pagina.
- Atteso / osservato: come atteso. Salvezze (Tem/Rif/Vol) e Percezione sulla testata partono da +5/+5/+7 e Perc +5; Tempra → +7/+5/+7; Volontà → +5/+5/+7 (era già esperto, nessun cambio); Riflessi → +5/+7/+7; Percezione → Perc +7; Tempra → +7/+5/+7. Il valore della tendina è subito quello nuovo e **non rimbalza** mai su quello vecchio (0 ms, 300 ms, 1 s, 3 s). Tendina disattivata a 0 ms dopo la scelta (`planStale`), di nuovo attiva dopo ≤300 ms. `localStorage`: `canny-acumen` con `choices: ["system.saves.fortitude.rank"]`. Dopo ricarica la scelta resta (Tempra, salvezze +7/+5/+7).
- Screenshot: `shots/d4-plan-unanswered.png`, `shots/d4-tempra.png`, `shots/d4-after-reload.png`, `shots/d4-plan-select.png`
- File sospetto: n.d.
- Gravità: n.d.
- Nota: la tendina espone come `value` la stringa grezza `system.saves.fortitude.rank` (non visibile all'utente; la label è corretta).

### D5 — Plan: talento innato con tradizione + incantesimo (Magia Minore, Ladro)
- Esito: KO parziale (stato residuo dopo il cambio di tradizione)
- Passi: 1) `qa-ladro-b` (Magia Minore al L2): righe figlie "TRADIZIONE MAGICA" (tendina Arcano/Divino/Occulto/Primordiale, "Scelta richiesta" se vuota), "TRUCCHETTO 1" e "TRUCCHETTO 2" (apertura modale, non tendine: scelta con molte opzioni, voluto). 2) Tradizione Arcano → modale Trucchetto 1: 50 opzioni; scelto Spruzzo Acido (arcana/primordiale). 3) Cambiata la tradizione in Divino, Occulto, Primordiale: la tendina resta attiva, i modali offrono rispettivamente 30, 37, 41 opzioni, diverse dall'elenco arcano (es. solo in Divino: Lancia Divina, Guida, Inno Tormentoso…; solo in Arcano: Esplosione Caustica, Arco Elettrico, Morso Gelido…). 4) Scelto Lancia Divina nel Trucchetto 2 con tradizione Divino, poi tradizione Arcano.
- Atteso / osservato: **le opzioni seguono la nuova tradizione** (OK). **Ma la scelta già fatta resta**: dopo il passaggio Arcano → Divino/Occulto la riga Trucchetto 1 mostra ancora "Spruzzo Acido" (non è un incantesimo divino/occulto) e il modale lo elenca selezionato tra le opzioni; dopo Divino → Arcano la riga Trucchetto 2 mostra ancora "Lancia Divina". `localStorage` conserva `cantrip1`/`cantrip2` della tradizione vecchia. Nessun avviso "scelta richiesta" né azzeramento: un trucchetto incoerente con la tradizione può restare tra gli incantesimi concessi.
- Screenshot: `shots/d5-initial.png`, `shots/d5-modal-arcano.png`, `shots/d5-arcano-picked.png`, `shots/d5-stale.png`
- File sospetto: `src/utils/featPlanChoices.ts` (~righe 404-420, opzioni filtrate per tradizione ma `value` salvato mantenuto) e il salvataggio della tradizione (`INNATE_TRADITION_KEY` in `innateSpellSources.ts`)
- Gravità: media (può essere voluta dalla regola "mai cancellare le scelte", ma lascia un incantesimo di tradizione sbagliata senza segnale; decisione di design al coordinatore)

### D6 — B306: Narratore Esperto (Adept Storyteller), menu "Invidia del Talento"
- Esito: OK
- Passi: `qa-bardo` (Bardo L12: Dedizione dell'Assistente Magaambyano, Narratore Esperto nello slot di classe del L12; Uzunjati Storytelling seminato). Le due righe figlie "NARRATORE ESPERTO — TALENTO DI ABILITÀ DI ESIBIZIONE (LIVELLO 7 O INFERIORE) 1/2" sono modali con elenco (non tendine). 1) Menu 1 aperto prima di ogni scelta. 2) Scelto Esecutore Virtuoso, riaperti menu 1 e menu 2. 3) Scelto Esibizione Affascinante nel menu 2, riaperto il menu 1.
- Atteso / osservato: menu 1 iniziale = 7 voci (Esecutore Virtuoso, Esibizione Affascinante, Esibizione Impressionante, Intrattenere Distraente, Recupero Comico, Sputo Comico, Vanto Trionfante), **senza** Invidia del Talento. Dopo Esecutore Virtuoso: menu 1 = 8 voci con Invidia del Talento ed Esecutore Virtuoso; menu 2 = 7 voci con Invidia del Talento e senza Esecutore Virtuoso. Dopo Esibizione Affascinante nel menu 2: il menu 1 (7 voci) non la offre più, Invidia resta in entrambi. Salvato: `adeptStorytellerFeatA = virtuosic-performer`, `…FeatB = fascinating-performance`. Come da analisi F3-C: comportamento voluto, confermato nel browser.
- Screenshot: `shots/d6-menu1-initial.png`, `shots/d6-menu1-after.png`, `shots/d6-menu2-after.png`
- File sospetto: n.d.
- Gravità: n.d.
- Nota: "Maestro dell'Apprendista" (visto nel QA precedente) non compare tra le voci di questo PG.

### D7 — B307: nessuna formula grezza nel pannello situazionale
- Esito: OK
- Passi: `qa-bardo-vp` (Bardo L8 con Esecutore Virtuoso al L7, nessun tipo di esibizione scelto) e `qa-bardo`; pannello "Effetti situazionali" aperto; cercati nell'intero testo della pagina `{item|`, `{actor|`, `performanceType`, `rulesSelections`; ripetuto sulle tab Difesa, Azioni e Talenti.
- Atteso / osservato: il pannello mostra solo "+1 Stato – Tutti i tiri salvezza (Inno Coraggioso; solo se: Paura)": nessuna formula grezza in pagina né nelle tre tab. Esecutore Virtuoso senza tipo non produce nessuna riga situazionale (coerente con "solo voci attivabili").
- Screenshot: `shots/d7-qa-bardo-vp.png`
- File sospetto: n.d.
- Gravità: n.d.

### D8 — Layout 768 (testata, velocità, select iniziativa) e 1024 invariato
- Esito: OK
- Passi: `qa-nome-lungo` ("Aldebaran Cuordileone di Altavalle", Guerriero L3, velocità 30 ft) a 768x900, 1024x900 e 1440x900; misurati altezza testata, troncamenti (`scrollWidth > clientWidth`, `text-overflow: ellipsis`) nella fascia alta, velocità, select iniziativa (testo selezionato e dimensione del font), overflow orizzontale del documento.
- Atteso / osservato: **768**: testata su due righe (altezza 108 px): nome intero ("Aldebaran Cuordileone di Altavalle", nessun troncamento), riga 2 con Livello/PE/Taglia/Velocità "30 ft" intera (29/29 px)/Lingue e le sei caratteristiche; select iniziativa a 12 px con "Esplorazione / combattimento" e "Percezione" interi; nessun overflow orizzontale; nessun elemento con ellissi nella testata. **1024**: testata ad una sola riga (altezza 48 px), come prima; "30 ft" intera; nessun overflow orizzontale. **1440**: una riga (48 px).
- Screenshot: `shots/d8-768.png`, `shots/d8-1024.png`, `shots/d8-1440.png`
- File sospetto: n.d.
- Gravità: n.d.
- Non verificato: velocità "25 ft" (il PG ha 30 ft: la regola riguarda la larghezza della cella, la cifra a 2 cifre è intera); terza riga della testata con sensi/lingue lunghi.

## Anomalie fuori lista (una riga l'una, non indagate)
- A1 (cosmetica/bassa, fuori dal 768): a 1024 e 1440 il nome lungo è troncato con "…" (a 1024 resta una colonna da 80 px: "Aldebar…"); è la testata "invariata" attesa, ma un nome lungo non è leggibile intero da 1024 in su. `src/styles/desktop.css` (`.character-name`).
- A2 (cosmetica): a 1024 il select "Contesto dell'iniziativa" mostra "Esplorazione / combattimer" tagliato (font 13,6 px, colonna da 213 px); a 768 invece è intero (12 px).
- A3 (nota): `qa-bardo`, Uzunjati Storytelling seminato al L6 come talento "archetype" non compare in nessuna riga del Plan (nota già in LEZIONI: i talenti `slotType:'archetype'` non occupano slot).
- A4 (nota): la tendina di D4 espone come `value` della `<option>` la stringa `system.saves.fortitude.rank` (nessun impatto visibile).

## Cosa NON è stato verificato
- Mobile (375): fuori lista (riservato alla sessione QA mobile).
- Talento grigio per `level-too-high` nel selettore (nessuno slot lo offre da UI; solo test unitario).
- Velocità "25 ft" e testata a tre righe a 768 con sensi/lingue molto lunghi.
- Console: nessuna analisi sistematica (script `launch()` raccoglie error/warning in `console.log` nella cartella di lavoro; non letto riga per riga).
- Suite completa, `tsc`, lint: non lanciati (compito solo browser).

## Chiusura
Dev server porta 5211 fermato a fine lavoro (PID 39600 e 7516 terminati); nessun Chromium Playwright rimasto. Chromium chiuso a ogni script (`ctx.close()` in `finally`).

## Esito sintetico
D1 OK, D2 OK, D3 OK, D4 OK, D6 OK, D7 OK, D8 OK, **D5 KO parziale** (le opzioni seguono la nuova tradizione, ma la scelta di incantesimo già fatta nella tradizione vecchia resta mostrata e salvata, senza avviso).
