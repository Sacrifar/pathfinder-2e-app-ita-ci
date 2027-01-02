# QA nel browser delle unioni 30-36, Blocco C

Barbaro, Mago, Ranger, Stregone ed effetti. Base: commit `1b46b8f63`. Ramo: `claude/elated-mccarthy-bad99c`.

- Server di sviluppo sulla porta 5193, dati di gioco rigenerati prima del giro, un solo Chromium con profilo usa e getta.
- Larghezze: 1440 e 375 px. Italiano ovunque; inglese solo dove indicato.
- Nessun login, nessun salvataggio nel cloud, nessuna modifica al codice dell'app.
- Personaggi caricati dalle fixture di `scripts/qa/fixtures/`; ogni scelta successiva è fatta dalla UI.

## Esito

**8 OK, 0 KO, 0 NP.**

| # | Percorso | 1440 | 375 | Inglese |
|---|---|---|---|---|
| P1 | Brutalità Ferina del Barbaro (156b, riga 1) | OK | OK | pannello, colpi e stampa a 1440 |
| P2 | Tesi del famiglio e posto extra M12 (156b, riga 2) | OK | OK | nome della risorsa a 1440 |
| P3 | Linea di sangue elementale e Avatar (156b, riga 3) | OK | OK | tiro di danno a 1440 |
| P4 | Finale Furioso all'11° | OK | OK | no |
| P5 | Istinto della Superstizione all'11° | OK | OK | no |
| P6 | Magia Bellica, Mentalismo, Teoria Unificata, Tecnologie Magiche | OK | OK | no |
| P7 | Preda Prescelta del Ranger | OK | OK | no |
| P8 | Mutageno Sereno e Ingrandire | OK | OK | mutageno a 1440, Ingrandire a entrambe |

In tutti i percorsi: nessuno scorrimento orizzontale della pagina, nessun errore in console, nessun testo inglese trovato nelle parti di scheda italiana lette.

## Percorsi

### P1 — Brutalità Ferina

- **Esito:** OK
- **Riferimento:** `difetti-156b-codex.md`, «Da ricontrollare nel browser», prima riga.
- **Passi:** `FT7-barbaro-orso-animal-rage-L8` portato al 10°, Brutalità Ferina nel posto di classe; Furia, Impeto, tiri, ricarica, fine della Furia, nuova Furia con Spazzare, stampa.
- **Osservato:** il selettore offre le cinque voci e si blocca dopo la scelta. Impeto compare su Fauci (1d12+11) e Artiglio (1d8+8), non sul Pugno. Le spunte danno +1 al secondo attacco e +2 al terzo. La scelta resta dopo la ricarica e sparisce con la Furia. Alla seconda Furia Spazzare si sceglie e il tratto cambia sui due colpi. La stampa riporta «Disarmato, Impeto» e «Agile, Disarmato, Impeto». Selettore di 319×48 px a 375.

### P2 — Tesi del famiglio e posto extra

- **Esito:** OK
- **Riferimento:** stesso report, seconda riga (B2012, B2013).
- **Passi, risorsa:** `O3S2-mago-risorse-L10`; tesi Armonizzazione Migliorata con il Famiglio, uso speso dalla finestra del Mago, lettura di finestra e Risorse, tesi Fusione di Incantesimi, di nuovo la tesi del famiglio, ricarica.
- **Osservato, risorsa:** «Scaricare Famiglio» 1/1, poi 0/1. Con l'altra tesi il nome torna «Scaricare Oggetto Legato» e il contatore resta a 0. Stesso valore dopo la ricarica. Testi coerenti col nome. In inglese «Drain Familiar».
- **Passi, M12:** stesso Mago al 20°, Dedizione del Druido, un posto Custom di classe al 20°; prima Incantesimi Celati nel posto extra, poi Maschera dell'Impostore Astuto nell'ordinario; rimozione del posto extra.
- **Osservato, M12:** la Maschera resta nel posto ordinario e rimane un solo Incantesimi Celati, concesso dalla Maschera. Uguale dopo la ricarica.
- **Nota:** la Dedizione è stata presa al 12° e non al 2°, perché a quel livello la fixture non ha Saggezza +2. Sul telefono la prova parte dallo stato già costruito a 1440 e ripete rimozione e ricarica. La stampa è stata letta solo a 1440: elenca Maschera e Incantesimi Celati.

