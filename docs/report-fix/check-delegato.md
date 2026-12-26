# check:delegato — report

## Sintassi finale

```bash
npm run check:delegato -- --allow "<glob>,<glob>" [--shared] [--base <ref>] [--no-tsc]
```

- `--allow`: glob dei file che il delegato può toccare (`**` qualsiasi profondità, `*` dentro un segmento, `dir/` = tutto sotto). Senza: controllo area saltato (lo dice).
- `--shared`: worktree condiviso: i file fuori area sono solo avviso; residui ed eslint si applicano ai soli file dell'area.
- `--base <ref>`: file cambiati rispetto a `<ref>` (`git diff <ref>...` + non tracciati) invece che a `HEAD`.
- `--no-tsc`: salta `tsc -b` (lo dichiara nell'esito).
- Exit 0 = verde, 1 = rosso.

Controlli: area; residui (`it/describe/test.skip`, `.only`, `debugger`, `console.log` aggiunto in file non di test, file nuovi `zz*`/probe/tmp/scratch); parità chiavi `en.ts`/`it.ts` (solo differenze e duplicati); nessun file sotto `src/data/pf2e/`; `tsc -b`; `eslint` sui soli `.ts/.tsx` cambiati ed esistenti (output troncato a 30 righe).

Controlli di aspetto (da `docs/CSS-MAPPA.md` sez. 4, nn. 1, 2, 3, 8), sulle sole righe aggiunte (`git diff -U0`; file non tracciati: tutte le righe):
- `!important` nuovo in un `.css`: **errore**.
- `style={{` nuovo in un `.tsx`: avviso.
- selettore dei browser incantesimi/equipaggiamento in `mobile-character-sheet.css`, o `.mobile-*` in `mobile-item-browsers.css`: avviso.
- `@media` con breakpoint diverso da 767/768: avviso.
- Promemoria `NOTA aspetto toccato: controlla a 1440 e 375 px` se cambia un `.css` o un `.tsx` con `className` aggiunti.
Test in `delegateCheck.test.ts` (14 verdi in tutto). Esempio di output con un `.css` toccato: `NOTA aspetto toccato (1 file): controlla a 1440 e 375 px (docs/CSS-MAPPA.md)`.

## Esempio verde (worktree condiviso, 2026-11-12)

```
check:delegato — 27 file cambiati (worktree condiviso)
OK   residui: nessun .skip/.only/debugger/console.log/file sonda
OK   chiavi i18n: en.ts e it.ts allineati
OK   dati: src/data/pf2e/ intatto
OK   tsc -b: 0 errori
OK   eslint: 0 problemi su 1 file
AVV  area: 22 file fuori area (avviso, --shared: possono essere di altri):
ESITO: VERDE
```

## Esempio rosso (senza --shared)

```
check:delegato — 27 file cambiati
OK   residui: ...
NOTA tsc: SALTATO (--no-tsc)
KO   area: 24 file fuori da --allow:
KO     docs/DELEGA.md
KO     ...
ESITO: ROSSO (1 controlli falliti)
```

## File

- `scripts/check-delegato.mjs` (CLI), `scripts/check-delegato-lib.mjs` (logica pura) + `scripts/check-delegato-lib.d.mts` (tipi per il test), `package.json` (riga `check:delegato`).
- Test: `src/utils/delegateCheck.test.ts` (9 verdi). Vitest raccoglie solo `src/**`, quindi il test sta lì e importa la lib da `scripts/`.

## Note / limiti

- Parsing dei residui ancorato a inizio riga (evita falsi positivi su stringhe/regex); `console.log` solo sulle righe aggiunte (diff vs HEAD/base) o in file nuovi.
- Le chiavi i18n sono lette con regex da `'chiave':` a inizio riga: chiavi su più righe o calcolate non vengono viste (il test `i18nParity.test.ts` resta il controllo di riferimento, anche sui segnaposto).
- `.mjs` in `scripts/` non passano da eslint (comportamento esistente della config). Rosso in file altrui: segnalare, non correggere.
- Non verificato: `--base` (non provato su un worktree dedicato).
- Da ricontrollare nel browser: niente.
