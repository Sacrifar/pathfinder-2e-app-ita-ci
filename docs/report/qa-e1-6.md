# QA E1, sesto giro (fix #325)

Base: `origin/lavoro/migliorie-6` a d9c49e616. Server 5182 (giocatore) e 5181 (GM) riavviati, accessi ancora validi. Prove sul server del giocatore, in italiano, a 1440×900 e 375×812, sulla scheda di prova «QA-E1c Sfondi». Il GM è stato solo aperto per controllare l'accesso.

Le prove sono guidate da script nel pannello browser (clic sugli elementi della pagina), con qualche schermata. Il criterio per una spunta è il totale del tiro e il suo titolo, non solo la casella. Nessun test lanciato, nessun codice modificato.

## Esito per riga

| # | Punto | 1440 | 375 |
|---|---|---|---|
| 1 | Bastone delle Terre dei Sogni | OK | OK |
| 2 | Armi impugnate con bonus fissi | OK | OK (senza il percorso del contenitore) |
| 3 | Arco del Giuramento | OK | OK |
| 4 | Tagliaincantesimi e Ramo Deviante | OK | OK |
| 5 | Spunte | OK nei casi provati, con una nota sulle carte delle armi | OK nei casi provati, stessa nota |
| 6 | Oggetti «portati» | OK (Cordone della Fortuna) | OK (Cordone della Fortuna) |
| 7 | Guanti Scottanti | OK | OK |
| 8 | «mo» e «PF» | OK | OK |
| 9 | «Doppio Colpo Velenoso» | OK | OK |
| 10 | Esperienza del Terreno e Conoscenze | OK | OK |

I dieci punti passano nelle prove fatte. Resta una descrizione da allineare (punto 1) e sotto ci sono alcune osservazioni fuori lista.

## Dettaglio

### 1. Bastone delle Terre dei Sogni
- Le tre versioni si chiamano «Bastone delle Terre dei Sogni», «… (Superiore)» e «… (Maggiore)»: nel catalogo delle armi a 1440 (con le tre descrizioni, prezzo in «mo»), nell'elenco dell'equipaggiamento anche a 375. Nei dettagli delle tre non compaiono «Dreamlands» né «Regni del Sogno».
- «Nelle Terre dei Sogni»: a 1440 Sopravvivenza +0 → +1 con tutte e tre le versioni, e il tiro ha il +1; spenta, torna al valore di partenza. A 375 (versione base) +1 → +2.
- Ricordare Conoscenza (sogno): spunta «+1 Circostanza – Tutte le abilità … Azione: Ricordare Conoscenza e Tratto bersaglio: Sogno», anche con la riga spenta. Il tiro di Occultismo si intitola «(+1 Bastone delle Terre dei Sogni)», il secondo tiro non l'ha più.
- Riposto il bastone: Sopravvivenza al valore di partenza, riga e spunta spariscono.
- La riga accesa è salvata nella scheda: impugnando di nuovo un bastone torna visibile come **ATTIVO** e il +1 si applica (visto a 1440).
- **Residuo (basso):** la descrizione del bastone **Superiore** dice «prove per Richiamare Conoscenze»; la base, la spunta e la Maggiore dicono «Ricordare Conoscenza». #325 ha modificato questa descrizione per il nome nuovo.

### 2. Armi impugnate

| Arma | Impugnata | Riposta |
|---|---|---|
| Piccone dei Titani | Atletica +4 → +7 | +4. Solo «Indossato»: nessun bonus |
| Bastone del Cronomante | Iniziativa +4 → +5 (a 375: +5 → +6) | valore di partenza |
| Athame a Spirale | Medicina +4 → +8 | resta +8; con l'oggetto rimosso a 375 scende di 4 (+9 → +5) |
| Glaive dell'Artista | Artigianato +5 → +7, Intrattenere +2 | valori di partenza |

