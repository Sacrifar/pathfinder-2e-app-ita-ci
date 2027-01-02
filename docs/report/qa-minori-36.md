# Ricontrollo nel browser dei rilievi minori del QA 36

## Ultimo ricontrollo della stampa su `19d8153b5`

**I due KO su `1e903bc70` sono risolti. Nessun KO nuovo nei casi richiesti; un rilievo minimo sull'aspetto.**

| Punto | Esito | Osservato |
|---|---|---|
| Stesso PDF a ogni larghezza | OK | A 1440, 500 e 375 px i PDF hanno le stesse scritte nelle stesse posizioni e le stesse immagini a 100 dpi, in italiano e in inglese |
| Corpo minimo | OK | 5,50 pt in tutti i PDF; i nomi dei talenti nei posti restano a 6,80 pt |
| Pagine e sovrapposizioni | OK | Sempre 4 pagine, nessun testo sovrapposto o fuori foglio |
| Scelte e talenti | OK | Ogni nome previsto da `buildPrintPage2` è nel PDF, tante volte quante deve esserci (da 74 a 90 per personaggio) |
| «+N altri» dell'inventario | OK | Oggetti mostrati più N uguale al totale, sempre |
| Anteprima | OK | 656/656. Ridimensionamento, rotazione e ritorno, 320 px, seconda apertura: impaginazione invariata, fogli a 12 px l'uno dall'altro, nessuno scorrimento orizzontale, PDF finale uguale |
| PG di basso livello contro `18a814b2c` | OK, con un rilievo minimo | Cambiano solo le scelte aggiunte e la posizione del riquadro Inventario |

Personaggi: Cineticista (Q08 e Q09), Ladro, Guerriero Leggendario e Mago al 20° come nel ricontrollo precedente; Ladro con talenti in più a due e a quattro livelli; Ladro con inventario pieno senza avanzi (29 oggetti) e con 68 oggetti. In tutto 54 PDF, più quelli dei casi forzati.

### Inventario

| Personaggio | Oggetti | Mostrati | Riga finale |
|---|---|---|---|
| Ladro, Guerriero, Mago, Ladro con talenti in più a due o quattro livelli | 34 | 29 | «+5 altri», come prima |
| Ladro, inventario pieno | 29 | 29 | nessuna |
| Ladro, 68 oggetti | 68 | 30 | «+38 altri» |
| Ladro con due talenti regalati a ogni livello (40) | 34 | 21 in italiano, 23 in inglese | «+13 altri», «+11 more» |
| Ladro con quattro talenti regalati a ogni livello (80) | 34 | 0 in italiano, 6 in inglese | «+34 altri», «+28 more» |

Nei casi richiesti l'inventario non cede righe: bastano margini e interlinea. Cede solo nelle ultime due righe della tabella, costruite apposta per provarlo; anche lì non si perde nessun talento.

**Limite trovato forzando:** con nove talenti regalati a ogni livello (180) la tabella non entra neanche nella forma più stretta e copre l'inventario. Non lo conto come KO: è un caso costruito, lontano dal gioco.

### Confronto con `18a814b2c` a basso livello

Confrontati in italiano e inglese Investigatore L5 (`utente-test1-investigator-L5`), Ranger L4 (`Q36-ranger-vindicator-L4`), Pistolero L5 (`QLV-13-pistolero-L5`) e Guerriero Leggendario L3 (`QLV-12-guerriero-della-leggenda-L3`).

- Pagine 1, 3 e 4 identiche al pixel; stesso numero di pagine e stesso corpo minimo.
- Pagina 2: testi diversi solo per le scelte fra parentesi, le voci di scelta nuove e gli a capo che ne derivano. Nel Pistolero, che non ha scelte da mostrare, i testi sono tutti uguali.
- **Rilievo minimo:** il riquadro Inventario parte più in basso. Nel Pistolero scende di 13 pt, circa 4,5 mm, con le stesse 30 righe per colonna: lo spazio che prima avanzava dentro il riquadro ora sta sopra. Nessun contenuto perso.

