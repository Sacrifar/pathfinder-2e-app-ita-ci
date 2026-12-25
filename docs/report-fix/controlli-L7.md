# Controlli L7 — layout assoluto (K7)

Delegato: sessione `controlli-l8` (worktree `controlli-l8-20cdbc`, branch `claude/ctrl-l7-c5fa7b`, base `test/controlli-audit`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.
Nessun fix di app: i problemi trovati stanno nell'elenco sotto.

## Cosa è stato fatto

1. `scripts/qa/layout.mjs` (nuovo, npm `qa:layout`): per ogni schermata e viewport esegue i controlli assoluti di `scripts/qa/layout-controlli.mjs` (girano dentro la pagina):
   `taglio` (testo/contenuto che esce da un contenitore con overflow hidden/clip), `taglio-verticale`, `testo-fuori-box` (testo che esce dal bordo del suo elemento a overflow visibile), `ellissi` (testo troncato con "…", spesso voluto), `sovrapposizione` (fratelli in flusso con >15% dell'area del più piccolo in comune), `bersaglio-piccolo` (solo viewport touch, lato minore < 24 px, esenti i link nel testo e gli elementi dentro un altro controllo; checkbox/radio contano con la loro `label`), `testo-piccolo` (< 11 px), `contrasto` (rapporto testo/sfondo calcolato su sfondi a colore pieno: < 3 alta, < 4.5 media; testo grande ≥ 24 px, o ≥ 18,66 px grassetto, solo < 3; gradienti e immagini ignorati), `overflow-documento` (già in `scatti.mjs`), `schermata-vuota` (app montata, nessun testo).
   Con un modale aperto si controlla solo la radice del modale (`scope`): lo sfondo è già controllato nella sua schermata.
2. `scripts/qa/scatti.mjs` rifatto sopra il modulo condiviso `scripts/qa/layout-schermate.mjs` (schermate, viewport, aperture, giro di navigazione):
   viewport `desktop` 1440 (alias `1440`), `1280`, `1024`, `768`, `mobile` 375 (alias `375`), `360`; `--vp a,b|tutti` (default di `salva`: desktop e mobile come prima; `confronta`: tutti quelli presenti). 20 schermate di default (11 di prima + `impulsi`, `impulsi-tiri-a-parte`, e i modali di classe Guerriero, Cineticista, Mago, Evocatore, Strega, Necromante, Investigatore); `--tutte-classi` aggiunge i modali delle altre 21 classi (Guerriero con `classId` cambiato). `pngjs` serve ora solo a `confronta`.
3. Ratchet e whitelist: `docs/audit/layout-baseline.json` (355 voci `schermata@larghezza|tipo|elemento` → n elementi), whitelist `scripts/qa/layout-whitelist.json` (vuota; ogni voce vuole un motivo ≥ 10 caratteri). `layout.mjs` esce con 1 se compare una voce nuova o un n più alto; `--aggiorna` riscrive la baseline per le schermate eseguite, `--abbassa` toglie/abbassa solo le voci migliorate, `--senza-baseline` fa solo il report. Report in `<QA_OUT_DIR|tmp/pf2e-scatti>/layout-report/layout.md` e `layout.json`.

## Prove

**Prova 1 (B027).** La classe `.impulse-btn` del brief non esiste nel codice: i bottoni dei tiri a parte sono `.blast-dice-btn.impulse-secondary-roll` (fix già in `impulse-panel.css`). Compaiono con Colonna Ustionante + cancello del fuoco: nuova schermata `impulsi-tiri-a-parte` (variante della fixture E). Con
`QA_CSS_EXTRA=".impulse-secondary-roll{flex:0 0 85px!important;width:85px!important;white-space:nowrap!important;overflow:hidden!important}"`
(85 px come B027, più `nowrap`+`hidden` per riprodurre il taglio, perché il fix attuale lascia andare a capo il testo) lo script segnala `taglio | button.blast-dice-btn.damage.impulse-secondary-roll | testo 92px in 83px` a 1440 e `133px in 83px` a 375; senza CSS iniettato la voce non c'è. Con la baseline presente: 2 voci NUOVE, exit 1.
**Prova 2.** Giro completo `node scripts/qa/layout.mjs --aggiorna`: 20 schermate × 6 viewport = 120 schermate analizzate, 0 non applicabili, 0 errori di script (35 min a dev server caldo).
**Prova 3.** Secondo giro identico senza `--aggiorna`: `0 nuove, 0 aumentate, 0 risolte, 0 ridotte`, exit 0, e `layout.md` dei due giri identico riga per riga.
Dettaglio degli elementi controllati (primo giro): bersaglio-piccolo 4 voci/8 elementi, contrasto 50/182, ellissi 31/56, schermata-vuota 17/17, taglio 19/71, testo-fuori-box 3/6, testo-piccolo 231/3152, sovrapposizione 0.
Limiti: i modali di classe a 360–1440 sono quasi puliti (0–2 voci), la sovrapposizione non trova nulla (soglia 15% dell'area, solo fratelli in flusso); le 21 classi extra (`--tutte-classi`) NON sono state eseguite (la baseline copre le 20 schermate di default); lo script non fa scorrere i contenitori, quindi vede il DOM intero ma non verifica lo stato "scorso".

## Problemi di layout trovati (nessuno corretto: solo report)

| # | gravità | schermata | viewport | elemento | problema |
|---|---|---|---|---|---|
| 1 | alta | tutte le schede (difesa, attacchi, incantesimi, talenti, equipaggiamento, impulsi, selettore talenti, dettaglio oggetto, riposo, 7 modali di classe) | 768 | `.desktop-layout` | **Schermata vuota**: `desktop.css:5879` nasconde `.desktop-layout` a `max-width: 768px`, mentre `CharacterSheetPage` passa al layout mobile solo a `max-width: 767px` (`useMediaQuery`). A 768 px esatti (iPad verticale) la scheda è un fondo scuro senza testo. (17 voci in baseline, `schermata-vuota`.) |
| 2 | alta | difesa, attacchi, talenti, equipaggiamento, incantesimi, impulsi (+ tiri a parte) | 1024 (11 tab su 12 tagliate), 1280 (8 su impulsi), 1440 ("Equipaggiamento" su impulsi/incantesimi) | `button.character-tab` (strip delle tab della scheda) | Etichette tagliate (`overflow:hidden`): es. a 1024 "Impulsi" 44 px in 37 px, "Incantesimi" 70 in 52, "Equipaggiamento" 107 in 94; visibile a 1440 come "Equipaggiament". Caso tipo B217. |
| 3 | alta | modale Cineticista | tutti | `span.kineticist-element` | Contrasto 2,75:1 (bianco su #4a9eff). |
| 4 | alta | modale Evocatore | tutti | `div.eidolon-tradition > span`, `h2.section-title` | Contrasto 2,75:1 e 2,97:1 (viola #8e44ad su fondi scuri). |
| 5 | alta | modale Mago | tutti | `span.badge` | Contrasto 2,10:1 (bianco su oro #d4af37). |
| 6 | media | modale Investigatore | tutti | `button.investigator-tab.active` | Contrasto 3,15:1 (bianco su #3498db). |
| 7 | media | selettore talenti; lista incantesimi | tutti (selettore); desktop 1024–1440 (incantesimi) | `span.item-category` "Classe"; `span.spell-row-actions` intestazione "AZIONI" | Contrasto 3,09:1 (rosso #c42b2b su #1a1a1a). |
| 8 | media | lista incantesimi | 1024, 1280, 1440 | `span.spell-row-actions` (AZIONI) | Testo fuori dal box (es. 628…680 fuori da 634…674). |
| 9 | media | impulsi, tiri a parte | 375, 360 | `label.blast-option-checkbox > input` | Bersaglio touch 102×18 px (< 24). |
| 10 | media | difesa; impulsi; browse | tutti; tutti; 375/360 | `button.hp-btn.damage` (4,45:1), `span.impulse-level` (3,92:1), `a.mobile-nav-item > span` (3,75:1) | Contrasti poco sotto 4,5. |
| 11 | bassa | tutte le schede | tutti | `span.character-name` (19 casi), `span.skill-name`, `h3.card-title`, `a.mobile-nav-item > span` | Testo troncato con "…" (probabilmente voluto: whitelist da decidere). |
| 12 | bassa | tutte le schede | tutti | `div.choice-label` (10 px, 1902 elementi), `span.skill-proficiency` (342), `span.icon-overlay` 9 px, `span.ability-name`/`save-label` 8 px | Testo < 11 px; il grosso sono le etichette degli slot e le sigle TEML. |

Dati completi per schermata e viewport: `docs/audit/layout-baseline.json` (355 voci) e, dopo un giro, `layout.md`.

Da ricontrollare nel browser (per chi corregge): 1 a 768 px (qualunque scheda); 2 a 1024 px sulla scheda del Guerriero e del Cineticista (strip delle tab); 8 a 1280 px nella tab Incantesimi del Mago; 9 a 375 px nella tab Attacco del Cineticista.

## Da incollare in docs/QA-PLAYBOOK.md (sezione nuova, la inserisce il coordinatore)

```markdown
## Controlli di layout (assoluti, `scripts/qa/layout.mjs`)

Gli scatti prima/dopo confrontano due stati; questo controllo cerca difetti in assoluto, per ogni schermata e viewport: testo tagliato
(`taglio`), testo che esce dal suo box (`testo-fuori-box`), testo troncato con "…" (`ellissi`), sovrapposizioni tra fratelli,
bersagli touch < 24 px, testo < 11 px, contrasto testo/sfondo, overflow orizzontale del documento e schede che restano vuote
(`schermata-vuota`). Viewport: 1440, 1280, 1024, 768, 375, 360 (a 768 il layout è desktop ma il dispositivo è touch).

Prerequisiti: come gli scatti (dev server su una porta tua, `QA_PORT`; Playwright in una cartella esterna, `QA_PLAYWRIGHT_DIR`).

    node scripts/qa/layout.mjs                       # 20 schermate × 6 viewport (~35 min a caldo; da lanciare in background)
    node scripts/qa/layout.mjs --solo difesa,classe-fighter --vp 1024,mobile
    node scripts/qa/layout.mjs --tutte-classi        # aggiunge i modali delle altre 21 classi
    npm run qa:layout -- --solo impulsi --vp desktop

Il risultato (meno la whitelist) si confronta con `docs/audit/layout-baseline.json`: esce con 1 se compare una voce nuova
(`schermata@larghezza|tipo|elemento`) o una voce ha più elementi di prima; stampa anche le voci risolte o ridotte. Il report
completo è in `<QA_OUT_DIR>/layout-report/layout.md` (e `layout.json`).

- Quando: prima di chiudere ogni lotto che tocca CSS/layout, e a fine fase. Con `--solo` e `--vp` si controllano solo le schermate toccate (il confronto riguarda solo quelle).
- Una voce nuova va corretta; se è voluta, si aggiunge a `scripts/qa/layout-whitelist.json` con `tipo`, `sel` (regex sull'etichetta dell'elemento), `schermata` (regex, facoltativa) e un `motivo` di almeno 10 caratteri. Il baseline NON è una whitelist: si abbassa quando un difetto viene corretto con `--abbassa` (toglie/abbassa solo le voci migliorate) e si alza solo con `--aggiorna` (schermate eseguite), motivandolo nel commit.
- `--senza-baseline` stampa solo la sintesi; `QA_CSS_EXTRA="<css>"` inietta CSS in ogni pagina (prova che un difetto verrebbe visto: es. `.impulse-secondary-roll{flex:0 0 85px!important;width:85px!important;white-space:nowrap!important;overflow:hidden!important}` sulla schermata `impulsi-tiri-a-parte`).
- Le schermate stanno in `scripts/qa/layout-schermate.mjs` (condiviso con `scatti.mjs`): per aggiungerne una, una riga con `fix`/`tab`/`apri` e, per un modale, `scope`. `scatti.mjs` accetta ora `--vp 1024,1280,360,768|tutti` e `--tutte-classi`.
- Falsi positivi noti: i bersagli piccoli sulle icone e le ellissi volute vanno in whitelist per classe CSS; il contrasto non è calcolato su gradienti o immagini di sfondo.
```
