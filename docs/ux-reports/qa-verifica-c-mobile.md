# QA verifica C — Mobile (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix C1/C2 non committati. Dev server `:5182` (avviato e fermato da questa sessione). Playwright + Chromium cache, UI IT, touch + UA Android, **375x812** e **360x740**, un solo Chromium alla volta. Solo report, nessuna modifica al codice.
Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\1b6019da-91f9-45b8-9ca4-ee31d6b8e2b7\scratchpad\qa` (script `c2/v/n7d/chip/lv/b1/b3/b4/crawl.mjs`, screenshot in `out/`).

**Esito: nessun bug HIGH, MEDIUM o LOW nuovo. Tutti i fix C2 verificati. Console: 0 errori in tutte le sessioni. Nessuno scroll orizzontale (`scrollWidth == clientWidth`) in nessun tab né modale, 375 e 360.**

## 1. Contrasti ≥ 4.5:1 (misurati con composizione degli sfondi)

| Elemento | Misura | Esito |
|---|---|---|
| Chip competenza T (Difesa/Attacco/Incantesimi, Witch/Rogue) | bianco su `rgb(168,88,0)` = **5.17** (prima 2.3) | OK |
| Chip competenza E/M/L inattivi | `#9a9a9a` su `#252525` = 5.45; `#aaa` su `#1a1a1a` = 7.49 | OK |
| Chip "A" e "Lancia" (Incantesimi Witch) | bianco su `rgb(168,88,0)` = **5.17** | OK |
| Chip abilità in Azioni (Medicina, Acrobazia, Atletica) | bianco su `rgb(26,111,208)` = **4.97** (prima 2.8) | OK |
| Pulsante "Modifica" (Profilo) | 4.97 | OK |
| Witch badge "(Tessitore di Fili)" / "(2)" e tab attivo | scansione completa di tutti i 5 tab del modale: nessun testo <4.5 | OK |
| Fighter "Nuovo turno" | 2.71, ma il pulsante è `disabled` (opacity .5, `rgba(255,255,255,.3)`): stato disabilitato, esente | OK (atteso) |
| Rogue "Attacco furtivo" titolo e "1d6/2d6/3d6" | `rgb(255,107,91)` su fondo scuro ≈ 6:1 (prima 4.12/4.35); nessun testo <4.5 nei 4 tab | OK |
| Gunslinger tab Via | nessun testo <4.5 (titoli Via, Deed, "Acrobazia"/"Intimidire" leggibili, screenshot `out/mm375_gun5Drifter_modal_1_s1.png`) | OK |

Unica voce <4.5 emersa dalla scansione: "Chiudi" (1.6, gradiente dorato, falso positivo noto: testo scuro `#3d3d3d` su oro) e "Provoca Bersaglio" disabilitato (atteso). Scansione eseguita su Guardian L11, Gunslinger Drifter L5, Swashbuckler Fencer L11, Fighter L11, Witch Spinner L5, Rogue Avenger L11 (tutti i tab scheda e modale, 375); chip rimisurati con script dedicato su Witch e Rogue.

## 2. Target touch e layout

- **Rogue modale tab Attacco furtivo**: 9 controlli interattivi, **nessuno <44** (375). Nessun overflow.
- **Toggle sull'arma (scheda Attacco, Rogue Thief L5 + Pugnale)**: "+2d6 Attacco Furtivo" label 141x44, "Specializzazione critica…" 325x44 (375) / 310x44 (360); checkbox 22x22 dentro label da 44. Tap → `checked: true` (il toggle è un modificatore opzionale sul tiro: il testo del danno non cambia, come previsto).
- **N-7 pulsante × degli effetti (mobile)**: `.mobile-buff` con buff "Benedizione": × = **44x44** (x 319–363 a 375, 304–348 a 360), nessuna sovrapposizione con label, campo round e −/+ (test di intersezione vuoto), nessun overflow. Riga 351 px dentro la colonna.
- **Guardian Difesa (L-6)**: "Fisico 6 – Armatura del Guardiano": gap `.resistance-type` → `.resistance-value` = **6 px** a 375 e 360 (prima 0).
- **Gunslinger tab Via**: leggibile, card Via/Deed con testo chiaro, nessun clip; chiude con × e "Chiudi".
- Altre verifiche di B1.2/M2/M5/M6/M9 confermate a entrambi i viewport: `.quantity-btn` 44x44; 45 pulsanti tiro abilità tutti ≥44; "Provoca Bersaglio" 319x44 / 304x44; × header 44x44, "Chiudi" 90x44.

## 3. Voci di `qa-verifica-2-mobile.md` e `qa-mobile-mirato.md` (esclusa B1.4 H1 troncato, accettata)

