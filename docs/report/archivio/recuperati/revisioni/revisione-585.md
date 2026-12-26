# Revisione PR #585 (fix QA n255, scheda)

Base `lavoro/migliorie-6` 9e87d0223, testa 1379381bc (2 commit). Solo lettura. Merge con la base pulito (albero 5250e523c).

## Esito per punto

1. **«Rimuovi» per indice.** Va bene.
   - Le righe «Talento aggiunto» (`levelSections.ts:687`) e «Talento gratuito» (`levelSections.ts:667`) passano l'indice della voce in `character.feats`: `feats` è `character.feats || []` (riga 224).
   - La linguetta Talenti, desktop (`SheetTabContent.tsx:171`) e mobile (`DesktopCharacterLayout.tsx:503`), passa `character.feats.indexOf(feat)`. FeatsPanel passa gli oggetti salvati, anche dal dettaglio touch (`resolveDetailFeat`), quindi l'indice è giusto.
   - In `CharacterSheetPage.tsx:598-599` l'indice vale solo se la voce in quella posizione è il talento da togliere (slug o `_id`). Se nella lista si sceglie un altro talento si torna alla stima dallo slot.
   - L'indice si azzera in `handleOpenSelection` e `handleCloseSelection`, e il browser si chiude dopo «Rimuovi» (`FeatBrowser.tsx:628-629`), quindi non resta un indice vecchio.
   - Le righe degli slot normali passano da `onOpenSelection`: indice nullo, stessa stima di prima (`slotIdxs[selectionSlotIndex]`). Lo slot e la sua rimozione prendono entrambi la prima voce in ordine, quindi sono coerenti. Il comportamento non cambia rispetto alla base.
   - Il test `CharacterSheetPage.removeAddedCopy.dom.test.tsx` usa le righe vere del piano.
2. **Mente Cosciente.** Va bene. I sei nomi in `FOUNDRY_SPEC_NAMES_IT` (`classSpecializations.ts:122-128`) sono identici a quelli di `translations.ts:1139-1144`. Le descrizioni italiane c'erano già (`classSpecializationDescriptionsIt.ts:85-90`).
3. **«Abilità: Non scelta».** Funziona per il Taumaturgo, ma l'elenco dei nomi femminili è incompleto (B1).
4. **Colonna in stampa.** Va bene, e non si basa su `slotType`.
   - `leftFreeFeats` (`printLevels.ts:99-103`) usa `isFeatWithoutSlot`, che guarda le righe degli slot, l'origine e `grantedBy`; di `slotType` controlla solo `'impulse'`. Poi usa la categoria del talento (`def.category`) e il tratto archetipo.
   - Un talento concesso (con `grantedBy`) resta a destra.
   - `printLayoutPages.ts:122-126` toglie una sola occorrenza per ogni voce di sinistra. Una copia concessa con lo stesso nome resta a destra. `indexOf` non può dare -1, perché `leftFreeFeats` è un sottoinsieme di `freeFeats`.
   - Il renderer (`PrintPage2.tsx:40-49`) disegna le righe `features` in tutte e due le colonne, con il corsivo dei pianificati.

**Guardia rawFeatsReads.** Ho rifatto la scansione con le stesse espressioni del test sui file della PR, alla testa 1379381bc.
- `DesktopCharacterLayout.tsx` e `SheetTabContent.tsx` hanno 0 letture: il marcatore sta sulla riga prima, come commento a sé.
- `levelSections.ts`, `printLevels.ts`, `CharacterSheetPage.tsx` e `PlanChoiceSummary.tsx` hanno letture, ma sono già in ALLOWED, quindi nessuna riga è vecchia.
- Gli altri file toccati hanno 0 letture.
- Il file della guardia non è cambiato. La guardia dovrebbe essere verde. Le altre guardie intere non le ho rilanciate.

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse

