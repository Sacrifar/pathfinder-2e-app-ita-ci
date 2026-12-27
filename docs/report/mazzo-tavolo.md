# Mazzo del tavolo: mazzo unico in sessione, tiri del GM e dei compagni

Branch `claude/mazzo-tavolo`, base `origin/lavoro/migliorie-6` (1f1ba1e14). Segue [mazzo-critici.md](mazzo-critici.md).
Decisione dell'utente, testuale: «unico per il tavolo».

## Prima di unire: regole Firestore

**Ho cambiato `firestore.rules` e NON ho pubblicato niente.** Attenzione: `npm run deploy` pubblica le regole **insieme** all'hosting,
quindi dopo l'unione il prossimo deploy completo le porta online. `npm run deploy:hosting` non le pubblica.

**Perché serve:** il mazzo del tavolo vive in un documento nuovo, che oggi le regole rifiutano. I giocatori non possono scrivere il documento
della sessione (solo il GM), e `order/manual` accetta solo l'ordine di iniziativa.

**Diff** (un blocco in più dentro `gmSessions/{code}`, nessuna riga esistente toccata):

```
match /decks/{id} {
  function deckStep(next, prev) { return next == prev || (next.size() == prev.size() + 1 && next.hasAll(prev)) || next.size() <= 1; }
  function deckShape() {
    return id == 'critical'
      && request.resource.data.keys().hasOnly(['hit', 'fumble', 'updatedAt'])
      && request.resource.data.keys().hasAll(['hit', 'fumble', 'updatedAt'])
      && request.resource.data.hit is list && request.resource.data.fumble is list
      && request.resource.data.updatedAt == request.time;
  }
  allow read: if member(code);
  allow create: if member(code) && deckShape()
    && request.resource.data.hit.size() <= 1 && request.resource.data.fumble.size() <= 1;
  allow update: if member(code) && deckShape()
    && request.resource.data.hit.size() <= 53 && request.resource.data.fumble.size() <= 53
    && deckStep(request.resource.data.hit, resource.data.hit)
    && deckStep(request.resource.data.fumble, resource.data.fumble);
}
```

- Leggono, pescano e rimescolano il GM e i membri della sessione (anche senza GM). Nessuno cancella.
- **Ogni lista cambia solo come in un mazzo vero** (rilievo della revisione): resta uguale, cresce di una carta con le vecchie ancora dentro,
  oppure riparte da zero o da una sola carta (rimescolo a mano `[]`; rimescolo automatico a mazzo finito con la pesca `[n]`). Un documento
  nuovo parte con al massimo una carta per lista. Un client modificato non può più scrivere liste a piacere (52 carte «uscite» per forzare la
  prossima), né togliere carte senza rimescolare, né cambiarne una. I due mazzi si controllano ognuno per conto suo.
- Resta possibile, e innocuo: ripetere una carta già uscita nel passo «+1» (`[1,2]` → `[1,2,2]`); il client la conta una volta sola.
  E un «rimescolo con una carta» scritto a mano: è lo stesso effetto di un rimescolo e una pesca.
- Le regole non possono controllare i singoli numeri delle liste: li ripulisce il client (`drawnCards` scarta ciò che non è 1-53).
- **Finché le regole non sono pubblicate** l'app non si rompe: il tavolo risulta irraggiungibile e ognuno pesca dal proprio mazzo, con l'avviso.

## 1. Un mazzo per il tavolo

Con una sessione attiva i due mazzi sono nel documento `gmSessions/{codice}/decks/critical` (i numeri delle carte uscite).

- **Pesca:** una transazione ([tableDeck.ts](../../src/services/tableDeck.ts)) legge il mazzo, sceglie la carta con la stessa funzione di prima e
  scrive. Due pesche nello stesso istante non danno la stessa carta: Firestore rifà la seconda sul mazzo aggiornato.
- **Rimescolo:** automatico a mazzo finito (dentro la stessa transazione); a mano dal pannello, «Rimescola per tutto il tavolo». Lo può fare
  chiunque sia al tavolo, come con un mazzo vero.
- **Sulla scheda** si salva solo l'ultima carta pescata (per «Ultima carta»). Le carte uscite della scheda restano com'erano.
- **Chi ha l'opzione spenta** non vede il mazzo, come prima: l'opzione resta per scheda (e per il dispositivo del GM).
- **Senza sessione** tutto è come prima, e Firebase non viene caricato.

