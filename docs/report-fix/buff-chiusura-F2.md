# Report F2: dadi e impulsi (chiusura buff, 2026-11-13)

Branch `claude/buff-chiusura-f2-d971fb` (base `fix/buff-chiusura` `71889626`). Tipo: implementazione. Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito

| Punto | Esito |
|---|---|
| 1. Inno Coraggioso: +1 solo sul danno iniziale | Il codice era già corretto (`splitImpulseDamage` + `armImpulseDamage`); aggiunti i test con i numeri del brief che lo fissano. Nessuna modifica di logica. |
| 2. Cure degli impulsi: bottone "Cura", senza critico | Corretto (nuovo flag `healing`, helper `getImpulseDamageButtons`, finestra dadi aggiornata). |
| 3. "Danno al mantenimento" tagliato | Corretto in CSS (riga propria con testo a capo tra le parole). Da ricontrollare nel browser. |

## Punto 1: Inno Coraggioso su iniziale + persistente

Regola (`courageous-anthem.json`, description): "You and all allies in the area gain a +1 status bonus to attack rolls, damage rolls, and saves against fear effects." Il danno persistente non è il tiro per i danni dell'impulso: la decisione di progetto (brief) è che il bonus va solo sul danno iniziale, mai sul persistente (né sulle cure).

Verifica: `GlobalDiceDisplay.handleImpulseDamageRoll` chiama `armImpulseDamage(impulseData, doubleDamage)`; i dati dell'impulso arrivano da `splitImpulseDamage` (ImpulsePanel), che tiene il termine iniziale separato (`initialDamage`) dagli altri (`otherDamage`). La spunta armata entra solo in `initialDamage`. Il "+1 nel totale" visto dal QA era il +1 sul solo termine iniziale.

Test aggiunti (`src/utils/impulseRollModifiers.test.ts`, describe "Inno Coraggioso armato…"):
- `9d10` iniziale + `7d4` persistente, Inno armato: `initialDamage` `9d10`, formula tirata `9d10+1 + 7d4`, spunta consumata.
- critico: `18d10+2 + 14d4` (il +1 raddoppia sul solo iniziale, il persistente resta senza bonus).
- con buff sempre attivo +1: `9d10+1 + 7d4` (bonus sul solo iniziale).

Giro di revisione (opus), solo test:
- Nuovo test "Retch Rust (danno iniziale + persistente reali)": parte dalla description reale di Retch Rust (`extractImpulseDamageParts`, formule valutate su un Bardo L18, stessi passi di `ImpulsePanel.handleOpenImpulseDiceBox` righe 612-632: `splitImpulseDamage` + spunte di `getCourageousAnthemScopedRollModifiers` + `armImpulseDamage`): formula iniziale col +1, persistente senza, spunta consumata. Se il passaggio di `initialDamage`/`otherDamage` si rompe, il test fallisce.
- Il test del buff di stato +1 già attivo ora verifica davvero la non cumulabilità: buff `damage` +1 di stato → `getImpulseDamageBuffs` = 1, l'Inno non offre la spunta `impulse-damage`, e anche armando le spunte offerte il tiro resta `9d10+1 + 7d4` (+1 totale).

## Punto 2: cure degli impulsi

Causa: la finestra dadi mostrava sempre "Danno" + "Critico" per ogni impulso, anche per quelli che curano soltanto (Pizzico d'Erbe, Balsamo dell'Oceano) e per i tiri di cura a parte.

Regola (`dash-of-herbs.json`, description): "…who regains @Damage[(…)d8+4[healing]] HP…". Una cura non è danno: nessun critico, nessun bonus ai danni (già così per la formula; ora anche per i bottoni).

Modifiche:
- `src/types/dice.ts`: nuovo campo opzionale `ImpulseRollData.healing`.
- `src/utils/impulseRollModifiers.ts`: `splitImpulseDamage` imposta `healing: true` quando il tiro principale è fatto solo da cure; `healingRollFormula` (tiri di cura a parte) lo imposta sempre; nuova `getImpulseDamageButtons(impulse)` → `['healing']` oppure `['damage', 'critical']`.
- `src/components/common/GlobalDiceDisplay.tsx`: i bottoni dei danni d'impulso si costruiscono da `getImpulseDamageButtons`; per la cura un solo bottone con la chiave esistente `impulse.healing` ("Cura"/"Healing"), titolo `Cura: <formula>`. Niente stringhe nuove.