Nei PG al 20° che usano la forma compatta la stessa fascia bianca è più alta, da 2 a 3 cm circa, anche quando sotto compare «+5 altri».

### Limiti

- Personaggi composti nel salvataggio, non scelti nel Piano; larghezze e rotazione simulate in Chromium.
- L'elenco atteso dei nomi viene dai dati della stampa (`buildPrintPage2`): la prova copre ciò che l'impaginazione potrebbe perdere, non un errore in quei dati.
- Non provati telefono fisico, Firefox, build di produzione e carta. Console senza errori nei passaggi validi. Un caricamento scaduto con sei schede aperte insieme, ripetuto con tre senza errori.

## Ricontrollo finale su `1e903bc70`

**I due KO precedenti sono risolti. Restano due KO nuovi sulla stampa: uno medio e uno basso.**

| Punto | Esito | Osservato |
|---|---|---|
| 1a. Scelte nella stampa | OK | `Q08-cinetista-body-of-air-L14` e `Q09-automa-augmentation-L17` al 20°, italiano e inglese: nessun «…» e nessun «+N altri» nei livelli in 64 PDF. «Trattamento Insolito» e «Consultare gli Spiriti» interi, una volta ciascuno; intero anche «Potenziamento Inferiore (Resistenza Magica, Resistenza aumentata)» |
| 1b. «Testo originale (inglese)» | OK | 60/60 nelle quattro viste. La nota sulla frequenza sta sopra il titolo; sotto il riquadro chiuso ci sono solo i pulsanti. Aperto, mostra il testo inglese |
| 2. Corpo del testo nel PDF | **KO, medio** | Da finestra a 1440 px il minimo è 5,09 pt. Da finestra a 375 px scende a 4,87 pt (Ladro) e 4,94 pt (Guerriero Leggendario) |
| 2. Pagine e sovrapposizioni nel PDF | OK | Sempre 4 pagine, nessun testo sovrapposto o fuori foglio |
| 3. Seconda apertura | OK | Stesse misure e stesso corpo del testo della prima, nelle quattro viste |
| 3. Ridimensionamento | **KO, basso** | Nell'anteprima la tabella può coprire il titolo dell'inventario. Il PDF resta senza sovrapposizioni, ma il corpo cambia con la larghezza (vedi punto 2) |
| 4. Tesoro del GM | OK | 72/72. A 375 e a 320 px un destinatario per riga, almeno 44 px, nessuna casella accanto a un nome. A 1440 px ci sono 20 px fra un nome e la casella seguente |

### Corpo del testo più piccolo, in punti

Misurato nei PDF prodotti con `page.pdf`. Il testo più piccolo sono le etichette («LIVELLO», «Talento di classe»), che a scala piena valgono 5,50 pt. I nomi dei talenti sono più grandi: 6,80 pt a scala piena, circa 6,0 pt nel caso peggiore della tabella.

| Personaggio, 20° livello | Finestra 1440, IT / EN | Finestra 375, IT / EN |
|---|---|---|
| Cineticista (Q08 e Q09) | 5,50 / 5,50 | 5,50 / 5,50 |
| Ladro, archetipo e inventario pieni | 5,09 / 5,17 | **4,87 / 4,94** |
| Guerriero Leggendario, archetipo e inventario pieni | 5,17 / 5,17 | **4,94 / 4,94** |
| Mago, archetipo e inventario pieni | 5,24 / 5,24 | 5,02 / 5,02 |

Prima delle correzioni il minimo era sempre 5,50 pt. Il confronto con `e42de4914` è stato fatto su Cineticista, automa e una prima versione di Ladro, Guerriero e Mago: 4 pagine anche lì. Su `e42de4914` il Ladro aveva sette celle con voci nascoste dietro «+N altri»; ora nessuna.

