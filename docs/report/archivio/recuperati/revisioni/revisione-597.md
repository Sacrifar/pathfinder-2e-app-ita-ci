# Revisione PR #597: fix QA n258 (classi)

Branch `claude/fix-qa-n258-classi`, head `70443475a`, merge-base `bb842e644`.
Revisione in sola lettura. Nessun test lanciato sul PC.

## RIEPILOGO
**0 alte, 0 medie, 1 bassa.**

## Rilievi

### B1 (bassa): nell'archetipo non si può passare dal Panache «limitato» a quello pieno
- **Dove:** `SwashbucklerArchetypeModal.tsx`, pulsante «Ottieni Panache» (`disabled={summary.panache.hasPanache}`).
- **Problema:** `gainPanache` ora non accorcia mai un Panache più lungo e permette di passare da «fino alla fine del turno successivo» a «fino a un Finalizzatore o alla fine dell'incontro». Nell'archetipo però il pulsante è disattivato finché c'è Panache.
- **Esempio:** dopo una prova fallita, una spavalderia riuscita nel turno dopo non può dare il Panache pieno. Bisogna prima premere «Perdi Panache».
- **Nella finestra di classe va già bene:** i pulsanti per azione non sono disattivati.
- **Correzione proposta:** disattivare il pulsante solo se il Panache c'è già e non è limitato. Per esempio `disabled={summary.panache.hasPanache && character.swashbucklerPanache?.turnsRemaining === undefined && !failedCheck}`, oppure lasciarlo sempre attivo, visto che `gainPanache` decide già da sé.

## Punti richiesti

### 1. Durata del Panache: corretta, nel testo e nel comportamento
- **Fonti verificate:**
  - Player Core 2, riga 10643: con un successo si ottiene il Panache; con un fallimento non critico lo si ottiene «but only until the end of your next turn».
  - Riga 10483: il Panache si perde alla fine dell'incontro.
  - Il Finalizzatore lo consuma.
  - Le reazioni (Flashy Dodge, Opportune Riposte, Buckler…, righe 10661-10848) danno «until the end of your next turn».
- **Testo:** `swashbuckler.panacheDuration` (IT/EN) dice successo → fino a un Finalizzatore o alla fine dell'incontro; fallimento non critico → fino alla fine del turno successivo. È fedele al manuale. Lo stesso testo compare nelle due finestre.
- **Comportamento:**
  - C'è una spunta «Fallimento (fino alla fine del turno successivo)» nelle due finestre.
  - `'end-of-next-turn'` vale `turnsRemaining: 2`: la spavalderia si fa nel proprio turno, quindi contano la fine del turno corrente e quella del successivo. `tickPanache` in `turnEffects.ts` scala di 1 a ogni fine del proprio turno; il test lo prova.
  - Le reazioni restano `'end-of-turn'` = 1, il che è giusto perché avvengono fuori dal proprio turno.
  - Un ottenimento limitato non accorcia mai un Panache più lungo (testato). Il Panache pieno sovrascrive quello limitato.
  - Il Panache è uno stato, non un interruttore: è coerente con il resto.
- **Senza sessione** le fini di turno non scattano (`useTurnEffects`) e il Panache limitato resta finché non lo si toglie a mano. Era già così per le reazioni, quindi non è un rilievo.

### 2. Scheda Panache dell'archetipo: corretta
- «Azioni di Test» è sostituito da `swashbuckler.managePanache` («Gestisci Panache»).
- Nella finestra di classe, «Simula Guadagno Panache» diventa lo stesso titolo.
- Non resta nessuna scritta «test» visibile: solo il nome della classe CSS `test-buttons`, che l'utente non vede.

### 3. «Stile: Non scelto»: corretto
- In `featPlanChoices.ts:450`, la domanda di `swashbuckler-dedication` / `swashbucklersStyle` usa `featChoice.style`, presente in `it.ts` («Stile») e in `en.ts` («Style»).
- Flag e id corrispondono a quelli usati altrove (`featPlanChoices.ts:107,220`, migrazione).
- Il test DOM verifica «Stile: Non scelto».
- Nessun test si aspettava ancora «Dedizione dello Spadaccino:».

