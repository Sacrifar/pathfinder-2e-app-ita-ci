# QA nel browser del giro I, secondo giro (correzioni #207-#211)

Base: `lavoro/migliorie-6` a 5d23394de, branch `claude/qa-giro-i-2`. Lingua IT. Viewport 1440x900 e 375x812.
Porte: Vite 5181 (account «Fabio Gatti», GM) e 5182 (account «Sacrifar», giocatore), riavviati sulla nuova base dopo aver rigenerato i dati (`generate:pf2e-data`: invariati). I Vite vecchi (PID 12308 e 12820, avviati da me) sono stati chiusi uno per uno. Playwright 1.64.1 (profilo `qa`, fuori dal repo) per le righe senza login, browser del pannello per le righe con login (i due login erano ancora validi).
Personaggi di prova: fixture del repo modificate in memoria, id `qai2-…`, nome «QA-I2 …». Le schermate stanno nella cartella di lavoro fuori dal repo: `C:\Users\sacri\AppData\Local\Temp\claude\158789e88328ec52\ab4a9fa9-2d84-4729-9619-726571d01193\scratchpad\qa\shots`. Esito = 1440 / 375. Righe numerate come i punti del coordinatore.

**Sintesi:** 22 controlli: **18 OK, 1 KO (4b: descrizioni dei talenti con danno persistente ancora nella forma vecchia, bassa), 2 parziali** (2f Chimera Flail: manca la riga «usato» e c'è un doppio nome; 7c: modali impilati non raggiunti) e **1 non verificato** (4d, munizione elementale). Nessun overflow orizzontale a 375 px.

## Tabella dei controlli

| # | Controllo | 1440 | 375 | Passi e osservato | Schermata | Gravità |
|---|---|---|---|---|---|---|
| 1a | Iris of the Sky: riga «Iride del Cielo – Ardere il Cielo», spenta | OK | OK | Q01 L12 + Iris a due mani. Pannello situazionale: la riga c'è, spenta. Finestra dei dadi: nessun «+1d6 fuoco (solo se…)» e nessun pulsante persistente; titolo «Tiro del danno: 2d8 + 2 perforante» (critico e triplo perforante). Tiro del danno eseguito (11 a 1440, 8 a 375). | shots/n1-spenta-*.png | – |
| 1b | Iris of the Sky: riga accesa | OK | OK | Accesa la riga, tirato l'attacco: titolo «2d8 + 2+1d6 fuoco», critico «(2d8+2+1d6)×2 fuoco», triplo ×3 fuoco. La spunta «+1d6 Fuoco Iride del Cielo» è già inclusa [x] (nessun «solo se»). Compaiono «Danno persistente 1d6», critico ×2 e triplo ×3. Tiri eseguiti: danno (13/18) e persistente (2/3). Dopo il Colpo la riga torna spenta. | shots/n1-accesa-*.png | – |
| 2a | Piston Gauntlets (uso singolo) | OK | OK | Acceso «Guanti a Pistone», tirato l'attacco: la spunta «+2d4 Guanti a Pistone» è [x]; titolo «3d4 + 7+2d4 contundente»; tiro del danno eseguito (21 a 1440). Dopo il Colpo la riga è spenta. | shots/n3-piston-*.png | – |
| 2b | Blood-Drinker Blade («Lama Succhiasangue – Bere la Vita») | OK | OK | Riga acceso → attacco: «+1d8 Sanguinamento Lama Succhiasangue» [x], titolo «2d6 + 7+1d8 perforante»; tiro eseguito (19). Dopo il Colpo riga spenta. Nome italiano ovunque. | shots/n3-blood-*.png | – |
| 2c | Fire Poi (stato su due Colpi) | OK | OK | Riga «Poi di Fuoco – Acceso»: sul 1° e sul 2° Colpo il titolo è «1d4 + 5 contundente (+1d4 fuoco)» (critico e triplo con +1d4 fuoco), compare «Danno persistente (solo su colpo critico) 1». La riga resta accesa dopo entrambi. Tiri eseguiti. | shots/n3-poi-*.png | – |
| 2d | Glacier Hammer (stato su due Colpi) | OK | OK | Spento: «1d12 + 7 contundente + 1 freddo» (solo +1). Acceso «Far Crescere Ghiaccioli»: «+1d6 freddo» sul 1° e sul 2° Colpo, niente +1. Riga ancora accesa. Tiri eseguiti. | shots/n3-glacier-*.png | – |
| 2e | Retribution Axe | OK | OK | Spento «1d12 + 7 tagliente», acceso «1d12 + 9 tagliente» senza alcuna spunta; tiro eseguito (14 +9); riga spenta dopo il Colpo. | shots/n3-axe-*.png | – |
| 2f | Chimera Flail (righe «usato», Turbine Balzante) | parziale | parziale | Righe presenti: Corna all'Assalto, **Corna all'Assalto usate**, Turbine Balzante, Mezza Falcata. Acceso Turbine Balzante e fatto il Colpo: la riga si spegne. **Ma non compare alcuna riga «Turbine Balzante usato»** (esiste solo «Corna all'Assalto usate»), quindi lo stato «usato» non è visibile né attivabile. Lo stesso interruttore ha due nomi: riga «Turbine Balzante», condizione «Piroetta all'Assalto» («Piroetta all'Assalto usata»). Nessun errore. | shots/n3-chimera-*.png | bassa/media |
| 3a | Kobold Breath al 9° | OK | OK | Q22k L9: dettaglio «infliggendo 5d4 danni»; con Soffio Scatenato acceso «5d8 danni». Niente «metà del tuo livello». | – | – |
| 3b | Burning Demand a livello dispari | OK | OK | L13: «8d6 fuoco danni e 2d6 danni persistenti da fuoco», niente «.5». | – | – |
| 3c | Vine Lash al 10° | OK | OK | «5d6 tagliente danni» e «5d6 contundente danni», senza «ogni 2 livelli». | – | – |
| 3d | Disperse Into Petals in IT | OK | OK | Sfoglia → Talenti → «Dissolversi in Petali»: testo italiano completo, «Velocità di volo di 3 m», «1d4 danni taglienti ogni 5 livelli», invariato e leggibile. (Il talento è deviant: non selezionabile da una classe normale, quindi letto dal browser.) | shots/n4d-*.png | – |
| 4a | Bacchetta Palla di Fuoco Fumante in IT | OK | OK | Inventario → dettaglio: «Ogni creatura che fallisce il tiro salvezza subisce 1d6 danni persistenti da fuoco.» | shots/n5-*.png | – |
| 4b | Talento con veleno/sanguinamento in IT | **KO** | **KO** | Sfoglia → Talenti: «Squarcio Feroce» dice ancora «subisce 1d6 persistente, sanguinamento danni aggiuntivi» e «Left-Hand Blood» (kholo, 5° liv.) «1d4 persistente, veleno danni». Atteso «N danni persistenti da <tipo>». Il fix funziona per la bacchetta (e per Burning Demand, 3b) ma non per queste frasi dei talenti. | shots/n5b-*.png | bassa (testo storto ma leggibile) |
| 4c | Registro tiri del GM col tipo | OK | n.a. | Con i due login: il giocatore «QA-I Bacchette» tira «1d6 fuoco persistente»; nel pannello del GM («Tiri della sessione») il dettaglio è «1d6 fuoco persistente [1]» (prima del fix la riga vecchia diceva «1d6 [2]»). Non provato a 375 (serve un secondo schermo piccolo con login). | – | – |
| 4d | Munizione elementale: pulsante «Danno persistente» | non verificato | non verificato | Non provato (richiede munizione elementale sulla fixture; fuori dal tempo di questo giro). | – | – |
| 5a | Animista in IT | OK | OK | Q15 L16 con apparizione «Artigiano nella Volta»: Panoramica «Incantesimo del Vaso · Officina Viaggiante», «Conoscenza (Architettura)», «Conoscenza (Ingegneria)»; tab Apparizioni con «Abilità di Conoscenza:» e «Incantesimo del Vaso:»; riquadro Talenti «Abilità di Conoscenza dalle Apparizioni». Anche Conoscenza (Vulcani), (Fiumi), (Campi di Battaglia) in italiano. | shots/n6-animista-*.png | vedi anomalia |
| 5b | Cinetista: giunzioni in IT con metri | OK | OK | Q08 L14: Soglia del Portale → «Aria: Giunzione aura»: descrizione tutta italiana, «bonus di stato di +3 m alla Velocità di terra». Nessuna riga inglese. | – | – |
| 6 | Compagni: tab e modali in italiano | OK | OK | C-ranger-compagno-custom con il compagno portato a «Lupo» (il «Fido» custom richiede un Custom Pack assente e non mostra le statistiche). Tab Compagni: «Livello, PF, CA, Stadio Giovane (dai talenti), Taglia: Piccolo, Percezione…, Fauci, Capacità, Visione crepuscolare, Olfatto (impreciso, 9 m), Beneficio di Supporto: Tendini Lacerati», tutto italiano. «+ Aggiungi famiglio» → «Seleziona tipo di famiglio o compagno» (Famiglio, Compagno animale, Eidolon) → «Nome / Tipo compagno»: italiano. Editor del famiglio (aggiunto un famiglio): «Seleziona fino a 2 abilità (0/2)», Borbottio, Mano del Mago… tutto italiano. A 375 solo l'editor del famiglio (il passo «Aggiungi» è andato in timeout, non indagato). | shots/n7*.png | – |
| 7a | Esc dal selettore del planner | OK | OK | Clic su una scelta del planner, Esc: il focus torna alla scheda scelta (1440: `ancestry`; 1440: `classFeat1-1`; 375: pulsante «TALENTO DI CLASSE Colpo Vizioso»). | shots/n8-*.png | – |
| 7b | «x» del selettore | OK | non provato | Stessa scheda aperta e chiusa con «Chiudi»: focus alla scheda. A 375 la «x» non è stata provata. | – | – |
| 7c | Esc su modale di classe e su modali impilati | parziale | non provato | Modale di classe (clic su «Guerriero»): Esc → il focus torna a «GUERRIERO». Modali davvero impilati (modale dentro modale) non raggiunti: nelle schermate provate un clic interno non apre un secondo overlay. | – | – |

## Anomalie fuori lista (preesistenti o nuove, non indagate)

- **Ritirata (nota del coordinatore):** «(+1d4 )» / «(+1d6 )» nel dettaglio del tiro di Fire Poi e Glacier Hammer non è un difetto: tra le parentesi c'è l'icona del tipo di danno (title e aria-label «fuoco»/«freddo»), che il testo estratto non mostra. Anomalia tolta.
- **Chimera Flail (2f)**: doppio nome per lo stesso atomo (`pouncing-whirl`): «Turbine Balzante» nella riga, «Piroetta all'Assalto» nelle condizioni («solo se» e «non:»). Da uniformare. Bassa.
- **Talenti con persistente (4b)**: oltre ai due citati, ogni frase con `@Damage[…persistent…]` nella descrizione del talento (non della bacchetta) sembra usare ancora la forma vecchia: da controllare nell'insieme.
- **Animista (5a)**: restano in inglese i nomi di tre incantesimi del vaso: «Wish Market», «Gift of the Anemos», «Crown of Prophets» (Lamento di Patti Sinistri, Pastore dei Venti Erranti, Oratore nel Sibilo). Bassa.
- **Compagno animale (6)**: nella scheda il pulsante «Modifica» (matita) sul compagno animale non apre nulla (il codice di `PetsPanel` apre l'editor solo per i famigli). Bassa, da decidere se la matita va nascosta.
- **Iris of the Sky (1a)**: nella carta dell'arma accesa il titolo «2d8 + 2+1d6 fuoco» mette «+1d6» attaccato a «+2» senza spazio (stessa forma per Piston e Blood-Drinker: «7+2d4», «7+1d8»). Cosmetica.

## Dati lasciati nel cloud e nel browser (da cancellare a cura dell'utente)

Nessun dato nuovo è stato creato nel cloud in questo giro. Restano quelli del giro I (già elencati in `qa-giro-i.md`):
- Sessione di gioco creata dal GM «Fabio Gatti»: codice **E86D9732** (ancora attiva con il giocatore «QA-I Bacchette»). In questo giro ho aggiunto una riga al registro dei tiri (il persistente della riga 4c).
- Personaggio **«QA-I Bacchette»** (id `qai-gm-wand`) nell'account «Sacrifar».
- Creatura **«Pitborn Adept»** nel bestiario dell'account «Fabio Gatti».
- I personaggi `qai2-…` stanno solo nei profili Playwright dello scratchpad (localStorage di prova, non nel cloud).
- Due server Vite (5181 e 5182) lasciati in ascolto sulla nuova base: li chiude chi vuole liberare le porte.

## Cosa non è verificato

- Riga 4d: pulsante «Danno persistente» di una munizione elementale.
- Riga 7: modali realmente impilati e la «x» a 375 px.
- Riga 6 a 375 px: passo «Aggiungi» dell'editor.
- Riga 4c a 375 px.
- Nessuna prova su Safari/iOS (non richiesta).
