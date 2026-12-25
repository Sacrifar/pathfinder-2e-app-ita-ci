# SF2 basse J: analisi (riserva-01, ferma a budget prima del codice)

Branch `lavoro/sf2-basse-j` creato da `lavoro/seguiti-finali-2` (65ca037be), albero pulito, nessun commit. Testo dell'analisi riportato dal coordinatore dal messaggio della riserva.

## Rilievo 1: «oppure» tra regole RollOption (presente)
- Funzioni: `requiredToggleAtoms` (activeRules.ts ~420-436, requisiti) e `dependentToggleAtoms` (~441-452, cascata di spegnimento). Oggi ciascuna scorre tutte le regole toggleable con quell'option e unisce gli atomi positivi (AND).
- Casi reali (stessa option, predicati diversi, sorgenti diverse): `arrival-damage` (Ostentatious Arrival, pred spellshape:ostentatious-arrival; Explosive Arrival, pred spellshape:explosive-arrival); `unarmed-ikon` (gleaming-blade / hands-of-the-wildling / titans-breaker, pred `<ikon>:unarmed`); `on-all-fours` (hunter-automaton senza predicato, dog-kholo, born-of-animal pred change-shape:yaoguai); `target:metal` (conductive-weapon senza predicato / elemental-gift pred elemental-gift:metal); `attunement-shift`. Nessun caso nella stessa sorgente.
- Disegno proposto: raggruppare per option.
  - Requisiti: se un gruppo ha una regola senza predicato o con tutti gli atomi toggle già accesi → nessun requisito; altrimenti richiedere solo gli atomi mancanti della regola con meno mancanti.
  - Cascata: X acceso si spegne quando cade A solo se una regola di X cita A in positivo E nessuna regola di X resta soddisfatta (senza predicato, oppure tutti gli atomi positivi di tipo toggle accesi; l'atomo appena spento conta come non soddisfatto).
- Test reale per la cascata: feat Ostentatious Arrival + Explosive Arrival, activeToggles [spellshape:ostentatious-arrival, spellshape:explosive-arrival, arrival-damage]; spegnere il primo → arrival-damage resta; spegnere anche il secondo → si spegne. Per i requisiti nessun caso reale con atomi toggle: regole sintetiche (mock di getActiveRules o fixture).

## Rilievo 2: cascata saltata per ira, stati di classe, condizioni (presente)
- situationalToggles.ts ~170-203: `setSituationToggle` ritorna subito per self:effect:rage, CLASS_STATE_TOGGLES e self:condition:*, senza il blocco finale (dependentToggleResolver / requiredToggleResolver, ~214-222).
- Da fare: calcolare il risultato del ramo, poi applicare i dipendenti se on=false e i requisiti se on=true. Prova: toggle con predicato self:effect:rage acceso, `setSituationToggle(…,'self:effect:rage',false)` → spento.

## Rilievo 3: GlobalDiceDisplay.manualRoll.test.ts:57, useDiceRoller.tsx:283
Non ancora guardato (vedi brief del lotto in docs/HANDOFF.md).
