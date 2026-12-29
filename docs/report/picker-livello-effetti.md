# Picker effetti: livello mostrato = livello del ricalcolo

**Esito**: fatto, `check:delegato -- --base lavoro/k16-3b` verde (tsc, eslint, i18n, residui).

## Modifiche
- `src/utils/effectInstances.ts`: nuova funzione pura `effectPickerSheetLevel(def, character)` = `effectLevelOnSheet` con il rango della scheda (livello, `active`, `minLevel`).
- `src/components/desktop/EffectLibraryPicker.tsx`: la riga «segue il livello della scheda» usa quel risultato; se `active: false` mostra l'avviso invece del livello (prima: `Math.min(maxRank, character.level)`, che non teneva conto di `Math.max(def.level, …)` né del minimo del talento).
- `src/i18n/en.ts`, `it.ts`: nuova chiave `effects.sheetLevelInactive` (en: «Does nothing at this level: needs level {min}»; it: «A questo livello non fa nulla: serve il livello {min}»).
- Test: `src/utils/effectPickerSheetLevel.test.ts` (4 test verdi).

## Prove
- Talento a L8, scheda L10 → livello 10, attivo, uguale all'`itemLevel` di `instantiateEffect` dopo l'attivazione.
- Talento a L8, scheda L6 → inattivo, `minLevel` 8.
- Fresh Produce (livello 1) con Cinetista L3 → 3.
- Spike Skin con Cinetista L3 → inattivo (minLevel 8).

## Scostamento dal brief
Il brief chiedeva «Spike Skin con Cinetista L3 → 3», ma Spike Skin è un effetto di livello 8 (`def.level` 8, il test (b) di `impulseEffectsL3` lo dice già): a L3 non funziona. Il caso «L3 → 3» l'ho provato con Fresh Produce (livello 1) e ho aggiunto Spike Skin L3 come inattivo.

## Non verificato
Aspetto grafico dell'avviso nel browser (nessun controllo visivo; solo testo in una riga già esistente, nessun CSS toccato). Area (`--allow`) saltata.

Lezione nuova: nessuna.
