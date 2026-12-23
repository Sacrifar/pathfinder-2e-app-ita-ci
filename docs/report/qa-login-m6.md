# QA con login: stato integrato di `lavoro/migliorie-6` (PR bozza #123)

Commit provato: `462c30221` (HEAD del worktree, identico a `origin/lavoro/migliorie-6`). Dev server dal worktree su porta 5181 (`defenseDCs.ts` servito come javascript). Viewport: desktop 1440x900 e mobile 375x812 (Playwright con profili senza login e fixture del kit `scripts/qa/fixtures/`); parti con login: browser integrato (account «Fabio Gatti», account di prova) e Chrome (account «Sacrifar», personaggi Horatio e Shamal Whitecloud), a larghezze della finestra reali (il pannello integrato è ~644 px, layout mobile).

## Esito sintetico
Nessun KO bloccante. Due difetti minori (nome inglese nella carta dell'effetto ricevuto) e alcune righe non verificabili nel browser col dev server (elencate in «Da ricontrollare»).

## Indicazioni del coordinatore (dopo la tabella intermedia)
- **Riga 4 (CD difensive): superata, sezione tolta per decisione utente.** Le prove fatte prima (4a-4e) restano come storico.
- Riga 2, badge «Vince i pareggi»: non provato (serve un PG con Istinti Elfici in una sessione con login).
- Riga 6, B604: da ricontrollare dopo il deploy sul sito pubblicato (niente build locale).
- Riga 3: sessione senza GM accettata; limite noto: GM e giocatore sullo stesso account non si possono unire alla stessa sessione, il caso GM + giocatore su un altro account non è stato provato.

## Tabella righe

| # | Riga | D | M | Note |
|---|---|---|---|---|
| 1a | Avvio: apertura e ricarica senza errori in console | OK | OK | nessun `error`/`pageerror`. Warning solo di sviluppo (`[proficiency] Barbarian…`, meta `apple-mobile-web-app-capable`), già noti |
| 1b | Login e sincronizzazione cloud dei personaggi | OK | – | Sacrifar: 3 PG (Shamal L20, Horatio L5, Taren Voss L5). Fabio: 3 PG di prova. Cancellazione dalla lista propagata |
| 1c | Schede Cinetista, Inventore, Mago, Stregone, Strega, Chierico | OK | OK | fixture Q08, Q17c, Q10, Q11, Q14, Q13: modale di classe si apre, nessun overflow, nessun errore |
| 1d | Link di condivisione | OK | – | «Condividi link» copia il link (2414 car.), aperto in un altro contesto mostra l'anteprima «Importa personaggio condiviso» con Annulla / Sostituisci / Importa come copia. Import non confermato |
| 1e | Cambio lingua EN/IT | OK | – | sulla scheda di Shamal IT → EN → IT: etichette e promemoria passano in inglese e tornano |
| 2a | Sessione GM: creazione e ingresso del giocatore | OK | OK | codice 8840DA6A, il GM vede «Giocatori 1 (1 online)», Horatio in iniziativa; il giocatore vede il mostro aggiunto dal GM |
| 2b | Tesoro del GM: tabella per livello | OK | OK | livello 1, 1 giocatore → «Previsto per un livello intero: 145 mo» (175 mo per 4 PG meno 3×10 mo), «Dato: 0 mo» |
| 2c | Tesoro: consegna monete | OK | OK | 1 mo a Horatio: avviso «Monete ricevute: 1 mo (GM → Horatio)» sul giocatore |
| 2d | Spareggio dell'iniziativa | OK parz. | – | a pari totale (0) il mostro (Goblin) precede il PG; il badge «Vince i pareggi» non è stato provato (serve un PG con Istinti Elfici ecc.: copertura da test) |
| 3a | Offerta aure del Campione → accettazione → effetto | OK | OK* | Aura di Vita / Rettitudine / Maresciallo (default); accettando Maresciallo e Rettitudine compaiono come effetti attivi sulla scheda ricevente. Quando l'offerente esce dalla sessione la carta diventa «non confermata» |
| 3b | Rapidità Benedetta (Campione, benedizione) | OK | – | offerta presente (L12), accettata: carta con +2 stato a CA e TS e **spunta opzionale** «+2 Rapidità Benedetta (solo se: reazione scatenata dal tuo movimento)». «Dal L3 / non a L2» non provato (serve sessione), coperto da test |
| 3c | Athamaru Speranzoso | OK | – | offerta + carta con +1 circostanza TS (**KO minore: titolo carta «Hopeful Athamaru», inglese in UI italiana**) |
| 3d | Nimbo del Celeste Asceso | OK | – | offerta + carta «+1 Stato tiri salvezza (situazionale)» |
| 3e | Campo di Sorveglianza | OK | – | offerta + carta «+2 circostanza Iniziativa (situazionale)» |
| 3f | Stendardo del Comandante | OK | – | offerta compare solo con la spunta «Stendardo del Comandante» accesa; il ricevente ottiene «+1 stato Tiro volontà» come spunta «solo se: tratto Paura». **KO minore: titolo carta «Commander's Banner» in inglese** |
| 3g | Stendardo Glorioso (L20) | OK | – | sostituisce il Comandante; carta con +1 stato CA/Tempra/Riflessi e +2 Volontà (situazionale) |
| 3h | Stendardo Ardente e Furfante: danno sul critico | OK | – | portatore: con la spunta «stendardo portato» compaiono sull'attacco «+1d4 … [Solo sul colpo critico]» (Furfante con «solo se: bersaglio Impreparato»); il ricevente ha le spunte «Senza tipo – Danni» e «+1d4 – Danni» |
| 3i | Stendardo del Riposo: promemoria IT/EN | OK | – | IT: «Promemoria, da aggiungere a mano…»; EN: «Reminder; add it by hand…». Nessun numero automatico |
| 4a | CD difensive: Tempra, Riflessi, Volontà, Percezione | OK | OK | Q10r+Golden Greaves+Root Boots L10: CD Tempra 28, Riflessi 29, Volontà 28, Percezione 25; nessun overflow a 375 |
| 4b | Atletica, Inganno | non provato | non provato | compaiono solo se una regola le tocca (nessuna sul PG provato); coperto da test |
| 4c | Resilienza non si somma ad altro bonus di oggetto | non provato nel browser | – | solo test unitari |
| 4d | Golden Greaves e Root Boots come spunte | OK | OK | Greaves: «+1 … (solo se: Forced Movement)» su Tempra e «(solo se: Infligge Prono)» su Riflessi; Root Boots: la spunta «+4 Stivali di Radici (solo se: Spingere, …)» compare dopo aver acceso «Root Boots Grip Ground» nel pannello situazionale |
| 4e | Nessuna riga `*-dc` nel pannello situazionale | OK | OK | solo «Root Boots Grip Ground» e «Forest» |
| 5a | Primo apice investito che vince | OK | OK | A (Anklets of Alacrity) e B (Archivist's Gaze) aggiunti, investo B poi A: `investedAt` B=1, A=2; Int 22→24, Des invariata (resta B) |
| 5b | Nomi «Patto Daimonico» / «Forma Daimonica» | OK | – | Sfoglia → Incantesimi, ricerca «Daimon»: «Forma Daimonica» (rango 8) e «Patto Daimonico» (rango 1) |
| 6a | Triplo ×3 sui critici con tiro per colpire | OK | – | Pugno (arma) e Esplosione Elementale (impulso con attacco): il pannello dadi ha il pulsante «Triplo (×3)». Il «Boomerang Aereo» (solo danno, senza tiro per colpire): nessun Triplo. Per codice gli impulsi con tiro salvezza non hanno il tasto |
| 6b | Dadi con rete spenta dopo la prima visita (B604) | non verificabile | – | richiede build di produzione + service worker; `vite.config.ts` ha `dice-vendor` e `assets/dice-box/**` nelle globPatterns del precache |

\* mobile: «Le mie offerte» provato sul layout mobile del pannello integrato (offerente), non la ricezione.

## KO e difetti minori (passi)

1. **Titolo della carta effetto in inglese nella UI italiana** (basso, sul ricevente).
   - Passi: sessione con due giocatori; l'offerente ha un'aura (Athamaru Speranzoso, Stendardo del Comandante); l'altro la accetta dal pannello «Dagli alleati».
   - Atteso: titolo italiano come l'offerta («Athamaru Speranzoso», «Stendardo del Comandante»).
   - Visto: l'offerta è in italiano, la carta tra gli effetti attivi si chiama «Hopeful Athamaru» e «Commander's Banner». Le altre carte (Campo di Sorveglianza, Nimbo, Rapidità Benedetta, Stendardo Glorioso, Ardente, Furfante, Riposo, Aura del Maresciallo) sono in italiano.

## Cose strane non riconducibili al codice nuovo
- Dopo «Disconnetti» il form di ingresso ricorda l'ultimo codice (precompilato) e a volte ricollega la vecchia sessione: va sovrascritto a mano.
- Un account che è GM di una sessione non può entrare come giocatore nella stessa (resta in vista GM): per provare le offerte tra due PG ho usato «Crea sessione senza GM».

## Da ricontrollare
- Righe non provate nel browser: 2d (badge «Vince i pareggi»), 3b limite «dal L3», 4b, 4c, 6b (B604 serve `vite preview` su build di produzione con rete spenta), 6a su mobile e impulsi con tiro salvezza.
- Ricezione delle offerte su mobile (provata solo l'offerta).
- Mobile: 1d, 1e, 3b-3i, 5b non ripetuti a 375.

## Effetti collaterali sui dati (da sapere)
- **Horatio (account Sacrifar)**: +1 mo ricevuto dal Tesoro di prova; ha avuto due effetti aura accettati, già rimossi. Se non va bene, togliere 1 mo.
- **Shamal Whitecloud**: effetti accettati (Campo, Nimbo, Rapidità, Athamaru, stendardi), già rimossi dall'elenco effetti attivi.
- **Account Fabio** (test): 4 personaggi di prova (Campione Aure QA, QA M6 Campione/Comandante/Glorioso) creati e poi eliminati dalla lista (3 PG restano come prima).
- Sessioni create: 8840DA6A (GM, con Goblin), 3082703A, 451028B5, 5EBA5D54 (senza GM): tutte abbandonate dai due dispositivi.

## Comandi e verifiche
Nessuna modifica al codice. Nessun test eseguito (solo QA a mano/Playwright, script nello scratchpad). Dev server fermato a fine lavoro.

Lezione nuova: nessuna. Candidato strumento: una fixture/ricetta di «sessione a due giocatori senza GM» per provare le offerte tra PG (oggi serve il giro di Crea sessione senza GM + iniezione di PG nel localStorage dell'account di prova).
