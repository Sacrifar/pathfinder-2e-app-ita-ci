# QA n265-S (punta 19f08b2a3)

Sessione senza login e senza cloud: dev server sulla porta 5195 con la sessione finta (`scripts/qa/sessione-finta.mjs`). Le righe a due giocatori usano due contesti dello stesso Chromium; il documento membro passa da uno all'altro con lo script (nessun Firestore).

Legenda: D = `feat-dedizione-comandante.md`, R = `feat-tattiche-reazione.md`, U = `feat-tattiche-uso.md`, SD = `fix-stendardo-dedizione.md`, SI = `fix-stendardo-impugnato.md`, OA = `fix-offerte-alleati-it.md`, OG = `fix-offerte-it-glossario.md`.

| n. | Fonte | Riga | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|---|
| 1 | D:72 | Piano: riga Tattiche 0/2, solo base, 2/2 | OK | OK | OK | OK | 1440/375 | OK | Filtro gradi: solo «Tutti/Base»; terza tattica con «Seleziona» spento |
| 2 | D:73 | Pannello Tattiche 1/1, 9 m, 44 px | OK | OK | OK | OK | 1440/375 | OK | 375: tasto 44x44, filtri alti 44 (a 1440 tasto 16x20, filtri 33: la ricetta chiede 44 solo a 375) |
| 3 | D:74 | Tattiche giornaliere accanto alle armi | OK | OK | OK | OK | 1440/375 | OK | 1/1, stesse tattiche (a 375 scheda «Attacco») |
| 4 | D:75 | Finestra «Archetipo Comandante» | OK | OK | OK | OK | 1440/375 | OK | Gradi solo Tutti/Base; schede 40 px a 1440, 44 a 375. La Panoramica mostra «Stato dello Stendardo: In mano» (arriva da `fix-stendardo-impugnato`, che vale anche per la Dedizione) |
| 5 | D:76 | Eccellenza Tattica | OK | OK | OK | OK | 1440/375 | OK | Riga L4 «2/4», nessuna riga «scelta» vuota, «Preparate (2/2)» |
| 6 | D:77 | Controprova: Comandante di classe al 7° | OK | OK | OK | OK | 1440/375 | OK | Righe L1 e L7, «Preparate (4/4)», «Gestione Comandante» con Reazioni Addestrate e +1 paura. Le righe segnano il totale del folio (5/5, 5/7): già annotato in D «Visto di passaggio» |
| 7 | D:78 | Classe Doppia (Ranger / Comandante) | OK | OK | OK | OK | 1440/375 | OK | Ranger: «Archetipo Comandante», Tattiche L2, «Preparate (0/1)»; Comandante: solo «Comandante», righe di classe. Vedi Fuori lista 2 (avviso in console) |
| 8 | D:80 | Stendardo spento: avvisi | OK | OK | OK | OK | 1440/375 | OK | Avviso su pannello e armi; assente per «Ricaricare!»; sparisce riaccendendo; con solo «Ricaricare!» la riga non c'è |
| 9 | D:82 | Ufficiale: Conoscenza (Guerra) | OK | OK | OK | OK | 1440/375 | OK | L17 esperto, L18 maestro; chiede un'altra Conoscenza (Guerra non offerta), Navigazione/Sailing addestrata, Guerra resta esperta. Vedi Fuori lista 3 (testo «es. Guerra») |
| 10 | D:84 | Righe dei livelli futuri | OK | OK | OK | OK | 1440/375 | OK | 2/2, 2/4, 2/6 poi 3/4 e 3/6; preparata resta una |
| 11 | D:85 | Preparate dopo essere scesi | OK | OK | OK | OK | 1440/375 | OK | L4: restano le prime due, tolta la 2ª la 3ª non torna, la 4ª si prepara |
| 12 | D:86 | Tattiche esperte della Dedizione | OK | OK | OK | OK | 1440/375 | OK | «Esperto (livello 8+)», 3ª con «Seleziona» spento e nota sul tetto di 2 (a 375 i filtri stanno dietro «Filtri») |
| 13 | D:87 | Comandante di classe: nessun avviso stendardo | OK | OK | OK | OK | 1440/375 | OK | Spento dal pannello: 0 avvisi su pannello e armi |
| 14 | D:97 | Classe scesa 7→5: preparate 3/3 (B762) | OK | OK | OK | OK | 1440/375 | OK | L5 «3/3», L7 di nuovo «4/4» |
| 15 | R:98 | Avviso agli alleati A→B | OK | OK | OK | OK | 1440/375 | OK | Sessione finta. Il tasto sta nella linguetta Azioni (la ricetta dice «Tattiche»). «Cosa puoi fare» chiuso di partenza, apre il testo; «Ho capito» lo chiude e non ritorna |
| 16 | R:99 | Due invii, un avviso solo | OK | OK | OK | OK | 1440/375 | OK | Sempre 1 avviso; chiuso e reinviato torna |
| 17 | R:100 | Ricarica: avviso chiuso non torna | OK | OK | OK | OK | 1440/375 | OK | 3 ricariche: lo stesso segnale non torna, l'invio successivo sì |
| 18 | R:101 | Tattica a uso limitato: «Usata» | OK | OK | OK | OK | 1440/375 | OK | Carica Ruggente L17: tasto disattivo, riattivato da «Di nuovo disponibile» e da Riposo lungo |
| 19 | R:102 | Fuori sessione e GM: niente tasto | OK | OK | OK | OK | 1440/375 | OK | Fuori sessione resta solo «Usa» |
| 20 | R:103 | Avviso: misure e posizione | OK | OK | OK | OK | 1440/375 | OK | Nessun traboccamento; «Cosa puoi fare» e «Ho capito» alti 44 px. «Chiuso» letto come «dopo Ho capito» (contenitore alto 0, barra cliccabile); mentre è aperto copre la barra in alto, da riquadro fisso |
| 21 | R:63 | Il GM passa il turno: l'avviso sparisce | OK | OK | OK | OK | 1440/375 | OK | Cambio di combattente e cambio di round |
| 22 | R:63 | Ombre da non addestrato: due spunte | OK | OK | OK | OK | 1440/375 | OK | B Guerriero L3 Des 14 non addestrato: spunte +3 circostanza e +3 competenza (livello); tiro «+8» = 2+3+3 |
| 23 | R:82 | Ombre offerta «Maestro»: spunta +3 | OK | OK | OK | OK | 1440/375 | OK | Offerta da «Le mie offerte» con «Maestro»; +3 «solo se: Nascondersi o Muoversi Furtivamente». Keen Follower non provato (non è nella ricetta) |
| 24 | U:163 | Carica Ruggente: CD, 44 px, Usa/Fine incontro | OK | OK | OK | OK | 1440/375 | OK | CD 37 = CD di classe; «Usa» alto 44; «Usata» in rosso, «Di nuovo disponibile»; «Fine incontro» (con conferma) riporta «Usa» |
| 25 | U:164 | Azioni e Stampa: solo le preparate | OK | OK | OK | OK | 1440/375 | OK | Tra 11 tattiche note compare solo «Carica Ruggente» |
| 26 | U:165 | Balista Istantanea | OK | OK | OK | OK | 1440/375 | OK | Menu 1-4, due tasti; +24 con 1 e +27 con 4; tiri nella finestra dadi e nei «Tiri recenti» |
| 27 | U:166 | Rivitalizzazione e Per Talmandor | OK | OK | OK | OK | 1440/375 | OK | «cura 10d6»; «Controbilanciare (Conoscenza (Guerra)) +29» = riga Conoscenza (Guerra) +29; a 375 tasto a capo, 48 px |
| 28 | U:167 | Addestramento Alpinistico: nota Scalare | OK | OK | OK | OK | 1440/375 | OK | «Puoi usare Conoscenza (Guerra) (+29) al posto di Atletica per questa prova (… preparata)» |
| 29 | U:168 | Offerta Alpinistico in sessione | OK | OK | OK | OK | 1440/375 | OK | Sessione finta; inizi di turno dati dall'iniziativa (turno p2 → p1). B e comandante: scalata 6 m / Climb 20 ft; carta propria con 2 → 1 round, al secondo inizio di turno spariscono offerta, carta e scalata. A 375 la velocità si legge in Profilo |
| 30 | U:169 | Offerta Più Grandi Sono: spunta +3 | OK | OK | OK | OK | 1440/375 | OK | Spunta +3 «solo se: Riposizionare, Spingere o Sgambettare»; Atletica +4 invariata. In IT la spunta si chiama «Più Sono Grandi»: Fuori lista 4 |
| 31 | U:170 | Stendardo spento: classe vs Dedizione | OK | OK | OK | OK | 1440/375 | OK | Classe: «Usa» e tiri attivi; Dedizione: «Usa» spento con «Stendardo spento: serve la sua aura» |
| 32 | U:190 | Carta di Cry Havoc! leggibile | OK | OK | OK | OK | 1440/375 | OK | Testo chiaro su fondo scuro, select 44 px. Vedi Fuori lista 1 (tasto «Tira il danno» 76x16 a 1440) |
| 33 | U:190 | «Curare Ferite» restituisce Carica Ruggente | OK | OK | OK | OK | 1440/375 | OK | Serve Medicina addestrata (data alla fixture in memoria) |
| 34 | SD:42 | Sola Dedizione: niente riga stendardo | OK | OK | OK | OK | 1440/375 | OK | Vale a folio vuoto (fixture com'è). Con tattiche che chiedono l'aura la riga c'è (B760, supera questa ricetta) |
| 35 | SD:43 | Classe Doppia: una riga stendardo | OK | OK | OK | OK | 1440/375 | OK | Guerriero 2° + Comandante seconda classe: una sola riga «Stendardo del Comandante» con la voce +1 ai TS su Volontà |
| 36 | SD:44 | Classe Doppia: offerta in sessione | OK | OK | OK | OK | 1440/375 | OK | Sessione finta: Guerriero 2 + Comandante; B riceve «Stendardo del Comandante»; spento nel pannello di A, offerte vuote e la sezione di B sparisce |
| 37 | SI:53 | «Dov'è lo stendardo»: In mano, 44 px | OK | OK | OK | OK | 1440/375 | OK | Selettore 44 px, «In mano» di partenza |
| 38 | SI:54 | Allo zaino o sullo scudo | OK | OK | OK | OK | 1440/375 | OK | «Brandire: serve lo stendardo in mano»; Scudi Alzati! senza avviso; riga situazionale resta. «Colpire Forte!» fuori sessione non ha tasti: i tasti spenti visti su «Per Talmandor!» (Brandire) |
| 39 | SI:55 | Riposto o perso | OK | OK | OK | OK | 1440/375 | OK | «Stendardo riposto o perso: nessuna aura» su tutte; riga sparisce e torna con «In mano» |
| 40 | SI:56 | Piantato e Sul compagno coi talenti | OK | OK | OK | OK | 1440/375 | OK | Compaiono con Pianta Stendardo e Compagno del Comandante |
| 41 | SI:57 | Dedizione: passi 1-3 | OK | OK | OK | OK | 1440/375 | OK | Da «Archetipo Comandante», stessi esiti di 37-39 |
| 42 | SI:58 | L20 Stendardo della Vittoria | OK | OK | OK | OK | 1440/375 | OK | Allo zaino: tasto PF temporanei spento e spunta sparita; accesa prima, resta e si spegne |
| 43 | SI:59 | In sessione: zaino, carta non offribile | OK | OK | OK | OK | 1440/375 | OK | Sessione finta. «Allo zaino»: tra le voci solo Addestramento Alpinistico; «In mano»: anche Più Grandi Sono |
| 44 | OA:39 | Salute Divina: descrizione e nota | OK | OK | OK | OK | 1440/375 | OK | «Descrizione» chiusa, si apre col testo atteso, spunta invariata; carta con la nota e «Descrizione» chiusa. La nota «Anche +1…» c'è già sulla riga, prima di accettare |
| 45 | OA:40 | Blocco con lo Scudo concesso | OK | OK | OK | OK | 1440/375 | OK | Scudo alzato, «Difesa a Tappeto»: testo atteso su riga e carta |
| 46 | OA:41 | Stendardo delle Fatture | OK | OK | OK | OK | 1440/375 | OK | Oggetto impugnato: testo atteso su riga e carta |
| 47 | OA:42 | Giunzione dell'acqua | OK | OK | OK | OK | 1440/375 | OK | Testo atteso su riga e carta |
| 48 | OA:43 | Controprova: Benedire senza Descrizione | OK | OK | OK | OK | 1440/375 | OK | Nessun «Descrizione» né sulla riga né sulla carta |
| 49 | OA:44 | Sommario «Descrizione» 44 px a 375 | OK | OK | OK | OK | 375: 44 px; 1440: 20 px | OK | Misurato sulle righe 44-47 e 50 e sulle carte; testo aperto senza scorrimento orizzontale (318/318, pagina 375/375) |
| 50 | OG:26 | Vantaggio del Cacciatore: testo | OK | OK | OK | OK | 1440/375 | OK | Ranger 14 con Condividi Preda: in IT «per Seguire Tracce della preda, e ignori la penalità…»; in EN «to Survival to Track the marked creature» |

## KO

Nessuno: 50 righe provate, 50 OK. Nessuna riga «serve qa-login» né NP.

## Fuori lista

Nessuno alto o medio; 5 bassi.

1. **(Basso) Cry Havoc!: tasto «Tira il danno» piccolo a 1440.** Passi: Comandante 17, Azioni, «Dare il Segnale di Strage!» preparata, guardare la carta a 1440. Visto: 76×16 px, senza riempimento né sfondo (leggibile; a 375 è normale). Atteso: un tasto come gli altri della carta. `src/components/desktop/CryHavocCard.tsx:34`.
2. **(Basso) Errore React in console «two children with the same key … Commander».** Passi: Guerriero con la Dedizione del Comandante e il Comandante anche come seconda classe (stato artificiale), aprire la scheda a 1440 IT o EN. Visto 12 volte; a 375 e senza la Dedizione non compare. Atteso: nessun errore. Componente non individuato.
3. **(Basso) Perizia da Ufficiale: esempio sbagliato nella scelta della Conoscenza.** Passi: Comandante a cui va scelta un'altra Conoscenza (riga 9). Visto: «Conoscenza a tua scelta (es. Guerra)» / «Lore of your choice (e.g. Warfare)», ma Guerra è proprio quella esclusa. Atteso: un altro esempio o nessuno. `src/i18n/it.ts:1336`, `src/i18n/en.ts:1336`.
4. **(Basso) In italiano la spunta di Più Grandi Sono si chiama «Più Sono Grandi».** Passi: righe 30, scheda di chi ha accettato l'offerta, «Modificatori opzionali per un tiro». Visto: «+3 Circostanza – Atletica (Più Sono Grandi; …)»; offerta, tattica e riga «Dagli alleati» dicono «Più Grandi Sono». Atteso: il nome della tattica. Causa probabile: esiste un talento da Rodomonte con lo stesso nome inglese (`src/data/i18n/feats.it.json:3547` contro `actions.it.json:469`) e `src/utils/sourceNameLabel.ts:22` cerca prima tra i talenti.
5. **(Basso) Categoria «Offensivo» nella finestra, «Offensiva» altrove.** Passi: finestra del Comandante, linguetta delle tattiche, IT. Visto: «Offensivo» (`src/components/desktop/CommanderModal.tsx:148` e `:319`); il resto usa «Offensiva» (`src/i18n/it.ts:3600`). Atteso: la stessa parola.

## Fixture create

Nessuna fixture creata o modificata nel repo. Le varianti (livelli 4/7/14/17/20, tattiche, Eccellenza Tattica, talenti da Ufficiale, Classe Doppia, Salute Divina, Stendardo delle Fatture, Benedire preparato, Condividi Preda) sono state costruite in memoria dalle fixture di `scripts/qa/fixtures`; gli script stanno nello scratchpad.

## Limiti del metodo

- Sessione finta: niente Firestore, regole di sicurezza o ritardi di rete. Il documento membro passa tra i due giocatori con lo script, che ne aggiorna anche `lastSeen` (al posto dell'heartbeat: senza, dopo 90 s il membro risulta assente).
- I cambi di turno e di round del GM sono scritti dallo script nel documento della sessione.
