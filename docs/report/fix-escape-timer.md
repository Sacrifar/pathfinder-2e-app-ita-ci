# Fix: timer di useEscapeToClose dopo lo smontaggio

## Esito

Branch `claude/fix-escape-timer` da `origin/lavoro/migliorie-6` (9231c24da). Corretta la causa dell'errore non gestito «ReferenceError: document is not defined» (`restoreFocusAfterClose`, chiamata da un `setTimeout` di `useEscapeToClose.ts`) che faceva uscire vitest con codice 1 pur con tutti i test verdi.

## Causa

I quattro `window.setTimeout` dell'hook (ripristino del focus 60 ms dopo Esc, 0 ms dopo la rimozione di un overlay, focus nel nuovo overlay) non venivano mai cancellati: se scadevano dopo lo smontaggio dell'hook e la chiusura dell'ambiente di test (happy-dom), la callback leggeva `document` che non esisteva più.

## Correzione (`src/hooks/useEscapeToClose.ts`)

- Un insieme `timers` e un helper `later(fn, ms)`: registra il timer, lo toglie quando scade e, se `document` non esiste più, non esegue la callback.
- Il cleanup dell'effetto fa `clearTimeout` di tutti i timer pendenti.
- I quattro `setTimeout` passano da `later`. Ritardi e logica del focus invariati (B533/B576/B585/B609).

## Test visti rossi prima del fix

- `src/hooks/useEscapeToClose.timers.dom.test.tsx` (nuovo, timer finti): dopo Esc + smontaggio, e dopo rimozione dell'overlay + smontaggio, `vi.getTimerCount()` deve essere 0. Prima: 1 timer pendente (`expected 1 to be 0`) in entrambi; dopo: verde.

## Comandi eseguiti

- Test pertinenti (maxForks 2): `useEscapeToClose*`, `modalFocus.dom`, `GameDataGate*`, `BrowserFiltersToggle`, `BrowserTabOrder`, `keyboardControls`: 9 file, 102 test verdi, nessun errore non gestito.
- `tsc -b` pulito, eslint sui file toccati pulito.
- NON eseguiti: `test:guardie`, suite completa (la suite completa è dove l'errore compariva: da riverificare dal coordinatore: vitest deve uscire 0).

## Da ricontrollare nel browser

1. Aprire un selettore dal planner, premere Esc: il focus torna al pulsante che lo ha aperto (come prima). Stessa prova con modali impilati e con la «x».

## Checklist

1. Test rosso prima del fix: sì. 2. Stringhe en/it: n.a. 3-9: n.a. (nessuna UI, nessun CSS). 10. Il report dice quello che fa il codice: sì. 12. Advisor: nessuna consultazione.

## Decisioni richieste

- Nessuna.
