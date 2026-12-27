# QA E1, nono giro: fix #331, #332 e #333

Base: `origin/lavoro/migliorie-6` a `7fd74b556`, dati rigenerati, server 5181 (GM) e 5182 (giocatore) riavviati sulle stesse porte. Login validi su entrambi. Interfaccia in italiano, pannello browser con finestra emulata a 1440×900 e 375×812. Le prove sono sul 5182; sul 5181 ho controllato login, console e log.

## Esito

**Sette percorsi passano nelle prove fatte; il percorso 2 non passa in un punto:** dopo aver scritto «Tagliente» su una Mazza **il tiro è tagliente, ma la carta resta «contundente»**.

| # | Percorso | 1440 | 375 |
|---|---|---|---|
| 1 | Scudi | OK | OK |
| 2 | Testi delle finestre | **Carta NO**; il resto OK | **Carta NO**; il resto OK |
| 3 | Inventore | OK | OK (etichette «(1)»/«(2)» non viste) |
| 4 | «Copia blocco statistiche» | OK; appunti: vedi sotto | OK; appunti: vedi sotto |
| 5 | Armi specifiche | OK | OK sui nomi (runa aggiunta solo a 1440, vista anche a 375) |
| 6 | Mutaforma: forma | OK | OK |
| 7 | Velocità | OK | OK |
| 8 | Sedia | OK | OK |
| — | Rimaste dall'ottavo: monete insufficienti, stampa, Potenziamento con arma senza rune | — | OK |

## Percorso 2: la carta non segue il tipo di danno scritto a mano

Gravità **media-bassa**.

- **Passi:** Mazza (contundente, senza versatilità) → «Opzioni arma» → «Tipo danno personalizzato» = «Tagliente» → «Salva senza pagare».
- **Atteso** (brief e `fix-qa-e1-8-scudi.md`): carta e tiro taglienti.
- **Osservato:** salvato `slashing`; il titolo del tiro del danno ha l'icona «tagliente»; riaprendo il campo si legge «tagliente». **La carta mostra ancora l'icona e il testo «1d6 contundente»**, anche dopo un ricaricamento (1440 e 375). Anche la stampa sbaglia: la riga del Colpo, letta come testo dalla pagina di stampa aperta a 375, è «Mazza · +4/-1/-6 · 1d6 contundente · Spinta».
- **Dal codice:** `calculateDamageBreakdown` (`damageBreakdown.ts:66`, riga del 2026-01-24) parte da `weapon.damageType` e `strikeData.ts` ne ricava il testo della carta. È il caso scritto nei «Seguiti» di `fix-qa-e1-8-scudi.md` come lettura del codice mai provata nell'app. In `BUG-REGISTRO.md` cercando `customDamageType` e «Tipo danno personalizzato» non trovo niente.

Il resto del percorso passa a 1440 e 375: la tendina «Danno extra» non ha «Malvagio», «Buono», «Negativo», «Positivo»; suggerimento «contundente»; «Compra (0,2 mo)» e «Prezzo 0,2 mo» sul Pugnale, «0,5 mo» sulla Corda. La virgola l'ho vista **solo nei cataloghi**: le finestre delle opzioni che ho aperto non avevano prezzi con decimali, quindi lì non dimostrano niente; sei materiali «(prezzo non indicato)», nessun «(Standard)». A 375, con «Pietra della Rocca (prezzo non indicato)» scelta, la pagina resta 375 e nessun controllo esce dai lati (la tendina tronca con i puntini).

## Dettaglio degli altri percorsi

