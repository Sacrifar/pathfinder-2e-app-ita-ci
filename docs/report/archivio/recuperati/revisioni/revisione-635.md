# Revisione PR #635: il contatore degli slot non va a capo a 375 px (QA n269)

Branch `origin/claude/fix-slot-count-375` (head `409aaedbb`), base `origin/lavoro/migliorie-6`. Ho solo letto il codice: nessun test e nessun browser.

**Esito: 0 alte, 0 medie, 0 basse.**

## Cosa ho controllato

### 1. La causa e la correzione
La causa è la regola `.mobile-sheet-host * { min-width: 0 }` (`mobile-character-sheet.css:22`, CSS-MAPPA §2 riga 52). CSS-MAPPA indica come rimedio `flex: 0 0 auto`, `white-space: nowrap` oppure un `min-width` esplicito, ed è quello che fa la PR:
- **Contatore.** `.slot-icons .slot-count` ora ha `flex: 0 0 auto` e `nowrap`. Con `flex-shrink: 0` il `min-width: 0` del telefono non conta più: il contatore non scende sotto la propria larghezza, che con `nowrap` è quella di una riga.
- **Gruppo scintille + contatore.** `:where(.spell-level-header) .slot-icons { flex-shrink: 0 }`.
  - La specificità è 0,1,0, la stessa della regola base `.slot-icons`.
  - Nessun'altra regola su `.slot-icons` imposta `flex` o `flex-shrink`: non ce ne sono in `src/styles`, e `mobile-character-sheet.css` non nomina né `.slot-icons` né `.slot-count` (lo verifica anche il test).

### 2. L'uso di `:where`
- `:where` tiene la regola debole quanto `.slot-icons`, quindi una futura regola di un singolo contenitore la batte senza dover alzare la specificità.
- `:where` è già usato nello stesso modo, per esempio in `:where(.weapon-actions-grid) > .healing-steps-note` della #631.
- La regola sta in `desktop.css`, accanto a `.spell-level-header`, `.slot-icons` e `.slot-count`. È coerente con la lista «Prima di toccare un CSS» (punti 1 e 4): niente `!important` e niente stile in linea.

### 3. Dove vale
Tutti i gruppi `.slot-icons` della linguetta Incantesimi stanno dentro `.spell-level-header`:
- `SpellsPanel.tsx:846-848`;
- `PreparedSlotGroup.tsx:82-86`;
- `RestrictedSlots.tsx:46-50` (Fonte divina, Maestria negli Incantesimi);
- `ArchetypeSpellEntry.tsx:109-111`.

Il contatore `SpellSlotCount` è sempre uno `span.slot-count` dentro `.slot-icons`, quindi la correzione copre tutti i punti in cui compare.

### 4. Spazio a 375 px
- **Spazio disponibile.** L'intestazione è larga circa 343 px, padding di 16 px per lato compreso.
- **Caso peggiore delle scintille.** 6 scintille (14 px più 4 px di spazio) e «6/6» occupano circa 140 px. Al titolo restano circa 200 px.
- **Il titolo va a capo.** Il titolo è un `h5` o un bottone comprimibile; sul telefono ha `min-width: 0`, quindi può andare a capo.

### 5. Test
`slotCount375.css.test.ts` legge le due regole dal foglio di stile e controlla che il CSS del telefono non le ridefinisca. jsdom non calcola l'impaginazione, quindi l'aspetto reale va visto nel browser.

## Da ricontrollare nel browser

Valgono le 8 righe del report del delegato. In più:

1. **Avviso del curricolo del Mago (375, IT).** Serve un Mago con una scuola che ha il curricolo e un rango senza l'incantesimo del curricolo. Nell'intestazione del rango ci sono tre elementi: titolo, avviso e slot.
   - Il titolo comprimibile resta toccabile, senza scorrimento orizzontale.
   - L'avviso va a capo in una colonna leggibile, non una parola per riga.
   - Se diventa una colonna troppo stretta, l'avviso va spostato sotto il titolo.
2. **Quattro o più slot con un titolo lungo (375, EN).** Per esempio «Spell Mastery - Spell Rank 6»: il contatore sta sulla stessa riga delle scintille.

## Comandi

Solo lettura: `gh pr view`, `git fetch`, `git diff`, `git show`, `git grep`.