| Voce | Esito | Misura |
|---|---|---|
| B1.1 "+ Seleziona" divinità nella card | OK | bottone 13–362, card 12–363 (375); 13–347 / 12–348 (360). Resta a 1 px dal bordo (padding laterale card 0): nota estetica già nota |
| B1.2 quantity-btn | OK | 44x44 |
| B1.3 gap resistenze | OK | 6 px |
| B2.x badge/tab Gunslinger, Fighter, Swashbuckler | OK | scansione contrasto: nessun testo <4.5 |
| B3.1 strip tab scorrevole | OK | crawler: nessun `over/clip` sulle etichette |
| M1 Witch Talenti | OK | crawler: nessun clip/over; screenshot tab Talenti nel crawler |
| M2 toggle arma ≥44 | OK | vedi sopra |
| M3 Witch Incantesimi sotto-tab | OK | `.spell-subtabs` overflow-x auto (scrollWidth 570 / client 351 a 375, 336 a 360), 44 px; "Incantesimi di focalizzazione" 252x44 su 2 righe (accettabile) |
| M4 etichette Malefici | OK | bordo destro etichetta 321 vs card 347 (−26) a 375; 306 vs 332 a 360 |
| M5 pulsanti tiro abilità | OK | 45 pulsanti, min 44x44 |
| M6 card Guardiano | OK | "Provoca Bersaglio" 319x44 / 304x44, x=28 |
| M7 palette Witch | OK | modale `rgb(26,26,26)` |
| M8 patrons-grid | OK | `overflow-y: visible`, un solo scroller (`modal-content` 670/5141 a 375, 598/5262 a 360) |
| M9 Chiudi coerente | OK | × e Chiudi chiudono, 0 overlay residui (6 classi x 2 viewport) |
| Panache / Ever Ready / Dueling Parry | OK | Panache: "Non Hai Panache" → Fintare → "Hai Panache", pulsanti 179/183/86x44; Ever Ready label 313x44 / 271x44, false→true; Dueling Parry label 329x72 / 314x72, CA 28→30 |

Crawler a passi di scroll (85% altezza, max 14 passi) su **tutti i tab scheda (9, Witch 11) e tutti i tab modale** delle 6 classi, 375 e 360: l'unica segnalazione è il clip del titolo H1 dell'header (B1.4, accettato). Nessun over/small/slug/EN/contrast <3.5 residuo.

## 4. Regressioni classi e builder-mode

- **Livello giù/su dalla UI** ("Diminuisci/Aumenta: Livello", fino a livello 1 e ritorno): Rogue Avenger L11, Fighter L11, Guardian L11, Gunslinger Drifter L5, Witch Spinner L5, Swashbuckler Fencer L11. In ogni caso numero di feat, lunghezza serializzata di `feats` (featId, level, choices) e specializzazione di classe **identici** prima e dopo (es. Rogue 3 feat, `racket_avenger`; Gunslinger `way_drifter`; Witch `spinner-of-threads`). Nessun overflow, 0 errori.
- Flussi Rogue: aggiunta arma (Pugnale, "Regala") e toggle Attacco furtivo funzionanti. Nota: nell'elenco armi su mobile la ricerca ora è dentro "▾ Filtri" (va aperto per vedere il campo "Cerca…"): comportamento, non bug.
- Modali Rogue, Fighter, Guardian, Gunslinger, Witch, Swashbuckler: tutti i tab aprono, scorrono e si chiudono.

## Bug

Nessuno nuovo. Osservazioni minime (non regressioni, non bloccanti):
- LOW/estetico: riga Pugnale in scheda Attacco, "Incremento di gittata 10 ft (max 60 ft)" in testo grande accanto al pulsante dado: aspetto un po' affollato (screenshot `out/rg4b.png`); nessun overflow o clip. Non verificato contro baseline.
- Strip tab del modale Rogue: il tab attivo può risultare parzialmente fuori vista a sinistra (striscia scorrevole, nessun troncamento delle etichette).

## NON verificato

- Il × delle condizioni attive (`ActiveConditions`, classe `.remove-effect-btn`): il componente è montato solo nel layout desktop (`DesktopCharacterLayout`), non nel mobile; a mobile verificato solo il × dei buff personalizzati (`.mobile-buff`). Il flusso "Aggiungi condizione" a mobile non ho completato la selezione, quindi nessuna condizione × misurata.
- Scenari di test con **scelte** (`feats[].choices` vuote): la persistenza di scelte nel cambio livello è provata solo per feat e specializzazione, non per scelte annidate.
- Gunslinger Spellshot, Rogue Thief/Mastermind (Thief solo per i toggle arma), Fighter Warrior of Legend, altre Vie/stili/patroni.
- Contrasti misurati a 375 (i colori non dipendono dal viewport); 360 verificato per layout, target e overflow.
- Ispezione visiva: solo screenshot selezionati (Gunslinger Via, Rogue Attacco furtivo, Pugnale/Attacco, resto via misure).
- Desktop, landscape/tablet, UI inglese, dadi/WebGL, export/import.
