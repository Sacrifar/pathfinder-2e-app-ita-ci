# SF2 UX-L1 — Bersagli di tocco (S01, S04, S08)

## Esito
Fatto (S01, S04, S08). Ripresa del lavoro lasciato a metà da un'altra riserva (WIP `9e43f9537`).
Branch: `lavoro/sf2-ux-l1-bis` (da `9e43f9537` + merge di `lavoro/seguiti-finali-2`). Il nome `lavoro/sf2-ux-l1` non era usabile: è già agganciato al worktree `buff3-u2-ffb29a` (pulito, fermo al WIP), quindi ho creato un branch nuovo dallo stesso commit.

## File e comportamento
- **S01** (già fatto nel WIP, completato qui): [CombatColumn.tsx](../../src/components/desktop/CombatColumn.tsx) `HeroPointDots`, 3 `button` con `aria-label` `stats.heroPointN` e `aria-pressed`; area di tocco ::after 24 px in [desktop.css](../../src/styles/desktop.css), 44 px su mobile in [mobile-character-sheet.css](../../src/styles/mobile-character-sheet.css).
  - **Correzione nuova**: a 375 px la regola globale `.mobile-sheet-host button { min-width/min-height: 44px; height: auto }` ingrandiva il pallino stesso a 44×44 (cambio d'aspetto: il brief dice «senza cambiare l'aspetto»). Ora `.mobile-sheet-content .hero-point-icon { width: 12px; height: 12px; min-width: 0; min-height: 0 }`: il pallino resta 12 px, i 44 px sono l'area ::after.
- **S04** (già fatto nel WIP): [SpellRow.tsx](../../src/components/desktop/SpellRow.tsx), `<label className="spell-row-signature">` con `aria-label`; chiavi i18n in en.ts/it.ts; `label.spell-row-signature` min 24 px (desktop.css), 44 px su mobile (esistente).
- **S08** (nuovo): riga `.spell-actions-row` del pannello Incantesimi (pulsanti «+ Aggiungi incantesimo», «Preparazione giornaliera», «Saggezza profonda» e distintivi) in [mobile-character-sheet.css](../../src/styles/mobile-character-sheet.css), dentro `@media (max-width: 767px)`:
  - `.mobile-sheet-content .spell-actions-row { flex-wrap: wrap }`
  - `.mobile-sheet-content :is(.spell-action-btn, .signature-spells-badge) { flex: 1 1 auto; min-width: min-content; overflow-wrap: normal }`
  - Cause confermate dalla misura: `overflow-wrap: anywhere` della radice (riga 14) + `min-width: 0` globale (riga ~24) lasciavano 4 elementi in una sola riga da 77-83 px. Le regole globali NON sono toccate; solo questi pulsanti (specificità maggiore).
