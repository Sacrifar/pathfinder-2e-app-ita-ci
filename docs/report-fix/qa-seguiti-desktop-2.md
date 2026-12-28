# QA-C seguiti, desktop (P4-P8 rimasti di QA-A) — solo report

- Sessione: QA-C (brief di Coord-B), base `91acc66a`, branch `lavoro/seguiti-registro`. Nessun file di codice toccato.
- Porta dev server: 5193. Viewport 1440x900, lingua IT. Un solo Chromium (profilo persistente `pd`, il seed `chars/*.json` viene riscritto a ogni avvio da `start()`).
- PG: quelli seminati da `chars.cjs` di QA-A (chiavi `qa-a-09…15-*`), copiati nello scratchpad di questa sessione.
- Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\06d46c4e-5037-47a7-816f-7a5e6e08cc1d\scratchpad\qa\` (screenshot in `shots/`, testi in `out-*.txt`).

## Sommario esiti

| P | Percorso | Esito |
|---|---|---|
| 4a | Vishkanya 13 Envenom + debilitazioni | OK (2 note cosmetiche) |
| 4b | Bardo 18 Voce Discordante | OK (1 nota: inglese in etichetta IT) |
| 4c | Kitsune Change Shape | OK |
| 5 | Godling 14 «Sovraccarica» + azzeramento col Riposo lungo | OK |
| 6 | Mind Smith 8 (selettore IT/EN, Arma mentale, Mental Forge/Malleable) | OK (monaco/stance non provato) |
| 7 | Runefabbro | (in corso) |
| 8 | Catfolk Nine Lives | (in corso) |

## Percorsi

### P4a — Vishkanya 13: card Envenom e debilitazioni (sr6-venom-anthem, sr6b-testi-veleno)
- Esito: OK
- Passi: 1) Vishkanya 13 (Debilitating Venom@5, Stronger Debilitating Venom@13, nessuna scelta seminata). 2) Piano livelli: i due slot «VELENO DEBILITANTE — SCELTA» offrono `Intralciante / Destabilizzante` e «VELENO DEBILITANTE PIÙ FORTE — SCELTA» offre `Impacciante / Prosciugante / Nauseante / Indebolente`. 3) Scelti Intralciante e Prosciugante. 4) Tab Azioni → card «Avvelenare» (tag Talento) → dettaglio.
- Atteso / osservato: card Envenom presente con tag «Talento» / OK (prima che si scegliano le debilitazioni il dettaglio mostra solo testo + veleno minore, senza blocco). Dopo le scelte, sotto il testo compare «Debilitazioni (se ne applica una sola al veleno)»: «Intralciante (livello 5)» con Fase 1 «penalità di stato di –1,5 m alla Velocità», Fase 2 «–1,5 m», Fase 3 «–3 m»; «Prosciugante (livello 13) Riduci il danno di 3 dadi» con Fase 1 «nessun effetto», Fase 2 «Prosciugato 1», Fase 3 «Prosciugato 2» / OK, in metri e senza «ft».
- NON provato: «seconda copia non offre la scelta già fatta» (serve una seconda copia del talento in un altro slot; coperto dal test unitario di SR6); 375 px (brief solo desktop).
- Note cosmetiche (bassa): nel dettaglio il testo italiano del veleno recita «Stadio 1 1d4 veleno danni da veleno» e «infliggerti 1 tagliente danni taglienti» (parola del tipo di danno duplicata dal formato `{dado} {tipo} danni da {tipo}`); la ricerca nel tab Azioni per «Avvelenare» (nome IT) dà «Nessuna azione disponibile», mentre «Envenom», «Venom» e «Veleno» trovano la card: la ricerca nelle Azioni non vede il nome italiano di questa card (non verificato se vale per tutte: per Kitsune «Change Shape» in inglese funziona).
- Screenshot: shots/p4a-azioni.png, shots/p4a-search.png, shots/p4a-d-envenom.png
- File sospetto: ricerca: `src/components/desktop/ActionsPanel.tsx` (filtro di testo); testo veleno: formattazione del danno nei dettagli (n.d.).
- Gravità: bassa / cosmetica

### P4b — Bardo 18 con Voce Discordante (sr6-venom-anthem)
- Esito: OK (1 nota)
- Passi: 1) Bardo 18 con `discordant-voice@18`, aggiunta dalla UI un'arma (Stocco a Spirale, «Regala»). 2) Tab Armi: card «Pugno» e arma, righe «Modificatori opzionali per un tiro». 3) Finestra dadi del Pugno: tiro Danno senza spunte, con le due spunte, poi con la sola Voce Discordante.
- Atteso / osservato: tre spunte per ogni arma: «+1 Inno Coraggioso – tiro per colpire», «+1 Inno Coraggioso – danno», «+1d6 Sonoro Voce Discordante (solo se: Courageous Anthem)» / OK. Danno senza spunte: 1d4 (+2). Con le due: titolo «Tiro del danno: Pugno (contundente) (+1 Inno Coraggioso, +1d6 Voce Discordante)», modificatore fisso +3 (2+1), due dadi in scena (d4 + d6) / OK. Con la sola Voce Discordante: titolo «(+1d6 Voce Discordante)», modificatore +2 / OK. Le spunte si azzerano dopo ogni tiro (comportamento consueto delle spunte opzionali). Nel pannello situazionale resta solo il +1 TS «(Inno Coraggioso; solo se: Paura)».
- Nota (bassa): l'etichetta della spunta mostra «(solo se: Courageous Anthem)» in inglese in un'interfaccia italiana, mentre il +1 usa «Inno Coraggioso».
- Screenshot: shots/p4b-armi.png, shots/p4b-danno-nessuna.png, shots/p4b-danno-entrambe.png
- File sospetto: etichetta della condizione `courageous-anthem` (probabile `src/utils/bardComposition.ts` / traduzione delle condizioni dei modificatori opzionali, cfr. `choiceLabelIt`).
- Gravità: bassa

### P4c — Kitsune: Change Shape nel pannello Azioni (sr6-venom-anthem)
- Esito: OK
- Passi: Kitsune delle Terre Selvagge 5 → tab Azioni; ricerca «Change Shape».
- Atteso / osservato: la card «Cambiare Forma» (1 azione, tag Talento) compare nel pannello Azioni / OK.
- Screenshot: shots/p4c-search.png
- File sospetto: n.d.
- Gravità: —

### P5 — Godling 14: «Sovraccarica» (1 Punto Mitico) e azzeramento al Riposo lungo (sr9-talenti, sr9b-sovraccarico)
- Esito: OK
- Passi: 1) Godling 14 (Godling Dedication@12 + Claim Cardinal Domains@14), nessuna scelta seminata: nel pannello situazionale la voce «Sovraccarica» NON compare (solo «Scelte giornaliere» generiche non ci sono ancora). 2) Dal piano scelti dominio divinità = Aria, domini rivendicati = Acqua, Sole, Zelo (selettori `choice-card`, «Accetta»). 3) Pannello situazionale → «Opzioni dei talenti» → «Rivendicare i Domini Cardinali» con `— nessuna — / Sovraccarica (1 Punto Mitico): tutti i domini rivendicati per 1 minuto`. 4) Tab Incantesimi → Incantesimi di focalizzazione prima e dopo aver scelto Sovraccarica. 5) Sovraccarica attiva → Riposo → Riposo lungo → «Esegui Riposo Lungo (8 ore)».
- Atteso / osservato: senza domini rivendicati la voce non compare / OK. Senza Sovraccarica la lista focus ha Raffica Spingente, Disperdersi nell'Aria (Aria), Acquazzone, Luminanza Vitale, Zelo per la Battaglia (solo gli avanzati dei domini rivendicati + il dominio attivo) / OK. Con Sovraccarica si aggiungono gli incantesimi iniziali di tutti i domini: Ondata di Marea (Acqua), Lampo Abbagliante (Sole), Impeto d'Arma (Zelo) / OK. Deselezionando torna alla lista di prima (voce «— nessuna —» salvata come scelta del momento) / OK. Dopo il Riposo lungo la voce torna a «— nessuna —» / OK.
- Note: la voce sta nel gruppo «Opzioni dei talenti» («Scegli l'opzione che stai usando ora») e non in un gruppo «scelte del momento»: coerente col testo del brief a meno del nome del gruppo. Il pannello situazionale con Godling + Claim occupa ~350 px di altezza a 1440x900 (scelte giornaliere, opzioni dei talenti), la tab Armi/Incantesimi parte a y≈520: non sbordante, solo ingombrante.
- NON provato: 375 px (brief solo desktop).
- Screenshot: shots/p5-chosen.png, shots/p5-spells-senza.png, shots/p5-spells-con.png
- File sospetto: —
- Gravità: —

### P6 — Mind Smith 8: forma, Arma mentale, Mental Forge / Malleable (sr16-arma-mentale, sr18b-mental-forge)
- Esito: OK (la parte monaco/stance non provata)
- Passi: 1) Mind Smith 8 (Dedication@2, Mental Forge@4, Malleable Mental Forge@8), nessuna scelta seminata. 2) Piano livelli in IT e in EN. 3) Scelti forma «Una mano, 1d6, accurata», Forgia Mentale primo tratto «Spinta», secondo «Sgambetto». 4) Pannello situazionale → «Scelte giornaliere». 5) Tab Armi: scheda «Arma mentale», tiro attacco e danno. 6) Livello 8 → 1 → 8 con i pulsanti −/+ del livello.
- Atteso / osservato:
  - Selettore forma IT: «Una mano, 1d4, agile e accurata / Una mano, 1d6, accurata / Una mano, 1d8 / Due mani, 1d10, portata»; EN: «One hand, 1d4, agile, finesse / One hand, 1d6, finesse / One hand, 1d8 / Two hands, 1d10, reach» (spezzate in parole) / OK. Ho verificato nel secondo giro che in EN le carte compaiono dopo qualche secondo (un primo conteggio troppo precoce le dava assenti: è solo tempo di caricamento).
  - Mental Forge: due slot con 5 opzioni (Lotta, Modulare, Non letale, Spinta, Sgambetto), il secondo non offre la scelta fatta nel primo (con «Spinta» nel primo il secondo offre Lotta/Modulare/Non letale/Sgambetto) / OK.
  - Malleable: nel pannello «Forgia Mentale Malleabile (primo tratto)» e «(secondo tratto)»; ciascuno esclude il tratto che la Forgia tiene nell'altro slot e quello scelto nell'altro selettore (con Lotta nel primo il secondo non offre Lotta; con Modulare nel secondo il primo non offre Modulare) / OK. L'attacco «Arma mentale» mostra tre tratti: «Accurata, Lotta, Modulare» (due tratti diversi dalla forma) / OK.
  - Dedizione senza forma: nessuna riga «danno dell'arma mentale» nel pannello; con la forma compare «Dedizione del Fabbro Mentale (danno dell'arma mentale)» con Contundente (gruppo randelli) / Perforante (gruppo lance) / Tagliente (gruppo spade), senza «— nessuna —» (predefinito contundente) / OK. Testo sotto «Scelte giornaliere»: «Scelte dei preparativi giornalieri; senza scelta l'effetto non si applica (o resta la scelta fissa del talento).» / OK.
  - Scheda «Arma mentale» in Armi: tratti Accurata/Lotta/Modulare, attacco +16/+11/+6, danno 1d6+6 perforante (con perforante scelto), senza pulsanti riponi/rimuovi/opzioni; un solo pulsante «Tira attacco: +16»; la finestra dadi del danno: «Tiro del danno: Arma mentale (contundente)», 1 dado + 6 / OK.
  - Livello 1: la scheda «Arma mentale» sparisce; tornando a 8 ricompare e la forma scelta resta salvata (invariante builder) / OK.
- NON provato: scheda assente con posizione da monaco attiva (nessun PG con stance); 375 px.
- Screenshot: shots/p6-armi.png, shots/p6-roll-danno.png, shots/p6-lvl1.png, shots/p6-en.png
- File sospetto: —
- Gravità: —

### P7 — Runefabbro 17: invocazioni e testi in IT (sr1-rune, sr1b-rune-testi)
- Esito: OK per i testi; layout del modale con 3 note cosmetiche
- Passi: 1) Runefabbro 17 (Umano) → clic su «Runefabbro» nell'intestazione → «Gestione Fabbro di Rune» → tab «Rune». 2) Aggiunte al repertorio Cruonign, Ochygholl, Ur- (diacritica), Kojastri, Jurroz, Trolistri, Rovan, Holtrik, Marssyl, Oraloq (10/12). 3) Incise 6 rune, tracciate Cruonign e Ochygholl, «Invoca» su Cruonign.
- Atteso / osservato: tutti i testi del repertorio e dell'invocazione sono in italiano e in metri, senza «ft» né parole inglesi: Cruonign «Cono di 9 m, 4d10 danni da vuoto, Tempra base…»; Ochygholl «Un meteorite cade sul portatore: 3d10 danni contundenti in un'esplosione di 3 m… 8d6 danni da fuoco in un'esplosione di 12 m…»; Ur- «L'invocazione ottiene un bonus di stato ai danni pari a 2 + metà del tuo livello»; Kojastri, Jurroz («vola fino a 18 m»), Trolistri («emanazione di 4,5 m»), Rovan («entro 3 m»), Holtrik, Marssyl («spinto di 3 m (6 m con un fallimento critico)»), Oraloq: testi nuovi / OK. «Invoca» mostra «Invocata: Cruonign, Runa del Risucchio» + testo italiano / OK. Regola «Invocare Runa: fino a 2 rune alla volta» e «Fai svanire tutte (fine turno)» presenti.
- NON provato: 375 px; il tiro dei dadi dell'invocazione (il pulsante «Invoca» non apre una finestra dadi: mostra solo il testo); applicazione di una runa diacritica a una runa incisa.
- Note cosmetiche (bassa, fuori dai report SR):
  1. il modale usa un foglio di stile da tema chiaro dentro un modale scuro (`.runesmith-tab` `#f5f5f5`, card bianche, pulsanti blu, intestazioni in maiuscoletto): aspetto incoerente col resto dell'app;
  2. i pulsanti «Traccia» e «Cancella» delle rune incise sono tagliati di 2-4 px (scrollWidth > clientWidth: 88>86, 97>95, 88>84, 97>94 a 1440);
  3. il pulsante «Incidi» di una runa già incisa appare come testo evidenziato rosa senza aspetto di pulsante (stato disabilitato non stilizzato).