Test (stesso file, describe "bottoni del tiro dei danni…"): Pizzico d'Erbe e Balsamo dell'Oceano (description reali, L8) → `healing: true`, bottoni `['healing']`; `healingRollFormula('1d8')` → `['healing']`; danno, danno + persistente, danno + cura, solo persistente → `['damage', 'critical']`. Aggiornata l'attesa di `splitImpulseDamage` per la sola cura (ora include `healing: true`).

## Punto 3: "Danno al mantenimento" tagliato

Causa: il tiro a parte è un `.blast-dice-btn` (`flex: 1`) nella stessa riga flex `.blast-dice-buttons` del bottone principale; la riga non andava a capo e su mobile la regola generale `min-width: 0` schiaccia i figli flex (CSS-MAPPA sez. 2), quindi restavano ~85 px a 1440 e meno a 375 con la parola spezzata.

Modifica: `src/styles/impulse-panel.css` (file degli impulsi, vedi CSS-MAPPA sez. 1; si carica con `ImpulsePanel.tsx`), subito dopo `.blast-card .blast-dice-buttons`:
- `.impulse-card .blast-dice-buttons { flex-wrap: wrap; }`
- `.blast-dice-buttons .blast-dice-btn.impulse-secondary-roll, .impulse-roll-stats .blast-dice-btn.impulse-secondary-roll { flex: 1 1 100%; text-align: center; white-space: normal; overflow-wrap: normal; word-break: normal; }`

Ogni tiro a parte sta su una riga propria a tutta larghezza e va a capo solo tra le parole. Specificità (0,3,0)/(0,4,0): batte `.blast-dice-btn` di `desktop.css` e `* { min-width: 0 }` senza `!important` né `style={{}}`. Non è in `mobile-character-sheet.css` perché la regola vale per entrambe le viste. Il file CSS tocca anche la card nel dettaglio dell'impulso (`.impulse-roll-stats`).

## File fuori area

- `src/types/dice.ts` (non nell'elenco del brief): serve il campo opzionale `ImpulseRollData.healing`, perché il tiro di cura viaggia dentro `ImpulseRollData` fino alla finestra dadi (`GlobalDiceDisplay`) e senza il campo la finestra non può distinguere una cura da un danno. Modifica solo additiva (un campo opzionale), nessun altro consumatore cambia.

## Verifiche

- `npx vitest run src/utils/impulseRollModifiers.test.ts`: 85 test verdi (nuovi inclusi); `GlobalDiceDisplay.typedDice.test.ts` verde.
- `npx tsc -b`: pulito. `npx eslint` sui 4 file TS toccati: 0 errori (2 warning `react-refresh` preesistenti in `GlobalDiceDisplay.tsx`).
- Non verificato: aspetto a schermo (punto 3), nessun browser aperto come da brief. Nessun controllo sulla regola nei manuali .txt (le frasi citate sono le description dei JSON).

## Da ricontrollare nel browser

Larghezze 1440 e 375 px, PG Cineticista (Fuoco/Acqua/Metallo o altro cancello) a L18, impulsi seminati con `_id` Foundry:
1. Inferno di 1.000.000 Aghi (`mGGnDgk4wWpCMon8`): card dell'impulso, il bottone "Danno al mantenimento · formula" è su riga propria, testo intero, a capo solo tra le parole, niente taglio a destra né scroll orizzontale; stessa cosa nel dettaglio dell'impulso (modale).
2. Impulso con più tiri a parte (terreno + mantenimento, es. Pioggia di Rasoi/Colonna Rovente): i bottoni stanno uno per riga, senza sovrapporsi al bottone principale.
3. Pizzico d'Erbe e Balsamo dell'Oceano (`1gtWb6lKWMw1Wp1q`): apri la finestra dadi dalla card: un solo bottone "Cura" (nessun "Critico"), il tiro funziona e il titolo è "Pizzico d'Erbe"; per un impulso con danno restano "Danno" e "Critico".
4. Bardo con Dedica del Cineticista e Inno Coraggioso armato, Retch Rust: tiro del danno `…+1 + formula persistente` (il +1 solo sulla parte iniziale).

## Decisioni richieste

Nessuna.
