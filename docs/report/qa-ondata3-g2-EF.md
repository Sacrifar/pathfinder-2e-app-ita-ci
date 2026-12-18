# QA ondata 3 — Gruppi E e F (senza login)

- Ricette: `docs/report/ricette-qa-ondata3.md`, Gruppo E (17 righe) e Gruppo F (4 righe).
- Base: `origin/lavoro/migliorie-6` @ 7c1d698b2, dati rigenerati (`npm run generate:pf2e-data`).
- Gruppo E: dev server `npx vite --port 5244 --strictPort` (pagina normale, nessuna sessione salvata), browser integrato dell'app (Chromium) a 1440×900 e 375×812 (preset mobile con tocco), italiano.
- Gruppo F: build di produzione in `%TEMP%\pf2e-qa-o3s6`, `vite preview` sulla 5395; 3A7 con `npm run qa:lingua-layout`.
- Fixture: importate dalla UI o con l'equivalente di `seed()` (regola unica, punto 2), mai stato scritto a mano.
- Esiti: OK | DIF (atteso non tornato) | NP (non provato, con motivo) | ricetta errata.

Riepilogo, anomalie fuori lista e cose non verificate stanno in fondo al file.

## Righe

### MC1 — Opzione «Mazzo dei critici»: 53/53 e «Rimescola i mazzi» (375)
- Esito: **OK**
- Larghezza effettiva: 375×812 (tocco).
- Fixture: `O3S1-guerriero-armi-L8.json` con `seed()`, profilo nuovo (`pf2e-active-session` assente).
- Passi: Menu → «Configura regole varianti» → in fondo «Opzioni del tavolo», pulsante «Mazzo dei critici». Poi tocco sul pulsante, «Chiudi», linguetta «Attacco» → «Tira attacco: Pugno +16» → «Colpo» → X. Poi di nuovo Menu → regole varianti → «Rimescola i mazzi».
- Riferimento: testi di `it.ts` e `CriticalDeckStatus.tsx` scritti nella ricetta; fixture a mazzi pieni.
- Atteso e osservato:
  - Passo 3: `aria-pressed="false"` e nessuna riga di stato. Osservato uguale.
  - Passo 5: «Carte rimaste: colpi critici 53/53, fallimenti critici 53/53» e «Rimescola i mazzi» disabilitato. Osservato uguale, senza «Mazzo del tavolo».
  - Misure: interruttore 285×174 (ricetta: circa 278×173), stato 285×88 (circa 278×88), «Rimescola» 157×44. Bordo destro 330 < 375; scrollWidth = clientWidth = 375.
  - Pesca: «COLPO CRITICO · CARTA N. 28», riga «Contundente» (Pugno), «Carte rimaste nel mazzo: 52».
  - Passo 7: «…colpi critici 52/53, fallimenti critici 53/53» e «Rimescola» abilitato.
  - Passo 9: di nuovo «53/53, 53/53» e «Rimescola» disabilitato.
- Screenshot: `shots/mc1-375-acceso.png`, `shots/mc1-375-rimescolato.png` (scratchpad della sessione).

### MC2 — Colpo con CA digitata: successo critico e fallimento critico (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Fixture: `O3S1-guerriero-armi-L8.json`. Opzione accesa dal Menu → «Configura regole varianti».
- Passi: «Armi» (375: «Attacco») → «Tira attacco: Spada Lunga +16» → «Attacco» → CA 1 → «Pesca la carta del colpo critico» → «Mostra le altre righe» / «Nascondi le altre righe» → «Attacco» → CA 46 → «Pesca la carta del fallimento critico». A entrambe le larghezze il critico è uscito al primo tiro: 1440 totale 26 con CA 1 e 29 con CA 46; 375 totale 27 e 31.
- Riferimento: bonus +16 della Spada lunga, sul pulsante.
- Atteso e osservato:
  - Successo critico: banner «SUCCESSO CRITICO», «Esito: Successo critico» e tasto «Pesca la carta del colpo critico». Carta «COLPO CRITICO · CARTA N. 30» (375: n. 50), una sola riga visibile, «Tagliente», con «Carte rimaste nel mazzo: 52». Con «Mostra le altre righe» le righe sono Contundente, Perforante, Tagliente (evidenziata) e Bomba o incantesimo; con «Nascondi» torna la sola Tagliente.
  - Fallimento critico: banner «FALLIMENTO CRITICO» e tasto «Pesca la carta del fallimento critico». La carta del colpo sparisce prima della nuova pesca. Carta «FALLIMENTO CRITICO · CARTA N. 13» (375: n. 17), riga «Mischia», «Carte rimaste nel mazzo: 52».
  - 375: tasti «Pesca…» 331×44, «Mostra le altre righe» 136×44. Pannello scrollWidth = clientWidth = 355, documento 375 = 375.
- Screenshot: `shots/mc2-1440-*.png`, `shots/mc2-375-*.png`.