### 1. Scudi
- **«Scambia» A → B → A** («QA-E1c Sfondi», A = Rinforzo Supremo, B = Moderato): con il valore salvato diverso da quello attuale, A torna a quello attuale (1440: salvato 10, portato a 11, torna 11; 375: salvato 11, portato a 10, torna 10) e anche B conserva il suo danno.
- **«Aggiungi gratis» di uno scudo mai posseduto** (Brocchiere a 1440, Targa dell'Incantatore a 375): monete invariate, una sola voce nuova, imbracciata; lo scudo di prima resta nello zaino con i PF attuali. La prova che distingue è a 1440 (salvato 70, attuale 69 → resta 69); a 375 salvato e attuale dello scudo di prima erano uguali (10). A 1440 la voce nuova ha la sua riga nell'inventario.
- **«Aggiungi gratis» di scudo e armatura posseduti** (1440): nessuna voce in più.
- **×  «Togli»** su scudo e armatura: stesso numero di voci, restano nello zaino, lo scudo con i PF attuali.
- **Slot senza voce nello zaino** (copia importata, scudo a 7 PF, 1440 e 375): «Togli» crea la voce dello scudo con 7 PF e quella dell'armatura.
- **Luce Solida** (fixture `A-guerriero-hardlight-buckler-L6.json` importata come copia): barriera danneggiata (14 a 1440, 9 a 375) → «Scambia» con lo Scudo di Legno (torna ai suoi 7) → riattivazione: la barriera è a 14/24 e poi 9/24. La voce «Hardlight Barrier» c'è solo mentre è attiva e sparisce allo scambio.

### 3. Inventore (innovazione d'armatura)
- **Scheda vecchia vera** («QA8 Inventore nome vecchio», aperta per la prima volta con questo codice, 1440): la scelta salvata col nome diventa la voce (`qa-0`); arma scelta in tendina, +1d6 sulla carta, riga dell'Esplosione Distraente «+2 Colpitore (Superiore) Spada Lunga». A 375 uguale su una copia importata dallo stato grezzo di prima.
- **Due copie** (1440): Spada Corta gratis più una con «Compra». Tendina «Spada Corta (1)» e «(2)»; il +1d6 sta su una sola carta e segue la scelta.
- **Runa sull'arma già scelta** (1440 e 375): la tendina resta sull'arma col nome ricomposto, il +1d6 resta sulla carta, la riga la elenca in italiano.
- **Arma senza rune a 375:** scelta la Spada Corta semplice, il +1d6 passa su quella carta.

### 4. «Copia blocco statistiche»
Clic veri, come prima azione dopo un ricaricamento (1440 e 375). CA 16, PF 28/28, Percezione +5, Tiri salvezza +10/+8/+8: uguali alla scheda. Righe uguali agli oggetti (37 a 1440, 40 a 375), nessun «Bulk 0.1» («L», numeri, «-»).
**Appunti:** compare «Scheda copiata negli appunti!», ma nel pannello `navigator.clipboard.writeText` è **rifiutata** (`NotAllowedError: Write permission denied`) e parte la copia di riserva (`execCommand('copy')`, che risponde `true`). **Il rifiuto è del pannello, non dell'app:** qui il permesso `clipboard-write` risulta `denied`, e un `writeText` di controllo, lanciato da un clic vero senza codice dell'app, riceve lo stesso errore. Non ho letto gli appunti di sistema: **l'arrivo del testo non è verificabile in questo pannello**.

### 5. Armi specifiche
- «Tagliaincantesimi»: carta e titolo delle opzioni col solo nome; stampa con «Tagliaincantesimi». Aggiunta e **comprata** «Corrosivo» (500 mo scalate): carta, titolo, stampa e nome salvato «Corrosivo Tagliaincantesimi», dadi ancora 3d8 (più 1d6).
- «Callooh Callay»: carta e titolo col solo nome (1440 e 375), stampa a 1440.

### 6. Mutaforma: forma (PG di prova, Gnomo, Lupo)
- Finestra «Ibrido» → spunta «Forma ibrida» accesa, «Forma animale» presente e spenta, Velocità 9 m, «Fauci».
- Spunta «Forma animale» → finestra «Animale»; spenta → «Umanoide»; spunta ibrida → «Ibrido»; finestra «Umanoide» → tutte spente.
- Nessun menù della Dedizione nel pannello. Con la spunta accesa, dopo un ricaricamento restano spunta, Velocità e «Animale».
- Regressione (1440): «Svuota» con la forma accesa e Dedizione ripresa → nessuna forma.
- **Schede vecchie** (copie importate dallo stato grezzo del PG di prova, perché nessuna scheda salvata aveva una forma accesa): forma dalla finestra (`currentForm` ibrida) → spunta ibrida; dal vecchio menù (animale) → spunta animale; in conflitto (finestra animale, menù ibrida) → vince il menù. A 1440 tutte e tre; a 375 solo il conflitto.

### 7. Velocità
| Forma | Intestazione (1440) / Profilo (375) | Stampa |
|---|---|---|
| Squalo animale | 0 m, Nuoto 10,5 m | «0 m · Nuoto 10,5 m» (1440 e 375) |
| Squalo ibrido | 4,5 m, Nuoto 7,5 m | «4,5 m · Nuoto 7,5 m» (1440) |
| Pipistrello, animale e ibrido | 3 m, Nuoto 4,5 m, Volo 4,5 m | «3 m …» (1440) |

Le carte dei tipi non hanno «+»; nemmeno la scheda «Trasformazione» (1440). A 1440 pipistrello e squalo scelti dallo slot; a 375 il pipistrello è una copia importata. Il brief diceva «Umano»: ho usato lo Gnomo (7,5 m a terra), su cui 3 e 4,5 m si distinguono.

### 8. Supramarine Chair («Sedia Sopramarina»)
Copia di un PG di prova con stirpe Marinide scelta dalla scheda (base 1,5 m, Nuoto 7,5 m). Indossata: **6 m subito**, spunta già accesa. Spenta: 1,5 m, salvato `off:in-the-chair`, ancora spenta dopo il ricaricamento (e in stampa a 1440); riaccesa: 6 m. A 375, sullo stesso PG (sedia già indossata, spunta riaccesa a 1440): 6 m, spenta 1,5 m, ancora spenta dopo il ricaricamento; i 6 m alla prima indossata li ho visti solo a 1440. Sullo Gnomo (7,5 m, 1440) la sedia indossata non abbassa la Velocità.

## Fuori lista

1. **Bassa:** nel pannello situazionale la riga della sedia, quella che #333 accende di partenza, si intitola **«Chair»** in inglese («Chair · ATTIVO · Velocità Terra 6 m (Sedia Sopramarina)»). Origine dell'etichetta non controllata.

Già nei «Seguiti» del fix e visto anche qui: il punto decimale fuori dalle finestre d'acquisto («Totale: 0.01 mo» nel borsellino). Non ho ricontrollato gli altri seguiti dichiarati (materiali a costo 0, Velocità nella finestra del Mutaforma, «Sacro» ed «Empio» solo visti in tendina).

## Console e server
Console del 5182, solo errori, letta dopo i gruppi di prove a 1440 e a 375: nessun errore. Il pannello però conserva solo i messaggi recenti e spesso ne aveva scartati centinaia o più di mille: copertura parziale. Console del 5181 (pagina iniziale): niente. Log dei due server: nessun errore.

## Dati di prova lasciati (5182)
Nessuna credenziale inserita, niente cancellato dal cloud; sincronizzazione cloud non controllata. I personaggi dell'utente non sono stati aperti.

- **11 PG nuovi, importati come copie:** «QA9 Slot senza voce» (`637259af`), «QA9 Luce Solida» (`2c93a4a6`), «QA9 Forma da finestra» (`074b4817`), «QA9 Forma da menu» (`ccc9165a`), «QA9 Forma in conflitto» (`41616805`), «QA9 Marinide sedia» (`bbb607ad`), «QA9 Gnomo sedia» (`47853f77`), «QA9 Slot senza voce 375» (`d812d294`), «QA9 Inventore vecchio 375» (`b5c42b5a`), «QA9 Pipistrello 375» (`b0bfb619`), «QA9 Conflitto 375» (`29fdcc37`).
- **«QA-E1c Sfondi»** (`00b73e18`): 40 voci (in più Mazza con tipo «tagliente», Brocchiere, Targa dell'Incantatore); «Corrosivo» comprato sulla Tagliaincantesimi; 5482 mo, 8 ma.
- **«QA312 Inventore»**: rimesso com'era per armi e scelta (Spada Lunga e Power Suit, Potenziamento sulla Spada Lunga; le due Spade Corte rimosse). Le monete non sono ripristinate: ora 14 mo e 1 ma, dopo l'acquisto di una Spada Corta.
- **«QA8 Inventore nome vecchio»** (`881a962e`): la scelta è ora salvata come voce (migrata).
- **«QA-E1b Pannello»** (`ffccbd01`): tipo Squalo, forma umanoide, spunte spente.
- Ho tenuto per il giro due chiavi di appoggio nel `localStorage` (`qa9_pre`, `qa9_h`), poi rimosse.

## Non verificato
- Telefono vero; interfaccia inglese; app installata senza rete.
- Gli appunti di sistema dopo «Copia blocco statistiche».
- A 375: «(1)»/«(2)» con due copie identiche; schede vecchie «solo finestra» e «solo menù»; squalo ibrido e pipistrello in stampa; stampa della Callooh Callay; runa comprata su un'arma specifica; regressione «Svuota».
- La stampa come PDF; a 1440 ho letto il testo della pagina di stampa in un riquadro largo 1200 px, a 375 ho aperto la pagina vera (tre pagine intere, nessuno scorrimento laterale).
- Coccodrillo, alce, ratto, tigre, orso, cinghiale: Velocità non provate in forma. «Animal Fleetness» e «Land-delver's Chair» non provati.
- Nessun test lanciato, nessun codice cambiato.
