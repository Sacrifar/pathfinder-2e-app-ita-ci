# QA 36, Blocco B: Pistolero e Investigatore

Unione 36, commit `1b46b8f63`, 2027-01-02. Dev server locale sulla porta 5192, un solo Chromium con profilo usa e getta. Nessun login, nessun Firestore, mai il sito pubblicato. Solo report, nessuna modifica al codice dell'app.

**Esito: 8 OK, 0 KO, 0 NP.** Nessun difetto che blocchi la pubblicazione.

## Metodo

- Ogni ricetta è girata in quattro viste: italiano 1440, inglese 375, inglese 1440, italiano 375.
- I personaggi sono seminati da JSON, lo stato è creato solo dall'interfaccia. Pistolero: base `QLV-13-pistolero-L5` adattata in memoria. Investigatore: `Q19b-investigatore-L9` e `Q19d-investigatore-stratagemmi-L9`.
- In ogni ricetta: console e riapertura della scheda. Scorrimento orizzontale controllato sulle schermate principali di ogni percorso.
- Testi inglesi: scansione di tutte le schede desktop e di tutte le pagine del telefono in italiano, su cinque personaggi (Vagabondo, Triggerbrand, Avanguardia, Spellshot, Investigatore). Nessun residuo.
- I numeri sono i controlli superati nell'ultimo giro valido di ogni coppia di viste (IT 1440 + EN 375, poi EN 1440 + IT 375).

| # | Percorso | Esito | Controlli |
|---|---|---|---|
| 1 | Triggerbrand, archibugio | OK | 26/26 e 26/26, 38/38 e 38/38 |
| 2 | Avanguardia, Cecchino, Ferita Superficiale | OK | 26/26 e 26/26, 28/28 e 28/28, 20/20 e 20/20 |
| 3 | Vagabondo, due balestre identiche, due bombe | OK | 18/18 e 18/18, 26/26 e 26/26, 26/26 e 26/26 |
| 4 | Spellshot e Pistolero | OK | 36/36 e 36/36, 20/20 e 20/20 |
| 5 | Fabbricante di Munizioni | OK | 58/58 e 58/58 |
| 6 | Investigatore: metodologie, piano, Colpo Palatino | OK | 34/34 e 36/36, 15/15 e 15/15, 12/12 e 12/12, 16/16 e 16/16 |
| 7 | Seguire una Pista con due domande lunghe | OK | 36/36 e 36/36 |
| 8 | Stratagemma, dadi, prova mentale, scadenze | OK | 24/24 e 24/24, 24/24 e 24/24, 34/34 e 34/34 |

## Percorsi

Attesi presi da `difetti-pistolero-codex.md`, `difetti-investigatore-codex.md`, `unione-36-codex.md` e dai test citati in quei report.

### 1. Via del Triggerbrand e archibugio: OK

- **Passi.** Due copie della stessa arma, una +1 poderosa. Cambio di modalità, riapertura, stampa. Poi archibugio con For +0 e +2, pulsante di supporto, Mira del Cecchino.
- **Atteso e osservato.** Attacco +16/+11/+6 invariato fra le modalità. In mischia Accurata e Versatile, 2d6+3; a distanza 2d4 più 1d4 di precisione. L'altra copia non cambia. Archibugio con For +0: +14, +16 con il supporto, conservato alla riapertura. For +2: +16 senza pulsante. Mira: +18, consumata dal tiro.

### 2. Avanguardia, Cecchino e Ferita Superficiale: OK

- **Passi.** Avanguardia con pistola e Gauntlet Bow: le due CA alternative, scudo alzato, fine turno, riapertura. Cecchino al 9° e al 15°. Al 12° Ferita Superficiale con fallimento, fallimento critico e successo.
- **Atteso e osservato.** I bonus alla CA non si sommano fra loro né con lo scudo e finiscono con il turno. Colpo Vitale +1d6 e sanguinamento 2d6 al 9°, 3d6 al 15°. Fallimento: solo 1d6+3, senza il danno dell'arma. Fallimento critico: la Ferita non è offerta. Successo: danno normale.

### 3. Vagabondo: OK

- **Passi.** Pistola e balestra con la precisione esclusa prima su una e poi sull'altra. Due balestre identiche, ricarica di una sola, primo tiro con l'altra. Due bombe diverse.
- **Atteso e osservato.** Il bonus della ricarica resta sulla copia giusta (A +1 poderosa 2d6+2, B 1d6+2) anche tirando prima con l'altra. Il titolo del tiro nomina la bomba scelta. Il pulsante persistente segue il tipo: 1d6, 2d6 e 3d6, acido o fuoco.

### 4. Spellshot e Pistolero: OK

- **Passi.** Spellshot al 6°: dal piano Arcano Base al 4° e Colpo Fulminante al 6°, poi un elemento per ogni fonte. Cambio di via in Cecchino e ritorno. Pistolero: Inganno, poi Intimidazione.
- **Atteso e osservato.** I talenti del Mago sono disponibili senza dedizione. Quattro elementi per fonte, uno attivo per volta. Con un'altra via il talento resta nel piano con «dedizione mancante», come vuole la regola del builder. L'abilità del Pistolero si sostituisce e sopravvive alla riapertura.
- Limite già noto e non segnalato: Spellshot in `offertaVersi.ts`.

