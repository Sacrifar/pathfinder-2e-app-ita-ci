# Integrazione delle estensioni degli audit (#352-#357)

Branch `claude/integrazione-estensioni`, partito da `origin/lavoro/migliorie-6` (`8c63c62ff`). Brief del coordinatore: unire le sei PR, già a zero rilievi, in un branch solo. **Nessun codice dell'app è cambiato dall'integrazione.**

## Unioni

Una alla volta con `git merge --no-ff`, in quest'ordine. I sei hash, letti con `git ls-remote` prima di cominciare, coincidevano con quelli del brief, e tutte le sei punte risultano antenate del risultato.

| PR | Branch | Hash unito | Commit di unione | Conflitti |
|---|---|---|---|---|
| #352 | `claude/audit-k9-estensione` | `63a000886` | `8396e1c3a` | nessuno |
| #353 | `claude/audit-tabelle-ricalcolo` | `55576d9a3` | `63b8183b6` | nessuno |
| #354 | `claude/audit-scelte-talenti` | `50a49d1d8` | `50460dffa` | `fonti.mjs`, test dell'esportazione |
| #355 | `claude/audit-k14-estensione` | `32867fb2e` | `0b57b9b8a` | nessuno |
| #356 | `claude/audit-testo-estensione` | `7ac6b1066` | `34884ebdb` | test dell'esportazione |
| #357 | `claude/obsidian-collegamenti` | `47e040afe` | `c0e9fa1df` | `esporta.mjs` |

**Come sono risolti.** Erano aggiunte parallele nello stesso punto: sono rimaste tutte.
- **#354, `fonti.mjs`:** le due funzioni (`tables` di #353, `talentChoices` di #354) e le due voci del registro. Nella tabella delle zone il merge automatico aveva lasciato la chiave `talenti` **tre volte**, con lo stesso valore: ne resta una. Nessuna zona persa.
- **#354 e #356, test dell'esportazione:** tutti gli import e i blocchi di test (K9 di #352; testo in inglese e tipi di danno di #356).
- **#357, `esporta.mjs`:** una riga sola. #352 vi aveva messo il link alla PR del singolo difetto, #357 la zona e i collegamenti: la riga unita tiene entrambe le cose.

Dopo ogni risoluzione ho controllato, file per file, che ogni riga aggiunta da uno dei due lati ci fosse ancora: mancano solo le due versioni della riga fusa in `esporta.mjs`. `GUARDIE_AUDIT` ha 12 file senza ripetizioni.

## Correzioni dopo le unioni (commit a parte)

