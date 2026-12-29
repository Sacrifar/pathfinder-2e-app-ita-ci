# Resoconto della prova 2 (sensibilità del banco, dicembre 2026)

Quanti difetti veri del passato prenderebbe il banco, se tornassero nel codice? **6 su 33 per le voci del banco (18%).** La soglia per proseguire era 17 su 33 (50%) e non è raggiunta: anche l'estremo alto dell'intervallo (32%) ne resta sotto.

**Che cosa misura.** Il banco e i controlli del browser congelati a `7e368de2f`, cioè il codice di `875614c5c`. I miglioramenti del 29/12/2026 sono successivi e **non** sono contati. Per misurarli servono difetti diversi da questi 40: quelli usati qui hanno indicato che cosa correggere, quindi riprovarli darebbe una quota gonfiata.

## Quote

Misurato: rossi giudicati pertinenti sulle voci provate. Stimato: l'intervallo sulla popolazione da cui sono state estratte.

| Quota | Misurato | Stimato, intervallo al 95% | Popolazione | Previsione |
|---|---:|---:|---:|---:|
| **Banco** | **6 su 33, 18,2%** | 9,4–31,8% (da 8 a 27 difetti) | 85 | 14 su 33, 42% |
| **Browser** | **2 su 7, 28,6%** | 12,5–56,3% (da 2 a 9) | 16 | 5 su 7, 71% |
| **Insieme** | **8 su 40, 20,0%** | 11,9–31,7% (da 12 a 32) | 101 | 19 su 40, 48% |

- L'intervallo è quello ipergeometrico esatto a due code del metodo congelato (`4e6d4088f`, §4). Lo stesso calcolo sul primo campione ridà il valore già pubblicato, 5,7–24,1%.
- La popolazione sono le 101 voci dell'insieme N non estratte nella prima prova: 85 del banco e 16 del browser.
- Le 7 voci del browser sono poche: il loro intervallo è largo e non dice se la metà sia raggiunta.
- L'insieme A non è stato riprovato, quindi il «pieno stimato» della prima prova qui non si può calcolare.

## Per tipo di controllo

La previsione è quella corretta dopo la revisione delle patch e prima dei giri. Quella originale dava 15 al banco (C 1 invece di 0).

| Serve | Presi | Previsti | Rossi |
|---|---:|---:|---|
| B: quattro strati e proprietà | 4 su 17 | 6 | B182, B291, B340, B695 |
| S: situazioni | 1 su 10 | 6 | B066 |
| N: nomi e prerequisiti | 1 su 4 | 2 | B230 |
| C: comandi a schermo | 0 su 1 | 0 | |
| O: ordine, rimozione e ripresa | 0 su 1 | 0 | |
| **Banco** | **6 su 33** | **14** | |
| W: browser | 2 su 7 | 5 | B163, B295 |

**La previsione era troppo ottimista**, soprattutto sulle situazioni (1 invece di 6). Nel tipo B il totale è vicino (4 invece di 6), ma le voci sono altre: B291, B340 e B695 stavano fra quelle date quasi tutte per non prese, mentre B197, B287, B322, B491 e B765 erano fra le attese e sono rimaste verdi. I singoli tipi hanno troppo poche voci per una stima propria.

## Confronto con la prima prova

| | Prima prova, campione di N | Questa prova |
|---|---:|---:|
| Tutte le voci | 5 su 40, 12,5% (5,7–24,1%) | 8 su 40, 20,0% (11,9–31,7%) |
| Solo i giri del banco, sulle stesse 40 voci | 5 su 40, 12,5% | 6 su 40, 15,0% (7,9–25,7%) |
| Senza le voci del browser | 5 su 35, 14,3% (6,7–27,5%) | 6 su 33, 18,2% (9,4–31,8%) |

**Non si può dire che il banco sia migliorato, né che sia peggiorato.** Gli intervalli si sovrappongono quasi del tutto e differenze così piccole escono facilmente per caso (test esatto di Fisher: p = 0,55, 1,00 e 0,75 nelle tre righe).

