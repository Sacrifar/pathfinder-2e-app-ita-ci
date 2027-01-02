# QA verifica C — DESKTOP 1366x768 (2026-11-08)

Worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix C1/C2 non committati. Dev server :5183, Playwright/Chromium headless (un solo browser), UI IT, solo report, nessuna modifica al codice.
Script e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\92a4b84a-0db8-4317-b2e7-f65f5f6c49d0\scratchpad\qa` (`m1..m8.mjs`, `out/c_*.png`, `out/c3_*`, `out/c5_*`, `out/c7_*`).
Contrasti: calcolati da `getComputedStyle` (colore testo vs fondo effettivo composto; i gradienti non sono letti dal calcolo, i casi dubbi sono verificati a vista).

## 1. Fix C2 verificati

| Voce | Esito | Misura |
|---|---|---|
| Gunslinger tab Via (N-1) `.way-details` | **OK** | Ora `display:flex; column`: 4 blocchi tutti larghi 686 px (titolo 30 px, descrizione 51, benefici 281, "Tutte le Vie" 863); contenuto totale 1487 px (prima 2744), nessun vuoto. Screenshot `c_gun_via.png`: titolo "Dettagli Via", testo e box Deedi allineati e leggibili |
| Chip competenza T/E/M/L (Armi) | OK | T/E attivi bianco su `rgb(168,88,0)` = **5.17**; M inattivo `#9a9a9a` su `#252525` = 5.45 |
| Chip abilità in Azioni (`action-source-skill`) | OK | bianco su `rgb(26,111,208)` = **4.97** |
| "Modifica" Profilo/Dettagli | non trovato | nessun testo "Modifica" nel tab Dettagli del Rogue; nessun elemento sotto 4.5 nello scan del tab (vedi §5 non verificato) |
| Badge/tab Witch — tab inattivo | OK | `rgb(221,214,254)` su fondo scuro viola, leggibile |
| **Badge Witch su tab attivo "(Tessitore di Fili)"** | **KO** | vedi B-1 |
| "Nuovo turno" Fighter | OK/nota | Il pulsante è `disabled` (opacity .5, colore `rgba(255,255,255,.3)`): componente inattivo, esente dal criterio WCAG; calcolo nominale 16:1 sul fondo, effettivo molto basso ma voluto |
| Rogue tab "Attacco furtivo": titolo, tab attivo | OK | tab attivo `rgb(255,123,123)` su `rgb(37,37,37)` = **6.08**; titolo 16.6; sottotitolo 7.32; box "Danno attuale 3d6" e progressione 1d6/2d6/3d6/4d6 rossi/arancio su fondo scuro, leggibili a vista (`c3_rog_sa.png`); lo scan automatico non ha segnalato testi <4.5 nel modale |
| Checkbox Rogue tab Attacco furtivo / modale | OK | 22x22 px (min 18 richiesto) nel modale; nella scheda i modificatori opzionali "+3d6 Attacco Furtivo" e "Specializzazione critica…" hanno casella visibile e attiva |
| Pulsante × effetti (N-7) | OK | `.remove-effect-btn` 28x28 px (titolo "Rimuovi effetto", ora distinto dal "Rimuovi" arma) |
| Spazio tipo/valore resistenza Guardian (L-6) | OK | Difesa con Armatura Completa: "Fisico 6", `margin-left:6px` sul valore, gap misurato 6 px (`c5_gua_dif.png`) |

### Voci layout di qa-verifica-3-desktop.md (L11, 1366x768)
Dialog 760x614; striscia tab senza overflow e nessuna etichetta troncata; un solo contenitore scorrevole (`modal-content`) per Rogue, Fighter (WoL), Guardian, Swashbuckler, Witch, Gunslinger (misurato in `lay.log` per L1/L20 e nello screenshot L11). Footer "Chiudi" dorato identico in tutti i modali (84x44). Tab Swashbuckler "Stile (Schermitore)" e "Talenti (2)" interi; Witch con 5 tab interi (`c7_wit20.png`), Gunslinger 3 tab (`c7_gun20.png`). Residuo noto non verificato di nuovo: 1 px di scroll verticale su `.swashbuckler-tabs`/`.gunslinger-tabs` (invisibile).

## 2. Bug trovati

