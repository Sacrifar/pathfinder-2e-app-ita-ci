# M5-1: verifica del lavoro «memoria test» (e638d1ef0 + 2643a14c1)

Branch: `lavoro/m5-1-verifica` = `lavoro/m5-memoria` (cba7cefe2) + merge di `claude/k16-grantitem-ui` (9c7f45c9a; fast-forward-like, nessun conflitto, solo i due commit M5-1 sopra 11d36dcf0). Nessun file di codice modificato da questa sessione: solo questo report.

## Esito
**Il lavoro M5-1 è verificato: tutto verde, con un'unica fragilità d'ordine latente, già presente e non causata da M5-1** (vedi «Rossi»).

## Comandi (worktree nuovo, `npm install` ok, dati rigenerati da `pretest`)
| Comando | Esito | Durata |
|---|---|---|
| `npx tsc -b` | 0 errori | 36 s |
| `npm run lint` | 0 errori, 148 warning (tutti preesistenti; es. `customPack.test.ts` `mergeCustomPackSubset` inutilizzato, file non toccato da M5-1) | 28 s |
| `npm test -- --run` (suite principale) | 757 file, 10799 test passati, 4 skipped | 114 s vitest (2 m 21 s con generate dati) |
| `npm run test:isolated` giro 1 | 15 file / 138 test verdi | 51 s (53 s) |
| `npm run test:isolated` giro 2 | 15 file / 138 test verdi | 52 s (54 s) |
| `npm run check:delegato -- --base lavoro/m5-memoria` | VERDE (area saltata: manca `--allow`) | 42 s |
| shuffle seme 1, singleFork, **heap 12 GB** | 757 file / 10799 test verdi | 352 s (5 m 56 s) |
| shuffle seme 42, singleFork, heap 12 GB | 757 file / 10799 test verdi | 390 s (6 m 34 s) |
| shuffle seme 1234, singleFork, heap 12 GB | 1 file rosso (6 test), 756 file verdi | 467 s (7 m 52 s) |

Tempi: suite principale ≈ 114 s, isolated ≈ 51 s (15 file, prima di M5-1 4 file ≈ 37 s).

### Nota sul singleFork a heap predefinito
Il primo tentativo del seme 1 con le opzioni del brief (`--poolOptions.forks.singleFork`, heap Node di default ~4 GB) NON è un esito della suite: il worker unico è morto per `JavaScript heap out of memory` a 327 s, dopo 678 file su 757 («Worker exited unexpectedly»; il comando risultava exit 0 per il `time` in subshell, ma 79 file non sono stati eseguiti). Con `isolate:false` e un solo processo il dataset e i moduli si accumulano per tutta la suite. Le tre corse della tabella sono quindi state fatte con `NODE_OPTIONS=--max-old-space-size=12288` (macchina da 32 GB, 18 GB liberi), suite principale COMPLETA (757 file), senza limitarla a un sottoinsieme.

## Rossi
Un solo rosso, seme 1234:

- **`src/components/desktop/PersistentDamageReminder.test.tsx`** (6 test: «Tira 1d6», «Applica ai PF», giocatore senza `onApplyDamage`, 3 test «prova semplice»). Sintomo: `useLanguage must be used within a LanguageProvider` (il `vi.mock('../../hooks/useLanguage')` del file non arriva, perché `PersistentDamageReminder` è già in cache nel worker).
- **Classificazione: ordine-dipendente, preesistente, NON causato da e638d1ef0.** Il file non è tra quelli toccati da M5-1; `GMSessionManager.memberActions.test.tsx` e `CombatantConditions.test.tsx` (i due che mettono il componente in cache, importando `SessionPanel` col vero `LanguageProvider`) non sono toccati né da M5-1 né dal merge (`git diff cba7cefe2 HEAD` vuoto sui tre file). Riproduzione minima, singleFork + shuffle dei soli due file: `GMSessionManager.memberActions` + `PersistentDamageReminder` falliscono con semi 1 e 2; `CombatantConditions` + `PersistentDamageReminder` idem, semi 1 e 2; il terzo caso (3 file, seme 3) passa perché l'ordine mette `PersistentDamageReminder` per primo. Nel run completo reale (isolate:false, ordine per dimensione/cache) la coppia non capita in quell'ordine, per questo la suite principale è verde. Stessa famiglia di fragilità descritta in `docs/report/m5-1-memoria-test.md` («import statico + `vi.mock` di `useLanguage`»).
- Non corretto (regola del brief: file non toccati). Rimedio possibile per un lotto successivo: in `PersistentDamageReminder.test.tsx` spia su `useLanguage` (`vi.spyOn`, ripristino in `afterAll`) al posto di `vi.mock`, oppure spostarlo in `test:isolated`.

Nessun altro rosso; nessuna asserzione riscritta; nessun file di test/config modificato.

## Non verificato
- Non ho una corsa di controllo di `lavoro/m5-memoria` con gli stessi tre semi: la classificazione «preesistente» si fonda sul fatto che i tre file implicati sono identici alla base e sulla riproduzione a coppie, non su un confronto diretto dello stesso seme (l'ordine con gli stessi semi sarebbe comunque diverso, perché M5-1 sposta 10 file fuori dalla suite principale).
- Un solo giro di ciascun seme; nessuna ripetizione per escludere flakiness.
- Il fatto che la suite principale non riesca a girare in singleFork con l'heap di default (OOM a ~678 file) è anche una misura di memoria utile a M5: non ho verificato se con la base `lavoro/m5-memoria` sia identico.
- QA nel browser: non pertinente.

## Segnalazioni
- Lezione nuova: docs/lezioni/test-tipi-lint.md — `npx vitest --run --poolOptions.forks.singleFork --sequence.shuffle.files --sequence.seed=N` sull'intera suite finisce in OOM (heap 4 GB) a ~678 file su 757 con «Worker exited unexpectedly» e il comando può uscire 0: premetti `NODE_OPTIONS=--max-old-space-size=12288` (≈6-8 min).
- Candidato strumento: script `scripts/shuffle-check.mjs` (o npm script `test:shuffle`) che lancia la suite principale in singleFork con heap alzato e 3 semi fissi, e fallisce se compare «Worker exited unexpectedly»/«heap out of memory» o un rosso; in alternativa, regola ESLint/test di guardia che segnali i `*.test.tsx` che fanno `vi.mock('…/useLanguage')` insieme a un import statico di un componente (sono 21), cioè la classe di fragilità che ricompare a ogni seme.
