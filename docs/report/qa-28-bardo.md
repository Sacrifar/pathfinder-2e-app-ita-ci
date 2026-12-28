# QA nel browser, blocco 2: Bardo

- Commit provato: `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-bardo`. Porta 5192, Vite, Chromium di Playwright 1.64.1.
- Larghezze: 1440×900 e 375×812 (scheda Nuova). Ogni riga riparte dalla fixture originale con la memoria del sito vuota.
- Solo report: nessuna modifica ad app, fixture o ricette.
- **Esito: 28 righe provate. 18 OK, 7 DIF, 3 Ricetta errata, 0 NP.** Le DIF sono state ripetute da zero in un browser nuovo, con lo stesso risultato.
- Atteso comune: console pulita e nessuno scorrimento orizzontale in tutte le righe. I difetti di testo tagliato e di bersaglio sotto i 44 px sono segnati DIF nella riga in cui la finestra è l'oggetto della prova; dove la stessa finestra ritorna c'è solo il rimando.

## Righe

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| B1 | Tutte | DIF bassa a 375 (D3) | Contenuto giusto: Benedizione senza «Rimuovi dal libro», Lentezza con; solo Benedizione mostra «Incantesimo distintivo» / «Signature». A 375 la casella della pergamena è alta 40 px |
| B2 | 1440 IT, 375 EN | OK | Lentezza solo al grado 3, col lucchetto. Benedizione torna al solo grado 1, senza stella. Dopo «Cancella selezione» Lentezza è fuori dal repertorio e ancora nel libro. A 375 torna D3 |
| B3 | 1440 IT, 375 IT | OK | Forma compare con Forma di Melma (a 375 in Altro) e sparisce togliendola dal libro. A 375 torna D3 |
| B4 | Tutte | DIF bassa a 375 (D4) | Contenuto giusto: Pugno +7, 1d4 → +8, 1d4+1 → +7. Con Raduno CA 18, Tempra +8, Riflessi e Volontà +10, Fisico 1; Coraggio si spegne da solo. A 375 il comando del testo originale è alto 18 px |
| B5 | 1440 IT, 375 EN | DIF bassa a 375 (D5) | Contenuto giusto: con le due spunte 1d20+9 e 1d4+1. Con l'effetto acceso sempre +9 e 1d4+1, e le spunte dell'Inno non ci sono più. A 375 i pulsanti del tiro rapido sono alti 41 px |
| B6 | 1440 IT, 375 IT | OK | Da 1 a 4 round, poi + spento. Nota «Composizione Prolungata: 3 round, 4 con un successo critico». Dopo il turno 3 round. Pugno +17, 1d4+1. A 375 torna D4 |
| B7 | 1440 EN, 375 IT | OK | Nessun pulsante per allungare la durata. A inizio turno l'effetto sparisce, Pugno +8. A 375 torna D4 |
| B8 | Tutte | DIF bassa a 1440 (D6) | Contenuto giusto: 0/2 → 1/2 → 0/2, lucchetto, stella, nessuna ✕, casella allineata alla stella; a 375 area di tocco 44×44. A 1440 la durata di Colpo Sicuro è troncata |
| B9 | Tutte | OK | 5°, 6°, 7° e di nuovo 4°: PF, CD, attacco, slot e pulsante «Preparazione giornaliera» come attesi |
| B10 | 1440 IT, 375 EN | OK | Le sei muse in sequenza danno ognuna il suo talento e il suo incantesimo, senza resti. Punti focus 2/2 con Virtuosismo, 1/1 con le altre |
| B11 | 1440 IT, 375 IT | OK | Distintivo scelto: Guarire. Con Eclettismo compaiono Esecuzione Versatile e Servitore Fantasma; i tre incantesimi scelti e il distintivo restano. Tornando a Enigmatica tutto come prima |
| B12 | 1440 IT, 375 IT | DIF a 1440 (D2) | A 1440 i tre nomi lunghi sono tagliati in elenco. A 375 interi, con i pulsanti separati. In stampa interi. CD 44, attacco +34 |
| B13 | 1440 IT, 1440 EN | DIF bassa in EN (D7) | Contenuto giusto: pagine 1-4, CD 20, attacco +10, Inno di Coraggio, Contro Esibizione e Colpo Sicuro presenti. In EN un'intestazione esce dal riquadro Skills |
| B14 | 1440 IT, 375 IT | OK | Pietra Magica e Infondere Vitalità una volta per grado, con lucchetto, stella e casella spuntata e spenta. Contatore fermo a 0/4. CD 26, attacco +16 |
| B15 | Tutte | OK | Lenire al grado 1, senza rimozione. Nome accessibile «Lenire — Vedi dettagli incantesimo. Concesso da Profonda Sapienza» / «Soothe — View spell details. Granted by Deep Lore». CD 39, attacco +29. A 1440 torna D6 |
| B16 | 1440 IT, 375 IT | OK | Archetipo Gratuito spento: Lenire sparisce e la scelta resta nel piano. Riacceso: torna da solo |
| B17 | 1440 IT, 375 EN | OK | 2/2 → 1/2 → 2/2 → 1/2 → 2/2. Lanciare Inno di Coraggio lascia 2/2 |
| B18 | 1440 IT, 375 EN | OK | 3°: PF 32, Inno di Raduno assente da focalizzazione e da effetti suggeriti. 4°: PF 40, torna senza rifare la scelta. 5°: PF 48 |
| B19 | 1440 IT, 375 IT | OK | Restano accesi tutti e due: Pugno +9, 1d4+1, CA 19. A 375 torna D4 |
| B20 | 1440 IT, 375 EN | OK | +29, 1d4+2 → +30, 1d4+3. Il tiro del danno riporta «+1 Inno di Coraggio, +1d6 sonoro Voce Discordante». A 375 tornano D4 e D5 |
| B21 | 1440 IT, 375 IT | Ricetta errata (solo il posto) | La voce c'è all'11° e non al 10°, col testo atteso, ma nella carta del Pugno e non nel pannello situazionale. Spuntata, mostra l'effetto critico (Tempra o Rallentato 1) |
| B22 | 1440 EN, 375 IT | Ricetta errata (solo il totale) | «300 / 756», non 757. C 40, 1: 104, 5: 88. Bacchanalia / Baccanale: nessuna riga fra gli incantesimi, una fra i riti |
| B23 | 1440 IT, 375 IT | OK | LV4: 5, 3, 3; Forma Aberrante assente dalla scheda e dalla ricerca al grado 5. Q12: 5; 1; 3; 2; 3 per i gradi 4-9; 2 |
| B24 | 1440 IT, 375 EN | OK | 15°: PF 188, CD 36, +26, grado 8 con 2 slot. 16°: PF 200, CD 37, +27, 3 slot. Al 15° tornano i valori di prima. **Misurato:** il lancio in più è la risorsa «Vantaggio dell'Erudito», giornaliera, 1/1: a 1440 nella scheda Risorse, a 375 in Altro → Equipaggiamento. Al 15° non c'è |
| B25 | Tutte | OK | Messaggio esatto in IT e in EN; Esc chiude e il fuoco torna dov'era (nome della classe, o pulsante a 375). **Misurato:** a 375 il pulsante c'è, in Altro, e apre lo stesso messaggio |
| B26 | 1440 IT, 1440 EN | DIF media (D1) | Il primo Esc chiude insieme la ricerca e il libro. Le voci trovate non si raggiungono con la tastiera. Fuoco sempre visibile e, alla fine, di nuovo sul pulsante di partenza |
| B27 | 1440 IT, 375 IT | OK | Le due scelte hanno il testo atteso. Otto voci, tutte in italiano: Domare, Entusiasmo Contagioso, Figmento, Frastornare, Megafono, Messaggio, Suono Spettrale, Unire i Passati. La seconda scelta esclude la prima |
| B28 | 1440 IT, 375 IT | Ricetta errata (manca un passo) | Con la fixture com'è nessuna nota: «Ben Ferrato» è inattivo. Acceso Archetipo Gratuito, il testo atteso compare su Tempra, Riflessi e Volontà: a 1440 nel suggerimento dei distintivi, a 375 in Stato |