### KO medio: il PDF cambia con la larghezza della finestra

- **Passi:** Ladro del 20° pieno (composizione sotto) → Stampa da una finestra di 375 px → «Stampa / Salva come PDF» → pagina 2.
- **Osservato, in italiano:** 5,09 pt a 810 px o più, 5,02 a 600, 4,97 a 500, 4,92 a 430, 4,87 a 375. A 375 px restano anche circa 14 mm bianchi tra tabella e inventario: la tabella è stata ridotta più del necessario.
- **Atteso:** lo stesso foglio da qualunque finestra.
- **Causa probabile, dal codice:** `fit` in `PrintPage2.tsx` misura a `beforeprint`, quando la pagina è ancora rimpicciolita da `--ps-scale` per lo schermo stretto. In carta quella scala torna a 1, ma lo `zoom` calcolato resta.
- **Il margine è stretto anche da computer.** Una riga in più porta il Ladro a 5,01 pt (provato con una seconda dedizione al 18°). Con talenti in più concessi dal GM a due livelli scende a 4,94, a quattro livelli a 4,80. Senza inventario pieno lo stesso Ladro resta a 5,50.

### KO basso: anteprima sovrapposta dopo il ridimensionamento

- **Passi:** stesso Ladro, anteprima di stampa su telefono → ruotare in orizzontale (812×375) e tornare in verticale (375×812) → pagina 2.
- **Osservato:** la riga del 20° livello finisce sotto il bordo e il titolo dell'inventario, per circa 7 px. Succede anche restringendo la finestra da 700 a 375 px o da 1000 a 500 px, e con il Guerriero Leggendario. Al contrario, allargando resta uno spazio bianco di troppo.
- **Conseguenza:** solo a schermo. Alla stampa la misura viene rifatta e il PDF è pulito.
- **Causa probabile, dal codice:** al `resize` la misura parte prima che `PrintSheet.tsx` applichi la nuova `--ps-scale`; l'effetto dipende solo da `layout` e non si ripete.

### Composizione dei personaggi e limiti

- **Base comune:** talenti di stirpe, generici e di abilità di `utente-test1-investigator-L5`, un talento di classe dal nome lungo per ogni posto, Archetipo Gratuito con dedizione, talento base, talenti avanzati e cinque Maestrie nelle Abilità. Inventario: 34 voci da due fixture; cinque non entrano e diventano «+5 altri», come già prima delle correzioni.
- I talenti sono scritti nel salvataggio, non scelti uno per uno nel Piano; non ho verificato ogni prerequisito. Due talenti di abilità risultano infatti «non valido».
- Le finestre strette sono simulate in Chromium. Telefono fisico, Firefox, build di produzione e stampa su carta non provati. Nel Tesoro non è stato inviato nulla.
- Ambiente: dev server Vite sulla 5192, sessione GM finta, senza login. Console senza errori in tutti i passaggi.

Le sezioni seguenti descrivono il primo ricontrollo, su `e42de4914`.

## Esito

**11 voci: 9 OK, 2 KO di gravità bassa, 0 NP.** Le nove ricette di `minori-36-codex.md` sono tutte OK. I due KO vengono dalle prove aggiunte: la stampa accorcia alcune scelte, e il titolo «Testo originale (inglese)» si legge ancora sopra un testo italiano.

- Versione: `e42de4914`, ramo `claude/qa-minori-36`, 2027-01-02.
- Ambiente: dev server Vite sulla 5192, senza login, un Chromium via Playwright, un contesto isolato per vista. Ricetta 8 con la sessione finta di `scripts/qa/sessione-finta.mjs` e rete esterna chiusa.
- Viste: 1440×900 e 375×812 (touch), italiano e inglese. Tutte e quattro per ogni ricetta. In ogni passaggio valido: console senza errori e nessuno scorrimento orizzontale nei punti misurati.