- Screenshot: shots/p7-modal-top.png, shots/p7-invoca1.png, shots/p7-repertorio.png
- File sospetto: `src/styles/runesmith-modal.css` (tema chiaro, larghezze dei pulsanti), `src/components/desktop/RunesmithModal.tsx`.
- Gravità: cosmetica

### P8 — Catfolk Nine Lives con Morente 2, CD di recupero 10 (Orc + Defy Death) (sr10b-conoscenza-ninelives)
- Esito: NON PROVATO (budget di sessione esaurito)
- Fatto: seed `chars/p8b-ninelives-defy.json` creato (Catfolk Nine Lives con `adopted-ancestry`@1 scelta `orc` + `defy-death`@5; id `qa-c-16-p8b-ninelives-defy`, generato da `mk8.cjs`). Verificato che «+Condiz.» → «Morente» → campo «Valore» → «Aggiungi condizione» è il percorso UI per mettere il PG a Morente. Non ho letto dove la scheda mostra la CD di recupero.
- Come riprendere: `QA_PORT=5193 QA_PLAYWRIGHT_DIR="$PWD" KEY=p8b-ninelives-defy node p8c.mjs` dalla cartella `qa/` dello scratchpad (script già scritto: aggiunge Morente 2 e stampa le righe con «recupero/CD» da pannello, tab Difesa e Risorse). Atteso: CD 10 a Morente 2 (e 1-4); con il PG senza Defy Death (`p8-ninelives`) il valore è 8 + morente = 10 comunque con Nine Lives. Se manca il valore a schermo, la CD potrebbe vedersi solo nel tiro di recupero (da cercare in Difesa/Riposo).
- Ultimo ostacolo: all'ultimo lancio `launchPersistentContext` ha dato «Executable doesn't exist … chromium_headless_shell-1248»: il default `QA_CHROMIUM_EXE` (chromium-1228) non è stato trovato in quel giro, mentre nei lanci precedenti funzionava. Impostare `QA_CHROMIUM_EXE=C:\Users\sacri\AppData\Local\ms-playwright\chromium-1228\chrome-win64\chrome.exe` e verificare che il file esista.
- Gravità: —

## Percorsi con parti NON provate (riepilogo)
- P4a: seconda copia di Debilitating Venom/Stronger (esclusione della scelta già fatta); P6: assenza della scheda con posizione da monaco; P7: tiro dadi dell'invocazione, diacritica applicata; P8 intero. Nessun percorso provato a 375 px (brief solo desktop).

## Anomalie fuori lista
- Rest dialog («Riposo → Riposo breve»): etichetta «Totale dei dadi tirati (prima del bonus della CD) (2d8):» sotto «Curare ferite», poco chiara (visto di sfuggita, non indagato).
- P4a/P4b: vedi note cosmetiche (ricerca Azioni per nome IT di «Avvelenare», «Courageous Anthem» in inglese nell'etichetta della spunta, doppione «veleno danni da veleno»).

## Errori di console
Nessun `error`/`pageerror` dell'app in nessuno dei percorsi provati (solo i warning noti `[proficiency] …` e `apple-mobile-web-app-capable`, filtrati dagli script).

## Stato a fine sessione
Porta 5193: dev server avviato da questa sessione (task in background); fermarlo se ancora attivo (vedi messaggio a Coord-B). Nessun Chromium aperto (ogni script chiude il contesto).
