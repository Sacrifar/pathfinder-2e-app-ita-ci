# CR9: CI rossa, test che dipendono dall'ordine (LevelSidebar.test.tsx)

Branch: `claude/focused-lovelace-d0cb5f` (worktree dedicato, base `lavoro/correzioni-rapide`).

## Causa (verificata)

Il sospetto del brief (CR5 / `NecromancerModal.test.tsx` che sporca la cache) era sbagliato: nel log della CI `LevelSidebar.test.tsx` gira alle 00:34:26, `NecromancerModal.test.tsx` finisce alle 00:34:57, quindi il Necromante non c'entra con quel rosso.

Causa vera: `LevelSidebar.test.tsx` usava `vi.mock('../../hooks/useLanguage', ...)` con il solo `useLanguage`. Con `isolate: false` il registro dei moduli è condiviso dentro un worker: un modulo già caricato da un file precedente (qui `DetailModal`, usato da `LevelSidebar`; stack CI: `DetailModal.tsx:28` → `useLanguage.tsx:56`) è in cache col `useLanguage` reale legato dal suo import, e il `vi.mock` del file successivo non lo raggiunge. Risultato: `useLanguage must be used within a LanguageProvider`, ma solo se nello stesso worker un file precedente ha già caricato `DetailModal`/`Icon`/`RichDescription`. In locale (da solo, o in un altro ordine) passa; su Linux l'ordine di esecuzione era diverso.

Lo stesso difetto è latente in `NecromancerModal.test.tsx` (aggiunto da CR5): con una sonda che importa prima `DetailModal` e poi il modale, 4 test su 4 cadevano (seed 3), pur non essendo rossi in CI per fortuna d'ordine.

## Riproduzione

File sonda temporaneo (poi cancellato) che importa `DetailModal` e il test originale (copia da `git show HEAD:`), eseguiti nello stesso worker:

```
npx vitest run <sonda> <test> --pool=forks --poolOptions.forks.singleFork --sequence.shuffle.files --sequence.seed=N
```

- Test originale di LevelSidebar: 7 test falliti su 9 con i seed 1, 3, 4, 5, 6 (stessi 7 della CI: «plan sub-choices as a dropdown in the row»).
- NecromancerModal originale: 4 su 4 falliti col seed 3.

## Correzione (solo test, nessuna aspettativa rilassata)

Stessa ricetta già usata da `LanguagePickerModal.test.tsx` e altri: provider reale `LanguageProvider` + `localStorage` stubbato (`vi.stubGlobal` in `beforeEach`, `unstubAllGlobals` in `afterEach`), invece di mockare l'hook.

- `src/components/desktop/LevelSidebar.test.tsx`: render dentro `<LanguageProvider>`, tolto il `vi.mock`.
- `src/components/desktop/NecromancerModal.test.tsx`: idem, lingua da `ui.language` via `localStorage`. Il vecchio mock faceva rispondere `MISSING:<chiave>` alle chiavi assenti; il `t` reale restituisce la chiave, quindi il controllo `not.toContain('MISSING:')` è diventato `not.toMatch(/\b(?:necromancer|situational\.situation)\.[\w.-]+/)` (una traduzione mancante compare come chiave grezza di quei due prefissi, gli unici usati dal modale; `ui.*` non è coperto).

## Aggiornamento dopo i merge di CR7/CR8/CR10 (richiesta di Coord-A)

Dopo `git merge lavoro/correzioni-rapide` sono entrati altri due test con lo stesso `vi.mock` di `useLanguage` e li ho convertiti allo stesso modo:

- `src/components/desktop/PlanChoiceSummary.test.tsx` (CR8): provider reale. Cambio di requisito deciso da Coord-A con CR10: `summaryPromptLabel` toglie «:»/«.» finali dal titolo, quindi i 2 test en/it non confrontano più con `t('companion.chooseType')` (che termina con «:») ma con la stessa stringa senza punteggiatura finale. La regex dell'etichetta è `/<strong>([^<]*?): <\/strong>/` (non avida: i due punti ammessi sono solo quello finale) più `expect(label).not.toMatch(/[:.]\s*$/)`, così un «::» che ricompare fa fallire il test. Il vecchio controllo `MISSING:` è un regex sulle chiavi `companion.choose*`.
- `src/components/desktop/InventorInvestigatorModals.test.tsx` (CR8): provider reale, controllo `MISSING:` sostituito dal regex `/\b(?:inv[A-Z]\w*|lightMortar|inventor|investigator)\.[\w.-]+/` (i prefissi di chiave usati dai due modali).
- `NecromancerModal.test.tsx`: il test aggiunto da CR8 («points to the plan once…») usava `renderToStaticMarkup` senza provider e `en`/`italian`; ora usa `render` col provider e gli import sono ripristinati.

Sonda + i cinque file insieme (`--sequence.shuffle.files`, seed 1-5): tutti verdi (25 test).

## Prove

- Sei seed di ordinamento (sonda + Necromante + LevelSidebar nello stesso worker): tutti verdi (14 test).
- `npx tsc -b` pulito; `npx eslint` sui due file pulito.
- Suite completa: vedi sotto.

## Non verificato / seguiti

- Altri ~20 test `*.test.tsx` usano ancora `vi.mock('../../hooks/useLanguage')` (elenco: `grep -rl "hooks/useLanguage'" src --include=*.test.tsx`). Sono fragili allo stesso modo; la CI ne ha tradito uno solo perché dipende dall'ordine dei file nel worker. Non toccati (fuori dal brief): candidati a un lotto di conversione al provider reale, o a un controllo che segnali il pattern.
- Nessun intervento su `vitest.config.ts` né su codice di produzione.

## Da ricontrollare nel browser

Nulla: solo test.
