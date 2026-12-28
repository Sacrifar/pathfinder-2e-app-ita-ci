# Revisione delta PR #633 (seconda classe, PR 4): correzione di A1

Branch `origin/claude/seconda-classe-privilegi`. Delta da `f5ef9b631` a `1001e88e6`; comprende anche il merge `4166a0b95` con la correzione della #628 M1, già rivista in revisione-628b.md.

**Esito: 0 alte, 0 medie, 1 bassa.** A1 della revisione-633 è chiusa.

## Cosa ho controllato

### 1. Tutte le finestre di classe passano dalla riscrittura
- `ClassModalHost.tsx:133-141` è l'unico punto che apre una finestra di classe:
  - `WizardModal`, `OracleModal`, `ChampionModal`, `RogueModal`, `AlchemistModal`, `FighterModal`, `GuardianModal`, `GunslingerModal`, `InventorModal`, `SummonerModal`, `SwashbucklerModal`, `ThaumaturgeModal`, `ClericModal`, `SorcererModal`, `WitchModal`, `DruidModal`, `PsychicModal` e `MagusModal` sono importati solo da `ClassModalHost` e da `lazyComponents`;
  - `ClassModalHost` è montato solo da `DesktopCharacterLayout`, che serve sia il desktop sia il telefono.
- Per la seconda classe il personaggio passato alla finestra è `secondaryClassModalView`, cioè la proiezione marcata, in entrambi i rami (incantatore e non incantatore).
- Il ritorno è `recalculateCharacter(applySecondaryClassModalUpdate(character, c))`.
- `fromProjection` toglie il marcatore e rimette:
  - le due classi;
  - le due specializzazioni;
  - `abilityBoosts.class` del personaggio.
- La tab Incantesimi della seconda classe (`SpellsPanel.tsx:113-115, 1134`) usa la stessa proiezione e `applySecondaryClassViewUpdate`, che passa anch'esso da `fromProjection`.

### 2. Il marcatore sopravvive dentro le finestre
- Lo spread degli oggetti copia anche le proprietà con chiave Symbol, quindi i patch del tipo `{ ...character, ... }` conservano il marcatore.
- Nessun aiutante delle finestre clona il personaggio. Ho cercato `structuredClone` e `JSON.parse(JSON.stringify(...))` in `src/utils`, `src/components` e `src/hooks`: compaiono solo su statblock di evocazioni, predicati delle regole e tiri dei dadi, mai su un `Character`.

### 3. Caso Chierico claustrale + Mago con la WizardModal vera
Ho seguito il percorso nel codice; nessun test lo esegue (vedi B1).
- Lato finestra:
  - `WizardModal.tsx:172-181`: `handleMasteryPick` chiama `setSpellMasteryChoice(character, …)`, che a sua volta chiama `withSpellMasteryChoices` (`wizardSpellbook.ts:387-393`, che fa `{ ...character, feats }`);
  - il risultato porta ancora il marcatore, quindi `recalculateCharacter(next)` lo restituisce invariato. Il ricalcolo con la classe Mago, che toglieva il Domain Initiate, non avviene più.
- Lato host:
  - la riscrittura riporta il personaggio a Chierico (prima classe) e Mago (seconda classe), e il ricalcolo dell'host lavora sul personaggio vero;
  - `ensureCloisteredDomainInitiate` vede il Chierico claustrale e tiene il talento con il dominio scelto;
  - le caselle di Spell Mastery della seconda classe nascono comunque: `processSecondaryClassSpellcasting` → `processClassSpellExtras` → `buildSpellMasterySlots` (`classSpellExtras.ts:338`).

### 4. Il marcatore non arriva al salvataggio né all'export
- La riscrittura toglie il marcatore (`dropProjectionMark`). Il test lo verifica con `Object.getOwnPropertySymbols(written)` uguale a `[]`.
- Anche se il marcatore sfuggisse:
  - l'export usa `JSON.stringify` (`characterExport.ts:40`);
  - la sincronizzazione cloud passa da `JSON.parse(JSON.stringify(...))` (`firebaseSync.ts:52`);
  - in entrambi i casi la chiave Symbol si perde.

### 5. Usi interni della proiezione
- `secondaryClassSpellcasting.ts:56-70` esegue i singoli passi sulla proiezione, mai `recalculateCharacter`:
  - `initializeSpellcastingForClass`;
  - `processClassSpellExtras`;
  - `migratePreparedSlotsStep`;
  - `applySorcererEvolutionSpells`;
  - `recalculateSpellcastingProficiency`;
  - `applyPsychicMindKeyAbility`.
- Il risultato è costruito su `base`, che non ha il marcatore.
- `focusCalculator.ts:242`, `printSpells.ts:316` e `featurePlanChoices.ts:138` leggono soltanto dalla proiezione. Le `select` del piano lavorano sul personaggio (`current`), non sulla proiezione.
- `SpellsPanel` e i moduli che importa non chiamano `recalculateCharacter`.

### 6. Regola del potenziamento di classe
- Il GMG (pp. 192-193) non dice a quale classe appartenga il potenziamento chiave.
- L'app ne ha uno solo, della prima classe, come già fa il piano della #628. Tenerlo nella riscrittura è coerente.

## Rilievi

### B1 (bassa): manca un test sul caso della A1 (Chierico claustrale + Mago)
- **Dove:** `src/utils/projectionMark.test.ts:31-50`.
- **Cosa manca:**
  - i casi coprono Guerriero + Chierico claustrale, ma non il caso esatto della A1, in cui il dominio è della **prima** classe e la finestra è quella del Mago;
  - `ClassModalHost.secondClass.dom.test.tsx:19-21` sostituisce `WizardModal` con uno stub, quindi nessun test passa dalla finestra vera.
- **Perché è solo bassa:** oggi il percorso è corretto (punto 3).
- **Rischio:** se un aiutante della WizardModal un giorno ricostruisse il personaggio senza spread (o con `structuredClone`), il ricalcolo interno tornerebbe attivo e nessun test se ne accorgerebbe.
- **Correzione proposta:** aggiungere a `projectionMark.test.ts` un caso così:
  1. Chierico con dottrina `doctrine_cloistered`, Domain Initiate con un dominio scelto, e Mago come seconda classe;
  2. `throughModal(c, view => setSpellMasteryChoice(view, <incantesimo del libro>))`, oppure un altro cambiamento della finestra del Mago;
  3. atteso: la voce Domain Initiate con le stesse `choices` (il dominio) è ancora presente e `classId` resta il Chierico.

## Da ricontrollare nel browser
Personaggio di prova: Chierico claustrale con Domain Initiate e un dominio scelto, Classe Doppia accesa e Mago come seconda classe. Controlli a 1440 e a 375, in IT e in EN.
- Apri la finestra del Mago (seconda classe) e scegli un incantesimo in Spell Mastery.
  - **Atteso:** il Domain Initiate resta, con lo stesso dominio, e la riserva di focalizzazione del Chierico resta invariata.
  - **Atteso:** nella tab del Mago compare la casella di Spell Mastery.
- Nella finestra dello Psichico come seconda classe (scheda DC2), scegli «Accettazione Emotiva».
  - **Atteso:** la linguetta «Psichico» passa a Carisma.
  - **Atteso:** il potenziamento di classe resta quello della prima classe.
- Salva, esporta il JSON e reimportalo.
  - **Atteso:** il personaggio si carica identico e nel file non c'è nessuna chiave estranea.

## Comandi
- Solo lettura e confronto sui branch: `git fetch`, `git diff`, `git show`, `git grep`.
- Nessun test eseguito in locale (il report del delegato dichiara verdi i file pertinenti).
