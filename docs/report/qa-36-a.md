# QA dell'unione 36 · Blocco A

**Esito: 8 percorsi OK, 0 KO, 0 NP.** Nessun errore grave o medio, nessuna perdita di dati. Alcune righe secondarie non sono state provate: vedi «Non verificato».

- Commit provato: `1b46b8f63`. Ramo `claude/wizardly-antonelli-31e997`. Nessuna modifica al codice dell'app.
- Dev server sulla porta 5191, dati rigenerati con `npm run generate:pf2e-data`. Un solo Chromium per volta, profilo usa e getta.
- Ogni percorso a 1440 × 900 e a 375 px, scheda in italiano. Nessun login, nessun Firestore, mai il sito pubblicato.
- Ogni percorso confronta valori letti dalla scheda con l'atteso del report d'origine: 201 confronti per larghezza, tutti verdi nell'ultimo giro.
- In ogni percorso: console pulita (eccezione del percorso 4 spiegata sotto) e nessuno scorrimento orizzontale a 375 px nelle schermate misurate. La ricarica della pagina non ha perso nulla dove è stata provata (percorsi 1, 2, 3, 5, 6, 7, 8).

| # | Percorso | 1440 | 375 | Confronti per larghezza |
|---|---|---|---|---|
| 1 | Finestra dello Spadaccino e Finalizzatore | OK | OK | 40 |
| 2 | Stylish Tricks e posto extra personalizzato | OK | OK | 19 |
| 3 | Egida del Guardiano e difesa | OK | OK | 56 |
| 4 | Nome al tavolo | OK | OK | 22 |
| 5 | Compagno senza carta | OK | OK | 15 |
| 6 | Bevitore di Incantesimi (DA2) | OK | OK | 21 |
| 7 | Righe DA1 | OK | OK | 16 |
| 8 | Posti personalizzati dei talenti | OK | OK | 12 |

## 1. Spadaccino e Finalizzatore — OK

Atteso da `difetti-rodomonte-codex.md`. Fixture `Q19c-spadaccino-finalizzatori-L16`; `Q60-guerriero-spadaccino-estro-L12` per la Dedizione.

| Passi | Atteso | Osservato |
|---|---|---|
| Spada da Lato senza Panache | Resta il +5 fisso, niente dadi né sanguinamento | 1d6+6 +5, nessuna opzione da Finalizzatore |
| Finestra di classe, linguetta Panache: guadagnarlo, ricaricare, «Usa un Finalizzatore» | Compaiono dadi e sanguinamento, poi spariscono | +5d6 −5 Colpo Preciso, sanguinamento 5d6 (×2 e ×3); uguale dopo la ricarica; dopo l'uso la carta torna quella di prima |
| Impugnare il Dardo con Lama Volante, 1° e 2° incremento | Colpo Preciso solo nel primo | 1°: +5 e +5d6; 2°: nessuno dei due e −2 di gittata |
| Stile Briccone, Panoramica e griglia, IT e EN | Nomi nella lingua scelta | Briccone/Rascal; nessun nome dell'altra lingua |
| Parata Stravagante: mano libera, Dardo in mano, Manosinistra (tratto Parata), inizio turno | +2, +1, +2, finisce | +2, +1, +2, +0 |
| Danza del Duellante: inizio turno, ricarica, fine incontro | Resta, resta, finisce | +2, +2, +0 |
| 19° livello senza Panache, fallimento di Risposta Opportuna | 6d6 | «6d6 Finalizzatore Preciso (solo se: Risposta Opportuna, Il tiro per colpire fallisce)» |
| Finalizzatore Doppio | −2 una volta sull'arma non agile | −2 sulla Spada da Lato, niente sulla Manosinistra |
| Guerriero azarketi con Dedizione, L7 (senza talento della Velocità) | Terra/nuoto 20/30, con Panache 25/35 | 20/30 e 25/35 ft |
| Lo stesso a L12 con Swashbuckler's Speed | 25/35, con Panache 30/40 | 25/35 e 30/40 ft, uguale dopo la ricarica |
| Precisione Finale, L12 | Il +1 è sostituito da 1d6, solo con Panache | «+1d6 −1 Colpo Preciso» solo con Panache |

La stirpe azarketi, la Spada da Lato e la Manosinistra sono state messe nel JSON prima di caricarlo; tutto il resto viene dalla UI.

## 2. Stylish Tricks — OK

