# QA 28, ricontrollo nel browser, blocco 1: comportamento

- **Commit provato:** `b10e98d32037d48dd8484a0077f01f0faaaa5012`, ramo `claude/ricontrollo-28-1`.
- **Dove:** app locale (Vite) sulla porta 5191, un solo Chromium senza finestra, nessun login.
- **Larghezze:** 1440×900 e 375×812 (scheda Nuova), italiano e inglese.
- Solo report: app, fixture e ricette non sono cambiate.
- **Esito: tutti i difetti del primo giro elencati qui sono spariti a schermo.** Restano 2 DIF nella barra fissa degli editor: D1 (bassa) è nuovo, D2 (cosmetica) è un residuo di B1147. Nessuna riga NP.
- Console pulita e nessuno scorrimento orizzontale in tutte le prove.
- Colore e forma del contorno di fuoco non sono stati valutati, come da brief.

«Tutte» = 1440 IT, 1440 EN, 375 IT, 375 EN. Le altre righe seguono le combinazioni della ricetta.

## Righe DIF del primo giro

| Riga | Combinazioni | Esito | Visto |
|---|---|---|---|
| L4 | Tutte | OK | Una mano: +12/+7/+2, 1d6+3, furtivo 2d6. Due mani: 1d10+3 senza furtivo. «Cancella tutti» intero (46 px); a 375 tiri rapidi 100×44 |
| L12 | 1440 IT, 375 IT | OK | Con Stratega «1» rosso sull'icona a 1440 e «8 / 9» a 375. Dopo Applica sparisce, «9 / 9». Des 19, Classe 1/1 |
| L18 | Tutte | OK | +8, 3d4, spunta 1d6. «Tiro del danno: Combustione (+1d6 Attacco Furtivo (incantesimo))», EN «(+1d6 Sneak Attack (spell))». Al 3° la spunta non c'è e il talento resta nel piano |
| L26 | Tutte | OK | Senza extra i tre pulsanti del danno sono spenti e senza suggerimento. Con 3 fuoco 3 e 6, con l'Inno 4 e 8. Tolto l'extra, di nuovo spenti |
| L28 | Tutte | OK | Inganno +7. «Successo:» e «Fallimento:» colorati e in grassetto; intestazioni alte 57 px a 375; il testo arriva in fondo |
| P1 | Tutte | OK | Il talento è offerto al 4°. Paura, Invisibilità ed Eroismo: Grado 1, 2 e 3, «Occulto», 1/1, anche dopo la ricarica. A 375 EN la scheda «Dedications» è intera |
| P2 | 1440 IT, 375 EN | OK | Il Superiore è offerto al 12°. Prima «Fai prima la scelta nel talento o nella capacità.», dopo Guarire sparisce. Collera Divina (4) e Respiro di Vita (5) «Divino», 1/1 |
| P3 | 1440 IT, 375 IT | OK | Da Paura a Guarire: una sola riga, Guarire, Grado 1, Divino, 1/1 |
| P6 | Tutte | OK | Duro a Morire resta dopo la ricarica, nessun doppione. Tolto Poliedrico spariscono solo lui e la Dedizione del Mago che portava |
| P18 | 1440 IT, 375 IT | OK | Dal 4° «Già selezionato» e nessun Rimuovi. Dal 2° Rimuovi svuota solo il 2°. «Regole» a 375 ora 76×44 |
| P24 | Tutte | OK | «1d6 danni persistenti da sanguinamento» / «1d6 persistent bleed damage» nel dettaglio e nella finestra del Druido, subito e dopo la ricarica |
| M23 | Tutte | Corretto, con D1 | La bozza resta. L'avviso di conflitto si vede nella barra senza scorrere, Salva è spento. Alla fine Uno, Tre e Due ci sono tutti, anche dopo la ricarica. Con quell'avviso i pulsanti sono tagliati: D1 |
| M26 | Tutte | OK | «Robustezza» e «Toughness»: 138 → 148 PF; scheda, piano e stampa concordano. Refuso: avviso nella lingua giusta e Salva acceso, PF 138. Accolito in stampa: «Studente del Canone» |
| M27 | Tutte | OK | Ricordare Conoscenze presente per «A $& {B}», Medicina e Religione, col nome esatto nel testo |
| B8 | Tutte | OK | 0/2 → 1/2 → 0/2, lucchetto, stella, nessuna ✕, pulsante Lancia presente. A 1440 la durata è ancora accorciata nella cella, ma il testo intero è nel suggerimento |
| B26 | 1440 IT, 1440 EN | OK | Il campo prende il fuoco. Freccia giù e Tab arrivano alle voci, Invio aggiunge. Il primo Esc chiude solo la ricerca e torna su «+ Aggiungi», il secondo chiude il libro |

