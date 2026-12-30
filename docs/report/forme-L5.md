# Forme di battaglia L5: tab Forma sulla scheda mobile

Branch `claude/forme-L5` (base `origin/lavoro/effetti-stampa-forme`, f4881b82f). Nessun push.

## Esito
- Punto 1 (fatto, commit 120ff4689): `'form'` è una tab di `MobileCharacterSheet.tsx`, dopo Compagni e prima di Talenti. Visibilità = `hasBattleFormTab(character)`, la stessa funzione del desktop (`DesktopCharacterLayout`). Il contenuto è lo stesso `BattleFormTab` passato come `panels.form` dal controller (nessuna duplicazione, nessuna modifica a `BattleFormTab.tsx`). Etichetta `mobileSheet.tab.form` (Form / Forma) in en.ts e it.ts.
- «Apri la scheda Forma» del DruidModal: sul mobile `setActiveTab('form')` del desktop non faceva nulla di visibile (la tab mobile è stato interno). Aggiunta la prop `requestedTab {tab, nonce}` a `MobileCharacterSheet` (effetto: sceglie la tab se visibile e il nonce è nuovo); `DesktopCharacterLayout` incrementa il nonce da `onOpenFormTab`.
- Punto 2 (fatto): CSS in `src/styles/mobile-character-sheet.css`, dentro `@media (max-width: 767px)`, accanto alla regola che normalizza i pannelli (`.battle-form-tab` aggiunto all'elenco `padding: 8px 0; width: 100%`, tolto il doppio padding) più 3 regole: header con `flex-wrap`, etichette dei selettori a tutta larghezza, `select` `width: 100%; min-width: 0`. Perché lì: CSS-MAPPA assegna a quel file la scheda mobile; `battle-form-tab.css` resta solo desktop. Niente `!important` né `style={{}}`.

## Prove
- `MobileCharacterSheet.test.tsx` (3 test nuovi): Mago con Forma Animale, attiva o no, ha la tab Form tra Incantesimi e Talenti (11 tab, etichetta IT «Forma»); PG senza fonti non la ha e, con `tab = 'form'` selezionata, ricade su Build senza renderizzare il pannello; con la tab scelta compare il pannello passato (`mobile-tab-form`).
- Verde: `MobileCharacterSheet.test.tsx`, `BattleFormTab.test.tsx`, `importCycles.test.ts`; `npx tsc -b` pulito; eslint sui 3 file toccati pulito.

## Browser (dev server 5280, fermato; browser integrato a 375x812)
Seminati 3 Maghi L5 (con forma attiva, con Forma Animale conosciuta, senza fonti):
- Forma attiva: tab «FORMA» presente, pannello con nome, «Termina forma», CA 21, PF temporanei 5, Taglia, Velocità 9 m, Sensi, Atletica, Artiglio e Fauci con pulsanti attacco/danno, avvisi. `scrollWidth` documento 375 = nessuno scorrimento orizzontale.
- Forma non attiva: selettori Forma/Variante/Rango a tutta larghezza (317 px), tutti i controlli alti ≥ 44 px (select 44, pulsanti attacco/danno 44, «Attiva forma» 50). «Attiva forma» attiva (temp 5), «Attacco +9» lancia il d20, «Termina forma» spegne la forma (i PF temporanei della forma tornano a 0, come documentato in `battleFormState.ts`).
- Senza fonti: nessuna tab Forma (9 tab).
- Non eseguiti gli scatti prima/dopo di `scatti.mjs` (Playwright non installato in questa sessione): solo misure nel browser integrato. Il browser integrato a pannello nascosto ferma l'animazione di scorrimento tab (`mobile-slide-next`): le coordinate assolute sono sfalsate di 40 px, le misure relative sono corrette.

## Da ricontrollare nel browser
1. 375 px, Druido con Untamed Form: aprire il DruidModal (clic sul nome della classe), attivare la forma, premere «Apri la scheda Forma»: la modale si chiude e la scheda passa alla tab «Forma» (non provato: serve un Druido con `battleForm`; la logica è nel nuovo `requestedTab`).
2. 375 e 360 px, Mago con forma di dimensione grande (Orso rango 4) e Forma del Drago: header e griglia statistiche senza tagli, attacchi con tratti lunghi.
3. 1440 px: la tab desktop Forma non è cambiata (nessun CSS desktop toccato).
4. Swipe orizzontale tra Incantesimi → Forma → Talenti con la tab Forma montata (peek del vicino).