**Quando il tavolo non risponde** (comportamento da «scheda al tavolo»: la partita non si ferma):

| Caso | Che cosa succede |
|---|---|
| Senza rete, nessuna risposta, regole non pubblicate, giocatore tolto dal GM | Carta dal proprio mazzo, con l'avviso «può essere già uscita al tavolo» |
| Tavolo chiuso dal GM | Carta dal proprio mazzo, con l'avviso «Il tavolo è chiuso» |
| Sessione lasciata, o salvata da un altro account | Mazzo proprio, senza avvisi |
| Pannello senza risposta per 6 s | Mostra il proprio mazzo con l'avviso; se la risposta arriva dopo, torna quello del tavolo |

**Attese:** ogni passaggio ha un limite di 6 s (caricamento della sessione, caricamento del mazzo, pesca). Con la rete segnalata assente
dal browser la risposta è immediata dopo la sessione; nel caso peggiore (rete «presente» ma morta, a freddo) si può arrivare a circa 18 s,
di solito si resta entro 6. Intanto i tasti di pesca sono fermi.

**Il rimescolo è una transazione anche lui:** con una scrittura semplice, un rimescolo dato per fallito restava in coda e arrivava più tardi,
rimettendo nel mazzo le carte uscite nel frattempo (visto sull'emulatore, ora coperto da una prova).

Due limiti dichiarati:
- una carta pescata dal proprio mazzo durante un guasto **può ripetere** una carta del tavolo (e il tavolo non la segna);
- dopo l'attesa la transazione si annulla, ma se il salvataggio era **già partito** può arrivare lo stesso: nella pesca una carta esce dal
  mazzo del tavolo senza che nessuno la veda (nessun doppione).

## 2. Tiri dei mostri del GM

- Interruttore **«Mazzo dei critici»** nella testata di `/gm/monsters`, spento di default, ricordato sul dispositivo del GM
  (`pf2e-gm-critical-deck`): il GM non ha una scheda. Da telefono la testata si vede nella vista «Sessione» (come già oggi).
  Conteggio e rimescolo stanno sotto il tasto «Carte rimaste», che si apre: la testata resta su una riga.
- Senza sessione il GM pesca dal mazzo del dispositivo; in sessione dal mazzo del tavolo.
- Solo i **tiri per colpire** dei Colpi (1°, 2°, 3° attacco) portano le righe del mazzo: tipo di danno del primo colpo; sul fallimento
  «senz'armi» col tratto `unarmed`, altrimenti «a distanza» con gittata, altrimenti «mischia». Un'arma in mischia «da lancio» resta in
  mischia. Le altre righe si vedono a richiesta.
- La carta pescata dal GM non va nel registro della sessione. I conteggi del tavolo però sono visibili a tutti (come lo spessore di un mazzo vero).

## 3. Gli altri tiri per colpire dell'app

**Premessa da correggere:** per compagni, eidolon e costrutto non mancava solo il mazzo: **non c'era alcun tasto per tirare**; i Colpi erano
solo testo. Ho aggiunto il tiro per colpire (1°, 2° e 3° attacco, −5/−10, agile −4/−8). **Non ho aggiunto il tiro dei danni** (la formula resta
scritta accanto).

| Tiro per colpire | Prima | Ora |
|---|---|---|
| Colpi con le armi (mischia, distanza, senz'armi), bombe alchemiche | c'era | invariato |
| Incantesimi con tiro per colpire (finestra dei dadi) | c'era | invariato |
| Impulsi con attacco | c'era | invariato |
| Colpi della forma da combattimento, Ira degli Spiriti del Barbaro | c'era | invariato |
| Colpi dei mostri del GM (combattimento, editor, archivio) | tiro senza mazzo | **aggiunto il mazzo** |
| Creatura evocata dal giocatore (statblock sulla scheda) | tiro senza mazzo | **aggiunto il mazzo** (quello della scheda) |
| Compagno animale (linguetta Compagni) | **nessun tiro** | **aggiunti tiro e mazzo** |
| Eidolon (linguetta Compagni) | **nessun tiro** | **aggiunti tiro e mazzo** |
| Compagno nelle finestre di Ranger, Druido, Campione, Comandante | **nessun tiro** | **aggiunti tiro e mazzo** |
| Costrutto dell'Inventore (finestra dell'Inventore) | **nessun tiro** | **aggiunti tiro e mazzo** |
| Famiglio | nessun Colpo | niente da fare: Player Core, il famiglio segue il talento Pet, «A pet can't make Strikes» |

- Sul fallimento i Colpi di compagni e costrutto prendono la riga «senz'armi», anche il Lanciaproiettili (Guns & Gears: attacco senz'armi a
  distanza), come deciso nel lotto precedente per i Colpi senz'armi.
