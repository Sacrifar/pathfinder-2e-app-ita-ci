# SR14: il talento dello slot aperto non conta nei prerequisiti (B271 LOW-1)

**Esito: corretto.** Aprendo uno slot occupato, il talento che lo occupa (e quelli che ha concesso) esce dalla vista del personaggio usata per i prerequisiti: scegliere un altro talento lo sostituirebbe, quindi non può soddisfarne i prerequisiti.

## Cosa cambia
- `characterAtLevel(character, level, openSlotFeatIndex?)` ([characterAtLevel.ts](../../src/utils/characterAtLevel.ts)): terzo parametro opzionale, indice in `character.feats` del talento dello slot aperto. Lo toglie dalla vista insieme ai talenti con `grantedBy` che punta a lui (id slug, `rawId` o `featId` salvato). Cache per `(livello, esclusi)`, nessuna modifica ai dati salvati (la vista non viene mai memorizzata).
- `findOpenSlotFeatIndex(character, slotType, level, slotIndex)` ([featSelection.ts](../../src/utils/featSelection.ts)): stessa regola con cui `applyFeatSelection` sceglie il talento da sostituire (N-esimo talento di quel tipo e livello, esclusi quelli concessi dalla specializzazione).
- `FeatBrowser` ([FeatBrowser.tsx](../../src/components/desktop/FeatBrowser.tsx)): nuova prop `openSlotFeatIndex`, passata a `characterAtLevel`.
- `CharacterSheetPage` ([CharacterSheetPage.tsx](../../src/pages/CharacterSheetPage.tsx)): calcola l'indice dallo slot aperto (`selectionType`, `selectionLevel`, `selectionSlotIndex`) e lo passa ai 5 selettori (antenato, classe, archetipo, abilità, generale).
- `featPlanChoices.ts`: **non toccato**. Lì il talento scelto sta in `entry.choices` del talento che apre la scelta, non in `character.feats`: non esiste un occupante da escludere (la vista resta quella del livello della voce).

File fuori dall'elenco del brief ma necessari: `featSelection.ts` (helper) e `CharacterSheetPage.tsx` (unico chiamante che conosce lo slot aperto).

## Prove (`src/utils/characterAtLevel.test.ts`, 14 test verdi)
- Dedizione del Mago a L8 nello slot archetipo di L8: «Arcana di Base» soddisfatto senza esclusione, NON soddisfatto con `findOpenSlotFeatIndex(...)`; i talenti salvati restano intatti.
- Dedizione a L4 e Arcana di Base a L8: aprendo lo slot L8 la Dedizione conta (soddisfatto); aprendo lo slot L4 della Dedizione non conta.
- Talenti concessi dall'occupante escono con lui; due viste con esclusioni diverse non si confondono in cache.
- `findOpenSlotFeatIndex`: N-esimo per tipo/livello, `undefined` per slot vuoto, tipo assente o talenti di specializzazione.

## Verifiche
- `npx vitest run` su FeatBrowser*, featPlan*, prereq*, featSelection*: 29 file, 311 test verdi.
- `npx tsc -b` 0 errori; eslint sui 5 file 0 problemi; `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE.
- Non verificato: suite completa e browser.

## Da ricontrollare nel browser
1. PG Guerriero L10 con Dedizione del Mago nello slot archetipo di L8: aprire quello slot (clic sul talento) → «Arcana di Base» e «Lancio di Incantesimi Base del Mago» NON selezionabili (prerequisito non soddisfatto); sostituire con un altro talento funziona ancora.
2. Stesso PG con la Dedizione nello slot di L4 e un altro talento in uno slot archetipo di L8: aprendo lo slot L8 «Arcana di Base» è selezionabile.
3. Slot vuoto: nessuna differenza rispetto a prima. Verificare anche su mobile (stesso selettore).