## Ricette

| # | Esito | Osservato |
|---|---|---|
| 1. Unholy Skill in Sfoglia | OK | IT: «Abilità Sacrilega», poi «Unholy Skill» con titolo «Nome originale»; la raccolta lingua sulla pagina non segnala «Skill». EN: una sola occorrenza |
| 2. Preda Prescelta | OK | Al 4° «Preda Prescelta (Funghi e piante)» anche dopo la ricarica, al 1° «Vantaggio del Cacciatore (Giustiziere)». Scendendo al 3° la riga resta, in corsivo. Al 4° con Draghi: «Preda Prescelta (Draghi)» / «Favored Prey (Dragons)», un solo talento salvato |
| 3. Investigatore L5 | OK | «Abilità Naturale (Sapienza (T2), Sapienza (T3))», «Addestramento Generico (Iniziativa Incredibile)», Iniziativa Incredibile una volta sola in tutta la tabella |
| 4. Colpo Fulminante | OK | «1d4 perforante (+1d4 precisione +1d6 fuoco) + 1 freddo»; fuoco ×2 nel critico e ×3 nel triplo, mai ripetuto. Tirato il danno: fuoco e freddo indicati a parte |
| 5. Trucchi Eleganti | OK | Stesso nome nel Piano e nella linguetta Stile, «Trucchi Stilosi» non compare. In stampa «Trucchi Eleganti (Acrobazia)» al 3° e al 7° |
| 6. Salvezza dello Scudo | OK | Testo nuovo intero nelle quattro viste. Premuto: scudo a 1/20 e abbassato. Riparato e rialzato: comando spento, «usata fino ai preparativi giornalieri» |
| 7. Testo originale degli effetti | OK | I due paragrafi cominciano con «Granted by Armored Courage» e «Granted by Tough Cookie»; la nota della frequenza resta visibile fuori dal riquadro |
| 8. Destinatari del dono | OK | A 375 una riga per nome, 44 px l'una, senza sovrapposizioni; a 1440 in fila, a 16 px l'uno dall'altro. Solo «Seelah #2» spuntata, poi «Giocatore #1» e «Giocatore #2». Nessun errore di `AuthContext`, neanche dopo il cambio di visibilità della pagina |
| 9. Promemoria dello Stratagemma | OK | «Orco», «d20 = 17» resta dopo la ricarica e dopo un Colpo, che tira per conto suo. Sparisce a inizio turno |

## Stampa di personaggi con molte scelte — KO, bassa

Cinque personaggi, oltre all'Investigatore della ricetta 3: Chierico L20, Ranger L20 e Cineticista L20 con Maestria nelle Abilità presa due volte (italiano a 1440, inglese a 375); Cineticista automa L20 e un L5 con quattro Sapienza Aggiuntiva allo stesso livello (solo italiano a 1440).

**Va bene:** la tabella dei livelli sta nella pagina (al massimo 747 px su 1119), nessuna riga sovrapposta o fuori pagina, nessuna pagina che trabocca, nessuna scelta doppia nello stesso livello. Le copie dello stesso talento tengono ciascuna la propria scelta.

**Non va:** la riga non va a capo, e con le scelte aggiunte fra parentesi i nomi lunghi finiscono con «…». In italiano, sul Cineticista:

| Livello | Riga completa | Larghezza richiesta / disponibile |
|---|---|---|
| 10 | Dedizione della Canaglia (Furto, Battuta Pungente, Società) | 255 / 241 px |
| 12 | Maestria nelle Abilità (Medicina, Società, Trattamento Insolito) | 266 / 241 px |
| 20 | Maestria nelle Abilità (Società, Religione, Consultare gli Spiriti) | 270 / 241 px |