## Azioni mostrate

Confronto fra elenco in scheda ed elenco in stampa, salendo e scendendo di livello. In tutte le prove i due elenchi coincidono e nessuna voce è doppia.

| Prova | Combinazioni | Esito | Visto |
|---|---|---|---|
| Ladro 9 e 19 | Tutte | OK | Colpo Debilitante dal 9°, anche Colpo Magistrale al 19°; scendendo spariscono |
| Taumaturgo con Incensiere | Tutte | OK | Scheda e stampa uguali a ogni livello provato |
| Esemplare di classe | Tutte | OK | Al 10° le trascendenze delle icone scelte, una volta sola |
| Esemplare con Dedizione + Second Ikon | Tutte | OK | Solo Dedizione: Schiantarsi Contro di Me. Al 12° anche Oscillazione Selvaggia, assente all'11°. Cambiata la prima icona, cambia solo la sua azione |
| Stessa icona nei due posti | Tutte | OK | La seconda diventa «Scelta richiesta», con «Salvato: Mani del Selvaggio, già scelto come prima benedizione». Azione presente una volta |
| Mago, famiglio migliorato | Tutte | OK | Scaricare Famiglio a 1, 9 e 10 |
| Convocatore, Summoner's Precaution | Tutte | OK | Recidere il Condotto al 6°, assente al 2°, torna risalendo |
| Investigatore d'archetipo | Tutte | OK | Seguire una Pista e Mettere sulla Pista a 2 e 10, assenti all'1 |

## Altri controlli

| Prova | Combinazioni | Esito | Visto |
|---|---|---|---|
| Due scudi uguali, uno danneggiato | Tutte | OK | L'elenco distingue «1. Scudo d'Acciaio · 10 PF · Rotto» e «2. … · 20 PF» e propone quello integro. Scelto il danneggiato: 10/20, anche dopo la ricarica |
| Pugnale +1 poderoso | Tutte | OK | «Attacco: Pugnale Poderoso +1», «Tiro del danno: Pugnale Poderoso +1»; EN «+1 Striking Dagger». Uguale alla carta |
| Bomba senza danni | Tutte | OK | Vedi L26: pulsanti spenti, nessuna formula vuota |
| «Robustezza» su scheda già salvata | Tutte | OK | Scheda col testo «Robustezza» e 138 PF: alla riapertura 148 in scheda e in stampa, talento «Robustezza» / «Toughness». Seconda ricarica uguale |
| Editor del pacchetto, compagni compresi | Tutte | 1440 OK; 375 D1 e D2 | Il motivo del Salva spento è visibile in ogni editor, in cima e in fondo al modulo: talenti, lignaggi, speciali, background, incantesimi, quattro tipi di compagni, stirpi, classi, materiali, arma, armatura, scudo |

## DIF, per gravità

Tutti e due ripetuti con un profilo nuovo, con lo stesso risultato.

### D1. Con un motivo lungo «Annulla» e «Salva» si schiacciano e il testo è tagliato (bassa)

Editor del pacchetto. A 375 in IT ed EN con tutti i motivi lunghi provati; a 1440 in IT ed EN solo con l'avviso di conflitto.

**Riproduzione breve (375 IT):**

