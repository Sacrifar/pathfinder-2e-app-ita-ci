# Revisione PR #638: seconda classe, PR 5 (slot dei talenti di classe della seconda classe)

Branch `origin/claude/seconda-classe-talenti` (head `ae47750d4`), base `claude/seconda-classe-privilegi`; contiene `9ab983501`. Ho solo letto il codice; non ho lanciato test.

**Esito: 0 alte, 0 medie, 0 basse.**

## Regola (Dual Class, GMG pp. 192-193)

- **Fonte.** Il Gamemastery Guide non è tra i .txt dei manuali: in GM Core la variante non c'è, e nessun .txt contiene «dual class». Ho quindi verificato sulla citazione del report e sulla mia conoscenza della regola: «gains the class feats and class features for both classes at each level», più i gradi iniziali al massimo tra le due classi e i talenti di abilità e gli aumenti in più del Ladro.
- **Cosa copre la PR.** Uno slot di talento di classe in più ai livelli in cui la **seconda** classe prende talenti di classe (`levelingSchedule.ts:108-115`, `getFeatLevels(secondaryClassId, 'classFeats')`). Lo slot c'è solo con la variante accesa e con una seconda classe diversa dalla prima. È corretto.
- **Cosa rimanda, dichiarato.** I talenti di abilità e gli aumenti del Ladro come seconda classe e i gradi iniziali al massimo vanno alla PR 6; i rilevatori per classe alla PR 7.

## Slot, selettore, stampa, mobile

- **Una sola fonte degli slot.** `getCharacterFeatSlots` è l'unico punto: tutte le chiamate passano di lì (piano, stampa, rimozione degli slot custom, conteggio nella pagina); `getAllFeatSlotsUpToLevel` non ha più chiamanti diretti fuori dal modulo.
- **Le voci non si mescolano.** Gli slot `secondClass` prendono solo le voci con lo stesso `slotType`, come quelli di archetipo (`featSlotRows.ts:91`). Gli slot di classe non prendono le voci della seconda classe:
  - una voce della seconda classe ha `source: 'class'`;
  - ma il ripiego sulla `source` scatta solo se manca lo `slotType`, e qui lo `slotType` c'è.
- **Una mappa sola.** `FEAT_PICKER_SLOT` sostituisce le tre copie della mappa selettore → slot (scelta, rimozione, svuotamento).
- **Il selettore della seconda classe.**
  - `FeatBrowser` riceve `classId = secondaryClassId` e il titolo «Talento di classe (Mago)».
  - Un talento dello slot, riaperto dalla sua riga, riapre il selettore della seconda classe (`CharacterSheetPage.tsx:219`). Prima l'avrebbe risalvato come `class`.
- **Mobile.** La regex della riga scelta accetta `secondClassFeat…`. Il piano è lo stesso `buildLevelSections`.
- **Stampa.** L'etichetta è «Talento di classe (2ª classe)»; lo slot sta nella colonna destra, con quelli di classe e archetipo.

## I due falsi positivi nei prerequisiti

1. **Il nome di una specializzazione di un altro tipo non basta più** (`prereqValidator.ts:859-865`). L'eidolon drago dell'Evocatore non è un «dragon instinct».

   Per controllare che il cambio non tolga nulla di valido, ho passato tutti i prerequisiti dei 6.486 talenti con la regex `specTypePattern`. I casi in cui il tipo trovato è diverso dal tipo della specializzazione del personaggio erano **già** un «no» anche prima:
   - frasi come «fire is in your elemental philosophy», «exactly one kinetic element» e «Order of the Gate» non passavano già il confronto per nome;
   - il possesso dei talenti nominati si controlla prima.

   I tipi con un nome che non contiene nessuna parola nota (Ordine, Causa, Patrono, Metodologia, Racket…) restano al confronto per nome. Nessun prerequisito valido viene perso.
2. **Un avviso della seconda classe non ribalta un «no» della prima.** Il secondo controllo, sulla vista della seconda classe, conta solo se dà un «sì» pulito (`prereqValidator.ts:283-291`).
   - La vista è `secondaryClassModalView`, cioè la proiezione marcata, con gli id dei talenti in forma di slug. È memorizzata per oggetto personaggio.
   - Il controllo condivide con il personaggio livello, caratteristiche e gradi, quindi può far passare solo prerequisiti legati alla classe. Corrisponde a «all the class features of both classes».

## Dedizione della propria classe

`isOwnClassDedication` (`featAvailability.ts:47-58`) esclude anche la Dedizione della seconda classe, ma solo con la variante accesa. A variante spenta la seconda classe non conta: è corretto.

## Modalità builder

- **Variante spenta.** Il talento resta in `feats`, inattivo (`isInactiveArchetypeFeat`). Anche i talenti concessi da lui restano inattivi, con la stessa ricorsione dell'Archetipo Gratuito. Riaccesa la variante, tutto torna.
- **Livello.** Lo slot segue il livello. Scendendo il talento resta; risalendo torna nel suo slot (test).
- **Salvataggio.** `migrateCharacter` non riscrive `slotType: 'secondClass'` (test di salvataggio e ricarica).

## IT/EN

- Due chiavi nuove in entrambe le lingue: `builder.secondClassFeat` e `builder.secondClassFeatShort`.
- Il nome della classe nell'etichetta è localizzato (`useLocalizedName` nella pagina).

## Osservazioni (non rilievi)

- **Una frase del report da correggere.** Il punto «Seconda classe tolta con un talento nel suo slot: la voce resta, inattiva» dice più del codice.
  - `isInactiveArchetypeFeat` spegne le voci `secondClass` solo con `dualClass` spento.
  - Con la variante accesa e senza seconda classe valida, la voce resta **attiva** senza slot, come un talento della prima classe dopo un cambio di classe (comportamento dichiarato al punto «Cambio di seconda classe»).
  - Questo stato si ottiene solo scegliendo come prima classe la stessa della seconda: `ClassBrowser` esclude la prima dalla scelta della seconda, e la seconda non si può svuotare.
  - È un caso raro e coerente con la regola del builder. Va solo riscritta la frase del report.
- **Fuori ambito, preesistente** (lo segnala già il delegato). Nel confronto per nome, `requiredSpecName.includes(charSpecNameIt)` è sempre vero con `nameIt` vuoto.

## Da ricontrollare nel browser

Valgono le 8 righe del report del delegato (DC2 Guerriero + Mago, a 1440 e a 375, IT ed EN). In più:

1. **Guerriero + Bardo (maestro), slot «Talento di classe (Bardo)» al livello 2.** Nel selettore i talenti «maestro muse» sono disponibili, senza avviso.
2. **Barbaro (furia) + Evocatore con eidolon drago, slot di classe del Barbaro.** «Draconic Arrogance» non è disponibile («dragon instinct»).

## Comandi

Solo lettura: `gh pr view`, `git diff`, `git show`, `git grep`. Ho passato con `node` i prerequisiti dei talenti in `src/data/pf2e/feats`, in sola lettura e con la regex del validatore. Ho cercato la variante con grep nei .txt dei manuali, senza trovarla.