Le due prove, inoltre, non sono uguali:
- **Voci diverse.** Sono due estrazioni dallo stesso insieme N, senza voci in comune.
- **Strumenti diversi.** Nella prima le voci del browser passavano solo dal banco. Qui contano anche `qa:lingua-layout` e `qa:flussi`, e i due rossi del browser vengono proprio da `qa:lingua-layout`. La seconda riga della tabella toglie questa differenza.
- **Banco diverso.** Da 9 a 15 strati, sempre su 57 PG.
- **Patch e giudizio di altri autori.** Nella prima le patch erano di Codex e il giudice era Gemini; qui sono sessioni Claude.
- **Voci non reinseribili.** Tre nel primo campione, contate come verdi; qui nessuna.

Il 29,3% della prima prova riguarda l'insieme A, scelto in un altro modo: non si confronta con queste quote.

## Come si è svolta

- **Estrazione:** 40 voci sulle 101, con l'algoritmo della prima prova e seme `20261227` ([campione.mjs](campione.mjs)). Nessuna cambiata dopo.
- **Assegnazione prima dei giri:** 33 voci al banco e 7 al browser, secondo la colonna «Serve» del registro.
- **Patch:** 40, ognuna con un testimone rosso con la patch e verde senza ([testimoni.md](testimoni.md)). Una sessione diversa le ha riviste e ne ha fatte correggere cinque prima del congelamento.
- **Congelamento:** `7e368de2ff842930a28dae6ff0991e6163a4a245`, con elenco, patch, testimoni e [previsione](previsione.md). Rispetto a `875614c5c` cambia solo questa cartella.
- **Partenza:** banco verde senza patch su 57 PG e 15 strati (run 52177761905, sul codice di `875614c5c`).
- **Giri del banco (28/12):** 40 interi in CI, uno per patch, comprese le parti Chromium. Per ognuno è stato verificato lo SHA pubblicato. Nessuno è caduto per l'infrastruttura e nessuno è stato rilanciato. I 34 verdi hanno la stessa copertura del giro di partenza.
- **Giri del browser (29/12):** `qa:lingua-layout` e `qa:flussi` interi per le 7 voci, uno alla volta. Prima un giro senza patch, verde. Stessa copertura in tutti.
- **Pertinenza:** giudicata due volte con la regola del metodo (§1, punti 7 e 8), la seconda da un giudice indipendente (vedi gli scostamenti). In tutti e due i giudizi gli 8 rossi sono pertinenti, con una riserva su B163.

Nessuna voce del banco è rossa solo nelle parti Chromium. Nessuna voce del browser è rossa nei giri del banco.

### Scostamenti dal metodo

Trovati scrivendo questo resoconto, dopo il primo giudizio.

- **Il primo giudice non era del tutto indipendente (chiuso dal secondo giudizio).** Il metodo (§1, punto 7) esclude chi ha scritto le patch e chi ha implementato il banco. La stessa sessione aveva invece rivisto le patch, scrivendo le cinque correzioni adottate (B014, B252, B287, B588, B685), e in precedenza aveva scritto uno dei contratti del banco misurato, quello sulla rimozione (C1). Per questo gli 8 rossi sono stati rigiudicati da un agente estraneo a banco, contratti e patch, che non ha letto il primo giudizio: **8 pertinenti su 8**.
- **Chi ha preparato ed eseguito la prova** aveva scritto in precedenza una versione del contratto su apertura e copie (C2). È stata scartata e quel commit non è nel banco misurato. Le patch sono state scritte senza aprire `src/certificazione/`.

**Effetto sul numero: nessuno.** Il secondo giudizio conferma la quota di 8 su 40. Le cinque patch corrette dal primo giudice sono tutte verdi, quindi su di loro non c'era niente da giudicare.

## I rossi

| Bug | Chi lo ha preso | Che cosa ha visto |
|---|---|---|
| B066 | Situazioni | Le condizioni concesse da altre non danno penalità, su 57 PG su 57 |
| B182 | Scelte, stato, apertura, oggetti | Velocità 35 invece di 30. Lo vedono solo 5 PG su 57 |
| B230 | Offerta dei talenti | Talenti non offerti per «Unknown prerequisite» |
| B291 | Comandi | Categorie dei talenti in inglese in «Sfoglia talenti», a 1440 |
| B340 | Comandi | «Lv.» al posto di «Liv.» |
| B695 | Comandi | Suggerimento «Available» in inglese nella finestra degli incantesimi, su 20 Bardi su 20 |
| B163 | `qa:lingua-layout` | Riga degli incantesimi che esce dallo schermo a 375 |
| B295 | `qa:lingua-layout` | Linguette tagliate nelle finestre di classe e di archetipo: 60 voci in 30 schermate |

