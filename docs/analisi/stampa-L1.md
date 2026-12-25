# Report Stampa L1 (continuazione) — branch claude/vigilant-allen-5a616c

## Esito
| Punto | Esito |
|---|---|
| 1. Fondo pagina scuro nei PDF | RISOLTO. Causa: `color-scheme: dark` inline su `<html>` (index.html). In `@media print`: `:root, html { color-scheme: light !important; background-color: white !important }`. Prova: i 4 angoli di ogni pagina del PDF sono (255,255,255); prima erano (18,18,18) (verificato sui PDF del delegato precedente con lo stesso rilevatore). |
| Effetto collaterale trovato | La transizione del tema (0.3 s su color/background) veniva fotografata a metà: testo grigio (42,42,42) nel PDF e 4/6 combinazioni KO sul chierico. Aggiunto `transition: none !important; animation: none !important` nel reset `*` di stampa. |
| 2. Giro completo | Chromium 1248 (Playwright): 88 combinazioni (4 PG × tutte le tab × margini 1cm/0, + menu aperto), 82 ok e 6 KO poi spiegati: il testo atteso «Nessun rito conosciuto.» è nello stato vuoto `.empty-state`, nascosto in stampa di proposito (`.empty-state { display:none }`): falso positivo dello script, corretto (lo script esclude `.empty-state`); rilancio Rituali 6/6 ok. Chrome stabile 157.0.8103.78: **88/88 ok** (con lo script corretto). 0 pagine vuote, testo atteso presente, angoli bianchi, nessun layout mobile, nessun piano/topbar/tab/menu in stampa. |
| 3. Scatti schermo | 375 e 1440 del chierico L5: 375 = layout mobile (`.mobile-sheet-host`), 1440 = desktop; `matchMedia('(max-width: 767px)')` e `matchMedia('screen and (max-width: 767px)')` coincidono in entrambe le larghezze; a schermo `color-scheme` resta `dark`, sfondo body invariato (2,6,23). Non è un confronto pixel prima/dopo (niente baseline del branch vecchio): argomento = la query differisce solo in stampa e il blocco CSS è tutto dentro `@media print`. Scatti: scratchpad/run/shot-375.png, shot-1440.png. |
| 4. Controlli | `npm run check:delegato -- --base origin/lavoro/seguiti-fase6 --allow …`: area, residui, i18n, dati, tsc -b, eslint tutti OK; UNICO ROSSO = «!important nuovo» in `src/styles/index.css` (falso positivo documentato in CSS-MAPPA: blocchi `@media print`; qui gli `!important` sono necessari per battere lo style inline di `<html>` e i reset `!important` esistenti). `npx tsc -b` 0 errori; eslint sui file toccati ok; `vitest src/styles/printCss.test.ts` 5/5 (aggiunto test sul fondo chiaro e sulle transizioni). Suite completa NON lanciata (spetta al coordinatore). |

## Commit (sul branch claude/vigilant-allen-5a616c, nessun push)
- 44bd7a23f cherry-pick di 66b7628c5 (commit di stampa del delegato precedente)
- 8f0e3bd6c fondo bianco, niente transizioni, angoli controllati dallo script
- 38e380fd6 script: stati vuoti esclusi dal testo atteso
- c4efba55a test + LEZIONI-AGENTI

NB: NON ho fatto `git merge claude/focused-lovelace-d0cb5f` come da brief: quel branch porta anche 2 commit estranei (030074ce3 Giunzione d'aura, b4d12fb6e Counter Thought) che confliggono con seguiti-fase6 (ActiveConditions.tsx, EffectLibraryPicker.tsx, effect-library.json, auraJunctionEffects.test.ts). Ho abortito il merge e fatto cherry-pick del solo 66b7628c5. Da sapere prima di unire quel branch altrove.

## File toccati
src/styles/index.css, src/styles/printCss.test.ts, scripts/qa/print-pdf.mjs, scripts/qa/print-pdf-text.py, docs/LEZIONI-AGENTI.md (più quanto già in 66b7628c5: useMediaQuery.ts, CharacterSheetPage.tsx).
Nota: docs/CSS-MAPPA.md riga «!important (42 totali) … index.css 11» è ora sottostimata (+8 in index.css, tutti in @media print); non l'ho toccata (fuori dall'--allow).

## Da ricontrollare nel browser
- Stampa vera da Chrome (Menu → Stampa / Salva come PDF → anteprima): fondo/margini bianchi, 2+ pagine, nessuna pagina vuota, su desktop e su finestra stretta (< 768 px) — l'anteprima reale può comportarsi diversamente da `page.pdf`.
- Con «Grafica di sfondo» spenta nell'anteprima: gli indicatori (punti eroe, PF, focus) usano bordi neri, quindi dovrebbero restare visibili.

