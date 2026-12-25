# Fix dei rilievi del QA E1-6

Base: `origin/lavoro/migliorie-6` dopo l'unione di #326. Branch `claude/fix-qa-e1-6`. Rilievi in [qa-e1-6.md](qa-e1-6.md): il residuo del punto 1, la nota sulle carte delle armi e le quattro osservazioni fuori lista. Corretti tutti e sei.

## 1. «Ricordare Conoscenza»

Il nome dell'azione nell'app è **«Ricordare Conoscenza»** (`translations.ts`, `GLOSSARIO-IT.md`). La descrizione del bastone Superiore non era l'unica diversa: **77 occorrenze** (2 in commenti) in 13 file.

| Forma sbagliata | Quante |
|---|---|
| «Richiamare / Richiamando Conoscenza/e» | 16 (compresa la descrizione del bastone Superiore) |
| «Rievocare Conoscenze» | 3 |
| «Ricordare Conoscenze» (plurale) | 54 |
| «Ricordi Conoscenze» (plurale) | 3 |
| «Recuperare Conoscenze» (una scelta in `it.ts`) | 1 |

Restano giuste le forme coniugate al singolare («Ricordi Conoscenza», «Ricorda Conoscenza»). Non è il nome dell'azione, e resta, «recuperare conoscenze dimenticate» (una frase in `translations.ts`).

**Glossario:** nuova voce `ricordare-conoscenza` in `glossario-vietati.json`. In più un caso in `glossarioVietati.test.ts` la applica anche ai moduli `.ts` e ai componenti, che le raccolte esistenti non leggono.

## 2. Spunte sulle carte: «Riponi», poi impugna di nuovo

**Perché restavano accese.** Il riallineamento di #325 cercava le spunte di carta nell'elenco **della scheda**. Quelle proprie di una carta (il Colpo di ritorno, che è un tratto; il d6 dell'Arco del Giuramento, che è scritto nell'arma) in quell'elenco non ci sono, e le lasciava stare: «le riallinea la finestra dell'arma», avevo scritto. La finestra però le riallinea **solo quando si apre**. Con «Riponi» non si apre niente: la spunta restava accesa in memoria e tornava spuntata impugnando di nuovo.

**Correzione** (`armedTickSync.ts`): ogni spunta di carta è confrontata con le spunte **della sua carta**, costruite come per la finestra dei dadi (in mischia e da lancio). Se la carta non c'è più si spengono **tutte** le sue spunte; se non offre più una spunta, si spegne quella; se la offre con un altro identificativo, la segue. Così vale anche per la riga del bersaglio spenta a carta presente: il d6 non torna acceso riaccendendola. Non si toccano le spunte che né la carta di prima né quella di adesso avevano, né quelle delle finestre di incantesimi e impulsi.

## 3. Distanze in metri

- **Sfoglia → Stirpi:** «Velocità 25» → «Velocità 7,5 m».
- La guardia allargata ha trovato altri due punti con lo stesso difetto: la **finestra del Negromante** («… 25 ft», in tutte e due le lingue) e le **carte del tipo nel Mutaforma** (Were-creature: «+25 terra»).

**Guardia** (`distanzeInMetriIt.test.ts`): nei componenti e nelle pagine nessuna proprietà di velocità stampata così com'è (figlio di un elemento o pezzo di un template) e nessun «ft» composto, fuori dai rami inglesi e dai testi che passano da `convertFeetInItalianText`. **Non vede** un valore passato prima per una variabile, né altre distanze (gittata, portata, raggio): per queste ho fatto una ricerca a parte nei componenti, che non ha trovato valori stampati così come sono.

## 4. «Backswing» nel titolo del tiro

Il titolo leggeva solo `nameIt`; molte spunte hanno soltanto `sourceIt`, che la casella usa. Ora, quando il nome della spunta coincide con la sua fonte, il titolo legge lo stesso nome italiano della casella (`optionalRollStore.ts`). Vale per tutti i tratti delle armi con una spunta: Pugnalata alle spalle, Colpo di ritorno, Vigorosa (2° e 3° attacco), Giostra; e per ogni altra spunta fatta così. Il titolo del danno critico e triplo riporta solo i dadi, senza nomi di tratti. Nello stesso titolo c'era un altro nome inglese: con la Furia dello Spirito il nome del Colpo aveva « (Ghost Touch)» anche in italiano; ora è «(Tocco Spettrale)», il nome della runa. «MAP» resta, perché l'interfaccia italiana lo usa.