Atteso da B1970, B1982, B1983, B1989. Fixture `Q19c-spadaccino-finalizzatori-L16`, stile Arguzia e Atletica addestrata.

- Posti di abilità del 3°, 7° e 15°: niente Lottatore Titanico, sì Caduta Felina e Impressione di Gruppo. Al 2° e nel posto generico del 3° Lottatore Titanico c'è.
- Garanzia presa al 3°: la scelta offre solo Acrobazia e Diplomazia; Diplomazia resta dopo la ricarica.
- Posto extra personalizzato al 7°: toglie il vincolo al posto normale e a sé stesso, non al 3° né al 15°.
- Lottatore Titanico preso così resta dopo la ricarica e dopo aver tolto il posto extra; da lì in poi l'elenco del 7° è di nuovo vincolato.

## 3. Egida del Guardiano e difesa — OK

Atteso da `difetti-guardiano-codex.md`. Fixture `QLV-07-guardiano-L19` e `QLV-01-guardiano-L4`.

| Passi | Atteso | Osservato |
|---|---|---|
| Egida al 19° | Resistenza 10, Intercettare con le distanze, testo in italiano | 10 Resistenza Fisica; 3 m, 4,5 m e Avanzare dal nemico provocato; con Intercettatore Energetico anche i danni da energia |
| Riflessi con Armatura Completa | Maestria +3 e successo → successo critico | Base +27, spunta «+3 · successo → successo critico» |
| Baluardo Possente | Il totale con Maestria resta lo stesso | +27, una sola spunta di Maestria |
| Spezzare l'Armatura a metà PF (156 su 312), ricarica, riparazione | Rotta, Velocità 7,5 m, Baluardo −1, poi tutto torna | CA 43→40, Velocità 6→7,5 m, Riflessi +27→+26, Maestria +3→+4, pulsante 16d6; uguale dopo la ricarica; riparata torna ai valori iniziali |
| Sopra metà PF | Comando spento | Spento |
| Scudo in Difesa | Alzare +2 CA, abbassare | +2 e 0 |
| Salvezza dello Scudo, L10, a scudo alzato | 20→1 PF, scudo abbassato, una volta al giorno | 1 PF e abbassato, resta dopo la ricarica; riparato e rialzato il comando è «usata fino ai preparativi giornalieri» |
| Scudo salvato, riparato a 16, riposto, ricarica, ripreso | Comandi spariti da riposto; al ritorno stessi PF e Salvezza ancora usata | Come atteso: 16/20, una sola copia, comando «usata» |
| Alzare l'Impugnatura con lo Spadone | +1 CA fino a inizio turno | +1, poi 0 |
| Blocco di Riposizionamento su Atletica | Scudo di livello 0, 4 e 10: niente, +1, +2 | Niente, +1, +2, legati a «Azione: Riposizionare» |
| Coraggio Corazzato dalla libreria, L10 | PF temporanei pari al livello, Spaventato −1 | 10 PF, Spaventato 2→1, uguale dopo la ricarica |
| Osso Duro dalla libreria | Metà dei PF massimi, solo a metà PF o meno | Spento a PF pieni; 79 su 158 |
| Requisiti nel selettore dei talenti | Leggibili | «Prerequisiti: Parare con lo Scudo» e innesco in italiano, senza tagli |

## 4. Nome al tavolo — OK

Atteso dalle tre righe «Da ricontrollare nel browser» di `nome-tavolo-codex.md`. Sessione finta di `scripts/qa/sessione-finta.mjs` caricata nel dev server della 5191, rete esterna chiusa.

- **Dono (B2004).** Giocatori: Seelah #1, Seelah #2, Giocatore #1, Giocatore #2. «Dai oggetto: Seelah #2» mostra Seelah #2, Giocatore #1 e Giocatore #2, interi, con la sola Seelah #2 spuntata.
- **Tesoro (B2005).** Caselle delle monete e tendina dell'oggetto uguali: Giocatore #2, Kyra #1, Kyra #2 (Anna); in inglese Player #2.
- **Tavolo (B2004).** Membro vecchio senza nome: «Giocatore», totale 0, nell'iniziativa del GM e della scheda di Kyra, anche sul telefono. Registro: «Giocatore · Percezione = 17».
- Nessun indirizzo e-mail in nessuna di queste pagine.

Il tiro del membro era già nello scenario finto: il passaggio attraverso Firestore non è provato. L'unico errore in console («Cloud background sync error … reading 'map'», `AuthContext.tsx`) viene dalla sessione finta, che restituisce un risultato di sincronizzazione senza `rejectedIds`.

