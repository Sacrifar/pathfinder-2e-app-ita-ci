# Integrazione degli otto audit

## Esito

Fatto. Branch `claude/integrazione-audit`, partito da `origin/lavoro/migliorie-6` (`e11beffcf`). Gli otto branch sono uniti, tutti gli audit nuovi e toccati sono verdi, **nessun `KNOWN` degli audit è stato cambiato per l'unione** e la base di K16 non è stata rigenerata. **Un solo rosso, nelle guardie**, dovuto a un file di #341 (sotto, «Il rosso delle guardie»). Il codice che l'app esegue non è cambiato.

## Il rosso delle guardie

Alla prima esecuzione di `test:guardie` sull'unione: **2 test rossi** in `src/utils/grantedFeatLevels.audit.test.ts` (principale: 2 falliti, 3.692 passati; audit e isolati verdi).

| Test | Messaggio |
|---|---|
| «ogni file di src che scrive `grantedBy:` è classificato in WRITER_FILES» | file nuovo: `audit/backgroundHeritageSuite.ts` |
| «ogni scrittura a mano di grantedBy è elencata in WRITER_FILES» | `audit/backgroundHeritageSuite.ts` non è elencato |

- **Causa:** non è l'unione. `backgroundHeritageSuite.ts` è identico a quello di #341 e la guardia è identica alla base: **#341 da sola è rossa**. La sua controprova «una regola che cambia solo `grantedBy`» (riga 167) scrive il campo. Fino a `237fd5f9d` il file non conteneva nessun `grantedBy` (compare con `017577ab0`, il commit delle proiezioni), e il report di #341 dice che `test:guardie` era stato eseguito per intero **prima** delle proiezioni.
- **Correzione (una riga, commit a parte):** voce `'audit/backgroundHeritageSuite.ts'` in `WRITER_FILES` con il motivo: non è codice dell'app; su una scheda di prova riscrive la chiave di un oggetto d'inventario (non di un talento) e non concede niente.
- Dopo la correzione le guardie sono tutte verdi.

## Merge

Con `git merge --no-ff`, in quest'ordine. Prima di ogni unione l'hash di `origin` è stato confrontato con quello del brief: tutti uguali.

| # | Branch | Hash | PR | Conflitti |
|---|---|---|---|---|
| 1 | `claude/audit-compagni` | `5f90c79dc` | #337 | nessuno |
| 2 | `claude/audit-k9-parita` | `8ae8ddfbe` | #338 | nessuno |
| 3 | `claude/audit-background-eredita` | `8974cb01e` | #341 | nessuno |
| 4 | `claude/audit-campi-regole` | `913fed411` | #343 | nessuno |
| 5 | `claude/audit-k16-occorrenze` | `482a0e6d4` | #342 | `src/audit/ruleCoverage.ts` |
| 6 | `claude/audit-testo-it` | `e6b02d29d` | #340 | nessuno (`docs/lezioni/test-tipi-lint.md` si è unito da solo) |
| 7 | `claude/audit-p4-layout` | `aec523e5f` | #344 | nessuno |
| 8 | `claude/inventario-copertura` | `5059503c4` | #339 | nessuno |

