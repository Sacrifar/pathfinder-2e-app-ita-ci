# Seguiti buff 3, lotto W2: Morente, Ferito, Privo di sensi

Branch `claude/buff3-x-502af8` (da `fix/seguiti-buff-3`, 95a7ce31). Esito: 4 punti su 4 chiusi.

## Regole (dai JSON `dying.json`, `wounded.json`, `unconscious.json`, Player Core)
- Wounded: "If you gain the dying condition while wounded, increase your dying condition value by your wounded value."
- Dying: "You lose the dying condition automatically and wake up if you ever have 1 Hit Point or more." / Unconscious: "If you are restored to 1 Hit Point or more, you lose the dying and unconscious conditions and can act normally on your next turn."
- Dying: "if it ever reaches dying 4, you die" (massimo `dyingMax`, 5 con Diehard); Foundry limita Ferito a `dyingMax - 1`.

## Punto 1: Morente con Ferito, massimi: FATTO
- Causa: `handleAddCondition` metteva il valore scelto; Ferito non aveva tetto.
- Fix: nuova `gainedConditionValue(conditions, conditionId, value, dyingMax)` in `src/utils/conditionModifiers.ts` (Morente = scelto + Ferito, max `dyingMax`; Ferito max `dyingMax - 1`; altre invariate). Usata da `handleAddCondition` (`DesktopCharacterLayout.tsx`, con `getGeneralFeatStats(character).dyingMax`). `ActiveConditions.tsx`: "+" di Ferito disabilitato a `dyingMax - 1` (come già Morente a `dyingMax`). `loseDyingCondition` accetta `dyingMax` (4° parametro, default 4) e non porta Ferito oltre `dyingMax - 1`.
- Prove: `conditionModifiers.test.ts` (Ferito 1 + Morente 1 → 2; Ferito 2/3 + Morente 2 → 4, con Diehard 5; Ferito 9 → 3, Diehard 4; altre invariate; Ferito max con perdita di Morente 3→3, Diehard 3→4); `ActiveConditions.test.tsx` (Ferito 3 "+" disabilitato, Ferito 2 libero, Morente 4 disabilitato, 3 libero).

## Punto 2: guarigione a ≥1 PF perde Morente e Privo di sensi: FATTO
- Fix: nuova `restoreHitPoints(conditions, currentHP, dyingMax)`: PF < 1 → stessa lista; con Morente → `loseDyingCondition` (Ferito +1, Morente e Privo di sensi concesso spariscono, resta Prono come lotto T); senza Morente, Privo di sensi marcato → tolto con `removeConditionWithGrants`. Chiamata da `handleHPChange` (layout desktop) e, per coerenza, dall'`onHPChange` di `MobileCharacterSheet.tsx` (il foglio mobile ha una propria gestione dei PF: stessa regola), solo quando i PF passano da ≤0 a ≥1.
- Prove: Morente 2 → PF 5 → `prone` + `wounded` (valore 1), niente Privo di sensi (anche tra le concesse); Privo di sensi marcato → PF 1 → sparisce, Ferito invariato; Privo di sensi manuale resta; PF 0 → stessa lista; Diehard Ferito 3 → 4.

## Punto 3: marcatore del Privo di sensi di Morente: FATTO
- `loseDyingCondition` a 0 PF aggiunge `{ id, source: 'dying' }` (`DYING_UNCONSCIOUS_SOURCE`); quello già presente (manuale) non viene toccato né marcato. Il tipo condizione aveva già `source?`.
- Prove: marcato vs esplicito (`toMatchObject({source:'dying'})` / `not.toHaveProperty('source')`) e i due casi del punto 2 (marcato tolto, manuale resta).