### 5. Fabbricante di Munizioni: OK

- **Passi.** Quattro formule dal piano al 7°, formulario, preparativi fino al limite, riapertura, riposo lungo, livelli 6, 1 e 7.
- **Atteso e osservato.** Nessuna formula riproposta due volte. Polvere Nera automatica nel formulario. Un lotto di polvere vale 4 dosi e un posto, una bomba un posto. Limite 8 al 7°, 7 al 6°, 5 al 1°. Al limite i pulsanti si spengono. Il riposo azzera le scorte e conserva le risposte. Le quattro risposte restano salvate al 1° e tornano al 7°. Pulsanti leggibili e dentro lo schermo a 375 px.

### 6. Investigatore, piano e Panoramica: OK

- **Metodologie.** Scienze Alchemiche: fiale pari a Int, selettori, Tintura Rapida che spende una fiala, scadenza scritta. Medicina Forense: +9 PF al 9° e immunità di 1 ora. Nessun pulsante fuori schermo. Le formule scelte si ritrovano tornando a Scienze Alchemiche. Tornando alla metodologia iniziale nessun talento è perso.
- **Atletica al 3°.** Lottatore Titanico non è offerto nel posto normale. Con un posto Custom di abilità al 3° è scegliibile, anche nel posto normale: è il comportamento descritto nel report al punto I4.
- **Acquisto Inverosimile al 16°.** Bloccato senza Acquisto Profetico, scegliibile con esso, nessun avviso dopo la riapertura.
- **Colpo Palatino con spada da lato +1 poderosa.** Scheda e stampa restano a 2d6+2 prima e dopo la spunta. Nel tiro il danno passa a 2d6+4d6+2 solo se la spunta è scelta.

### 7. Seguire una Pista: OK

- **Passi.** Due domande di oltre cento caratteri, scelta della prima, bonus acceso, riapertura, passaggio alla seconda, chiusura di entrambe, riapertura.
- **Atteso e osservato.** Le due domande si leggono per intero. Nel pannello situazionale compare solo quella attiva. Domanda e bonus si conservano alla riapertura. Chiusa l'ultima domanda il bonus si spegne. Nessuno scorrimento orizzontale.

### 8. Stratagemma e finestra dei dadi: OK

- **Atteso aggiornato.** La riga «Da ricontrollare» parla ancora del d20 salvato che entra nel tiro. Il «Primo ritocco» l'ha ritirato, quindi ho verificato il comportamento attuale: promemoria da usare a mano.
- **d20 annotato.** Bersaglio e 17 si conservano alla riapertura, con l'indicazione di uso manuale. I tiri dell'app non lo consumano. Scade a inizio turno.
- **Arco corto.** Colpo Strategico aggiunge 3d6 al primo Colpo. Dopo un mancato, con Attacco 2, il danno torna a 1d6+2. Condizioni leggibili per Debolezze Note, Stratagemma di Abilità e Colpo Palatino.
- **Prova mentale.** Arcano passa da +18 a +19, poi la spunta si consuma. Acrobazia non la riceve. Scade a inizio turno.
- **Stratagemma Certo.** La spunta compare dopo il fallimento e dà ½ 3d6 senza il danno dell'arma. Lasciata armata, si spegne con inizio turno, fine incontro e riposo. Riarmando solo Int e Colpo Strategico, senza CA, il danno è 1d6+3d6+2. Nel report si legge +4: lì cambia il personaggio, non la regola.

## Non coperto

- **PDF.** Ho confrontato la vista di stampa (`/print`), non un file PDF salvato.
- **Dado fisico.** La finestra dei dadi non ha un campo per il dado fisico dell'attacco. Ho provato l'inserimento a mano del d20 in Panoramica e il pulsante «Tira d20».
- **Promemoria del d20.** Scadenza provata solo a inizio turno, non a fine incontro né al riposo.

## Osservazioni fuori lista, non indagate

- Con Colpo Fulminante il titolo del pulsante Danno scrive «1d6+1d6 perforante + 1 freddo»: il dado elementale non ha il proprio tipo, che si legge nella spunta. Non ho verificato l'etichetta del tiro effettuato né se il caso preceda l'unione 36. Gravità bassa. File da guardare: `src/components/common/GlobalDiceDisplay.tsx`, `src/utils/optionalRollStore.ts`.
- La riga 8 di «Da ricontrollare» in `difetti-investigatore-codex.md` descrive ancora la sostituzione automatica del d20, poi ritirata.

## Falsi allarmi degli script

Tutti chiariti e ripetuti con esito verde: righe del telefono contate per posizione anziché per livello, salvataggio locale letto prima del ritardo, 1 e 20 naturali ritirati dopo che la spunta era già consumata, nome e condizione del bonus cercati nella riga mentre sul telefono stanno nella didascalia sopra.