- Test: [touchTargets.dom.test.tsx](../../src/components/desktop/touchTargets.dom.test.tsx), 4 verdi (nessun test nuovo: S08 è solo layout).

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito.
- `npx eslint CombatColumn.tsx SpellRow.tsx touchTargets.dom.test.tsx`: pulito.
- `npx vitest run src/components/desktop/touchTargets.dom.test.tsx`: 4/4 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (residui, !important, misure CSS, i18n, dati, tsc, eslint; area saltata perché senza `--allow`). Commit `de2d5d2d3`.
- Misure con Playwright (Chromium cache, dev server Vite su 5186 avviato e fermato da me; il CSS veniva servito vecchio finché non ho riavviato Vite, due volte). Personaggio: `G-bardo-composizioni-L5.json`, con in più (solo in localStorage, fixture non toccata) i talenti `esoteric-polymath` e `deep-lore` per far comparire i 4 elementi della riga.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole di scheda mobile in `mobile-character-sheet.css` dentro `@media (max-width: 767px)` (punto 2 della lista); regole desktop dei pallini e della label in `desktop.css` perché sono gli stili base di `.hero-point-icon` / `.spell-row-signature` (stesso file della regola da battere). Niente `!important`, niente `style={{}}`.
- Elementi toccati: `.hero-point-icon` (scheda, colonna combattimento / tab Attacco su mobile), `label.spell-row-signature` (riga incantesimo, Incantesimi di classe), `.spell-actions-row`, `.spell-action-btn`, `.signature-spells-badge` (Incantesimi di classe).
- «prima» di S01/S04 = valori dedotti dal codice del commit `673ffbe63` (non misurati: il DOM era un `div` 12×12 senza area, e il `.spell-row-signature` era un `span` con la sola casella da 16 px cliccabile); «prima» di S08 misurato a 375 px sul codice senza la regola.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| pallino Punto eroe (visivo) | 12×12 (div) | 12×12 | 12×12 (div) | 12×12 |
| pallino Punto eroe, area cliccabile (hit-test) | 12×12 | 16×24 (1°, 2°), 24×24 (3°); passo 16 px, aree vicine in parte coperte dal successivo | 12×12 | 44×44, passo 44 px (aree adiacenti, senza sovrapposizione) |
| label distintivo `.spell-row-signature` | 16×16 (solo casella) | 32×24 (area cliccabile 32×24) | 44×44 contenitore, area cliccabile 16×16 | 44×44, area cliccabile 44×44 |
| distanza label → ✕ (`.spell-remove-btn`) | n.m. | 10 px (✕ 24×24) | n.m. | 8 px (✕ 44×44), nessuna sovrapposizione |
| «+ Aggiungi incantesimo» | 169×36 | 169×36 | 77×162, parole spezzate («Aggiungi»/«incantesimo») | 319×44, nessuna parola spezzata |
| «Preparazione giornaliera» | 190×36 | 190×36 | 83×162, parole spezzate | 319×44, nessuna parola spezzata |
| «Saggezza profonda 0/3» | 189×36 | 189×36 | 82×162, parole spezzate | 319×44, nessuna parola spezzata |
| distintivo «0/3 (3 + 0)» | 113×36 | 113×36 | (4ª colonna da ~35 px) | 319×36 |
| overflow orizzontale pagina | 0 | 0 | 0 | 0 |

(S08: le regole stanno solo nella `@media`, quindi a 1440 prima = dopo.)

### Correttivo (rilievi pf2e-reviewer), misure 2026-11-18
Letto di nuovo docs/CSS-MAPPA.md (stesse regole: `mobile-character-sheet.css` in `@media (max-width: 767px)`, base dei pallini in `desktop.css`). Niente `!important`, niente `style={{}}`. Misure con Playwright (Chromium 1248, Vite su 5191 avviato e fermato da me, un solo browser chiuso a fine prova). «Prima del lotto» = stesso foglio con le due regole S08 rimosse a runtime (`deleteRule`), stessa pagina.

1. **S08 ristretto** (media): `.mobile-sheet-content .spell-actions-row > :is(.spell-action-btn, .signature-spells-badge)` al posto di `.mobile-sheet-content :is(...)`. Così i `.spell-action-btn` fuori dalla riga azioni non cambiano.

| elemento (375 px) | prima del lotto | dopo il correttivo |
|---|---|---|
| riga azioni, Bardo con Polimatia/Saggezza profonda: «+ Aggiungi incantesimo», «Preparazione giornaliera», «Saggezza profonda 0/3» | 77×162, 83×162, 82×162 (parole spezzate) | 319×44 ciascuno; distintivo «0/3 (3 + 0)» 319×36 |
| riga azioni, Mago (un solo pulsante) | 214,5×44 | 319×44 |
| «+ Aggiungi incantesimo» in `.repertoire-list` (fuori riga, Libro degli incantesimi, Mago) | 214,5×44 | 214,5×44 (identico) |
| «+ Aggiungi rito» in `.rituals-header` (fuori riga, sotto-tab Rituali) | 146,8×44 | 146,8×44 (identico) |
| overflow orizzontale pagina | 0 | 0 |

