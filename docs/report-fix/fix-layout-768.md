# Fix layout 768 (B361, B351)

Esito: fatto. Solo fascia 768-1023 px (`@media (min-width: 768px) and (max-width: 1023px)`).

## Cosa è cambiato
- `src/styles/desktop.css`: un blocco unico dopo il blocco `max-width: 1100px` della testata (le regole della testata e quelle dei pannelli stanno in questo file; il prefisso `.desktop-layout` batte le regole di base senza `!important`).
  - B361: testata su due righe (riga 1: menu, nome+classe, livello/dadi/lingua; riga 2: livello/PE, taglia/velocità/sensi/lingue, sei caratteristiche) con `display: contents` su `.topbar-center` e un `::after` di rottura riga. Nome non più "Avvent…", velocità non più "30 f". Le colonne laterali (`.level-sidebar`, `.level-sidebar-new`) passano da `calc(100vh - 48px)` a `height: auto` solo in questa fascia, perché la testata è più alta.
  - B361: select dell'iniziativa (colonna da 256 px) a 12 px con padding ridotto: "Esplorazione / combattimento" intero.
  - B351: testi sotto 11 px portati a 11 px (choice-label, status/save/progress/physical/attack/stat-label, weapon-trait, stat-breakdown, level-text, ability-name/modifier, feat-level, prof-badge, icon-overlay, skill-proficiency); bersagli sotto 24 px portati a 24 px (name-edit, initiative-manual, weapon/stow/remove, options-btn, quantity-btn, hp-btn, "Nascondi piano", `.feature-card button`, controlli `blast-option-checkbox`); contrasto di `.hp-btn.damage` e `.impulse-level`; nome abilità a capo nella colonna di combattimento; colonne della tabella incantesimi nel contenitore stretto (`@container spell-rows (max-width: 560px)`) più larghe per "AZIONI"/"GITTATA".
- `src/components/common/InitiativeSkillSelector.tsx`: solo `className="initiative-select"` sui due select (gli stili sono in linea, senza classe non si poteva agganciare).
- `docs/audit/layout-baseline.json`: solo con `npm run qa:layout -- --vp 768 --abbassa` (da 138 voci a 768 a 1: `browse-equip@768|ellissi|h3.card-title`, voluta: il titolo su due righe tagliava la riga della lista virtuale a altezza fissa e dava un `taglio-verticale` nuovo; ripristinato).

## Comandi e risultati
- `npm run qa:layout -- --vp 768` (20 schermate): 0 nuove, 118 risolte; dopo l'ultimo ritocco `--abbassa` a 768: esito 0, resta 1 voce (ellissi bassa, n=10).
- `npm run qa:layout -- --vp 1024,mobile,360 --solo difesa,incantesimi,attacchi,impulsi,browse-equip`: 0 nuove, 0 aumentate, 0 risolte, 0 ridotte (nessuna regressione).
- `npx tsc -b` pulito; `npx eslint src/components/common/InitiativeSkillSelector.tsx` pulito.
- Scatti prima/dopo a 768 (difesa, incantesimi), fuori dal repo: `…\scratchpad\scatti\prima\*.png` e `…\scratchpad\scatti\dopo\*.png` nello scratchpad della sessione. Prima: nome "Avvent…", velocità "30 f", select tagliato. Dopo: nome intero, "25 ft", select leggibile.

## Cosa NON è verificato
- `npm run check:delegato -- --base lavoro/fase3-chiusura --allow "src/styles/**,src/components/common/InitiativeSkillSelector.tsx,docs/audit/layout-baseline.json,docs/report-fix/fix-layout-768.md"`: VERDE (area, residui, nessun `!important` nuovo, i18n, tsc, eslint).
- 1280, 1440 non rieseguiti (la media query non li tocca per costruzione); 1024 e 375/360 solo sulle 5 schermate sopra, non sulle 20.
- Test unitari non lanciati.

## Da ricontrollare nel browser
- 768 px, scheda di un PG con nome lungo e senso/lingue lunghe: la testata può andare su una terza riga (le voci opzionali non si accorciano più, vanno a capo).
- 768 px, tab Incantesimi: la tabella è comunque più larga della colonna (scroll orizzontale già presente prima; qui solo le intestazioni sono più larghe). Il riquadro "CD incantesimo" resta tagliato a destra come prima.
- 768 px, `/browse/equipment`: i titoli lunghi restano con "…" (voluto, vedi sopra).
- 1024 e 375: aspetto invariato (regole solo in 768-1023).
