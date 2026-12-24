# F3-B: sotto-scelte come tendina nel Plan

Data 2026-11-14. Branch del worktree riserva-b2 (base `lavoro/fase3-chiusura`). Destinatario: Coord-B.

## Esito
Fatto, test mirati verdi, `tsc -b` e eslint puliti. Non verificato nel browser (vedi sotto).

## Cosa fa
Nel Plan desktop le sotto-scelte semplici di un talento (righe figlie, `PlanChoice`) si scelgono con una `<select>` nella riga invece di aprire `PlanChoiceModal`. Scegliere un'opzione chiama `choice.select(character, valore)` e poi `onCharacterUpdate`: stessa funzione del modale (sostituisce la `choices` della voce del talento, ricalcola con `recalculateCharacter` dentro lo slot; mai cancellazioni per livello).

Una sotto-scelta è "semplice" (`isInlinePlanChoice`, `levelSections.ts`) se: non è testo libero; ha da 1 a 20 opzioni (20 = soglia oltre cui il modale aggiunge la ricerca); nessuna opzione ha descrizione propria; la `description` dello slot non è testo di regole condiviso.

**Decisione presa, da confermare**: ogni slot di un talento porta in `description` il testo dell'intero talento padre (`featPlanChoices.ts:208`), quindi con la regola "nessuna descrizione" quasi nessuna scelta sarebbe stata una tendina (anche Canny Acumen finiva nel modale "descrittivo"). Per gli slot con `parentId` che inizia per `feat-` quella `description` NON conta (il padre è già una riga cliccabile col suo testo); per gli altri slot (privilegi di classe, retaggio, cancelli del Cineticista...) una `description` resta testo di regole e tiene il modale.
Restano nel modale: opzioni con descrizione propria (domini, incantesimi, ecc.), testo libero, elenchi > 20, slot non-talento con regole condivise, e tutto il mobile (la tab Build mobile non riceve `character`/`onCharacterUpdate` e il `BuildChoice.onClick` apre ancora il modale).

## File
- `src/components/desktop/levelSections.ts`: `INLINE_PLAN_CHOICE_MAX_OPTIONS`, `isInlinePlanChoice`, `selectInlinePlanChoice`; la riga figlia porta `inlineChoice: slot` se semplice.
- `src/components/desktop/LevelSidebar.tsx`: props opzionali `character` / `onCharacterUpdate`; componente `InlineChoiceSelect` (segnaposto `choice.select`, valore salvato non più in elenco mantenuto come opzione); se la riga è inline il clic sulla riga non apre il modale e la riga del valore testuale è sostituita dalla select.
- `src/components/desktop/DesktopCharacterLayout.tsx`: solo il passaggio delle due prop a `LevelSidebar`.
- `src/styles/desktop.css`: regole `.choice-card .choice-inline-select` (+ `.unanswered`, `:focus-visible`) subito dopo `.choice-value.no-value`, perché `.choice-card` e `.choice-value` stanno lì (CSS-MAPPA: scheda desktop e builder → `desktop.css`). Solo token `--desktop-*`, niente `!important`, niente stile in linea.
- Test: `levelSections.test.ts` (nuovo describe, 3 casi), `LevelSidebar.test.tsx` (nuovo, 4 casi).
- Nessuna stringa i18n nuova (riuso `choice.select`).

## Giro 2 (revisione opus)
- **Punti 1-2 (piano in ritardo)**: `useWarmPlanCharacter` tiene il piano vecchio per centinaia di ms. Ora `LevelSidebar` riceve `planStale` (`planCharacter !== character`, calcolato in `DesktopCharacterLayout`) e `onPickPlanChoice` (callback stabile con ref: applica `slot.select` al personaggio CORRENTE, non a quello del piano). Dopo una scelta la select mostra subito il valore nuovo (stato locale `optimistic`, azzerato appena il piano è aggiornato); finché `planStale` tutte le tendine sono disattivate e le righe figlie (`parentId`) non aprono il modale. Logica pura in `getInlineSelectState` (`levelSections.ts`), testata.
- **Punto 3**: la select di un livello futuro è `disabled` (non raggiungibile da tastiera).
- **Punto 4**: righe con tendina non risposta mostrano anche «Scelta richiesta» (`builder.choiceRequired`, riga discreta sotto la select); un valore salvato fuori dalle opzioni mostra il nome (traduzione del talento se è un talento, via `levelSections`) e non l'id grezzo; `character` non è più passato a `LevelSidebar`. Nota: la memo di `LevelSidebar` era comunque annullata da `onLevelChange` inline (`DesktopCharacterLayout`, arrow nuova a ogni render): non toccato, fuori dal compito.
- Test: `LevelSidebar.test.tsx` (7 casi più 3 su `getInlineSelectState`). Il test dell'evento reale (scegliere → valore nuovo subito) non è simulabile senza libreria DOM: coperto dalla logica pura; da vedere nel browser.
- Da ricontrollare nel browser (1440): Mago 3 con Canny Acumen, cambia Volontà → Tempra: la tendina non rimbalza sul valore vecchio e resta disattivata per un istante; talento innato: cambia tradizione, la riga dell'incantesimo non è usabile finché il piano non si aggiorna.

## Codice morto "Scelte in sospeso" (secondario)
`buildLevelSections` produce solo i livelli 1-20 (unico `sections.push` alla riga 723, con il livello del ciclo): la sezione di livello 0 non esiste mai. Rimosso: ramo `level === 0` e classe `pending-choices-section` in `LevelSidebar.tsx`, ramo in `MobileCharacterSheet.tsx`, regola `.pending-choices-section` in `desktop.css` (tenuto `@keyframes pulse`: lo usano altri CSS), chiave `feat.pendingChoices` da `en.ts` e `it.ts` (nessun altro uso, parità conservata).

## Comandi
- `npm install`, `npm run generate:pf2e-data` (worktree nuovo; `public/assets/themes` ripristinato).
- `npx vitest run LevelSidebar.test.tsx levelSections.test.ts PlanChoiceModal.test.tsx`: 44/44 verdi.
- `npx vitest run src/components/mobile src/i18n`: 54/54 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.

## Cosa NON è verificato
- Nessun giro nel browser (aspetto della select nella riga, larghezza dell'elenco aperto, riga con valore salvato, ritardo del Plan "caldo" `useWarmPlanCharacter` dopo la scelta).
- Il test della scelta chiama `selectInlinePlanChoice` (la funzione che l'`onChange` invoca) e non simula l'evento nel DOM (nessuna libreria DOM nel repo).
- Le righe nei livelli futuri restano non cliccabili (`.choice-card.future { pointer-events: none }`, invariato): la select vi è inattiva, come prima il modale.

## Da ricontrollare nel browser
1. Desktop 1440, `/sheet/<id>`, Maga/Mago livello 3 con Canny Acumen nello slot generale: nel Plan, sotto il talento, la riga indentata "Canny Acumen — …" mostra una tendina con Tempra/Riflessi/Volontà/Percezione; scegliere cambia il valore, le salvezze/percezione sulla scheda si aggiornano, ricaricando la scelta resta.
2. Stesso PG, tendina senza scelta: segnaposto "Seleziona…" in corsivo e bordo oro della riga "scelta richiesta".
3. Un talento con opzioni descrittive (es. scelta di dominio) o testo libero (Lore): il clic sulla riga apre ancora il modale.
4. Mobile 375 (tab Build): le stesse righe aprono ancora il modale (nessuna tendina); sezioni dei livelli senza intestazione "Scelte in sospeso".
5. Scatto a 1440 del Plan con la tendina chiusa e con l'elenco aperto (larghezza della colonna Plan).
