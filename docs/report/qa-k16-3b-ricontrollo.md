# QA K16-3b, ricontrollo dei ritocchi post-QA (report)

- Sessione: agente QA delegato, solo report, nessun fix. Branch `lavoro/k16-3b`, worktree del coordinatore in sola lettura.
- Dev server: porta 5185 (avviato e fermato da questa sessione). Chromium 1248, Playwright 1.64.1, un solo browser alla volta. Lingua IT (EN dove indicato).
- PG: derivati in scratchpad dal fixture `utente-taren-voss-kineticist-L5.json` (livello cambiato, talenti aggiunti) e seminati con `seed()`. `taren-L8`, `automa-L10` (ascendenza Automa, tolto Swift per avere velocità 7,5 m, aggiunti Arcane Propulsion e Fledgling Flight), `shadow-L18` (Taren L18 + Fly on Shadowed Wings). Per `automa-L10` ho forzato un ricalcolo con − / + di livello (un PG seminato non è ricalcolato all'apertura).
- Screenshot: `docs/report/qa-k16-3b-ricontrollo/`.
- Console: i warning `[proficiency] …` sono rumore noto.

## P1 — Testata desktop 1440 con volo attivo (Taren L8, Ascesa Ciclonica)
- Esito: OK
- Passi: 1) Taren L8, tab Impulsi, clic «Attiva effetto» sulla card di Ascesa Ciclonica. 2) Lettura del riquadro Velocità, IT e EN (1440x900).
- Atteso / osservato: IT «9 m, Volo 9 m» (prima dell'attivazione «9 m»); EN «30 ft, Fly 30 ft» (prima «30 ft») / identico. Nessun «volare».
- Nota minore: nella card attiva il testo è «Velocità volo: 9 m» (IT) e «Speed fly: 30 ft» (EN, ordine inglese innaturale: dovrebbe essere «Fly speed»). Non è la testata; cosmetica.
- Screenshot: p1-attivo-it.png, p1-attivo-en.png
- File sospetto: n.d. (eventualmente la chiave `pets.speed.fly` della card per l'EN)
- Gravità: n.d. (nessun difetto sulla testata)

## P2 — Profilo mobile 375 con volo attivo
- Esito: OK
- Passi: 1) Taren L8 a 375x812 (touch). 2) Tab ATTACCO: «Attiva effetto» su Ascesa Ciclonica. 3) Tab PROFILO: riquadro Velocità. 4) Misura di overflow su home, profilo, creazione.
- Atteso / osservato: Velocità «9 m, Volo 9 m» / identico. `scrollWidth` = `clientWidth` = 375 in tutte le viste (nessun overflow orizzontale). Nota: a 375 il riquadro Velocità sta nel tab PROFILO, non nella testata.
- Screenshot: p2-profilo-attivo-it.png
- File sospetto: n.d.
- Gravità: n.d.

## P3 — Velocità «Situazionale» (Arcane Propulsion / Fledgling Flight spenti)
- Esito: OK (con una nota di lingua da segnalare)
- Passi: 1) PG `automa-L10` (velocità 7,5 m). 2) Lettura del riquadro Velocità e del `title`, IT e EN. 3) Lettura del pannello situazionale.
- Atteso / osservato: IT «7,5 m · Situazionale: Volo 7,5 m (Arcane Propulsion)», `title` «7,5 m. Situazionale: Volo 7,5 m (Arcane Propulsion)»; EN «25 ft · Situational: Fly 25 ft (Arcane Propulsion)» / identico.
- Nome della fonte in inglese nella UI IT (solo segnalo): sì, «(Arcane Propulsion)» nella testata IT; nel pannello situazionale lo stesso PG mostra «Velocità Volo 25 (Propulsione Arcana; solo se: Arcane Propulsion)», cioè il nome della fonte è tradotto («Propulsione Arcana») ma il predicato dopo «solo se:» resta «Arcane Propulsion». La riga di Fledgling Flight nel pannello è «Volo Incerto / spento / Velocità Volo 15 (Volo Incerto)» (tradotto): il «Fledgling Flight» inglese noto in testata qui non compare perché, con la sola spunta spenta, la testata non elenca Volo Incerto (solo la velocità condizionale di Arcane Propulsion).
- Screenshot: p3-automa-L10-it-1440.png, p3-situ-automa-L10-it-1440.png
- File sospetto: nome fonte inglese in testata: `src/utils/recalcMovementSenses.ts` / `src/components/desktop/TopBar.tsx` (etichetta della fonte condizionale non localizzata); predicato «solo se: Arcane Propulsion»: componente che rende `predicate` nel pannello situazionale
- Gravità: cosmetica

