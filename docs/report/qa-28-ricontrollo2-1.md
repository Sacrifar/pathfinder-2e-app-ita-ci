# QA 28, secondo ricontrollo nel browser, blocco 1: comportamento e pacchetti

- **Commit provato:** `d5d1830b73e614ee21e0a06dbcfcdcd4692041ae`, ramo `claude/ricontrollo2-28-1`.
- **Dove:** app locale (Vite) sulla porta 5191, un solo Chromium senza finestra, nessun login.
- **Larghezze:** 1440×900 e 375×812 (scheda Nuova), italiano e inglese. Profilo nuovo per ogni riga e combinazione.
- Solo report: app, fixture e ricette non sono cambiate.
- **Esito: le 11 righe del blocco passano in tutte le combinazioni indicate.** In B1278 un numero della ricetta vale solo per uno stato di partenza preciso.
- **Attorno alle righe restano 2 DIF** nella barra fissa degli editor: D1 (media) e D2 (bassa). Nessuno dei due nasce dall'ultimo giro di correzioni. Nessuna riga NP.
- Nessun errore in console, nessuno scorrimento orizzontale. Negli scatti controllati nessun pulsante tagliato e, a 375, nessun comando sotto i 44 px.

«Tutte» = 1440 IT, 1440 EN, 375 IT, 375 EN.

## Righe del blocco

| Riga | Combinazioni | Esito | Visto |
|---|---|---|---|
| B1286 | Tutte | OK | Copie semplici prima di quelle con rune. «Usa la tua copia» / «Use owned copy» tiene in uso Corsaletto Resiliente +2 (+6, CA 26), scudo animato 20/20 e Spada Corta +2. Con tutto riposto vince la copia con le rune. Sempre due copie per tipo e 15 mo, anche dopo la ricarica e 8 → 7 → 8. Con la spada runata già in mano si impugna anche la semplice: comportamento già documentato |
| B1275 | Tutte | OK | Guerriero: Classe (6) con Colpo Reattivo e Parare con lo Scudo; Carica e Balzo Improvviso in Offesa e Movimento; Doppio Taglio e Scudata solo in Offesa; Evitare lo Sguardo solo in Tutti; nessun doppione. Al 5° spariscono Scudata e Balzo, Classe (4), e all'8° tornano. Esemplare: Classe (8), otto righe |
| B1278 | 1440 IT, 375 IT, 1440 EN | OK, ricetta imprecisa | Prima: nota nel piano e in stampa, voce barrata in Talenti, non fra i talenti liberi, PF 58. Dopo la correzione, la ricarica e 5 → 4 → 5: PF 63, refuso sparito da piano, Talenti e stampa, Robustezza una volta sola. Per «2 totali» vedi sotto |
| B1277 a | Tutte | OK | L'app propone da sola la copia intera; scelta quella a 10 PF, «Usa la tua copia» la rimette al braccio a 10/20 |
| B1277 b | Tutte | OK | Sola copia riposta a 0 PF: «Aggiungi gratis» / «Add for free», nuova copia 20/20 in uso, vecchia nello zaino, 15 mo. Riaprendo si propone la copia posseduta, senza una terza. «Compra» resta distinto: terza copia e 13 mo |
| B1277 c | Tutte | OK | Sola copia concessa e spenta, scudo e armatura: stesso risultato, monete invariate |
| B1285 | 1440 IT, 375 EN | OK | Colpo Reattivo / Reactive Strike e Fortuna del Gatto / Cat's Luck attivi in piano, Talenti e stampa, senza «non riconosciuto». Il primo è anche fra le azioni |
| B1276 | Tutte | OK | 10/20: «Rotto» / «Broken» sulla carta e nell'elenco («1. Scudo d'Acciaio · 10 PF · Indossato · Rotto»). «Danneggiato» non compare |
| B1252 | 1440 IT, 375 IT | OK | Dopo Invio, col fuoco ancora sopra, bordo rosso dentro il contorno chiaro, distinguibili nei pixel. Conferma si accende; la scelta è una sola per volta |
| B1267 a | 1440 IT, 375 IT, 375 EN | OK | «Nessun oggetto con un Prezzo da vendere» / «No item with a Price left to sell» intero |
| B1267 b | 1440 IT, 375 IT, 375 EN | OK | Invio su «+ Aggiungi» porta il fuoco su «Prezzo di vendita» della spada, col contorno visibile; la freccia cambia il prezzo |
| B1271 | Tutte | OK | Conflitto fra due schede vere: il motivo va a capo per intero (tre righe a 375, due a 1440). Annulla e Salva interi, 44 px a 375. La bozza resta; dopo Annulla si vede la voce aggiornata |
| B1272 | 375 IT, 375 EN | OK scorrendo; con Tab vedi D1 | Arma, armatura, scudo, compagno e bonus: niente sotto la barra a cinque altezze di scorrimento, ultimo comando tutto sopra la barra |
| B1281 | 375 IT, 375 EN | OK | «Browser riti» / «Ritual Browser». Cercando «Palla di Fuoco» non esce nulla, «Resuscitare» / «Resurrect» sì. Dagli incantesimi il titolo resta «Browser incantesimi» / «Spell Browser» |

### B1278: il numero «2 totali» della ricetta