- **B-1 (MEDIUM)** Witch, tab attivo "Patrono (Tessitore di Fili)", badge `.badge`: testo bianco su `rgba(255,255,255,.3)` sopra il gradiente `#7c3aed→#6d28d9` ⇒ fondo effettivo ≈ rgb(153–163, 105–117, 228–242): contrasto ≈ **3.3–3.8:1** (<4.5). Il badge del tab inattivo (grigio, ~6:1) è invece a norma. Passi: Strega L11 con Tessitore di Fili → clic sulla classe → tab Patrono. `c3_wit1.png` / `c4_wit_badge.png`. Fix suggerito: sfondo badge più scuro (es. `rgba(0,0,0,.35)`) anche sul tab attivo.
- **B-2 (MEDIUM, preesistente, fuori da C2 ma sulla scheda)** Pulsanti `+Condiz.`, `+Bonus`, `Riposo` (`.survival-action-btn`): bianco su `#4a9eff` = **2.75:1**. Visibili in ogni screenshot della scheda. Il nuovo token `--desktop-accent-blue-strong` (#1a6fd0, 4.97) non è applicato qui.
- **B-3 (MEDIUM, preesistente)** Riquadro CA in testata: valore (es. "30", "40") azzurro `rgb(74,158,255)` su rosso `rgb(196,43,43)` = **2.05:1**; etichetta "CA" grigia su rosso 2.43:1.
- **B-4 (LOW, preesistente)** `.choice-value.no-value` ("Non selezionato", 41 occorrenze nel piano): `#666` su `#0d0d0d` = 3.38:1 (testo segnaposto in corsivo).
- **B-5 (LOW, preesistente)** Freccia ▲ `save-degree-badge` rosso scuro `rgb(139,0,0)` su `#0d0d0d` = 1.94:1 (sotto TEM/RIF/VOL). Sotto 4.5 anche `ability-name`/`skills-title` `#888` su `#252525` = 4.32; `resistance-value` rosso `rgb(196,43,43)` su `#0d0d0d` = 3.45 (Difesa Fighter WoL); `effect-value positive` verde su verde scuro 4.47; bottone `btn-secondary` "Danno subito dalla debolezza maledetta: Condannato 2" (Fighter WoL, Panoramica) bianco su `#3498db` = 3.15.
- **B-6 (LOW, da chiarire)** Fighter Guerriero della Leggenda: portando il livello 11→1 la lista `feats` passa da 5 a 4 voci (scelte 24→21 caratteri) e al ritorno a 11 torna a 5 con testo scheda identico. Probabile talento concesso per livello (ricalcolato), non una perdita di scelta, ma non ho identificato quale voce sparisce: da verificare contro l'invariante builder-mode.
- Nota: le tab del modale Gunslinger a L20 hanno solo 3 talenti perché la mia fixture non ne ha di livello alto (non è un difetto).

## 3. Regressioni e builder-mode

| Classe | Livello 11→1→11 (10 clic −/+) | Esito |
|---|---|---|
| Rogue Avenger | feats 3→3→3, specializzazione `racket_avenger` invariata, testo scheda identico | OK |
| Fighter WoL | 5→4→5 (vedi B-6), testo identico a 11 | OK con nota |
| Guardian | 4→4→4, testo identico | OK |
| Gunslinger Drifter | 4→4→4, `way_drifter` invariata, testo identico | OK |
| Witch (Tessitore) | 4→4→4, `spinner-of-threads` invariata, testo identico | OK |
| Swashbuckler | 3→3→3, stile invariato, testo identico | OK |

Console: **0 errori** (`console.error`/`pageerror`) in tutte le sessioni (layout, contrasto, livelli).

## 4. Layout L1 / L20 (modale classe, 6 classi)
Misurato (tab, overflow strip, tab troncate, scroll, dialog): Rogue L1/L20, Fighter L1/L20, Guardian L1/L20, Gunslinger L1: sempre dialog 760x614, `stripOv` 0, nessuna tab troncata, un solo scroll (`modal-content` 460/685–1023; Gunslinger L1 + 1 px su `.gunslinger-tabs` 53/55, già noto, invisibile), nessun overflow orizzontale della pagina. Gunslinger L20, Witch L1/L20, Swashbuckler L1/L20: solo ispezione visiva degli screenshot `c7_gun20/wit1/wit20/swa1/swa20.png` (tab intere, nessun taglio; misure numeriche non completate per tempo).

## 5. NON verificato
- "Modifica" nel Profilo: non individuato il pulsante nella scheda Dettagli (potrebbe stare in Biografia/Note o essere stato rinominato).
- Contrasti dell'intera app solo su tab Armi/Difesa/Equipaggiamento/Risorse/Dettagli/Talenti/Azioni/Note; non Rituali. Scan dei modali con testi a gradiente stimati a vista.
- Dopo il fix B-1..B-5 non ripetuto nulla (solo report). EN, mobile, export/import non coperti (altre sessioni QA).
- Interazioni profonde (tiri, Finalizzatore, riposo, equipaggiamento) già coperte da qa-verifica-3-desktop, non ripetute qui.