## DIF, per gravità

### D1. B26: nella ricerca del libro Esc chiude tutto e i risultati non si scelgono da tastiera (media)

1440, IT e EN. Screenshot: `B26-di-ricerca`, `R26-di-esc-campo`, `R26-di-esc-subito`, `R26-de-esc-campo`.

1. Q12 → Incantesimi. Con Tab arriva a «Preparazione giornaliera» / «Daily Preparation», Invio.
2. Tab fino a «+ Aggiungi» / «+ Add Spell», Invio: si apre la ricerca.
3. Premi Esc, subito oppure dopo aver scritto «paura» / «fear».

- **Atteso:** si chiude solo la ricerca; il secondo Esc chiude il libro.
- **Osservato:** al primo Esc si chiudono ricerca e libro. Il fuoco torna a «Preparazione giornaliera».
- **Secondo difetto, stessa finestra:** dal campo di ricerca Tab passa per i filtri e la casella, poi esce sui pulsanti del libro che sta sotto, senza mai fermarsi su una voce. Anche Invio e freccia giù nel campo non fanno nulla. Il passo «scegli» si può fare solo col mouse. Inoltre all'apertura il fuoco resta su «+ Aggiungi», dietro la ricerca.
- **Punto probabile:** `EsotericPolymathModal.tsx:212`, la ricerca è `.spell-browser-overlay` dentro il libro, mentre `useEscapeToClose.ts:5` riconosce solo `.modal-overlay` e `.hp-modal-overlay`. Alla riga 283 le voci sono `div` con il solo `onClick`, senza ruolo né `tabIndex`.

