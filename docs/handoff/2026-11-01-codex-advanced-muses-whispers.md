## 2026-11-01 (delega Codex: Advanced Muse's Whispers)

- **Obiettivo**: lo slot figlio di Advanced Muse's Whispers apre la scelta di un feat bard di livello ≤ floor(livello/2); l'importazione Pathbuilder abbina i figli alla scelta.
- **Responsabile**: Codex (`gpt-6.1-sol`, high) con prompt in scratchpad; coordinatore per la revisione.
- **File assegnati**: `src/data/featSupplementRules.ts`, `src/utils/featChoiceParsing.ts`, `src/utils/featChoiceParsing.test.ts`, `src/utils/featChoiceOptions.ts`, `src/utils/pathbuilderImport.ts`, `src/utils/pathbuilderImport.test.ts`.
- **Modifiche non committate presenti (di chi)**: `src/components/desktop/levelSections.ts`, `src/utils/recalcMovementSenses.ts`, `src/utils/recalcMovementSenses.test.ts` (cambio lingue, coordinatore, turno precedente; non toccare).
- **Stato**: Codex ha finito l'implementazione (exit 0). Test dei tre file coinvolti 274/274 verdi (parser 39, importatore 235). ESLint sui sei file: 0 errori, 2 warning preesistenti. `tsc -b` NON verificato: Codex riporta TS6053 per EPERM su `src/hooks/useLanguage.tsx`. Diff non ancora revisionato dal coordinatore.
- **Baseline**: `featChoiceParsing.test.ts` 35/35 verdi e `pathbuilderImport.test.ts` 233/233 verdi prima della modifica; tsc ok prima della modifica.
- **Prossimo passo**: rivedere il diff (`featSupplementRules.ts`, `featChoiceParsing.ts`, `featChoiceOptions.ts`, `pathbuilderImport.ts` e i test), risolvere l'EPERM su `useLanguage.tsx` e rilanciare `tsc -b`, poi suite completa, lint, browser. Nessun commit.

