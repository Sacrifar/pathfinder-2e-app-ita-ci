# Fix dal QA di fine lotto (branch `claude/fix-qa-fine-lotto`, base `lavoro/effetti-stampa-forme` 856ffe3d5)

**Esito: 3 punti su 3 fatti.** Fonti: `qa-fine-lotto-mobile.md`, `qa-fine-lotto-desktop.md`.

## 1. Stampa `/sheet/:id/print` a 375 px (media)
- Soluzione: le pagine A4 si **rimpiccioliscono** (`zoom`) per stare intere nella larghezza dello schermo, invece di scorrere di lato. `printPageScaleFor(larghezza)` (`src/utils/printPageScale.ts`: (larghezza − 16 px) / 794 px, mai oltre 1, minimo 0,2) → variabile CSS `--ps-scale` su un wrapper `.ps-pages` in `PrintSheet.tsx`; `.ps-pages { zoom: var(--ps-scale, 1) }` in `print-sheet.css`.
- Carta invariata: nel blocco `@media print` `.ps-pages { zoom: 1 }`; nessun'altra regola di stampa toccata.
- Pulsante «Stampa / Salva come PDF» e link «Torna alla scheda»: sotto 810 px alti 44 px (prima 32).
- Misure Playwright (porta 5183): a 375 le 4 pagine sono larghe 359 px a x=8 (prima 794 px tagliate), scroll orizzontale del documento nullo, pulsante 203x44; a 1280 le pagine restano 794x1119 a x=243 (come prima), pulsante 32 px (invariato).
- `PRINT_MODE=route node scripts/qa/print-pdf.mjs`: 9/9 PG ok (3 o 4 pagine come attese, nessun controllo P2/P3 fallito).

## 2. Scheda forma di battaglia (bassa)
- «+22» non va più a capo: `.battle-form-row-bonus { flex: 0 0 auto; white-space: nowrap }`, e la riga testata del colpo ora può andare a capo come blocco (`flex-wrap`).
- Riga condizionale: etichetta in flex con spazio tra casella, «+2d6 Precisione» e «Bersaglio: Impreparato» (separatore «·», colore attenuato); casella 24x24 px, riga alta almeno 32 px (misurato: casella 24x24).
- Nome del colpo: `getBattleFormStrikeName` in italiano ripiega sulle traduzioni equipaggiamento (`getContentNameIt('equipment', …)`): «Longspear» → «Lancia Lunga». Resta in inglese se non c'è traduzione (es. «Holy Mace»).
- Tratti dei colpi: ora passano da `monsterTraitLabel` (già usata dal GM): «Portata 10» → «Portata 3 m» in italiano, «Reach 10 ft» in inglese.
- «Impreparato» = off-guard: verificato in `docs/GLOSSARIO-IT.md` (riga 117) e `gmCheat.cond.off-guard.name`; il report forme L7 che diceva «sguarnito» era impreciso, nessuna modifica.
- Test: `battleFormTab.test.ts` (nome «Lancia Lunga»/«Longspear», «Portata 3 m»/«Reach 10 ft»).

## 3. Riga Rigenerazione in Difese/Resistenze (cosmetica)
- Causa: `.resistance-item/-type/-value` sono definiti anche nei CSS di modali di classe (caricati globalmente), quindi la misura dipendeva dall'ordine di caricamento.
- `desktop.css`: regole `.resistances-list …` con una sola misura (13 px per tipo e valore, valore in grassetto e `nowrap`), `margin-top` di 8 px dal pulsante «+ Aggiungi».
- `DefensePanel.tsx`: nella riga Rigenerazione il testo «(disattivata da acido, fuoco)» diventa una nota (`defense-entry-note`) DOPO il valore: «Rigenerazione 15 (disattivata da acido, fuoco) Rigenerare»; il valore non può più restare solo a capo.
- Misurato con una Resistenza al fuoco manuale accanto: stesso corpo (13 px) per tutte le righe a 375 e 1280; lista a 8 px dal pulsante.

## Comandi
- `npx vitest run battleFormTab.test.ts printPageScale.test.ts PrintSheet.test.tsx BattleFormTab.test.tsx regeneration.test.ts` → 5 file verdi (45 test). `regeneration.test.ts` era rosso prima solo per il bundle dati vecchio: `npm run generate:pf2e-data`, poi verde.
- `npx tsc -b` 0 errori; `npx eslint` sui file toccati 0 problemi.
- `npm run check:delegato -- --base lavoro/effetti-stampa-forme` → VERDE (area saltata, nessun `--allow`).
- `PRINT_MODE=route node scripts/qa/print-pdf.mjs` → 9/9 ok.
- Misure e screenshot nello scratchpad della sessione (`run/shots/final-*.png`, `run/measure-final.json`).

## Non verificato
- Dialogo di stampa reale / PDF da un telefono vero (solo emulazione 375 px con `window.print` non invocato).
- Browser diversi da Chromium: `zoom` è supportato da Chromium, Safari e Firefox ≥ 126; non provati Safari/Firefox.
- Suite completa (la lancia il coordinatore).

## Da ricontrollare nel browser
- `/sheet/:id/print` a 375 e a 768 px (tablet: scala ~0,95) e ridimensionando la finestra: pagine intere, nessuno scroll di lato, nessuno spazio vuoto sotto l'ultima pagina; poi Ctrl+P a 375 px: la carta deve restare A4 a scala 1.
- Tab «Forma» a 375 e 1440 con Demon Form: riga condizionale, nome «Lancia Lunga», «Portata 3 m».
- Difesa a 375 e 1440 con Rigenerazione attiva e una resistenza manuale, anche con tema chiaro se esiste.
