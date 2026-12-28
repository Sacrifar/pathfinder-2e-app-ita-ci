# QA nel browser, blocco 5: telefono, finestre, tastiera, ricerca

- Commit: `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-telefono`.
- App locale, Vite sulla porta 5192, senza login. Dati rigenerati con `npm run generate:pf2e-data`.
- Larghezze: 375×812 (telefono simulato, tocco attivo), 768×1024 e 1440×900, italiano e inglese secondo la colonna «Dove» delle [ricette](qa-28-ricette.md).
- Chromium di Playwright 1.64.1. Ogni prova parte da un profilo nuovo.

## Tabella

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| T1 | 375 IT, 375 EN | OK | Prima apertura su Colpi con cinque pulsanti. Classica, Nuova, `?tel=attuale` e `?tel=nuova` restano dopo la ricarica; il parametro sparisce dall'indirizzo. |
| T2 | 768 IT, 1440 IT | OK | Scheda del computer, menu senza «Interfaccia telefono». Con `?tel=nuova` la preferenza non viene scritta. |
| T3 | 375 IT | OK | 48/48 → 43/48, anche in Magia. Slot 4/4 → 3/4 → 4/4, «Slot ripristinati», PF ancora 43/48. |
| T4 | 375 IT, 375 EN | OK | +11, +10, +11, +9; ogni tocco apre il suo tiro. |
| T5 | 375 IT | OK | CA 21 con Tempra +11; CA 20 con Riflessi tirato a +11; CA 21 con Riflessi +10 e spunta dei tiri salvezza spenta. |
| T6 | 375 IT | OK | Un solo Indietro chiude la finestra del Ranger e la scheda resta, nei due giri. Alla riapertura c'è «Spaventato 1». |
| T7 | 1440 IT, 1440 EN | OK | Il primo Esc chiude solo la finestra interna, il secondo quella del Ranger. Uguale col cursore nella ricerca, col testo scritto e con «+ Effetto» / «+ Effect». Nessuna condizione aggiunta. |
| T8 | 1440 IT | OK | Tab porta alla riga, che ha il contorno (2 px, rosso scuro). Con Invio, Tab fino ad «Aggiungi condizione» e Invio: «Spaventato 1» sul lupo. |
| T9 | 1440 EN | OK | Frecce, Fine e Inizio spostano il fuoco e la lista scorre. Il dettaglio cambia solo con Invio. Un altro Tab esce dalla lista. |
| T10 | 375 IT | DIF | Col dito da sinistra a destra la finestra si chiude, sia da «+ Condizione» sia da «+ Effetto». La sezione resta Compagni. Vedi D1. |
| T11 | 375 IT | OK | Le cinque finestre coprono tutto lo schermo, testata e barra comprese, e sono centrate. Il tocco fuori le chiude senza cambiare sezione. |
| T12 | 1440 IT, 375 IT | OK | Nel campo si legge «-», poi «-2». Dopo il salvataggio e la riapertura è ancora −2. |
| T13 | 375 IT, 375 EN | OK | +12 con 2d6 e +12 con 2d6+4. Corpo a corpo 2d6+2 e 2d6+6. |
| T14 | 375 IT, 1440 IT | OK | Le due combinazioni restano dopo il giro delle sezioni, la ricarica e l'altro PG. L'altro PG parte da Elettricità, distanza, Nessuna. |
| T15 | 375 IT | OK | 2d8+2 e 2d8+4. Dopo la ricarica resta Terra; tornando ad Aria si ritrovano le sue opzioni. |
| T16 | 375 IT, 375 EN | OK | Testata 159 px, 59 dopo lo scorrimento, ancora 59 dopo aver chiuso i PF, 159 risalendo. Tempra +9, Riflessi +13, Volontà +11, Percezione +11, CA 21. Con Maiusc+Tab si riapre a 159 e ci resta fino al Menu, con la sezione ancora scorsa. |
| T17 | 375 IT, 375 EN | OK | «Valuta · Riordina» / «Currency · Reorder». Dentro 15 mo e investiti 0 / 10. A riga chiusa Bacchetta e Pergamena sono intere sopra la barra. |
| T18 | 375 IT | OK | «Filtri (1)» da chiuso con Base, «Filtri» dopo Tutti. Coi filtri chiusi si vedono subito sette azioni. |
| T19 | 375 IT | OK | Il primo tocco apre Creazione e livelli, il secondo porta a Lignaggio, la prima scelta, col fuoco sopra. Livello 5 → 6 → 5, nome invariato. |
| T20 | 375 IT | OK | 48/48 → 49/49 → 48/48; il pulsante poi sparisce. |
| T21 | 375 IT | OK | Lo Stregone riapre Azioni, l'Automa riapre Stato. Da Classica su Difesa, la Nuova riapre Azioni. |
| T22 | 1440 IT, 375 IT | OK | Indossato 0 → 1 e resta chiuso, Pronto 1 → 0. Riaperto: una sola Torcia, quantità 1. A 375 «Posizione» sta nella finestra dell'oggetto. |
| T23 | 1440 IT, 375 IT | OK | Chiudi tutto: zero righe, restano Indossato 3, Attivazioni 2, Pronto 6, Riposto 1. Apri tutto: tornano le righe e lo Zaino è ancora aperto, anche dopo la ricarica. Vendita resta chiusa com'era. |
| T24 | 1440 IT, 375 IT | OK | Chiusa: conteggio 2 e nessuna carta. Aperta: Visiera Pharasmina e Scialle delle Stagioni. Il pulsante 12d6 della visiera tira (totali 45 e 46). |
| T25 | 1440 e 375, IT ed EN | OK | «Tira il danno» / «Roll damage» alto 44 px in tutte e due le carte, 4d6 contundente + 4d6 sonoro, il tiro funziona. Soffio del Draghetto: quattro tasti da 44 px; a 375 IT l'ultimo va a capo ed è alto 66. |
| T26 | 375 IT, 1440 IT | OK | 375: «Garanzia 16» sotto Furtività +8, nella Nuova e nella Classica. 1440: solo +8. |
| T27 | 1440 IT, 375 IT | OK | Cinque voci per «stocco», tutte con la nota, compresa «Spada da Lato della Vipera (prima «Stocco della Vipera»)». A 375 la nota va a capo nella riga. «Bastone Bō» si trova senza nota. |
| T28 | 1440 EN, 375 EN | OK | Nessuna nota per «stocco» né per «Rapier». Rapier si trova. |
| T29 | 1440 IT, 375 IT | OK | «Sfrenato Abbandono (prima «Abbandono Sconsiderato»)». |
| T30 | 1440 IT, 375 IT | OK | «Animare Oggetti (prima «Animare Oggetto»)». A 1440 il pulsante si chiama «+ Sfoglia riti», non «Aggiungi rito». |

