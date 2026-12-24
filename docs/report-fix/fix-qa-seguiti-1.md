# Report F1 — dadi opzionali nel tiro di danno

## Esito
1. **P2 (alta) — risolto.** Causa: il tick "+2d6" di Counterclockwork Focus ha selettore `group-firearm-damage`; il tiro danno chiede `damage`/`ranged-damage` e `selectorMatches` non li collega, quindi il tick armato non veniva mai consumato. Discerning Strike (selettore `damage`) già funzionava. Fix in `getWeaponOptionalModifiers`: i modificatori `group-*-damage` (già filtrati sul gruppo dell'arma e con id legato all'arma) ricevono anche il selettore `damage`. Prova: `src/utils/optionalDiceInDamageRoll.test.ts` (spuntato → `1d4+6+2d6`, 3d6 dal 18°, non spuntato → `1d4+6`; stesso per il d6 di Discerning Strike). Verificato che senza il fix il test fallisce (`'1d4+6'` invece di `'1d4+6+2d6'`).
2. **Bassa — risolto.** Il select usa `situational.pickOption.<valore>`, non `choiceLabel.ts`: aggiunte `none` (Nessuno / None) e `cold-iron` (Ferro freddo / Cold Iron) in `it.ts` e `en.ts`. Test: `src/utils/pickOptionLabels.test.ts`.

## File cambiati
`src/utils/weaponOptionalModifiers.ts`, `src/i18n/it.ts`, `src/i18n/en.ts` (2 righe ciascuno), nuovi test `optionalDiceInDamageRoll.test.ts`, `pickOptionLabels.test.ts`.

## Comandi
- Test `optionalDiceInDamageRoll`, `featOptionPicks`, `weaponOptionalModifiers`: verdi (23 test). `pickOptionLabels`: verde da solo (in un primo giro in parallelo il file non si caricava, probabile rigenerazione dati concorrente di altre sessioni; non riprodotto).
- `npm run check:delegato`: VERDE (tsc 0, eslint 0, chiavi i18n allineate).

## Non verificato
Suite completa, browser. La spunta nel pannello situazionale "Modificatori opzionali per un tiro" (id non legato all'arma) non è cambiata: lì il tick di gruppo resta non applicabile a un tiro senza scope (solo la spunta sulla card dell'arma funziona).

## Da ricontrollare nel browser
- Pistola a Pietra Focaia con Counterclockwork Focus: spuntare "+2d6" sulla card, tirare Danno: formula `1d4+6+2d6`, riga DANNI/etichetta con il suffisso; spenta: solo `1d4+6`.
- Select "Scelte giornaliere → Focus Anti-Meccanico" in italiano: "Nessuno", "Adamantio", "Ferro freddo", "Orichalcum".

## Correzione dopo revisione
Il limite dichiarato sopra era una spunta che non applica nulla: corretto.
- `isWeaponOnlyModifier` (puro, `weaponOptionalModifiers.ts`): vero se tutti i selettori sono `group-<gruppo>-damage`.
- `SituationalEffectsPanel.tsx`: nel pannello generale quelle righe non hanno più la casella; mostrano il testo "si attiva dalla card dell'arma" / "tick it on the weapon card" (chiave nuova `situational.weaponCardOnly` in it/en). La casella sulla card dell'arma resta.
- Test in `optionalDiceInDamageRoll.test.ts`: Longsword nessun tick e formula invariata (`1d8+6`); il pannello elenca i dadi di Counterclockwork Focus come weapon-only, i dadi `damage` normali no.
- `npm run check:delegato`: VERDE (53 file, tsc 0, eslint 0). Test: 5 verdi.
- Da ricontrollare nel browser: pannello "Effetti situazionali" → riga +2d6 senza casella col testo; card Pistola con casella funzionante (1440 e 375 px).

## Seconda correzione (decisione utente)

- Le righe weapon-only (Counterclockwork Focus, +2d6) non compaiono più nel pannello situazionale generale: filtro puro `generalPanelModifiers` in `weaponOptionalModifiers.ts`, usato da `SituationalEffectsPanel.tsx` (il guard `optional.length > 0` evita intestazione vuota). Nessun gemello mobile del pannello (il mobile non lo importa).
- Rimossa la chiave `situational.weaponCardOnly` da it.ts ed en.ts (non più usata).
- Test aggiornato in `optionalDiceInDamageRoll.test.ts`: `generalPanelModifiers` svuota i dadi di gruppo, mantiene quelli `damage`; i test sulla card arma (2d6 nel danno) restano verdi.
- Verifiche: vitest (optionalDiceInDamageRoll + featOptionPicks) 20 verdi; tsc -b pulito.
- Da ricontrollare nel browser: pannello "Effetti situazionali" senza riga +2d6 (e senza sezione vuota); card Pistola con casella funzionante.