- **Ranger con la Fitta:** sotto il compagno ci sono anche i tasti «Contro la preda» (2° e 3° attacco con la penalità ridotta), perché la nota
  da sola avrebbe lasciato i tasti sbagliati contro la preda. Nelle finestre di classe la preda non è mostrata, quindi nemmeno la riga.
- Fuori dal mazzo: le manovre (prove di Atletica) e le prove piane.

## Decisioni mie (da confermare se non vanno)

1. Interruttore del GM in testata, locale al dispositivo (non è un'opzione della sessione).
2. Rimescolo del tavolo concesso a tutti i membri.
3. Tavolo chiuso o irraggiungibile: ripiego automatico, senza chiedere.
4. Per compagni e costrutto solo il tiro per colpire.

Nessun termine di gioco nuovo: solo frasi dell'interfaccia (`criticalDeck.table*`, `criticalDeck.gmHint`, `pets.attackVsPrey*`).

## Proposte (non fatte)

- **Le prove sull'emulatore non girano da sole:** `tableDeck.emulator.test.ts` non è collegato a nessuno script npm né alla CI, quindi la prova
  delle regole e delle pesche contemporanee è manuale (comando sotto). Proposta: uno script `test:regole` e una riga in AGENTS.md; non li ho
  toccati io.
- Tiro dei danni (con critico e ×3) per i Colpi di compagni, eidolon e costrutto.
- Nel registro della sessione, una riga «ha pescato la carta X» per i giocatori, se il tavolo vuole vedere le carte degli altri.

## Verifiche

Prove nuove: `criticalDeckTable.mazzoTavolo.dom.test.ts`, `GlobalDiceDisplay.mazzoTavolo.dom.test.tsx`,
`GmCriticalDeck.mazzoTavolo.dom.test.tsx`, `PetAttackRolls.mazzoTavolo.dom.test.tsx`. Viste rosse prima del codice.

Dai tasti veri alla finestra dei dadi: `GlobalDiceDisplay.mazzoTiri.dom.test.tsx` (mostro del GM e compagno animale, 20 e 1 naturale:
compare il tasto della carta giusta con la riga del Colpo). **Nel browser il tasto sul 20 / 1 non si è visto**: il risultato lo decidono i
dadi 3D, e lì ho provato la pesca a mano.

**Emulatore Firestore** (`tableDeck.emulator.test.ts`, codice e regole veri, account finti, progetto `demo-`, niente nel cloud):
con le regole di prima 4 delle prime 7 prove rosse (`No matching allow statements`), col blocco nuovo verdi; la prova sull'attesa scaduta
era rossa col rimescolo semplice. **Regole strette (revisione #417):** le quattro prove sui passi (buoni: pesca, due pesche, rimescolo a mano,
rimescolo con pesca, nessuna modifica, documento nuovo; cattivi: due carte insieme, 52 carte inventate, carte tolte senza rimescolare,
una carta cambiata, un mazzo buono con l'altro cattivo, documento nuovo con più di una carta) erano rosse nei casi cattivi con le regole di
prima («risolto invece di rifiutato») e sono verdi. Stato finale 12 su 12, comprese le pesche vere dell'app sotto le regole strette. Comprende 53 pesche a gruppi di tre contemporanee, col caso fisso (due letture dello
stesso mazzo darebbero di sicuro la stessa carta): 53 carte diverse, la 54ª rimescola.
Fuori dalla suite normale; si lancia con

```
firebase emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"
```

**Browser** (server di sviluppo, senza accesso, 1440 e 375): tasti del compagno e del costrutto, finestra dei dadi sopra quella
dell'Inventore, pesca dal compagno, interruttore del GM e pesca da un mostro, tasti a 44×44 sul telefono senza scorrimento laterale. Nessun
errore in console.

## Comandi e risultati

- test:guardie: esito — VERDE (243 s): 63 file / 3712 test (11 saltati), 12 file / 160, 1 file / 2. Prima delle ultime correzioni ai due file
  di prova dell'Inventore e al report (nessun codice dell'app cambiato dopo).