Totale: 29 OK, 1 DIF (T10), 0 Ricetta errata, 0 NP.

Aspettative comuni: console senza errori né avvisi dell'app e nessuno scorrimento orizzontale della pagina in tutte le righe. Ho escluso dal controllo l'avviso del browser sul meta `apple-mobile-web-app-capable`. Per i 44 px vedi «Fuori lista».

## Differenze

### D1. Uno scorrimento verso destra chiude la finestra delle condizioni (T10, 375 IT, media)

1. Apri `DCP10-ranger-precisione-lupo-L5`, italiano, 375×812, scheda Nuova.
2. Altro → Compagni → «+ Condizione» → Spaventato.
3. Sul testo del dettaglio trascina il dito da sinistra a destra (da x 40 a x 330).

- Atteso: la finestra resta aperta e la sezione non cambia.
- Osservato: la finestra si chiude. La sezione resta Compagni e non si perdono dati. Lo stesso con «+ Effetto». Da destra a sinistra resta aperta.
- Ripetizione con profili nuovi: chiusa 12 volte su 12 verso destra, sempre aperta verso sinistra.
- **Non succede sempre**: in un altro giro, con quattro scorrimenti a vuoto prima e a due altezze diverse, è rimasta aperta 24 volte su 24. Non ho trovato che cosa cambia.
- Schermate: `T10-cond.png`, `T10-durante-40.png`.
- Causa probabile: è il gesto «Indietro» di Chromium. Dopo il rilascio del dito arriva un `popstate` che l'app non ha chiesto, e `useBackToClose.ts` chiude la finestra.
- Punto probabile: `src/styles/mobile-character-sheet.css:20` mette `overscroll-behavior: none` sulla pagina, ma la regola a `:433` e `src/styles/condition-browser.css:26`, `:90` e `:119` mettono `contain` sui riquadri della finestra. In una pagina di prova senza l'app, `none` sulla pagina ha fermato il gesto (0 ritorni su 3), un riquadro con `contain` lo ha lasciato passare (3 su 3) e `touch-action: pan-y` lo ha fermato.
- La regola a `:433` vale per molte altre finestre del telefono. Che succeda anche lì è una deduzione: non l'ho provato.

## Fuori lista

Visti di passaggio, non indagati.

- **Browser riti a 1440** (Rituali → «+ Sfoglia riti»): la finestra non ha sfondo, la scheda si legge dietro il titolo e i filtri, e i gradi da «Tutti» a 10 stanno in colonna uno sotto l'altro. Schermata: `T30-riti-aperta.png`.
- Soffio del Draghetto a 375, IT ed EN: la casella di «Inspira, Espira!» è schiacciata a 5×13 px e sembra un puntino. Toccando la riga si accende lo stesso (3d4 → 4d4). Schermata: `T25-sof-375-it-soffio.png`.
- «Pacchetto personalizzato» a 375: la barra con Annulla e Salva resta sollevata dal fondo, copre un campo e sotto si vede il resto del modulo. Schermata: `T12-375-riaperto.png`.
- Pulsanti d4-d20 del «Tiro rapido» alti 41 px a 375: già segnalato dal blocco Ladro.
- «Testo originale (inglese)» alto 18 px a 375: già segnalato dal blocco Bardo.
- Contorno del fuoco rosso scuro poco contrastato: già segnalato dal blocco Ladro.
- A 1440, con `H-guerriero-oggetti-con-modalita-L16`, i sensi situazionali occupano la barra in alto e il nome del PG è accorciato a «Ogge…».

## Non verificato

- Nessuna riga saltata.
- Tutto il telefono è simulato: né D1 né gli altri gesti sono stati provati su un telefono vero.
- D1 è stato provato sulle finestre di condizioni ed effetti, non sulle altre.
- T8 e T9: contorno e fuoco sono stati letti dal browser e dagli screenshot, senza lettore di schermo.
