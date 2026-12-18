# QA fase 3 — ricontrollo nel browser dei fix D5, A1, A2

- Sessione: QA ricontrollo (sola lettura, nessun fix, nessun commit). Coordinatore: Coord-B.
- Branch/punta: `lavoro/fase3-chiusura` @ 21ac1c64 (worktree del coordinatore).
- Porta: **5219** (la 5214 assegnata era già occupata da un `vite.js` avviato dalla radice del repo, cioè da un altro checkout: non testa questo codice, quindi non usata). Un solo Chromium, viewport cambiato nello stesso browser. Profilo `p1` pulito, PG seminati: `qa-ladro-b` (Ladro L4, Magia Minore al L2, racket Ladro), `qa-nome-lungo` ("Aldebaran di Valdoria il Grande Viaggiatore", da fixture `A-guerriero-rune-incorporate-L5`), `qa-nome-corto` ("Aldo", stessa fixture).
- Scatti: `<scratchpad>/qa/shots/` (percorso completo: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\c9a10b2d-28e2-4a36-97c8-b6facf924850\scratchpad\qa\shots\`).

## R1 — D5 nel Plan a 1440 (Ladro, Magia Minore)
- Esito: **OK**
- Passi: 1) apro `qa-ladro-b` (tradizione non scelta: righe "Trucchetto 1/2" con "Scelta richiesta"). 2) Tradizione Arcano, Trucchetto 1 → modale → Spruzzo Acido → Accetta: riga mostra "Spruzzo Acido"; `choiceMap = {tradition:'arcane', cantrip1:'gISYsBFby1TiXfBt'}`. 3) Tradizione Divino. 4) Controllo pannello incantesimi in Divino. 5) Ritorno ad Arcano. 6) Ricarica pagina (Arcano e poi Divino).
- Atteso / osservato:
  - Divino: riga Trucchetto 1 = "⚠ Scelta richiesta" + nota "Salvato: Spruzzo Acido, non valido per la tradizione scelta" (OK). `choiceMap.cantrip1` resta salvato (invariante builder) (OK).
  - Divino: la scheda **non ha più la tab Incantesimi** (nessun innato concesso), quindi Spruzzo Acido non è tra gli innati (OK).
  - Ritorno ad Arcano: riga di nuovo "Spruzzo Acido", nessuna nota; tab Incantesimi presente, sottotab "Incantesimi innati" con Spruzzo Acido (1d6 acido + 1 acido, ∞, Lancia) (OK).
  - Ricarica: Arcano → resta Spruzzo Acido; Divino → resta "Scelta richiesta" + nota (OK).
- Nota sul brief: la riga "Trucchetto 1" non è una tendina con "Seleziona…" ma una riga che apre un modale (come già visto nel QA desktop D5); quindi "Seleziona…" non compare sulla riga: compare solo sulla tendina "Tradizione magica" (lì con Divino scelto la tendina mostra "Divino", l'opzione "Seleziona…" è solo il segnaposto). Lo stato "richiesta" è comunque quello atteso.
- Screenshot: `shots/r1-1440-arcano-scelto.png`, `shots/r1-1440-divino.png`, `shots/r1-1440-divino-incantesimi.png`, `shots/r1-1440-arcano-incantesimi.png`, `shots/r1-1440-divino-dopo-ricarica.png`
- File sospetto: n.d.
- Gravità: n.d.

## R2 — D5 dal modale delle scelte incantesimi (non dal Plan)
- Esito: **non provato nel browser: il modale non è raggiungibile dall'interfaccia**
- Passi: 1) clic sulla riga del talento nel Plan → si apre solo il picker del talento di classe (con "Già selezionato", "Rimuovi", "Seleziona"), non `FeatInnateSpellModal`. 2) clic su "Magia Minore" nel picker → stessi bottoni, nessun "Cambia incantesimi". 3) Cerca nel codice: `FeatInnateSpellModal` è solo esportato in `src/components/desktop/index.ts` (nessun import nei componenti), la prop `onEditInnateSpells` di `FeatBrowser` è dichiarata (`FeatBrowser.tsx:89`) ma mai passata né usata; `docs/CHOICE-MODALS-AUDIT.md:39` dice che la scheda "no longer mounts this nested modal".
- Atteso / osservato: Applica disabilitato con Divino + Spruzzo Acido / non verificabile a schermo. Copertura solo dai test (markup statico e `withInnateTradition` in `FeatInnateSpellModal.test.tsx`).
- Screenshot: `shots/r2-click-riga-talento.png`, `shots/r2-picker-dettaglio.png`
- File sospetto: `src/components/desktop/FeatInnateSpellModal.tsx` (codice morto, non montato); `FeatBrowser.tsx:89` (prop inutilizzata).
- Gravità: bassa (nessun impatto utente; il fix del giro 2 su quel modale è di fatto inosservabile). Decisione al coordinatore: rimuovere il modale e la prop, oppure ricollegarlo.

## R3 — D5 su mobile (375x812)
- Esito: **OK**
- Passi: 1) `qa-ladro-b` a 375, tab CREAZIONE, tradizione salvata Divino con Spruzzo Acido. 2) Riga Trucchetto 1: lettura testo e geometria. 3) Tradizione → Arcano (su mobile la tradizione è una riga che apre un modale con elenco Arcano/Divino/Occulto/Primordiale + Annulla/Accetta, non una tendina) → riga torna "Spruzzo Acido". 4) Di nuovo Divino.
- Atteso / osservato: in Divino la riga mostra "⚠ Scelta richiesta" e sotto la nota "SALVATO: SPRUZZO ACIDO, NON VALIDO PER LA TRADIZIONE SCELTA" (maiuscola per lo stile mobile, 12 px, su 2 righe, dentro la card 28→363 px, nessun testo tagliato, nessuna sovrapposizione); in Arcano nessuna nota; di nuovo Divino la nota ritorna. `choiceMap` coerente (`tradition` e `cantrip1` mantenuti). Overflow orizzontale: nessuno (scrollWidth 375).
- Screenshot: `shots/r3-375-divino.png`, `shots/r3-375-arcano.png`
- File sospetto: n.d.
- Gravità: n.d.

## R4 — Testata a 1024 con nome lungo, select iniziativa, colonne laterali
- Esito: **OK**
- Passi: `qa-nome-lungo` ("Aldebaran di Valdoria il Grande Viaggiatore") a 1024x900.
- Atteso / osservato: testata su **due righe** (alta 98 px: prima riga Menu + nome + comandi, seconda riga livello/taglia/velocità/lingue + caratteristiche); il nome è **intero** (332 px, `scrollWidth` = `clientWidth`, nessuna ellissi attiva, su una riga dentro la prima riga della testata; non va a capo in due righe, ma è leggibile per intero). Select "Esplorazione / combattimento": 215 px, testo intero, 12 px, nessun taglio. Colonne laterali: `level-sidebar-new` e `combat-column` iniziano a 98 px e arrivano al fondo della finestra (900); il piano livelli (`.level-sections-container`, 688 px visibili su 5358) e l'elenco abilità (413 su 540) scorrono internamente e l'ultimo elemento arriva in vista (ultimo `bottom` ≤ fondo del contenitore); anche l'area principale (467 px su 1310). La pagina non scorre (documento 900 = finestra).
- Screenshot: `shots/full-qa-nome-lungo-1024.png`, `shots/head-qa-nome-lungo-1024.png`
- File sospetto: n.d.
- Gravità: n.d.

## R5 — Testata a 1440 e 1280 (nome lungo) e a 1024 con nome corto
- Esito: **OK** (con una nota di giudizio sul 1024 a nome corto)
- Passi: `qa-nome-lungo` a 1440 e 1280; `qa-nome-corto` ("Aldo") a 1024, 1280, 1440.
- Atteso / osservato: nome lungo a 1440 e 1280: testata su **una riga** alta 48 px, nome intero (332 px, nessuna ellissi, nessun taglio), select iniziativa 215 px intero a 12 px. Nome corto: 1280 e 1440 una riga da 48 px. A 1024 la testata con "Aldo" resta su due righe (98 px): la prima riga ha solo Menu, nome e comandi con ampio spazio vuoto, la seconda riga stats e caratteristiche. Spreca ~50 px di altezza (circa 5% della finestra a 900 px) ma non in modo evidente (colonne e pannelli si adattano, nessuna barra di scorrimento nuova); le stesse due righe c'erano già a 768-1023 (B361). Non lo considero un difetto; resta una scelta di design (limite 1199 px) che si potrebbe abbassare a ~1100 px se si vuole recuperare altezza.
- Screenshot: `shots/head-qa-nome-lungo-1440.png`, `shots/head-qa-nome-lungo-1280.png`, `shots/head-qa-nome-corto-1024.png`, `shots/head-qa-nome-corto-1280.png`, `shots/head-qa-nome-corto-1440.png`
- File sospetto: `src/styles/desktop.css` (media query 768-1199 della testata).
- Gravità: cosmetica (solo giudizio sul 1024 a nome corto).

## R6 — Testata a 768 e 375 (nessuna regressione)
- Esito: **OK**
- Passi: `qa-nome-lungo` e `qa-nome-corto` a 768x900 e 375x812.
- Atteso / osservato: 768: testata su due righe alta 108 px (come prima del fix: "108 → 108 invariato"), nome lungo intero (332 px), select iniziativa intero a 12 px, colonne a partire da 108 px fino al fondo, nessun overflow. 375: testata mobile (67 px col nome lungo, 55 px col nome corto), nessun overflow orizzontale (`scrollWidth` 375). Il nome lungo nella testata mobile è già su 3 righe e finisce in "–…" (ellissi): comportamento preesistente del mobile, non toccato dal fix.
- Screenshot: `shots/full-qa-nome-lungo-768.png`, `shots/full-qa-nome-corto-768.png`, `shots/full-qa-nome-lungo-375.png`, `shots/full-qa-nome-corto-375.png`
- File sospetto: n.d.
- Gravità: n.d.

## Anomalie fuori lista
- Porta 5214 (assegnata) già occupata da un `vite.js` avviato dalla radice del repo (un altro checkout, non il worktree del coordinatore): non è mio e non l'ho toccato; ho usato la 5219.
- Su R1 la tendina "Tradizione magica" ha un'opzione "Seleziona…" anche con una tradizione scelta (primo elemento dell'elenco), ma il valore mostrato è quello giusto: nessun effetto visibile.

## Cosa non è verificato
- R2 nel browser (modale non raggiungibile, vedi sopra).
- Larghezze intermedie 1100-1299 (non in lista) e Otherworldly Acumen / altre fonti con `spellsFollowTradition` nel browser.
- Scroll interno della `combat-column` a 1024 (il contenuto del PG di prova entra tutto, quindi non scorre).

## Esito sintetico
R1 OK, R2 non provato (modale morto, non montato), R3 OK, R4 OK, R5 OK (nota cosmetica 1024 nome corto), R6 OK. Dev server: porta 5219 fermato a fine lavoro; nessun Chromium aperto.
