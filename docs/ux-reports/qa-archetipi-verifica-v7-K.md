# QA archetipi v7 — Area K (Bloodrager + danni incantesimi) — PARZIALE

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi` (modifiche non committate di altre sessioni). Dev server Vite porta 5272 (mio, fermato a fine lavoro). Playwright/Chromium 1366x768, IT, un solo browser. SOLO REPORT, nessuna modifica a `src/`.
**Stato: PARZIALE** (budget di sessione esaurito). Fatta la parte "Polvere Antica" (matrice completa); **NON eseguite** le funzioni E14 del Bloodrager (solo setup base), Acid Arrow, Acid Splash, Heat Metal, Gouging Claw, Magus Spellstrike, EN.

## Seed
`make()` per Barbaro (L4/L5/L8/L9), poi clic reali: Istinto "Sangue Furioso" -> Dedizione del Furiasangue "Arcano" -> 2 trucchetti (Spruzzo Acido, Polvere Antica) dal browser incantesimi. Car variata con boost liberi/di livello (`+` = Car 12/14, `0` = nessun boost, negativa = `abilityBaseScores.cha` 8/6). Nota: a L5 il boost di livello porta la Car "plus1" a +2 (keyMod letto dal pannello).

## Polvere Antica (E15) — matrice (riga / tooltip dado / 5 tiri nel dialog)
| Liv (rango) | Car | Riga trucchetto | Tiri danno (totali) | Esito |
|---|---|---|---|---|
| 4 (2) | +1 | `1 vuoto + 1 persistente vuoto` | 1,1,1 (mod +1) | OK |
| 4 (2) | 0 | `0 vuoto + 1 persistente vuoto` | 0,0,0,0,0 | OK (vedi nota L-K1) |
| 4 (2) | -1 | `0 vuoto + 1 persistente vuoto` | 0,0,0,0,0 | OK (danno non negativo) |
| 5 (3) | +2 | `1d6+2 vuoto + 2 persistente vuoto` | 6,3,4,8,8 (mod +2) | OK |
| 5 (3) | 0 | `1d6 vuoto + 2 persistente vuoto` | 6,3,3,6,2 | OK |
| 5 (3) | -1 | `1d6-1 vuoto + 2 persistente vuoto` | 3,4,3,5,0 (mod -1) | OK, il tiro funziona |
| 5 (3) | -2 | `1d6-2 vuoto + 2 persistente vuoto` | (log troncato, riga OK) | OK riga |
| 9 (5) | +2 | `2d6+2 vuoto + 3 persistente vuoto` | 8,6,9,13,9 | OK |
| 9 (5) | 0 | `2d6 vuoto + 3 persistente vuoto` | 4,11,9,7,7 | OK |
| 9 (5) | -1 | `2d6-1 vuoto + 3 persistente vuoto` | 4,6,8,3,9 | OK |
Tooltip del bottone "🎲 Danno" in IT: "Tiro del danno: 1d6+2 vuoto + 2 persistente vuoto" (L-4 della v6 corretto). Il persistente (+2/+3) non viene sommato al totale del tiro (resta solo testo): coerente con "persistente separato". Errori console: 0 in tutte le sessioni.

## Bug / scostamenti
**M-K1 [MEDIUM/LOW] Dettaglio incantesimo (modale da clic sul nome) non applica l'heightening automatico dei trucchetti.** Passi: Barbaro Bloodrager L5 (o L9), Polvere Antica nel repertorio, clic sul nome. Atteso: stessa formula della riga e del dado (`1d6+2 vuoto + 2 persistente vuoto`). Ottenuto: sezione DANNI del dettaglio `2 vuoto + 1 persistente vuoto` (valore del rango base), sia a L5 sia a L9; con Car 0 `0 vuoto + 1 persistente vuoto`, con Car negativa `0 vuoto + ...`. Riga e dialog dadi sono corretti. Causa probabile: `SpellsPanel.tsx` ~riga 2243 (`viewingSpell.damage` senza `getAutoHeightenedSpellData` per i trucchetti, a differenza di `SpellRow.tsx:195` e `handleOpenDiceBoxForSpell`); stessa cosa a ~1086 (`selectedSpell`). Probabilmente vale per ogni trucchetto con heightening (da verificare su Spruzzo Acido: riga L5 `2d6 acido + 1 acido`).
**L-K1 [LOW] "0 vuoto" a rango 2 con Car 0 o negativa:** la riga e il dialog mostrano `0 vuoto + 1 persistente vuoto` e il tiro vale sempre 0 (totale 0). Coerente con la regola (danno = modificatore, minimo 0) ma "0 vuoto" in riga e' poco leggibile; da decidere se nascondere il parziale a 0.

## Altro osservato (Bloodrager L4/L5/L8, setup)
- Tab Incantesimi: sotto-scheda "Archetipo Furiasangue", CD 17 / attacco +7, riquadro "Furiasangue | Prosciugato 0 | 🩸 Raccogliere il Sangue (Prosciugato −1, +N PF)" e testo `drainHint`. Il bottone Raccogliere il Sangue e' visibile anche con Prosciugato 0 (e senza il requisito del Colpo): solo promemoria, LOW, da decidere.
- `archetypeDedications` = `{}`, `spellcasting.archetypeCasting` = "Bloodrager Archetype", 2 trucchetti conosciuti: OK.

## NON verificato (da riprendere)
1. E14: Entra in Furia -> badge `🩸rage` sulle righe incantesimo, riquadro "tratto rage"/"Furia di Sangue +N"; Lancia trucchetto -> Prosciugato 1 (e +1 al secondo lancio); tick "Blood Rage (spell)" nel dialog dadi di Spruzzo Acido (tiro per colpire) con Rising (+1, Drained 1+, L4), Surging (+2, Drained 2+, L12), Exultant (x2, Drained 2+, L18); Raccogliere il Sangue: Prosciugato -1, PF temporanei = mod Cos, toggle situazionale +1 TS; vincolo trucchetto con tiro per colpire (scegliere 2 trucchetti senza `attack`: il secondo deve essere filtrato / avviso); cambio istinto -> reload -> rimettere Sangue Furioso (i 2 trucchetti dormant devono tornare); dopo reload senza Dedizione niente CD/tab.
   Nota per lo script: nella scheda con tab Incantesimi aperta il bottone "Entra in Furia" non era presente (`getByRole('button',{name:/Entra in Furia/})` = 0): il `RageToggle` e' montato in `DesktopCharacterLayout.tsx` (righe 616 e 955, probabilmente solo con `selectedClass.name==='Barbarian'` in un altro pannello/tab): trovarlo prima di cliccare (o seminare `activeRage` con `startRaging` nello storage). Possibile bug da confermare: bottone Furia non raggiungibile dal tab Incantesimi.
2. Acid Arrow rango 2 e 4 (atteso `3d8 acido + 1d6 persistente acido` / `5d8 acido + 2d6 persistente`), Acid Splash L1/L7/L11 (L7 `2d6+1`, L11 `3d6+2`), Heat Metal, Gouging Claw, tooltip Critico, Magus Spellstrike (che scarti persistente/splash), tutto in EN.
   Idea di seed pronta (`k6.mjs`): Mago L9 con `extra.spellcasting.innateSpells` con `heightenedRank` (2/4) per Acid Arrow/Heat Metal/Gouging Claw; non provato che la ricostruzione dello spellcasting preservi `innateSpells`.

## Per riprendere
Helper nello scratchpad `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\d964926f-7ad3-479d-9330-3d4226c9327c\scratchpad\qa`: `k.mjs` (setupBloodrager, addCantrip, rowTexts, openDice, diceInfo, rollDamage, detailDamage), `k4.mjs <livello> <plus1|zero|minus1|minus2> <tiri>`, `k5.mjs` (Bloodrager L8 con Rising Blood Magic: setup + Furia, da completare), `k6.mjs` (seed innati). Dev server: `npx vite --port 5272 --strictPort`; esecuzione: `QAURL=http://localhost:5272 node kN.mjs`. PC molto carico: ~60-100 s per scenario con 5 tiri.
