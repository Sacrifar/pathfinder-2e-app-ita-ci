# QA seguiti aperti (S1-S12 sul branch `lavoro/seguiti`, punta 30f5e71b)

QA nel browser (Playwright, Chromium, dev server 5241, PG seminati da fixture/JSON derivati in `localStorage`). Sessione fermata a budget: **P1-P7 fatti, P8 e il controllo «ACTIONS» in inglese NON fatti**. Nessun fix al codice. Screenshot e script nello scratchpad della sessione (`.../scratchpad/qa/shots`, `p1*.mjs`..`p7*.mjs`).

## Riepilogo
| Percorso | Esito |
|---|---|
| P1 Cineticista, dadi (desktop+375) | OK |
| P2 layout.mjs + baseline | OK (baseline aggiornata, commit 06fcc767); «ACTIONS» inglese NON verificato |
| P3 Duskwood | OK |
| P4 mobile B414/B348/B289 | OK |
| P5 traduzioni Alchimista | OK |
| P6 Monaco qi | OK (con nota) |
| P7 armi B041/B273, materiali | armi OK, mithral OK; Dragon Shield /browse NON verificato |
| P8 B140, B213, B224, B032 | NON fatto |

## P1 (s3-dadi) — OK
Fixture `E-cineta-weapon-infusion-L5` (desktop tab Impulsi, 375 tab Attacco). Finestra dadi aperta da ogni bottone danno.
- Titoli finestra in italiano: «ESPLOSIONE ELEMENTALE (ARIA, ELETTRICITÀ)», «BOOMERANG AEREO», «SCATTO FULMINEO», «ESTRARRE L'ELEMENTO» (mai in inglese).
- `title` di «Danno»/«Critico»: «Tiro del danno: 2d6 elettricità» / «Danno critico: 2× 2d6 elettricità» (Esplosione; con +4: «2d6+4 elettricità»), «4d4 tagliente», «2d12 elettricità». Stessi valori a 375.
- Inno armato: serve un Bardo (l'Inno è solo del Bardo), quindi fixture derivata: Cineta con `classId` Bardo + Kineticist Dedication. Boomerang Aereo: spunta «+1 Inno Coraggioso» → title «4d4+1 tagliente» / «2× 4d4+1»; tolta la spunta → «4d4»; riarmata, il title resta «+1» (anteprima NON consuma); dopo il tiro la spunta torna spenta e il title «4d4». Desktop e 375 identici.
- Osservazioni fuori lista: «Estrarre l'Elemento» mostra «3d4 senza tipo» (da valutare se voluto); i bottoni dadi rapidi hanno `title` «Roll 1d4…» in inglese anche in UI italiana (`GlobalDiceDisplay.tsx` `Roll 1d${sides}`); Escape non chiude la finestra dadi (si chiude con X).

## P2 (s7) — OK
`layout.mjs --solo difesa,impulsi,impulsi-tiri-a-parte,browse-equip,incantesimi --vp 1024,1440,mobile`: 0 voci `contrasto`, 0 `testo-fuori-box`, 0 `bersaglio-piccolo`. Nuove rispetto alla baseline: solo le 2 `testo-piccolo` di `span.spell-row-actions` (incantesimi@1024/@1440). 14 voci risolte.
Baseline: `--abbassa` (267→253 voci) poi `--aggiorna --solo incantesimi --vp 1024,1440` (255 voci). Diff = 14 righe tolte + 2 aggiunte. Commit **06fcc767** (solo `docs/audit/layout-baseline.json`).
NON verificato: «AZIONI» dentro la colonna con UI inglese «ACTIONS» (il giro layout gira in italiano; in italiano 0 `testo-fuori-box`).

## P3 (s12) — OK (desktop, Forza 12 salvo dove indicato)
PG seminati con armatura equipaggiata per id:
- Chain Mail: select materiale senza Duskwood/Legno Scuro.
- Wooden Breastplate e Rattan Armor: Duskwood e Legno Scuro presenti.
- Wooden Breastplate + duskwood: Difesa «Penalità 0 • Velocità 0 ft • For +1» (senza: «-2 • -5 ft • For +2»).
- Chain Mail con duskwood salvato: voce selezionata «Duskwood (Liv. 11, 1400 mo) — solo armature di legno», nessuna riduzione («Penalità -2 • Velocità -5 ft • For +3», identico a senza materiale).
- Extra (s11): Full Plate + mithral con Forza 16 → «Penalità 0 • Velocità 0 ft», velocità scheda 30 ft; senza mithral «-3 / -10 ft», 20 ft. Con Forza 12 il mithral lascia «-3 / -5 ft».

## P4 (s2) — OK
- B414: a 375 e 360 le tab del modale Alchimista sono una riga alta 55 px (nowrap, overflow-x auto, scrollWidth 1041); ultima tab «Veleni alchemici» attiva e visibile dopo il click.
- B348: card Esplosione, «Corpo a corpo» label 112×44, input 24×24; select 306×64 (375) / 291×64 (360); nessun overflow (375/375, 360/360).
- B289: buff `resistance` fuoco +5 in tab Difesa mobile: «Resistenza di Prova +5 | Resistenza: Fuoco · Incantesimo X».

## P5 (s1) — OK
Alchimista con campo Lanciabombe (Bomber), UI italiana: in tutte le tab nessun «spargimento»/«splash»; compare «tratto schizzo», «danni da schizzo», «Schizzo: 2 (5 ft)». Non controllati i nomi accessibili FOR/DES… della Libreria Pet (opzionale nel report).

## P6 (s6) — OK
Monaco (fixture da Guerriero con `classId` Monaco), desktop e 375: L1 e L9 senza qi → nessuna tab Incantesimi (stato `untrained`, 0 focus, pool 0). Con Qi Spells (Inner Upheaval): tab presente, incantesimo focus «Sconvolgimento Interiore», stato `trained` a L1, `expert` a L9, pool 1.
Nota: la CD/attacco incantesimi del Monaco non è mostrata in nessuna tab (solo il grado nello stato salvato): il «grado esperto» non è verificabile a schermo.

## P7 — armi e materiali
- B273 (due copie identiche, una con nome personalizzato «Spada Gemella»; usate Spade Bastarde perché il toggle 2H esiste solo con tratto two-hand): toggle 2H sulla seconda → solo la seconda passa a 2H; «Riponi» sulla seconda → la prima resta impugnata (`wielded {hands:1}`), la seconda `wielded undefined`; «Rimuovi» sulla seconda → resta solo `inst-sw-a`. OK.
- B041: Ladro (`classSpecializationId` `racket_thief`, Des 16 > For 10), Fioretto L5: danno «1d6+3 perforante» con e senza Indebolito 2: non cala. OK.
- Mithral su Full Plate: vedi P3. OK.
- NON verificato: `/browse` Scudi → «Dragon Shield» Durezza 8.

## P8 — NON fatto
B140, B213, B224 (375) e B032 (1280) non provati.

## Da fare (sessione di riserva)
P8, «ACTIONS» in inglese (incantesimi@1024/@1440 con `pf2e-language=en`), Dragon Shield in `/browse`.
