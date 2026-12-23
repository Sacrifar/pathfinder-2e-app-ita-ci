# Report QA fase 6 — desktop 1440x900

- Porta usata: **5183** (la 5181 assegnata era già occupata da un Vite di un'altra sessione, avviato dal checkout principale `C:\Pathbuilder2e Ita\pathfinder-2e-app-ita-1`, non dal worktree del coordinatore: non l'ho toccato). Dev server avviato da me sul worktree del coordinatore, branch `lavoro/fase6-gm-dashboard`.
- Viewport 1440x900, Chromium (Playwright 1.64.1, profilo persistente `qa/gm1`), lingua IT (EN dove indicato). Nessun accesso Google, nessuna credenziale.
- Cartella di lavoro: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\46f68eb8-548f-4c45-bbfa-851426ea418d\scratchpad\qa` (script `p*.mjs`, screenshot in `shots/`, `console.log`).
- Console: solo avvisi `[proficiency] ...` dei validatori dev (note, ~900 a giro, già noti come rumore); nessun errore rosso né pageerror in nessun giro finora.

### P1 — Archivio creature
- Esito: **OK** (due osservazioni cosmetiche)
- Passi: 1) `/gm/monsters?tab=archive`: «6121 creature su 6121». 2) `goblin warrior` → 3 creature (Goblin Warrior, (BB), (PFS 1-01)); `dragon -ancient -adult` → 317; `zzzzzz` → «Nessuna creatura corrisponde a ricerca e filtri.». 3) min 5 / max 2 → nota «Il livello minimo era maggiore del massimo: i due valori sono stati scambiati.» e 1864 risultati. 4) cerca `goblin` + rarità Comune: «Azzera filtri» → ricerca resta («goblin»), rarità/min/max vuoti, pulsante disattivato. 5) ricerca `dragon` + min 3 / max 7 + tipo aberration → ricarica pagina: tutto ripristinato identico (2 creature). 6) lista completa 6121: scroll a 0/25/50/75/99,9/100 %: 0 sovrapposizioni di righe in tutte le posizioni (scrollHeight 244840 px, finestra virtuale 22-29 righe). 7) Livello del gruppo: 5 → legenda 5 voci, pillole «Liv. N» con numero e colore (fasce too-weak/below/even/above/too-strong tutte viste); 0, 21, 3.5 → bordo rosso (rgb 248,113,113), `aria-invalid=true`, messaggio «Scrivi un numero intero da 1 a 20. Il calcolo continua a usare 5.»; tornando a 5 il bordo torna normale.
- Atteso / osservato: come atteso. Osservazioni: (a) con min 5 / max 2 i campi continuano a mostrare «5» e «2» (non vengono scambiati a video; è scambiato solo il filtro applicato, la nota lo dice). (b) Il bordo rosso/rosato visto in uno screenshot era lo stile `:focus` del campo, non uno stato invalido residuo (ricontrollato fuori focus: bordo normale, nessun messaggio).
- Screenshot: shots/p1-*.png (p1-party-5-colors.png mostra legenda e pillole)
- File sospetto: n.d. (src/components/desktop/GMCreatureBrowser.tsx per (a))
- Gravità: cosmetica (a)

### P8 — Regressioni e console
- Esito: **OK**
- Passi: 1) `/gm/monsters` (tab combattimento) e `?tab=editor`: nessuna richiesta a `creature-index.generated.js` / shard (0 richieste). 2) Clic su «Archivio creature»: parte `src/data/generated/creature-index.generated.js` (solo allora). 3) `/browse`: lista stirpi, schede Talenti: «6486 risultati», filtri Livello/Tipo/Rarità; ricerca `power attack` → 1 risultato «Colpo Vizioso / Vicious Swing»; apertura del dettaglio (Livello 1, CLASSE Guerriero, testo) ok. 4) Console in tutti i giri: nessun errore/pageerror, solo avvisi `[proficiency]`.
- Atteso / osservato: come atteso.
- Screenshot: shots/p8-browse.png, p8-browse-feats-search.png, p8-browse-feat-detail.png
- File sospetto: n.d.
- Gravità: –

### P2 — Statblock dall'archivio (IT)
- Esito: **OK** con 2 anomalie minori (bassa/cosmetica)
- Passi: 1) cerca `aapoph` → Aapoph Granitescale: CA «24 (22 with shed scales)» con nota, PF 120, Reazioni «Chipping Scales» e «Reactive Strike», velocità «7,5 m», sensi «scent 9 m (imprecise)», telepatia «30 m». 2) Dark Naga: blocco «Incantesimi» (arcani spontanei CD 26, attacco +18; occulti innati CD 25, +17; Costante 3° Mind Reading); clic su «Blink» → modale «Sfarfallio · Rango 4 · ARCANO/OCCULTO», teletrasporto «3 m»; Esc lo chiude, lo statblock resta. 3) Angelic Chorus: righe «A volontà (4°)/(3°)», «Costante (5°)», «Trucchetti (6°)», «Rituali»; PF 210 con segmenti; velocità «9 m, fly 12 m». 4) Avviso «Nomi e descrizioni sono in inglese: non esiste ancora una traduzione italiana dei mostri.» presente in tutti. 5) Clic rapido: 6 righe di fila ×3 → sempre lo statblock dell'ultima («Animated Blade»), mai quello della precedente; sequenza 1→0→2 ×3 → sempre la terza.
- Atteso / osservato: come atteso. Anomalie: (a) Angelic Chorus, tile PF: sotto «210» compare la nota ripetuta «(4 segments); Thresholds 210 (4 segments); Thresholds 140 (3 segments), 70 (2 segments)» (duplicato del testo). (b) Il pulsante «Tiro Segreto GM» va su 3 righe a capo («Tiro / Segret / o GM») nella colonna stretta dell'archivio (taglio sillabico).
- Nota: nei testi in inglese (descrizioni/azioni) restano misure in «feet» («Telepathy 100 feet», «20 feet», «15-foot burst»): coerente con l'avviso «descrizioni in inglese», ma la riga «Linguaggi» le ha convertite in metri («Telepathy 30 m»).
- Screenshot: shots/p2-aapoph-it.png, p2-darknaga-it.png, p2-blink-detail-it.png, p2-blink-closed-it.png, p2-angelic-it.png
- File sospetto: (a) src/data/creatureIndex.ts / conversione hpNote nello statblock (`hpNote` duplicato); (b) src/styles/gm-creatures.css / gm-monsters.css (pulsante tiro segreto)
- Gravità: (a) bassa, (b) cosmetica

### P3 — Élite/Debole
- Esito: **KO parziale** (1 difetto di flusso, media; il resto OK)
- Passi: 1) archivio → Goblin Warrior → Élite: anteprima «Élite: Goblin Warrior (Élite)» (Liv -1→1, PF 6→16, CA 16→18, Percezione/TS +2, abilità +2, attacchi +7→+9, danno 1d6→1d6+2); «Salva Goblin Warrior (Élite) nel mio bestiario» → messaggio «Goblin Warrior (Élite) è stato aggiunto al tuo bestiario come copia modificabile.», anteprima chiusa, in `pf2e-gm-monsters` la copia `Goblin Warrior (Élite)` L1 hp16; la creatura dell'archivio resta L-1 / PF 6. 2) Tab Combattimento: Élite su «Goblin Warrior (Livello -1)» → nuova copia «Goblin Warrior (Élite) (Livello 1)», l'originale resta, la selezione resta sull'originale, messaggio sparito dopo ~6,1 s. 3) Selezionata la copia Élite: pulsanti Élite e Debole entrambi disattivati con title e testo «Questa creatura è già élite o debole: le regole sconsigliano di applicare due volte un aggiustamento.». 4) Creatura di livello -1: Debole disattivato (title «Una creatura di livello -1 non può diventare più debole.»). 5) Dark Naga (L7) copiata dall'archivio: Debole dal bestiario (tab Combattimento) → anteprima (Liv 7→6, PF 115→95, CA 27→25, TS/Perc −2, attacco +19→+17, danno 2d8+5→2d8+3, CD veleno 25→23, CD/attacco incantesimi 26/18→24/16, 25/17→23/15, nota sul danno degli incantesimi) → copia «Dark Naga (Debole)» L6 PF95, originale intatto L7 PF115, msg sparito ~6,1 s. 6) Tab Editor: Élite su Dark Naga → «Dark Naga (Élite)» L8 PF135 aggiunto alla lista, selezione resta sull'originale; selezionando un altro mostro il messaggio sparisce subito.
- Atteso / osservato: come atteso, tranne: **bestiario vuoto + copia dall'archivio → scheda Combattimento mostra «Nessun mostro. Creane uno per iniziare.»** pur avendo 1 mostro (l'editor lo elenca, ma nessuno risulta selezionato e non c'è statblock): `selectedId` resta `''` quando si copia con la lista vuota. Riproduzione: svuoto `pf2e-gm-monsters`, `/gm/monsters?tab=archive` → Goblin Warrior → «Copia nel mio bestiario» → tab «Tavolo di Gioco & Combattimento». Dopo un ricarico della pagina il mostro compare normalmente.
- Screenshot: shots/p3-archive-elite-preview.png, p3-archive-elite-saved.png, p3-combat-elite-saved.png, p3-already-elite-buttons.png, p3-combat-weak-preview.png, p3-combat-weak-saved.png, p3-editor-elite-preview.png, p3-editor-elite-saved.png, p3-combat-after-copy-empty-bestiary.png (difetto)
- File sospetto: src/pages/GMMonstersPage.tsx (`handleCopyFromArchive`, ~riga 122: non fa `setSelectedId` se `selectedId` è vuoto)
- Gravità: media (solo al primo mostro del bestiario)

### P4 — Tiri dello statblock
- Esito: **OK** con 3 osservazioni (2 bassa, 1 media da valutare)
- Passi: 1) Dark Naga (Fangs «Agile»): 3 pulsanti +19 / +15 / +11 (agile −4/−8), Aapoph (non agile) +17 / +12 / +7 (−5/−10), aria-label «Tira colpire: 2° attacco +12», title con la regola; ogni clic apre la finestra dadi con etichetta «Dark Naga: Fangs - Tira colpire (1° attacco)» e riga nel registro («Tiri recenti»). 2) «Tira danno» (formula 2d8+5) e «Critico»: etichetta «Danno critico (×2)», testo «Critico: N (×2)», title «Colpo critico: il danno si tira normalmente e il totale viene raddoppiato (la formula mostrata è quella originale)», formula originale visibile accanto («2d8+5 piercing»). 3) Letale: `deadly-2d8` / `deadly-d10` non si trovano con la ricerca per tratto dell'archivio (0 risultati: il tratto sta negli attacchi, non nell'indice); trovati con uno script sui dati: **Amalgamite** (Warping Ray +27, `deadly-2d8`) e **Ammut** (Foot +30, `deadly-d10`): il title del Critico aggiunge «Questo Colpo è letale 2d8: dopo il raddoppio si aggiunge 2d8.» (analogo «letale d10 … 1d10») e l'etichetta del tiro è «Amalgamite: Warping Ray - Danno critico (×2) · letale 2d8». 4) Prova semplice: CD 5 / CD 11 / «Altra CD» (valore iniziale 10) + «Tira»; campo vuoto → «Tira» disattivato; 0, −3, 1.5, 100, 007 → disattivato; 1, 15, 99 → attivo; esito «d20 N contro CD 5: successo/fallimento», riga di registro «Aapoph Granitescale: Prova semplice CD 5». 5) Dadi nel testo: «1d4» e «2d4» cliccabili (Aapoph/Fetchling), il totale compare accanto «(1)» e nel registro.
- Atteso / osservato: come atteso. Osservazioni:
  (a) **Il totale provvisorio cambia dopo l'animazione 3D (~4-6 s)**: es. prova semplice CD 5 → subito «d20 4 contro CD 5: fallimento», dopo ~5 s «d20 16 … successo» (stessa cosa su attacchi: 34 poi 27). È la «correzione dei dadi 3D» documentata nel codice, ma l'esito mostrato prima della fine dell'animazione può ribaltarsi. Chiudendo la finestra dadi dopo 250 ms il valore provvisorio resta quello definitivo (nessuna correzione). Non specifico della fase 6 (sistema dadi esistente); da valutare con l'utente. Gravità: media.
  (b) Una sola volta (non riprodotto in 8 tentativi di stress) una prova semplice CD 5 ha dato «d20 0 contro CD 5: fallimento» (totale 0 anche nel registro) dopo aver chiuso con Esc una finestra dadi a metà animazione e aver tirato subito un'altra prova. Sporadico, non indagato. Gravità: bassa.
  (c) Etichette dei tratti dell'attacco non uniformi: «Warping Ray +27 (**Deadly-2d8**, Magico, **Range 30 m**)» (tratto e «Range» non tradotti) mentre Ammut mostra «Letale d10», «Portata 3 m». Gravità: bassa.
- Screenshot: shots/p4-naga-attack-*.png, p4-naga-crit.png, p4-deadly-amalgamite*.png, p4-deadly-ammut*.png, p4-flat-settled.png, p4-dicelink.png
- File sospetto: (a) src/hooks/useDiceRoller / GlobalDiceDisplay.tsx; (c) src/utils/monsterTraitLabel (o `monsterTraitLabel` in GMMonsterStatBlock.tsx)
- Gravità: vedi sopra

### P2 (controllo EN)
- Esito: **OK**. Archivio in inglese: velocità «25 ft», sensi «scent 30 ft», linguaggi «Telepathy 100 feet», livello «LEVEL 6», incantesimi «Cantrips (4th)», «At will (4th)», «Constant (5th)»; modale Blink «Flicker · Rank 4» (nome EN, «Cast: 2», «Duration: 1 minute»); Esc chiude; l'avviso «Nomi e descrizioni sono in inglese…» NON compare (corretto). Clic rapido: sempre l'ultima creatura. Stessa anomalia PF/«Thresholds» ripetuta di Angelic Chorus anche in EN (riga 286: «HP 210 (4 segments); Thresholds 140…» come azione «Troop Defenses» + nota sul tile PF).

### P5 — Ricerca rapida (IT + controllo EN)
- Esito: **OK**
- Passi (IT, tab Combattimento, colonna statblock): `palla di fuoco` → dettaglio «INCANTESIMO · Palla di Fuoco · Livello 3 … Raggio: 150 m · Area: esplosione di 6 m»; `spaventato` → «CONDIZIONE · Spaventato · CON VALORE»; `magic missile` → «Sbarramento di Forza» (= Force Barrage, nome pre-remaster trovato); `a` → «14662 corrispondenze: mostrate le prime 50. Restringi la ricerca per ridurle.» + 6 righe + «Mostra altri 1/Mostra meno» (espande a 7 e richiude); `zzzzqqq` → «Nessun risultato per "zzzzqqq".». Tastiera su `palla`: Giù → 1ª riga attiva (`aria-activedescendant` valorizzato), Giù×2 → 2ª, Su → 1ª, Su → nessuna; Invio sulla riga attiva → il dettaglio diventa «Palla di Fumo (Superiore) · Livello 7»; scrivere → Esc svuota il campo e il pannello torna al suggerimento «Cerca nei nomi italiani e inglesi, compresi i vecchi nomi pre-remaster.» → riscrivere `spaventato` → il pannello riappare. Il pannello sta sopra lo statblock (lookup y 206-571 / statblock da y 645): non lo copre, lo spinge in basso; allo scroll si muovono insieme (non sticky). `elementFromPoint` sullo statblock → non nel lookup.
- Controllo EN: titolo «Quick lookup», placeholder «Spell, feat, action, condition, item...»; `fireball` → Fireball (Range: 500 feet, Area: 20-foot burst); `frightened`; `magic missile` → «Force Barrage»; `a` → «12575 matches: showing the first 50.»; `zzzzqqq` → «No results for "zzzzqqq".»; stessa tastiera e Esc; ok.
- Atteso / osservato: come atteso.
- Screenshot: shots/p5-it-*.png, p5-en-*.png
- File sospetto: –
- Gravità: –

### P6 — Cheat sheet
- Esito: **OK** (un punto «scorrimento interno» non osservabile a 1440 px)
- Passi: 1) Pulsante «Cheat sheet» nella colonna statblock (tab Combattimento): si apre il modale `role=dialog`, focus sul campo «Cerca nel cheat sheet». 2) Indice a 14 voci (CD per livello … Prova semplice); scorrendo il corpo da 0 a 100 % la voce evidenziata segue la sezione in vista (CD per livello → CD semplici → Punti esperienza → Caduta → Danni ambientali → Porte… → Guadagnare reddito → Terreno → Prova semplice); clic su una voce dell'indice → quella voce diventa attiva (Caduta, Prova semplice). 3) Ricerca `caduta` → 1 sezione «Caduta», indice ridotto alla sola voce; `zzzz` → «Nessuna voce corrisponde a «zzzz».», 0 sezioni. 4) Sezione Caduta in metri («circa 1,7 per ogni metro», «Fino a 1,5 m», tabella 3 m=5 … 450 m=750): nessun «ft»/«piedi»/«feet» in tutto il cheat sheet (regex su tutto il testo: 0 occorrenze). 5) Prova semplice: chip «Occultato (CD 5)» / «Nascosto (CD 11)» / «Altra CD» (campo CD valore iniziale 10), «Tira la prova semplice» → verdetto «d20 10 contro CD 5: successo» che dopo l'animazione 3D (~6 s) diventa «d20 15 … successo» (stessa correzione 3D di P4a); riga nel registro: «Prova semplice, CD 5» (e «CD 12» per la CD libera, esito «d20 12 contro CD 12: successo»). «Cancella tutti i tiri» → il registro si svuota, l'esito nel cheat sheet resta. 6) Click su testo non focalizzabile (`.gm-cheat-note`) + Esc → il modale si chiude; Esc con ricerca piena: il primo Esc svuota la ricerca, il secondo chiude, il focus torna sul pulsante «Cheat sheet»; clic sullo sfondo chiude. 7) Tab: 45 pressioni consecutive, il focus resta sempre dentro il modale (cicla indice → tabelle → prova semplice → link browser → «Chiudi» → ricerca); Shift+Tab dal campo → ultimo elemento dentro (Incoscienza). 8) Tabella «Guadagnare reddito» (22 righe × 7 colonne, wrap `role=region` focalizzabile): intestazione della prima colonna («LIVELLO») e celle della colonna sono allineate (stesso `left`, stesso padding, tutte left), intestazione `position: sticky`.
- Atteso / osservato: come atteso. Nota: a 1440 px la tabella entra tutta (client 724×703 = scroll 724×703), quindi lo «scorrimento interno» (overflow auto) non viene esercitato: da verificare nel QA mobile. Anche le altre 10 tabelle entrano senza scroll; nessun overflow orizzontale del modale (978/978).
- Screenshot: shots/p6-open.png, p6-search-caduta.png, p6-search-zzzz.png, p6-flat.png, p6-flat-rolled.png, p6-income-top.png, p6-income-scrolled.png
- File sospetto: –
- Gravità: –

### P7 — Incontri preparati (raggiungibile senza accesso: la scheda «Incontri» compare anche da disconnessi)
- Esito: **OK parziale** (parte non provata, vedi sotto)
- Passi: 1) Tab Combattimento → scheda «Incontri»: «Incontri preparati», «Solo locale: accedi per sincronizzare…», «Per avviare un incontro apri prima una sessione…», «Nessun incontro preparato.», blocco «Copia di sicurezza». 2) «Nuovo incontro», Salva con nome vuoto → «Scrivi un nome per l'incontro.» (editor resta aperto). 3) Nome «QA Incontro», creatura Dark Naga ×2 nota «guardie», quantità 0 → «Scrivi un numero intero da 1 a 20.» e «Aggiungi creatura» disattivato; pericolo senza livello → «Scrivi il livello del pericolo come numero intero da -1 a 30. Non è stato aggiunto nulla.»; pericolo «Trappola» livello 3 semplice; Salva → scheda «QA Incontro · 2 creature · 1 pericoli · 2× Dark Naga · Livello 7 · guardie · Pericoli: Trappola (Livello 3, Semplice)» con Avvia nella sessione / Modifica / Rinomina / Duplica / Elimina. 4) Duplica → «QA Incontro (copia)»; Rinomina → campo precompilato, nuovo nome «QA Rinominato» salvato. 5) Esporta su file → `dl/pf2e-gm-library-2026-11-15.json` (25 355 byte, `kind: pf2e-gm-library`, `version: 1`, 5 creature, 2 incontri). 6) Importa lo stesso file → anteprima «Creature: 0 nuove, 0 diverse dalle tue, 5 già identiche. Incontri: 0 nuovi, 0 diversi, 2 già identici. Niente da importare…» con «Importa solo i 0 nuovi» e «Annulla». 7) Dopo aver rinominato un incontro: anteprima «Incontri: 0 nuovi, 1 diversi dai tuoi, 1 già identici» + avviso «Elementi con lo stesso id dei tuoi ma contenuto diverso: 1. Sovrascrivendo, la tua copia viene sostituita.» con «Importa solo i 0 nuovi» (non cliccabile: disattivato) e «Importa e sovrascrivi i 1 diversi» → «Importazione fatta: 0 nuovi, 1 sovrascritti.» (il nome torna a quello del file). 8) File non JSON → «Questo file non è un JSON valido, quindi non può essere una copia di quest'app. Non è stato importato nulla.»; JSON qualsiasi `{hello:world}` → «Questo file non è una copia fatta da quest'app…»; libreria vuota → «Questa copia non contiene creature o incontri utilizzabili…»; versione 99 → «Questa copia è stata fatta da una versione più recente dell'app…». 9) Elimina → finestra `alertdialog` «Eliminare «QA Incontro»? Non si può annullare.» con «Elimina» / «Annulla».
- NON verificato (script `qa/p7c.mjs` pronto, non lanciato per fine budget): eliminazione effettiva + reimportazione con 1 incontro nuovo e «Importa solo i 1 nuovi»; persistenza dopo ricarica degli incontri; Modifica/Annulla; «Avvia nella sessione» (richiede accesso Google).
- Osservazione (cosmetica): con 0 elementi nuovi il pulsante «Importa solo i 0 nuovi» compare comunque (disattivato) accanto al messaggio «Niente da importare».
- Screenshot: shots/p7-initial.png, p7-empty-name.png, p7-editor-filled.png, p7-saved.png, p7-rename.png, p7-import-same.png, p7-conflict-preview.png, p7-after-overwrite.png, p7-nonjson.png, p7-delete-confirm.png
- File sospetto: src/components/desktop/GMEncounterLibraryBackup.tsx (solo cosmetica del pulsante)
- Gravità: cosmetica

## Riepilogo

| Percorso | Esito |
|---|---|
| P1 Archivio creature | OK (2 note cosmetiche) |
| P2 Statblock dall'archivio (IT + EN) | OK (nota PF duplicata, pulsante «Tiro Segreto GM» a capo) |
| P3 Élite/Debole | **KO parziale**: bestiario vuoto + copia dall'archivio → scheda Combattimento «Nessun mostro» (media) |
| P4 Tiri dello statblock | OK (3 osservazioni: totale provvisorio vs 3D, d20=0 sporadico, tratti non tradotti) |
| P5 Ricerca rapida (IT + EN) | OK |
| P6 Cheat sheet | OK (scroll interno non esercitato a 1440) |
| P7 Incontri preparati | OK parziale (reimportazione «solo nuovi», persistenza, Modifica non provate) |
| P8 Regressioni e console | OK |

KO: 1 (P3, media). Bloccati: 0. Non provati del tutto: nessuno (P7 solo in parte).

## Anomalie fuori lista (una riga l'una)
- Il pannello GM mostra molti avvisi `[proficiency]` dei validatori dev (≈900 a caricamento): rumore noto in dev.
- Avviso WebGL «GPU stall due to ReadPixels» dai dadi 3D in Chromium headless (innocuo).
- Statblock nell'archivio: il testo «Tiro Segreto GM» va a capo su 3 righe (vedi P2b).

## Stato finale
- Dev server: avviato da me sulla porta **5183** (task background del worktree del coordinamento); fermato a fine lavoro (vedi messaggio). La porta 5181 assegnata era occupata da un Vite di un'altra sessione (checkout principale), non toccata.
- Chromium: ogni script chiude il contesto in `finish()`; nessun Chromium residuo atteso.
- Cartella di lavoro: C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\46f68eb8-548f-4c45-bbfa-851426ea418d\scratchpad\qa (screenshot in `shots/`, console in `console.log`, download in `dl/`).