- **`ruleCoverage.ts`:** resta `isPartiallyReadRule(o, withStrike)` di #343, tolto `readFromAncestryFeatures` di #342. Dopo la risoluzione il file è **identico** a quello di #343.
- **Guardie, glossari e lezioni:** i conflitti attesi non ci sono stati, perché `test-guardie.mjs` e i due file del glossario li tocca solo #340. Per questi file, per `package.json` e per il file di lezioni toccato da due branch ho controllato che ogni riga aggiunta da ogni branch sia nell'unione: nessuna manca.
- **App:** fuori da `src/audit`, `docs` e `scripts` cambiano solo `src/i18n/glossario-vietati.json`, `src/i18n/glossario-whitelist.json`, `src/i18n/regoleTestoIt.ts` (importato solo da test e audit), due test di `src/i18n`, `src/utils/grantedFeatLevels.audit.test.ts` (la riga della sezione precedente) e `package.json` (lo script `qa:lingua-layout` di #344).
- **Base:** durante il lavoro `lavoro/migliorie-6` è avanzata di un commit (`19eeebc27`, solo `docs/HANDOFF.md`); non è unito in questo branch e una prova con `git merge-tree` non dà conflitti.
- **Come unire la PR:** con un **merge commit**, non con squash, altrimenti le otto PR non risultano unite.

## Unificazione di `visibleSheet` (commit a parte)

- `VISIBLE_FIELDS` e `SHOWN_OF` stanno solo in `src/audit/visibleSheet.ts`; `backgroundHeritageLib.ts` li importa. Tolte di là le due definizioni, le funzioni delle voci d'inventario e degli incantesimi e due import rimasti orfani. Le motivazioni che erano scritte solo in #341 sono passate in `visibleSheet.ts`.
- Tolto il «DA UNIFICARE» (anche dal report di K16).
- **Una differenza di forma per #341:** le voci d'inventario e gli incantesimi proiettati passano da elenchi a oggetti con i nomi. Un elenco scrive `null` dove un oggetto omette il campo: era l'unico modo in cui un esito di #341 poteva cambiare. Non è cambiato: il giro **completo** di background ed eredità è verde con gli stessi `KNOWN` (7/7, 374 s), e così la modalità normale.
- **Resta doppio**, di proposito (scritto in testa a `visibleSheet.ts`): la normalizzazione (`stableJson` di #341 toglie anche i campi che ripetono le scelte), la `visibleSheet` a stringa di #341, `diffPaths` (là sulla scheda intera e a tre livelli) e `languageSlots`.
- K16: modalità normale e stabilità verdi con gli stessi `KNOWN_CASES` e `KNOWN_SPLIT`.

## Base di K16: non rigenerata

Il brief chiedeva di rigenerarla solo se cambiava la classificazione delle ancestry-features. Non cambia: K16 non importa `ruleCoverage.ts`, e la modalità normale, che prova **tutte** le 69 regole di stirpe e confronta ogni esito con la base, è verde. **Nessuna riga cambiata.**

Per `ruleCoverage` le due forme in conflitto differivano in un punto: #343 conta letta un'etichetta `other-tags` solo se la stessa voce ha una `Strike`. Nei dati di oggi le tre etichette di stirpe (Anadi, Lizardfolk, Sarangay) sono tutte in una voce con una `Strike`.

## Audit rilanciati

Uno alla volta, con 2 fork, ognuno partito solo a PC libero.

| Audit | File | Esito | Durata |
|---|---|---|---|
| ruleCoverage | 1 | 22/22 | 16 s |
| ruleFields | 2 | 78/78 | 24 s |
| compagni | 2 | 23/23 | 62 s |
| K9 | 6 | 43/43 | 92 s |
| background ed eredità, normale | 2 | 7/7 | 131 s |
| K16 per occorrenza e stabilità | 2 | 8/8 | 130 s |
| testo italiano, normale | 2 | 64 passati, 3 saltati | 145 s |
| test di `src/i18n` cambiati da #340 (suite principale) | 2 | 14/14 | 20 s |
| background ed eredità, **completo** (`AUDIT_FULL=1`) | 2 | 7/7 | 374 s |
| testo italiano, **completo** (`AUDIT_FULL=1`) | 1 | 12 passati, 1 saltato (vale solo in scrittura) | 821 s |
| inventarioCopertura (dopo la rigenerazione) | 1 | 2/2 | 16 s |

Il testo italiano completo, che legge i glossari uniti, non ha trovato né termini nuovi né conteggi diversi. **Nessun rosso tra gli audit, quindi nessun `KNOWN` da allineare.**

## Inventario rigenerato

`scripts/audit/inventario-copertura.mjs` ora importa `CATALOGO` di `scripts/qa/lingua-layout-schermate.mjs` e conta i componenti di `copre` per le due colonne «QA lingua» e «layout» (`qa:lingua-layout` controlla entrambe). L'ho importato invece di cercarlo con un'espressione regolare perché in molte voci `copre` è un argomento senza nome; il modulo definisce solo elenchi. Lo script rigenera un file identico se rilanciato.

| Schermate | Totale | con test in italiano | solo QA lingua (prima → ora) | niente sull'italiano | nel QA di layout | senza alcun controllo di layout |
|---|---|---|---|---|---|---|
| giocatore | 139 | 64 | 4 → 65 | 71 → 10 | 39 → 128 | 99 → **11** |
| GM | 17 | 9 | 0 → 8 | 8 → 0 | 0 → **17** | 17 → **0** |

Il GM non risulta più 0/17. Gli 11 del giocatore rimasti coincidono con il conto del report di #344 (9 componenti non montati e 2 non coperti). `copre` è scritto a mano: dice quali componenti la schermata dovrebbe montare; la prova automatica verifica solo che la schermata si apra.

Sono cambiate anche la classifica delle zone (rischio più basso dove calano le righe scoperte; il lato GM va all'ultimo posto con rischio 0) e alcune colonne della tabella dei dati, perché i test nuovi percorrono categorie prima senza controllo (per esempio `battleForms`, ora coperta da un audit).

### Cosa l'inventario NON accredita (non ho riscritto il modello)

Il modello riconosce un audit solo se percorre una categoria di dati, se nomina un tipo di regola, o se è nell'elenco dei controlli scritto a mano.

- **Mai nominati nel file rigenerato:** `compagni`, `compagniCarte`, `testoIt`, `backgroundHeritage`, `k9Strikes`, `k9Stats`, `k9Spells`, `k9Impulses` (di K9 compare solo `k9Shield`, 2 volte).
- **K16 per occorrenza non conta come verifica per occorrenza:** compare 4 volte tra gli audit delle categorie di dati, ma la tabella delle regole dice ancora «nessuna» o «solo il tipo». Per esempio le 252 regole delle forme di battaglia risultano senza verifica (16 coppie su 16 nella zona «Compagni e forme»), e i privilegi di classe 30 coppie su 30 (2.277 occorrenze), anche se K16 le prova una per una.
- Di conseguenza il rischio delle zone «Compagni e forme», «Privilegi di classe», «Background, eredità, stirpi» e «Testo italiano» è **sovrastimato**. Per correggerlo serve aggiungere gli otto audit all'elenco dei controlli e un modo di leggere gli esiti per occorrenza: è una scelta sul modello, la lascio al coordinatore.

## Trovato per strada (non corretto)

- Controllando i tipi di `src/audit` con una configurazione temporanea (il `tsconfig.json` lo esclude) risultano **5 errori in file identici ai branch di origine**, quindi precedenti all'unione: `backgroundHeritageChecks.ts:519`, `compagniAnimaliLib.ts:134`, `compagniEidolonLib.ts:199`, `testoItHarness.ts:303`, `testoItLib.ts:11` (manca la dichiarazione di tipo di `scripts/qa/lingua-regole.mjs`). `backgroundHeritageChecks.ts:519` importa la libreria che ho toccato, ma il suo errore riguarda il tipo del personaggio (`Character`) in quella riga, non i simboli spostati. I test li eseguono senza controllare i tipi. La stessa configurazione dava altri 11 errori in file dell'app: con `tsc -b` non ci sono (`check:delegato`, 0 errori), quindi venivano dalla configurazione temporanea.
- `docs/report/audit-p4-layout.md` propone di far leggere `copre` all'inventario: fatto qui.

## Comandi eseguiti

| Comando | Esito |
|---|---|
| ESLint su `src/audit` e `src/i18n` | 0 errori |
| `tsc` su file degli audit con configurazione temporanea, poi cancellata | vedi «Trovato per strada» |
| gli audit della tabella sopra | tutti verdi |
| `node scripts/audit/inventario-copertura.mjs` | rigenerato, stabile |
| `npm run test:guardie` | prima volta: 2 rossi (sopra); dopo la correzione **tutto verde in 187 s** (principale 63 file, 3.694 passati e 11 saltati; audit 10 file, 132; isolati 1 file, 2) |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/**,src/i18n/**,src/utils/grantedFeatLevels.audit.test.ts,scripts/**,docs/**,package.json"` (senza `--audit`) | **verde**: `tsc -b` 0 errori, eslint 0 problemi su 58 file, fixture QA e i 2 test cambiati verdi |

## Checklist

1. Test rosso prima del fix: n.a., nessun fix all'app.
2. Stringhe nelle due lingue: n.a.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., nessuna UI.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, esiti e numeri dai giri qui sopra.
11. Regola dal manuale: n.a.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: tutti gli audit nuovi e quelli toccati.
15. Tutte le strade dello stesso dato: `VISIBLE_FIELDS` e `SHOWN_OF` hanno una sola definizione.
16. Collisioni e doppioni: controllate le righe aggiunte dai branch ai file condivisi.

## Test visti rossi prima del fix

Nessun fix all'app. Rossi in questa integrazione: i 2 test di `grantedFeatLevels.audit.test.ts` visti rossi nelle guardie e verdi dopo la classificazione del file di #341.

## Da ricontrollare nel browser

Niente di nuovo da questa integrazione. Restano le voci dei report dei singoli audit.

## Non verificato

- `audit:effects` completo: gli audit sono stati lanciati a gruppi, quindi non ho provato tutti i file insieme negli stessi worker (stato condiviso, memoria).
- Suite completa, `test:isolated`, build, CI.
- `npm run qa:lingua-layout` (il QA nel browser di #344) non è stato lanciato sull'unione.
- Il giro completo di K16 e di compagni e K9 non è stato rifatto (il brief chiedeva i file; il codice dell'app è invariato).

## Advisor

Due consultazioni sull'integrazione.

1. **Prima dei merge:** ordine e risoluzioni confermati; confronto dell'hash prima di ogni unione; unificazione importando solo le due costanti e giro completo di background ed eredità come prova; base di K16 da non rigenerare se la modalità normale è verde; catalogo di #344 da importare e non da cercare con un'espressione regolare; non riscrivere il modello dell'inventario.
2. **A lavoro committato:** nessun altro giro; verificare con la storia dei commit la causa del rosso delle guardie; completare l'elenco dei file cambiati fuori dagli audit; precisare l'errore di tipo di `backgroundHeritageChecks.ts`; ricontrollare gli hash prima del push; PR da unire con merge commit.

## Candidato strumento

- Un lanciatore degli audit uno alla volta, che aspetta il PC libero e stampa per ciascuno esito, test e durata (qui uno script in scratchpad): utile al coordinatore dopo ogni unione.
