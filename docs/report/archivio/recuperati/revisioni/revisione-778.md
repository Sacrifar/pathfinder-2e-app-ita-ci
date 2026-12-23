# Revisione PR #778 — giro finale (elenco chiuso)

Punta `4484f8607`, ramo `claude/fix-qa265-a`, diff contro `19f08b2a3`. Un commit, 4 file (`MinionEffects.tsx`, il suo test, `docs/CSS-MAPPA.md`, il report del delegato).

## Esito

**Nessun rilievo alto né medio.** Due rilievi bassi e uno cosmetico, nessuno bloccante.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
- **B1 — il test esistente «opens the condition browser for this minion» è diventato debole.** Ora cerca «Lupo» in `document.body.textContent`: passa finché il sottotitolo compare da qualche parte nel body. Il nome «Lupo» oggi non è nel testo della carta, quindi il test regge, ma non controlla più che si tratti del browser delle condizioni. Proposta: `document.querySelector('.condition-browser-modal')` e il testo «Lupo» dentro di esso. Lo stesso vale per il caso `it.each`: `document.querySelector('.modal-overlay')` prende il primo velo del body, senza verificare che sia quello giusto (`.condition-browser-modal` / `.buff-browser-modal`).
- **B2 — Esc con la finestra aperta da una finestra di classe (preesistente, invariato).** Con Ranger/Druido/Campione/Comandante/Inventore → Compagno → «+ Condizione», Esc chiude la finestra di classe (il listener di `DetailModal` non vede un `[role="dialog"]` nel browser delle condizioni) e con lei sparisce anche la finestra del servitore, figlia nell'albero React: Esc chiude due finestre insieme, mentre «Indietro» ne chiude una. Identico a prima del portale (il controllo `overlayRef.contains` non entra in gioco senza `role="dialog"`); il portale non lo cambia. Fuori ambito.

### Cosmetiche
- **C1** — `docs/CSS-MAPPA.md`: il riferimento `index.css:274` punta alla regola `.card` (la `.card:hover` sta qualche riga sotto, 274-277 come nel report). Va bene così; se si vuole essere precisi, «`index.css:274-277`».

## Schede provate sul codice (tutte reggono)

| Scheda | Esito |
|---|---|
| Famiglio della strega (`PetsPanel`, `.card.pet-card`) a 1440, «+ Condizione»/«+ Effetto» | regge: velo figlio del `body`, fuori dal `transform` di `.card:hover` |
| Compagno del Ranger dentro `RangerModal` (`DetailModal`, `.modal-overlay` z-index 1000) | regge: il portale è appeso in fondo al `body`, stesso z-index 1000 → sta sopra per ordine nel DOM; il clic sul velo nuovo risale nell'albero React fino al velo del `DetailModal`, ma `handleOverlayClick` chiude solo se `e.target === e.currentTarget`, quindi la finestra di classe resta aperta |
| Champion/Druid/Commander (`ClassCompanionPanel`) e Inventore (costrutto) | reggono: stesso `DetailModal`, stesso ragionamento |
| Evocazioni (`SummonCard` in `PetsPanel`, `article.summon-card`, non `.card`) | regge: il portale non cambia nulla di visibile |
| Mobile 375 (`body:has(.mobile-sheet-host) .modal-overlay > .feat-browser-modal …`, `… .modal-overlay *`) | reggono: tutte le regole mobili partono da `body:has(...)`, il velo resta figlio del body |
| Selettori CSS con antenato (`.minion-effects …`, `.pet-card …`, `.detail-modal .modal-overlay`) | nessuno esiste: `minion-effects.css` non stila finestre; le regole di `condition-browser.css` e `.buff-browser-modal` non hanno antenati |
| Propagazione degli eventi React (clic, `stopPropagation` di `.feat-browser-modal`) | invariata: i portali risalgono l'albero React come prima |
| `useBackToClose` (Indietro) | invariato: legato allo stato `adding`, non al DOM |
| Smontaggio (carta tolta o finestra di classe chiusa con la finestra aperta) | regge: React smonta anche il portale |
| Test: velo rimasto nel body tra un file e l'altro (`isolate: false`) | regge: `root.unmount()` in `afterEach` toglie anche i portali |
| IT/EN | nessun testo nuovo |
| Sessione GM | `MinionEffects` non è montato nelle viste GM; `CombatantConditions` già usa lo stesso portale |

## Confronto col report del delegato

- Tutto quello che il report dichiara corrisponde al codice: portale per entrambe le finestre, due casi `it.each`, riga in CSS-MAPPA, lettori elencati (`PetsPanel`, `ClassCompanionPanel`, `InventorModal`, `SummonCard`) esatti; `CombatantConditions` e `SummonPickerModal` usano davvero `createPortal`.
- Voce 2 (composizione dal «Lancia»): verificato su `SpellsPanel.tsx:555-640`: `handleConsumeSpellSlot` / `handleConsumeFocusPoint` non accendono carte di effetto (spendono la risorsa, applicano modifiche armate e PF temporanei). La conclusione «ricetta imprecisa, non difetto» regge; la proposta di accendere la carta dal «Lancia» è una funzione nuova e va decisa a parte.
- Il codice non fa nulla che il report non dica.

## Comandi

- `git fetch origin`, `git diff 19f08b2a3 4484f8607`, letture con `git show`.
- **Non eseguito**: il file di test sulla punta della PR (un worktree temporaneo senza `node_modules` non riusciva a lanciare vitest; rimosso). Il delegato dichiara 5/5 verdi e 354 test d'area verdi; resta alla CI.
- Nessuna prova nel browser in questa revisione.
