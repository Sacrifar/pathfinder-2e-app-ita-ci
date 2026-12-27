# SF2-UX lotto CSS (contatore slot, pulsanti rapidi PF, intestazioni di rango mobile)

## Esito
Fatto (3 punti). Branch `lavoro/sf2-ux-css`, dalla punta di `lavoro/seguiti-finali-2`. Un commit. Niente push.

## File e comportamento
1. **Contatore slot** ([SpellSlotIcons.tsx](../../src/components/desktop/SpellSlotIcons.tsx), [desktop.css](../../src/styles/desktop.css)): tolto lo `style` in linea; regola `.slot-icons .slot-count` (12 px, 600, margine sinistro 4 px, `align-self: center`) accanto a `.slot-icons`. Il colore resta quello della vecchia regola `.slot-count` (~4330), già applicata prima. Test nuovo: il contatore non ha `style=`.
2. **S20 pulsanti rapidi** ([HPManageModal.tsx](../../src/components/desktop/HPManageModal.tsx)): riga `.hp-quick-buttons` sotto «Applica» del righello con −10 −5 +5 +10, che applicano subito con `handleDamage` / `handleHeal` (stessa via del righello e del campo personalizzato: i PF temporanei assorbono il danno, il tetto è il massimo, la penalità di cura magica si applica se spuntata). Chiavi nuove in en/it: `hp.quickDamage` («Subisci {n} danni» / «Take {n} damage»), `hp.quickHeal` («Recupera {n} PF» / «Heal {n} HP»), usate come `aria-label`. CSS: `.hp-quick-buttons` in desktop.css; `min-height: 44px` solo su mobile in `mobile-character-sheet.css` (necessario: `.hp-modal-overlay` non è `.modal-overlay`, la regola globale dei 44 px non lo raggiunge).
3. **Seguito UX-L11**: su mobile la regola globale `.mobile-sheet-host button` porta il titolo di rango a 44 px e con margine −6 l'intestazione cresceva (56 px contro 45). Su mobile il margine diventa −12 (`mobile-character-sheet.css`): il bottone da 44 px sta nell'intestazione (12 + ~21 icone + 12). Commento in desktop.css corretto.

## Test
- `HPManageModal.dom.test.tsx` (nuovo, happy-dom): ordine/etichette dei 4 pulsanti; −10 con 50/60 → 40 (`damage`); −5 con 3 temporanei → 48, temporanei 0; +5 con 58/60 → 60; +10 con 50/60 → 60; +10 con penalità 2 e spunta → 28.
- `SpellSlotIcons.test.tsx`: +1 test (nessuno style in linea).

## Misure CSS
Letto docs/CSS-MAPPA.md («Prima di toccare un CSS»): sì. Fixture `stampa-incantesimi-L9.json`, Chromium via Playwright, dev server su porta propria (fermato).

| Elemento | Viewport | Prima | Dopo |
|---|---|---|---|
| `.slot-count` (2/3) | 1440 | stile in linea 12 px/600/4 px/center, 19,7×18 | calcolato identico (12 px, 600, 4 px, center), 19,7×18, nessun `style` |
| `.slot-count` | 375 | 19,7×18 | 19,7×18 |
| `.spell-level-header` (ranghi 1-6) | 1440 | 45 px (primo 48) | 45 px (primo 48) |
| `.spell-level-header` | 375 | 56 px | 45 px (primo 48, come a 1440) |
| `.spell-rank-toggle` | 375 | 44 px | 44 px (area di tocco invariata) |
| `.spell-rank-toggle` | 1440 | 28,3 px | 28,3 px |
| `.hp-quick-buttons .hp-btn` | 1440 | – | 108,5×36 |
| `.hp-quick-buttons .hp-btn` | 375 | – | 77,3×44, riga 333 px (modale 375, `scrollWidth` 373 = `clientWidth`; documento 375/375: nessun overflow) |
| «Applica» righello/campo | 375 | 44 px | 44 px (invariato) |

Prova DOM nel browser: −10 con 80/80 → 70/80; poi +10 e +5 → 80/80 (non supera il massimo).
Nota: il brief indicava ~16 px di crescita; misurati 11 px (56 → 45). Tolti tutti.

## Verifiche
`npx tsc -b` pulito; ESLint sui 4 file TS toccati pulito; Vitest (HPManageModal, SpellSlotIcons, components/mobile) 39/39 verdi. `check:delegato`: vedi in fondo.

## Non verificato
- Suite completa (compete al coordinatore). Tablet 768-1023 non misurato. Tema chiaro non guardato.
- I pulsanti −10/−5 usano il fondo traslucido di `.hp-btn.damage` (regola a ~8161 di desktop.css, sovrascrive la prima): su mobile appaiono più spenti dei +5/+10 (testo leggibile, screenshot guardato). Contrasto non misurato.

## Da ricontrollare nel browser
1. Scheda → HP → «Regolazione veloce» a 375 e 1440 px: riga −10 −5 +5 +10 sotto «Applica», niente overflow; a PF 0 gli −10/−5 non cambiano nulla.
2. Scheda → Incantesimi a 375 px con ranghi compressi e aperti: intestazione alta come a 1440, toggle a 44 px toccabile senza toccare l'intestazione sopra.
3. Contatore «2/3» a 375 px nel tab archetipo (riga cliccabile) e nel tab preparati.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna (la lezione sul Vite con CSS vecchio c'era già e l'ho incontrata: riavviare prima di misurare).
- Candidato hook: nessuno.
- Candidato strumento: uno script `scripts/qa/` per misurare un set di selettori a 1440 e 375 (`misure.mjs` modello: rect + stile calcolato, prima/dopo) eviterebbe di riscriverlo per ogni lotto CSS.
