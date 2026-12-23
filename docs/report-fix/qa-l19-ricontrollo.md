# QA ricontrollo L1-L9 (nomi Assicurazione/Sicurezza, intestazione archetipo, «Liv.», Cancella PF)

- Brief: Coord-A, lista chiusa R1-R5, solo report. Branch `test/controlli-audit`, HEAD `f969a367` (contiene 77bdd9ea).
- Porta usata: 5194 (dev server Vite avviato da questa sessione, da fermare a fine lavoro). Un solo Chromium, profilo fresh per percorso, lingua IT.
- Viewport: 1440x900 (desktop) e 375x812 (mobile, touch).
- PG: seminati da `scripts/qa/fixtures/` (Mago `B-mago-custom-pack.json` portato a L4 con Dedica del Chierico; Guerriero `A-guerriero-hardlight-buckler-L6.json` con PF temporanei).
- Script e screenshot nello scratchpad della sessione (`scratchpad/qa/`), non nel repo.

## Risultati

### R1 — Talenti/Background in italiano (Sfoglia /browse)
- Esito: OK (1440 e 375)
- Passi: 1) /browse/feats, ricerca «Assicurazione»; 2) «Sicurezza»; 3) «Protezione Duratura»; 4) controprova con i nomi inglesi «Assurance» e «Lasting Protection»; 5) /browse/backgrounds, ricerca «Conservatore» (il background con Assurance (Furto)), aperto il dettaglio.
- Atteso / osservato:
  - «Assicurazione» → 1 risultato, Assicurazione (Assurance), LIV. 1, ABILITÀ / come atteso.
  - «Sicurezza» → 3 risultati: Misure di Sicurezza (Safety Measures, LIV. 4), **Sicurezza (Security, LIV. 4, CLASSE)**, Sicurezza Superiore (Greater Security, LIV. 8). Voce distinta da Assicurazione / come atteso.
  - «Protezione Duratura» → 1 solo risultato (Lasting Protection, LIV. 10, CLASSE) / come atteso. «Assurance» e «Lasting Protection» (EN) portano alle stesse singole voci.
  - Dettaglio Conservatore: «ottieni il talento di abilità Assicurazione (Furto)»; nessun «Sicurezza (Furto)» né «Assurance» residuo.
  - A 375 la colonna del nome inglese non compare (comportamento del layout mobile, non un difetto).
- Screenshot: `shots/r1-desktop-*.png`, `shots/r1-mobile-*.png` (scratchpad).
- Gravità: n.d.
- Selettore talenti dentro la scheda (PG Mago L4, slot «Talento di abilità» non selezionato, 1440 e 375): ricerca «Assicurazione» → 1 voce «Assicurazione · Liv. 1 · Abilità» (punto singolo dopo «Liv»). «Sicurezza» e «Protezione Duratura» → 0 voci: sono talenti di classe (Campione / altra classe), non ammessi in uno slot di abilità: atteso. Esito OK.

### R2 — Intestazione e riga statistiche della dedica da incantatore (Mago L4 + Dedica del Chierico)
- Esito: OK (1440 e 375)
- Passi: 1) seminato Mago (da `B-mago-custom-pack.json`) a L4 con `cleric-dedication` (L2) e `basic-cleric-spellcasting` (L4) come talenti d'archetipo; 2) aperta la scheda, tab Incantesimi; 3) letta la sezione `.archetype-spellcasting-section`; 4) misurati i box di ogni testo della riga `.stat-breakdown` (sovrapposizioni, uscite dal viewport, overflow orizzontale del documento).
- Atteso / osservato: intestazione «Incantesimi di archetipo: Chierico» / identica a entrambe le larghezze, nessun «Cleric» a schermo. Riga: «Divino | Sag +0 | Attacco incantesimo +6 | CD incantesimo 16 | Addestrato». A 1440 una riga di 15 px; a 375 va a capo su due righe (36 px: «Divino | Sag +0 | Attacco incantesimo +6 |» / «CD incantesimo 16 | Addestrato»), 0 sovrapposizioni, 0 elementi fuori viewport, nessun overflow orizzontale.
- Screenshot: `shots/r2-mobile-statrow.png`, `shots/r2-desktop-statrow.png` (scratchpad); letto a vista quello mobile.
- Gravità: n.d.
- Non verificato: inglese («Cleric Archetype Spellcasting»); 360 px.

