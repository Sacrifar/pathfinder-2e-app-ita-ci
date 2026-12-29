# SF2 seguiti bassi, parte 1

Branch `lavoro/sf2-seguiti-bassi-1` (da `lavoro/seguiti-finali-2`). Destinatario: Coord-A.

## Esito
1. WeaponsPanel, badge «Non addestrato»: **già sistemato** dal commit `769e3206e` («Non addestrato accessibile»). Il contenitore `.proficiency-badges` senza badge attivo ha `role="group"`, `title` e `aria-label` = `t('proficiency.untrained')` ([WeaponsPanel.tsx:644](../../src/components/desktop/WeaponsPanel.tsx)); il test esiste già ([WeaponsPanelLabels.test.tsx:85](../../src/components/desktop/WeaponsPanelLabels.test.tsx), ingresso: due armi senza competenza in italiano; risultato: title e aria-label = «Non addestrato»). Nessuna modifica; test rilanciato: 6/6 verdi.
2. Pulsanti rapidi di danno (−10/−5) in HPManageModal: fondo pieno `#8b1a1a` (hover `#a52222`), testo bianco, con selettore `.hp-quick-buttons .hp-btn.damage` (più specifico della regola globale `.hp-btn.damage` ~8206): gli altri `.hp-btn.damage` non cambiano.
3. Commento incrociato sul padding di `.spell-level-header` (desktop.css): spiega il margine −6 desktop / −12 mobile del titolo `.spell-rank-toggle` e il rapporto con `min-height: 44px` di `.mobile-sheet-host button`. Solo commento.

## File e comportamento
- [src/styles/desktop.css](../../src/styles/desktop.css): due regole nuove dopo `.hp-quick-buttons .hp-btn` (punto 2) e un commento dentro `.spell-level-header` (punto 3). Nessun `.tsx`, nessuna chiave i18n.

## Contrasto (punto 2; calcolo dai colori risolti, modale `--desktop-bg-tertiary` #252525)
Script nello scratchpad (formula WCAG), fondo traslucido composto sul fondo del modale.
| stato | prima | dopo |
|---|---|---|
| normale | #ff7a7a su rgba(196,43,43,.3) → **4,89:1** | #fff su #8b1a1a → **9,29:1** |
| hover | #ffb0b0 su rgba(196,43,43,.5) → 5,80:1 | #fff su #a52222 → **7,36:1** |
Nota: il «prima» era già ≥ 4,5 (la regola ~8206 aveva già il colore corretto); il miglioramento è il margine (4,89 → 9,29) e il fondo non più traslucido. Se i pulsanti stanno dentro `.desktop-layout` a 768–1199 px vale `#fff` (regola ~514), che su traslucido dà 12,35:1: anche lì il «dopo» resta ≥ 4,5.

## Comandi
- `npx vitest run src/components/desktop/WeaponsPanelLabels.test.tsx` → 6/6 verdi.
- `npx tsc -b` → 0 errori.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → VERDE (2 file: desktop.css e questo report; eslint non applicabile, nessun .ts/.tsx cambiato).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in desktop.css accanto a `.hp-quick-buttons` (il modale HP non ha un proprio file CSS) con selettore più specifico, niente `!important`; il commento in desktop.css rimanda alla regola mobile in mobile-character-sheet.css.
- Elementi toccati: `.hp-quick-buttons .hp-btn.damage` (HPManageModal), `.spell-level-header` (commento, nessuna regola).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .hp-quick-buttons .hp-btn.damage | non misurato: nessun browser | uguale (cambiano solo background/color) | non misurato | uguale (min-height 44 da mobile-character-sheet.css intatto) |
| .spell-level-header | uguale (solo commento) | uguale | uguale | uguale |

Nessuna proprietà di dimensione, margine o padding è stata toccata.

## Da ricontrollare nel browser
- Scheda → HP → apri «Gestisci PF» a 1440 e a 375 px: i pulsanti −10/−5 hanno fondo rosso scuro pieno, testo bianco leggibile; hover più chiaro; +5/+10 verdi invariati; altezza 36 px (44 su mobile) invariata.
- Altri `.hp-btn.damage` (es. «Danno» nel campo personalizzato) ancora traslucidi come prima.

## Non verificato
- Colori nel browser (calcolo, non misura a schermo); altezze pulsanti non misurate.
- Suite completa non lanciata (spetta al coordinatore).

## Lezioni
Nessuna nuova.
