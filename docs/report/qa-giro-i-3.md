# QA nel browser del giro I, terzo giro (correzioni #213-#216)

Base: `lavoro/migliorie-6` a 22b96ce94, branch `claude/qa-giro-i-3`. Lingua IT. Viewport 1440x900 e 375x812.
Porte: Vite 5181 e 5182, riavviati sulla nuova base dopo aver rigenerato i dati (invariati); i due Vite del giro 2 (miei) chiusi per PID. Playwright 1.64.1 (profilo `qa`, fuori dal repo). Questo giro non ha richiesto login. I tipi di danno sono letti dall'`aria-label` delle icone.
Personaggi di prova: fixture del repo modificate in memoria, id `qai3-…`, nome «QA-I3 …», solo nel localStorage dei profili Playwright. Schermate nella cartella di lavoro fuori dal repo: `C:\Users\sacri\AppData\Local\Temp\claude\158789e88328ec52\ab4a9fa9-2d84-4729-9619-726571d01193\scratchpad\qa\shots`. Esito = 1440 / 375.

**Sintesi:** 15 controlli: **14 OK, 1 parziale** (3d: una riga inglese «Effect: Blood-Drinker Blade» nella descrizione). Il parziale di 5b è chiuso dalla riga 5c (giro 3b). Nessun KO, nessun overflow orizzontale a 375.

## Tabella dei controlli