### P3 — Linea di sangue elementale e Avatar

- **Esito:** OK
- **Riferimento:** stesso report, terza riga (B2016, B2018).
- **Passi:** `Q11-stregone-magia-sangue-L20`; linea Elementale, influenza Fuoco; danno di Palla di Fuoco con la spunta; Intimidazione con la spunta del pannello situazionale. Poi, sulla fixture originale (linea divina), Avatar imparato e scheda Forma.
- **Osservato:** spunta «+3 Furia Elementale», formula da 6d6 a 6d6+3 fuoco, tipo del danno in italiano. Intimidazione da +28 a +30, «+2 Magia del Sangue — Furia Elementale». In inglese «+3 Elemental Fury» e «6d6+3 fire». Con Avatar la scheda Forma mostra il Cinghiale con tratto «Grande».

### P4 — Finale Furioso all'11°

- **Esito:** OK
- **Riferimento:** `difetti-barbaro-codex.md`.
- **Passi:** `FT7-barbaro-orso-animal-rage-L8` all'11°, Finale Furioso nel posto di classe del 2°; Furia, Inizio turno, colpo col Finale, sia con danno sia col solo attacco mancato.
- **Osservato:** 9 round rimasti e 13 PF temporanei. La spunta aggiunge +9 (1d12+20). Risolto il colpo, la Furia finisce, compare un solo Affaticato, il +9 e le armi naturali spariscono e i PF temporanei vanno a 0. Ricarica controllata a 1440: stato invariato.

### P5 — Istinto della Superstizione all'11°

- **Esito:** OK
- **Riferimento:** `difetti-barbaro-codex.md`, atteso 19 PF e 14 temporanei.
- **Passi:** `O3S1` all'11°, istinto scelto dalla UI, Costituzione +3, 5 PF; Furia, tiri salvezza, Fine incontro, seconda Furia, 10 minuti passati, Furia con 17 temporanei, riposo lungo, ricarica.
- **Osservato:** 19 PF e 14 temporanei. Blocco della cura a 100 round, conservato a fine incontro e dopo la ricarica. Entro i 10 minuti la seconda Furia dà i temporanei senza cura. «Sono passati 10 minuti» e il riposo lungo tolgono il blocco. Con 17 temporanei l'app chiede conferma: annullando restano 17, confermando diventano 14 con 33 PF. Il +2 contro la magia si applica al tiro salvezza e si consuma.
- **Nota:** il +2 è stato letto su tutti e tre i tiri salvezza a 375; a 1440 solo su Tempra.

### P6 — Scuole del Mago

- **Esito:** OK
- **Riferimento:** `difetti-mago-ranger-codex.md`, righe di `Q21` e `SS2`; per il filtro, `SpellsPanel.offerte.dom.test.tsx`, caso «Mentalismo, ultimo posto di rango 1».
- **Passi e osservato, Magia Bellica** (`Q21-mago-bastone-del-fuoco-L5`): una casella di trucchetto, due di 1°, una di 2° e una di 3°. Con cinque trucchetti liberi e uno di scuola, 6/6 preparati. Scambiato un trucchetto, la scelta resta dopo la ricarica, al 2° livello e di nuovo al 5°. A 1440 verificate anche le cinque voci curricolari dopo il giro 5-2-5.
- **Passaggio a Mentalismo:** spariscono le voci curricolari della vecchia scuola, restano le sei aggiunte a mano e Palla di Fuoco. Trucchetti 5/6, con il posto di scuola vuoto.
- **Filtro dell'ultimo posto:** con Mentalismo e tre incantesimi di 1° fuori curriculum, l'ultimo posto offre solo Colori Frastornanti, Sonno e Colpo Sicuro, come atteso.
- **`SS2-mago-incantesimi-sacri-L8`:** 19 scuole offerte. Con Teoria Magica Unificata e Incantesimo di Scuola Avanzato si aggiungono Mano dell'Apprendista e Incantamento Interdisciplinare e due punti. Il totale è 3, perché la fixture ha già Terra Consacrata dall'archetipo. Stesso risultato dopo la ricarica. Con Tecnologie Magiche i due diventano Corpo Potenziato e Meccanismo Evocato; al 4° grado la scelta offre Creazione e Tempesta di Armi.