A 1440, dal pannello Equipaggiamento: Athame nello zaino, Medicina resta +8. Cronomante nello zaino (+4), poi impugnato dal pannello Armi (+5, tolto dallo zaino, nessun doppione nell'inventario), poi riposto (+4, finisce in «Pronto»). La lista chiede il bonus di Midwifery dell'Athame: la scheda di prova non ha quella Conoscenza, **non visto**.

### 3. Arco del Giuramento
Con la riga accesa Sopravvivenza non cambia. C'è la spunta «+2 … solo se: Il bersaglio è quello giurato e Azione: Seguire Tracce»: il tiro con la spunta ha il +2, il successivo no. A 1440, danni dell'arco: con riga accesa e spunta della carta il tiro ha «+1d6 Arco del Giuramento»; con la riga spenta la spunta non è sulla carta e il tiro non ha il d6.

### 4. Tagliaincantesimi e Ramo Deviante
- Nessuna riga. La spunta di Tagliaincantesimi è accanto alla CA (1440) e nel pannello: CA 16 → 20, il tiro su Tempra ha «+4 Tagliaincantesimi», poi CA 16 e caselle vuote, il secondo tiro non ha il +4.
- Accesa per la sola CA resta accesa finché non la si toglie a mano.
- Ramo Deviante: CA 16 → 20; un tiro su Riflessi non somma nulla e non toglie la spunta; si toglie a mano.

### 5. Spunte
- «Riponi» con la spunta della CA accesa (Tagliaincantesimi): CA 16, nessuna casella, il tiro seguente non somma. Impugnata di nuovo, è spenta.
- Spunta sul sogno accesa e bastone riposto: il tiro di Occultismo non somma (1440 e 375).
- Contenitore (1440, Fasce da Pugno di Drago): l'app non lascia riporre un oggetto investito («Disinvesti prima l'oggetto»). Disinvestendo con la spunta di Atletica accesa, la spunta sparisce e il tiro non ha il +4, anche dopo lo spostamento nello zaino.
- Oggetto rimosso con la spunta accesa (Cordone della Fortuna): la spunta sparisce e il tiro non somma.
- Cambio scheda **dall'app, senza ricaricare** (verificato con un segnaposto nella pagina), con le spunte di Palude e della CA accese: sull'altra scheda e al ritorno nessuna è accesa e i tiri non sommano (1440 e 375).
- **Spunta di carta che perde la fonte con la carta ancora tirabile** (1440, «+1d6 Veleno» sul Pugno, dalle Fasce dell'Anfisbena): con la spunta accesa ho disinvestito le fasce, e in un secondo giro ho spento la riga. In tutti e due i casi la spunta sparisce dalla carta, il tiro del danno non ha il d6 nel titolo, e al ritorno della fonte la spunta è spenta.
- **Spunta di carta di un'arma riposta** (1440, «+1 Colpo di ritorno» del Ramo Deviante): accesa e poi «Riponi», i tiri per colpire con Pugno e Pugnale non la portano.
- **Nota:** la stessa spunta **resta accesa** impugnando di nuovo il Ramo Deviante (1440 e 375), come «+1d6 Arco del Giuramento» (1440, con la riga rimasta accesa). È visibile sulla carta, e il primo tiro per colpire del Ramo Deviante la consuma (1440). Rientra nel «resta visibile» della lista; la segnalo perché le spunte della scheda invece si spengono.
- **Arma impugnata spostata nel contenitore dal selettore: percorso non disponibile.** Le armi impugnate senza lo stato «Indossato» (Tagliaincantesimi, Pugnale) non compaiono nell'elenco del pannello Equipaggiamento, quindi non hanno il selettore. Si ripongono prima da «Armi», che spegne già la spunta. Il trascinamento non l'ho provato.

### 6. Oggetti «portati»
Cordone della Fortuna in «Pronto» e nello zaino: spunta «+2 … Azione: Guadagnare Reddito»; il tiro con la spunta ha il +2, il successivo no; rimosso l'oggetto, la spunta sparisce. A 1440 anche la Pentola Nostalgica offre la sua spunta (provata solo in «Pronto»). **Ricordo Fortunato non provato** (serve il talento).

### 7. Guanti Scottanti (versione base)
Impugnati e non investiti: niente. Investiti: spunta su Atletica con «solo se: Azione: Afferrare»; il tiro con la spunta porta il testo (CD 26, 2d6 da fuoco, Nauseato 1) nel titolo. Disinvestiti (1440): la spunta sparisce. A 375 il testo va a capo entro la larghezza, senza scorrimento orizzontale.

Un oggetto investito compare sotto «Indossato» anche dopo «Riponi», e la spunta resta offerta: è coerente con quello che l'inventario mostra.

Le versioni Superiore, Maggiore e Pura dei guanti non le ho provate.

### 8. Monete e sigle
- Browser armi: «Prezzo 250 mo», «Compra (250 mo)» (disattivato con fondi insufficienti), «Compra (0.2 mo)». Equipaggiamento: «Compra (0.5 mo)». Nessun «gp», «sp», «cp», «pp» o «HP» nei testi letti.
- Acquisti veri sulla scheda di prova: Pugnale (1440 e 375), Corda (1440; a 375 aggiunta gratis). Le monete scalano.
- Sfoglia: «PF» in Stirpi e Classi, «Prezzo: 250 mo» e «Prezzo: 1300 mo».
- **Avviso «fondi insufficienti» non visto:** con fondi insufficienti il pulsante è disattivato e non ho trovato un modo di far comparire l'avviso.

### 9. «Doppio Colpo Velenoso»
Fasce indossate non investite: niente. Investite: riga «Fasce alle Mani dell'Anfisbena – Doppio Colpo Velenoso», «Versatile P» sul Pugno. Riga accesa: spunta «+1d6 Veleno … solo se: Doppio Colpo Velenoso» sul Pugno, e il tiro del danno la riporta. Riga spenta: la spunta sparisce dalla carta. Disinvestite (1440): via riga e «Versatile P».

### 10. Ricontrollo del giro 5
Orco delle Profondità + Pagliaccio → Dendrologo → Nano, con l'Esperienza del Terreno scelta a mano (Palude): Sotterraneo; Sotterraneo e Foresta; solo Foresta (sempre con Palude). Stessa sequenza a 1440 e 375. Conoscenze: «Pagliacci», «Piano del Legno», «Oltretomba».

## Osservazioni fuori lista

Ho confrontato i file con il diff di #325 (`2df4be800..d9c49e616`). Il sito online non l'ho guardato.

1. **Media o bassa, unità:** in Sfoglia → Stirpi, il dettaglio di Anadi mostra «VELOCITÀ 25» (piedi). Nell'interfaccia italiana le distanze vanno in metri. Visto a 1440 su Anadi; le altre stirpi non le ho aperte. La riga della velocità in `BrowsePage.tsx` non è tra quelle cambiate.
2. **Bassa, inglese nel titolo del tiro:** la spunta sulla carta si chiama «+1 Colpo di ritorno», il titolo del tiro dice «Attacco: Ramo Deviante (+1 Backswing)». Il tratto è definito in `weaponTraitTicks.ts`, che #325 non tocca.
3. **Bassa, aspetto a 375:** dentro uno zaino, il pulsante «Rimuovi dal Contenitore» della riga «Cordone della Fortuna» esce di 5 px dal riquadro (bordo destro 360 contro 355) e nella schermata è tagliato. La pagina non scorre in orizzontale. #325 non tocca CSS.
4. **Da valutare, monete:** pagando 0,2 mo con 15 mo in oro, il resto è diventato 1 MP, 4 MO e 8 MA. Il totale (14,80 mo) è giusto, ma dieci monete d'oro sono diventate una di platino. #325 non tocca `currency.ts`.

Nel testo estratto il titolo del danno si legge «Pugno ()»: tra le parentesi c'è l'icona del tipo di danno (controllato nell'HTML). Non è un difetto.

## Console e server

Le letture degli errori in console non ne hanno mostrati. La copertura è debole: il pannello aveva già scartato centinaia di messaggi più vecchi a ogni lettura (639, 262 e 179). Il log del server 5182 non ha errori.

## Dati di prova

Nessun personaggio nuovo e niente di cancellato dal cloud. Nessuna credenziale inserita. La sincronizzazione cloud non l'ho controllata.

**«QA-E1c Sfondi»** (`00b73e18-ca0d-419a-abe2-6dc61009ee33`), tenuta. Stato finale:
- Nano senza retaggio (prima: Orco delle Profondità), background «Reietto Evocatore d'Ombre», Alchimista 2;
- inventario con le armi e gli oggetti aggiunti per le prove: i tre bastoni, Piccone dei Titani, Bastone del Cronomante, Glaive dell'Artista, Arco del Giuramento, Tagliaincantesimi (impugnata), Ramo Deviante, le Fasce del Drago e dell'Anfisbena (queste investite), Guanti Scottanti (investiti), un pugnale (impugnato), zaino, due corde; restano gli oggetti di prima (Catena Lunare, Stivali di Radici, Pelle d'Anguilla Elettrica). Athame, Cordone della Fortuna e Pentola Nostalgica sono stati aggiunti e poi rimossi;
- monete: 1 MP, 4 MO, 1 MA (prima 15 MO);
- interruttori salvati: i due di prima più «Nelle Terre dei Sogni» (`terrain:dreamlands`) acceso;
- **la scheda è «Sovraccarico»** per gli oggetti aggiunti: Riflessi, Furtività e le altre prove ne risentono. In un prossimo giro i valori di partenza vanno riletti. Ho portato il Piccone dei Titani (Ingombro 16) da «Indossato» a «Pronto»; resta sovraccarica.

**«QA-E1b Scelte»** (`94a6d8b7-132b-427b-9517-86987f075033`): solo aperta per il cambio scheda, con qualche tiro.

Gli altri personaggi di prova dei giri precedenti restano come erano elencati in [qa-e1-5.md](qa-e1-5.md). I personaggi dell'utente non li ho aperti.

## Non verificato

- Telefono vero; interfaccia inglese.
- Dell'elenco delle 13 armi ho provato quelle della tabella al punto 2, il bastone e le fasce; non il Bastone del Compositore, il Liuto da Battaglia, l'Arco del Crepuscolo e il Cacciatore Vanitoso.
- Spunte che restano dopo uno spostamento dell'elenco delle regole (per esempio attivando un effetto della libreria) e spunte della finestra di un incantesimo.
- A 375 non ho rifatto: il contenitore, le versioni Superiore e Maggiore del bastone sulla scheda, il d6 dell'Arco con la riga spenta, le tre prove sulle spunte di carta aggiunte a 1440 (fonte persa e arma riposta).
- Il trascinamento di un oggetto in un contenitore.
- Il manuale non l'ho riaperto: ho confrontato il comportamento con la lista e con [fix-qa-e1-5.md](fix-qa-e1-5.md).
