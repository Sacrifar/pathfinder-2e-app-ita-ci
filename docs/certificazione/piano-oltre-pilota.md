# Certificazione dopo il pilota: meccanismi e incastri, non voci

Piano deciso il 2026-12-16. Prosegue [progetto-banco.md](progetto-banco.md) (pilota Ladro e Bardo) e [OBIETTIVI.md](../OBIETTIVI.md) fase 9 («poi stirpi ed eredità, background, archetipo libero e Doppia Classe»).

Il piano nasce da due proposte indipendenti, una del coordinatore (Claude) e una di Codex, scritte senza leggersi a vicenda. Si aggiunge una misura di dove stavano davvero i bug storici. Il vincolo dell'utente è: «se quello che esce è praticamente ricontrollare tutta l'app, c'è da trovare un metodo migliore».

## 0. Sintesi

1. **Niente prodotto delle combinazioni.** Classe × stirpe × retaggio × background dà circa 20 milioni di casi, e non si provano.
2. **Ogni voce si verifica, ma in blocco.** Regole standard e campi del JSON si controllano per famiglia, su tutte le voci insieme, in pochi secondi. Un background non ha un test suo.
3. **L'unico costo che non si evita è leggere una volta ogni testo** con effetti non scritti nelle regole. Lo si legge una volta sola e lo si rilegge solo se il testo cambia.
4. **I personaggi costruiti come la UI restano, ma sono pochi.** Il 59% dei bug storici stava negli incastri e nella strada dell'interfaccia, che si vedono solo costruendo. I copioni si scelgono per coprire ogni **tipo d'incastro**, non per far comparire ogni voce.
5. **Il metodo economico deve dimostrare di reggere.** Prima di sostituire i copioni deve ritrovare gli attesi del pilota e i suoi bug reinseriti. Ogni asse nuovo si chiude con la stessa prova.

## 1. Misure

Dati del 2026-12-15, senza i file `_folders.json`.

| Asse | Voci | Senza `rules` |
|---|---:|---:|
| Classi | 29 (2 nel pilota) | |
| Talenti delle 27 classi rimaste | 1.846 | 1.244 |
| Privilegi di classe | 863 | 261 |
| Dedizioni | 251 (29 multiclasse) | 55 |
| Altri talenti d'archetipo | 2.162 | 1.525 |
| Stirpi / privilegi di stirpe | 54 / 55 | 41 / 20 |
| Retaggi | 357 (18 versatili) | 45 |
| Talenti di stirpe | 1.696 | 727 |
| Background | 547 | 395 |
| Talenti di abilità / generali | 347 / 40 | |
| Doppia Classe | 812 coppie ordinate | |

In totale ci sono circa 8.000 documenti, con 8.563 regole di 35 tipi. Raggruppate con il classificatore di `backgroundHeritageSample.ts`, le regole hanno **92 forme**. Inoltre 299 background hanno la stessa identica struttura.

**«Senza regole» non vuol dire «senza effetti».** Nel pilota, 121 dei 151 talenti senza regole hanno un effetto situazionale nell'atteso. Per regola del progetto gli effetti situazionali sono interruttori, mai solo testo: quei testi vanno letti.

### Dove stavano i bug storici

Codex ha classificato in sola lettura gli 820 bug di [BUG-REGISTRO.md](../BUG-REGISTRO.md). Di questi, 323 sono fuori dal perimetro (layout, traduzioni pure, dadi, cloud).

| Sede | Bug | % | Chi li prende in questo piano |
|---|---:|---:|---|
| I incastri fra fonti | 150 | 30% | §2.6 matrice degli incastri + §2.7 copioni |
| S strada della UI (elenco offerto, finestra, piano, salvataggio) | 143 | 29% | §2.7 copioni costruiti come la UI |
| M codice scritto a mano | 86 | 17% | §2.4 registri |
| R regole standard Foundry | 48 | 10% | §2.2 famiglie (il controllo generico ne prende 43) |
| T effetti solo nel testo | 41 | 8% | §2.5 lettura dei testi |
| C campi del JSON | 22 | 4% | §2.3 campi (il controllo generico ne prende 15) |
| X non classificabili | 7 | 1% | |

