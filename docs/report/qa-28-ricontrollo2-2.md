# QA 28, secondo ricontrollo nel browser, blocco 2: aspetto

- Commit provato: `d5d1830b73e614ee21e0a06dbcfcdcd4692041ae`, ramo del report `claude/ricontrollo2-28-2`.
- App locale, Vite sulla porta 5193, senza login. Tavolo e Tesoro con la sessione finta del repo (`scripts/qa/sessione-finta.mjs`).
- Un solo Chromium completo (`channel: 'chromium'`), profilo nuovo per ogni riga e combinazione. Finestra alta 900 px sul computer, 1180 a 820, 812 sul telefono simulato.
- Ricette: [qa-28-ricette.md](qa-28-ricette.md), «Secondo ricontrollo».
- Contorni di fuoco: raggiunti col tasto Tab vero e misurati sui pixel dello screenshot, lato per lato (quota di lato visibile e contrasto verso l'interno e verso l'esterno).

**Esito: 11 righe su 12 sono OK in tutte le combinazioni. B1282 è DIF bassa a 375 IT: la correzione spezza il titolo «Formulario».** Nessuna DIF grave o media. Quattro rilievi bassi fuori lista.

## Righe

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| B1250 | 1440 IT | OK | Contorno intero sui quattro lati a 58/58, 48/58 e 48 (+7)/58. Contrasto circa 14 |
| B1251 | 1440 IT, 375 IT | OK | Punto eroe, Compra, +5, +10 e i due Applica: contorno chiaro staccato, contrasto almeno 10,9. Stendardo, − + e Nuovo round: oro scuro su carta chiara, 6,2. «Passa al successivo» nella riga del tavolo: almeno 8,7. Il pulsante non cambia misura. A 375 i punti eroe stanno in Altro → Abilità |
| B1253 | 1440 IT, 375 IT | OK | A 1440 elenco e dettaglio di Background hanno ognuno i suoi quattro lati; provato anche l'elenco di Lignaggio. A 375 il Tab si ferma sul dettaglio quando il testo scorre (Carrettiere Abile, Ardande), altrimenti sul riquadro intero: quattro lati in entrambi i casi, anche col dettaglio fisso in basso |
| B1266 | 1440 IT, 375 IT | OK | Testi, etichette e campi ad almeno 14 px dal bordo in Monete, Oggetto e Riepilogo, 18 px in Destinatari, provato vuoto e con tre giocatori |
| B1268 | 1440 IT, 1440 EN, 375 IT | OK | «CODICE SESSIONE (8 CARATTERI)» intero: 191 px in 277, 178 in inglese. Il pulsante sta sotto. Visto anche a 375 EN |
| B1273 | 1440 IT, 375 IT, 375 EN | OK | Tre righe di anteprima in tutte e quattro le carte. La carta dopo comincia 12 px sotto, niente spunta o si copre |
| B1274 | 1280, 1301, 1440, 1600, 1601, 1920 IT ed EN; 375 IT | OK | Il nome ha sempre almeno lo spazio che ha a 1280 (tabella sotto). Sensi, lingue e caratteristiche non si toccano. A 375 il nome è intero su due righe |
| B1279 | 375 IT, 375 EN, 1440 IT | OK | «bonus al danno» 116 px in 219, «damage bonus» 112 in 219, a 1440 94 in 221. Il tipo va a capo e ci sta anche il più lungo («Contundente», «Bludgeoning») |
| B1280 | 1440 IT, 375 IT | OK | Totali a due cifre bianchi su blu scuro. Il fallimento critico (14 con 1 naturale) resta rosso chiaro. A 1440 l'elenco è molto basso: F3 |
| B1282 | 375 IT | **DIF bassa** | Margini giusti: titolo a 12 px da sinistra, pulsante a 12 px da destra, in Formulario e in Progetti. Però «Formulario» si spezza: D1 |
| B1282 | 375 EN | OK | Stessi margini. «Formula Book» va a capo fra le due parole |
| B1283 | 1440 IT, 375 IT, 375 EN | OK | «PF non impostati» / «HP not set» una volta sola. Barra 129×36 a 1440, 246×44 a 375. Il clic apre Danno, Cura e Imposta PF col cursore nel campo |
| B1284 | 820 IT, 1440 IT, 375 IT | OK | Carte indisponibili su `rgb(26,26,26)`, contrasto minimo 8,4. Con Posizione del Lupo e della Gru aggiunte ho attivato il Lupo: carta `rgb(45,45,45)` con bordo blu, distintivo «Attiva» bianco su verde, testo leggibile |

### B1274, spazio del nome

`H-guerriero-oggetti-con-modalita-L16`, «Cavaliere della Grande Torre di Mezzanotte». Il nome intero chiede 333 px.