### R3 — Tag livello in /browse (talenti, incantesimi, equipaggiamento)
- Esito: OK (1440 e 375)
- Passi: 1) /browse/feats, /browse/spells, /browse/equipment; 2) regex sul testo della pagina per «Liv..»; 3) letto il DOM (`.tag-level`) e il testo a schermo; 4) clic sulla prima riga con tag livello e nuova lettura.
- Atteso / osservato: talenti ed equipaggiamento: DOM «Liv. 4», «Liv. 0», … e a schermo «LIV. 4» (maiuscolo da CSS), mai «Liv..» né «LIV N» senza punto, né in elenco né dopo il clic. Incantesimi: la riga usa «RANGO N» e nessun tag «Liv.» (nessuna occorrenza di «Liv..»); non c'è un tag livello da controllare.
- Screenshot: `shots/r3-<desktop|mobile>-<categoria>[-dettaglio].png` (scratchpad).
- Gravità: n.d.
- Non verificato: la riga «Liv. +N» del pannello Impulsi e dell'intestazione di SpellsPanel (fuori da /browse); un PG con impulsi non era nella lista.

### R4 — Gestore PF con PF temporanei > 0
- Esito: OK (1440 e 375)
- Passi: 1) fixture Guerriero L6 con `hitPoints.temporary` = 5; 2) desktop: clic su `.hp-bar-container`; mobile: tab DIFESA → pulsante «PF 68/68»; 3) letto il modale «Gestisci punti ferita»; ripetuto con temporanei = 0 e = 123.
- Atteso / osservato: riga «PF TEMPORANEI [5] [Cancella] Attuale: 5»: «Cancella» su una riga sola, «Attuale: 5» a destra senza spezzarsi, nessun overflow orizzontale. Con 0 il pulsante è disabilitato (grigio) e il campo mostra 0; con 123 «Attuale: 123» resta intero a destra (375). Nessuna sovrapposizione.
- Screenshot: `shots/r4-mobile-temp5.png`, `r4-mobile-temp123.png`, `r4-mobile-temp0.png`, `r4-desktop-temp5.png` (scratchpad); letti tutti e quattro.
- Gravità: n.d.
- Non verificato: lingua inglese («Clear») e 360 px (non in lista).

### R5 — Console
- Esito: OK
- Passi: raccolti `error`, `warning`, `pageerror` e `dialog` di tutti gli script (R1 desktop/mobile, selettore in scheda, R2, R3, R4, a 1440 e 375).
- Osservato: 0 `error`, 0 `pageerror`. Solo i warning già noti: `<meta name="apple-mobile-web-app-capable"> is deprecated` (uno per contesto) e i `[proficiency]` del validatore di sviluppo (non fatali, come nel playbook). Nessuna riga nuova.
- Gravità: n.d.

## Esito complessivo
R1 OK, R2 OK, R3 OK, R4 OK, R5 OK. Nessun difetto trovato nei percorsi della lista.

## Anomalie fuori lista
- Nessuna. (Il Mago della fixture `B-mago-custom-pack` mostra «Scelta richiesta» per scuola e tesi arcana: è un PG seminato senza quelle scelte, non un difetto.)

## Cosa non è stato verificato
- Inglese («Cleric Archetype Spellcasting», «Clear») e viewport 360.
- «Liv. +N» nelle righe del pannello Impulsi/Incantesimi della scheda.
- Il `feats.it.json`/descrizioni di altri background con Assurance oltre a Conservatore (Furto).

## Chiusura
Dev server 5194 fermato (PID 43540), porta chiusa, nessun Chromium di Playwright rimasto aperto. Nessun file del repo toccato tranne questo report e `docs/LEZIONI-AGENTI.md`.
