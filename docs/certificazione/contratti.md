# Contratti del banco: progetto

Bozza del coordinatore, 2026-12-21, base `lavoro/migliorie-6` (`225917bae`). Prosegue [progetto-banco.md](progetto-banco.md) §2.5 e [prova-resoconto.md](prova-resoconto.md), «Conclusioni».

## 0. Perché

La prova L12 e il dato a parte (verdi sul banco di oggi) mostrano che i difetti sfuggiti non mancano di controlli scritti male. Sfuggono per quattro motivi ricorrenti:

1. **Il caso non viene mai costruito.** Esempi: PG sempre a PF pieni, nessuna armatura indossata, nessun talento con due genitori, posti sempre riempiti al livello del PG.
2. **Il controllo confronta con il produttore che la patch rompe.** Succede quando l'atteso è calcolato dalla stessa funzione dell'app, oppure il confronto è «ripreso contro originale» e mai «tolto contro mai preso».
3. **L'apertura nasconde il difetto.** `prepareStoredCharacter` converte gli `_id` in slug e rigenera le voci concesse. Un controllo fatto prima dell'apertura non vede ciò che vede la scheda, e viceversa.
4. **Il comando dell'interfaccia non passa dal banco.** Un esempio è «Svuota» (`clearFeatSlotType`), che il banco non chiama mai.

Un **contratto** è una proprietà che vale per **ogni voce di un insieme generato** (registro, dati, posti dei copioni), senza valori attesi scritti a mano. È rosso quando una voce la viola. Le proprietà del §2.5 restano, e i contratti le estendono dove la prova ha mostrato i buchi.

## 1. I contratti