- `npm run audit:effects`: VERDE (64 file, 696 test, 5 saltati; 772 s).
- `testoIt` completo (`AUDIT_FULL=1`): VERDE, 12 superati e 1 saltato (723 s). `testoItEn` completo: VERDE, 8 su 8 (667 s). Audit ed entrambi
  i giri completi sono di prima dell'ultimo spostamento di `petAttackBonuses` in un file suo (nessun cambio di comportamento).
  In `testoItComponenti.ts` ci sono 10 scenari nuovi (sezione del mazzo col tavolo nei quattro stati, riquadro delle carte nei quattro stati,
  interruttore del GM acceso, tasti «Contro la preda»): una prova temporanea, poi cancellata, ha mostrato che i testi nuovi compaiono
  davvero; nessun difetto in quei componenti.
- `tsc -b`: 0 errori. `npm run lint`: 0 errori, 62 avvisi (il tetto).
- Emulatore Firestore: 12 su 12 (comando sopra), sulle regole strette.
- `npm run qa:lingua-layout -- --solo regole-varianti,compagno-animale,compagno-eidolon,compagno-famiglio,classe-druid-compagno,classe-inventor,evocazione-scheda,gm-combattimento,gm-scheda-mostro,gm-editor,gm-archivio-creatura,gm-senza-sessione`
  (sola lettura): VERDE, 24 schermate a 1440 e 375, 0 voci nuove (le 4 di `gm-archivio-creatura` erano già note).
- Testata del GM nel browser a 1440, mazzo acceso: alta 52 px come da spenta, anche col riquadro aperto. **Non vista con i controlli di una
  sessione attiva** nella stessa riga (potrebbe andare a capo).
- Tutte le prove di `src/` (audit esclusi) che nominano i file toccati: 73 file / 1093 prove, più 6 file / 114 sul layout della scheda: verdi.
  La prima corsa aveva **4 rossi del branch** (`italianMetersSr4a.test.tsx`, `lotto2jDettaglio.dom.test.tsx`): montavano la finestra
  dell'Inventore senza `DiceRollerProvider`, che i tasti nuovi richiedono (nell'app avvolge tutto). Corretto il solo montaggio, asserzioni
  invariate. La suite principale intera non è stata lanciata in locale.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): **VERDE** sul codice finale (37 file; area, residui,
  stili, misure CSS, sezioni di consegna, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi su 30 file, fixture QA, 19 file di prova).

## Checklist