1. **Doppione «riquadro-pf-gm»** (`e183ba03e`): ora comprende la voce del percorso `gm-scorrimento` di #355, collegata nei due sensi con quella del percorso `gm`. La riga C23 del confronto resta nel gruppo, con l'etichetta che la presenta come la nota di prima del percorso nuovo. Test **rosso prima** dell'aggiunta.
2. **«off-guard» sotto le maiuscole del CSS non è un difetto** (`eef9c3be6`, revisione di #356): a schermo si legge «Off-Guard», come l'etichetta dell'app. Due cose da controllare nel diff:
   - cambiare solo `eTrattoGrezzo` non bastava: la regola generale degli slug avrebbe segnalato lo stesso testo come «slug». La decisione sta in una funzione sola, `scanSchermoEn`, provata dal test statico;
   - **le cifre restano un difetto**, anche quando le due letture coincidono (`additive1`): la revisione parlava solo di «off-guard».

   Il test nuovo era rosso prima solo perché la funzione non c'era. **Prova al contrario:** rimesso il vecchio criterio («trattino o cifra»), 1 rosso su 65. Sui dati di oggi nessuno slug assolto compare nel campione (`colTrattinoComeLEtichetta` vuoto), quindi i numeri dell'audit non cambiano.

   Accanto a `.badge.trait` c'è il commento sul limite: dentro un contenitore che dà `text-transform: none` a `.badge`, il distintivo si leggerebbe in minuscolo e lo scanner lo crederebbe in maiuscolo; il test dell'elenco non lo vede. Oggi i `badge trait` stanno solo nelle finestre di stirpi, eredità e incantesimi di eredità.
3. **Guardia degli elenchi** (`b3656f1b1`): dopo le unioni il suo test era rosso. Usava `src/audit/k9Ext.known.ts` come elenco **finto**, e con #352 quel file esiste ed è registrato, quindi giustamente non veniva segnalato. Ora il finto è `finto.known.ts`. Sul repo la guardia è verde: nessun elenco non registrato, nessuna esclusione senza file.

## KNOWN

**Nessun elenco noto e nessuna base è cambiato per l'unione.** Ho confrontato con git tutti i `*.known.ts`, `testoIt.eccezioni.ts`, i `*-noti.json`, le basi e i due JSON del glossario: quelli toccati da un branch sono identici a quelli del loro branch, gli altri sono identici alla base. Nessun file del repo è stato riscritto dalle corse.

## Verifiche

Una alla volta, a PC libero. Nei gruppi `maxForks=2`.

| Corsa | File | Esito | Tempo |
|---|---|---|---|
| Normale: K9 ed estensione | 9 | 70 passati | 121 s |
| Normale: tabelle, scelte dei talenti, inventario, esportazione, guardia degli elenchi | 8 | 131 passati, 1 saltato | 113 s |
| Normale: `testoIt`, `testoItLib`, `testoItEn`, tipi di danno | 4 | 96 passati, 4 saltati | 144 s |
| `AUDIT_FULL=1`: K9 ed estensione | 9 | 70 passati | 315 s |
| `AUDIT_FULL=1`: tabelle, scelte, inventario, esportazione, guardia | 8 | 132 passati | 243 s |
| `AUDIT_FULL=1`: testo e tipi di danno | 4 | 99 passati, 1 saltato | 835 s |
| **Un solo worker** (`singleFork`, normale): K9, K10, `testoIt`, `testoItLib`, `testoItEn` | 13 | 162 passati, 4 saltati | 443 s |

- **`test:guardie`:** verde in 193 s (principale 63 file, 3.696 passati e 11 saltati; audit 12 file, 159 passati; isolati 2). **La prima corsa è finita rossa senza test rossi:** nella corsa di audit il processo è uscito con il codice 3221225477 (violazione di accesso di Windows) dopo 11 file verdi, mentre mancava `testoItLib`. Ripetuto il comando intero, il crash non si è ripresentato e `testoItLib` è passato (65 su 65); era passato anche nelle corse precedenti. Causa non trovata. Lezione aggiunta in `docs/lezioni/test-tipi-lint.md`.
- **Esportazione** in una cartella temporanea: 612 file, **0 avvisi**; 611 note con frontmatter valido, 3.140 link tutti risolti, 0 YAML e 0 tabelle rotte. 14 note di audit, 422 di difetto, 15 zone, 157 bug (127 chiusi, 1 chiuso in parte, 27 «vedi Fix», 1 aperto, 1 non riprodotto).
- **Tipi dei quattro file di test toccati** (`tsc -b` non copre `src/audit`): nessun errore in quei file. Il comando con i file elencati a mano dà errori altrove: quelli nel codice dell'app il `tsc -b` del progetto non li dà; due stanno in `src/audit` e vengono da prima (`testoItLib.ts`, import di `lingua-regole.mjs` senza file di tipi, già nella base; `testoItHarness.ts`, identico a quello di #356).
- **`check:delegato`** (63 file, base senza commit mancanti): VERDE, `tsc -b` 0 errori. **Lint completo:** 0 errori, 62 avvisi (il tetto). Lanciati sul commit del report; dopo è cambiata solo questa riga.

## Non fatto

- `qa:lingua-layout` e `qa:flussi`: li lancia il coordinatore.
- Suite completa, `audit:effects` intero e build: non lanciati.
- Il **vault vero non è stato toccato**: dopo l'unione in `lavoro/migliorie-6` va rigenerato da lì.
- Non ho cercato doppioni nuovi tra i difetti dei sei audit: il gruppo allargato è quello chiesto.
- Niente è stato guardato nell'app Obsidian. L'advisor non è stato usato.

## Da ricontrollare nel browser

Niente: l'integrazione non tocca il codice dell'app.
