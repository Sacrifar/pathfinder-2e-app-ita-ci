# Revisione PR #757: audit K9 dei servitori

- **Punta:** 65349944c, ramo `claude/audit-k9-servitori`, un commit sopra `origin/lavoro/migliorie-6`.
- Al fetch di questa revisione non c'era una punta successiva con le righe di BUG-REGISTRO.
- **Report del delegato:** `docs/report/audit-k9-servitori.md`.

## Esito
**Approvabile dopo 2 basse.** 0 bloccanti, 0 alte, 0 medie, 2 basse (B1, B2), 0 cosmetiche.

L'audit guarda davvero, ma solo la **parità** fra i lati, e con due punti ciechi. Le due correzioni sono giuste.

## 1. L'audit guarda davvero? Sì, con prove
**Lati indipendenti.** Ogni lato è letto da una superficie vera, non dalla stessa funzione due volte:
- **carta:** `PetsPanel` montato, testo del DOM;
- **finestra di classe:** `ClassCompanionPanel` per ranger e druido, `InventorModal` per il costrutto;
- **tiro:** clic sui pulsanti, formula dell'ultimo tiro in `GlobalDiceDisplay`;
- **stampa:** modello `getPrintCompanions`.

Le coppie che leggono la stessa vista sono dichiarate «guardia» onestamente: numeri fra carta, finestra e stampa, attacco mostrato contro tiro, prove dell'evocazione. Le altre sono «discrimina»: Colpi, difese, attacco stampa contro tiro (la penalità per attacchi multipli è scritta da due parti), danno mostrato contro tiro (`planPetDamageRoll` e `attackDamageRolls` sono due assemblaggi).

**Contro i confronti a vuoto:**
- `expectRead` fa fallire un lato letto vuoto;
- `pairCoverage` richiede che ogni coppia sia confrontata almeno una volta;
- ogni stato deve cambiare la stampa;
- la carta di Resistere all'Energia deve far leggere «fuoco».

**Prova in una copia della punta** (worktree temporaneo nello scratchpad, dati rigenerati, `vitest.audit.config.ts`, `maxForks=1`; poi rimosso):
- Punta intatta: 4 test verdi, **744 confronti** (452 «discrimina», 292 «guardia»), 0 differenze. Il numero del report è confermato.
- Mutazioni, una per volta, ripristinate dopo ogni giro:

| Mutazione | Esito |
|---|---|
| M1: tolto `constructRollDamage` (difetto 1 di nuovo) | **rosso**, 12 differenze |
| M2: tolto il fisso in `attackDamageRolls` (difetto 2 di nuovo) | **rosso**, 4 differenze |
| M3: il tiro di attacco del compagno ha +1 rispetto alla carta (`PetAttackRolls`) | **rosso**, 176 differenze |
| M4: la stampa del compagno senza carte e condizioni (`companionView` saltata) | **rosso**, 146 differenze, e «lo stato non cambia niente» |
| M6: il tiro del danno perde i dadi di un altro tipo (`planPetDamageRoll`) | **rosso**, 20 differenze |
| M5: le carte non toccano l'attacco in **nessun** lato (`minionNumbers.attack` → 0) | **verde** (vedi B1) |
| M7: il critico del compagno non raddoppia (`planPetDamageRoll`) | **verde** (vedi B2) |

Quindi zero differenze qui non è un segnale sospetto: una carta che arriva alla carta ma non al tiro, o alla carta ma non alla stampa, diventa rossa.