1. **Test rosso prima del fix:** sì. I file nuovi erano rossi prima del codice; le correzioni una per una qui sotto.
2. **Stringhe in entrambe le lingue:** sì, ogni chiave nuova è in `en.ts` e `it.ts`; `testoIt` e `testoItEn` completi verdi.
3. **Nomi inglesi nell'interfaccia italiana:** sì, nessun difetto dell'audit nei componenti nuovi; «Compagno costrutto» e i nomi dei Colpi sono in coppia.
4. **Slug e `_id`:** n.a., nessun rilevatore o registro nuovo di talenti o oggetti (la Fitta passa da `getPetPreyView`, che c'era).
5. **Livello:** n.a., i bonus dei compagni vengono dalle statistiche già calcolate al livello.
6. **Righe del pannello situazionale:** n.a., nessuna riga.
7. **Dati calcolati non salvati:** sì, in sessione sulla scheda si salva solo l'ultima carta; il mazzo del tavolo non viene copiato.
8. **Desktop e mobile:** sì, compagni e testata del GM misurati a 1440 e 375.
9. **Doppia applicazione:** sì, la penalità della Fitta sta solo nei tasti «Contro la preda»; i tre tasti normali non la applicano.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** Player Core, talento Pet (p. 259) e famigli (p. 212): il famiglio segue il talento, che esclude i Colpi. Guns &
    Gears, Lanciaproiettili: attacco senz'armi a distanza. Penalità per attacchi multipli −5/−10, agile −4/−8 (stessa funzione dello statblock del GM).
12. **Advisor:** sì; i rilievi (rimescolo in coda, prove dai tasti veri, push, testata, audit dei testi, attese, report) sono tutti trattati.
13. **Estensione ad altri oggetti:** n.a.
14. **Test di tutta l'area:** sì (sopra): ha trovato i 4 rossi di montaggio.
15. **Tutte le strade dello stesso dato:** sì: `deckAttack` resta nella finestra dei dadi (non è in `SESSION_ROLL_FIELDS`); `last.table` lo legge
    solo «Ultima carta».
16. **Collisioni e doppioni:** chiave nuova `pf2e-gm-critical-deck`; ospite del GM e della scheda stanno in pagine diverse. Limite: due schede
    del browser del GM **senza sessione** tengono ognuna il proprio conteggio.

## Test visti rossi prima del fix

- Mazzo del tavolo, GM, compagni: `criticalDeckTable.mazzoTavolo.dom.test.ts`, `GlobalDiceDisplay.mazzoTavolo.dom.test.tsx`,
  `GmCriticalDeck.mazzoTavolo.dom.test.tsx`, `PetAttackRolls.mazzoTavolo.dom.test.tsx`: rossi per moduli mancanti.
- Regole: `tableDeck.emulator.test.ts`, 4 prove rosse con le regole di prima.
- `PetAttackRolls… › Ranger con la Fitta: contro la preda…`: rosso.
- `criticalDeckTable… › nessuna risposta (senza rete…)`, `› il caricamento (session / service) che non risponde mai…`,
  `› la sessione che non risponde mai / non si carica…`: rossi.
- `tableDeck.emulator.test.ts › una pesca o un rimescolo dati per falliti…`: rosso col rimescolo semplice (il mazzo si svuotava dopo).
- `GlobalDiceDisplay.mazzoTiri.dom.test.tsx`: **non visto rosso**: scritto dopo il codice, su richiesta del revisore. Sulla base non può
  passare (mancano interruttore del GM e tasti dei compagni).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Le regole del mazzo stanno in `critical-deck.css` (già suo), quelle dei tasti
  dei compagni in un file nuovo, `pet-attack-rolls.css`, importato dal componente. Solo selettori nuovi, nessun `!important`.
- Elementi toccati: testata di `/gm/monsters` (`.gm-critical-deck*`), scheda di un Colpo del compagno (`.pet-attack-rolls*`), riquadro delle
  carte (`.critical-deck-status-line`, `.critical-deck-link:disabled`).
- Come: server di sviluppo, `getBoundingClientRect()`; il «prima» è la stessa pagina con l'elemento nuovo nascosto.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.gm-header`, mazzo spento | 1336×52 | 1336×52 | 319×133 | 319×185 |
| `.gm-header`, mazzo acceso, riquadro chiuso | 1336×52 | 1336×52 | 319×133 | 319×185 |
| `.gm-header`, riquadro aperto | 1336×52 | 1336×52 | 319×133 | 319×349 |
| `.gm-critical-deck-switch` (nuovo) | — | 124×28 | — | 124×44 |
| tasto «Carte rimaste» (nuovo) | — | 112×28 | — | 112×44 |
| `.gm-critical-deck-panel` (nuovo) | — | 320×94, sopra la pagina | — | 319×110, nel flusso |
| «Rimescola» nel riquadro | — | 123×28 | — | 123×44 |
| scheda di un Colpo del compagno | 890×55 | 890×87 | 310×55 | 310×103 |
| `.pet-attack-roll` (nuovo) | — | 44×28 | — | 44×44 |

Nessuno scorrimento orizzontale alle due larghezze. A 375 la testata si vede solo nella vista «Sessione».

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — le regole Firestore si provano con l'emulatore già in cache e il client vero (`mockUserToken`), senza dipendenze nuove.

## Da ricontrollare nel browser

Non provabili senza le regole pubblicate (e non ho creato sessioni vere):
0. **Testata del GM con una sessione attiva** (codice, copia, link, disconnetti nella stessa riga) e il mazzo acceso: visto solo senza sessione,
   dove resta su una riga; con i controlli della sessione potrebbe andare a capo. Lo copre la sessione di QA con accesso.
1. Due dispositivi nella stessa sessione: le pesche si alternano senza doppioni, il conteggio si aggiorna su entrambi, il rimescolo vale per tutti.
2. GM in sessione: la carta di un mostro esce dal mazzo del tavolo.
3. Rete staccata a metà sessione: carta dal proprio mazzo con l'avviso, entro circa 6 s.