1. Menu → Pacchetto personalizzato → Background → Nuovo.
2. Nome «Prova», Abilità addestrate «Foo».
3. Guarda la barra in fondo.

- **Atteso:** «Annulla» e «Salva» interi accanto al motivo.
- **Osservato:** la fine delle due parole è tagliata («Annull», «Salv»).

| Motivo | Dove | Annulla / Cancel | Salva / Save |
|---|---|---|---|
| Abilità non riconosciuta | 375 IT | 58×44, il testo chiede 76 | 48×44, il testo chiede 61 |
| Capacità senza nome (compagno) | 375 EN | 58×44 su 72 | 47×44 su 57 |
| Volume non valido (arma, scudo) | 375 IT | 61×44 su 76 | 51×44 su 61 |
| Conflitto con un'altra scheda (M23) | 375 IT | 44×102 | 44×102 |
| Conflitto con un'altra scheda (M23) | 1440 IT | 64×41 | 53×41 |

- **Punto probabile:** `src/styles/custom-pack-modal.css:33` e `:44`. `.cpm-editor-actions` è una riga flessibile e i pulsanti possono restringersi, mentre `button` ha `overflow: hidden` (`src/styles/index.css:241`).
- **Screenshot:** `MOTIVI-375it-abilita`, `MOTIVI-375en-capacita`, `M23-375en-conflitto`, `M23-1440it-conflitto`.

### D2. Editor di arma, armatura e scudo a 375: il modulo scorre sotto la barra (cosmetica)

Residuo di B1147: gli altri editor sono a posto. 375 IT ed EN.

1. Menu → Pacchetto personalizzato → Scudo.
2. Guarda sotto la barra con Annulla e Salva.

- **Atteso:** la barra tocca il fondo della finestra, come negli altri editor.
- **Osservato:** la barra sta fra 683 e 744 px su 812. Nei 68 px sotto si vede scorrere il modulo («Pen. Velocità»).
- **Punto probabile:** la regola in `src/styles/mobile-character-sheet.css:389` vale solo con la classe `cpm-editing`, che `src/components/desktop/CustomGearModal.tsx:156` non mette.
- **Screenshot:** `EDITOR-375it-scudo-cima`, `MOTIVI-375it-scudo-volume`.

## Fuori lista

Visti di passaggio, non indagati a fondo.

- **Azioni, filtro «Classe (0)»** anche quando l'elenco contiene azioni dei privilegi di classe (Colpo Debilitante, Agire Insieme): il conteggio considera solo i talenti di classe (`ActionsPanel.tsx:58`).
- **Scudo rotto, due parole:** «Rotto» nell'elenco delle copie (`shield.broken`), «Danneggiato» sulla carta (`ui.broken`, `DefensePanel.tsx:723`). Il glossario usa Rotto.
- **Scelta dello scudo:** sotto «Scudo da imbracciare» il pulsante per usare la copia posseduta è «Aggiungi gratis». «Compra» ignora la scelta e ne compra un'altra (50 → 48 mo, tre scudi). È voluto nel codice, ma l'etichetta può confondere.
- **Background con un refuso:** l'avviso dice che il talento non sarà concesso, ma piano e stampa mostrano «Zzz Robustezzza» come Talento libero normale, senza segno di inattivo.
- **Ricordare Conoscenze per Medicina:** testo generico «varia in base alla rarità / argomenti legati a questa abilità».
- **375, opzioni dell'arma:** la tendina del bonus ai danni è tagliata («bonus al d…»).
- **375, Tiri recenti:** il totale di un 20 naturale è rosso scuro su fondo scuro, poco leggibile.

## Non verificato

- Telefono vero e altri browser: 375 è emulato in Chromium.
- Stampa su carta o PDF: guardata la pagina di stampa a schermo.
- La scheda «già salvata» di M26 è ricostruita riscrivendo in memoria testo e PF come li lasciava la versione vecchia; non viene da un salvataggio originale.
- D1: provati i motivi in tabella, non ogni messaggio possibile di ogni editor.