| Larghezza | Nome IT / EN (px) | Sensi |
|---|---|---|
| 1280 | 214 / 209, puntini | 250, puntini |
| 1301 | 235 / 230, puntini | 250, puntini |
| 1440 | 333 / 333, intero | 250, puntini |
| 1600 | 333 / 333, intero | 310, puntini |
| 1601 | 274 / 269, puntini | 311, puntini |
| 1920 | 333 / 333, intero | interi |

Fra 1600 e 1601 il nome perde ancora 59 px e torna coi puntini, perché lì gli spazi si allargano di colpo. Resta sopra il valore di 1280, quindi la ricetta è rispettata.

## DIF

### D1, bassa: «Formulario» si spezza a metà parola (B1282, 375 IT)

- **Passi:** `O3S3-alchimista-bomba-progetti-L5`, 375 px, italiano → Altro → Equipaggiamento → Creazione → Formulario.
- **Si vede:** il titolo è «FORMULARI» e sotto una «O» da sola. Uguale con Q29 e Creazione Alchemica.
- **Misura:** il titolo ha 155 px e ne chiede 157.
- **Origine:** nuova. Togliendo dalla pagina i 12 px laterali aggiunti da B1282, il titolo torna su una riga.
- **Punto probabile:** `src/styles/mobile-character-sheet.css:244`, insieme all'a capo `overflow-wrap: anywhere` ereditato dal titolo.

## Attorno: contorni su altri pulsanti pieni

| Finestra | Dove | Esito |
|---|---|---|
| Riposo e recupero, «Esegui Riposo Lungo» e gli altri quattro pulsanti | 1440 IT, 375 IT | OK |
| Aggiungi bonus, «Aggiungi bonus» (a 1440 anche gli altri sette pulsanti) | 1440 IT, 375 IT | OK |
| Condizioni, «Aggiungi condizione» | 1440 IT | OK |
| Talento di classe, «Seleziona» | 1440 IT, 375 IT | OK |
| Opzioni arma, «Aggiungi» (a 375 anche «Salva senza pagare») | 1440 IT, 375 IT | OK |
| Tavolo del GM, «Passa al successivo» grande | 1440 IT, 375 IT | OK |
| Pacchetto personalizzato, Annulla, Salva, Aggiungi effetto | 1440 IT, 375 IT | OK a 1440; a 375 vedi F1 |
| Tesoro, «Dai le monete» | 1440 IT, 375 IT | OK a 375; a 1440 vedi F2 |

## Fuori lista

- **F1, bassa, c'era già.** Pacchetto personalizzato a 375 IT: nuovo talento, nome, poi Tab fino ad «Aggiungi effetto». Il pulsante a fuoco resta per 26 px su 48 sotto la barra fissa Annulla / Salva, e del contorno si vede solo la parte alta. Due prove su due. La barra fissa (`src/styles/custom-pack-modal.css:50`) è precedente a queste correzioni; manca un margine di scorrimento.
- **F2, bassa.** Quando il Tab porta un pulsante proprio a filo del bordo di un riquadro che scorre, il lato basso del contorno è tagliato. Visto su «Dai le monete» del Tesoro a 1440 IT (due prove su due, 0,1 px di margine) e su una formula a 375 IT (finestra di B1252, blocco 1). Gli altri tre lati si vedono. Dipende dal contorno esterno rimesso con `701507b5d`; prima di `a5172a0eb` era già esterno. In `src/styles/index.css` il margine di scorrimento c'è solo per i riquadri, non per i pulsanti.
- **F3, bassa, non dipende da B1280.** Finestra dei dadi a 1440×900 e 1920×900: Tiri recenti resta alto 32 px, spazi compresi, con 215 px di contenuto. Si vede mezza riga per volta e il titolo è tagliato. A 375 è alto 150. Regola in `src/styles/components.css:3195`.
- **F4, bassa, solo aspetto.** Tesoro: «Dai le monete» e «Dai oggetto» toccano il riquadro o il campo che hanno sopra. Non ho controllato da quando.

Nella riga dell'iniziativa a 1440 un nome molto lungo si riduce a «Crea…» quando ci sono PF, CA e una condizione. Lo annoto soltanto: la ricetta di B1283 riguarda la barra dei PF.

## Errori in console

Uno solo, «Cloud background sync error», e soltanto con la sessione finta: è un limite noto dello strumento. Nessuno scorrimento orizzontale della pagina.

## Non verificato

- B1274 con molte lingue conosciute: la mia variante a sei lingue non ha cambiato la testata (restava «Comune»), quindi non prova nulla. Provati i sensi lunghi della scheda indicata.
- I bersagli da 44 px a telefono non sono stati misurati a tappeto, solo sui comandi delle righe provate.
- Telefono vero e altri browser.