**B1. `notChosenKey` non conosce tutti i nomi femminili** (`src/utils/planChoiceSummaryLabel.ts:11`).
- Il genere si decide con un'espressione regolare sull'etichetta italiana. Restano fuori due righe che `PlanChoiceSummary` mostra davvero:
  - «Pratica animistica» (`featurePlanChoices.ts:218`, mostrata da `AnimistModal.tsx:206`);
  - «Fonte Divina» (`featurePlanChoices.ts:152`, mostrata da `ClericModal.tsx:384`).
  Tutte e due mostrano ancora «Non scelto».
- `(?![a-zà-ù])` esclude anche «Armatura», che è femminile.
- Il report del delegato (checklist 13) dice che vale «per tutte le finestre». Il caso segnalato dal QA però è corretto.
- **Fix:** aggiungere `Pratica|Fonte|Armatura|Conoscenza|Scuola|Forma|Mente|Specializzazione`. Meglio ancora un campo del genere sullo slot del piano, deciso da chi crea l'etichetta. Aggiungere al test i casi dell'Animista e del Chierico.

**B2. Il JSDoc di `summaryPromptLabel` è finito su `notChosenKey`** (`src/utils/planChoiceSummaryLabel.ts:4-12`).
- `notChosenKey` è stata inserita fra il commento `/** Row heading of a plan slot… */` e `summaryPromptLabel`. L'editor ora mostra quella documentazione sulla funzione sbagliata.
- **Fix:** spostare `notChosenKey` sotto `summaryPromptLabel`, oppure prima del JSDoc.

**B3. «Rimuovi» da una riga «Talento gratuito» di un talento di origine non fa niente** (`src/pages/CharacterSheetPage.tsx:598`).
- Caso: un talento concesso dal retaggio o dal background (prefissi in `ORIGIN_RULE_PREFIXES`) di cui il giocatore ha anche una copia sua.
- «Rimuovi» viene offerto, perché `hasOnlyOriginCopies` è falso. L'indice della riga però punta alla copia di origine, e `withoutRemovedFeat` toglie solo quella. Il ricalcolo la rimette, e la copia del giocatore resta: il clic sembra non avere effetto.
- Prima della PR, con `removeIdx = -1`, si toglievano le copie del giocatore e restavano quelle di origine.
- È un caso raro.
- **Fix:** usare l'indice cliccato solo se la voce non è di origine (esportare `isOriginFeatEntry` da `backgroundItemFeats.ts`); altrimenti `-1`.

## Fuori lista (preesistente)

- `src/data/classSpecializationDescriptionsIt.ts:87` (L'Onda Oscillante) contiene ancora «Mindshift: quando usi un'azione con il tratto mindshift». Per decisione dell'utente deve essere «Mutamento Mentale» / «tratto mutamento mentale».

## Da ricontrollare nel browser

- Animista senza pratica scelta, finestra della classe: dopo B1 deve dire «Pratica animistica: Non scelta».
- Chierico senza Fonte Divina, finestra della classe: dopo B1 deve dire «Fonte Divina: Non scelta».

## Non verificato

- Nessun test eseguito: la revisione è di sola lettura e non ho rilanciato le guardie intere.
- La guardia rawFeatsReads l'ho controllata solo con la scansione rifatta sui file della PR.

## RIEPILOGO

0 alte, 0 medie, 3 basse.
- I punti 1, 2 e 4 sono corretti. La rimozione usa l'indice della voce, controllato su slug e `_id`; la stampa segue la categoria e `isFeatWithoutSlot`, non `slotType`.
- B1: «Non scelta» manca per «Pratica animistica», «Fonte Divina» e «Armatura».
- B2: il JSDoc è sulla funzione sbagliata.
- B3: «Rimuovi» sulla riga di una copia di origine non ha effetto quando esiste anche una copia del giocatore.
- rawFeatsReads: nessun file nuovo né riga vecchia. Fuori lista: «Mindshift» in L'Onda Oscillante.