- **Conseguenza:** «Trattamento Insolito» e «Consultare gli Spiriti» non si leggono per intero in nessuna delle quattro pagine. Sono talenti concessi: prima di `e42de4914` avevano una riga loro; ora `shownInParent` (`printLevels.ts`) la toglie perché il nome è già nella riga del genitore, che però è tagliata. Il «prima» è letto dal diff, non provato nel browser.
- **Passi:** fixture `Q08-cinetista-body-of-air-L14`, portata al 20° → Stampa → pagina 2, righe 10, 12 e 20. Visto in due passaggi, e sulle stesse righe di `Q09-automa-augmentation-L17`, che accorcia anche «Potenziamento Inferiore (Resistenza Magica, Resistenza aumentata)» al 9°.
- **Frequenza:** solo talenti con due o tre scelte e nomi lunghi. In inglese, sul primo Cineticista, nessuna riga accorciata.
- **Nota:** l'accorciamento con «…» è voluto nel CSS della stampa (`.ps-cell-line`). La novità è che ora può nascondere una scelta. Nessun dato salvato è toccato.

## Punto 5, «Testo originale (inglese)» — succede ancora, KO, bassa

Il titolo non è sbagliato: è una questione di disposizione. Il riquadro parte **chiuso**, quindi sotto «▸ Testo originale (inglese)» non c'è il testo inglese. C'è invece, 10 px più in basso, la nota italiana sulla frequenza, che sembra il contenuto del titolo.

Passi esatti, in italiano (1440 e 375):

1. Aprire la fixture `QLV-07-guardiano-L19`.
2. A 1440 «+Bonus»; a 375 Stato → «Aggiungi bonus personalizzato». Poi la linguetta «Effetti».
3. Cercare «Coraggio Corazzato» e aprirlo, **senza** toccare «Testo originale (inglese)».
4. Subito sotto il titolo si legge «Una volta all'ora. Richiede il talento e un'armatura media o pesante. Riduce anche Spaventato di 1.»
5. Con «Osso Duro» la frase è «Una volta al giorno. Richiede il talento e PF pari o inferiori alla metà del massimo.»

Aprendo il riquadro, il testo inglese compare al posto giusto e la nota scende sotto. Per questo l'autore, che nel test apriva il dettaglio, non l'ha riprodotto. In inglese non c'è ambiguità, perché anche la nota è in inglese.

## Ricette da precisare

Il file delle ricette non è stato modificato.

- **4:** la Pistola a Pietra Focaia tira 1d4, non 1d6, e il titolo contiene anche la precisione del Tiratore.
- **5:** la finestra scrive «Trucchi Eleganti: aumenti di abilità aggiuntivi», senza il nome inglese fra parentesi.
- **6:** lo scudo è stato aggiunto da Difesa → «Equipaggia scudo», non dall'Inventario.
- **9:** la fixture non ha una Metodologia e la Panoramica resta vuota: ne va scelta una (usata Esoterica). In italiano l'arma si chiama «Spada da Lato», non «Stocco».

## Limiti delle prove

- **Personaggi composti:** Chierico e Ranger L20 sono montati da fixture diverse, con i talenti scritti nel salvataggio e non scelti uno per uno nel Piano. Anche il Pistolero della ricetta 4 parte con i talenti già inseriti.
- **Stampa:** misurata nella vista `/sheet/:id/print` con media `print`, non su carta.
- **Ricetta 8:** il cambio di scheda è simulato con l'evento di visibilità. Consegna dell'oggetto e Firestore vero non provati.
- **Blocco del browser:** in un passaggio della ricetta 7 le quattro schede di Chromium si sono chiuse insieme («Page crashed»). Ripetuta da sola è passata 56/56; causa non indagata.
- **Altro:** non provati telefono fisico, Firefox e build di produzione. Gli avvisi WebGL e GPU sono esclusi dal controllo della console.

## Pulizia

Server fermati, porta 5192 libera, Chromium chiuso; tolti scatti, PDF e cache `deps` di Vite. Nessun codice dell'app modificato.