### MC3 — Riga della carta per ogni tipo di attacco (1440 / 375)
- Esito: **OK** a 1440 e a 375. Tutte e 10 le righe della tabella combaciano.
- Fixture: `O3S1-guerriero-armi-L8`, `O3S1-mago-bomba-incantesimo-L3`, `O3S1-cineta-esplosione-L5`. Mazzo acceso dal menu una volta per fixture.
- Passi: ordine fisso della ricetta per ogni riga: impostazione, apertura della finestra, «Colpo», «Mostra le altre righe», «Fallimento», chiusura con X. Nessun «Attacco» tirato.
  - Pugnale: incremento scelto nel selettore «Incremento di gittata del bersaglio» dopo l'apertura. Voci: «Corpo a corpo (non lanciato)» (predefinita), «1 (≤ 3 m) · nessuna penalità» … «6 (≤ 18 m) · -10».
  - Raggio di Gelo: Incantesimi → riga → cella delle azioni. La finestra mostra «Attacco incantesimo (+9)» e la riga del mazzo già prima del tiro.
  - Esplosione: 1440 linguetta «Impulsi», 375 «Attacco», prima carta «Esplosione Elementale», Aria, +12. Usati il selettore «Tipo di danno» e la casella «Corpo a corpo».
- Atteso e osservato (colpo / fallimento):
  - Spada Lunga: Tagliente / Mischia.
  - Mazza: Contundente / Mischia.
  - Pugno: Contundente / Senz'armi.
  - Pugnale in mischia: Perforante / Mischia.
  - Pugnale con incremento 1 e con incremento 6: Perforante / A distanza.
  - Fuoco dell'Alchimista (Inferiore) +3: Bomba o incantesimo / A distanza.
  - Raggio di Gelo: Bomba o incantesimo / Incantesimo.
  - Esplosione elettricità, a distanza: Bomba o incantesimo / A distanza. In mischia: Bomba o incantesimo / Mischia.
  - Esplosione tagliente, a distanza: Tagliente / A distanza. In mischia: Tagliente / Mischia.
  - Ogni carta mostra una sola riga; «Mostra le altre righe» dà le quattro colonne.
  - 375: pannello scrollWidth = clientWidth = 355.
- Screenshot: `shots/mc3-<larghezza>-<attacco>.png`.

### MC4 — Mazzo nella linguetta «Forma» e nell'«Ira dello Spirito» (1440)
- Esito: **OK**
- Larghezza effettiva: 1440.
- A, forma. Fixture `O3S1-druido-forma-L12.json`, mazzo acceso.
  - Passi: linguetta «Forma». L'anteprima dice «ANTEPRIMA (LA FORMA NON È ATTIVA)», Forma Animale (Scimmia), rango 2, con il Colpo «Pugno +20 2d6+1 Senz'armi». Poi «Attacco +20» → «Colpo» → «Fallimento» → X. Poi l'abilità dell'anteprima «Atletica +9».
  - Osservato: la finestra ha «Mazzo dei critici, pesca: Colpo Fallimento». «COLPO CRITICO · CARTA N. 28» → «Contundente»; «FALLIMENTO CRITICO · CARTA N. 39» → «Senz'armi». La finestra della prova di Atletica (totale 25) non ha la riga del mazzo.
- B, barbaro. Fixture `O3S1-barbaro-spirito-L12.json`, mazzo acceso.
  - Passi: clic su «Meccaniche di classe» → «Gestione Barbaro» → «Soffi e spettro» → «Furia» → «Inizia a Furiare» → «Soffi e spettro» → «Tira l'attacco dello spettro (+23)» → «Colpo». Poi X, di nuovo il tiro dello spettro, poi «Fallimento».
  - Osservato: al passo 3 il tasto è disabilitato con «Disponibile solo in furia.»; al passo 5 è abilitato. La finestra non ha il campo «CA», come atteso. «COLPO CRITICO · CARTA N. 41» → «Bomba o incantesimo»; «FALLIMENTO CRITICO · CARTA N. 14» → «A distanza».
- Screenshot: `shots/mc4-forma-1440.png`, `shots/mc4-forma-abilita-1440.png`, `shots/mc4-barbaro-*.png`.

### MC5 — Opzione spenta: la finestra dei dadi è come prima (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Fixture: `O3S1-guerriero-armi-L8.json`, opzione spenta di partenza.
- Passi:
  1. «Tira attacco: Spada Lunga +16» e sei «Attacco»: tre con CA 1 e tre con CA 46.
     - 1440: tre «Successo critico» e tre «Fallimento critico».
     - 375: stessi esiti, con un 20 naturale.
  2. X, opzione accesa dal Menu, finestra riaperta.
  3. X, opzione spenta (`aria-pressed="false"`), finestra riaperta.
- Atteso e osservato:
  - Spenta, sia dopo i tiri sia riaperta: nessuna riga «Mazzo dei critici, pesca:», nessun «Colpo», «Fallimento», «Ultima carta» o «Pesca la carta…». Resta nel DOM solo `div.critical-deck-slot` vuoto, alto 0 px.
  - Accesa: la riga c'è.
  - Posizione di «Danno», «Critico» e «Triplo (×3)» a finestra appena aperta, identica spenta e accesa:
    - 1440: x = 724, 851, 979; y = 499 rispetto al pannello.
    - 375: Danno (192, 379), Critico (30, 433), Triplo (192, 433).
- Screenshot: `shots/mc5-1440-*.png`, `shots/mc5-375-*.png`.

