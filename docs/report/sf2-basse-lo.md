# SF2 basse L-o: pulsanti ± del livello mobile

## Esito
Fatto (2 punti), con test. Branch `lavoro/sf2-basse-lo` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/components/mobile/MobileCharacterSheet.tsx`
  1. `onMouseEnter` non è più condiviso senza criterio: nuovo ref `pressedStep` (il pulsante ± premuto) e `reenterStep`, che disarma il rilascio-fuori solo se `event.currentTarget === pressedStep.current`. Premo +, trascino su −, rilascio: il `mouseup` sul documento resta armato, applica la bozza al rilascio e riporta `stepping` a falso (prima: bozza non applicata, `stepping` vero, Invio/blur saltati, bozza applicata al primo mouseup altrove). `pressedStep` si azzera a clic (`step`) e al rilascio.
  2. `pressStep` esce se `event.button !== 0`: il tasto destro/centrale non alza più `stepping`.
- `src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx` (suite del campo livello mobile, blocco «± parte dalla bozza»): 3 test nuovi in ordine reale di eventi.
  - premo + (mousedown) → blur → mouseleave(+) → mouseenter(−) → mouseup su − → una chiamata con 9 subito; secondo mouseup e blur non riapplicano; poi `12` + blur si applica (stepping falso).
  - premo +, esco su −, esco da −, rientro su + e rilascio → nessuna applicazione da sola, il clic fa un solo aggiornamento a 10 (disarmo sul pulsante premuto ancora vivo).
  - mousedown `button: 2` su + e − → nessuna chiamata; il blur del campo applica la bozza (9); nessun rilascio armato.
- Prova di rosso: con le due correzioni tolte, i primi e terzi test falliscono (2 falliti); col fix 27/27 verdi.

## Correttivo 2 (ri-revisione, 2 basse dal fix precedente)
- B1: `pressStep` non esclude più `ctrlKey`/`metaKey` (su Windows/Linux e Cmd+clic macOS sono clic normali: l'esclusione dava blur che applica 9 + clic che applica 10, doppio aggiornamento). Il Ctrl+clic macOS (menu contestuale, nessun clic) resta coperto da `onContextMenu` → `resetStepping`.
- B2: `resetStepping` (blur finestra, contextmenu) se il rilascio-fuori era già armato applica la bozza una volta (`commitLatest`) dopo aver azzerato `stepping`. `step` usa la variante silenziosa `clearStepping` (applica il livello da sé). Test nel blocco «± parte dalla bozza»: Ctrl+mousedown → blur → click = un solo aggiornamento a 10 e un solo avviso; Ctrl+mousedown + contextmenu → Invio applica 9; premo +, blur campo, esco (armato), blur finestra → 9 una volta, rilascio successivo non ripete. Il vecchio test «Ctrl non alza stepping» è sostituito dai due sul Ctrl.
- `DesktopCharacterLayout.level.dom.test.tsx`: 32/32 verdi.

## Comandi eseguiti
- `npx vitest run` su `DesktopCharacterLayout.level.dom.test.tsx`, `MobileCharacterSheet.test.tsx`, `MobileCharacterSheet.nav.dom.test.tsx`: 3 file, 84 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/components/mobile/MobileCharacterSheet.tsx,src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx,docs/report/sf2-basse-lo.md"`: vedi sotto.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda mobile (≤ 768 px), tab «Creazione», campo Livello: digita 9, tieni premuto + col mouse, trascina su − e rilascia: il livello diventa 9 subito e l'avviso compare una volta. Poi digita un altro valore e premi Invio/esci: si applica normalmente.
- Stesso campo: clic destro su + e su −: si apre il menu contestuale, il livello non cambia; una bozza digitata si applica al blur.

## Non verificato
Nessun browser: solo DOM happy-dom con eventi mouse sintetici (mouseover/mouseout per i mouseenter/mouseleave di React).

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