## P4 — Pannello situazionale: Fly on Shadowed Wings
- Esito: OK
- Passi: 1) `shadow-L18` (Taren L18 + Fly on Shadowed Wings). 2) Apro il pannello, leggo la voce; spunto; leggo di nuovo. 3) EN.
- Atteso / osservato: IT «Volare su Ali d'Ombra attivo» (spento, poi «ATTIVO» con spunta); EN «Fly on Shadowed Wings active» (poi «ON») / identico. Con la spunta accesa la testata dice «9 m, Volo 9 m» (EN «30 ft, Fly 30 ft»).
- Nota: nelle righe del pannello i valori di volo in IT sono scritti senza unità: «Velocità Volo 30 (Volare su Ali d'Ombra)», «Velocità Volo 20/30 (Incoronato dalla Furia della Tempesta)». Il numero è in piedi (30 ft = 9 m) mentre la testata dice 9 m: incoerenza di unità nella UI IT (decisione utente: distanze in metri). Fuori lista.
- Screenshot: p4-spunta-on-it.png
- File sospetto: n.d. (rendering dei modificatori di velocità nel pannello situazionale)
- Gravità: bassa

## P5 — Gruppo «Aura cinetica» (Taren L18, Portale dell'Aria)
- Esito: OK
- Passi: 1) `shadow-L18`, pannello situazionale, gruppo «Aura cinetica». 2) Lettura delle righe spenta/accesa, IT e EN.
- Atteso / osservato: IT «Resistenza Aria, Elettricità 18 (Portale dell'Aria)» e «Immunità Aria, Elettricità (Portale dell'Aria)», nessun termine inglese; EN «Resistance Air, Electricity 18», «Immunity Air, Electricity». Resta uguale accesa («ATTIVO»).
- Screenshot: p5-aura-it.png, p5-aura-on-it.png
- File sospetto: n.d.
- Gravità: n.d.

## P6 — Testata 1440 e 1280: riquadro «Lingue» troncato
- Esito: OK
- Passi: 1) PG `lang-many` (Taren L18 + 5 × Multilingual, INT 18, 13 lingue: «Comune, Draconico, Nanico, Gnomesco, Goblin, Halfling, Jotun, Orchesco, Sylvan, Undercommon, Abyssal, Celestial, Infernal»). 2) Misure DOM a 1440 e 1280. 3) PG `lang-few` con 2 lingue («Comune, Elfico»); in una prova precedente con 1 sola («Comune»).
- Atteso / osservato: con 13 lingue il riquadro è largo 256 px = 16em (tetto), `overflow:hidden; white-space:nowrap; text-overflow:ellipsis`, `scrollWidth` 776 > `clientWidth` 256; a schermo il testo finisce a destra con «…» («Comune, Draconico, Nanico, Gnomesc…»). `title` = elenco completo (letto dall'attributo: l'hover vero non si vede in uno screenshot headless). Barra `.topbar-center` alta 47,5 px a entrambe le larghezze. I 6 punteggi, con 13 lingue: a 1440 x = 827/895/963/1031/1099/1167 (largh. 60), a 1280 x = 827/870/912/957/... (largh. 37-42); nessun overflow del documento (1440=1440, 1280=1280). Con 1-2 lingue il riquadro misura 52 e 94 px (3,3 e 5,9 em), non 16em.
- Nota: i punteggi non si spostano finché il testo è troncato (tetto 16em), ma il gruppo centrato si sposta se il riquadro Lingue cambia larghezza (a 1440 con 2 lingue il primo punteggio è a x=764 invece di 827: ~63 px). Centraggio normale, non un difetto.
- Anche «Sensi» ha l'ellissi («Visione in p…») e il nome PG lungo («lang-m…»).
- Screenshot: p6-lang-many-1440.png, p6-lang-many-1280.png, p6-lang-few-1440.png
- File sospetto: n.d.
- Gravità: n.d.

