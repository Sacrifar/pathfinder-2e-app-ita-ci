# Revisione del correttivo B1 della #794 (claude/fix-bug-banco-1)

Punta nuova `7fedc1a88`, punta già revisionata `8e90c8ed4`, merge-base `fa03252e4`. Diff letto: `git diff 8e90c8ed4 7fedc1a88 -- src` (4 file: `archetypeDedication.ts`, `backgroundItemFeats.ts`, `backgroundOwnEntry.ts` nuovo, `rimozioneConcessi.test.ts`), più le due righe di `docs/`.

Revisione in sola lettura. Le prove sono girate in due worktree staccati nello scratchpad (punta e merge-base), poi rimossi. Nel repo è cambiato solo questo report.

## Esito: 0 alte, 0 medie, 1 bassa (il residuo R2b, che il report del delegato descrive in modo inesatto; popolazione reale quasi nulla), 1 cosmetica

Il ripiego fa quello che B1 chiedeva. R1, R1b, R3 e R4 sono rossi senza ripiego. R2 e R2b sono rossi senza la guardia del background. Il caso con due Dedizioni che concedono lo stesso talento è migliore del merge-base. Il residuo R2b invece **non** «si toglie a mano», come dice il report: la voce resta e non si può togliere. Si chiude con una condizione su una riga, provata. **Consiglio: correggere R2b (una riga e un'attesa del test), poi si può unire dopo la CI.**

## Rilievi

### C1 (bassa, regressione rispetto al merge-base su schede vecchie): nel residuo R2b la voce rimasta non si può togliere
- **Scenario:** scheda vecchia (voce senza `grantedBy`) con un background che dà lo stesso talento della Dedizione. Esempio: Alkenstar Tinker con Alchemist Dedication. La scheda ha `alchemical-crafting` `bonus@1/bonus` (background) e `bonus@2/archetype` (Dedizione vecchia), tutte e due senza `grantedBy`.
- **Sonda, alla punta:** dopo «Rimuovi» sulla Dedizione e la riapertura restano `bonus@1` e `bonus@2`. `hasOnlyGrantedCopies` vale `true`: per `isBackgroundOwnEntry` tutte e due le voci sono «copia del background», quindi `isGrantedFeatEntry` le dà come concesse. **«Rimuovi» non viene offerto** (la sonda, che ripete `handleRemoveFeat`, non cambia nulla). Anche «Svuota» le salta: `clearableSlotFeats` esclude `isLockedFeatEntry`, che include `isGrantedFeatEntry` (letto, `featSelection.ts:256` e `:515`). La voce di livello 2 è `slotType: 'archetype'` e `occupiesFeatSlot` vale `true`. **Non ho verificato** se lo slot di archetipo del 2° si può ancora riempire con un altro talento: se restasse bloccato per sempre, la gravità salirebbe a media. La decisione, con soglia zero, non cambia.
- **Non è una deviazione del delegato:** la guardia del background è il criterio che avevo proposto io nella revisione precedente. Il buco sta nel criterio, non nell'implementazione.
- **Sul merge-base:** resta solo `bonus@1` (quella del background).
- **Il report del delegato** («quella in più si toglie a mano») **è inesatto**. Lo stato era lo stesso già a `8e90c8ed4`: il correttivo non lo peggiora, ma non lo chiude.
- **Dove può capitare:** ho incrociato i talenti concessi in modo fisso dalle Dedizioni con quelli dati dai background. Ci sono 36 coppie. Le più comuni:
  - Additional Lore: 17 Dedizioni × 7 background (Archaeologist, Library Dweller…). È ripetibile, quindi la copia vecchia della Dedizione dovrebbe lasciare addestrata la sua Conoscenza (dedotto, la sonda ha provato solo Alchemical Crafting);
  - Alchemical Crafting: 5 Dedizioni × 4 background;
  - Multilingual (Linguist × 16 background);
  - Trick Magic Item, Streetwise, Courtly Graces, Diehard, Recognize Spell, Underwater Marauder, Titan Wrestler, Snare Crafting, Experienced Tracker, Lie to Me.
- **Frequenza quasi nulla:** servono le schede senza `grantedBy`.
  - Il primo codice che scrive concessi `source: 'bonus'` è `abd5ca3b0` (2026-01-19, `CharacterSheetPage.tsx:634`), e li scrive già con `grantedBy: feat.id`.
  - Al genitore (`abd5ca3b0^`), `source: 'bonus'` compare solo in `FeatsPanel` (lettura).
  - Nessuna strada dell'app ha quindi mai scritto il concesso di una Dedizione senza `grantedBy`. Quelle voci possono venire solo da schede modificate a mano o da strade che non ho trovato.
  - Quando però capita, l'effetto resta e il giocatore non ha modo di toglierlo.
  - Vale anche per B1: la sua popolazione reale è la stessa.
- **Correzione provata:** una voce del background è sempre al 1° livello (`ensureBackgroundItemFeats` la scrive a `level: 1`), mentre un concesso di una Dedizione non lo è mai (le Dedizioni sono dal 2° livello in su). In `removeDedicationAndArchetypeFeats`:
  ```ts
  && !(f.level <= 1 && isBackgroundOwnEntry(character.backgroundId, f))
  ```
  Il codice di `abd5ca3b0` scriveva il concesso a `level: targetLevel`, cioè al livello della Dedizione (≥ 2): la condizione regge anche sulle voci di quel formato. Se una voce vecchia fosse al 1° livello, la correzione si comporterebbe come la punta di oggi (la voce resta), senza danni nuovi.

  Ho provato questa riga nel worktree della punta, su una voce sintetica al 2° livello:
  - R2b dà `['bonus@1']`, come il merge-base;
  - R1, R1b, R2, R3, R4 e gli altri 38 test di `rimozioneConcessi` restano verdi;
  - la sonda dà `after ["bonus@1/bonus/-"]`.

  L'attesa di R2b va cambiata in `['bonus@1']`, e conviene rinominarlo (per esempio «la voce vecchia della Dedizione se ne va, quella del background resta»).
- **Rischio della correzione:** una copia del background salvata sopra il 1° livello andrebbe via con la Dedizione. Nessun codice attuale la scrive così. Se succedesse, il ricalcolo (`ensureBackgroundItemFeats`) la rimette a `level: 1`: per Additional Lore riparte dalla Conoscenza predefinita del background.

### C2 (cosmetica): il report del delegato e la riga di MAPPA
- Nel report, il paragrafo «Residuo (R2b)» va corretto secondo C1: restano due voci e non si tolgono a mano. Se si applica la correzione, il residuo sparisce.
- La riga di `MAPPA-APP.md` sull'eccezione è giusta. Con la correzione può dire «non la copia del background, che è al 1° livello».

## Le domande del brief

**`isBackgroundOwnEntry` equivale a `!isGrantedFeatEntry` per le voci senza `grantedBy`?** Sì: la guardia è `!isBackgroundOwnEntry`, che per queste voci coincide con `!isGrantedFeatEntry`. Per una voce senza `grantedBy` `isGrantedFeatEntry` si riduce a `isOriginFeatEntry`, cioè a `isBackgroundOwnEntry`: il ramo dei prefissi d'origine richiede `grantedBy` e l'altro esce con `false`. Quindi `!isGrantedFeatEntry` ≡ `!isBackgroundOwnEntry`, che è ciò che il codice fa. La formula della mia revisione precedente diceva esattamente questo, «cioè non le voci del background». Lo spostamento in `backgroundOwnEntry.ts` è un trasloco puro: corpo identico, `canonicalId` rinominato `canonicalFeatId`, riesportazioni in `backgroundItemFeats` per i chiamanti esistenti.

**I test nuovi sono rossi senza ripiego?** Sì. Con `archetypeDedication.ts` riportato a `8e90c8ed4`:
- R4 è rosso (48 Dedizioni con avanzi);
- R1, R1b e R3 sono rossi;
- R2 e R2b sono verdi.

Togliendo solo la guardia `!isBackgroundOwnEntry`, R2 e R2b diventano rossi: la guardia serve.

**Schede concrete, per la funzione cambiata (`removeDedicationAndArchetypeFeats`):**
1. *Dedizione con GrantItem, scheda vecchia, slug e `_id`* (R1, R1b): la voce va via. Il merge-base la riconosceva solo per slug (`grantedFeatIds.includes(featId)`); `featAliases` aggiunge l'`_id`.
2. *Background che concede lo stesso talento*: R2 regge. R2b vedi C1.
3. *Copia presa a mano* (R3: `skill@4` accanto alla vecchia `bonus@2`): resta solo quella presa a mano. Ho controllato i produttori di `source: 'bonus'` nel codice (grep su `src/utils`): tutti scrivono `grantedBy`, tranne `ensureBackgroundItemFeats` (escluso dalla guardia) e l'anteprima di `featPlanChoicePreview` (non salvata). Nessuna strada di importazione o migrazione scrive `bonus`.
4. *Due Dedizioni che concedono lo stesso ripetibile* (Aldori al 2° e Chelaxian Scion al 4°, Additional Lore senza `grantedBy` su tutte e due), poi rimozione di Aldori:
   - alla punta, dopo la riapertura, resta `4/chelaxian-scion-dedication` (la concessione di Chelaxian viene rimessa e firmata);
   - sul merge-base, `[]`: si perdeva anche quella di Chelaxian.

   La punta è migliore.
5. *Livello abbassato e rialzato:* il ripiego non guarda il livello del personaggio. La rimozione è esplicita e prende le voci a ogni livello, come per `grantedBy`. Non c'è un caso nuovo rispetto a `8e90c8ed4`, dove questi scenari erano già provati (R4 della revisione precedente).
6. *Doppia Classe:* il ripiego tocca solo le Dedizioni d'archetipo (`removeDedicationAndArchetypeFeats`). Il ramo della seconda classe non cambia. Nessuna differenza dal diff.

**R4 copre davvero tutte le Dedizioni?** Sì per i nomi. Ho estratto i nomi dei `GrantItem` con lo stesso `split('.').pop().toLowerCase().replace(/\s+/g,'-')` e li ho confrontati con i talenti per nome. Nessun talento ha uno slug diverso da quel nome (nessun disallineamento). Quelli che non si risolvono sono azioni o privilegi, non talenti, o modelli `{…}`.

## Comandi eseguiti

| Comando | Dove | Risultato |
|---|---|---|
| `npm test -- --run src/utils/rimozioneConcessi.test.ts` | punta | 42 verdi |
| stesso, con `archetypeDedication.ts` di `8e90c8ed4` | punta | 4 rossi (R4, R1, R1b, R3) |
| stesso, senza la guardia del background | punta | 2 rossi (R2, R2b) |
| sonda R2b (`hasOnlyGrantedCopies`, rimozione a mano) | punta / merge-base | vedi C1 |
| sonda due Dedizioni con Additional Lore | punta / merge-base | vedi punto 4 |
| incrocio Dedizioni × background e nomi dei `GrantItem` | punta | 36 coppie, nessun disallineamento di nome |
| `rimozioneConcessi` + sonde con la correzione proposta | punta | 43 verdi, solo R2b rosso (attesa da aggiornare) |

**Non eseguiti:** suite completa, `tsc -b`, lint, `test:guardie` (sola lettura, regola dei controlli pesanti). Nulla verificato nel browser.

## Da ricontrollare nel browser
- Con la correzione C1: una scheda vecchia con Archaeologist e Aldori Duelist Dedication, poi «Rimuovi» sulla Dedizione. Deve restare una sola Additional Lore, quella del background, e la Conoscenza della Dedizione non deve più risultare addestrata.
