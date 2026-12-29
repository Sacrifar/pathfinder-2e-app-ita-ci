# QA ondata 3, giro 3: ricontrollo dei fix (#455)

Base `origin/lavoro/migliorie-6` a `5fbb8be2f`. Server riavviati su quel codice: 5181 GM (Fabio Gatti) e 5182 giocatore (Sacrifar), entrambi con login valido. Ricette in `docs/report/fix-qa-o3-g3.md`, sezioni «Da ricontrollare nel browser» e «Seguito della revisione #455». Larghezze 1440 e 375. A 375 la pagina è ricaricata con l'emulazione del telefono (agente utente Android, `pointer: coarse`).

## Esito

9 righe: 8 OK e 1 DIF bassa (la 7 a 375). Nessuna «Ricetta errata». Nessuna NP.

| # | Riga | 1440 | 375 |
|---|---|---|---|
| 1 | f1-5 FL-A2, anteprima Élite | OK | OK |
| 2 | F2-5 FL-1, carta del dardo nel piano (O3S2 e Q20b) | OK | OK |
| 3 | r1 Cineticista | OK | OK |
| 4 | Icona del prerequisito non verificabile | OK | OK |
| 5 | 3E7, tratti nella carta Azioni | OK | OK |
| 6 | Prerequisito dello Spettro, testo | OK | OK |
| 7 | FL-G3-1 / G-7, copia non riuscita | OK | **DIF bassa** |
| 8 | «Manca:» in forma d'elenco | OK | OK |
| BG | Beast Gunner Dedication (Sfoglia e catalogo della scheda) | OK | OK |

## Dettaglio

### 1. Anteprima Élite (GM, 5181)
- Passi: `/gm/monsters` → «Archivio creature» → cerca «Anguilla» → «Liv. 1 Anguilla Elettrica» (Pathfinder Monster Core) → «Strumenti» → «Élite».
- Righe lette nell'anteprima, uguali a 1440 e a 375:
  - «Bonus di attacco: Fauci +6 → +8»
  - «Danno: Fauci 1d6+3 perforante → 1d6+5 perforante»
  - «Bonus di attacco: Coda +6 → +8»
  - «Danno: Coda 1d4+1 contundente più 1d4 elettricità più Scossa Stordente → 1d4+3 contundente più 1d4 elettricità più Scossa Stordente»
  - «Testo di Scossa Stordente CD 17 → CD 19»
- Nell'anteprima non c'è nessun «Jaws», «Tail», «Stunning» (ricerca senza maiuscole). Lo statblock sopra ha «Fauci +6», «Coda +6», «Scossa Stordente». A 375 la pagina è larga 375.
- Salvataggio: «Salva Anguilla Elettrica (Élite) nel mio bestiario» → «Anguilla Elettrica (Élite) è stato aggiunto al tuo bestiario come copia modificabile.».
- Nell'«Editor Bestiario» la copia ha i campi «Jaws», «Tail», «stunning shock», «Stunning Shock» e il testo inglese della capacità con «DC 19», come voluto. Le due copie Élite dei giri precedenti sono uguali.