## 5. Compagno senza carta — OK

Né `difetti-anteriori-codex.md` né `unione-36-codex.md` hanno un caso con questo nome. Ho provato **B1942** (`difetti-156-codex.md`), l'unico che parla di «senza carta»; atteso da `featOffers.companion.test.ts`. Fixture `QLV-08-ranger-L7` portata al 14°, nessun compagno creato.

- Senza fonte, Richiamo del Compagno al 6° non si può prendere.
- Con Dedizione del Cuore Selvaggio (2°) e Compagno Cacciatore di Demoni (4°) si prendono Richiamo del Compagno al 6° e Fianco a Fianco (Ranger) al 12°, senza nessuna carta. Tutto resta dopo la ricarica.
- Con la sola Dedizione del Cavaliere dell'Apocalisse al 12° si prende Fianco a Fianco al 14°, che resta dopo la ricarica; senza la Dedizione non si prende.

## 6. Bevitore di Incantesimi — OK

Fixture `DA2-furiasangue-L8`, le due righe DA2.

- Raccogliere il Sangue porta Risucchiato da 1 a 0. Nel repertorio c'è una sola riga «Crisi Mistica» col lucchetto e la scelta resta dopo la ricarica. Il lancio spende lo slot di 3° (0/1) e riporta Risucchiato a 1. Svuotando la scelta la magia esce e lo slot resta speso.
- Evoca Animale apre la stessa finestra dalla riga e da Compagni: Grado 3, 166 creature, livello massimo 2. Togliendo la scelta spariscono pulsante e linguetta Compagni.

## 7. Righe DA1 — OK

Fixture `DA1-conrasu-emissario-L13`.

- Falcione: +17/+12/+7 e 1d8+2 al 13°, +14/+9/+4 al 12°, di nuovo +17 tornando al 13°.
- Protezione dall'Energia, Fuoco, grado 3: resistenza Fuoco 7, resta dopo la ricarica; dopo Inizio turno tornano «nessuna» le scelte e la resistenza.
- Pip: Radioso al terzo posto, resistenze malvagio 6 e vuoto 6, Luminoso bloccato e non aggiungibile; salvato dopo la ricarica.

## 8. Posti personalizzati — OK

Fixture `QLV-16-spadaccino-L5`. Aggiunti quattro posti: generico 3°, classe 4°, stirpe 1°, abilità 2°. Scelti Robustezza (PF 68→73), Brocchiere Elegante, Abilità Naturale e Caduta Felina. Restano dopo la ricarica e dopo il livello 5→3→5. Tolto il primo posto, sparisce solo Robustezza (PF di nuovo 68) e gli altri tre restano.

## Anomalie fuori lista

Viste una volta, non indagate. Tutte basse: nessuna blocca.

- **Due nomi per la stessa capacità:** la finestra dello Spadaccino scrive «Trucchi Stilosi» (`SwashbucklerModal.tsx:255`), il Piano «Trucchi Eleganti» (`classFeatureNamesIt.ts:725`).
- **Titolo sbagliato nella libreria degli effetti:** in Coraggio Corazzato e Osso Duro il titolo «Testo originale (inglese)» sta sopra un testo in italiano.
- **Destinatari del dono a 375 px:** il nome «Seelah #2» tocca la casella di «Giocatore #1». Si legge tutto, manca lo spazio fra le due.
- **Salvezza dello Scudo:** va premuta al posto di togliere i PF. Chi segna prima i danni con −1/−5 vede lo scudo abbassarsi appena si rompe (10 PF su 20) e il comando spegnersi. È coerente col report di B1958, ma l'etichetta non lo dice.
- **Strumento di QA:** nella sessione finta manca `rejectedIds` nel risultato di `syncCharactersThrottled` (vedi percorso 4).

## Non verificato

- Percorso 1: Crudeltà Sgargiante (B1988), Grazia Letale, stile Ginnasta, Finalizzatore Combinato e Finalizzatore Letale; B1984 provato sullo Spadaccino e non sulle classi con Dedizione.
- Percorso 3: Egida in inglese, Salvezza dello Scudo per il Guerriero con Bastion, seconda copia dello scudo, ripristino coi preparativi giornalieri, spunta di Maestria dentro il tiro di Riflessi.
- Percorso 4: consegna vera di un oggetto o di monete, Firestore e regole.
- Tutte le prove nel solo Chromium, con larghezza e tocco del telefono simulati.