## 5. Pulsante tagliato nello zaino

La regola generale `.gear-item { width: 100% }` (in fondo a `desktop.css`) si sommava al rientro di 16 px delle righe dentro un contenitore. Aggiunto `width: auto` nella regola del rientro, nello stesso file. Il difetto c'era anche a 1440.

## 6. Resto delle monete

Gli acquisti passavano da `deductCurrency`, che trasformava tutto in monete di rame e ricomponeva dal platino: a ogni spesa il borsellino veniva rimescolato. La spesa rapida (`spendCoins`) seguiva già la regola dell'utente del 2026-11-20. Ora **anche gli acquisti la usano**: il prezzo si paga nelle sue monete (mo, poi ma, poi mr); la moneta che manca si cambia dalla più vicina tra le più grandi; il resto resta nelle monete piccole; le altre non si toccano. Se non bastano le più grandi si usano le più piccole; se il totale non basta, l'acquisto è rifiutato come prima.

| Borsellino | Prezzo | Prima | Ora |
|---|---|---|---|
| 15 mo | 0,2 mo | 1 mp, 4 mo, 8 ma | 14 mo, 8 ma |
| 3 mo, 25 ma | 1 mo | 4 mo, 5 ma | 2 mo, 25 ma |
| 120 mr | 1 mo | 2 ma | 20 mr |

Riguarda tutti gli acquisti che usano quella funzione: armi, rune, armature, scudi, equipaggiamento e oggetti personalizzati. Vendite e doni aggiungono monete e non cambiano.

### Rune: scendere non rimborsa (revisione)

C'era già: nelle finestre di armature e scudi, sostituire una runa Resiliente o Rinforzante con una **più economica** dava un costo negativo, «Compra» restava acceso e restituiva **tutta** la differenza (nei test: 49.100 mo dalla Resiliente più alta alla prima, 7.925 mo per lo scudo dalla Rinforzante 5 alla 1). Regola (verificata dal revisore sul GM Core, riferita dal coordinatore): aumentare una runa costa la differenza di prezzo; per scendere non c'è una regola (togliere una runa è un trasferimento con Artigianato, e vendere vale metà prezzo solo con un compratore).

Ora, come per Potenziamento e Colpo:
- il costo si calcola **solo se la runa nuova è più alta** nella sua tabella; scendere costa 0 e non rimborsa. Se insieme si compra altro (un materiale, una runa di proprietà), quel prezzo si paga intero;
- in tutte e tre le finestre «Compra» è spento con un costo di zero o meno («Salva senza pagare» salva comunque la scelta);
- `deductCurrency` con un costo di zero o meno lascia il borsellino com'è. Nessun altro chiamante contava sul rimborso: i prezzi di oggetti, armi, armature e scudi del catalogo non sono negativi, e potenziamento, colpo, rune di proprietà e materiale non scendono sotto zero. Per gli oggetti personalizzati il prezzo **salvato** è limitato a zero o più, mentre l'acquisto riceve il valore del modulo com'è: un numero negativo scritto a mano ora non dà più soldi.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. La regola è in `desktop.css`, il file che governa l'inventario a tutte le larghezze, accanto al rientro che causava il difetto; senza `!important`.
- Elementi toccati: `.container-contents .gear-item` (le righe dentro un contenitore, tab Equipaggiamento). Pulsante interessato: `.gear-remove-btn`.

Larghezze in px (`getBoundingClientRect()` nel pannello browser, scheda di prova con il Cordone della Fortuna nello zaino). **Le altezze non le ho misurate**; non ho usato il kit degli scatti.