### 2. Carta del dardo nel piano (5182)
- **O3S2-guerriero-ostilli-L8:**
  - «Effetti situazionali» → «Scelte giornaliere» → «Mutazione Versatile» → «Fuoco».
  - 1440, `[data-level-section="2"]`: «LIVELLO 2 · TALENTO DI CLASSE · Non selezionato · ARCHETIPO GRATUITO · Dedizione dell'Ospite Ostilli · TALENTO DI ABILITÀ · Non selezionato · RESPINGERE LA MAGIA AMBIENTALE · SPUTARE LA MAGIA AMBIENTALE». La carta ha `aria-label` «1 Azione».
  - Dettaglio dal piano: «Sputare la Magia Ambientale · Frequenza una volta per round · Effetto Il tuo ostilli lampeggia di rosso mentre rigurgita un dardo di magia contro un bersaglio entro 9 m. Questo dardo magico infligge 2d6 danni da fuoco (Tiro Salvezza Riflessi base contro la più alta tra la tua CD di classe o la CD dell'incantesimo). Questi danni aumentano di 1d6 al 6° livello e ogni 4 livelli successivi.».
  - La carta della linguetta Azioni ha lo stesso testo, più «Tratti: Concentrazione, Magico, Fuoco».
  - 375: «Creazione» → «Livello 2» → `button.mobile-build-choice` «SPUTARE LA MAGIA AMBIENTALE». Dettaglio identico (fuoco). Pagina larga 375.
- **Q20b-surki-ostilli-L6:** a 375 e a 1440 stessa sezione «Livello 2». Dettaglio «… infligge 2d6 danni perforanti (Tiro Salvezza Riflessi base …)».
- Nessun «(1 + un quarto…)».

### 3. Cineticista (O3S2-cinetista-acqua-L13)
- 1440, linguetta «Impulsi», `.impulse-panel`: «Attacco impulso · A · E · M · L · Cos +5 | Comp +4 | Liv. +13 | Altri +0».
- 375, linguetta «Attacco»: `.impulse-panel` sta sotto le carte delle armi (Pugno a y 845, pannello a y 1301). Testo: «Attacco impulso A E M L Cos +5 Comp +4 Liv. +13 Altri +0». I tre «|» ci sono nel DOM (`.separator`), ma a 375 hanno `display: none` da CSS, quindi a schermo non si vedono. È una scelta di layout, non un difetto. Pagina larga 375.
- Finestra della classe (la ricetta la mette nell'atteso), aperta a 1440 dal pulsante «CINETICISTA» della testata e a 375 da «Creazione» → «Privilegi e scelte di classe». Le linguette sono «Panoramica», «Impulsi (0)» e «Chiudi».
  - «Panoramica» comincia con «Portale: Portale singolo Acqua · Giunzione impulso: Acqua · Soglia del portale …».
  - «Impulsi (0)» dice «Nessun impulso selezionato.».
  - In nessuna delle due c'è la riga «Attacco impulso», come atteso. A 375 la pagina è larga 375.

### 4. Icona del prerequisito (Q21b-taumaturgo-L17, salita al 18)
- Passi: «Aumenta: Livello» una volta, poi «Livello 18» → «Talento di classe» («Implemento Intenso») → «Modifica» → cerca «Dedizione dello Spettro».
- Riga: «Dedizione dello Spettro Liv. 2 Classe Raro Legacy». Icona `item-level-warning item-prereq-unverifiable`:

  | | 1440 | 375 |
  |---|---|---|
  | colore | `rgb(255, 140, 0)` | `rgb(255, 140, 0)` |
  | sfondo | `rgba(0, 0, 0, 0)` | `rgba(0, 0, 0, 0)` |
  | misura | 23,0×20,5 | 23,0×20,5 |
  | posizione | x 618,4-641,4, dentro la riga (228,8-711,2) | x 136,3-159,3, dentro la riga (8,0-367,2) |
  | larghezza della pagina | — | 375 |

- `title` e `aria-label`: «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma». Il pulsante «Seleziona» è attivo (`disabled=false`).
- **Variante Bardo**, fatta su richiesta del coordinatore:
  - personaggio nuovo creato dalla UI: «Crea personaggio» → classe «Bardo» → nome «QA Bardo L18» (da «Modifica») → 17 volte «Sali di livello» fino al 18;
  - «Livello 18» → «Talento di classe» → cerca «Voce Discordante»;
  - riga: «Voce Discordante Liv. 18 Classe»; icona `item-level-warning item-prereq-unverifiable`, `title` «Non verificabile in automatico, controlla tu: Inno Coraggioso».

  | | 1440 | 375 |
  |---|---|---|
  | colore | `rgb(255, 140, 0)` | `rgb(255, 140, 0)` |
  | sfondo | `rgba(0, 0, 0, 0)` | `rgba(0, 0, 0, 0)` |
  | misura | 23,0×20,5 | 23,0×20,5 |
  | posizione | x 674,2-697,2, dentro la riga (228,8-711,2) | x 330,2-353,2, dentro la riga (8,0-367,2) |
  | larghezza della pagina | — | 375 |

### 5. 3E7 (O3S2-evocatore-eidolon-L5)
- Linguetta «Azioni»: una sola carta «Manifestare l'Eidolon» (`action-card action-card-compact action-source-feat`).
- Il dettaglio finisce con «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale», a 1440 e a 375.

### 6. Testo del prerequisito dello Spettro (stessa scheda della 4)
- Clic sulla riga: si apre il dettaglio e il talento non viene scelto. Il livello 18 resta «Implemento Intenso». Chiuso con «Annulla».
- Righe del dettaglio, uguali a 1440 e a 375:
  - «Prerequisiti: Sei morto e sei tornato come fantasma.»
  - «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma» (`detail-prereqs detail-prereqs-warning`, colore `rgb(255, 140, 0)`).

### 7. Copia non riuscita (GM 5181, sessione F3394477)
- Ingresso nella sessione aperta F3394477: «Usa codice» → «Entra come GM». La sessione era quella lasciata aperta nel giro 3.
- **1440:**
  - «Copia codice»: l'etichetta diventa «Copia non riuscita» con `data-done=true`, `data-failed=true` e `aria-live="polite"`. Era ancora così a 300, 1500, 3000 e 3800 ms; a 4600 ms è tornata «Copia codice» senza `data-done` né `data-failed`.
  - «Copia link invito»: stesso andamento, poi torna «Copia link invito».
- **375, DIF bassa:**
  - A riposo l'etichetta è nascosta (`position: absolute`, 1×1). Riga del codice:
    - codice «F3394477» a 28,212, 111×32;
    - «Copia codice» a 151,206, 44×44;
    - «Copia link invito» a 207,206, 44×44.
  - Durante «Copia non riuscita» l'etichetta si vede accanto all'icona: `position: static`, 118×16. Il pulsante «Copia codice» si allarga a 161×44.
  - Così «Copia link invito» non sta più sulla riga e va a capo, a 28,258. Tutte le righe sotto scendono di 52 px:

    | | a riposo | durante l'errore |
    |---|---|---|
    | «Chiudi sessione» | y 258 | y 310 |
    | «Esci (resta aperta)» | y 310 | y 362 |
    | linguetta «Sessione» | y 354 | y 406 |
    | «Giocatori» | y 445 | y 497 |

  - Le righe di G-7 diventano 7 per circa 4 s, poi tornano 6.
  - Con «Copia link invito» succede lo stesso: il pulsante del link, largo 161×44 durante l'errore, va da solo su una riga a 28,258.
  - La pagina resta larga 375 (`scrollWidth` 375) e il testo si legge.
  - La ricetta chiedeva proprio di guardare se le righe restano sei: non restano. È un salto di layout temporaneo, di qui la gravità bassa.
  - Ipotesi, non vista: anche «Codice copiato!» potrebbe far andare a capo il link. È più corta, ma lo spazio libero sulla riga è poco: 111 + 44 + 44 px più gli spazi, in un contenitore largo circa 320 px.
- Il caso riuscito («Codice copiato!» / «Link copiato!») non si prova qui: il pannello nega gli appunti. Lo chiude `GMCopyButton.dom.test.tsx`, come dice il brief.

### 8. «Manca:» (O3S4-guerriero-favore-L6)
- Passi: «Livello 6» → «Talento di classe» → cerca «Favore».
- Riga: «Favore del Signifer dei Cavalieri Infernali Liv. 6 Classe Manca: hai un privilegio di classe da incantatore» (minuscola, senza punto).
- Dettaglio, uguale a 1440 e a 375:
  - «Manca: hai un privilegio di classe da incantatore»
  - «Prerequisiti: Dedizione del Cavaliere Infernale; aver superato la Prova dei Cavalieri Infernali; addestrato in Corazza dei Cavalieri Infernali; hai un privilegio di classe da incantatore»
  - «Prerequisiti mancanti: hai un privilegio di classe da incantatore»
  - «Non verificabile in automatico, controlla tu: aver superato la Prova dei Cavalieri Infernali»
- A 375 la pagina è larga 375.

### BG. Beast Gunner Dedication
- (a) Sfoglia → «Talenti» → cerca «Beast Gunner» → «Dedizione del Cannoniere Bestiale». Riga uguale a 1440 e a 375: «Prerequisiti: esperto in almeno un tipo di arma da fuoco; addestrato in Arcano o Artigianato; possiedi un'arma da fuoco bestiale e hai ucciso il tipo di creatura associato alla tua arma da fuoco bestiale in una caccia leale». Le voci sono tre, separate da «; ». La terza comincia con «possiedi» minuscolo, non finisce col punto e nessuna voce ha la maiuscola.
- (b) Catalogo della scheda di Q21b, «Livello 18» → «Talento di classe» → «Modifica» → filtro «Tutti» → «Beast Gunner». Riga «Dedizione del Cannoniere Bestiale Liv. 6 Classe Non comune».
  - Il dettaglio ha la stessa riga «Prerequisiti:».
  - Riga arancione: «Non verificabile in automatico, controlla tu: esperto in almeno un tipo di arma da fuoco; possiedi un'arma da fuoco bestiale e hai ucciso il tipo di creatura associato alla tua arma da fuoco bestiale in una caccia leale».
  - Visto a 1440 (piano) e a 375 («Creazione»).
- (c) Linguetta «Talenti» della scheda (`FeatsPanel`), fatta su richiesta del coordinatore, con Q21b a 1440:
  - «Talenti» → «+ Sfoglia talenti» → cerca «Beast Gunner» → «Dedizione del Cannoniere Bestiale»;
  - `.feat-prerequisites`: «Prerequisiti: esperto in almeno un tipo di arma da fuoco; addestrato in Arcano o Artigianato; possiedi un'arma da fuoco bestiale e hai ucciso il tipo di creatura associato alla tua arma da fuoco bestiale in una caccia leale», stesso atteso;
  - con «Dedizione dello Spettro»: «Prerequisiti: Sei morto e sei tornato come fantasma.»;
  - a 375 la linguetta «Talenti» non ha il catalogo: la scheda telefono usa il pannello con `hideBrowse` (`DesktopCharacterLayout.tsx:500`) e offre solo «Aggiungi · Talenti di …», che apre il catalogo già provato in (b).
- Controllo con un solo prerequisito: Sfoglia → «Dedizione dello Spettro» → «Prerequisiti: Sei morto e sei tornato come fantasma.», a 1440 e a 375.

## Non verificato
- Le tre parti segnate come non provate nella prima versione (variante Bardo, linguetta Talenti, finestra del Cineticista) sono ora fatte: vedi sopra.
- Screenshot: il pannello del browser è nascosto, quindi le prove sono i testi e le misure del DOM riportati sopra.

## Dati creati in questo giro
Tutto creato dalla UI; non ho cancellato nulla.
- **GM:**
  - una copia «Anguilla Elettrica (Élite)» nel bestiario;
  - rientro come GM nella sessione F3394477, lasciata aperta.
- **Giocatore, con «Importa da file»:**
  - «QA3 Guerriero Ostilli L8», «Surki Ostilli QA L6», «QA3 Cinetista Acqua L13», «Taumaturgo QA L17» (portato al 18° con «Aumenta: Livello»), «QA3 Evocatore Eidolon L5», «QA3 Guerriero Favore L6»;
  - su «QA3 Guerriero Ostilli L8» la scelta giornaliera «Mutazione Versatile» è «Fuoco»;
  - con «Crea personaggio»: «QA Bardo L18» (Bardo al 18°, nient'altro scelto).
- Interfaccia del giocatore rimessa in italiano. Shamal, Taren e Horatio non sono stati toccati.

## Fuori lista
Nessuno.