### D2. B12: nomi lunghi tagliati nell'elenco degli incantesimi (riga di gravità alta, effetto reale basso)

1440 IT. Screenshot: `B12-di-elenco`, `R12-di-nomi`.

Q12 → «Aggiungi incantesimo» → i tre nomi della ricetta → elenco. La colonna del nome è larga 220 px:

| Nome | Larghezza del testo |
|---|---|
| Maledizione del Sognatore ad Occhi Aperti | 265 px |
| Destino Finale dello Sciame di Locuste | 238 px |
| Squarciare le Nebbie verso il Paradiso | 235 px |

- **Atteso:** nomi interi, anche a capo.
- **Osservato:** taglio netto («Destino Finale dello Sciame di Locu»), senza puntini. Il nome intero sta nel suggerimento al passaggio del mouse e nel nome accessibile.
- **Punto probabile:** `desktop.css:5020` (`.spell-row-name`, `nowrap` ed ellissi) e il `display: flex` successivo, che toglie i puntini.
- **Da decidere:** `docs/CSS-MAPPA.md:12` e il commento in `SpellRow.tsx` descrivono la cella su una riga come scelta voluta. Vale la ricetta o la mappa.

### D3. B1: casella «Segna come appreso da una pergamena» alta 40 px (bassa)

375, IT e EN. Screenshot `RD-mi-a`. Libro → Aggiungi: la riga misura 333×40 px, sotto i 44. Punto: `EsotericPolymathModal.tsx:251` (`.manual-spell-checkbox`, stile in linea).

### D4. B4: «Testo originale (inglese)» alto 18 px (bassa)

375, IT e EN («Official text (English)»). Screenshot `RD-mi-b`. Stato → Aggiungi bonus → Effetti → Inno di Coraggio: 317×18 px. Punto: `EffectLibraryPicker.tsx:232` (`details.effect-library-description > summary`).

