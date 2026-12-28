# sf2-talenti-livello-2: chiavi React uniche nei modali dei talenti di classe

Esito: chiave duplicata corretta in 4 modali (rilievo BASSA del pf2e-reviewer).

## Modifiche
- `InventorModal.tsx`, `GunslingerModal.tsx`, `SummonerModal.tsx`, `SwashbucklerModal.tsx`: nella griglia dei talenti `key={featId}` diventa `key={`${featId}-${i}`}` (indice nell'elenco di `getClassFeatIds`).
  Scelta: l'indice invece del livello della voce, perché l'elenco resta `string[]` (nessuna modifica all'helper né ai suoi chiamanti); l'elenco è ricalcolato per intero a ogni render, quindi l'indice è stabile e la coppia featId+indice è unica anche con due prese dello stesso talento allo stesso livello. RogueModal usava già l'indice: invariato.
- Nuovo test `InventorModal.talentiRipetuti.dom.test.tsx`: L10 con Ubiquitous Gadgets a L8 e L10 → 2 card e nessun `console.error` «same key»; L9 → 1 card. Controllo negativo: con la vecchia chiave il caso L10 fallisce (1 warning).

## Non verificato
- Gunslinger/Summoner/Swashbuckler: stessa modifica di una riga, non hanno un test DOM proprio.