Per asse:
- classi 119, dedizioni 131, trasversali 210;
- stirpi 15, retaggi 11, background 1, generali 7;
- Archetipo Gratuito 1, Doppia Classe 2.

Su background e varianti i bug sono pochi anche perché sono parti poco usate e poco provate: il numero basso non dimostra un rischio basso. Nelle classi la sede principale è il codice a mano (45 su 119), nelle dedizioni gli incastri (53 su 131).

## 2. Il metodo

### 2.1 Inventario unico delle meccaniche

Il banco genera una scheda per ogni documento: identità, provenienza, livelli, prerequisiti, campi, regole, concessioni, scelte, clausole del testo ed effetti attesi. Le schede si costruiscono su tre insiemi:

1. i dati originali, con i riferimenti fra documenti e i journal di Foundry;
2. i dati caricati dopo errata e supplementi;
3. ciò che la scheda offre e applica davvero.

Ogni differenza fra i tre insiemi deve avere un motivo. Una voce assente dal selettore resta comunque nell'inventario. L'inventario estende `banco/inventario.ts` del pilota e il censimento K16.

### 2.2 Famiglie di regola (sede R)

Per ognuna delle 92 forme di regola, la sessione dell'atteso scrive una specifica della trasformazione: dai parametri del documento all'effetto sulla scheda. La sessione non legge il codice. Il banco applica la specifica a **ogni occorrenza** nei dati, compresi il caso inattivo, le soglie di livello e la rimozione.

Il costo cresce con il numero di forme, non di voci. Un manuale nuovo chiede lavoro solo se porta una forma nuova.

### 2.3 Campi del JSON (sede C)

Un controllo a parametri su tutte le stirpi, i retaggi e i background. Copre aumenti, abilità, Conoscenze, lingue, PF, velocità, taglia, sensi e oggetti concessi. L'oracolo è il JSON stesso, letto da un lettore minimo e indipendente. I 299 background di forma identica sono una prova sola.

### 2.4 Codice scritto a mano (sede M)

L'inventario si genera **dai registri del codice**, non dai dati. Registri: `featSupplementRules`, `classGranted*`, `*SpellSources`, `fixKnown*`, `archetypeAdditionalFeats` (287 offerte), `custom-items`, i moduli di classe e le eccezioni delle dedizioni.

Ogni voce ha una differenza attesa «con e senza», scritta dalla sessione dell'atteso. I registri si confrontano anche con le fonti, per esempio le offerte aggiuntive con i journal degli archetipi. Un registro senza test è rosso.

### 2.5 Lettura dei testi (sede T)

Ogni descrizione passa da una scansione automatica che cerca scelte, aumenti, concessioni, frequenze, condizioni, formule ed eccezioni. Le formule ricorrenti diventano specifiche a parametri (§2.2).

Il resto lo classifica Codex a lotti, con un controllo a campione del coordinatore. Tre esiti possibili:
- nessun effetto sulla scheda;
- situazionale: va nel pannello o diventa un modificatore opzionale;
- da implementare.

Le voci «da implementare» diventano lavoro, il resto va a cricchetto. Per ogni testo si registra un'impronta: se il testo cambia, la voce si riapre. La lettura si fa **una volta**. Si ripete solo per i testi nuovi o cambiati, mai per classe o variante.

### 2.6 Matrice degli incastri (sede I)

La matrice si genera dai dati e dal codice. Due fonti si incastrano quando:
- scrivono la stessa statistica;
- leggono la stessa scelta;
- concedono la stessa voce;
- condividono una risorsa;
- l'una cambia l'elenco offerto dall'altra.

