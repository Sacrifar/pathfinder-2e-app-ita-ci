# QA verifica 2 — Mobile / layout (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix non committati. Dev server `:5317` (avviato e fermato da questa sessione). Playwright + Chromium cache, UI IT, touch + UA Android. Viewport **375x812** e **360x740**. Solo report, nessuna modifica al codice. Un solo Chromium alla volta.
Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\8d7acb160b790d36\71ae5001-0c4a-46a1-921b-dd6bfe6afe3d\scratchpad\qa` (`crawl.mjs`/`audit.mjs` crawler, `b1-b6.mjs` verifiche mirate, screenshot in `out/`).

**Console: 0 errori in tutte le sessioni** (crawler 375/360, b1–b6). **Nessuno scroll orizzontale** (`scrollWidth == clientWidth`) in nessun tab scheda e in nessun tab modale, a 375 e a 360, per le 6 classi.

## Esito per voce

### Lista B (`qa-residui.md`)

| Voce | Esito | Misura |
|---|---|---|
| B1.1 Profilo: "+ Seleziona" divinità dentro la card | **RISOLTO** | 375: bottone 13–362 (349x48), etichetta 13–362, card `.biography-panel` 12–363. 360: bottone 13–347, card 12–348. Nessuna sporgenza (prima 21–370). Nota estetica: etichetta e bottone sono a 1 px dal bordo della card (padding laterale della card = 0) — dentro i limiti richiesti, ma "attaccati" al bordo (screenshot `out/b1_375_profilo.png`). |
| B1.2 `.quantity-btn` ≥44 | **RISOLTO** | Equipaggiamento (Guardian + Torcia x3): − e + = 44x44 a 375 e 360. |
| B1.3 gap resistenze | **RISOLTO** | Difesa → "Fisico 6 – Armatura del Guardiano": `.resistance-type` → `.resistance-value` gap 6 px (375 e 360); (prima 0). |
| B1.4 Header H1 troncato | NON RISOLTO (accettato) | `H1` in clip con "…" per Gunslinger, Swashbuckler, Witch, Rogue a 375 (nome lungo). Opzionale. |
| B2.1 Gunslinger badge tab attivo | **RISOLTO** | "(Via del Vagabondo)" bianco su `rgba(0,0,0,.4)` sopra `#a04000`: ≥6.5:1 (prima 1.8). "(2)" 9.3:1. Tab non attivo "📊 Panoramica" `#ecf0f1` su `#34495e` 8.1:1 (prima 3.6). Tab attivo 6.5:1. |
| B2.2 Gunslinger titoli/card Deed | **RISOLTO** | "Via del Pistolero" `way-name` 5.2:1 (prima 2.2), "Dettagli Via" 9.8:1, "Tua Via" 6.1:1; scansione di tutto il testo del modale (4 passi di scroll): nessun testo <4.5:1 (soglia 3 per testo grande), incluso "Deed: Dieci Passi" e "Acrobazia". |
| B2.3 Fighter badge (0/1) (+2), emoji | **RISOLTO** | badge 11px bianco su `#1d4f91` 8.1:1 (prima 2.8); tab inattivi `#aaa` 7.5:1; attivo 17.4:1. |
| B2.4 Swashbuckler badge | **RISOLTO** | "(Schermitore)" / "(2)" ≥5.4:1 (prima 4.0); tab attivo 5.4:1, inattivi 8.1:1. |
| B3.1 Tab troncati (strip tab modale) | **RISOLTO a mobile** | Strip tab dei modali scorrevole; nessun `over`/clip sulle etichette in nessun modale (Swashbuckler 4 tab, Witch 5 tab). Il caso desktop 500 px (B3.1) non è stato provato qui (task solo mobile). |

### `qa-mobile-mirato.md`

| Voce | Esito | Misura |
|---|---|---|
| M1 Witch → Talenti senza sovrapposizione | **RISOLTO** | titolo sopra, descrizione sotto in ogni card (screenshot `out/b2_375_wit5_4_s0.png`); scansione sovrapposizioni testo su 4 passi: nessuna reale (i match rilevati sono solo header/footer fissi sopra il contenuto scorrevole). |
| M2 Toggle arma ≥44 | **RISOLTO** | Rogue Thief L5, tab Attacco: "+2d6 Attacco Furtivo" label 141x44, "Specializzazione critica…" 325x44 (375) / 310x44 (360); checkbox 22x22 dentro label 44. Tap: checked → true, il danno passa a "2d6 Attacco Furtivo". |
| M3 Witch scheda → Incantesimi sotto-tab | **RISOLTO** | `.spell-subtabs` ora `overflow-x:auto` (scrollWidth 570 / client 351), sotto-tab 44 px di altezza, "Incantesimi di focalizzazione" 252x44 su 2 righe, non più spezzato lettera per lettera. Nota: etichette ancora su 2 righe. |
| M4 Etichette Malefici nella card | **RISOLTO** | "(Nessun costo in Punti Concentrazione)" e "(Costo 1 punto concentrazione)": bordo destro 321 vs card 347 (375) / 306 vs 332 (360): −26 px (dentro). Scansione `clipText` su tutti i tab modale: nessuna etichetta fuori card. |
| M5 Pulsanti tiro abilità ≥44 | **RISOLTO** | Guardian, tab Abilità: 45 pulsanti visibili, nessuno <44 in larghezza o altezza (prima 32x44). `summary` "Privilegi di classe sui tiri salvezza" non più segnalato dal crawler. |
| M6 Card Guardiano (armatura duplicata, "Provoca Bersaglio") | **RISOLTO** | "Fisico 6 – Armatura del Guardiano" una riga; "Provoca Bersaglio" 319x44 (375) / 304x44 (360), x=28. |
| M7 Palette Witch | **RISOLTO** | modale `rgb(26,26,26)` come gli altri; card/tab scuri (screenshot). |
| M8 `patrons-grid` | **RISOLTO** | `overflow-y: visible`, `max-height: none`: un solo scroller nel modale (`modal-content` 670/5141 a 375, 598/5262 a 360). Nessun doppio scroll. |
| M9 Chiudi coerente | **RISOLTO** | Tutti i modali hanno × (header, 44) e "Chiudi" (footer dorato, 90x44) che chiudono; 6 classi x 2 viewport: `modalClosed true`, 0 overlay residui. (Il "Chiudi" risulta 1.6:1 allo scanner perché ha un gradiente dorato: falso positivo, visivamente leggibile.) |

