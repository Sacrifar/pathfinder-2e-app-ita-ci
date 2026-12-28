# QA verifica D — DESKTOP 1366x768 (2026-11-08)

Worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix del 2° giro (C1 stringhe, C2 contrasti) non committati. Dev server :5184, Playwright/Chromium headless (un solo browser), IT; EN a campione. Solo report, nessuna modifica al codice.
Script: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\dec48d79-70e4-4dbc-b916-b7a3eff0fceb\scratchpad\qa` (`cx.mjs`, `d1..d5.mjs`, `m8.mjs`, `out/d_*.png`).
Metodo contrasti: testo reso trasparente, screenshot dell'elemento, colore di fondo = mediano dei pixel (quindi gradienti inclusi), colore testo da `getComputedStyle`. La colonna "worst px" dello script non è significativa (bordi/angoli) e non è usata.

## 1. Contrasti (B-1..B-5)

| ID | Elemento | Misura | Esito |
|---|---|---|---|
| B-1 | Witch, badge `.badge` nei tab attivi ("(Tessitore di Fili)", "(2)") | bianco su rgb(69,28,135) = **11.87**; "(2)": **12.02** | OK (prima 3.3–3.8) |
| B-2 | `.survival-action-btn` (Riposo, +Condiz., +Bonus) | bianco su rgb(26,111,208) = **4.97** | OK (prima 2.75) |
| B-3 | Riquadro CA in testata: valore e etichetta "CA" | bianco su rgb(196,43,43) = **5.63** | OK (prima 2.05/2.43) |
| B-4 | `.choice-value.no-value` "Non selezionato" | rgb(143,143,143) su rgb(13,13,13) = **6.01** | OK (prima 3.38) |
| B-5 | freccia `.save-degree-badge` ▲ | rgb(255,180,168) su #0d0d0d = **11.43** (Fighter, Rogue, Guardian, Gunslinger, Swashbuckler) | OK (prima 1.94) |
| B-5 | `.ability-name` "FOR" / `.skills-title` "ABILITÀ" | rgb(163,163,163) su rgb(37,37,37) = **6.08** | OK (prima 4.32) |
| B-5 | `.resistance-value` Fighter WoL | rgb(255,154,154) su #0d0d0d = **9.57** | OK (prima 3.45) |
| B-5 | `.effect-value.positive` "+2" | rgb(111,216,115) su rgb(30,58,31) = **6.99** | OK (prima 4.47) |
| B-5 | `btn-secondary` "Danno subito dalla debolezza maledetta…" (Fighter WoL) | bianco su rgb(31,111,178) = **5.28** | OK (prima 3.15) |

## 2. Stringhe (L-1..L-4)

- **L-1 OK**: Ladro (Thief, nessun talento) tab Talenti mostra "Nessun talento del Ladro selezionato". Per il Vendicatore non compare il messaggio perché Dedizione del Vendicatore è sempre presente (comportamento atteso). EN: tab "Feats" / "All Rogue Feats" ok.
- **L-2 OK**: Fighter tab Posizioni: "Nessuna Posizione disponibile" / "Seleziona talenti di Posizione per aggiungerli a questa lista". Tab Flessibilità: "Talenti Temporanei (preparativi giornalieri)" e "TALENTI TEMPORANEI". Nessun "feat" residuo nel modale IT. EN: "No Stances Available / Select Stance feats…", "Temporary Feats".
- **L-3 OK**: Azioni Guardian: "Intercettare l'Attacco", "Alzare uno Scudo"; modale Guardian tab Tecniche: "Intercettare l'Attacco". "Intercetta Attacco" e "Alza lo Scudo" non compaiono più nei sorgenti (grep su `src`). Non confermato a vista il pulsante nella tab Difesa con scudo equipaggiato (vedi §5).
- **L-4**: "+Bonus" invariato (prestito inglese), non toccato; resta LOW/da decidere.

## 3. B-6 Guerriero della Leggenda 11→1→11 — OK
Livello portato da 11 a 1 e di nuovo a 11 con 10 clic −/+:
- Fighter WoL base: feats **5→5→5**, scelte 24→24→24 caratteri (prima 5→4→5), testo scheda identico.
- Fighter WoL con Acrobat Dedication (archetipo): **6→6→6**, stesso elenco identico nei tre stati (inclusi `acrobat-dedication@2` e `warrior-of-legend-dedication@2`), `fighterWarriorOfLegend`, `fighterWeaponGroup`, `championData` invariati. Nessun talento o scelta persa.

## 4. Regressioni builder-mode (livello 11→1→11, 10 clic)

| Classe | feats / scelte / spec | Testo scheda |
|---|---|---|
| Rogue Avenger | 3→3→3, 14, `racket_avenger` | identico |
| Fighter WoL | 5→5→5, 24 | identico |
| Guardian | 4→4→4, 21 | identico |
| Gunslinger Drifter | 4→4→4, 21, `way_drifter` | identico |
| Witch (Tessitore) | 4→4→4, 21, `spinner-of-threads` | identico |
| Swashbuckler | 3→3→3, 16, stile invariato | identico |

Console: **0 errori** (`console.error`/`pageerror`) in tutte le sessioni IT e EN.

## 5. Bug

Nessun bug nuovo HIGH/MEDIUM/LOW trovato. Residui già noti: L-4 (+Bonus, LOW, scelta di design).

## 6. NON verificato
- Pulsante "Alzare uno Scudo" nella tab Difesa con scudo: il tentativo con "Steel Shield" non ha prodotto output nel run (script terminato prima dell'esito); verificata solo la tab Azioni e il sorgente.
- Contrasti di Gunslinger/Swashbuckler nei modali, tab Rituali, `.save-degree-badge` nel Witch (non presente in quel personaggio).
- Layout L1/L20 e mobile: non ripetuti (coperti da altri QA).
- EN solo a campione (Rogue Talenti, Fighter 4 tab).