## Struttura del PDF di riferimento (scheda ufficiale Paizo Remaster, 4 pagine)
- **P1 Statistiche**: nome PG/giocatore, livello+PE, punti eroe; stirpe, background, classe (+ note); 6 caratteristiche con boost parziali; difese (CA con componenti Des/Prof/Obj, scudo Durezza/PF max/PF rottura/PF, competenze armature; Tempra/Riflessi/Volontà con componenti; note difese); PF max/attuali/temporanei, morente/ferito, resistenze, condizioni; 16 abilità (con 2 Sapienza vuote) ognuna con T/E/M/L e componenti; note abilità; lingue; Percezione; velocità; sensi; tiri per colpire/danni Mischia (3 righe) e Distanza (2 righe) con tratti e note; competenze armi; specializzazioni critiche; CD di classe; promemoria.
- **P2 Abilità e inventario**: tabella per livello 1-20 con Talenti di stirpe e generali / privilegi e talenti di classe; inventario (oggetti in mano, consumabili, indossati con investito e ingombro); Ingombro (sistema, max); ricchezza (PR/PA/PO/PP); gemme e opere d'arte.
- **P3 Note e azioni**: schizzo, origine e aspetto, personalità (atteggiamento, editti, anatema, divinità, piaceri, odi, motti), note campagna (alleati, nemici, organizzazioni), «Azioni e attività» (4 riquadri: nome, azioni, tratti, pagina, effetti) e «Azioni gratuite e reazioni» (4 riquadri con trigger).
- **P4 Incantesimi**: tradizione/preparato o spontaneo, attacco e CD incantesimi (con componenti), slot per giorno e rimasti per rango 1-10, trucchetti (rango, per giorno), incantesimi focus (punti e rango), incantesimi innati, due colonne di incantesimi con azioni/rango/preparato, rituali (rango, costo).

## Proposta aggiornata dei lotti

### L2 — dati di stampa dalle logiche dei pannelli (solo util + test, niente UI nuova)
Oggi la logica sta dentro i componenti React, quindi una stampa dedicata non può riusarla:
- `WeaponsPanel.tsx` (1234 righe): bonus attacco `calculateAttackBonus` → `getWeaponAttackBonus` (già util in pf2e-math), danni in `handleOpenWeaponDiceBox` (righe ~230-316: `calculateWeaponDamage` + dadi elementali + regole `getAppliedDamageDice` + `getClassFeatureStrikeDamage` + extra personalizzato), tratti con `getStrikeTraits`, righe equipaggiate `equippedWeapons` (~563). 
- `SpellsPanel.tsx` (2419 righe): `getSpellcastingStats`, `knownSpellsByLevel` (~556), `focusSpells` (~570), `rituals` (~596), `innateSpells` (~608), `itemSpellRows` (~630), slot.
Proposta: nuovo `src/utils/printData.ts` con `getStrikeRows(character): StrikeRow[]` (nome, mano/distanza, attacco, danno testuale, tratti, note, crit spec), `getSpellPrintData(character): SpellPrintData` (tradizione, tipo, attacco/CD, slot per rango, trucchetti, focus, innati, incantesimi per rango, rituali), più `getSkillRows`, `getDefenseSummary`, `getInventoryRows` se servono. Il pannello chiama la stessa funzione per la parte condivisa (estrazione senza cambio di comportamento). Prova: test che confronta, per i 4 PG seminati, righe e totali con quelli già mostrati dai pannelli (attacco +7/+3/-1, danni «1d4 contundente»…) e snapshot dei campi; test che i valori non cambiano dopo l'estrazione (regressione sui test esistenti dei pannelli). Rischio principale: danni con molte fonti (rune, regole, classi) → estrarre in due passi (prima spostare, poi riusare) e non duplicare mai la formula.

### L3 — rotta `/sheet/:id/print` che imita la scheda ufficiale
Nuova pagina lazy (come le altre in App.tsx), senza layout, con 4 pagine A4 fisse (`@page A4`, `break-after: page`, margini 1 cm), costruita SOLO da `Character` + i dati di L2 (niente pannelli interattivi): P1 statistiche, P2 abilità e inventario (tabella livelli 1-20 dai talenti), P3 note e azioni (testi lunghi troncati/con continuazione), P4 incantesimi (pagina nascosta se non incantatore). La voce Menu → «Stampa / Salva come PDF» apre `/sheet/:id/print` (anteprima a schermo = come la carta) e lì parte `window.print()`; si tiene il vecchio `window.print()` della scheda viva come ripiego finché la nuova non copre tutto. Prova: `scripts/qa/print-pdf.mjs` esteso (4 pagine, testo atteso per pagina, angoli bianchi, nessuna pagina vuota) sui 4 PG; scatto dell'anteprima 1440. Nota di design: layout a griglia fissa in mm/pt, testo scuro su bianco, niente token dark; testi lunghi (effetti dei talenti) con tetto di righe per riquadro come sul modulo ufficiale.
Ordine consigliato: L2 (puro, testabile) → L3 pagina 1 → L3 pagine 2-4 → rimozione del ripiego.

## Non verificato
- Nessuna anteprima di stampa reale del dialogo di Chrome (solo `page.pdf`).
- Nessun confronto pixel prima/dopo delle schermate a schermo (argomentato, non misurato).
- Suite completa vitest non lanciata.
- Firefox/Safari non provati.
