# QA verifica D — Mobile (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix C1/C2 (2° giro) non committati. Dev server `:5185`, Playwright + Chromium in cache, UI IT, touch + UA Android, **375x812** e **360x740**, un solo Chromium alla volta. Solo report, nessuna modifica al codice.
Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\1b6019da-91f9-45b8-9ca4-ee31d6b8e2b7\scratchpad\qa` (script `c2/d_targets/d_badge/lv.mjs`, log `d_*.log`; screenshot in `..\qad\`).

**Esito: nessun bug nuovo (0 HIGH, 0 MEDIUM, 0 LOW). Nessuno scroll orizzontale di pagina (`scrollWidth - clientWidth = 0`) in nessun tab scheda né tab modale, a 375 e 360. Console: 0 errori in tutte le sessioni.**

## 1. Fix B-1..B-5 su mobile

| Voce | Su mobile | Esito |
|---|---|---|
| B-1 badge Witch tab attivo "(Tessitore di Fili)" / "(2)" | Misurato in tutti e 5 i tab del modale: tab attivo **19.08**, tab inattivi **6.41**; badge "Trucchetto" 5.02, "Costo 1 Punto Concentrazione" 7.10, "✓" 5.02. Badge dentro il proprio tab (es. 205–324 in tab 101–334 a 360), nessun taglio. Screenshot `qad/badge_360_tab1.png` | OK |
| B-2 `.survival-action-btn` (+Condiz./+Bonus/Riposo) | Non renderizzato nel layout mobile (0 occorrenze in tutti i tab). Non verificabile qui, nessun impatto | n/a |
| B-3 riquadro CA | Su mobile è `.mobile-ac` (non `.survival-ac`): "CA" bianco/chiaro, contrasto **13.77**, box 12–84 px x 87 alto, nessun overflow; invariato rispetto a prima | OK |
| B-4 `.choice-value.no-value` | 0 occorrenze visibili nei tab della scheda mobile (è del piano/builder desktop) | n/a |
| B-5 `save-degree-badge` e `resistance-value` | `save-degree-badge` assente in mobile. `resistance-value` Fighter WoL (tab Difesa): **9.57** (era 3.45), 175–185 px x 20, nessun overflow. Gap Guardian resistenze invariato (6 px, vedi c-mobile) | OK |
| `btn-secondary` Fighter WoL | Nessun testo <4.5 nei tab del modale Fighter | OK |

## 2. Scansione contrasti (scheda + tutti i tab modale)
Classi: Rogue Avenger L11, Fighter WoL L11, Guardian L11, Gunslinger Drifter L11, Witch Spinner L11, Swashbuckler Fencer L11, 375 e 360. Voci <4.5 (composizione degli sfondi):
- "Chiudi" 1.60 (Rogue, Gunslinger) e "Provoca Bersaglio" 1.60 (Guardian): falso positivo noto, testo scuro su gradiente dorato (il fondo non è calcolabile dallo scan).
- Fighter "Nuovo turno" 2.71: pulsante `disabled`, esente.
- Nessun'altra voce. Gunslinger Spellshot L11 (`gunspell11`): nessuna voce <4.5.
Nessun elemento rimasto sotto soglia ai tab scheda (9, Witch 11). Nessun overflow/`over` segnalato dall'audit negli stessi tab.

## 3. Regressioni builder-mode (livello giù/su dalla UI, 375x812)
Tutti i casi dal livello 11 a 1 e ritorno a 11: numero di feat, scelte, specializzazione e lunghezza serializzata di `feats` **identici** prima/dopo; `hs 0`, 0 errori.
Rogue Avenger (3 feat, `racket_avenger`), Fighter WoL (5), Guardian (4), Gunslinger Drifter (4, `way_drifter`), Witch Spinner (4, `spinner-of-threads`), Swashbuckler Fencer (3).
Nota B-6 (desktop): su mobile con Fighter WoL le feat restano 5/5 anche scendendo a L1: non riprodotto.

## 4. NON verificato
- B-2, B-4, `save-degree-badge`: non esistono nel layout mobile, verificabili solo su desktop (altra sessione).
- Gunslinger Spellshot e Witch Starless Shadow: solo contrasti (Spellshot), non il livello su/giù; Rogue/Fighter/Guardian solo 375 per il test livello (360 solo scansione e overflow dei tab).
- Gradiente "Chiudi"/"Provoca Bersaglio": contrasto reale non misurato (stima visiva leggibile, già nota).
- EN, export/import, interazioni profonde non coperti.