### D5. B5: pulsanti del tiro rapido alti 41 px (bassa)

375, IT e EN. Screenshot `RD-mi-c`. Pugno → finestra dei dadi: d4, d6, d8, d10, d12 e d20 misurano 100×41 px. Punto: `GlobalDiceDisplay.tsx:1296`, `components.css:3035` e `:3832` (due regole per `.manual-dice-btn`).

### D6. B8: durata troncata e non leggibile altrove nella riga (bassa)

1440, IT e EN. Screenshot `B8-di-spuntata`. LV4, grado 1, Colpo Sicuro: «fino alla fine de…» (145 px in 100), «until the end of your turn» (140 px in 100). La cella non ha un suggerimento col testo intero. Succede anche con altre durate lunghe, per esempio Destino Finale dello Sciame di Locuste (200 px). Punto: `SpellRow.tsx:300` e `desktop.css`, regola `.spell-row-duration`.

### D7. B13: intestazione fuori dal riquadro in stampa (bassa)

1440 EN. Screenshot `RD-de-pagina1`. LV4 → Stampa, pagina 1, riquadro Skills: «MOD · PROF · ITEM · ARMOR» attraversa il bordo destro (finisce 14 px oltre la sua colonna). In IT «MOD · COMP · OGG · ARM» resta nel riquadro. Punto: `PrintSheet.tsx:214`, `print-sheet.css:391` (`.ps-skill-parts`).

## Ricette errate

- **B21, posto.** La spunta sta nella carta dell'arma (`WeaponsPanel.tsx:920`). `docs/DECISIONI-UTENTE.md:15` (2026-11-13) vieta nel pannello situazionale i duplicati di una spunta che vive altrove. Correzione: «Armi → carta del Pugno».
- **B22, totale.** Nei JSON di `src/data/pf2e/spells` gli incantesimi occulti che non sono riti sono 756 (40 + 104 + 132 + 117 + 109 + 88 + 54 + 40 + 32 + 25 + 15), più un rito occulto, Bacchanalia. 757 conta anche il rito, che la riga stessa vuole fuori dall'elenco. Il numero viene da `docs/report/cert-l3.md:151`, da correggere anche lì.
- **B28, passo mancante.** `QFA-10` ha Archetipo Gratuito spento e «Ben Ferrato» in quello spazio, quindi il talento non vale: lo conferma `sf2AttiviEffetti.test.ts:67-70`. Correzione: aggiungere «accendi Archetipo Gratuito».

## Fuori lista

Visti di passaggio, non indagati.

- 1440: l'incantesimo della musa (Colpo Sicuro) non ha il pulsante «Lancia», che gli altri del repertorio hanno (`B15-di-lenire`; `SpellRow.tsx:327`). Non ho trovato una decisione che lo spieghi.
- 375, Stato: il testo del riquadro «Privilegi di classe sui tiri salvezza» tocca il bordo sinistro (`B28-mi-note`).
- 1440: nella finestra di scelta del trucchetto le voci sono larghe quanto il nome, non quanto l'elenco (`B27-di-trucchetto1`).
- Strumenti: `setVariantRule` di `scripts/qa/lib.mjs` clicca la nota «Inattivo: Archetipo Gratuito disattivato» invece della regola quando la scheda ha talenti inattivi. `openMenu` a 375 non trova il Menu se la pagina è scorsa (intestazione compatta).

## Non verificato

- Tocco su un telefono vero e altri browser: 375 è emulato in Chromium.
- Lettori di schermo: i nomi accessibili di B15 sono letti dagli attributi.
- Stampa su carta o PDF: guardata la pagina di stampa a schermo.
- B24: la risorsa compare e vale 1/1, ma non ho provato a spenderla.
- B27: controllato che le voci siano in italiano e comprendano Frastornare e Figmento, non che l'elenco sia completo rispetto alla lista occulta.