Limiti di questi rossi:
- **B230:** il PG non si costruisce più, quindi molti strati e le parti Chromium non sono stati eseguiti. Conta solo lo scarto sui talenti non offerti.
- **B695:** preso solo per il testo inglese. Il contatore «2/3» sparito non lo ha visto nessun controllo.
- **B163, pertinente con riserva:** il messaggio nomina il contenitore e il testo di un altro pulsante, non la riga difettosa, che si riconosce solo dalla schermata. È stato preso perché la riga esce dallo schermo: la sovrapposizione dei testi, che è il difetto storico, non è tra i controlli di `qa:lingua-layout`.
- **B295:** il caso del Ladro a 375, usato come testimone, non è stato preso. Il rosso viene da altre classi e dagli archetipi toccati dalla stessa regola.

## I verdi

La causa è il primo ostacolo: quello che da solo basta a lasciare verde il giro. L'ha indicata chi ha giudicato, leggendo il codice dei controlli. È un'analisi, non una misura: solo una parte è stata verificata sulle schede e nessun giro è stato rifatto.

| Causa | Banco | Browser |
|---|---:|---:|
| Nessun PG esercita la regola | 10 | 1 |
| Il risultato non viene confrontato | 10 | 0 |
| La situazione non viene provata | 7 | 4 |
| **Totale** | **27** | **5** |

Spesso c'è un secondo ostacolo. Vale per 9 dei 10 casi del banco in cui manca il PG: aggiungere solo PG ne prenderebbe pochi. In quattro voci (B065, B249, B322, B765) il secondo ostacolo è un valore atteso calcolato con il codice dell'app.

### Banco

| Bug | Serve | Causa | Perché è rimasto verde |
|---|---|---|---|
| B009 | S | Situazione | Nessuna spunta viene spenta con una condizione attiva |
| B014 | C | PG | Nessun PG ha Raffica di Forza innata |
| B023 | S | Situazione | Morente viene aggiunto prima di Ferito e il massimo non si raggiunge |
| B038 | S | Situazione | Nessuna condizione viene mai tolta |
| B046 | S | Situazione | La scheda non viene montata con le condizioni attive |
| B065 | S | PG | Nessun effetto dei PG riguarda solo i Colpi |
| B086 | S | PG | Nessuna fonte dei PG mostra quell'etichetta |
| B100 | N | Confronto | Nei testi italiani non si cercano rese diverse dello stesso termine |
| B126 | B | Confronto | La scheda da telefono viene montata, ma nessuno cerca la taglia |
| B197 | B | Confronto | Il riquadro delle competenze nelle armature non viene letto |
| B249 | B | PG | Polvere Antica non è tra gli incantesimi dei PG |
| B251 | B | Confronto | Della finestra di dettaglio si confronta solo il titolo |
| B252 | B | Confronto | Delle opzioni di Sapere Profondo si legge solo il nome |
| B259 | B | PG | Nessun PG prende uno dei talenti con quel testo |
| B262 | B | Confronto | Il testo viene appiattito prima del controllo, quindi gli elenchi non si vedono |
| B271 | N | Situazione | Nessun posto occupato viene riaperto per confrontare l'offerta |
| B275 | N | PG | Nessun PG arriva a quel requisito con una Sapienza di terreno |
| B277 | O | Confronto | Il registro delle dedizioni non viene confrontato, né l'offerta che ne dipende |
| B287 | B | Confronto | Si controllano i talenti offerti, non quelli che mancano |
| B316 | S | Situazione | Nessuna cura viene applicata |
| B317 | S | Situazione | Nessun danno viene dato a chi è già Privo di sensi |
| B322 | B | PG | Nei PG controllati nessun incantesimo ha quella formula |
| B491 | B | PG | Nessun talento dei PG concede oggetti |
| B525 | S | Confronto | L'etichetta sbagliata è in italiano e non si confronta con il glossario |
| B588 | B | PG | I testi toccati non compaiono nelle schede dei PG |
| B714 | B | Confronto | Le sigle di una lettera e i suggerimenti dei gradi non vengono letti |
| B765 | B | PG | Non risulta un PG con un aumento seguito dall'addestramento nella stessa abilità |

### Browser