- **Scegliendo il background dal piano**, il talento del background precedente (Studente del Canone, da Accolito) viene tolto. In Talenti resta una riga e «1 totali».
- **Scrivendo solo l'id del background nel salvataggio**, Studente del Canone resta fra i bonus: due righe e «2 totali», come dice la ricetta.
- In tutti e due i casi il numero è uguale alle righe e il refuso non c'è. La ricetta dovrebbe dire quale dei due stati usare.

## Attorno alle righe

| Prova | Combinazioni | Esito | Visto |
|---|---|---|---|
| Altri editor del pacchetto | Tutte | OK | Talenti, lignaggi, speciali, background, incantesimi, stirpi, classi, materiali: motivo del Salva spento nella barra, pulsanti interi, ultimo campo libero a 375 |
| Compagni animali, famigli, eidolon, altri compagni | 1440 IT, 375 IT, 375 EN | OK | Tutti i blocchi aperti: fondo libero, niente fuori a destra, il salvataggio chiude l'editor. Un compagno animale riaperto dopo la ricarica è intatto (Tutte) |
| Refuso nel talento del background | Tutte | OK | «Talento non trovato. Puoi salvare il background, ma non concederà questo talento.», Salva acceso |
| Tab nei moduli | 1440 IT, 375 IT, 375 EN | DIF | D1 |
| Bonus personalizzato senza nome | 375 IT, 375 EN | DIF | D2 |

## DIF, per gravità

### D1. Con Tab il campo attivo finisce dietro la barra fissa (media)

Editor del pacchetto. Ripetuto con profili nuovi in IT ed EN, stesso risultato. Provato su arma e background.

**Riproduzione (375 IT):**

1. Menu → Pacchetto personalizzato → + Arma personalizzata.
2. Dal campo Nome premi Tab fino a «Tratti (separati da virgola)».
3. Scrivi «Agile».

- **Atteso:** il campo col fuoco si vede sopra la barra.
- **Osservato:** il campo sta a 766-812 px e la barra parte da 723. È tutto coperto, e resta coperto anche mentre si scrive: «Agile» entra nel campo ma a schermo non si vede nulla.

| Dove | Campi coperti |
|---|---|
| Arma, 375 IT | Numero di dadi, Tratti, Attivazione al 100%; Tipo di attacco al 99%; Gruppo al 62% |
| Arma, 375 EN | Number of dice e Traits al 100%; Activation al 74%; Attack type al 58% |
| Background, 375 IT | Aggiungi effetto al 100%, anche con Maiusc+Tab; Tratti al 99%; Storia del background all'82% |
| Background, 375 EN | Traits e Add effect al 100%, Add effect anche con Maiusc+Tab; Backstory all'85% |
| 1440 IT | Arma: Aggiungi effetto al 94%. Background: Descrizione italiana al 58% |

- **Da quando:** la barra fissa c'era già, senza margine di scorrimento, in `b10e98d32` e in `origin/main`. A 375 ora è più alta quando porta il motivo (89 px invece di 61), quindi copre di più.
- **Punto probabile:** `src/styles/custom-pack-modal.css:50`. La barra è `position: sticky` e il contenitore che scorre non ha uno `scroll-padding-bottom` pari alla sua altezza, che cambia col motivo.
- **Screenshot:** `FIN-tasto-375it-tratti-scritto`, `TASTO-375it-arma-tab-coperto`, `TASTO-375it-background-tab-coperto`.

### D2. Bonus personalizzato con un effetto e senza nome: Salva spento senza motivo (bassa)

375 IT ed EN, stesso risultato.

**Riproduzione (375 IT):**

1. Stato → Aggiungi bonus → Libreria → Nuovo.
2. Premi «Aggiungi effetto» e lascia vuoto il Nome.

- **Atteso:** il motivo nella barra, come negli altri editor («Il nome è obbligatorio»).
- **Osservato:** la barra dice solo «Annulla Salva», con Salva spento, e nel modulo non c'è alcun avviso. Scritto il nome, Salva si accende.
- Senza effetti il motivo c'è («Aggiungi almeno un effetto.»), ma sta nel modulo e non nella barra.
- **Da quando:** `CustomBuffModal.tsx` è uguale in `3bd8ee8c3`: non nasce dall'ultimo giro.
- **Punto probabile:** `src/components/desktop/CustomBuffModal.tsx:67`. `canSave` richiede anche il nome, l'avviso guarda solo gli effetti.
- **Screenshot:** `FIN-bonus-375it-senza-nome`.

## Fuori lista

Non indagati. `ActionsPanel.tsx` è uguale in `3bd8ee8c3`; per gli altri due non ho confrontato le versioni precedenti.

- Azioni, 1440 IT: il numero di «Classe» ignora il filtro del costo. Con Classe e «1 Azione» si legge «Classe (2)» e le righe sono zero.
- Editor dei compagni, 375 e 1440: nei blocchi delle capacità «Descrizione» e «Descrizione italiana» sono più strette degli altri campi.
- Carta dell'arma, 1440 IT: «ATTACCO» e il valore sono attaccati («ATTACCO+15/+11/+7»).

## Non verificato

- Bonus personalizzato a 1440: la ricetta lo chiede solo a 375.
- Telefono vero con la tastiera a schermo: D1 è provato con Tab in un Chromium largo 375.
- D1 negli editor diversi da arma e background: per armatura, scudo e compagno ho solo la prova col fuoco dato da codice, che dà lo stesso risultato.