### B1 (bassa): un errore comune a tutti i lati passa, e il controllo «lo stato cambia qualcosa» è troppo largo
- **Dove:** `k9Minions.audit.test.ts`, nel test principale: `seen.get(variant.name) === seen.get('base')` sull'intero JSON della stampa.
- **Scenario (M5):** se le carte smettono di toccare l'attacco dei servitori in `minionModifiers` (Eroismo, Inno Coraggioso, spaventato…), l'audit resta verde. Tutti i lati leggono la stessa vista, e lo stato «carte» cambia comunque CA e resistenze, quindi il controllo anti-vuoto non scatta.
- È il limite naturale di un audit di parità, ma il report presenta gli stati come prova che carte, condizioni e aure «arrivano». Oggi lo provano solo i test unitari di `minionModifiers`.
- **Fix consigliato:** per ogni stato un'àncora sul valore atteso rispetto a «base», sullo stesso lato della stampa. Per esempio:
  - condizioni: attacco −2 (spaventato 2, debilitato 1 ai Colpi di Forza) e CA −3;
  - carte: attacco +2 (Eroismo di grado 6) e «fuoco 15»;
  - aure: attacco +1 (Inno Coraggioso).
  - Bastano 2-3 `expect` sui delta: così una carta che non arriva a nessun lato è rossa.