| # | Contratto | Insieme | Motivi coperti |
|---|---|---|---|
| K1 | **Annullare al passo.** Per ogni passo del copione che aggiunge una voce, e per ogni comando di rimozione che la UI offre su quella voce (togli, Svuota, cambio di sottoclasse, cambio della scelta), la rimozione applicata a `passo.dopo` dà `passo.prima`, tolti i volatili. Non si rigioca il copione: in modalità builder i talenti presi dopo, che avevano la voce come prerequisito, restano, quindi il confronto va fatto al passo. Si rigioca solo per le caselle condizionali: se la condizione diventa falsa, il salvataggio deve equivalere a non aver mai risposto. | ogni passo dei PG del piano; ogni casella con condizione | 1, 2, 4 |
| K2 | **Concessione condivisa.** Una voce concessa da due genitori: con A, con B, con A+B, togliendo A e togliendo B. Una voce resta finché resta un genitore. | **scenari dedicati** fuori dai PG del piano, almeno uno per tipo di concessione (GrantItem, scelta, sottoclasse, racket, Truffatore Mistico). Il piano a seme non cambia: un test verifica che i 57 copioni restino identici, per non rimescolare atteso, copione del browser e confronto con L12 | 1, 4 |
| K3 | **Apertura commuta.** Ogni passo delle proprietà (su/giù, copie, togli/rimetti) si ripete anche sulla forma riaperta (`apri` prima e dopo il passo), con gli stessi derivati. Lo stesso vale partendo da un salvataggio **minimo**, senza le voci che la scheda rigenera. I tipi di voce rigenerabili sono dichiarati in `tipiDiVoce.ts`, mai misurati sull'app: se è già rotta, la misura nasconde il difetto. I tipi senza percorso di rigenerazione non si provano: si dichiarano in `eccezioni.json`. | ogni voce concessa di un tipo rigenerabile | 3 |
| K4 | **Copia manuale a ogni livello.** Per ogni concessione si aggiunge una copia manuale a più livelli: prima della fonte, alla soglia, dopo e al 20°. La concessione deve valere al proprio livello in ogni caso e sopravvivere alla rimozione della copia. Prima di C2 la copia stava solo al 20°. | ogni voce concessa | 1, 3 |
| K5 | **PG speso.** Su/giù, salti, ricarica e togli/rimetti si ripetono su un PG con stato speso: PF e PF temporanei, focalizzazione, slot, condizioni con valore, usi giornalieri. Lo stato non derivato deve restare quello di prima (regola dell'utente: scendere di livello non cura). | uno stato speso per PG generato col seme | 1 |
| K6 | **Offerta indipendente dal livello corrente.** Per ogni posto si prende `passo.prima` due volte: con il solo `level` portato a 20 e al livello del posto. Elenco offerto e verdetto dei prerequisiti devono coincidere. Non si usa il PG finito: i talenti presi dopo cambierebbero l'offerta. Ogni sotto-casella di tipo talento non offre voci sopra il livello del posto. Se nei dati ha una condizione, la scheda che la soddisfa deve mostrarla e l'altra no: il banco legge da sé `feat:` e `feature:`, una condizione di altra forma dà errore. Per `feat:` conta anche dove sta il talento nominato: più in basso, allo stesso livello, dato da un altro talento, sopra il posto. | ogni posto dei copioni; ogni talento dei dati con casella di tipo talento | 1 |
| K7 | **PG equipaggiato.** Per ogni categoria di armatura e d'arma si equipaggia un oggetto. CA e colpire usano il grado mostrato per quella categoria (invariante). I valori passano poi all'oracolo, che calcola già la CA con l'armatura (`oracolo/calcola.ts:150`). | PG del piano × categorie | 1 |

**Oracolo:** nessuno nuovo. K1-K6 sono invarianti, K7 usa l'oracolo di #819. L'oracolo oggi è fuori dal giro del banco (`CERT_ORACOLO`), quindi K7 dipende dal lotto «oracolo nel giro».

K1 e K5 vanno anche combinati: annullare un passo su un PG speso non deve lasciare residui di stato (focalizzazione, usi giornalieri). Fatto in C2, in `rimozione.ts`.

## 2. Fuori da questo lotto (lotti propri)

I seguenti buchi vengono dalla stessa diagnosi, ma non sono contratti di stato:

- **Atteso indipendente dal produttore.**
  - Le spunte delle situazioni oggi si confrontano con `getCourageousAnthemModifiers` e simili (`tiriSituazioni.ts`). Vanno confrontate con il testo dell'atteso, compresi dadi e destinatari, scritto da chi non legge il codice.
  - I danni degli incantesimi vanno confrontati con i JSON grezzi (`oracolo/datiGrezzi.ts`).
  - È il buco più grave: una patch sul produttore non può mai diventare rossa.
- **Situazioni incrociate.**
  - Il prodotto condizioni × abilità d'iniziativa.
  - Righe inerti: ogni riga deve cambiare almeno un tiro.
  - Doppioni per significato, non per id.
- **Prerequisiti su tutto il dizionario.**
  - Il lettore indipendente di `banco/prerequisiti.ts` va esteso a «and» e «A or B».
  - Va costruita una matrice sopra e sotto la soglia su tutti i talenti dei dati, non solo su quelli in tabella.
- **Oggetti.** Estende K7, che prova solo il grado per categoria.
  - **Rune fondamentali.** Potenza sull'arma (colpire) e sull'armatura (CA), Colpo (dadi del danno), Resilienza (TS). Ogni grado di runa, su ogni arma e armatura dei PG equipaggiati.
  - **Rune di proprietà.** Danni aggiunti, resistenze, effetti situazionali: con le stesse regole del pannello situazionale. Il numero massimo per oggetto dipende dalla runa di potenza.
  - **Penalità d'armatura.**
    - Penalità di prova sulle abilità di Forza e Destrezza, ma non sulle prove con il tratto attacco (PC righe 20846-20847).
    - Forza minima, che toglie la penalità.
    - Penalità di Velocità.
  - **Tratti e specializzazione delle armi.** Accurata, propulsiva, da lancio, agile sulla penalità per attacchi multipli. Specializzazione nelle armi per grado.
  - **Oracolo.** Oggi non modella penalità e Forza minima (`oracolo/calcola.ts:185`). La sessione dell'atteso deve estenderlo dai manuali, senza leggere il codice dell'app.
  - **Insieme.** Le rune e le armature dei dati per categoria, non solo quelle dei copioni. Ogni PG ne prova una per categoria.
- **Nomi.**
  - Corrispondenza uno a uno fra nomi italiani e voci su tutto il dizionario.
  - Il glossario fa da oracolo per le famiglie di nomi.
  - Nelle etichette dei tiri non devono comparire atomi grezzi né la fonte ripetuta.

## 3. Lotti

Ogni lotto ha al massimo tre voci.

| Lotto | Voci | File | Dipende da |
|---|---|---|---|
| C1 rimozione | K1 (anche il comando «Svuota», `clearFeatSlotType`, che oggi il banco non chiama), K2 | `src/certificazione/contratti/rimozione.ts`, `contratti/scenari.ts`, test | |
| C2 apertura e copie (**fatto**) | K3, K4, K1 su un PG speso | `contratti/apertura.ts`, `contratti/copie.ts`, `contratti/tipiDiVoce.ts`, `contratti/rimozione.ts`, test | C1 |
| C3 stato e offerta | K5, K6 | `contratti/stato.ts`, `contratti/offerta.ts`, `banco/azioni.ts` (azione «spendi»), test | |
| C4 oggetti | K7 | `contratti/oggetti.ts`, `banco/azioni.ts` (azione «equipaggia»), test | C3 per `azioni.ts`; oracolo nel giro |

C1 e C3 si possono fare in parallelo. C2 viene dopo C1, C4 dopo C3.

**Limiti di C2, da chiudere:**
- **Copie a mano di K3.** Nella versione per quattro classi `apertura.ts` e `copie.ts` usano `concessa` anche per le voci proprie del background.
- **Elenco `RIDATE`**. La versione per quattro classi confronta le voci rigenerate a partire dalle configurazioni di `classi.json`. Per lo stato di integrazione e le prove mancanti vedi [banco classi](../report/banco-classi-codex.md).

**Limiti noti di K3 e K4 con Jalmeri Heavenseeker Dedication.** Nessuno dei 57 PG del pilota ce l'ha. Un PG che la prendesse potrebbe dare questi rossi:
- **K3, salvataggio minimo, Dedizione prima e altra fonte di Qi Spells dopo, allo stesso livello o più in basso.** Finché la casella non ha una risposta, il Qi Spells della Dedizione resta, ma se manca dal salvataggio non torna. È il comportamento voluto: il rosso è falso.
- **K3, salvataggio minimo, Student of Perfection al 2° e poi Jalmeri al 4° (B903, corretto).** Era un difetto reale. Senza Qi Spells salvato la riapertura concedeva prima quello di Jalmeri e poi recuperava quello di Student. Ora viene ricostruito prima quello di Student, unico, e Jalmeri offre la scelta alternativa. Prova sulla scheda in `CharacterSheetPage.innatiTalenti.dom.test.tsx`.
- **K4, copie.** Qi Spells è ripetibile, quindi il banco aspetta due voci attive. Con un'altra copia al 4° o più in basso la Dedizione non dà la sua: il rosso è falso.

**Limite noto di K6.** La casella di Cultural Adaptability e di Officer's Education non sta nelle regole grezze: se l'analisi dell'app la perde del tutto, il catalogo salta i due talenti senza errori.

**Errori noti del catalogo.** `VUOTE_NOTE` in `contratti/catalogo.ts` scusa tre domande senza risposte, difetti veri ancora aperti: Awakened Power e Greater Awakened Power (B1736), Ascended Dragonet Heritage (B1737). Ogni voce vale per una casella sola. Quando la casella ha risposte, o non compare più, la prova diventa rossa e chiede di togliere la voce.

**Aggiornamento del 30 dicembre 2026.** Il piano condiviso da strati e contratti conta 87 PG (57 del pilota, 8 vari, 10 Chierici e 12 Guerrieri). L'ordine e il numero sono in `src/certificazione/classi.json`. K7 per le classi senza tabella separa le misure che richiedono la classe. [Ricetta per la prossima classe](aggiungere-una-classe.md).

**Ordine dopo i contratti (decisione dell'utente, 2026-12-21).**
- **Dopo C1-C4 si passa a Chierico e Guerriero**, la prima coppia della fase 3 di [piano-oltre-pilota.md](piano-oltre-pilota.md), partendo da B828. I lotti del §2 vengono dopo.
- **Il motivo.** Costruendo il banco (L0-L11) sono emersi 50 difetti veri dell'app. La validazione (L12 e dato a parte) non può trovarne, perché reinserisce difetti già corretti: misura il banco, non l'app. La resa sta quindi nel costruire classi nuove come la UI.
- **Il campione di misura del §5 viene prima** di Chierico e Guerriero, subito dopo il deploy (decisione dell'utente, 2026-12-27; prima girava in parallelo).
- **Dopo la coppia vengono i lotti del §2**: prima l'atteso indipendente, poi le situazioni, i prerequisiti e i nomi. Il lotto oggetti viene dopo C4, perché usa la sua azione «equipaggia». La sua parte d'oracolo, scritta dalla sessione dell'atteso, può partire subito.

## 4. Regole per chi implementa

1. **I contratti restano generici.** Questo progetto è nato leggendo le patch delle fughe, quindi non è cieco sui bug. Chi implementa invece deve esserlo: non apre `prova-metodo.md` né le patch di `docs/certificazione/prova/` (regola del §3 di progetto-banco), e il brief non cita i bug.
2. **Ogni contratto ha una prova positiva.** Un difetto sintetico iniettato con `vi.mock` lo fa diventare rosso, senza riprodurre un bug storico. Senza prova positiva il contratto non conta. Il banco gira senza isolamento, quindi la prova segue la regola di L9: `vi.doUnmock` e `vi.resetModules` nell'`afterAll`.
3. **Costo.** K1 al passo non rigioca il copione: una rimozione e un confronto per passo, circa 100 per PG. Solo le caselle condizionali rigiocano. Le altre stime vanno misurate in CI nel primo lotto. Il campionamento non è ammesso, salvo eccezione dichiarata in `eccezioni.json`.
4. **Due verifiche diverse.**
   - **Non regressione sulle fughe note.** Si riapplicano le patch verdi del dato a parte che rientrano nei motivi 1-4, e devono diventare rosse. Non è una misura: i contratti nascono da quelle patch.
   - **Misura vera.** Si usa un campione nuovo, estratto col seme dalle voci N di `prova-metodo.md` mai estratte. Lo esegue una sessione che non ha implementato.

## 5. Punto di controllo verso l'80% (deciso dall'utente, 2026-12-21)

**Conto sull'insieme A** (58 voci), nel caso in cui ogni lotto funzioni come previsto:

| Passo | Rossi in A | Quota |
|---|---:|---:|
| Banco congelato (L12) | 17 | 29% |
| + aggiunte arrivate dopo il congelamento (dato a parte, 4 rossi da giudicare) | 21 | 36% |
| + contratti K1-K7 | 28 | 48% |
| + atteso indipendente, situazioni, prerequisiti, nomi (§2) | 37 | 64% |

**Cosa manca per arrivare a 47 su 58:**
- un lotto per i comandi a schermo (6 voci, oggi 0);
- un lotto per le scelte interne alle dedizioni;
- la diagnosi delle altre voci verdi.

**Tetto.** Circa 6 voci restano fuori dalla portata del banco: le voci che si vedono solo nel browser, quelle senza nessun controllo e quella non reinserita. Il massimo raggiungibile è quindi circa il 90%.

**Perché A non basta.** I lotti nuovi nascono dalla lettura delle fughe di A, quindi i rossi su A misurano la non regressione, non la sensibilità del banco.

**Banco e QA nel browser, ciascuno con il suo pezzo (decisione dell'utente, 2026-12-21).** La certificazione di una classe ha due parti, misurate ciascuna sul proprio insieme:
- **il banco** (vitest, CI) prende ciò che si legge senza un browser vero: numeri, scelte, salvataggio, testi e comandi montati in happy-dom;
- **il QA nel browser** prende ciò che si vede solo nel browser: impaginazione, larghezze 375/768/1440, testo tagliato, fuoco, stampa. Va scritto come copione ripetibile, non come giro a mano: l'estensione di `scripts/qa/certificazione.mjs` (L10), con controlli che falliscono. Solo così lo si può misurare con le patch, come il banco.

Ogni bug del campione si assegna **prima** dell'esecuzione, nella colonna «Serve» del metodo, a uno dei due. Una patch che solo il browser può vedere non si fa girare sul banco: entra nella misura del QA. Così non si spendono giri del banco su voci che non può vedere per costruzione.

**Il punto di controllo.**
1. Si implementano i contratti (C1-C4). Poi si fa la misura nuova (punti 2 e 3), **prima** di Chierico e Guerriero (§3) e subito dopo il deploy, non più in parallelo (decisione dell'utente, 2026-12-27).
2. Si estrae un **campione nuovo**, piccolo, col seme dalle voci N di `prova-metodo.md` mai estratte. Ogni voce si classifica banco o browser prima di partire.
3. Si misurano due quote, da una sessione che non ha implementato, con il protocollo L12 e i rossi giudicati da Gemini:
   - quota del **banco** sulle voci del banco, con giri del banco in CI;
   - quota del **QA** sulle voci del browser, con il copione del browser. Se il copione non c'è ancora, queste voci si dichiarano «da misurare» e non si contano.
4. **Se la quota del banco è almeno il 50%,** si prosegue con gli altri lotti del §2, con i comandi a schermo, con le scelte delle dedizioni e con il copione del browser.
5. **Se è sotto il 50%,** ci si ferma e si ridecide con l'utente: soglie diverse per tipo di controllo, oppure una certificazione limitata a numeri, scelte e salvataggio.

Il traguardo dell'80% vale per **banco e QA insieme** sulle voci del campione.

### Controlli generali sul catalogo

I sei file in `src/certificazione/generali/` girano nella CI ordinaria. Usano JSON grezzi, glossario e casi minimi per verificare tipi e selettori, spiegazioni dei prerequisiti, guarigione da zero, spese dopo la ricarica a massimo zero, italiano e addestramenti concorrenti. Ogni prova introduce anche un guasto in memoria. Gli scarti ammessi sono puntuali in `generali/noti.ts`, con il numero del [rilievo](../report/controlli-generali-codex.md). Anche uno scarto scomparso fa fallire la prova finché si aggiorna l'elenco.

## 6. Non verificato

- La diagnosi dei motivi è di un agente in sola lettura. Due casi sono stati riprodotti con un test fuori dal repo, gli altri sono dedotti da codice, patch e testimoni. Il coordinatore ha ricontrollato tre punti:
  - `clearFeatSlotType` non compare in `src/certificazione`;
  - il copione non equipaggia nulla;
  - l'oracolo è fuori dal giro.
- I costi sono stime, non misure.
- Il dato a parte non è finito: mancano 7 patch e il giudizio sui 4 rossi. Se le patch non ancora diagnosticate restano verdi, la stessa diagnosi può cambiare il §1.