### MC6 — Carta lunga («Ondata Selvaggia», «Calcio al Volo») dentro il pannello (375, più 1440)
- Esito: **OK** a 375 e a 1440.
- Fixture: `O3S1-mago-carta-lunga-L3.json`. Il menu mostra «Carte rimaste: colpi critici 1/53, fallimenti critici 1/53» con l'opzione accesa.
- Passi:
  1. «Incantesimi» → «Raggio di Gelo» → cella delle azioni → «Attacco incantesimo (+9)». Il tiro non ha campo CA.
  2. «Colpo» → «Tira 1d4».
  3. X → «Attacco» (1440: «Armi») → «Tira attacco: Pugnale +8» → «Attacco» → «Fallimento» → «Tira 1d4 (× 1,5 m)» e «Tira 1d8».
- Atteso e osservato:
  - Colpo: «COLPO CRITICO · CARTA N. 48», riga «Bomba o incantesimo», titolo «Ondata Selvaggia». Testo esatto della ricetta, «Danni normali e poi di nuovo danni normali … 4-elettricità).». Nota «Ultima carta del mazzo: la prossima pesca lo rimescola» e un pulsante «Tira 1d4».
  - Dopo «Tira 1d4» l'etichetta del tiro è «Carta del mazzo dei critici: Ondata Selvaggia».
  - Fallimento: «FALLIMENTO CRITICO · CARTA N. 53», riga «Mischia», titolo «Calcio al Volo». Testo esatto, «La tua arma vola a 1d4 × 1,5 m … (determinata dal GM).». Stessa nota e i due pulsanti «Tira 1d4 (× 1,5 m)» e «Tira 1d8». Etichetta del tiro: «Carta del mazzo dei critici: Calcio al Volo».
  - Nessun rimescolamento dopo la pesca.
  - 375: pannello 8–367, carta 22–353, nessun elemento della carta oltre il pannello. scrollWidth = clientWidth = 355, documento 375 = 375. Pulsanti: «Tira 1d4» 68×44, «Tira 1d4 (× 1,5 m)» 126×44, «Tira 1d8» 68×44.
  - 1440: pulsanti alti 24, carta dentro il pannello (342–1098 su 320–1120).
- Screenshot: `shots/mc6-375-ondata.png`, `shots/mc6-375-calcio.png`, `shots/mc6-1440-*.png`.

### SR1 — Seugathi: «Aura di Nebbia Mentale» con la portata in metri (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Fixture: nessuna. `/gm/monsters?tab=archive`, profilo nuovo.
- Passi: «Cerca» `seugathi servant`, `seugathi guard` e `seugathi researcher`; clic sulla riga con quel nome esatto (per researcher, «Seugathi Researcher», non «Observation Deck…»).
- Atteso e osservato: nelle tre creature, a entrambe le larghezze, «Aura di Nebbia Mentale · Passiva» con il testo esatto della ricetta, da «(Mentale) 6 m. Una creatura che inizia il proprio turno…» a «…con il tratto concentrazione.». Nessuna parola inglese. 375: scrollWidth 375 = clientWidth.
- Screenshot: `shots/sr1-1440-*.png`, `shots/sr1-375-*.png`.

