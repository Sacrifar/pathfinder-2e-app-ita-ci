# Ottimizzazione: stato

L'analisi originale (2026-10-23, ondate 1-6 con misure di bundle e render) è stata sostituita da [report/analisi-migliorie-2026-11-20.md](report/analisi-migliorie-2026-11-20.md), che ha l'elenco aggiornato e le priorità. Il testo precedente resta nella cronologia di git.

Già fatto, da non rifare:
- F1 dati di gioco fuori dal grafo statico (blob caricato a richiesta da `src/data/gameDataLoader.ts`, fase 8); dataset snellito dal plugin `vite-plugins/pf2e-json-slim.ts`.
- F2 traduzioni italiane in `import()` dinamico (`loadContentTranslations`).
- F3 dice-box 3D caricato al primo tiro.
- F5 dati di classe: valutato, nessun guadagno oltre quanto sopra.
- F6, F7 cartelle non-codice spostate in `reference/`; minify con esbuild.
- R1, R5 dizionari UI in `src/i18n/en.ts` e `it.ts`; `CharacterSheetPage`, `DesktopCharacterLayout`, `SpellsPanel`, `characterRecalculator` e `featChoices` spezzati in moduli.
- R2, R3, R6 persistenza con debounce in `characterStorage.ts`; indici per id di talenti e incantesimi.
- Lint: la gran parte di `no-explicit-any` e `no-unused-vars` è ripulita (2026-10-24); nei test e in `src/audit` le due regole sono spente in `eslint.config.js`. Restano 62 avvisi (2026-11-20): 45 `react-refresh/only-export-components`, 5 `exhaustive-deps`, 12 tra `any` e variabili inutilizzate nel codice dell'app; `npm run lint` ha `--max-warnings 62` perché non salgano.

Aperto (trovato durante la pulizia lint, non nel registro bug): `PetsPanel` passa `pet` a `calculateFamiliarStats`/`calculateCompanionStats`/`calculateEidolonStats` di `petStats.ts`, che leggono `pet.specificData`, mentre `Pet` ha `data` (il cast `as any` nascondeva la differenza).

Scartato: F1-b (descrizioni separate e lazy, decisione dell'utente 2026-10-24); `json.stringify` di Vite; `Intl.Collator` nei sort del loader (più lento di `localeCompare`).
