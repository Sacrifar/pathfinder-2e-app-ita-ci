# Seguiti buff 3, lotto W: Morente e Ferito

Branch `claude/buff3-w-40a209` (da `fix/seguiti-buff-3`, ebb9bd9f). Esito: 4 punti su 4 chiusi.

## Regola implementata (Player Core, Condizioni, dal JSON `conditions/dying.json` e `wounded.json`)
- Dying: "Any time you lose the dying condition, you gain the Wounded 1 condition, or increase your wounded condition value by 1 if you already have that condition."
- Dying: "If you lose the dying condition ... and are still at 0 Hit Points, you remain unconscious."

## Punto 1: perdere Morente → Ferito (+ Privo di sensi a 0 PF): FATTO
- Causa: la X di Morente chiamava `removeConditionWithGrants`, che toglie Morente e (a cascata) Privo di sensi, e non sapeva nulla di Ferito né dei PF.
- Fix: nuova funzione `loseDyingCondition(conditions, dyingId, currentHP)` in `src/utils/conditionModifiers.ts` (immutabile, id assente → stessa lista):
  - sempre: Ferito 1, o Ferito +1 se già presente (una sola voce);
  - PF ≤ 0: Morente sparisce, Privo di sensi resta/viene aggiunto (non duplicato); Prono, Impreparato, Accecato restano concessi da lui;
  - PF > 0: si usa `removeConditionWithGrants` (come nel lotto T: Privo di sensi concesso sparisce, resta solo Prono esplicito); un Privo di sensi esplicito già presente resta.
- `handleRemoveCondition` in `DesktopCharacterLayout.tsx` instrada la rimozione di Morente (slug `dying`) a `loseDyingCondition` con `character.hitPoints.current`.
- Prove (`conditionModifiers.test.ts`, describe "perdere Morente"): Morente 2 a 0 PF → `unconscious`+`wounded` (Ferito 1, concesse blinded/off-guard/prone, CA −6 = −4 stato −2 circostanza); Ferito 1 → Ferito 2 (una sola voce); PF 5 → `prone`+`wounded`, niente Privo di sensi; Privo di sensi esplicito a PF>0 resta, Ferito 2→3; a 0 PF Privo di sensi esplicito non si duplica; immutabilità; id assente.

## Punto 2: Ferito nell'interfaccia desktop: NON era un difetto (solo filtrato? no)
- Verifica: `ConditionBrowser` non filtra nulla (Ferito è nell'elenco, "Ferito" in IT via `conditionNameTranslations`), `ActiveConditions` lo elenca come ogni condizione, e Ferito è a valore (`isValued`): ha i controlli +/− e la X. Mancava solo che Ferito arrivasse da Morente (punto 1).
- Test che fissano il comportamento: `ActiveConditions.test.tsx` (Ferito 2 in italiano con valore, +/− e X; Ferito 1 con "−" disabilitato e "+" libero) e `conditionModifiers.test.ts` (Wounded esiste ed è a valore).

## Punto 3: `_handleAdvanceRound`: tolto codice morto
- Non era chiamato da nessuna parte (`grep`): rimosso da `DesktopCharacterLayout.tsx` (toglieva condizioni scadute con un `filter` senza `removeConditionWithGrants`). Nessun cambio di comportamento.

## Punto 4: `simplifyFoundryFormula` con parentesi negativa: FATTO
- Causa: il regex delle parentesi aritmetiche richiedeva una cifra iniziale (`\d+`), quindi `(-4+5)d6` non si valutava.
- Fix: `src/utils/pf2e-math.ts` ammette un `-` iniziale (`-?\s*\d+...`).
- Prove (`pf2e-math.test.ts`): `(-4+5)d6` → `1d6`; `(-4+3)d6` → `0d6`; `(@actor.level-12+5)d6` a livello 8 → `1d6`; `2d6+(-4+5)` → `2d6+1`; `(-1.5*2+6)d4` → `3d4`.

## Comandi e risultati
- `npx vitest run src/utils/pf2e-math.test.ts` verde (12); `src/utils/conditionModifiers.test.ts` + `src/components/desktop/ActiveConditions.test.tsx` verdi (60).
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi riga in fondo.

## Non verificato / note
- Non è implementato (fuori brief): "se ottieni Morente da Ferito, il valore di Morente aumenta del valore di Ferito" e le eccezioni (Numb to Death, Furia ferita): il Morente si aggiunge a mano col valore voluto.
- Perdere Morente per cura (PF > 0 dopo la cura) non passa da qui: la cura non toglie Morente da sola; resta la X.
- Browser non usato (nessun CSS toccato).

## Da ricontrollare nel browser
- Desktop (1440) e mobile (375): scheda → condizioni → aggiungere Morente 2, PF a 0, premere la X di Morente: compaiono "Ferito" (valore 1) e "Privo di sensi" con le voci "Prono/Impreparato/Accecato (da Privo di sensi)"; Morente sparito.
- Stesso con Ferito 1 già presente: Ferito passa a 2. Con PF > 0: Ferito 1 e solo Prono, niente Privo di sensi.
- Condizioni → "Ferito": si aggiunge dal browser con valore, +/− funzionano, la X lo toglie.