Fuori riga non ho potuto provare in browser le altre posizioni (secondo incantesimo SpellsPanel ~1213, Possibilità miracolosa ~1269-1288, ~1340/1380/1422/1436, BloodragerSpellBox 42-57): richiedono classi/stati senza fixture pronta. Sono coperte dalla stessa regola: il selettore con `>` non le raggiunge più (nessuna di quelle in SpellsPanel è figlia diretta di `.spell-actions-row`). Eccezione: i pulsanti di BloodragerSpellBox (42-57) SONO figli diretti della sua `.spell-actions-row` (riga 39), quindi restano nella regola come una vera riga azioni: comportamento voluto, identico al lotto. 1440 px: le regole sono dentro la `@media`, nessun cambio.

2. **Punti Eroe** (bassa): `desktop.css` `.hero-point-icon::after { inset: -6px -2px }` (era `-6px`). Larghezza area = 12 + 2·2 = 16 px = passo (12 + gap 4): le aree adiacenti non si sovrappongono più; altezza resta 24 px. Mobile invariato (`inset: -16px`, passo 44 px).

| hit-test (`elementFromPoint` ogni 0,5 px sull'asse orizzontale, 3 pallini) | prima | dopo |
|---|---|---|
| 1440, area cliccabile di ciascun pallino (L×A) | 16×24, 16×24, 24×24 (le aree 24 px si sovrapponevano di 8 px; il successivo copriva il bordo del precedente) | 16×24, 16×24, 16×24, contigue (400,5-416 / 416,5-432 / 432,5-448,5), nessuna sovrapposizione; centro di ogni pallino colpisce il proprio |
| 375, area cliccabile (L×A) | 44×44, passo 44 | 44×44 (44, 44, 44,5), contigue, passo 44; centri corretti |
| pallino visivo | 12×12 | 12×12 |

## Da ricontrollare nel browser
1. 375 px, tab «Attacco» (colonna combattimento): tre pallini dei Punti Eroe da 12 px (aspetto invariato), tocco anche a 10 px fuori dal pallino li attiva; il tocco su un pallino non cambia quello vicino.
2. 375 px, tab «Incantesimi» → Bardo, riga con incantesimo (Benedire): toccare il riquadro del distintivo a 40 px dal centro lo spunta; il ✕ resta separato (8 px).
3. 375 px, tab «Incantesimi», talenti Polimatia esoterica / Saggezza profonda: i quattro pulsanti vanno a capo, una parola per volta mai spezzata; provare anche un incantesimo con nome lungo nel pulsante di preparazione.
4. 1440 px, stesse schermate: nessun cambio di aspetto (pallini 12 px, label 32×24).

## Non verificato
- Nessun «prima» misurato in browser per S01/S04 (da codice).
- (chiuso dal correttivo) Aree ::after dei pallini a 1440: ora 16×24 contigue; hit-test con `elementFromPoint`, non col mouse reale.
- Fuori riga azioni: provati solo il pulsante del Libro degli incantesimi e «+ Aggiungi rito»; gli altri `.spell-action-btn` fuori riga (secondo incantesimo, Possibilità miracolosa, ecc.) non renderizzati per mancanza di fixture.
- Esoteric Polymath con una preparazione già scelta (badge col nome dell'incantesimo nel pulsante) non provato.

## Lezione nuova
- Lezione nuova: docs/lezioni/dev-server-browser.md — per allargare l'area di tocco di un `button` con uno pseudo-elemento: sovrascrivere `overflow` e `::after` di index.css (overflow visible, pointer-events auto, width/height auto anche su `:active`); e su mobile `.mobile-sheet-host button` impone min 44×44 e `height:auto` al pallino: azzerare min-width/min-height e rimettere width/height.
