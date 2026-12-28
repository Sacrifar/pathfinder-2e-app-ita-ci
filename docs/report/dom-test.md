# Strumento «DOM reale nei test» (happy-dom per singolo file)

## Esito
Fatto. Branch `lavoro/dom-test` (da `lavoro/seguiti-fase8`), un commit. Nessuna modifica al codice dell'app né a `vitest.config.ts`.

## File e comportamento
- `package.json` / `package-lock.json`: devDependency `happy-dom` **21.0.4** (versione esatta; pubblicata il 2026-10-20, oltre 2 settimane prima di oggi, ultima disponibile al momento).
- `src/components/common/GameDataGate.dom.test.tsx` (nuovo, 6 test): primo rigo `// @vitest-environment happy-dom`; montaggio con `createRoot` + `act`; `afterEach` smonta la root, rimuove il container e svuota `document.body`.
  - B571: il velo overlay ha il focus dopo il montaggio (`document.activeElement`), è `role=dialog`, `aria-modal`, `aria-busy`, `data-focus-transient`; Esc chiama `onClose` una volta (altri tasti no); senza `onClose` Esc non fa nulla e non c'è «Chiudi».
  - B576: pulsante → velo → dati pronti → modale (`.modal-overlay` con `.modal-close`) → Esc → dopo 60 ms il focus è tornato al pulsante (usa il vero `useEscapeToClose` in un harness).
  - B575: `ErrorBoundary` con un figlio che lancia → `role=alert` con «Ricarica», il click chiama `onReload`; senza errori rende i figli.
- `docs/lezioni/test-tipi-lint.md`: una riga su come scrivere un test DOM (pragma, act, pulizia).
- Ambiente per file con `isolate: false`: funziona, **nessun problema**. Il pragma cambia l'ambiente solo di quel file (gli altri 775 restano in node); nessun cambio a `vitest.config.ts`, nessun bisogno di spostare il file in `test:isolated`. La suite completa è verde con il file dentro.
- Prova di sensibilità: tolto temporaneamente `data-focus-transient` da `GameDataGate.tsx` → il test B576 diventa rosso (il focus finisce su `<body>`) e il test B571 sugli attributi pure; codice ripristinato (diff vuoto su `GameDataGate.tsx`).

## Comandi eseguiti (con risultato)
- `npm install --save-dev --save-exact happy-dom@21.0.4`: ok.
- `npx vitest run src/components/common/GameDataGate.dom.test.tsx`: 6/6 verdi.
- `npm run test:all` (generate + suite principale + isolati): 776 file passati (main), 10 passati (isolati), exit 0.
- `npx tsc -b`: 0 errori.
- `npx eslint src/components/common/GameDataGate.dom.test.tsx`: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-fase8 --allow "package.json,package-lock.json,src/components/common/GameDataGate.dom.test.tsx,docs/lezioni/test-tipi-lint.md,docs/report/dom-test.md"`: vedi messaggio finale al coordinatore.

## Non verificato
- `npm run test:shuffle` (singleFork con file mescolati): non lanciato; con singleFork il `document` di happy-dom resta nel worker per i file successivi (per questo la pulizia in `afterEach` svuota il body), ma non provato con 3 seed.
- Nessun browser/QA (non previsto).
- Il rapporto `npm audit` segnala vulnerabilità preesistenti, non toccate.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — test DOM con pragma `// @vitest-environment happy-dom`, `createRoot` + `act`, pulizia in `afterEach`.
- Candidato hook: `npx tsc -b; npx eslint <file> 2>&1` in un solo comando Bash → l'hook B4 legge `2>&1` come percorso mancante: eslint va lanciato da solo, senza redirezioni.
- Candidato strumento: i test «mini-harness» che sostituiscono `useState`/`useEffect` (`GameDataGate.test.tsx` e simili, vedi «Niente jsdom» nei loro commenti) → migrare i più fragili a `*.dom.test.tsx` quando si toccano; un grep per `vi.mock('react'` elenca i candidati.
