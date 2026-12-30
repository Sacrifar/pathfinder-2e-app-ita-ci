# Revisione PR #682 — `claude/fix-scelta-talento` (5d2218dfb su 49c708b65)

FL-A1 (selettore aperto su un talento già preso), FL-A2 («Rimuovi» su un talento concesso), g («Compra» in Opzioni arma).

## Verdetto
**Da correggere: 0 alte, 1 media, 0 basse.**

## Rilievi

### Alti
Nessuno.

### Medi
**M1 — `CharacterSheetPage.tsx`, `handleOpenFeatBrowser`: l'indice della riga è usato per scrivere senza controllare che indichi ancora quel talento.**
- `const index = entryIndex !== undefined && current?.feats[entryIndex] ? entryIndex : …`: basta che a quell'indice ci sia *una* voce. Prima della PR l'indice serviva solo a riconoscere il posto della seconda classe, e «Rimuovi» lo usa solo dopo `isTargetFeat`. Ora diventa `replaceIndex` di `applyFeatSelection`, cioè la voce che viene sovrascritta.
- Le righe del piano in Creazione (`levelSections.ts`, righe 372, 681 e 702) calcolano l'indice su `planCharacter.feats`. `useWarmPlanCharacter` tiene il piano precedente finché quello nuovo non è pronto, «centinaia di ms», di più su un telefono lento. `LevelSidebar` blocca il clic solo sulle righe figlie (`choice.parentId && planStale`), non sulle righe dei talenti.
- Scenario: si toglie un talento, oppure si sceglie un talento che aggiunge o toglie voci concesse (`applyGrantedFeats` filtra e accoda), e gli indici dopo quella voce scorrono. Se nella finestra in cui il piano è ancora quello vecchio si clicca la riga di un talento più in basso, `current.feats[entryIndex]` è un'altra voce. Il selettore mostra il talento giusto (`preSelectedFeatId = featId`), ma «Seleziona» sostituisce la voce sbagliata, anche di un altro livello e tipo di posto. Può anche bloccare o sbloccare il selettore in base a una voce che non è quella cliccata.
- È lo stesso tipo di guasto che FL-A1 corregge (la scelta finisce sulla voce sbagliata), senza nessun segnale per il giocatore.
- Correzione: accettare `entryIndex` solo se `current.feats[entryIndex].featId === featId` (meglio anche con lo stesso `level` quando arriva `entryLevel`); altrimenti ripiegare su `findIndex`. Serve un test con indice «vecchio» che punta a un'altra voce.

### Bassi
Nessuno.

## Controllato e corretto
- **FL-A1:** `openedFeatTarget` prende livello, tipo di posto e posizione dalla voce. `replaceIndex` salta il ramo che unisce le scelte e il ramo «aggiungi» e sostituisce proprio quella voce, tenendo `planChoiceId`. `slotType` e `customSlot` vengono dalla voce aperta, e `openSlotFeatIndexFor` lascia fuori dai prerequisiti la voce aperta. Il controllo della specializzazione (`isSpecializationGrantTag`) resta attivo anche con `replaceIndex`.
- **FL-A2:** `isGrantedFeatEntry` copre origine, concessi da un talento presente sulla scheda (anche sopra il livello, invariante del builder), privilegi e specializzazioni (concedente che non è un talento). Il talento scelto con l'eredità resta del giocatore, e anche la voce rimasta senza concedente.
  - `hasOnlyGrantedCopies` nasconde «Rimuovi»; `withoutRemovedFeat` tiene le copie concesse.
  - `handleRemoveFeat` esce se restano solo copie concesse; con una copia presa dal giocatore toglie quella.
  - Slug e `_id`: il concedente viene risolto con `getFeatById` e confrontato con `canonicalId`, quindi vale per entrambe le forme.
- **Bloccati:** `isLockedFeatEntry` copre eredità, impulsi e concessi. In questi casi «Seleziona» è spento, c'è la nota `feats.lockedEntry` (EN e IT presenti) e `handleSelectFeat` non scrive nulla.
- Nessun ciclo d'import nuovo: `featSelection → backgroundItemFeats → heritageFeatChoices → originGrants`, e `heritageFeatChoices` non importa `featSelection`.
- **g:** `disabled` ora include `!canAfford(character, runeCost)`, come in armatura e scudo. La scritta «Fondi insufficienti» c'era già.
- Fusione con #685 (stesso `WeaponOptionsModal.tsx`): `git merge-tree` pulito, e le due modifiche stanno su righe diverse.
- Effetto più largo dichiarato nel report, che giudico accettabile: i figli di General Training, Kata di Base, Multitalented e simili diventano «concessi» e si cambiano dalla riga della scelta.

## Da ricontrollare nel browser
1. Le tre ricette del report (FL-A1, FL-A2, g) a 1440 e 375, IT ed EN.
2. Dopo M1: togliere un talento di 2° in Creazione e cliccare subito la riga di un talento di livello più alto. Il selettore deve sostituire quella voce, non un'altra.
3. Linguetta Talenti: un talento figlio di General Training non ha «Rimuovi» né «Seleziona» attivo, e dalla riga in Creazione si cambia ancora.

## Comandi eseguiti
- `git fetch -q origin`; `git log` e `git diff origin/lavoro/migliorie-6...origin/claude/fix-scelta-talento`.
- `git show` di `featSelection.ts`, `CharacterSheetPage.tsx`, `levelSections.ts`, `useWarmPlanCharacter.ts`, `LevelSidebar` (grep `planStale`), `WeaponOptionsModal.tsx`, `ArmorOptionsModal.tsx`, `backgroundItemFeats.ts`, `heritageFeatChoices.ts` (import).
- `git merge-tree --write-tree` con #683, #684 e #685: nessun conflitto.
- Nessun test lanciato (revisione in sola lettura).

## Delta 20cbd715e
**M1 chiusa. Approvata: 0 alte, 0 medie, 0 basse.**
- `isClicked` accetta l'indice solo se la voce ha lo stesso `featId` e lo stesso livello. Altrimenti cerca con lo stesso criterio; se non trova nulla, il selettore resta bloccato e non scrive niente.
- Le tre righe del piano in `levelSections.ts` passano `f.level`. `preSelectedFeatLevel` serve solo al titolo, dove vince `selectionLevel` (`target.level`), quindi il titolo non cambia.
- Il test nuovo copre l'indice vecchio che punta a un'altra voce.
- Comandi: `git fetch -q origin`; `git show 20cbd715e`; grep di `preSelectedFeatLevel`. Nessun test lanciato.
