# QA archetipi v7 — Area K2 (Bloodrager E14 + danni incantesimi) — prosecuzione di QA-K

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi` (modifiche non committate di altre sessioni). Dev server Vite porta 5274 (mio, fermato a fine lavoro). Playwright/Chromium 1366x768, IT (+ EN dove indicato), un solo browser. SOLO REPORT: nessuna modifica a `src/`, nessun commit. Completa `qa-archetipi-verifica-v7-K.md` (che copre Polvere Antica).
**Stato: COMPLETO** per quanto richiesto (tutte le funzioni E14, Acid Arrow r2/r3/r4/r5, Acid Splash L1/L7/L11, Heat Metal, Gouging Claw, Spellstrike, controllo EN). **0 bug HIGH.** 1 bug MEDIUM/LOW confermato (M-K1, dettaglio trucchetto) + 4 LOW.

## Seed
- Bloodrager: `make()` Barbaro (L4/L8/L12/L18, FOR chiave, Car +1) + talenti Rising/Surging/Exultant Blood Magic inseriti con `make()` (`feats`), poi clic reali: Istinto "Sangue Furioso" -> Dedizione del Furiasangue "Arcano" -> 2 trucchetti dal browser incantesimi (Spruzzo Acido, Polvere Antica).
- Danni incantesimi: `make()` Stregone L1/L7/L9/L11 con `spellcasting.knownSpells` seminato (Acid Arrow, Heat Metal, Gouging Claw, Acid Splash); heightening Acid Arrow/Heat Metal con il menu `+Intensificato` (clic reali). Magus L9 con `spellcasting.preparedSlots` seminato (Acid Arrow r2/r4, Heat Metal r4) + trucchetti noti; Spellstrike scelto dal select nel tab Armi.
- Helper: scratchpad della sessione (`...\scratchpad\qa\k7-k18.mjs`), derivati da quelli di QA-K.

## Dove sta il bottone Furia (domanda del coordinatore)
`RageToggle` e' nel tab **Azioni** (non nel tab Incantesimi), montato in `DesktopCharacterLayout.tsx:955` (e `:616` nel layout mobile) solo con `selectedClass.name === 'Barbarian'`. Il Bloodrager e' un Barbaro (archetipo di classe), quindi per lui la Furia e' attivabile senza altro lavoro: tab Azioni -> "Entra in Furia" (IT) / "Rage" (EN) -> "Termina Furia" / "Stop Rage", testo FURIANDO!/RAGING! + round rimasti. Verificato: bottone presente solo in Azioni (0 in Armi/Difesa/Talenti/Risorse/Equipaggiamento/Dettagli/Incantesimi). Quindi il sospetto di QA-K ("non raggiungibile") era errato: va cercato nel tab Azioni. Resta un punto UX (L-K2 sotto).

## E14 Bloodrager — matrice
| Funzione | Come verificato | Esito |
|---|---|---|
| Furia: badge `🩸rage` sulle righe | Barbaro L8 Bloodrager, Azioni -> Entra in Furia, tab Incantesimi | OK: badge su entrambe le righe (2/2), `data-testid=spell-rage-trait`; tooltip EN "rage trait (the spell can be cast while raging)"; riquadro con "Sei in furia: gli incantesimi del repertorio hanno il tratto rage…" e "Furia di Sangue: … aggiungono +4 danni dalla Furia, anche se fallisci (spuntali nella finestra dei dadi)". PF temporanei della Furia 10 (L8) / 15 (L12) / 22 (L18) |
| Fuori furia: nessun badge | stesso personaggio prima di entrare in furia (k5) | OK: 0 badge (tick Blood Rage fuori furia non ricontrollato) |
| Drained dopo il lancio | bottone **Lancia** su Spruzzo Acido x3 | OK: Prosciugato 1 -> 2 -> 3 (condizione `4D2KBtexWXa6oUMR` valore 1/2/3 in storage; riquadro aggiornato). Il lancio non apre il dialog dadi (si apre da parte, via icona azioni) |
| Tick Blood Rage (Rising, L8) | dialog dadi Spruzzo Acido dopo ogni lancio | OK: dopo lancio 1 (Drained prima = 0) `+4 Furia di Sangue: 4`; dopo lancio 2 (Drained prima = 1) `+5 … 4 + 1 (Prosciugato 1)`; dopo lancio 3 `+5 … 4 + 1 (Prosciugato 2)` (Rising non cumula); riapertura senza lancio usa il Drained attuale (`+5 … (Prosciugato 3)`) |
| Surging (L12, Rising+Surging) | idem | OK: Drained prima 0 -> `+4`; 1 -> `+5`; 2 -> `+7 … 4 + 3 (Prosciugato 2)` (Surging = +3 totale) |
| Exultant (L18, tutti e tre) | idem | OK: base 8; Drained 0 -> `+8`; 1 -> `+9 … 8 + 1`; 2 -> `+16 … x2 (Prosciugato 2)` (raddoppio, non cumulato con Rising/Surging) |
| Blood Rage solo con tiro per colpire | tick presente su Spruzzo Acido (attacco) | OK; il dialog di Polvere Antica (senza `attack`) NON e' stato aperto in furia: non verificato |
| Harvest Blood (con furia) | L8, PF temporanei gia' 10 | OK: Drained -1; PF temporanei restano 10 (>= mod Cos, non si sommano) ; toggle `self:effect:harvest-blood` aggiunto ad `activeToggles` |
| Harvest Blood (senza furia, PF 0) | L4 Cos 12, dopo un lancio (Drained 1) | OK: Drained 0 (condizione rimossa), PF temporanei 1 (= mod Cos), pannello "Effetti situazionali": "Raccogliere il Sangue: +1 di circostanza ai TS contro gli incantesimi di quella creatura (1 minuto)" da `spento` a **ATTIVO** (contatore 1), riquadro "Raccogliere il Sangue ✓" |
| Harvest Blood a Drained 0 | secondo clic | Non fa nulla su Drained/PF (resta toggle ON): LOW, vedi L-K3 |
| Vincolo trucchetto con tiro per colpire | L4, 1° trucchetto "Luce" (senza attacco) poi apertura del 2° picker | OK: compare "Ultimo trucchetto: sono elencati solo quelli che richiedono un tiro per colpire."; elenco filtrato a 10 trucchetti, tutti con tratto `attack` (Spruzzo Acido, Artiglio Lacerante, Accensione, Filo Scoperto, Dardi Aghiformi, Dardo di Fase, Raggio di Gelo, Raffica Tagliente, Liana Aggrovigliante, Proiettile Telecinetico); cercando "Individuare" 0 risultati. Scelto Spruzzo Acido: nessun avviso |
| Violazione (2 trucchetti senza attacco, seme in storage + reload) | `knownSpells` = Allegro + Polvere Antica | OK: avviso "⚠ Almeno un trucchetto deve richiedere un tiro per colpire." nel riquadro, nessuna cancellazione |
| Cambio istinto -> reload -> rimetti Sangue Furioso | L4 con Spruzzo+Polvere; Istinto "Istinto Animale" | OK: dopo il cambio `knownSpells`=0, `archetypeCasting` vuoto, `dormantArchetypeEntries` presente, riquadro e CD spariti, Drained 0; dopo reload: **tab Incantesimi assente** (tab: Armi, Difesa, Equipaggiamento, Risorse, Rituali, Dettagli, Talenti, Azioni, Note), nessun testo "CD/Attacco incantesimo". Rimesso Sangue Furioso (clic reale): `knownSpells`=2, `archetypeCasting`="Bloodrager Archetype", tab Incantesimi di nuovo presente, righe Spruzzo Acido / Polvere Antica, CD 17 / attacco +7; invariato dopo un secondo reload. La carta "Dedizione del Furiasangue — Scelta" resta (tradizione Arcano non richiesta di nuovo) |
| Console | tutti gli scenari | 0 errori |

## Danni incantesimi (E15) — matrice (riga / tooltip Danno e Critico nel dialog dadi / tiro / dettaglio)
Stregone arcano (Car +3 a L9). Persistente non incluso nel totale del tiro (come in QA-K).
| Incantesimo, livello | Riga e dialog (IT) | Atteso | Esito |
|---|---|---|---|
| Acid Arrow r2 (L9) | `3d8 acido + 1d6 persistente acido`; Danno: "Tiro del danno: 3d8 acido + 1d6 persistente acido"; Critico: "Danno critico: 2× 3d8 acido + 1d6 persistente acido" | 3d8 + 1d6 | OK |
| Acid Arrow r3 | `3d8 + 1d6 pers.` (dialog "Freccia Acida (Rank 3)") | +2 per rango: uguale a r2 | OK |
| Acid Arrow r4 | `5d8 acido + 2d6 persistente acido` | 5d8 + 2d6 | OK |
| Acid Arrow r5 | `5d8 + 2d6 pers.` | uguale a r4 | OK |
| Heat Metal r2 / r4 | `4d6 fuoco + 2d4 persistente fuoco` / `8d6 fuoco + 4d4 persistente fuoco` | +2d6, +1d4 per rango | OK |
| Acid Splash L1 (rango 1) | `1d6 acido + 1 acido`, tiro 4 | 1d6 + 1 splash | OK |
| Acid Splash L7 (rango 4) | `2d6 acido + 1 acido` (dialog uguale, tiro 7) | 2d6 + 1 | OK (livello 3 cumulativo) |
| Acid Splash L9 (rango 5) | `3d6 acido + 2 acido` | 3d6 + 2 | OK |
| Acid Splash L11 (rango 6) | `3d6 acido + 2 acido` (tiro 9) | 3d6 + 2 | OK |
| Gouging Claw L1 / L7 / L9 / L11 | `2d6 senza tipo + 2 persistente sanguinamento` / `5d6 + 5` / `6d6 + 6` / `7d6 + 7` | 2d6+2 al rango 1, +1d6 e +1 per rango | OK |
| Tooltip bottoni in IT | "Tiro del danno: …", "Danno critico: 2× …" | tradotti | OK (tooltip L-4 v6 corretto) |
| Tiri nel dialog | Acid Arrow 16/15/7/14/15/13, Gouging Claw L11 = 30 (7d6), nessun NaN | | OK |
| Magus Spellstrike | Magus L9 (preparati: Acid Arrow r2, r4; Heat Metal r4; noti: Acid Splash, Gouging Claw): select "Freccia Acida (grado 2/4)", "Scaldare Metallo (grado 4)", "Spruzzo Acido (grado 5)", "Artiglio Lacerante (grado 5)" | persistente/splash scartati | OK: tick arma "+5d8 Spellstrike: Freccia Acida (r4, acid)", "+8d6 Spellstrike: Scaldare Metallo (r4, fire, Riflessi CD 25)", "+6d6 Spellstrike: Artiglio Lacerante (r5, untyped)". Nessuna regressione |

## Controllo EN (Stregone L9 e Bloodrager L8, UI cambiata con il bottone lingua)
- Acid Arrow: riga `3d8 acid + 1d6 persistent acid` / `5d8 acid + 2d6 persistent acid`, dialog "Damage Roll: …" / "Critical Damage: 2× …", titolo "ACID ARROW (RANK 4)", select `+Heightened / Rank 3/5`, intestazioni "Spell Rank N".
- Bloodrager: bottone "Rage" -> "Stop Rage" + "RAGING!" + "10 rounds left"; riquadro "Bloodrager | Drained 0 | Harvest Blood …", "You are raging: …", "Blood Rage: spells with a spell attack roll add +4 damage from Rage …"; righe `Acid Splash / 🩸rage … 2d6 acid + 1 acid`, `Ancient Dust … 1d6+2 void + 2 persistent void`; dialog "Blood Rage: 4, applies even on a failure", "Spell Attack (+12)", "Damage Roll", "Critical Damage"; dopo Harvest: situazionale "Harvest Blood: +1 circumstance to saves against that creature's spells (1 minute) ON". Nessuna chiave i18n grezza nel testo; 0 errori console.

## Bug / scostamenti
**M-K1 [MEDIUM/LOW] CONFERMATO e generalizzato: il dettaglio incantesimo (modale da clic sul nome) non applica l'heightening automatico dei trucchetti.** Non e' solo Polvere Antica (QA-K): Stregone di livello alto, clic sul nome. Spruzzo Acido a L7 (riga `2d6 acido + 1 acido`) e L11 (riga `3d6 acido + 2 acido`): sezione DANNI del dettaglio `1d6 acido + 1 acido` in entrambi i casi; Artiglio Lacerante L7/L11 (righe `5d6 + 5` / `7d6 + 7`): dettaglio `2d6 senza tipo + 2 persistente sanguinamento`. Riga e dialog dadi sono corretti. Per gli incantesimi non-trucchetto il dettaglio mostra il rango base (corretto: Freccia Acida r2 `3d8 + 1d6`). File sospetto: `src/components/desktop/SpellsPanel.tsx` (~2243 `viewingSpell.damage` e ~1086 `selectedSpell`, senza `getAutoHeightenedSpellData` per i trucchetti, a differenza di `SpellRow.tsx:195` e `handleOpenDiceBoxForSpell`).
**L-K2 [LOW, UX] Furia non attivabile dal tab Incantesimi.** Il riquadro Furiasangue mostra "Sei in furia…" ma per entrare in furia bisogna passare al tab Azioni. Idea: un toggle Furia anche nel riquadro Bloodrager (o un rimando).
**L-K3 [LOW] Harvest Blood sempre cliccabile.** A Drained 0 il bottone "Raccogliere il Sangue (Prosciugato −1, +N PF)" e' attivo e riattiva il toggle +1 TS senza effetto sul Drained (e PF temporanei, se piu' alti, invariati). Solo promemoria; il requisito (ultimo Colpo riuscito) e' nel title.
**L-K4 [LOW] Toggle `self:effect:harvest-blood` resta in `activeToggles` dopo il cambio istinto** (e anche dopo reload). Il pannello situazionale non lo mostra piu' (fonte sparita) ma ricompare attivo ("Raccogliere il Sangue ✓") rimettendo Sangue Furioso. L'effetto dura 1 minuto: meglio spegnerlo al cambio istinto o al riposo.
**L-K5 [LOW, i18n] "PF" hard-coded nel bottone Harvest Blood anche in EN:** "🩸 Harvest Blood (Drained −1, +2 PF)" (dovrebbe essere HP). `BloodragerSpellBox.tsx:46` (`+{…} PF`).
**N-K6 [nota di design, da decidere] Rising/Surging/Exultant usano il Drained PRIMA del lancio:** il primo lancio a Drained 0 non prende il +1 di Rising (testo: "when you Cast a Spell from your repertoire and you are at least Drained 1"). Coerente con la formulazione, ma l'ordine "diventi Drained 1 al lancio" vs "danno" e' ambiguo; se il tavolo ritiene che il lancio renda subito Drained 1, il primo lancio dovrebbe gia' prendere +1. Nessuna azione richiesta se la scelta e' voluta.
**L-K1 (da QA-K, ancora aperto, LOW):** "0 vuoto" a rango 2 con Car 0/negativa.

## NON verificato
- Bloodrager con tradizione Divina; Bloodrager preso come Dedizione da altra classe (non Barbaro), dove `RageToggle` non appare (nessun tab Azioni con Furia: da verificare se la Furia esiste per quella build).
- Blood Rage con arma/Strike in mischia (bleed persistente) e Raging Resistance: fuori ambito.
- Il Drained con incantesimi di rango >= 1 del Bloodrager (L4 ha solo trucchetti; spell slot da talenti Blood Magic non provati).
- Blood Calls Blood, Siphon Magic (bottoni del riquadro).
- Reload con furia attiva e con Drained > 0 (non cambiato, ma non ricontrollato dopo reload).
- Mobile 375 (QA-L).
- Acid Arrow/Heat Metal come incantesimi preparati da Mago e gli stessi come innati (il seed di `innateSpells` non produce righe: seme sbagliato, non un bug confermato).
- Tiro di Polvere Antica con Car negativa in EN.

## Per riprendere
Helper: scratchpad `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\c2bbc9fd-54ca-4af3-9f54-fcf85b4199da\scratchpad\qa` (`k7`..`k18.mjs`; k8 Furia+lanci con env `LV` e `FEATS`; k10b cambio istinto; k14 Acid Arrow heightened; k15 cantrip a livelli; k16/k17 Spellstrike; k18 EN). Dev server: `npx vite --port 5274 --strictPort`, esecuzione `QAURL=http://localhost:5274 node kN.mjs`.
