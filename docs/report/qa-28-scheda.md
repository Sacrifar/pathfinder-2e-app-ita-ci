# QA nel browser, blocco 4: scheda al tavolo, zaino, nomi lunghi, stampa

- **Commit provato:** `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-scheda`.
- **Dove:** app locale (Vite) sulla porta 5194, Chromium senza finestra, un profilo nuovo per ogni variante, senza login.
- **Ricette:** [qa-28-ricette.md](qa-28-ricette.md), righe S1-S30. Solo report: app, fixture e ricette non sono cambiate.
- **Larghezze:** 1440×900 e 375×812 (scheda Nuova).

## Riassunto

| Esito | Righe | Quante |
|---|---|---|
| OK | S1-S5, S7-S13, S16, S17, S22, S23, S25-S30 | 22 |
| DIF sul contenuto della riga | S15, S18 | 2 |
| OK sul contenuto, DIF sul solo aspetto comune | S6, S19, S20, S21 | 4 |
| Ricetta errata in un punto, resto OK | S14 (con anche il DIF comune D3), S24 | 2 |
| NP | nessuna riga intera; una parte di S15 | 0 |

Nessun numero di gioco sbagliato. I quattro difetti riguardano spazio, testi tagliati e bersagli.

## Tabella

«Tutte» = 1440 IT, 1440 EN, 375 IT, 375 EN. Dove non è scritto altro: console vuota, nessuno scorrimento orizzontale, nessun taglio nuovo, bersagli di almeno 44 px.

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| S1 | Tutte | OK | Scudo d'Acciaio 72/72 al 7°, −5 → 67/72, al 10° 79/84, di nuovo al 7° 67/72 |
| S2 | 1440 IT, 375 IT | OK | Barriera 24/24, nessuna nota in Benedizioni; finita la barriera lo scudo torna 67/72; il secondo scudo imbracciato resta 67/72 anche dopo la ricarica |
| S3 | Tutte | OK | CA 21 → 20 → 18; riaprendo con 1 il pulsante è «Già nel personaggio» / «Already on the character», spento, e la CA resta 18 |
| S4 | 1440 IT, 375 EN | OK | CA 21 → 23; durata 3, ancora 3 a Fine turno, 2 a Inizio turno; il modello resta in «Libreria (1)» |
| S5 | 1440 IT, 375 IT | OK | Con 0 «Aggiungi resistenza» è spento e «Aggiungi immunità» acceso; con 1 appare «Fuoco 1» |
| S6 | Tutte | OK, più **D4** a 375 IT | Materiali 2 mo; monete 13 → annullato 15 → 13 → pagato 11; raccolta la Torcia |
| S7 | Tutte | OK | 10 Frecce, Volume L, 14 mo 9 ma; con 9 pezzi Volume 0, anche dopo la ricarica |
| S8 | 1440 IT, 375 EN | OK | Cinque Sacchi separati 0/8, Volume 5 L, 14 mo 9 ma 9 mr |
| S9 | 1440 IT, 375 IT | OK | 3; 1 L/4 e 3/4, totale 1; 1 L. Dopo «+»: 6; 1 L/4 e 6/4 in rosso, totale 4; 1 L, uguale dopo la ricarica |
| S10 | 1440 IT, 375 IT | OK | 3/4 e 3/4, totale 4 |
| S11 | 1440 IT, 375 IT | OK | Baule 3; 1 L/8 → Ripristina → 0/8 con i due oggetti in Indossato e «Finta Abbagliante» presente; alla fine tutti e due in Pronto, senza attivazione |
| S12 | Tutte | OK | 16 mo: «Fondi insufficienti: 15 mo < 16 mo» / «Insufficient funds: 15 gp < 16 gp»; con 3 restano 9 mo; venduti a Prezzo pieno → 15 |
| S13 | 1440 IT, 375 IT | OK | Tasti della quantità sui primi due, nessuno è un contenitore, il kit indica 1 |
| S14 | Tutte | **Ricetta errata** in un punto; più **D3** a 375 | «Spada d'Arme Poderosa +1» / «+1 Striking Longsword», 2d8+6, +17/+12/+7, critico (2d8+6)×2, stesso nome in stampa. Vedi «Ricette errate» |
| S15 | 1440 IT, 375 IT | **DIF D2**; in parte NP | Le voci sono complete nel DOM, ma a tendina chiusa il valore scelto è tagliato. NP: l'elenco aperto è disegnato dal sistema e non si fotografa senza finestra |
| S16 | 1440 IT, 375 IT | OK | I quattro nomi interi in catalogo, elenco (a 375 fino a 5 righe), dettaglio, spostamento, vendita e stampa; nessun pulsante coperto |
| S17 | 1440 IT, 375 IT | OK | «Coltello da Lancio (Maledizione dell'Estinzione)» e «Armatura Completa dei Cavalieri Infernali» interi in carta, Difesa e stampa |
| S18 | Tutte | **DIF D1** a 1440 IT ed EN; OK a 375 IT ed EN | A 375, in Profilo · Note, il senso è uno solo e situazionale: «Situazionale: Fiuto (preciso) (Buio · solo di notte)» |
| S19 | 1440 IT, 375 IT | OK, più **D3** a 375 | Pugno +16 → +18, Arco Corto fermo a +18; a parità la spunta con Intelligenza è offerta e l'attacco resta 1d20+18 |
| S20 | 1440 IT, 375 IT | OK, più **D3** a 375 | Con Intelligenza e CA di 1 sopra il totale: Fallimento, tre pulsanti del danno spenti; con Stratagemma Certo si accende solo «Danno», ½ 3d6 fuoco. Con Destrezza restano spenti tutti e tre |
| S21 | 1440 IT, 375 IT | OK, più **D3** a 375 | Riga e stampa: 1d4 fuoco +1d6 spirituale; critico (1d4)×2 e 1d6 ×2; tolto l'extra il danno sparisce da carta e stampa e i pulsanti si spengono |
| S22 | 1440 IT, 1440 EN, 375 IT | OK | Quattro pagine; l'ultima su due colonne con grado 5, Sorgente divina, focalizzazione e rituali; CD 24, attacco +14. A 375 il foglio A4 è rimpicciolito, quindi si legge solo ingrandendo |
| S23 | 375 IT, 375 EN | OK | A 6 ingrandimenti le lettere discendenti (g, p, Q) sono intere; nessun titolo sporge dalla sua riga |
| S24 | 1440 IT, 375 IT | **Ricetta errata** in un punto | Testata a 1440 e Profilo a 375: «6 m · Ingombrante -1,5 m»; stampa «Velocità: 6 m». Tolta l'armatura: 9 m e la voce sparisce. Vedi «Ricette errate» |
| S25 | 1440 IT, 375 IT | OK | Risucchiato, Sbigottito, Indebolito, Intimidazione e Sopravvivenza interi. `G-chierico-L5` non ha Sapienze: le ho guardate su `Q19b-investigatore-L9`, tutte intere, compresa «Sapienza (Società dei Pathfinder)» |
| S26 | 1440 IT, 375 IT | OK | «Compra» spento e grigio accanto ad «Aggiungi gratis» |
| S27 | 1440 IT, 375 IT | OK | CA 30, Percezione +22; dopo l'avviso «Fondi insufficienti» la selezione resta «Corda» |
| S28 | 1440 IT, 375 IT | OK | All'11° «Robustezza» compare una volta sola: il doppione R8 di `seguiti-in-attesa.md` non si presenta |
| S29 | Tutte | OK | Nomi esatti in italiano e in inglese in zaino, carta e Difesa; +18/+14/+10, 2d6+2 più 1d6 e 1d6 |
| S30 | 1440 IT, 375 IT | OK | «Corsaletto Resiliente Scivoloso Estinzione +2» in Difesa, zaino e stampa |

## DIF

### D1 · S18 · media · la condizione del senso finisce sotto le caratteristiche e «Lingue» sparisce

- **Dove:** 1440 IT e 1440 EN. A 1440 IT ripetuto tre volte, ogni volta con un profilo nuovo.
- **Passi:** `QFA-01-guerriero-archetipi-spenti-L10` rinominato «Cavaliere della Grande Torre di Mezzanotte». Pacchetto personalizzato → talento di classe «Buio», 1°, tratto `fighter`, senso `scent` preciso, condizione «solo di notte» → sceglilo al 1°.
- **Atteso:** «Situazionale: Fiuto (preciso) (solo di notte)» si legge senza mouse.
- **Osservato:** si legge «Situazionale: Fiuto (preciso) (solo di n», poi comincia il riquadro FOR. In inglese «Situational: Scent (precise) (solo di nott». Non ci sono i puntini. «Lingue» è largo 0 px e non si vede. Il testo intero resta nel `title`.
- **Misure (1440 IT):** Sensi occupa 617-867 px, FOR comincia a 827; il blocco che li contiene finisce a 815.
- **Controllo:** con il nome «Aldo» il senso si legge intero (461-711) e «Lingue» c'è. Il difetto dipende dal nome lungo.
- Nome, classe e livello non si sovrappongono; il nome è accorciato con i puntini.
- **Punto probabile:** `src/styles/desktop.css:246-249`. `.physical-stat-senses:has(small) { min-width: 250px }` impedisce a Sensi di stringersi, ma `.character-physical` (riga 223, `min-width: 0`) si stringe lo stesso e il contenuto esce. È la correzione di B1061.
- **Screenshot:** `S18-1440it-Caval-testata.png`, `S18-1440en-Caval-testata.png`, controllo `S18c-1440it-Aldo-testata.png`.

### D2 · S15 · bassa · a tendina chiusa non si vede quale runa è scelta

- **Dove:** 1440 IT e 375 IT.
- **Passi:** Opzioni armatura e Opzioni scudo → scegli le rune fondamentali → guarda le tendine chiuse.
- **Atteso:** voci leggibili, comprese quelle mitiche.
- **Osservato:**
  - armatura a 1440: «Runa di Potenziamento dell'Armatur…», senza il +1, +2, +3 o +4 che distingue le voci (255 px utili, ne servono 341-371);
  - armatura a 375: stesso taglio (283 px utili, ne servono 420-457);
  - «Runa Resiliente (Mitico) (Liv. 20, 70…» e, a 375, «Runa Rinforzante (Suprema) (Du…»: il nome si legge, i dati finali no.
- **Punto probabile:** le `.option-select` di `src/components/desktop/ArmorOptionsModal.tsx` (circa 309-345) e `ShieldOptionsModal.tsx` (circa 261). Il valore è in fondo all'etichetta.
- **Screenshot:** `S15-1440it-01-armatura.png`, `S15-375it-02-scudo.png`.

### D3 · S14, S19, S20, S21 · bassa · bersagli sotto i 44 px nella finestra dei dadi e in Colpi, a 375

- **Osservato:**
  - pulsanti d4-d20 di «Tiro rapido»: 100×41 px;
  - campo CA dopo un attacco: 72×29 px;
  - tendina dell'incremento di gittata: 221×43 px;
  - tendina di Colpo Arcano nella pagina Colpi (solo S19): 277×40 px.
- **Passi:** a 375 apri i dadi da una carta arma; per il campo CA tira l'attacco.
- **Punto probabile:** `src/styles/components.css:3035` e `:3832` (`.manual-dice-btn`, definita due volte), `:4366` (`.save-outcome-dc input`); `.eldritch-shot-select` in `src/components/desktop/EldritchShotRow.tsx:40`.
- **Screenshot:** `S14-375it-05-danno.png`, `S20-375it-05-certo-int.png`, `S19-375it-02-colpi.png`.

### D4 · S6 · bassa · «Completa» si spezza in «Complet / a»

- **Dove:** 375 IT, visto con due profili. A 375 EN «Complete» resta intero.
- **Passi:** `Creazione` → Progetti di creazione; guarda il progetto già finito «Fuoco dell'Alchimista (Inferiore)».
- **Osservato:** accanto a un nome lungo l'etichetta verde si stringe e la parola va a capo dopo «Complet».
- **Punto probabile:** `src/components/desktop/CraftingPanel.tsx:603-611`, lo `span` senza `flex-shrink: 0` né `white-space: nowrap`.
- **Screenshot:** `S6-375it-04-completo.png`.

## Ricette errate

- **S14, «Nel dettaglio «Runa Poderosa»».** L'etichetta esiste in `src/utils/damageBreakdown.ts:155`, ma né la carta né la finestra dei dadi mostrano righe divise per fonte. Il resto della riga è OK.
- **S24, la voce «Ingombrante -1,5 m» anche in stampa.** [difetti-3-codex.md](difetti-3-codex.md) (riga 275) chiede che in stampa coincida la distanza e mette la voce, sul telefono, nel Profilo. La stampa scrive solo i metri (`PrintSheet.tsx:236`).

## Fuori lista

Viste di passaggio, non indagate.

- Con due Scudi d'Acciaio uguali nello zaino, Difesa → «Equipaggia scudo» imbraccia sempre la prima copia e non si può scegliere l'altra (`DefensePanel.tsx:177`).
- Uno scudo messo in «Indossato» dallo zaino non viene imbracciato: lo spazio Scudo in Difesa resta vuoto. Forse è voluto.
- La finestra dei dadi intitola «Spada d'Arme», la carta «Spada d'Arme Poderosa +1».
- Bomba senza danno (S21): i pulsanti spenti hanno come suggerimento «()×2 contundente».
- A 375, nel catalogo, sotto i pulsanti fissi Compra e Aggiungi gratis si vede scorrere il testo (`S17-375it-01-catalogo.png`, `S8-375en-01-catalogo.png`).
- A 375, in Vendita, il testo iniziale della tendina è tagliato: «Aggiungi un oggetto da ve», «Nessun oggetto con un Pr».

## Non verificato

- Tendine aperte (S15 e le altre): l'elenco è disegnato dal sistema. Le voci sono state lette nel DOM, non viste.
- Telefono vero: 375 px emulati, con Chromium. Nessun altro browser provato.
- Stampa: guardata la pagina di anteprima, non un PDF né un foglio.
- La console mostra «GPU stall due to ReadPixels» all'apertura dei dadi: è un avviso del driver grafico, non contato come errore.
- Le misure «testo tagliato» segnalano anche le lingue nella testata con molte lingue (`Q19b`, 1440): hanno i puntini e il `title`, come da commento nel CSS, quindi non sono un DIF.