Punti noti: abilità («già addestrata, scegline un'altra»), Conoscenze, lingue, copie concesse (`grantedBy`), voci di incantesimi e tradizioni, attributo chiave, competenze, PF, sensi, focus, compagni.

Tipi di fonte: classe, sottoclasse, dedizione, stirpe, retaggio, background, talento generale, posto dell'Archetipo Gratuito, seconda classe.

| Tipo d'incastro | Prova |
|---|---|
| Due effetti indipendenti | applicati nei due ordini, stessi derivati |
| Bonus, gradi, resistenze in concorrenza | valore inferiore, uguale e superiore, secondo l'oracolo |
| Concessione condivisa | A, B, A+B, togli A, togli B |
| Prerequisito o livello | prima, alla soglia, dopo, discesa e risalita |
| Tre fonti dipendenti | copione esplicito (es. retaggio + background + dedizione sulla stessa abilità) |

**Obbligo:** ogni coppia di tipi di fonte su ogni punto d'incastro, più le triple indicate dalle dipendenze o dai bug storici. Non si prova ogni coppia di voci.

### 2.7 Copioni costruiti come la UI (sedi S e I)

Il metodo del pilota resta com'è: azioni come la UI, quattro strati, proprietà (su/giù, ordine, togli/rimetti, ricarica), browser per il salvataggio. Cambia **cosa decide quanti personaggi servono**:

- **per le classi**, come nel pilota: ogni sottoclasse, ogni talento e ogni scelta di classe;
- **per tutto il resto**, gli obblighi della matrice (§2.6) e i flussi della UI (elenco offerto, finestra, piano). Il generatore a seme fisso mette più obblighi nello stesso personaggio, a partire da quelli con meno possibilità. Stirpe, retaggio e background ruotano fra i personaggi delle classi senza aggiungerne.

La copertura si misura sugli obblighi soddisfatti, non sul numero di personaggi.

### 2.8 Varianti

**Archetipo Gratuito**: dieci posti in più, di tipo archetipo. Si prova:
- il confronto col posto normale;
- la regola delle dedizioni, anche con l'opzione accesa;
- spegni, salva, riapri e riaccendi, controllando figli e risorse.

**Doppia Classe**: l'atteso si compone dalle due tabelle già certificate più le regole di composizione (PF, competenze, abilità, privilegi, CD, magie, risorse condivise e proprie). Scambiando primaria e secondaria i risultati devono essere simmetrici. Due livelli di prova:
- tutte le 812 coppie ordinate, con un controllo leggero: solo numeri e posti dall'1 al 20, senza scelte;
- copioni completi per categoria di classe (incantatore spontaneo, incantatore preparato, marziale, con compagno, con chiave a scelta), prese a due a due.

### 2.9 Oracolo indipendente

Come nel pilota, specifiche, differenze attese e tabelle le scrive la sessione dell'atteso. Usa manuali, description complete, dati grezzi e AoN quando le fonti divergono. Non legge calcolatori, registri o validatori dell'app. Il banco ne definisce solo lo schema.

## 3. Prova che il metodo regge

- **Prima di adottarlo:** applicato a Ladro e Bardo, il metodo a famiglie e matrice (§2.1-2.6) deve ritrovare gli attesi del pilota e diventare rosso sui bug reinseriti del pilota (L12) almeno quanto il banco intero. Se non ci riesce, si aggiungono copioni prima di estenderlo.
- **A ogni asse chiuso:** una prova con i bug storici di quell'asse reinseriti, soglia 80%. La fa una sessione che non ha implementato.
- **Fughe:** se dopo la certificazione si trova un bug in un asse certificato, si aggiunge il controllo mancante per tutte le fonti pertinenti (regola del pilota).

## 4. Ordine dei lavori

| Fase | Lavoro | Uscita |
|---|---|---|
| 1 | Finire il pilota (L6-L12) | almeno l'80% dei bug reinseriti preso; costo reale misurato in CI |
| 2 | Inventario unico, famiglie, campi, registri, lettura dei testi (§2.1-2.5); prova del §3 | il metodo ritrova il pilota |
| 3 | Le 27 classi, a gruppi di motore. Prima coppia: Chierico e Guerriero (Chierico per decisione dell'utente del 2026-12-19, ha bug segnalati). Poi, per percorsi diversi: Mago, Cinetista, Evocatore. Dentro anche le dedizioni concesse dalla classe | ogni sottoclasse, talento e scelta usati; `eccezioni.json` vuoto per classe |
| 4 | Dedizioni e archetipi: ingressi, appartenenze, offerte aggiuntive, eccezioni, rimozioni. Copioni per le multiclasse e per gli incastri | prova per asse |
| 5 | Matrice degli incastri completa; stirpi, retaggi e background ruotano nei copioni | ogni obbligo soddisfatto |
| 6 | Archetipo Gratuito | prova per asse |
| 7 | Doppia Classe | 812 coppie leggere + copioni per categoria |

Le fasi 2 e 3 si possono sovrapporre: la lettura dei testi (§2.5) gira a lotti mentre si lavora sulle classi.

## 5. Costo e CI

**A ogni PR, interi:** inventario, famiglie, campi, registri, matrice degli incastri e controllo leggero delle 812 coppie. Durano secondi o minuti.

**Copioni:** girano interi nel job a parti. Il budget per PR si fissa dopo L12, con le misure reali. Se lo supera, le PR fanno girare solo i copioni delle aree toccate, e tutti girano di notte e prima del deploy. È un'eccezione dichiarata, non una scelta silenziosa.

**Manuale nuovo:**
- scansione generale;
- lettura solo dei testi nuovi o cambiati;
- prove generate per le famiglie esistenti, specifiche nuove solo per forme nuove;
- aggiornamento degli incastri toccati.

Una classe nuova aggiunge 58 coppie leggere di Doppia Classe; un retaggio versatile nuovo, 54 controlli di compatibilità. Non si riscrivono gli attesi esistenti.

## 6. Decisioni

Prese con l'opzione consigliata; l'utente può cambiarle.

1. **Certificazione per meccanismi e incastri:** decisa dall'utente il 2026-12-16.
1. **Ordine:** prima tutte le classi (fase 3), poi gli altri assi. Scelta dell'utente del 2026-12-16; l'alternativa, cioè controlli generici e incastri prima delle classi, è stata scartata.
1. **Chierico nella prima coppia di classi** della fase 3, con il Guerriero: deciso dall'utente il 2026-12-19, perché gli sono stati segnalati bug sul Chierico. Si comincia correggendo B828 (abilità divina già addestrata senza sostitutiva, vale anche per il Campione), lasciato apposta a questa coppia.
2. **Perimetro:** l'inventario censisce tutto, compresi destini mitici, ingressi da artefatto, contenuti non selezionabili e legacy. Si certifica ciò che l'app offre; le voci censite ma non supportate si dichiarano.
3. **Rari e contenuti d'avventura:** dentro, se l'app li offre.
4. **Budget CI per PR:** si fissa dopo L12, con le misure. Nello stesso momento si riparla del piano GitHub (utente, 2026-12-19): oggi 20 job contemporanei (Free), Pro 40, Team 60, entrambi 4 $ al mese (Team su un'organizzazione). Misura del 19/12 sul giro di B053: 42 job, 490 minuti di lavoro, 37 minuti in tutto, di cui 33 della parte più lunga dei «comandi»; più posti servono solo dividendo i «comandi» in più parti e quando il banco cresce con le classi nuove. Da portare con i numeri della coppia Chierico-Guerriero.
5. **Decisioni da prendere prima delle varianti** (entrambe in [seguiti-in-attesa.md](../report/seguiti-in-attesa.md)):
   - prima dell'Archetipo Gratuito, la regola della copia storica senza concedente ([analisi-801.md](../report/analisi-801.md) §4);
   - prima della Doppia Classe, la chiave del Ladro come seconda classe.

## 7. Non verificato

- I conteggi vengono da script di sola lettura sui JSON. Le 92 forme e i 299 background identici sono misure di Codex, non ricontate dal coordinatore.
- La classificazione dei bug assegna a ogni bug una sola causa prevalente e non li riproduce. Il file riga per riga non è stato salvato per un blocco della sandbox; il coordinatore ha controllato a mano 8 esempi, coerenti col registro.
- Costi e tempi delle fasi 2-7 non sono misurati: le proiezioni vengono dai tempi locali di L0.
- La prova del §3 non è ancora fatta. È la condizione per adottare il metodo oltre il pilota.
