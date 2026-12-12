# Report F3 — Magical Knowledge e residui dei menu (2026-11-13)

## Esito per punto
1. **P5 (alta) FATTO**. Causa: il prerequisito di testo libero "trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other" non veniva interpretato e risultava sempre mancante. Aggiunto in `parseAndCheckPrereq` ([prereqValidator.ts](../../src/utils/prereqValidator.ts)) un caso dedicato: una abilità dell'elenco almeno al rango alto e un'ALTRA almeno al rango basso. Test: soddisfatto; solo un'abilità addestrata; nessuna esperta; una sola esperta senza altra addestrata (+ il testo reale del talento). Il testo del prerequisito resta in inglese nel dettaglio: non esiste un meccanismo di traduzione dei prerequisiti per questa frase (c'è `localizePrerequisite` in FeatBrowser, non esteso: segnalato, non inventato).
2. **"Mk Feat Master/Expert" FATTO**. In [FeatBrowser.tsx](../../src/components/desktop/FeatBrowser.tsx) (non nell'elenco F3, ma è lì che nasce l'etichetta dal flag del GrantItem) i due flag usano le chiavi già esistenti `featChoice.skillFeatMaster` / `skillFeatExpert` (IT/EN già presenti). Nessun test (componente): da ricontrollare nel browser.
3. **P6 media FATTO**. Causa: una regola di Esecutore Virtuoso con atomo `{item|flags.system.rulesSelections.performanceType}` non risolto finiva in "Dipendono dal bersaglio" con la formula grezza. In [situationalEffects.ts](../../src/utils/situationalEffects.ts) (una riga, subito dopo il filtro `isFeatOwnOptionAtom`) la regola non si elenca finché l'atomo contiene ancora un riferimento `{item|` (senza scelta nessuna riga; con la scelta l'atomo si risolve già come prima). Test fallisce senza la riga (verificato), verde con.
4. **P6 bassa: NON È UN DIFETTO, nessuna modifica.** Con Esecutore Virtuoso nel primo menu e Invidia del Talento (richiede Esecutore Virtuoso) nel secondo, ogni menu nasconde il talento tenuto dall'altro (lo stesso talento non si prende due volte, `isFeatTaken` + `distinctFromFlags`): il primo non ha Invidia del Talento, il secondo non ha Esecutore Virtuoso, 8 voci per parte. Escluse le due scelte, i menu offrono le stesse voci (test che lo fissa). Prima di ogni scelta i due menu sono identici (test).

## File cambiati
`src/utils/prereqValidator.ts`, `src/utils/situationalEffects.ts` (1 riga + commento; F1 può toccare altre zone), `src/components/desktop/FeatBrowser.tsx`, test nuovo `src/utils/fixQaSeguiti3.test.ts` (8 test). Nessun file i18n toccato.

## Comandi
- `npx vitest run src/utils/fixQaSeguiti3.test.ts`: 8/8 verde.
- `npm run check:delegato`: VERDE (tsc 0 errori, eslint 0 su 35 file, i18n allineati; area saltata senza `--allow`; nota aspetto: ricontrollare a 1440/375 px).

## Non verificato
Browser (etichette "Talenti concessi", pannello situazionale). Il prerequisito in inglese nel dettaglio italiano.

## Da ricontrollare nel browser
- Dettaglio di Magical Knowledge: "Talenti concessi" con le due etichette italiane; con Arcano esperto + Occultismo/Religione addestrati e Dedizione del Taumaturgo, "Seleziona" abilitato.
- Pannello situazionale con Esecutore Virtuoso senza scelta: nessuna riga con formula grezza.
