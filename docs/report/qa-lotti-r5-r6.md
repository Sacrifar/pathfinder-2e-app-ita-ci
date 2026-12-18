# QA lotti R5 e R6 (verifica di #268 e #269)

Base: `origin/lavoro/migliorie-6` a 610653d7d. Branch `claude/qa-lotti-r5-r6`. Server 5181 e 5182 riavviati dopo il checkout (erano fermi), dati rigenerati (invariati). IT. 1440 = emulazione 1024 di larghezza; 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

PG seminati nel localStorage del GM (5181): `qa0s-bespell` (Mago L10 con Bespell Strikes, Spada Lunga), `qa0s-warmage` (Mago L10 con War Mage Dedication, Bespell Strikes, Arcana of Iron, Secrets of Steel), `qa0s-ranger` (Ranger L8 con Point Blank Stance attiva, Friend to All, stirpe Fauno), `qa0r-pietra` (giro precedente).

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1a | Spunta di Bespell Strikes su ogni Colpo | OK | 1440 e 375 | Su Pugno e Spada Lunga: «Modificatori opzionali per un tiro · +1d6 Forza Colpi Incantati», casella spenta di default |
| 1b | Menu del tipo | OK | 1440 e 375 | Menu accanto alle posture con Forza/Acido/Freddo/Elettricità/Fuoco/Sonoro/Vitalità/Vuoto/Mentale/Spirituale/Veleno/Contundente/Perforante/Tagliente: scelto Fuoco → «+1d6 Fuoco Colpi Incantati», Freddo → «+1d6 Freddo Colpi Incantati» |
| 1c | Spunta consumata dopo il tiro dei danni | OK | 1440 | Spada Lunga: attacco, spunta armata (true), «Danno» → la casella torna spenta (false). Il registro del tiro: «Tiro del danno: Spada Lunga () (+1d6 Colpi Incantati (+1d6 ))» con parentesi vuote (anomalia 2). A 375 non riprovato |
| 2a | War Mage: spunta a d8 | OK | 1440 e 375 | «+1d8 Forza Colpi Incantati» |
| 2b | Seconda spunta Segreti dell'Acciaio | OK | 1440 e 375 | «+1d8 Forza Segreti dell'Acciaio [Solo sul colpo critico] (solo se: Colpi Incantati attivi)» |
| 2c | Promemoria della specializzazione critica | OK | 1440 e 375 | Acceso Segreti: «+1d8 dello stesso tipo, aggiunto dopo il raddoppio del critico e non moltiplicato; ottieni anche la specializzazione critica dell'arma (attiva l'opzione «Specializzazione critica» nella personalizzazione dell'arma e toglila a fine turno)» |
| 3a | Stonebane «o» | OK | 1440 e 375 | «+1d6 Flagello di Pietra (solo se: Tratto bersaglio: Costrutto o Tratto bersaglio: Terra)» |
| 3b | Friend to All «non … e non …» | OK | 1440 | Pannello situazionale → Modificatori opzionali: «+2 Circostanza – Diplomazia (Amico di Tutti; solo se: non: Tratto bersaglio: Umanoide e non: Tratto bersaglio: Fata)». Con stirpe non Fauno la voce dice «non valido: stirpe diversa, nessun effetto» (serve la stirpe Fauno, che ho impostato). A 375 il pannello situazionale non c'è |
| 3c | Point Blank Stance su arco corto | OK | 1440 e 375 | Arco Corto: «+2 Posizione a Breve Gittata (solo se: Bersaglio entro il primo incremento di gittata)»; nessuna riga sulle raffiche |
| 4 | Hint della Postura del Colpo di Pietra | OK | 1440 e 375 | «Finché sei in questa posizione puoi fare anche il suo Colpo: si aggiunge agli altri tuoi Colpi» |

Nessun overflow orizzontale (scrollWidth 1024 e 375).

## Anomalie fuori lista (una riga l'una, non indagate)
1. La spunta si legge «+1d6 Forza Colpi Incantati», non «Colpi Incantati (+1d6 forza)» come scritto nel brief: stesso contenuto, ordine delle parole diverso.
2. Registro del tiro dei danni con Bespell: «Tiro del danno: Spada Lunga () (+1d6 Colpi Incantati (+1d6 ))»: parentesi vuote dove ci si aspetterebbe il tipo di danno.
3. Il tipo di danno scelto nel menu (Fuoco, poi Freddo) resta memorizzato nel personaggio: `qa0s-bespell` parte ora da Freddo.

## Dati di prova (da cancellare)
Nuovi (localStorage GM, 5181): `qa0s-bespell`, `qa0s-warmage`, `qa0s-ranger`. Restano quelli dei giri K, L, L-2, L3, L4, R1, R2, R3, bombe, R4 (`qa0k-*`…`qa0r-*`, il mostro «QA Goblin», tiri nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Spunta consumata dopo il danno a 375; tiro del danno con il critico e Segreti dell'Acciaio acceso (totale); Friend to All a 375 (pannello assente nel layout mobile).
- Nessun `check:delegato`, nessun test: solo QA nel browser.
