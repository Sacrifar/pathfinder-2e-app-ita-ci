# QA archetipi v7 — M1 (verifica fix E16) — COMPLETO

Data: 2026-11-09. Worktree `integrazione-fix`, branch `integrazione/fix-classi`. Dev server Vite porta 5281 (mio). Playwright/Chromium 1366x768, IT, un solo browser. SOLO REPORT, nessuna modifica a `src/`.

## 1. Dettaglio trucchetti con heightening automatico — OK
Seed: `make()` Stregone L1/7/9/11 (`knownSpells` Spruzzo Acido + Artiglio Lacerante); Barbaro Bloodrager L5/L9 (clic reali: Sangue Furioso -> Arcano -> trucchetti); Druido L9 Ordine della Tempesta (focus).
| Caso | Riga | Dado (tooltip) | Dettaglio (clic sul nome) |
|---|---|---|---|
| Spruzzo Acido L1 / L7 / L9 / L11 | `1d6+1` / `2d6+1` / `3d6+2` / `3d6+2` | identico | identico (L11 = `3d6 acido + 2 acido`, non piu' 1d6+1) |
| Artiglio Lacerante L1/7/9/11 | `2d6+2 pers.` / `5d6+5` / `6d6+6` / `7d6+7` | identico | identico |
| Polvere Antica (Bloodrager) L5 / L9 | `1d6+2 vuoto + 2 pers.` / `2d6+2 vuoto + 3 pers.` | — | identico |
| Trucchetto focus (Ondata della Tempesta, Druido L9) | `5d12 elettricita'` | `5d12 elettricita'` | `5d12 elettricita'` |
| Regressione rango scelto: Freccia Acida r4 / Scaldare Metallo r5 (menu +Intensificato) e righe a rango base | `5d8+2d6 pers.` / `10d6+5d4 pers.` / base `3d8+1d6`, `4d6+2d4` | identici alla riga | identici alla riga |
0 errori console. NON verificato: trucchetti innati e da oggetto (il seed di `spellcasting.innateSpells` viene ricostruito dalla ricalcolazione; la scelta del trucchetto di "Otherworldly Magic" non genera carta/riga seminando il talento): il codice `SpellsPanel.tsx` usa lo stesso `getDisplayedSpellDamage` per righe innate (~2022) e oggetto (~2079), non provato a schermo.

## 2. Spellshot (Pistolero L4, Via dello Spellshot) — OK
Seed: `make()` Pistolero L4 Des, Via con clic reali. Il planner L2 mostra UNA sola carta figlia: "Dedizione del Colpo Magico — Addestramento abilità" (la carta "Abilità addestrata (Arcano è già...)" non c'è più). La scelta addestra davvero: Atletica -> `Athletics:trained`; cambio scelta Atletica -> Acrobazia: Atletica torna non addestrata, Acrobazia addestrata; Arcano (già addestrato): nessun effetto in più; Furtività: addestrata, stabile dopo reload. `Arcana:trained` viene dalla Via. Cambio Via (Vagabondo): spariscono Dedizione, scelta e `archetypeCasting`, nessun orfano (nemmeno dopo reload); ritorno a Spellshot: Dedizione di nuovo, UNA sola, scelta abilità di nuovo vuota (`[vuoto]`), reload stabile. `feats[]`: `spellshot-dedication` `grantedBy class-archetype:way-of-the-spellshot:dedication` con `choices: ["<abilità>"]`. 0 errori console.
Osservazioni LOW: (a) la scelta abilità non torna dopo Spellshot -> altra Via -> Spellshot (i trucchetti dormant sì): coerente con "il talento è rimosso", da decidere; (b) tra le 17 opzioni compare anche Arcano (già addestrato) e le altre già addestrate (Religione...): scegliere Arcano spreca la scelta senza avviso.
NON verificato: "rimozione talento" a mano (la Dedizione concessa è 🔒 non rimovibile), EN, mobile.

## 3. Bloodrager (Barbaro, Sangue Furioso, Arcano) — OK
Seed: `make()` Barbaro L4/L8/L12/L18 (+ talenti Rising/Surging/Exultant Blood Magic con `make()`), poi clic reali (Istinto, Dedizione Arcano, 2 trucchetti Spruzzo Acido + Polvere Antica).
- **Raccogliere il Sangue a Drained 0:** bottone `disabled` (clic forzato: nessun effetto su condizioni/PF/toggle); `title` = "Non sei Prosciugato: Raccogliere il Sangue non ha nulla da ridurre ... Requisito: ...". Dopo il lancio di Spruzzo Acido (Prosciugato 1): abilitato, `title` senza la nota. Clic: Prosciugato 0 (condizione rimossa), PF temporanei 1 (= mod Cos), `activeToggles = ["self:effect:harvest-blood"]`, pannello Effetti situazionali "Raccogliere il Sangue: +1 di circostanza ai TS ... ATTIVO" con modificatore "+1 Circostanza – Tiri salvezza". Poi di nuovo disabilitato (Drained 0), toggle resta ON.
- **Cambio istinto (Istinto Animale):** `activeToggles` svuotato subito, `knownSpells` 0, tab Incantesimi assente anche dopo reload. Rimesso Sangue Furioso: 2 trucchetti tornano, `activeToggles` resta `[]`, pannello situazionale "spento"; invariato dopo un secondo reload (il toggle NON ricompare).
- **Etichetta:** IT "🩸 Raccogliere il Sangue (Prosciugato −1, +1 PF)"; EN (cambio con il bottone lingua) "🩸 Harvest Blood (Drained −1, +1 HP)" (HP, non PF); title EN tradotto; riquadro EN "Bloodrager | Drained 0 ...".
- **Regressione:** in furia i badge `spell-rage-trait` sono 2 su 2 righe; Prosciugato 1/2/3 ai tre lanci (condizione `4D2KBtexWXa6oUMR`); tick Blood Rage invariati rispetto a QA-K2: Rising L8 `+4` / `+5 (4+1)` / `+5`; Surging L12 `+4` / `+5` / `+7 (4+3)`; Exultant L18 `+8` / `+9` / `+16 (x2)`; PF temporanei da furia 10/15/22; Harvest a Drained 3 -> 2. 0 errori console.

## Riepilogo
0 bug nuovi HIGH/MEDIUM. Tutti i fix E16 verificati. M-K1 (dettaglio trucchetti), L-M1 (doppia carta abilità Spellshot), L-K3 (Harvest sempre cliccabile), L-K4 (toggle persistente dopo cambio istinto), L-K5 (PF in EN): **chiusi**.
LOW rimasti: (1) Spellshot: tra le 17 opzioni compaiono abilità già addestrate (Arcano, Religione...): scegliere Arcano spreca la scelta senza avviso; (2) la scelta abilità Spellshot non viene ricordata cambiando Via e tornando (i trucchetti sì): da decidere; (3) L-K1 ("0 vuoto") e L-K2 (Furia solo dal tab Azioni) invariati, non ricontrollati.

## NON verificato
- Trucchetti innati e da oggetto: nessuna riga ottenibile (il seed di `spellcasting.innateSpells` viene ricostruito dalla ricalcolazione; la scelta del trucchetto di Magia Ultraterrena non genera carta). Verificato solo leggendo `SpellsPanel.tsx` (righe innate ~2022 e oggetto ~2079 usano `getDisplayedSpellDamage`).
- Spellshot: rimozione manuale del talento (Dedizione concessa 🔒), EN, mobile, abbassamento livello.
- Bloodrager in EN oltre al box/etichetta, mobile, Bloodrager come Dedizione di classe non Barbaro, Blood Calls Blood / Siphon Magic, reload con furia attiva.
- Heightening automatico dei trucchetti in EN.

## Per riprendere
Helper: scratchpad della sessione `...c88891c-2443-40ed-9c35-d5b49ba9d51d\scratchpad\qa` (`m1a`..`m1g` trucchetti, `m2b`/`m2c` Spellshot, `m3`/`m3en`/`m3b` Bloodrager; `k15`/`k8` riusati). Dev server: `npx vite --port 5281 --strictPort`, `QAURL=http://localhost:5281 node mN.mjs`.