### CA1 — Archivio GM «anguilla elettrica»: riga, scheda e avviso (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Passi: Archivio → «Cerca» `anguilla elettrica` → riga «Liv. 1 · Anguilla Elettrica».
- Atteso e osservato:
  - Contatore «2 creature su 6121». Righe in ordine: «Liv. -1 Anguilla Elettrica di Whippoorwill» e «Liv. 1 Anguilla Elettrica · Pathfinder Monster Core».
  - Statblock «Anguilla Elettrica»: «Fauci +6 (Senz'armi)», «Coda +6 (Agile) 1d4+1 più 1d4 più Scossa Stordente». Nessun «stunning shock»; capacità «Scossa Stordente · Passiva».
  - Avviso esatto: «La scheda è in italiano dove esiste già una traduzione (non ufficiale); ciò che non è ancora tradotto resta in inglese.»
  - 375: riga «Anguilla Elettrica» alta 44 e non tagliata; nessuno scorrimento orizzontale; nessun controllo sotto 40 px.
- Fuori lista, bassa: a 375 il nome della riga «Anguilla Elettrica di Whippoorwill» è troncato con i puntini. È voluto dal CSS (`.gm-creature-name { text-overflow: ellipsis }`) e non riguarda la riga della ricetta. Lo segnalo perché il report d'origine dice «nessun nome tagliato».
- Screenshot: `shots/ca1cd1-1440-1.png`, `shots/ca1cd1-375-1.png`.

### CA2 — «Copia nel mio bestiario» e Combattimento: menu, scheda e avviso (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Passi:
  1. Archivio, profilo nuovo con bestiario vuoto → `anguilla elettrica` → riga «Anguilla Elettrica» → «Copia nel mio bestiario».
  2. Scheda «Tavolo di Gioco & Combattimento» (a 375 poi la vista «Mostro» della barra in basso).
  3. Primo pulsante d'attacco di «Fauci» (`aria-label` «Tira colpire: 1° attacco +6»).
- Atteso e osservato:
  - Messaggio: «Anguilla Elettrica è stato aggiunto al tuo bestiario come copia modificabile.»
  - «Mostro selezionato:» con «Anguilla Elettrica (Livello 1)» selezionato.
  - Statblock «Anguilla Elettrica» con «Fauci», «Coda» e «Scossa Stordente».
  - Finestra dei dadi: «Anguilla Elettrica: Fauci - Tira colpire (1° attacco)», totale 25 a 1440 e 9 a 375.
  - 375: nessuno scorrimento orizzontale.
- Nota sulla ricetta (non errata): «Tira colpire» è l'etichetta del gruppo; i pulsanti sono «+6», «+1», «-4».
- Screenshot: `shots/ca2-1440*.png`, `shots/ca2-375*.png`.

### CD1 — Archivio in italiano e descrizioni delle evocazioni (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- A, Archivio, nessuna fixture.
  - Adepto (riga «Liv. -1 Adepto Pathfinder NPC Core»):
    - Colpi «Pugno» e «Diario».
    - «Pensatore Focalizzato» con il testo esatto («(Concentrazione) L'adepto si concentra … Può Congedare questo stato di concentrazione.»).
    - Trucchetti «Stordimento, Individuazione del Magico, Mano Telecinetica».
    - «Abilità e bonus: Arcano +5, Diplomazia +3, Occultismo +5, Società +5, Conoscenza (Scrittura) +5».
    - «Descrizione» inizia «Gli adepti hanno svelato solo i più piccoli misteri occulti. Alcuni vengono scelti…».
  - Furfante di Abberton:
    - Colpi «Pugnale», «Pugno», «Bottiglia Lanciata».
    - «Minaccia d'Apertura» con il testo esatto.
    - «Abilità e bonus: Atletica +5, Inganno +3, Intimidire +3, Furto +3, Conoscenza (Gioco d'Azzardo) +1».
    - Nessuna sezione «Descrizione».
  - Bava Abissale (RARO):
    - Colpi «Pseudopodo» e «Splorch».
    - «Saliva Duratura» con il testo esatto.
    - «Immunità: acido», «Debolezze e valori: sacro 1».
    - Nessuna «Descrizione».
  - 375: righe alte 44 e documento 375 = 375. Nell'Adepto, fra i controlli sotto 40 px ci sono i link degli incantesimi (19 px di altezza; elenco informativo, vedi fuori lista).
- B, evocazioni. Fixture `O3S6-mago-evocazioni-riti-L20.json`.
  - Selettore: «Compagni» → «+ Aggiungi evocazione» → «Evoca una creatura». «Incantesimo» = Evoca Animale, «Rango» = 5 (opzioni 1, 2, 3, 5), «Creature: 281 · livello massimo 5».
  - Righe del selettore: «Cane da Guardia · Liv. -1 · Animale», «Cammello · Liv. 1 · Animale», «Bisonte · Liv. 4 · Animale». Ognuna evocata con «Evoca».
  - Carte: «Livello -1 · Evoca Animale · rango 5», «Livello 1 · …», «Livello 4 · …».
  - Descrizioni (sezione «Descrizione» aperta), con l'inizio e le frasi attese presenti:
    - Cane: «dal peso compreso tra 10 e 25 kg» e «alti quasi 1,2 m al garrese».
    - Cammello: «altezza al garrese di circa 1,8 m e un peso di circa 1.000 kg».
    - Bisonte: «I bisonti sono grandi bovini … pesano oltre 1.000 kg e arrivano a 1,8 m al garrese.», più «Adattamento al Freddo · Passiva: Il bisonte riduce di un grado gli effetti che subisce dagli ambienti freddi.».
  - Nessuna di «pounds/feet/foot/lb/piedi/libbre». 375: documento 375 = 375, nessun controllo sotto 40 px.
- Screenshot: `shots/ca1cd1-*.png`, `shots/cd1-1440-carta*.png`, `shots/cd1-375-carta*.png`.

### CN1 — Selettore «Volpe Evanescente», tratto «Astrale» e FL-5 (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- A, selettore. Fixture `O3S6-mago-evocazioni-riti-L20.json`.
  - `volpe evanescente`: una riga «Volpe Evanescente · Liv. 2 · Animale»; anteprima con titolo «Volpe Evanescente».
  - `volpe`: Volpe Furiosa (Liv. -1), Volpe Rossa (Liv. -1), Volpe Gigante Fedele (Liv. 1), Volpe Evanescente (Liv. 2).
  - Rango 3: «Volpe Evanescente» selezionabile.
  - Rango 2: sola riga grigia, `aria-disabled="true"`, «Volpe Evanescente · Liv. 2 · Non disponibile: serve Evoca Animale di rango 3»; «Evoca» spento anche dopo il clic sulla riga grigia.
  - Contatori con la ricerca vuota: rango 1 «Creature: 36 · livello massimo -1»; rango 2 «112 · livello massimo 1»; rango 3 «166 · livello massimo 2»; rango 5 «281 · livello massimo 5».
  - Nota sulla ricetta: con la ricerca attiva il contatore conta solo le righe trovate (rango 3 con `volpe evanescente` dà «Creature: 1»). I numeri 166 e 112 della ricetta si leggono a ricerca vuota.
- B, Archivio.
  - «Tipo» = «Astrale»: «14 creature su 6121», tra cui «Shade (Astral Plane)».
  - «Azzera filtri», poi `shade astral` → «Shade (Astral Plane)»: tratti «ASTRALE» e «SHADE»; capacità «Incarnazione Planare - Piano Astrale (Gli Slegati) · Passiva».
- FL-5:
  - «Abilità e bonus: Atletica +7, Conoscenza (Piano Astrale) +7».
  - Testo della capacità tutto italiano: da «Tutti gli shade sono formati dalla natura del piano in cui si manifestano…» a «…Velocità di volo 6 m Mischia 1 pugno +7, Danno 1d8+2 contundente».
- 375: righe alte 44, documento 375 = 375.
- Fuori lista (bassa):
  - Nello statblock di «Shade (Astral Plane)» la riga «Linguaggi: (any one spoken in life (such as common))» è in inglese.
  - A 375 la riga «Crownbound Constellation» del filtro Astrale è troncata con i puntini (CSS voluto).
- Screenshot: `shots/cn1-*-selettore.png`, `shots/cn1b-*.png`.

### ST1 — Riti: costo e prove di Consacrare, Patto Demoniaco, Costruire Paesaggio Mentale (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- Fixture: `O3S6-mago-evocazioni-riti-L20.json`.
- Passi: «Incantesimi» → sotto-scheda «Rituali» → «+ Aggiungi rito» («Browser incantesimi») → `consacrare`, `patto demoniaco`, `costruire paesaggio` → clic sulla riga → X.
- Atteso e osservato:
  - A, righe (identiche alla ricetta):
    - «Consacrare · 2 · 3 giorni · Primario: Religione · Secondario: Artigianato, Intrattenere ×2 · Costo: incenso raro e offerte per un valore totale di 20 mo × il rango dell'incantesimo».
    - «Patto Demoniaco · 1 · 1 giorno · Primario: Religione (esperto; devi essere un demone)», senza Secondario né Costo.
    - «Costruire Paesaggio Mentale · 5 · 1 giorno · Primario: Arcano o Occultismo (maestro) · Secondario: Arcano o Occultismo, Artigianato ×2 · Costo: argilla, legno o altri materiali da modellazione preziosi per un valore di rango dell'incantesimo × 20 mo».
  - B, browser: titoli italiani; distintivi «RANGO 2», «RANGO 1», «RANGO 5» (maiuscolo dal CSS). Riquadri «PRIMARIO», «SECONDARIO», «COSTO» con gli stessi testi; per Patto Demoniaco solo «LANCIA 1 giorno» e «PRIMARIO». Pulsante «+ Impara rito».
  - Dopo la X le righe restano 3: nessun rito imparato in più.
  - 375: documento, dettaglio e modale scrollWidth = clientWidth = 375.
- Screenshot: `shots/st1-*.png`.

### ST3 — Background: prerequisiti «Regione - …» e Bisonte nel browser delle creature (1440 / 375)
- Esito: **OK** a 1440 e a 375.
- A, background. `/browse/backgrounds` (categoria «Background»), «Cerca...» con il nome italiano, clic sulla carta.
  - Tutti e dieci i dettagli contengono «Prerequisito Regione - <regione>» con la regione attesa: Terre Impossibili, Alti Mari, Terre Spezzate, Vecchio Cheliax, Espansione Mwangi, Occhio del Terrore, Strada d'Oro, Absalom e l'Isola della Pietra Stellare, Regni Splendenti, Terre delle Saghe.
  - In nessuno compaiono «Region -» o «Prerequisite». 375: documento 375 = 375 per ogni dettaglio.
- B, Bisonte. Archivio, `bisonte` → «Liv. 4 Bisonte Pathfinder Monster Core 2» → «Descrizione».
  - Inizia «I bisonti sono grandi bovini dal muso corto e con due corna; pesano oltre 1.000 kg e arrivano a 1,8 m al garrese.».
  - Contiene «Pianure Sibilanti», «Regni del Fiume» e «Regno dei Signori dei Mammut»; nessun luogo, peso o misura in inglese.
  - 375: riga alta 44, documento 375 = 375.
- Fuori lista (bassa): «Cacciatore Belkzen» dice «dell'Hold di Belkzen», con «Hold» inglese nel nome del luogo; non è oggetto della riga.
- Screenshot: `shots/st3-*.png`, `shots/st3b-*.png`.

### FA2 — Incantesimi → Rituali con un rito imparato (1440)
- Esito: **OK**
- Fixture: `O3S5-mago-un-rito-L5.json`.
- Passi: «Incantesimi» (`button.character-tab`) → «Rituali» (`button.subtab-btn`) → console del passo 4 → «✕» («Rimuovi rito») → «+ Aggiungi rito» → `Confondere` → «+ Impara rito».
- Atteso e osservato:
  - Intestazione «Incantesimo / Rango / Tempo di lancio» (resa maiuscola dal CSS).
  - Passo 4: `['Confondere l'Occhio e Confondere la Mente','1','1 ora',['Primario: Occultismo (addestrato)','Secondario: Inganno, Intrattenere, Occultismo o Furto ×1','Costo: costumi, oggetti di scena e reagenti, più stoffa per un valore totale di 10 mo × il livello del bersaglio'],912,932,true,24,24,'Rimuovi rito']`. Wf 912 ≤ Wr 932.
  - Dopo la ✕: «Nessun rito imparato.». Dopo «+ Impara rito» la riga torna identica e il browser si chiude.

### FA3 — «+ Aggiungi rito»: titolo lungo e riquadri Primario/Secondario/Costo (1440)
- Esito: **OK**
- Fixture: `O3S5-mago-senza-riti-L5.json`.
- Passi: «Incantesimi» → «Rituali» («Nessun rito imparato.») → «+ Aggiungi rito» → `Confondere` → riga → console del passo 5 → «+ Impara rito».
- Atteso e osservato:
  - Passo 5: `["Confondere l'Occhio e Confondere la Mente","RANGO 1",true,true,true,["LANCIA 1 ora","GITTATA 3 m","DURATA 1 giorno","PRIMARIO Occultismo (addestrato)","SECONDARIO Inganno, Intrattenere, Occultismo o Furto ×1","COSTO costumi, oggetti di scena e reagenti, più stoffa per un valore totale di 10 mo × il livello del bersaglio"],"+ Impara rito"]`. Nessun riquadro «Area» né «Tiro salvezza».
  - Passo 6: il browser si chiude e in «Rituali» compare la riga del rito.
- Nota sulla ricetta: i riquadri arrivano con l'etichetta in maiuscolo («LANCIA 1 ora» invece di «Lancia 1 ora»). `innerText` rende il `text-transform` del CSS, come per «RANGO 1», che la ricetta già prevede. Non lo conto come differenza.
- Screenshot: `shots/fa3-1440-dettaglio.png`.

### 3A5 — Archivio creature del GM, lista scorsa fino in fondo (1440)
- Esito: **OK**
- Passi: finestra 1440×900, `/gm/monsters?tab=archive`, contatore «6121 creature su 6121» (N = 6121). Rotella del mouse sopra la lista (eventi `wheel` veri, 82 scatti) fino a quando non si muove più, poi rotella in su fino in cima.
- Atteso e osservato:
  - Passo 3: `[630, 244840, 22, 40]`, con 244840 = 6121 × 40. Prima riga «Liv. -1 Furfante di Abberton».
  - Passo 5: `[244840, 244840, 22, 0, "Liv. 25 Treerazer Pathfinder Monster Core"]`. Ultima riga a filo, 22 righe disegnate, nessuna riga vecchia.
  - Passo 6: di nuovo `[630, 244840, 22, 40]`.
- Screenshot: `shots/a5-fondo.png`.

### 3B4 — Un modale di classe: linguette alte 44 px (375; più 1440)
- Esito: **OK a 375**. A 1440 una **DIF, bassa**, e una **ricetta errata**.
- Fixture: `A-guerriero-rune-incorporate-L5.json`.
- 375. Passi: «Creazione» → «Privilegi e scelte di classe» → «Gestione Guerriero» → console del passo 4 → «Posizioni» → «Specializzazione».
  - Passo 4: `[["Panoramica",166,44,false],["Posizioni",149,44,false],["Flessibilità",138,44,true],["Specializzazione",177,44,false]]`. Linguette su due righe (top 101 e 149: 4 px fra le righe). Modale scrollWidth 375 = clientWidth 375. `min-height: 44px` calcolato.
  - Dopo «Posizioni» e «Specializzazione» il contenuto cambia e le linguette restano nella stessa posizione.
- 1440. Passi: clic su «Meccaniche di classe» → «Gestione Guerriero» → stessi passi.
  - Passo 4: `[["Panoramica",121,44,false],["Posizioni",102,44,false],["Flessibilità",113,44,true],["Specializzazione",155,44,false]]`; modale scrollWidth 758 = clientWidth 758.
  - **Ricetta errata:** la ricetta attende altezze «diverse da 44». Sono 44 per il CSS di base: `min-height` calcolato `auto`, padding 12 px + 12 px più una riga di 20 px. Quindi non è effetto della regola del telefono, e il «non-esito» della ricetta non scatta. Il criterio «diverse da 44» va corretto.
  - **DIF (bassa):** al passo 5 le linguette si spostano in verticale, perché il modale è centrato e cambia altezza col contenuto.
    - Top delle linguette 183 con Panoramica, 298 con Posizioni, 263 con Specializzazione: fino a 115 px.
    - Modale con Posizioni: top 206, alto 489; con Specializzazione: top 171, alto 559.
    - La ricetta (passo 5, «stessi passi 1-5» a 1440) dice «le linguette non si spostano». A 375 non si spostano.
    - Screenshot: `shots/b4-1440.png`, `shots/b4-1440-Posizioni.png`, `shots/b4-1440-Specializzazione.png`.
    - File sospetto: n.v. (centratura verticale del modale di classe, CSS del `.detail-modal` a 1440).

## Gruppo F

Ambiente:
- Prima della build ho fermato il dev server 5244 (`node.exe` PID 6272 chiuso a mano: `TaskStop` non l'aveva ucciso).
- Build: `npm run generate:pf2e-data` (unchanged), poi `npx vite build --outDir "$TEMP/pf2e-qa-o3s6" --emptyOutDir`: PWA generateSW, precache di 192 voci.
- Preview: `npx vite preview --outDir … --port 5395 --strictPort --host localhost`, chiusa a fine prova (porta 5395 libera).
- Browser: Chromium di Playwright 1.64.1, profilo nuovo per ogni riga (nessun service worker, cache o `localStorage` precedente), service worker non bloccati, 1440×900.
- Lingua: scelta dal pulsante in fondo alla Home. Fixture `O3S6-mago-evocazioni-riti-L20.json` con `seed()`.

### CB1 — Prima apertura dopo l'avvio: inglese per un attimo, poi italiano (build, 1440)
- Esito: **OK**
- Passi:
  - Profilo nuovo in inglese. Home: il pulsante mostra «English»; un clic passa a «Italiano» e la pagina si ricarica.
  - Fixture, scheda, «Compagni» → «+ Aggiungi evocazione» → `bisonte` → riga «Bisonte» (anteprima, «Descrizione» aperta), 4,4 s dopo l'apertura della scheda. Poi 15 s senza toccare nulla.
- Atteso e osservato:
  - Titolo «Bisonte» e nomi «Adattamento al Freddo», «Carica a Corna Basse», «Tuono Rotolante» subito in italiano.
  - Testo già italiano al passo 4: «Il bisonte riduce di un grado gli effetti che subisce dagli ambienti freddi.» e descrizione «I bisonti sono grandi bovini…». Ammesso: i chunk `creature-texts-base.it` e `creature-descriptions-0.it` erano arrivati a 2,5 s, prima dell'apertura.
  - Al passo 5 è tutto italiano; nessun errore in console.
- Variante facoltativa (passo 6), eseguita. Richieste a `creature-texts-base.it` e `creature-descriptions-0.it` bloccate (`route` → `blockedbyclient`, come il «Request blocking» di DevTools).
  - Con il blocco: «Adattamento al Freddo» col testo inglese «The bison reduces the effects it suffers from cold environments by one step.» e descrizione inglese «Bison are large bovines…».
  - Blocco tolto, poi offline e di nuovo online senza ricaricare: tutto passa all'italiano.
  - In console solo gli errori di rete voluti (`ERR_BLOCKED_BY_CLIENT`, `ERR_FAILED`).
- Screenshot: `shots/cb1-subito.png`, `shots/cb1-15s.png`, `shots/cb1v-bloccati.png`, `shots/cb1v-online.png`.

### CB2 — Rete spenta dopo una prima visita (service worker) (build, 1440)
- Esito: **OK**
- Passi:
  1. Profilo nuovo, italiano dal pulsante della Home.
  2. Controllo del service worker.
  3. F5 e 20 s di attesa.
  4. Controllo della cache.
  5. Fixture → «Compagni» → evocazione «Bisonte» con «Evoca».
  6. Rete spenta (`context.setOffline(true)`, l'equivalente di «Offline» in DevTools).
  7. Ricarica di `/sheet/<id>`.
  8. «Compagni» → carta «Bisonte» → «Descrizione».
- Atteso e osservato:
  - Passo 2: `{controller: true, registrazioni: 1}`, già alla prima apertura.
  - Passo 4: cache `workbox-precache-v2-…`, `google-fonts-css`, `google-fonts-files`, `pf2e-it-translations`, `pf2e-game-data`. `pf2e-it-translations` ha 11 file (≤ 48), fra cui i QUATTRO delle creature: `creature-names.it-DJLt8vIq.js`, `creature-extra-0.it-D7Ndj3yp.js`, `creature-texts-base.it-3olsxlPG.js`, `creature-descriptions-0.it-BHD9J-59.js`.
  - Passo 7: la scheda «QA3 Mago evocazioni e riti L20» si riapre a rete spenta.
  - Passo 8: «Il bisonte riduce di un grado gli effetti che subisce dagli ambienti freddi.» e «I bisonti sono grandi bovini dal muso corto e con due corna; pesano oltre 1.000 kg e arrivano a 1,8 m al garrese.».
  - I quattro chunk `creature-*.it` risultano completati a rete spenta, serviti dal worker; nessuna richiesta fallita, nessun errore in console.
- Screenshot: `shots/cb2-offline.png`.

### CB3 — Inglese: nessuna richiesta dei chunk `creature-*` italiani (build, 1440)
- Esito: **OK**
- Passo 0, cartella della build:
  - In `assets/js` ci sono `creature-descriptions-0.it-BHD9J-59.js`, `creature-extra-0.it-D7Ndj3yp.js`, `creature-names.it-DJLt8vIq.js`, `creature-texts-base.it-3olsxlPG.js`, più `creature-index.generated-DzK2ivoL.js` e 154 `shard-*.js`.
  - In `sw.js` il modello `creature-[^"]*\.it-` non trova nulla (0).
- Passi:
  - Profilo nuovo in inglese (il pulsante della Home mostra «English»), F5, poi registro delle richieste azzerato.
  - Fixture → «Pets» → «+ Add summon» → `bison` → «Bison».
  - Home → «GM Panel» → «Creature Archive» → `bison` → «Bison».
  - Infine, sul pulsante «English» un clic passa all'italiano, poi 12 s di attesa.
- Atteso e osservato:
  - In inglese: titoli «Bison» e «Cold Adaptation», nel selettore e nell'archivio.
  - Richieste delle creature solo `creature-index.generated-DzK2ivoL.js` e `shard-011-DwRB6nNN.js`: **ZERO** `creature-*.it-*.js`.
  - Prova positiva in italiano: `creature-names.it`, `creature-extra-0.it`, `creature-descriptions-0.it`, `creature-texts-base.it`.
- Fuori lista (bassa, testo inglese di origine): la descrizione inglese del Bisonte contiene il refuso dei dati «they weigh an upwards1 of 2,000 pounds». In italiano è già corretto in «oltre».

### 3A7 — 142 voci attese di `qa:lingua-layout` risolte
- Esito: **OK**. Passi 1-3 eseguiti da questa sessione; passi 4-5 coperti dal giro del coordinatore.
- Passi 1-3, eseguiti qui su `docs/audit/lingua-layout-noti.json` @ 7c1d698b2:
  - (1) `grep -c "bersaglio-piccolo"` → **0**.
  - (2) `grep -c "taglio\|parola-spezzata\|gm-combatant-name\|modal-close\|gm-condition-add\|gm-hp-bar"` → **0**.
  - (3) quattro righe con conteggio 2: `gm-archivio-creatura@1440|lingua-inglese-funzionale`, `@1440|lingua-sigla-inglese`, `@375|lingua-inglese-funzionale`, `@375|lingua-sigla-inglese`. Identico all'atteso.
- Passi 4-5, **non eseguiti da questa sessione** per decisione del coordinatore: sul PC giravano già altri due QA.
  - Riferimento: giro `qa:lingua-layout` del coordinatore sullo stato integrato 29f43e8e7 (migliorie-6 + #435). Esito VERDE, 296 schermate, 8 voci note, nessuna nuova. Log `scratchpad/verifica-fix-o3-finale/LL.log` del coordinatore.
  - Non ho letto io quel log: l'esito è riportato come mi è stato comunicato.

## Riepilogo

| Riga | 1440 | 375 | Esito |
|---|---|---|---|
| MC1 | — (già OK nell'origine) | OK | OK |
| MC2 | OK | OK | OK |
| MC3 | OK | OK | OK |
| MC4 | OK | — | OK |
| MC5 | OK | OK | OK |
| MC6 | OK | OK | OK |
| SR1 | OK | OK | OK |
| ST1 | OK | OK | OK |
| ST3 | OK | OK | OK |
| CD1 | OK | OK | OK |
| CN1 | OK | OK | OK (nota: contatore con ricerca attiva) |
| CA1 | OK | OK | OK |
| CA2 | OK | OK | OK |
| FA2 | OK | — | OK |
| FA3 | OK | — | OK (nota: etichette maiuscole da CSS) |
| 3A5 | OK | — | OK |
| 3B4 | **DIF bassa** + ricetta errata | OK | OK a 375; DIF a 1440 |
| CB1 | OK (anche la variante facoltativa) | — | OK |
| CB2 | OK | — | OK |
| CB3 | OK | — | OK |
| 3A7 | passi 1-3 OK; 4-5 dal giro del coordinatore | | OK |

Totale: 21 righe, 20 OK, 1 DIF bassa (3B4 a 1440), 1 ricetta errata (3B4, criterio «diverse da 44» a 1440), 0 NP.

## Anomalie fuori lista (tutte basse)
- 3B4: il modale di classe a 1440 si ricentra cambiando linguetta (vedi la riga). Altri modali di classe probabilmente fanno lo stesso: n.v.
- Shade (Astral Plane), statblock: «Linguaggi: (any one spoken in life (such as common))» in inglese.
- Seugathi Servant, statblock: «+1 status to all saves vs. magic» in inglese nella zona velocità/difese.
- Background «Cacciatore Belkzen»: «dell'Hold di Belkzen» (luogo con «Hold» inglese).
- Descrizione inglese del Bisonte: refuso dei dati «upwards1 of».
- A 375 i nomi lunghi nell'Archivio sono troncati con i puntini («Anguilla Elettrica di Whippoorwill», «Crownbound Constellation», «Bisonte dalle Lunghe Corna»): voluto dal CSS, ma il report d'origine di CA1 parlava di «nessun nome tagliato».
- Statblock a 375: i link degli incantesimi (es. «Stordimento», «Individuazione del Magico») sono alti 19 px (elenco informativo della premessa S6).
- Pannello «Regole Varianti» (`VariantRulesPanel.tsx`): in italiano «Attive: N/6», in inglese «Active: N/7» (letto nel codice, non provato nel browser).

## Cosa non è verificato
- 3A7 passi 4-5: non eseguiti da questa sessione (vedi la riga).
- MC4 a 375, FA2/FA3/3A5 a 375: non richiesti dalle ricette.
- I dadi 3D sono stati tirati in Chromium headless di Playwright; esiti e totali letti dal DOM.
- Le fixture sono state aperte con `seed()` (regola unica, punto 2), non con «Importa da file».

## Stato a fine QA
- Dev server 5244 fermato (il `node.exe` rimasto, PID 6272, chiuso con Stop-Process). Preview 5395 fermata. Nessun Chromium aperto: ogni script chiude il contesto con `done()`.
- Build in `%TEMP%\pf2e-qa-o3s6` (fuori dal repo, non è `dist/`).