| elemento | 1440 prima (L) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.container-contents .gear-item` | 847 | 831 | 323 | 308 |
| `.container-contents` (riquadro) | 866 | 866 | 343 | 343 |
| `.gear-remove-btn` | 24 | 24 | 44 | 44 |

Bordo destro, riga contro riquadro:

| Larghezza | Prima: riga / riquadro | Dopo: riga / riquadro | Pulsante «Rimuovi dal Contenitore» dopo |
|---|---|---|---|
| 375 | 377 / 371 (fuori di 6) | 346 / 355 | 344, dentro |
| 1440 | 1394 / 1387 (fuori di 7) | 1378 / 1387 | 1317, dentro |

A 375 la pagina non scorre in orizzontale (schermata guardata dopo la correzione). Il server di sviluppo serviva la copia vecchia del CSS: le misure «dopo» sono state prese dopo averlo riavviato.

## Test visti rossi prima del fix

Nella stessa corsa **15 rossi su 68** in cinque file:
- `armedTickSync.test.ts` 3: «Riponi» e impugna di nuovo con il Colpo di ritorno e con il d6 dell'Arco (la sequenza esatta, con `stowWeaponCopy` e `wieldExistingWeapon`, le funzioni dei pannelli); riga del bersaglio spenta a carta presente;
- `glossarioVietati.test.ts` 2: 51 occorrenze nei testi e 15 nei moduli e componenti;
- `distanzeInMetriIt.test.ts` 1: 12 segnalazioni, 3 delle quali falsi positivi della prima versione (la condizione a sinistra di `&&`, e un testo che passa da `convertFeetInItalianText`), tolti correggendo la guardia;
- `weaponTraitTickNames.test.ts` 5: i cinque titoli in inglese;
- `currency.test.ts` 4.

Dopo la revisione, altri **2 rossi su 38**: la carta sparita che lasciava accesa una spunta non elencata, e il «(Ghost Touch)». Il caso del costo negativo di allora (la differenza aggiunta al borsellino) è stato poi sostituito dal requisito qui sotto.

Seconda revisione, rune: **8 rossi** (`RuneDowngradeCost.test.tsx`, che monta le finestre vere: armatura e scudo che scendono, scendere cambiando materiale, le tre condizioni del pulsante; `currency.test.ts`, due costi negativi). Riscritto perché è cambiato il requisito: «un prezzo negativo restituisce la differenza» → «zero o meno: borsellino invariato». Nella stessa passata le ultime forme «Ricordare Conoscenze» rimaste in quattro file di test e di verifica.

Il punto 5 è un aspetto: il «rosso» sono le misure di prima. Nei test delle spunte di #325 ho sostituito una carta finta con quelle vere (il Pugno con il veleno delle Fasce dell'Anfisbena), perché il riallineamento ora guarda le carte della scheda.

## Verifiche

In sequenza e a `maxForks=2`.

**Prima della revisione** (a8a9143f1):
- **Test pertinenti:** 240 file (moduli toccati e test che citano la Conoscenza). 236 nella configurazione principale: 5007 passati, 1 saltato. I 4 esclusi da quella, con la configurazione isolata: 6 test, verdi.

**Dopo la revisione, sul codice finale:**
- **Test pertinenti a rune, pagamenti e finestre delle opzioni:** 72 file, tutti nella configurazione principale: 2325 passati, 1 saltato.
- **test:guardie** verde in 170 s: principale 61 file, 3679 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test.
- `archetype-testmatrix.audit.test.ts` (una frase cambiata, non è nelle guardie), da solo con la configurazione audit: 12 verdi. La corsa riscrive `docs/audit/archetype-testmatrix.md` e ne toglieva anche una riga non legata a questo lavoro (il file in repo era indietro): ho annullato la rigenerazione e corretto a mano solo la frase sulla Conoscenza.
- **check:delegato** `--base origin/lavoro/migliorie-6` (senza `--audit`): verde, `tsc -b` 0 errori, eslint 0 problemi su 28 file, 20 file di test cambiati. La base non è avanzata.
- Suite completa, build, audit completo degli effetti e `test:isolated` per intero: non lanciati.

**Browser** (italiano, schede di prova poi cancellate):

| Prova | Larghezza | Esito |
|---|---|---|
| Colpo di ritorno acceso sulla carta → «Riponi» | 1440 | nessuna spunta accesa |
| Impugnato di nuovo da «+ Aggiungi arma» → «Aggiungi gratis» | 1440 | casella spenta |
| Riaccesa, tiro per colpire dalla finestra | 1440 | titolo «Attacco: Ramo Deviante (+1 Colpo di ritorno)», casella poi vuota |
| «Compra (0.2 mo)» sul Pugnale con 15 mo | 1440 | restano 14 mo e 8 ma |
| Sfoglia → Stirpi → Anadi | 1440 | «Velocità 7,5 m» |
| Zaino con un oggetto dentro | 375 e 1440 | vedi «Misure CSS» |
| Dopo la revisione: «Opzioni armatura», da Resiliente suprema a Resiliente | 1440 | «Compra (0 mo)» spento («Nessuna nuova runa da acquistare»); «Salva senza pagare» salva la runa, monete invariate (30 mo, 12 ma) |
| Dopo la revisione: «Opzioni scudo», dalla quinta runa Rinforzo alla Minore | 1440 | «Compra (0 mo)» spento |

## Checklist

1. **Test rosso prima del fix:** sì per i punti 1-4 e 6; per il 5 le misure di prima.
2. **Stringhe in entrambe le lingue:** nessuna chiave nuova. Cambiati testi italiani; il Negromante e il Mutaforma ora scrivono le distanze nell'unità della lingua.
3. **Nomi inglesi nell'interfaccia italiana:** il titolo del tiro non riporta più i nomi inglesi dei tratti.
4. **Slug e `_id`:** nessuna chiave di gioco cambiata; le carte si riconoscono con `itemKey`.
5. **Livello:** non applicabile.
6. **Righe inerti nel pannello:** non cambiano righe.
7. **Dati calcolati nell'inventario:** nessuno salvato; le spunte restano solo in memoria.
8. **Desktop e mobile:** spunte, titolo e monete sono logica comune; il CSS è misurato a 375 e 1440. Gli altri punti nel browser li ho provati solo a 1440.
9. **Doppia applicazione:** il riallineamento non lascia due spunte con lo stesso identificativo.
10. **Il report dice quello che fa il codice:** sì. Correggo quello che avevo scritto in #325 sulle spunte di carta (punto 2).
11. **Regola dal manuale:** per le monete vale la decisione dell'utente. Per le rune, la regola sul GM Core è quella verificata dal revisore e riferita dal coordinatore; non l'ho riletta io.
12. **Advisor:** a lavoro committato, prima delle corse pesanti. Ha portato a spegnere tutte le spunte di una carta sparita, alla ricerca sulle altre distanze (quella di prima non era partita), al controllo degli altri testi inglesi nel titolo del tiro (trovato il Tocco Spettrale) e al caso del costo negativo.
13. **Estensione ad altri casi:** glossario su testi, moduli e componenti; guardia delle distanze su tutti i componenti; titolo del tiro per ogni spunta con la sola fonte tradotta; acquisti da una sola funzione.
14. **Test di tutta l'area:** vedi «Verifiche».
15. **Tutte le strade dello stesso dato:** spunte (scheda, carte, finestre), monete (tutti i chiamanti di `deductCurrency`; spesa rapida).
16. **Collisioni e doppioni:** vedi il punto 9.

## Non verificato

- Telefono vero; interfaccia inglese nel browser.
- Nel browser, a 375, i punti 2, 3, 4 e 6.
- Nel browser: la sequenza «Riponi» con il d6 dell'Arco; il Negromante e il Mutaforma; la descrizione del bastone Superiore.
- Le descrizioni con il nome dell'azione corretto non le ho rilette una per una a schermo: la sostituzione è stata fatta sulle grafie esatte, file per file.
- Acquisti di rune, armature e scudi **pagati** nel browser (usano la stessa funzione): delle rune ho provato solo la discesa; salendo, il costo è coperto dai test sulle finestre. A 375 le finestre di armatura e scudo non le ho aperte.

## Seguiti (visti, non chiesti)

- Il pulsante d'acquisto scrive i decimali con il punto («Compra (0.2 mo)»).

## Da ricontrollare nel browser

- A 1440 e 375: «Colpo di ritorno» acceso sulla carta del Ramo Deviante, «Riponi», impugna di nuovo: casella spenta. Lo stesso con il d6 dell'Arco del Giuramento (riga accesa).
- A 375: tiro per colpire con la spunta di un tratto: il titolo è in italiano. A 1440: la stessa cosa con Vigorosa o Giostra.
- A 1440 e 375: Sfoglia → Stirpi, due o tre stirpi: velocità in metri. Finestra del Negromante (creazione dei thrall) e Mutaforma (carte del tipo).
- A 1440 e 375: oggetto dentro lo zaino: «Rimuovi dal Contenitore» intero.
- A 1440: acquisti con monete miste: 0,2 mo con 15 mo; una runa o un'armatura con solo platino; un acquisto con il totale insufficiente.
- A 1440 e 375: armatura con la runa Resiliente più alta, scegliere Resiliente: «Compra (0 mo)» spento; «Salva senza pagare» salva e le monete non cambiano. Lo stesso con la runa Rinforzante di uno scudo; salendo di runa si paga la differenza.
- A 1440: descrizione dei tre Bastoni delle Terre dei Sogni: «Ricordare Conoscenza».