### P7 — Preda Prescelta del Ranger

- **Esito:** OK
- **Riferimento:** `banco-mago-ranger-codex.md`, punti 8 e 10; B1857.
- **Passi:** `Q36-ranger-vindicator-L4`; talento nel posto del 4°, categoria, ricarica, 13° livello (a 1440 passando prima dal 3°). La presa è stata provata a 1440 anche su `O3S4-ranger-piastre-L4`.
- **Osservato:** la scelta è segnata come richiesta e offre Animali, Bestie, Draghi, Funghi e piante. «Funghi e piante» resta dopo la ricarica, dopo la discesa al 3° e al 13°.
- **Privilegio del 13°:** la riga «Maestria con le Armi» apre il testo corretto, che nomina il Ranger e dà maestro in armi semplici, marziali e attacchi senz'armi. Quale dei due identificativi usi il codice non è visibile dalla scheda.

### P8 — Mutageno Sereno e Ingrandire

- **Esito:** OK
- **Riferimento:** `esiti-effetti-codex.md` (B1841, B1842, B1844).
- **Mutageno, passi:** Mago 5 di P6 con Mutageno Sereno (Moderato) da +Bonus, Effetti. Poi `QLV-02-alchimista-L4` al 2°, Mutagenista con Dedizione del Mago e Combustione, per la fiala di campo.

| Tiro | Senza | Col Sereno |
|---|---|---|
| Palla di Fuoco di 3° | 6d6 | 6d6−6 |
| Combustione di 3° | 4d4 | 4d4−4 |
| Persistente di Combustione di 3° | 3d4 | 3d4−3 |
| Combustione di 1° | 2d4 | 2d4−2 |
| Persistente di Combustione di 1° | 1d4 | 1d4−1 |

- **Minimi:** 16 tiri al successo, mai sotto 1; 22 tiri critici, mai sotto 2 (solo a 1440). Non ho letto i singoli dadi, quindi non so se sia uscito un doppio 1.
- **Soppressione:** la fiala di campo riporta la formula a 2d4 e toglie gli svantaggi dalla carta; finito il minuto torna 2d4−2. Il Mago non ha modo di sopprimere lo svantaggio, quindi il ritorno a 6d6 di Palla di Fuoco non è stato provato: l'ho verificato su Combustione.
- **Ingrandire, passi:** `Q22h-minotauro-L9`, carta a Grande, rimossa, poi a Enorme.

| Stato | Danno del pugno | Portata | CA | Maldestro |
|---|---|---|---|---|
| Base | 1d4+6 | 1,5 m | 24 | no |
| Grande | 1d4+6 | 1,5 m | 24 | no |
| Enorme | 1d4+10 | 4,5 m | 23 | 1 |

- **Nota:** il report di partenza parla di 1d4+4 e 1d4+8. Questa fixture al 9° parte da 1d4+6; lo scarto atteso (0 e +4) coincide. Carta, scheda e finestra dei dadi concordano. Ricarica controllata a 1440.

## Anomalie fuori lista

Annotate senza indagare.

1. **Cadute della pagina nel browser di prova.** «Page crashed» o «Target crashed» in più occasioni: pagina di stampa, ricariche ripetute, una serie di tiri. È successo anche ricaricando sei volte la sola lista dei personaggi. Ripetendo i singoli casi non si è ripresentato, e 22 tiri di fila hanno tenuto la memoria stabile. Lo considero legato all'ambiente di sviluppo, ma non ne ho trovato la causa né l'ho provato su una build.
2. **Ricerca che resta scritta.** Nel browser degli incantesimi il testo cercato rimane tra un'apertura e l'altra. Se non si nota, l'elenco del posto successivo appare vuoto. Non so se sia voluto.
3. **Stampa del Ranger.** «Preda Prescelta» è stampata senza la categoria scelta. Non ho controllato come si comportino gli altri talenti con scelta.
4. **Console.** Unico messaggio: l'avviso di deprecazione di `apple-mobile-web-app-capable`.

## Non verificato

- L'inglese nei casi segnati «no» nella tabella iniziale.
- Gli altri gradi del Mutageno Sereno: provato solo il Moderato.
- Combustione in mischia col Sereno (dadi d6).
- Dispositivi reali, build di produzione e sito pubblicato.
