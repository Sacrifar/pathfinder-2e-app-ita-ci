# Revisione PR #583: fix QA n254 sulla scheda

Commit 43e61ea93, 5e9619ae3 e 14691de22 su `lavoro/migliorie-6` (dd6892af8). Merge pulito sulla base attuale (tree 0ad574564). Ho fatto solo lettura, senza test pesanti.

## Esito

**0 alte, 1 media, 1 bassa.**

## Verifiche

### 1. Riga propria per il talento aggiunto (`levelSections.ts:671-688`)

**Quando compare la riga.** Compare per ogni voce di `character.feats` che soddisfa tutte queste condizioni:
- è al livello della sezione;
- non ha `slotType`, `grantedBy` né `source: 'heritage'`;
- non è già mostrata in un'altra riga (stesso `featEntryIndex`);
- non è il valore di uno slot di piano di classe o del Cineticista.

**Talenti di dati vecchi, senza `slotType`.** Non ricevono la riga doppia:
- `getFeatSlotRows` (`featSlotRows.ts`) li assegna già agli slot con il fallback su `source`;
- la riga dello slot porta `featEntryIndex`, quindi la nuova riga li salta.

Lo stesso vale per le copie del background (`levelSections.ts:356-367`), per i talenti gratuiti con `grantedBy` (`:651-669`) e per il talento scelto dall'eredità.

**Invariante del builder.** È rispettata:
- la riga dipende solo da `f.level`, non da `character.level`;
- il test la prova a livello 2 e a livello 1;
- non si cancella nessun talento: la funzione costruisce solo righe.

**Ricalcolo.** La modifica tocca solo la vista. `recalculateCharacter` non cambia, quindi nessun effetto passa al ricalcolo da zero.

**Scelte del talento.** Ora rientrano sotto la riga giusta. Il ciclo di `:704-737` trova il genitore con `featEntryIndex === entryIndex`, e la nuova riga lo imposta.

Prima la scelta finiva sotto l'ultima riga: `parent < 0` la aggiungeva in coda. Ora si aggancia.

**Test.** `levelSections.test.ts` e `LevelSidebar.addedFeat.dom.test.tsx` coprono:
- la riga e l'ordine delle righe figlie;
- un personaggio a livello più basso.

Il mobile usa la stessa `buildLevelSections`.

### 2. Maldestro

`barbarianTotems.ts:88` è corretto, e nel codice mostrato a schermo non resta nessun «Goffo». Le occorrenze rimaste sono tutte fuori schermo:
- etichette e id dell'audit: `k10Matrix.ts:75,83,173-182` e `k10Lib.ts:165`;
- titoli di test.

Il «Goffo 1» di `feats.it.json` è nella PR #582.

### 3. Implemento del Taumaturgo (`featPlanChoices.ts:449-450`)

L'etichetta della scelta ora è «Implemento» / «Implement». La condizione è `feat.id === 'thaumaturge-dedication' && choice.flag === 'implement'`. È coerente con:
- `featPlanChoices.ts:108`;
- il flag reale, verificato in `featChoiceParsing.test.ts:253`.

Le chiavi sono presenti in entrambe le lingue.

### 4. Ripiego per «blessed-shield» (`featPlanChoices.ts:344-349`)

Il ripiego scatta solo se:
- il valore salvato è una sigla minuscola con trattini;
- la scelta ha come opzioni privilegi di classe del compendio.

I valori buoni sono UUID con maiuscole e punti, quindi non lo attivano mai. Cosa mostra:
- in italiano, il nome tradotto del privilegio («Scudo Benedetto»);
- se la sigla non corrisponde a nessun privilegio, «scelta non riconosciuta»;
- in inglese, il nome ricavato dalla sigla.

Il test copre la sigla nota e quella sconosciuta.

### 5. `traits.mindshift`

La chiave è presente in it ed en. «Mutamente» è un termine provvisorio da far approvare all'utente.

Il delegato fa notare che «mutamente» è anche l'avverbio «in silenzio»; sono d'accordo che sia ambiguo. Se l'utente approva un termine, va allineato anche `classFeatureDescriptionsIt/psychic.ts:97`. Lì il testo scrive ancora «**Mindshift:** … con il tratto mindshift», in inglese. Non lo conto come rilievo: dipende dalla decisione sul termine.

### Stampa dei talenti aggiunti

Ho verificato il sospetto del delegato: **un talento aggiunto senza slot non compare nella stampa.** Vedi M1.

## Rilievi

### Alte
Nessuno.

### Medie

**M1: la stampa omette i talenti aggiunti senza slot.** Il difetto esisteva già prima della PR.

**Dove.**
- `src/utils/printLevels.ts:70-91`: la tabella dei livelli, l'unico posto della stampa che elenca i talenti (`printPages.ts:80` → `getFeatsByLevel`).
- Prende solo:
  - i talenti negli slot (`getFeatSlotRows`);
  - i talenti gratuiti con `grantedBy` e `source` uguale a heritage, bonus o `specialization:`.
- Un talento aggiunto da «Sfoglia talenti» con lo slot occupato non ha `slotType` né `grantedBy`, quindi non è in nessuna delle due liste.

**Effetto.** Il personaggio ha il talento e la scheda a schermo ora lo mostra, ma la scheda stampata per il tavolo non lo riporta da nessuna parte.

**Correzione.** Nella `freeFeatEntries` di `printLevels.ts`, aggiungere le voci con lo stesso criterio della nuova riga di `levelSections.ts:674-676`. Meglio estrarre il predicato in una funzione condivisa, per esempio in `featSlotRows.ts`, che ha già il commento «shared with the print sheet».

Servono anche:
- `plannedFreeFeats` per i talenti sopra il livello;
- un caso in `printLevels.test.ts`.

### Basse

**B1: il termine dell'interfaccia e il testo del Psichico non sono allineati.**
- `traits.mindshift` = «Mutamente» in `it.ts:2218`;
- `classFeatureDescriptionsIt/psychic.ts:97` lascia «Mindshift» e «tratto mindshift» in inglese.

**Correzione.** Quando l'utente avrà deciso il termine, usarlo in entrambi i posti. Se si sceglie l'alternativa senza ambiguità, «Mutamento Mentale», va cambiato anche `it.ts`.

## Nota (non è un rilievo)

`levelSections.ts:676` cerca gli slot di piano su tutti i livelli (`featPlanChoices` non è filtrato per livello). In teoria, un talento aggiunto uguale al valore di uno slot di classe di un altro livello perderebbe la riga. Con talenti non ripetibili non succede; aggiungere `slot.level === level` lo renderebbe esatto.

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 1 |
| Basse | 1 |

- La riga «Talento aggiunto» è corretta. Rispetta l'invariante del builder, non duplica i talenti di dati vecchi e le scelte rientrano sotto la riga giusta.
- Maldestro, Implemento, il ripiego delle sigle e `traits.mindshift` sono a posto.
- **M1:** la stampa non elenca i talenti aggiunti senza slot (preesistente).
- **B1:** «Mindshift» resta in inglese nel testo del Psichico; va allineato quando l'utente decide il termine.
