# QA archetipi v6 — Area G (punti 2, 3, 5) — PARZIALE

Data: 2026-11-09. Worktree `integrazione-fix` (branch `integrazione/fix-classi`, modifiche non committate di altre sessioni: durante la QA il dev server ha ricaricato file modificati da altri, vedi nota). Dev server Vite porta 5261 (avviato da me, fermato a fine lavoro). Playwright/Chromium 1366x768, IT, un solo browser. SOLO REPORT, nessuna modifica a `src/`.
**Stato: PARZIALE** (budget di sessione esaurito). Punti 2, 3, 5 fatti; **punto 9 (Warrior of Legend, Spellshot) NON eseguito** (individuata solo la carta: "Guerriero della Leggenda (privilegio alternativo)" con select + Conferma, opzioni "Guerriero standard" / "debolezza maledetta ai danni contundenti|perforanti|taglienti"; Pistolero: carta "Via — Scelta" con "Via dello Spellshot").

Seed dichiarato: personaggio vuoto di classe/livello/caratteristiche con `make()` (Barbaro L4/L5, Chierico/Investigatore/Ladro/Strega/Barbaro L4). Scelte (istinto, tradizione, trucchetti, dottrina, metodologia, patrono, Dedizione a mano) con clic reali; stato letto da `localStorage`. Console: 0 errori nelle mie sessioni (un solo burst di errori HMR "useLanguage must be used within a LanguageProvider / FOUNDRY_SPEC_DESCRIPTIONS_IT is not defined" causato da file modificati da altre sessioni mentre giravo: non e' un bug del prodotto).

## Punto 2 — Bloodrager: cambio istinto e reload — OK (1 scostamento dal brief)
Barbaro L4 → Sangue Furioso → Arcano → 2 trucchetti (Spruzzo Acido, Polvere Antica):
- Tab Incantesimi: sotto-scheda **"Archetipo Furiasangue"** (IT ok), CD 17 / attacco +7, 2 trucchetti.
- Cambio a Istinto Animale: sparisce Dedizione, sotto-scheda, **e `spellcasting.knownSpells` torna a 0**; dopo reload il tab Incantesimi **non mostra piu' CD/attacco** (solo sotto-schede Focalizzazione/Rituali/Innati) — **M-1 della v5 corretto**.
- Rimettendo Sangue Furioso: sotto-scheda e CD 17/+7 tornano, anche dopo reload.
- **Scostamento dal brief (non bug, da decidere):** i 2 trucchetti **non tornano** (`knownSpells = 0`): vanno riscelti (il brief diceva "tornano"). Comportamento piu' pulito, ma diverso dall'atteso scritto.

## Punto 3 — `archetypeDedications` nello storage — OK
Per Battle Creed (Chierico), Palatine (Investigatore, Esoterica), Avenger (Ladro, Vendicatore), Seneschal (Strega), Bloodrager (Barbaro): dopo scelta A, reload, scelta B (Guerriero Sacro/Empirismo/Ladro/Baba Yaga/Animale), reload, ri-scelta A e reload: **`archetypeDedications` = `{}` in tutti i passaggi** (nessuna voce per la Dedizione concessa, nessuna voce stantia). **Dedizione a mano** (Chierico Chiuso + "Dedizione del Guerriero" nello slot di classe L4): `{"fighter":{"dedicationLevel":4,"featsCount":1}}` subito, dopo reload e anche dopo aver scelto Credo della Battaglia (la concessa non si aggiunge, la manuale resta) — **L-1 della v5 corretto**.

## Punto 5 — Danni incantesimo persistenti — 1 bug MEDIUM, 1 MEDIUM/LOW, resto OK
Verifica dati (`getAutoHeightenedSpellData` per trucchetti, `getHeightenedSpellData` per gli altri) + UI (Barbaro Bloodrager L4/L5, riga trucchetto e dialog dadi "Danno"):
- **Polvere Antica**: base `0 void + 1 persistent void`; L1-L4 → "1 vuoto + 1 persistente vuoto" in riga (L4), L5-L8 → `1d6 + 2 persistent`, L9-L12 → `2d6 + 3 persistent`. Niente piu' "1 vuoto + 0 vuoto". Dialog L4: "TOTALE 1 | +1" (iniziale = modificatore Car +1, persistente +1 separato).
- **Artiglio Lacerante (Gouging Claw)**: L1 2d6+2 persistent bleed, +1d6/+1 per rango: L5 → 4d6 + 4 ✓.
- **Heat Metal**: 4d6 fire + 2d4 persistent fire, +2d6 / +1d4 per rango (rango 3: 6d6 + 3d4 …) ✓.
- Magus Spellstrike: `parseSpellstrikeDamage` scarta persistent/splash; test unitari `magusSpellstrikeStrike.test.ts` + `spellDamagePersistent.test.ts` verdi (20/20). **Non provato in browser.**

**M-2 [MEDIUM] Polvere Antica heightened perde il modificatore da incantatore.** Passi: Barbaro Bloodrager **L5** (rango trucchetto 3), Cha 12 (+1), aggiungi Polvere Antica, riga Danni e clic sull'icona azioni → "🎲 Danno". Atteso: danno iniziale = 1d6 **+ modificatore** (+1) e persistente 2 separato (il brief: "usa il modificatore da incantatore come danno iniziale"). Ottenuto: riga "1d6 vuoto + 2 persistente vuoto", tooltip "Tiro del danno: 1d6 void + 2 persistent void", totali tirati 1, 4, 4, 1 su 4 tiri (un totale 1 e' impossibile con +1): **il modificatore non viene aggiunto** quando il primo partial passa da "0" a "1d6" (heightenDamageString: count 1, flat 0 → "1d6"). Funziona a L1-L4 (formula "0" → modificatore +1). File sospetti: `src/utils/spellHeightening.ts` (`heightenDamageString`), `src/utils/spellText.ts` (`applySpellcastingModifier`, applicato solo a partial "0"), `src/components/desktop/SpellRow.tsx`.
**M-3 [MEDIUM/LOW] Acid Arrow senza danno persistente.** Rango 2: mostra "3d8 acid"; il persistent acid (`floor(rango/2)d6`, +1d6 ogni +2) e' solo nella descrizione Foundry e non nella struttura `damage` → non mostrato ne' tirato (rango 4: "5d8 acid"). Il brief si aspettava heightening corretti.
**M-4 [MEDIUM, preesistente, non del lotto persistenti] Heightening "fixed" non propaga ai ranghi intermedi.** Spruzzo Acido (Acid Splash): L3 (rango 2) 1d6+1, L5 (rango 3) 2d6+1, **L7 (rango 4) torna a "1d6 acid + 1 acid"** (dovrebbe restare 2d6+1), L9 (rango 5) 3d6+2, **L11 (rango 6) torna a 1d6+1**. Causa: ramo `type === 'fixed'` di `getHeightenedSpellData` usa i livelli esatti e ricade sul base senza `levelData`. File: `src/utils/spellHeightening.ts` (~riga 156-170).
**L-4 [LOW]** Il tooltip del bottone "🎲 Danno" nel dialog dadi resta in inglese in UI IT ("1d6 void + 2 persistent void"), mentre la riga e' tradotta ("1d6 vuoto + 2 persistente vuoto").

## Non verificato
- **Punto 9**: Warrior of Legend e Spellshot (cambio/ri-scelta, orfani, reload) — non eseguito.
- Heat Metal e Acid Arrow in UI (riga e dialog); Magus Spellstrike in browser; EN; mobile.
- Che l'iniziale della Polvere Antica con Car diversa (negativa) sia gestita.

## Riepilogo severita'
HIGH 0 · MEDIUM 3 (M-2 nuovo bug, M-3, M-4 preesistente) · LOW 1 (L-4). Punti 2 e 3 chiusi: M-1 e L-1 della v5 risolti.

## Per riprendere (punto 9)
Dev server: `npx vite --port 5261 --strictPort`. Helper in scratchpad `qa` (`h.mjs`, `cyc.mjs`). Fighter: `openCard(page, /^Guerriero della Leggenda/)` → `select` + "Conferma"; opzioni sopra. Gunslinger: carta `/^Via — /` → "Via dello Spellshot" → Accetta; poi cambio ad altra Via e ritorno, controllare `feats[]` (grantedBy), piano L1-L2, `archetypeDedications`, `spellcasting`, reload dopo ogni passo.