## P7 — Planner (piano livelli) desktop 1440: tastiera
- Esito: OK
- Passi: 1) Taren L8, 1440x900. 2) Focus sull'ultima riga del livello 3 («Estrarre l'Elemento»), 9 × Tab. 3) Invio e Spazio su una riga del livello 4. 4) Riga con select: Livello 11 «Acume Astuto — scelta» (la card contiene un `select`; ne esistono 8 nel piano). Misure di `outline` e dei rettangoli.
- Atteso / osservato: Tab porta il focus sulle 4 righe del livello 4 una per una (Incremento di caratteristica, Talento di classe «Scatto Fulmineo», Archetipo gratuito «Preparazione di Impacchi», Talento di abilità «Lottatore dei Titani»), poi sulla prima del livello 5 / identico. Anello `outline: 2px solid` oro (rgb(214,178,63), offset -1px o -2px, quindi dentro il bordo). La posizione dei livelli (tops 201/543/866/1461) e dei rettangoli delle righe non cambia tra uno stop e l'altro: l'anello non sposta il layout. Invio e Spazio sulla riga del L4 aprono il modale «Talento di classe». Riga con select: un solo stop, il `select` (anello oro 2px, offset 1px), la card attorno non è focusabile (`tabindex` assente) e al Tab successivo si passa alla riga dopo; rettangolo della card identico prima/dopo (31,533.5,173x79); Invio sul select non apre alcun modale.
- Note (fuori lista, non indagate): (a) un `.focus()` da script (senza tastiera) mostra sulla card e sul select un anello bianco da 3px (`outline: solid 3px rgb(255,255,255)`) invece di quello oro: probabile regola `:focus` globale più `:focus-visible` oro; con Tab reale l'anello è oro. (b) Dopo Invio il modale si apre ma `document.activeElement` resta la card dietro (il focus non entra nel modale).
- Screenshot: p7-tab-3.png, p7-tab-5.png, p7-select.png, p7-enter.png
- File sospetto: n.d. (per la nota b: il componente `DetailModal`/selettore, non indagato)
- Gravità: n.d.

## P8 — Libreria effetti: ordine Piastre Ablative, livello Volo Giovanile, warning `attackItemBonus`
- Esito: PARZIALE (2 voci su 3 verificate OK; la terza NON provata per fine budget)
- Passi: 1) Taren L8, +Bonus → tab Effetti, ricerca «Piastre Ablative», «Volo Giovanile», «Juvenile» (IT).
- Atteso / osservato: «Piastre Ablative per Armatura» in ordine di grado: Inferiore (L1), Moderato (L3), Superiore (L7), Maggiore (L13), Supremo (L19) / identico (in cima c'è in più la voce «Suggeriti per questo personaggio»: Superiore L7, come atteso). «Volo Giovanile» = Talenti · Livello 5 / identico.
- NON PROVATO: PG Cinetista fuoco L14 con Portale del Fuoco e console durante l'apertura/tiro dell'Esplosione Elementale (warning `@blast.flags.system.attackItemBonus`). Preparato ma non eseguito: serve un PG derivato da Taren con `classSpecializationId` = `PfeDtJBJdUun0THS` (Fire Gate), giunzioni `fire_impulse_junction` ecc. e impulsi Burning Jet / Flying Flame. Il codice che ora definisce la variabile è in `src/utils/formulaEvaluator.ts:477-479` (verificato solo leggendo).
- Screenshot: p8-effetti.png (nella cartella degli screenshot locali dello scratchpad, non copiato)
- File sospetto: n.d.
- Gravità: n.d.

## Anomalie fuori lista (una riga l'una, non indagate)
- Pannello situazionale IT: valori di volo senza unità («Velocità Volo 30 (Volare su Ali d'Ombra)», «Velocità Volo 20/30 (Incoronato dalla Furia della Tempesta)»), mentre la testata dice 9 m: incoerenza di unità.
- Predicato «solo se: Arcane Propulsion» e fonte «(Arcane Propulsion)» in testata non localizzati in IT (nel pannello la voce è «Propulsione Arcana»).
- Card impulso EN: «Speed fly: 30 ft» (ordine inglese innaturale).
- Dopo Invio su una riga del piano il modale si apre ma il focus resta sulla card dietro; focus da script = anello bianco 3px (non con Tab).

## Cosa NON è verificato
- P8, terza voce (Cinetista fuoco L14, console).
- P8 in EN (il pulsante +Bonus non è stato trovato dallo script EN; non indagato).
- P2 in EN. P1/P2/P3 con PG creati dall'interfaccia (tutti derivati da JSON di Taren Voss; `automa-L10` ha ascendenza Automa forzata e Swift tolto).
- Hover reale del `title` (verificato solo l'attributo).

## Chiusura
- Dev server porta 5185 avviato da questa sessione (vedi nota nel messaggio finale sullo stato); Chromium chiuso a fine di ogni script. Budget dell'agente finito: report parziale.
- Riepilogo: P1-P7 OK, P8 parziale (2/3 OK, 1 non provato). Nessun KO.
- Lezione nuova: nessuna. Candidato strumento: un fixture derivato (script `mk*.cjs` in scratchpad: Taren con ascendenza Automa/lingue/talenti aggiunti) da promuovere in `scripts/qa/fixtures/`.