## Punto 4: pulizia `SkillDisplay`/`SkillsPanel`: FATTO
- `SkillDisplay` spostato in `src/types/skill.ts` (non riesportato da `types/index.ts`); `import type` aggiornati in `sheetStats.ts`, `MobileCharacterSheet.tsx`, `CombatColumn.tsx`; `SkillsPanel.tsx` rimosso (`git rm`).
- CSS (`desktop.css`, scelto perché le regole stavano già lì; `index.css` per la riga nella lista di stampa): grep conferma che `skills-panel` non è usata in nessun `.tsx`/`.ts`. Tolti: i selettori `.skills-panel .skill-name` e `.skills-panel .skill-modifier` (restano le regole di `.combat-column`), il blocco `.skills-panel` con il commento "Skills Panel (left side of content)", il blocco `.skills-panel` nella media query 1024px e la riga `.skills-panel,` nel selettore di stampa in `index.css`. `.skills-grid` lasciata (fuori richiesta).

## Comandi e risultati
- `npx vitest run src/utils/conditionModifiers.test.ts src/components/desktop/ActiveConditions.test.tsx`: 75 verdi. `src/components/mobile`, `CombatColumn`, `sheetStats`: 31 verdi.
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi messaggio finale.

## Non verificato
- Browser non usato. Nessuna prova di componente per `handleHPChange`/`handleAddCondition` (stanno dentro `DesktopCharacterLayout`; la logica è nelle funzioni pure testate).
- Il valore di Morente cambiato a mano con "+" non aggiunge Ferito (solo l'aggiunta dal browser condizioni).
- Eccezioni a Ferito (Numb to Death, ecc.) non modellate.

## Da ricontrollare nel browser
- Desktop 1440 e mobile 375: Ferito 1, aggiungere Morente 1 dal browser condizioni → Morente 2.
- Ferito: "+" disabilitato a 3 (4 con Diehard); Morente: "+" disabilitato a 4.
- Morente 2 a 0 PF, aprire gestione PF e curare a 5 → sparisce Morente e Privo di sensi, restano Prono e Ferito 1; a 0 PF togliere Morente con la X → Ferito 1 + Privo di sensi, poi curare → Privo di sensi sparisce.
- Privo di sensi aggiunto a mano con PF > 0, poi cura/danno → resta.
- Abilità in scheda (desktop colonna combattimento e mobile) invariate dopo la rimozione delle regole `.skills-panel`; stampa (Ctrl+P) senza differenze.

## Giro 2 (revisione opus: 2 bloccanti + 1 minore)
Prima di iniziare: `git merge fix/seguiti-buff-3` (Y e U2) nel branch, un solo conflitto in `docs/LEZIONI-AGENTI.md` (due righe in coda, tenute entrambe).

### Bloccante 1: Privo di sensi manuale a 0 PF: CORRETTO
- Causa: `restoreHitPoints` toglieva solo il Privo di sensi marcato `source: 'dying'`, ma gira solo al passaggio da ≤0 a ≥1 PF, quindi ogni Privo di sensi presente era a 0 PF.
- Frase della description (`unconscious.json`) che il fix implementa: "If you are unconscious and at 0 Hit Points, but not dying... If you are healed, you lose the unconscious condition" (e "If you are restored to 1 Hit Point or more, you lose the dying and unconscious conditions").
- Fix: al passaggio da ≤0 a ≥1 PF `restoreHitPoints` toglie OGNI Privo di sensi memorizzato (via `removeConditionWithGrants`: il Prono staccato resta). Il sonno a PF > 0 non passa dal passaggio e resta. Il marcatore `source: 'dying'` non serve più: tolto del tutto (`DYING_UNCONSCIOUS_SOURCE` e il test del marcatore).
- Test cambiati in `conditionModifiers.test.ts` (describe "guarigione a 1 PF o più"): il vecchio "Privo di sensi messo a mano resta anche con PF > 0" fissava il comportamento sbagliato (la guarigione da 0 PF lo lascia) → ora "Privo di sensi a mano a 0 PF → cura a 5: tolto"; il vecchio test con marcatore diventa "stabilizzato a 0 PF (Ferito 1 + Privo di sensi) → cura a 8: Privo di sensi sparisce, Ferito invariato"; nuovo "sonno a PF > 0 non passa da qui" (stessa lista per 12→20 e 12→5).

### Minore: `restoreHitPoints` decide lei il passaggio
- Nuova firma `restoreHitPoints(conditions, previousHP, currentHP, dyingMax)`: stessa lista se `previousHP >= 1` o `currentHP < 1`. Tolti i controlli duplicati in `DesktopCharacterLayout.tsx` (`handleHPChange`) e `MobileCharacterSheet.tsx` (`onHPChange`). Aggiunto `getDyingMax(character)` (da `generalStats`, 4 se manca) per i punti con personaggi parziali.

### Bloccante 2: altri punti in cui i PF salgono: INSTRADATI
- `src/utils/treatWounds.ts` (`applyTreatWounds`): condizioni da `restoreHitPoints(prima, dopo)`, poi su successo si toglie Ferito (come prima: "The wounded condition ends if someone successfully restores Hit Points to you using Treat Wounds").
- `src/components/desktop/RestModal.tsx` (`handleLongRest`): `restedConditions = restoreHitPoints(updatedConditions, PF prima, PF dopo il riposo)` al posto di `updatedConditions` nel personaggio finale.
- `src/utils/necromancerThralls.ts` (`addHealing`, usata da Reclaim Power): stesso instradamento, solo se il personaggio ha `conditions`.
- Prove: `treatWounds.test.ts` (stabilizzato a 0 PF con Privo di sensi + Ferito 1 → cura a 8: niente Privo di sensi; Morente 2 → niente Morente né Privo di sensi; fallimento critico / fallimento: condizioni invariate), `necromancerThralls.test.ts` (Reclaim Power da 0 PF: Morente e Privo di sensi spariscono, Ferito +1; a 0 PF che restano a 0 la lista è la stessa), `conditionModifiers.test.ts` (riposo lungo da 0 PF con Morente: `applyLongRestToConditions` + `restoreHitPoints` → Prono + Ferito, niente Morente né Privo di sensi).

### Differenza rispetto al brief del giro
- Il brief diceva "Curare ferite a 8 PF → Ferito 1 invariato". Con Curare ferite riuscito Ferito FINISCE (wounded.json, regola già implementata prima di questo lotto e testata: "removes wounded only on success"). Ho tenuto la regola dei dati: dopo la cura niente Privo di sensi e niente Ferito; con Ferito 1 e un fallimento (nessun PF) tutto resta com'è. Se il coordinatore intende altro, va deciso come regola.

### Comandi e risultati
- `npx vitest run` su RestModal, ActiveConditions, mobile, conditionModifiers, treatWounds, necromancerThralls: 145 verdi. `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.

### Non verificato
- Il cablaggio di `RestModal.handleLongRest` e di `handleHPChange` (layout e mobile) non ha un test di componente (nessuna infrastruttura DOM nel repo): è coperto dalle funzioni pure e da tsc.
- Altre cure che cambiano i PF (incantesimi di guarigione dal tiro dadi, ecc.) non sono instradate: l'ambito era quello dei tre file; se esistono altri percorsi che alzano i PF, vanno cercati a parte (`grep "hitPoints" ` con `current +`).

### Da ricontrollare nel browser (desktop 1440 e mobile 375)
- Morente 2 a 0 PF, "Riposo" → riposo lungo: Morente e Privo di sensi spariscono, Ferito 1 compare.
- Privo di sensi aggiunto a mano con PF 0, gestione PF → cura a 5: sparisce (resta Prono); con PF 10 e Privo di sensi a mano (sonno), una cura di 3 PF non lo toglie.
- Riposo → Curare ferite riuscito da 0 PF con Privo di sensi: Privo di sensi e Ferito spariscono.
- Negromante con Reclaim Power: da 0 PF e Morente, distruggere un servo → Morente e Privo di sensi spariscono.