### B2 (bassa): il danno del critico e del triplo non è confrontato
- **Scenario (M7):** se il critico del compagno smette di raddoppiare, l'audit resta verde. Il report lo dichiara fra i casi non coperti.
- Però una delle due correzioni (il danno fisso dell'evocazione) vale proprio sul critico.
- **Fix consigliato:** nei due giri di tiri, cliccare anche «Critico» (e «×3», dove c'è) e confrontare la formula tirata con il danno mostrato moltiplicato per due (o per tre), mortale e fatale a parte, come fa `planPetDamageRoll`. Basta il primo Colpo di ogni soggetto.

## 2. Copertura dei casi
- **Soggetti:**
  - 3 compagni: druido scorpione e ranger lupo con la finestra di classe, cavalcatura da talento;
  - famiglio;
  - costrutto livello 15 con Chiave di Volta Runica, Infuocata accesa, Potenziamento Offensivo fuoco e lanciatore;
  - evocazione con mischia, agile con dadi di un altro tipo e distanza «più 1 spirito».
- **Stati:** base, condizioni (spaventato 2, debilitato 1, maldestro 1), carte (Eroismo 6, Resistere all'Energia 7 fuoco, impreparato), aure (Inno Coraggioso, Nimbo Termico freddo).
- È una buona base. Non coperti, e il report lo dichiara:
  - le finestre del compagno del Campione e del Comandante;
  - un'evocazione con resti integri;
  - il critico e il triplo (B2);
  - l'inglese;
  - TS e Percezione come tiri, che per compagni e costrutto nell'app non esistono.

## 3. Correzione 1: Potenziamento Offensivo del costrutto, giusta
- **Guns & Gears, Offensive Boost (Inventore 9°):** «Strikes that rely on your innovation deal an additional 1d6 damage, with a type determined by the boost you choose … if your innovation is a construct, the boost applies to your construct companion's Strikes».
- `constructRollDamage` aggiunge `+ 1d6 <tipo>` alla formula che `PetAttackRolls` tira. La forma è la stessa della Chiave di Volta Runica (`… + dadi tipo`), quindi `parsePetDamage` lo legge come dado aggiunto.
- **Critico:** `planPetDamageRoll` moltiplica `base + aggiunti`, quindi anche il d6 raddoppia. È corretto: un dado di danno aggiuntivo raddoppia sul critico.
- La riga mostrata e la stampa lo avevano già. Il test DOM nuovo (`InventorModal.potenziamento.dom.test.tsx`) prova il tiro.

## 4. Correzione 2: danno fisso di un altro tipo, giusta
- **Regola:** sul colpo critico si raddoppia tutto il danno, compreso il fisso di un altro tipo. Il fisso persistente o di schizzo resta a parte.
- `attackDamageRolls` aggiunge `+N` alla formula iniziale. Lo fa solo se il pezzo è «numero + tipo di danno» e solo se ci sono dadi. Il critico, che parte dalla formula iniziale, lo raddoppia.
- **Tipi:** ho scansionato tutti i Colpi delle creature nei dati con un termine fisso non persistente né di schizzo accanto ad altri dadi. I tipi presenti sono acido 31, fuoco 11, perforante 9, spirito 8, vuoto 3, sanguinamento 2, veleno, freddo, contundente e tagliente. Sono tutti nella regex `FLAT_DAMAGE`: nessuno sfugge.
- **Casi limite:**
  - «più 2 round di rallentato» e «spinta di 10 piedi» non si sommano;
  - «1 persistent bleed» resta fuori;
  - un fisso scritto prima dei dadi («1 spirit plus 1d8 slashing») va in coda, quindi 1d8+1.
  - Il test nuovo copre tutti questi casi.

## Da ricontrollare nel browser
Ricette 1 e 2 del report: costrutto al 9° con il Potenziamento fuoco, e Soulrider del GM. A 1440 e 375, IT ed EN, compreso il «Critico».

## Non verificato
- Nessuna suite e niente browser. Ho girato solo l'audit nuovo nella copia, con le mutazioni descritte sopra.
- BUG-REGISTRO: le righe dei due difetti non c'erano alla punta 65349944c.

---

## Ricontrollo alla punta 64866963e (diff da 65349944c)

Commit nuovi:
- 924bc4d69: B747, B748;
- 6d3b3dfe9: conteggi;
- 64866963e: legenda e test;
- b48d04f49: l'unione della base, che porta #754 e altro già rivisto, non riletta qui.

Il codice dell'audit e delle due correzioni non cambia rispetto a 65349944c.

**Esito: nessun rilievo nuovo.** Restano solo B1 e B2 sopra.

- **B747 / B748:** colonne giuste.
  - B747: fonte audit, area `compagni`, audit `visto`, classe `calcolato-non-mostrato` (il d6 era mostrato ma non tirato: la classe più vicina dell'elenco), Fix «PR #757 (`constructRollDamage`)».
  - B748: area `dadi`, classe `formula`.
  - Le descrizioni corrispondono ai due difetti visti nella revisione.
- **Conteggi:** ho ricontato con uno script tutte le righe del registro alla punta.
  - 748 righe, ID unici, nessun buco da B001 a B748, 10 colonne su ogni riga.
  - Fonte: revisione 305, qa 285, test 65, audit 49, utente 44.
  - Area: i 21 valori coincidono (buff 34 dopo B438, build-tooling 9).
  - Audit: visto 69, mancato 24, fuori 655.
  - Classe: tutti i 16 valori coincidono (build-tooling 37, ui-flusso 78…).
  - «Fix» che comincia per «aperto»: 10.
  - Tutto coincide con la testa del registro.
- **Legenda:** `build-tooling` aggiunta all'elenco chiuso. È una scelta ragionevole: 9 righe la usavano già, sono difetti di test, cicli di import e build, e non hanno un'area migliore.
- **B438:** da `ui-flusso` (che non è un'area, è una classe) a `buff`. Corretto: è l'editor degli effetti personalizzati. La classe resta `ui-flusso`, giusto.
- **`bugRegistryAreas.test.ts`:**
  - legge la prima riga `- **Area**` del file, cioè la legenda alla riga 8 (quella dei conteggi è alla 24);
  - estrae le aree fra apici inversi e la quarta colonna di ogni riga.
  - Non si aggira in silenzio:
    - se la legenda non si legge, `legend.size > 10` è rosso;
    - se il formato delle righe cambia, il conteggio delle righe lette contro quello delle righe `| B…` è rosso.
  - Un limite: se un giorno la riga dei conteggi finisse prima della legenda, il test leggerebbe quella e diventerebbe rosso, non verde. È sicuro.
- **Non rigenerato:** `docs/audit/INVENTARIO-COPERTURA.md`, come dichiara il report. Il suo audit è verde secondo il delegato; non l'ho rilanciato.