| # | Controllo | 1440 | 375 | Passi e osservato | Schermata | Gravità |
|---|---|---|---|---|---|---|
| 1a | Sfoglia → Talenti: Squarcio Feroce e Left-Hand Blood | OK | OK | Squarcio Feroce: «il bersaglio subisce 1d6 danni persistenti da sanguinamento aggiuntivi»; Left-Hand Blood: «subisce anche 1d4 danni persistenti da veleno». | shots/n9-feats-* | – |
| 1b | Altri 2 incantesimi e 2 oggetti con persistente | OK | OK | Acid Splash: «… danni persistenti da acido» e negli intensificati «i danni persistenti aumentano a 2/3». Bacchetta di Palle di Fuoco Fumanti: «1d6 danni persistenti da fuoco». Flaming Sphere, Burning Hands e Bottled Lightning non hanno persistenti (nessuna frase). | shots/n9-* | – |
| 1c | Scheda uguale a Sfoglia | OK | OK | Scheda: dettaglio della bacchetta in inventario «1d6 danni persistenti da fuoco»; Burning Demand (Azioni) «8d6 fuoco danni e 2d6 danni persistenti da fuoco». | shots/n5-*, n4-* | – |
| 2a | Animista: 14 nomi dei vasi in modale | OK | OK | Tab Apparizioni: Officina Itinerante, Giardino della Guarigione, Immagazzinare il Tempo, Sussurri Inquietanti, Forma Oscura Divorante, Grazia della Ninfa, Specchi del Burlone, Forma della Foresta Oscura, Bile della Terra, Fiume che Scava le Montagne, Incarnazione della Battaglia, Mercato dei Desideri, Dono di Anemos, Corona dei Profeti. Nessun nome inglese. | shots/n10-modale-* | – |
| 2b | Stessi nomi nella scheda incantesimi | OK | OK | Con l'apparizione primaria impostata a Artigiano nella Volta / Pastore dei Venti Erranti / Lamento di Patti Sinistri / Oratore nel Sibilo, «Incantesimi di focalizzazione» mostra «Officina Itinerante», «Dono di Anemos», «Mercato dei Desideri», «Corona dei Profeti»: identici al modale. A 375 provato con Oratore nel Sibilo. | shots/n10b-* | – |
| 3a | Chimera Flail: righe | OK | OK | Righe: Soffio Esplosivo usato, Corna all'Assalto, Corna all'Assalto usate, Turbine Balzante, **Turbine Balzante usato**, Mezza Falcata, tutte in italiano. | shots/n11-* | – |
| 3b | Turbine Balzante + Colpo | OK | OK | Acceso Turbine, attacco: spunte «+1 (solo se: Drago)», «+1d4 (solo se: Leone, Il bersaglio è: Impreparato)». Dopo il Colpo: «Turbine Balzante usato» ATTIVO, Turbine spento, e la spunta +1d4 (Leone) non c'è più. A 1440 la riga «usato» si spegne con un clic (righe finali: tutte spente). A 375 lo spegnimento non è stato provato (limite del mio script). | shots/n11-turbine-* | – |
| 3c | Condizioni «solo se» in italiano su ≥5 armi | OK | OK | Con 11 armi in scheda (Chimera, Lama Succhiasangue, Clava a Testa d'Idra, Martello della Tempesta, Poi di Fuoco, Martello del Ghiacciaio, Spada Fumante, Difensore del Ducato, Intagliatore, Ascia della Retribuzione, Guanti a Pistone) 25 righe del pannello situazionale: «solo se: Drago, non: Soffio Esplosivo usato», «solo se: Leone, Il bersaglio è: Impreparato, Turbine Balzante…», «solo se: Azione: Disarmare», «solo se: Azione: Fabbricare: Falegnameria»: nessuna parola inglese. | – | – |
| 3d | Descrizioni con i nomi approvati | parziale | parziale | Sfoglia → Equipaggiamento: «Flagello della Chimera», «Lama Succhiasangue» (Attivazione—Bere la Vita; «1d8 danni persistenti da sanguinamento aggiuntivi»), «Clava a Testa d'Idra», «Martello della Tempesta (Attivazione—Elettrizzare)»: nomi approvati e testo italiano. Residuo: nella Lama Succhiasangue compare la riga «Effect: Blood-Drinker Blade» in inglese. | shots/n13-* | bassa |
| 4a | Compagno animale: matita assente, cestino presente | OK | OK | Compagno «Lupo»: sulla carta solo «Elimina», «−1 PF», «+1 PF», nessuna «Modifica». | shots/n14-ranger-* | – |
| 4b | Famiglio: matita presente e funzionante | OK | OK | Carta del famiglio: «Modifica» + «Elimina». «Modifica» apre «Seleziona fino a 2 abilità (0/2)» con le abilità giornaliere in italiano. | shots/n14-ranger-fam-* | – |
| 4c | Eidolon: nessuna matita | OK | OK | Evocatore con Zephyr (eidolon): solo «Elimina» (e i pulsanti caratteristica). | shots/n14-evocatore-* | – |
| 5a | Modali impilati con Esc | OK | OK | Equipaggiamento → «+ Aggiungi equip.» (modale 1) → clic su un elemento che apre «+ Crea oggetto personalizzato» (modale 2, overlay = 2). 1° Esc: overlay 1, focus sul pulsante «+ Crea oggetto personalizzato». 2° Esc: overlay 0, focus su «+ Aggiungi equip.». | shots/n15-* | – |
| 5c (chiude 5b, giro 3b) | Munizione con persistente caricata: pulsante col tipo, ×2/×3, registro GM | OK | OK | Q18c Ranger con Pistola a Pietra Focaia in mano e **Proiettile Erosivo** (persistente acido 2d6) caricato (`loadedAmmo`). Dopo l'attacco: aria-label «Danno persistente 2d6 acido - Proiettile Erosivo», «Danno persistente critico (×2) (2d6) ×2 acido…», «Danno persistente triplo (×3) (2d6) ×3 acido…», icona «acido»; tre tiri eseguiti a 1440 e 375. Con i due login (stesso personaggio «QA-I Bacchette» con pistola e proiettile, tiri dal giocatore sulla porta 5182): registro del GM «Danno persistente: Pistola a Pietra Focaia - Proiettile Erosivo · 2d6 acido persistente [3, 6]», critico «(2d6 acido persistente) ×2 = 12 [4, 2]», triplo «(2d6 acido persistente) ×3 = 12 [1, 3]»: tipo nel dettaglio. | shots/n17-* | – |
| 5b | Pulsante «Danno persistente» col tipo (Iris, Fire Poi) | OK | OK | Prova precedente con altri Colpi: stesso componente (`PersistentStrikeButtons`) con Iris of the Sky acceso e Fire Poi. (`PersistentStrikeButtons`) con Iris of the Sky acceso e Fire Poi. Iris: aria-label «Danno persistente 1d6 fuoco - Iride del Cielo», critico «(1d6) ×2 fuoco», triplo «(1d6) ×3 fuoco», icona «fuoco». Fire Poi: «Danno persistente (solo su colpo critico) 1 fuoco». Tiri eseguiti. Il registro del GM è stato provato nella riga 5c. | shots/n16-* | – |

## Anomalie fuori lista

- **Alchemist's Fire** (Sfoglia → Equipaggiamento): «1 danno da fuoco persistente» e «1 danno da schizzo da fuoco», non nella forma «N danni persistenti da fuoco» (altro percorso: testo tradotto per esteso). Bassa, coerente ma diversa dal glossario.
- Nessun'altra anomalia.

## Dati lasciati nel cloud e nel browser (da cancellare a cura dell'utente)

Giro 3: nessun dato nuovo (nessun login usato). Giro 3b: nel personaggio **«QA-I Bacchette»** (account «Sacrifar», sessione E86D9732) ho aggiunto una Pistola a Pietra Focaia e un Proiettile Erosivo caricato, e nel registro della sessione ci sono 3 tiri persistenti in più. Restano quelli dei giri precedenti: sessione **E86D9732**, personaggio **«QA-I Bacchette»** (account «Sacrifar»), creatura **«Pitborn Adept»** (bestiario «Fabio Gatti»). I personaggi `qai3-…` stanno solo nei profili Playwright. Due Vite (5181 e 5182) lasciati in ascolto sulla nuova base.

## Cosa non è verificato

- Giro 3b: a 375 il registro del GM non è stato letto (login provato solo sul pannello desktop/stretto del browser); i tiri a 375 sono stati fatti con Playwright.
- Anomalia bassa (3b): nel pannello dei dadi locale la formula dei moltiplicati compare in inglese, «(2d6 persistent acid) ×2 = 14»; nel registro del GM invece è italiana.
- Spegnimento della riga «Turbine Balzante usato» a 375 (3b).
- Nessuna prova su Safari/iOS (non richiesta).
