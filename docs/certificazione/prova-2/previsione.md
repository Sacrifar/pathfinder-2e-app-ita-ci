# Prova 2: assegnazione e previsione

Scritto prima di ogni giro del banco e di ogni copione, senza aprire `src/certificazione/`. Metodo: quello congelato (`4e6d4088f`).
Le stime vengono solo dalla descrizione dei tipi e dalle righe del registro. Non si correggono dopo i giri.

## Assegnazione

40 voci (`campione.txt`): **33 al banco** (B 17, S 10, N 4, C 1, O 1), **7 al browser** (W). Vale la colonna «Serve» del registro.

Dubbi, che decide chi rivede. Nessuna voce è stata spostata.

| Bug | Serve | Dubbio |
|---|---|---|
| B295 | W | La riga unisce cinque difetti: tre sono di stato (Zaino, rango degli effetti, Armatura Cromatica) e starebbero al banco. Solo le tab delle modali di classe e `.name-edit-btn` sono da browser; la patch rimette le tab |
| B268 | W | Riga mista: gran parte è impaginazione, ma Tatuaggi Arcani, slug e sigle starebbero al banco. La patch rimette l'impaginazione |
| B588 | B | È un accordo dell'italiano (articolo + sagoma), più vicino a N che ai quattro strati |
| B525, B086 | S | Il difetto è un'etichetta, non una situazione: più vicino a N |
| B126 | B | Il sintomo è sul telefono, ma è un dato assente dalla pagina, non un'impaginazione: il banco può vederlo se monta il telefono |

## Previsione per tipo

| Tipo | Voci | Presi attesi | Perché |
|---|---:|---:|---|
| B | 17 | 6 | Numeri, gradi, oggetti concessi e offerte (B182, B765, B491, B287, B322, B197) sì; etichette, abbreviazioni, testi appiattiti e articoli (B340, B291, B714, B695, B252, B262, B259, B588) quasi tutti no |
| S | 10 | 6 | Le regole delle condizioni (B023, B038, B066, B009, B316, B317) sì; etichetta, spunta concessa solo mostrata e categoria del modificatore (B525, B086, B046, B065) dubbie |
| N | 4 | 2 | I prerequisiti sbagliati (B230, B271 o B275) in parte; B100 no: serve confrontare le rese fra divinità |
| C | 1 | 1 | Il comando delle azioni che non cambia la riga è il caso tipico |
| O | 1 | 0 | La patch tocca una sola fonte di Dedizione (Multitalented): serve proprio quella scelta |
| **Banco** | **33** | **15 (45%)** | |
| W | 7 | 5 | Sovrapposizioni, tab tagliate e lista schiacciata (B359, B163, B295, B368, B268) sì; pallini dei Punti Eroe solo più grandi e testo piccolo a 768 px (B685, B351) dubbi |

### Dopo la revisione (28 dicembre 2026, prima dei giri)

La revisione ha corretto cinque patch (B014, B252, B287, B588, B685). La tabella sopra resta com'era; qui cambiano solo le righe indicate.

| Tipo | Voci | Prima | Dopo la revisione | Perché |
|---|---:|---:|---:|---|
| C | 1 | 1 | 0 | B014 ora riguarda solo la Raffica di Forza innata, che un Ladro o un Bardo umano di solito non ha |
| **Banco** | **33** | **15 (45%)** | **14 (42%)** | B252, B287 e B588 non cambiano la stima del tipo B |
| W | 7 | 5 | 5 | B685 torna ai pulsanti allargati, visibili solo su un Mago con Slot Diviso: era già fra i dubbi, ora è quasi certamente non presa |

Conta il totale del tipo: i nomi fra parentesi spiegano la stima, non sono un impegno voce per voce.
