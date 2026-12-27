# Revisione PR #758: menu delle scelte, secondo giro

- **Punta:** a63db540f, ramo `claude/fix-menu-2`.
- **Diff letto:** 7d19368df..a63db540f, senza i commit della base unita (#751, #752, handoff). I commit propri sono 5: d472ff314, 3482c25cb, f16038c64, d1b85b30a, a63db540f.
- **Report del delegato:** `docs/report/fix-menu-2.md`.

## Esito
**Approvabile.** 0 bloccanti, 0 alte, 0 medie, 0 basse, 0 cosmetiche. Foxfire e Sprite's Spark non sono contati: li sta facendo V.

## 1. I valori salvati non cambiano
- **Forza Animale** (`RangerModal.tsx:446`): il valore dell'opzione è `itemKey(entry)` (`getInventoryEntryOptions`, `inventoryData.ts:105`), cioè la stessa chiave di prima (`src.key = itemKey(e)`), e la lettura (`rangerFeatEffects.ts:102`) la confronta con `rangerAnimalStrengthWeapon`.
  - `getAnimalStrengthRuneSources` ora restituisce `item` invece di `name`. Gli unici altri lettori sono la stessa funzione e un test che guarda solo `key`.
- **Arma Verdeggiante** (`featPlanChoices.ts:381`): cambia solo l'etichetta. Il valore resta lo slug `choiceSlug(w.name)`, prodotto da `featChoiceOptions.ts:364`, e il nuovo ramo lo legge con la stessa funzione.
- **Condizioni:** `formatRollAtoms` serve solo a mostrare. Gli unici chiamanti passano da `useRollAtomFormatter`:
  - pannello situazionale;
  - spunte;
  - Colpi persistenti;
  - forme di battaglia;
  - effetti dei servitori.
  Nessuno rilegge la stringa.

## 2. Il raggruppamento delle condizioni non cambia il senso
`listOf` riordina solo se almeno un'etichetta si ripete:
1. prima le voci senza etichetta;
2. poi le voci di ogni etichetta, nell'ordine della prima comparsa;
3. alla seconda voce di fila con la stessa etichetta la toglie.

- **Dentro un solo «o» o un solo «e»:** l'ordine conta solo per la lettura, perché le due operazioni sono commutative. Il connettivo resta quello del gruppo.
- **Gruppi misti e annidati:** il riordino vale dentro un gruppo. Un gruppo interno torna come `Part` senza etichetta (`{ text: '(…)' }`), quindi:
  - non si fonde mai con le voci del gruppo esterno;
  - le parentesi restano;
  - va tra le voci «senza etichetta» del suo gruppo, cioè per prima. Anche questo è solo un riordino dentro lo stesso operatore.
  Il test «nei gruppi interni, e non tra gruppi diversi» lo prova: `(Azione: Mentire o Intuire le Intenzioni) e Azione: Nascondersi`.
- **Negazioni:** gli atomi `not:…` non corrispondono a nessun prefisso di `KINDS` e il testo comincia con «non:», quindi `labelHead` dà `undefined`. Lo stesso vale per «Effetto senza tratto» (`notKey` di `item:trait:`). La scelta di non fondere «senza A e senza B» è giusta: «senza A e B» si leggerebbe come «non entrambi».
- **Etichetta presa per sbaglio:**
  - `labelHead` toglie il prefisso solo se il testo comincia davvero con `etichetta + ": "`;
  - `enhancement:`, che non ha una chiave nel dizionario, non si raggruppa;
  - `action:trait:` usa l'etichetta propria;
  - l'ordine di `KINDS` non nasconde prefissi più specifici: non ci sono coppie prefisso / sotto-prefisso.
- **Elenco piatto senza operatore** (`labels.join(', ')`): non toccato, resta voce per voce. È giusto: lì la virgola non dice né «o» né «e».
- **Inglese leggibile:** «Action: Lie or Sense Motive», «Effect with trait: Disease, Poison or Radiation».
- **Poppet:** la nuova attesa «Effetto con tratto: Morte, Malattia, Prosciugato, Paralizzato, Veleno o Nauseato» corrisponde all'«immune a» di Constructed (Poppet), che è un «o».
- **Nota:** nei gruppi misti l'ordine a schermo può cambiare rispetto ai dati. È dichiarato nel report ed è innocuo.

## 3. Nomi italiani
- **Armi:** `equipment.it.json` dà «Spada Lunga», «Arco Lungo», «Bastone» per Longsword, Longbow, Staff. Coincidono con le attese dei test.
- **Rune:** «Spada Lunga +1» e «· 2» per il doppione vengono dal produttore esistente (`getInventoryItemName`), lo stesso di Exemplar e degli altri menu dello zaino. Nessun nome nuovo.
- **«Guardia Portuale»:** è il nome approvato del background, alla riga 182 «Guardia Portuale a tempo parziale» (GLOSSARIO-IT riga 501, Testo misto, approvato). Ora la description lo usa nei tre punti, e il test nuovo vieta «Guardia del Porto».

## 4. La guardia è solida
- **Opzioni con prerequisito:**
  - ogni opzione è salvata come scelta fatta e letta dallo stesso produttore dello schermo (`getFeatPlanChoices`);
  - le domande dipendenti ricevono la risposta del genitore (`showWhen`), e Versatile Mutation è provato con due copie;
  - controlli contro il vuoto: `gated > 290` (oggi 298) e `gatedUnread` vuoto, così un'opzione non offerta dal menu fa diventare rosso.
- **Armi dello zaino:** lo zaino di prova ha tre armi, e la lingua è confrontata sul menu e sul riassunto (test esatto in `choiceMenuLabels.test.ts`).
- **Giunzioni del Cineta:** ogni portale, con espansione e con biforcazione; c'è il controllo `junctions > 0`.
- **Retaggi e background:** tutte le opzioni di `getOriginChoices` passano da `originOptionLabel`, insieme alla domanda; c'è il controllo `originOptions > 100`.
- **Finestra del Ranger:** test DOM nuovo con valore ed etichetta esatti.
- **Limiti** (non rilievi):
  - le esclusioni sono scritte a mano: Dragon Disciple, con motivazione verificata nel report, e Sprite's Spark, per nome. Quella di Sprite's Spark va tolta quando V corregge il menu, altrimenti le sue 13 opzioni restano non lette. Da ricordare a V.
  - Draconic Benefactor (40 opzioni) non ha un menu che lo legga: è dichiarato.

## Da ricontrollare nel browser
Le ricette 1-2 del report (Arma Verdeggiante, Forza Animale) e le due righe dei ritocchi (condizione dell'Androide, Guardia Portuale). A 1440 e 375, IT ed EN.

## Non verificato
Niente suite e niente browser: ho letto il codice e i test e ho controllato i nomi nei file di traduzione.