## Regressioni toggle (375 e 360)

- **Panache (Swashbuckler)**: tab Panache, "Non Hai Panache" → tap "Fintare" → "Hai Panache". Pulsanti simulazione 179x44 / 183x44 / 86x44. OK.
- **Ever Ready / Sempre Pronto (Guardian, tab Egida)**: checkbox "Reazione di iniziativa" label 313x44 (375) / 271x44 (360); tap → false → true, testo "usata…". OK.
- **Dueling Parry (Fighter, Difesa)**: label 329x72 / 314x72; tap → CA 28 → 30 (+2). OK.
- Nessuna regressione rilevata; nessun errore in console.

## Nuovi bug

Nessun HIGH né MEDIUM nuovo.

### LOW
1. **Contrasto chip scheda (preesistente, `qa-mobile-mirato` #5, ancora presente)**: chip competenza T/E/M/L e "A/Lancia" bianco su arancio `#ff8c00` = 2.3:1 (Difesa, Attacco, Incantesimi, tutte e 6 le classi); chip abilità in Azioni (Medicina, Atletica, …) e pulsante "Modifica" in Profilo bianco su `#4a9eff` = 2.8:1. Non erano in Lista B.
2. **Witch modale**: badge "(Tessitore di Fili)" e "(2)" `#aaa` su `#5f5f5f` = 2.76:1 (12.8 px) — stesso difetto dei badge già corretti in altre classi.
3. **Fighter Panoramica**: pulsante "Nuovo turno" testo `rgba(255,255,255,.3)` su `#212121` = 2.71:1 (probabilmente stato disabilitato; da confermare).
4. **Rogue Panoramica/Attacco furtivo**: titolo "Attacco furtivo" `#e74c3c` su `#2f1f1d` = 4.12:1; "1d6/2d6/3d6" 4.35:1 (18 px non bold). Vicino ma sotto 4.5.
5. **Rogue modale tab Attacco furtivo**: checkbox 22x22 (label <44) — il toggle in scheda è invece a norma.
6. Etichette sotto-tab Witch Incantesimi su 2 righe (accettabile, strip scorrevole): nessun fix necessario.

## Tab coperti

- **Misure automatiche a passi di schermata (85% dell'area scorribile, max 14 passi)**, 375x812 e 360x740: overflow orizzontale, elementi oltre il viewport, target <44, testo troncato/clip, slug/EN, contrasto <3.5 — **tutti i tab scheda** (Creazione, Difesa, Attacco, Equipaggiamento, Abilità, Talenti, Azioni, Iniziativa, Profilo; Witch anche Incantesimi e Compagni) e **tutti i tab modale** (Guardian 4, Gunslinger Drifter 3, Swashbuckler Fencer 4, Fighter 4, Witch 5, Rogue Avenger 4) per Guardian L11, Gunslinger Drifter L5, Swashbuckler Fencer L11, Fighter L11, Witch Spinner L5, Rogue Avenger L11. Risultato: nessun over/clip/slug/EN, nessun target <44 (unica eccezione: checkbox 22x22 nel modale Rogue, LOW 5), clip solo sull'H1 dell'header (B1.4).
- **Contrasto 4.5:1 con composizione degli sfondi** su tutto il testo di ogni tab modale delle 6 classi (375): esiti nelle tabelle sopra.
- **Ispezione visiva** di screenshot selezionati: Profilo, Witch Talenti, Gunslinger Via, Swashbuckler Panache, Witch Incantesimi, Rogue Attacco. Gli altri passi sono verificati solo con misure.
- Test mirati (b1/b3/b4/b5) a entrambi i viewport: vedi tabelle.

## Non provato

- Ispezione visiva di tutti i passi di scroll (solo misure per la maggior parte).
- Altre Vie/stili/patroni/livelli, Gunslinger Spellshot, Rogue Thief/Mastermind (Thief solo per i toggle arma), Fighter Warrior of Legend.
- Tab troncati a **desktop** (B3.1/B3.2) e landscape/tablet, gesti reali, UI inglese, export/import, dadi/WebGL.
- Contrasto dei tab modale a 360 (misurato solo a 375: i colori non dipendono dal viewport).
- Aggiunta arma da browser (il flusso "Aggiungi arma" con ricerca non è stato rieseguito; i toggle sono stati verificati con le righe arma già presenti in Attacco).
- Il valore `blankBottom` negativo (−1218) del crawler per il tab Patrono Witch è un artefatto di misura (griglia senza scroller proprio, 5005 px dentro il `modal-content` che scorre).