| Bug | Causa | Perché è rimasto verde |
|---|---|---|
| B268 | Situazione | Il selettore dei talenti a 375 non viene mai aperto con i filtri aperti |
| B351 | Situazione | Le schermate si aprono solo a 1440 e 375, il difetto è a 768 |
| B359 | Situazione | La scheda Incantesimi dell'unico PG adatto non viene mai analizzata senza finestre sopra |
| B368 | Situazione | Nel selettore non viene mai scelto un talento, quindi manca il dettaglio |
| B685 | PG | Nessuna scheda di prova ha Slot Diviso |

## Note obbligatorie

- **B014, scelta che rende la voce più difficile.** Registro e metodo congelato descrivono il sintomo sulla riga del repertorio, ma nel codice di allora lì il selettore funzionava. La patch tocca solo la riga innata. La decisione è del coordinatore, presa prima dei giri e senza conoscere risultati.
- **B100, patch ricostruita.** Le rese di allora non si leggono più nella storia del codice. I termini sono quelli del registro, le parole divergenti le ha scelte chi ha scritto la patch.
- **Righe con più difetti.** Per molte è stata rimessa una parte sola, segnata «Parte» in [testimoni.md](testimoni.md). Un verde riguarda quella parte.

## Limiti

- La quota vale per i difetti dell'insieme N della prima prova: quelli del registro che riguardano i PG pilota, Ladro e Bardo. Non dice quanti difetti prenderebbe il banco su altre classi.
- Le cause dei verdi vengono dalle stesse 40 voci: dicono che cosa manca, non quanto prenderà il banco corretto.
- Dopo questa prova restano 61 voci di N mai estratte. Una nuova misura può partire da lì, se chi corregge il banco non le ha usate come guida.

## Esito per voce

I numeri dei run sono quelli del repo della CI.

| Bug | Serve | Assegnata a | Run del banco | Banco | lingua-layout | flussi | Pertinenza |
|---|---|---|---|---|---|---|---|
| B009 | S | banco | 52278430376 | verde | | | |
| B014 | C | banco | 52200139288 | verde | | | |
| B023 | S | banco | 52206135291 | verde | | | |
| B038 | S | banco | 52249061802 | verde | | | |
| B046 | S | banco | 52277454838 | verde | | | |
| B065 | S | banco | 52242196496 | verde | | | |
| B066 | S | banco | 52266281873 | rosso | | | pertinente |
| B086 | S | banco | 52220138078 | verde | | | |
| B100 | N | banco | 52231426876 | verde | | | |
| B126 | B | banco | 52246512765 | verde | | | |
| B163 | W | browser | 52309913798 | verde | rosso | verde | pertinente, con riserva |
| B182 | B | banco | 52194438549 | rosso | | | pertinente |
| B197 | B | banco | 52206655522 | verde | | | |
| B230 | N | banco | 52297179815 | rosso | | | pertinente |
| B249 | B | banco | 52296833807 | verde | | | |
| B251 | B | banco | 52232316080 | verde | | | |
| B252 | B | banco | 52253791273 | verde | | | |
| B259 | B | banco | 52301567887 | verde | | | |
| B262 | B | banco | 52260364277 | verde | | | |
| B268 | W | browser | 52326365756 | verde | verde | verde | |
| B271 | N | banco | 52224363037 | verde | | | |
| B275 | N | banco | 52237520815 | verde | | | |
| B277 | O | banco | 52217322414 | verde | | | |
| B287 | B | banco | 52200351243 | verde | | | |
| B291 | B | banco | 52237747032 | rosso | | | pertinente |
| B295 | W | browser | 52329913405 | verde | rosso | verde | pertinente |
| B316 | S | banco | 52253179260 | verde | | | |
| B317 | S | banco | 52291650824 | verde | | | |
| B322 | B | banco | 52284351777 | verde | | | |
| B340 | B | banco | 52260061196 | rosso | | | pertinente |
| B351 | W | browser | 52321595176 | verde | verde | verde | |
| B359 | W | browser | 52304039455 | verde | verde | verde | |
| B368 | W | browser | 52314175160 | verde | verde | verde | |
| B491 | B | banco | 52223882325 | verde | | | |
| B525 | S | banco | 52213196039 | verde | | | |
| B588 | B | banco | 52194236314 | verde | | | |
| B685 | W | browser | 52320219983 | verde | verde | verde | |
| B695 | B | banco | 52272646819 | rosso | | | pertinente |
| B714 | B | banco | 52284913435 | verde | | | |
| B765 | B | banco | 52211717756 | verde | | | |