### 4. Psichico: corretto
- **«Superficiale» e capoversi:** in tutte e 6 le menti coscienti, «Trucchetti Psi Unici — superficiale:» diventa capoverso + «Trucchetti Psi Unici» + a capo + «Superficiale:». Anche «Profondo:» e «Più profondo:» vanno a capo, e si apre un capoverso nuovo prima di «Incantesimi…», «Trucchetti…» e delle capacità.
  - Il testo semplice diventa capoversi in `richDescription.ts:139` (`split(/\n+/)`), quindi anche gli a capo singoli diventano capoversi. Il test DOM conta almeno 6 capoversi.
  - I «5 ft»/«20 ft» del testo passano da `convertFeetInItalianText` (`classSpecializations.ts:202`).
- **Etichetta:** `badge badge-nocase`.
  - `.badge` globale (`desktop.css:7614`, specificità 0,1,0) mette `capitalize`.
  - `.badge.badge-nocase` (`desktop.css:8185`, 0,2,0) la batte con `text-transform: none`.
  - `.psychic-tab .badge` (0,2,0) non tocca `text-transform`.
  - È la strada indicata da CSS-MAPPA §2 per `.badge`, con una classe già esistente. Il nome resta «L'Afferrare a Distanza».

### 5. «• comune»: corretto
- È sistemato nelle tre finestre delle rune: armi, armature, scudi.
- Nel codice non restano altri `•{` o `}•`.

### 6. Pallini negli elenchi delle descrizioni: corretto, solo lì
- **Causa:** è il reset globale `ul, ol { list-style: none }` in `index.css:110`, caricato ovunque (CSS-MAPPA §1).
- **Regole nuove** (`desktop.css:11314-11315`): `.rich-description ul.rich-description-list` (disc) e `ol` (decimal), specificità 0,2,1.
  - La classe `rich-description-list` è messa solo da `RichDescription.tsx:68`, dentro il `div.rich-description` (riga 96). Le liste dell'interfaccia non la hanno, quindi non cambiano.
  - Nessuna regola più specifica rimette `list-style: none` su queste liste. Il `padding-left: 1.4em` già presente lascia lo spazio ai pallini.
  - `desktop.css` è caricato anche su mobile, quindi la regola vale anche lì.

## Da ricontrollare nel browser
- **Spadaccino, classe (1440 e 375):** Spadaccino 1, finestra di classe → Panache.
  - Spuntare «Fallimento» e premere un'azione: Panache attivo.
  - In sessione con il GM (5181/5182), alla fine del proprio turno resta; alla fine del turno successivo sparisce.
  - Senza spunta, il Panache resta dopo due fini di turno.
- **Archetipo:** guerriero 2 con Dedizione dello Spadaccino.
  - La scheda Panache mostra «Gestisci Panache», la spunta e la durata. Nessuna «Azioni di Test».
  - Nel piano delle scelte, la prima riga è «Stile: Non scelto».
- **Psichico:** Panoramica/Mente Cosciente con «L'Afferrare a Distanza».
  - La scheda mostra «(L'Afferrare a Distanza)» con la «a» minuscola.
  - La descrizione della mente, nella scelta della specializzazione, ha capoversi separati, «Superficiale:» e «Profondo:» a inizio riga, e i metri al posto dei piedi.
- **Rune:** Opzioni arma/armatura/scudo → elenco delle rune: «… mo • comune», con lo spazio.
- **Elenchi:** Sfoglia → un incantesimo o talento con elenco nella descrizione (per esempio «Helpful Wood Spirits»): i pallini sono visibili, a 1440 e a 375. Un elenco dell'interfaccia (per esempio la lista dei personaggi) resta senza pallini.
