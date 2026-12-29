# Pulizia strumenti: censimento dei «Candidato strumento» e «Candidato hook»

## Esito
Fatto. Tolto il `console.log` di debug di `WeaponsPanel.tsx` (era l'unico nel file; restano `warn`/`error`). Censite le segnalazioni dei delegati e proposte 5 voci in fondo. Nulla implementato.

## Come ho contato
- Fonte: `grep -rniE "candidato (strumento|hook)" docs/report docs/lezioni docs/LEZIONI-AGENTI.md docs/handoff`: circa 500 righe in ~270 file; scartate quelle «nessuno / n.a.» e le intestazioni dei modelli, restano ~256 segnalazioni con contenuto.
- Le ho raggruppate per tema (stesso schema = una riga). «Ripetizioni» = numero di report diversi che citano lo schema, contato con `grep -rli` su parole chiave del tema: è una stima per eccesso/difetto di qualche unità, non un conteggio esatto. Le voci dei soli delegati di un tema già chiuso sono accorpate.
- «Già fatta» = ho trovato il file nel repo (hook, script npm, test di guardia). «Parziale» = esiste qualcosa che copre una parte.
- Costo: piccolo (< 1 h di delegato, un file), medio (qualche ora, più file o un nuovo audit con baseline), grande (infrastruttura nuova o migrazione).

## Tabella

### A. Hook sui comandi (shell)

| Voce | Report di origine | Già fatta | Ripetizioni | Costo | Valore |
|---|---|---|---|---|---|
| `cat >/>> file <<EOF`, `printf/echo >> file`, `sed -i`, `tee` verso file del repo | l-k16-3b-2, ritocchi-qa-effetti, sf2-basse-d, sf2-basse-lk, sf2-qa1-d, sf2-featid-canonico, sf2-aure-evoca, lotto-h6, lotto-g0, qa-sf2-1-mobile | sì: `.claude/hooks/shell-pitfalls.cjs` B5/B6 (righe 12-16, 292-310), `block-shell-edits.cjs` | ~14, tutte prima del blocco o tentativi bloccati | — | errori di comando evitati |
| `eslint a b 2>&1` letto come percorso mancante | dom-test, impulsi-l3, seguiti-fase8-scan | sì: B4 ora salta le redirezioni (`shell-pitfalls.cjs:271-276`) | 3 (8 file citano `2>&1`) | — | — |
| `npm test`/`vitest` senza `--run`, `sleep`, cmdlet in Bash, `&` finale | lezioni-agenti-riordino | sì: B1-B3, W1 | — | — | — |
| `cd <sottocartella> && cmd` sposta la cartella per le chiamate dopo | sf2-finalizzatori-lancio, sf2-gittata-seguiti, sf2-attivi-componenti, sf2-qa1-p1 | **no** (solo riga in LEZIONI-AGENTI) | ~9 | piccolo | percorsi relativi sbagliati nei comandi seguenti, errore ripetuto due volte nella stessa sessione |
| `npx vitest run src/audit/<file>` → «No test files found» (audit esclusi dalla config principale) | impulsi-l2, l-k16-3b-3-correttivi | **no** | 2 | piccolo | giro perso; si risolve con un avviso |
| `import … from 'C:/…/lib.mjs'` in script `.mjs` (ERR_UNSUPPORTED_ESM_URL_SCHEME) | qa-ottimizzazione, sf2-qa1-k, (dev-server-browser.md) | **no** | 4 | piccolo | errore ripetuto solo nelle QA |
| Prova nel browser su un `.tsx`/`.css` modificato con Vite di worktree già acceso (serve codice vecchio) | attivazioni-oggetti, sf2-elfo-antico, sf2-qa2-r4 | **no** (lezione scritta) | ~12 (parole chiave larghe) | medio (non si rileva da un comando) | QA su codice vecchio |
| Due `npm ci` insieme corrompono `node_modules`; 6 min di setup di un worktree | lotto-c5-spells, sf2-4c-monk | **no** | ~19 citano il setup del worktree | medio | tempo perso e `node_modules` rotti |
| Errore Python/script su file del repo invece di Edit | lotto-i1-colpi | parziale: W4 avvisa | 1 | — | — |

### B. Test di scansione e audit del codice

| Voce | Report di origine | Già fatta | Ripetizioni | Costo | Valore |
|---|---|---|---|---|---|
| Benchmark di avvio prima/dopo | analisi-ottimizzazione, ottimizzazione-lotto-a/c | sì: `npm run bench:avvio` (`package.json:23`, `scripts/bench/bench-avvio.mjs`) | 3 | — | — |
| `test:shuffle` (singleFork, heap alto, semi fissi) | m5-1-verifica, m5-2-reset | sì: `scripts/test-shuffle.mjs`, `package.json:27` | 2 | — | — |
| Getter del loader chiamati a livello di modulo | pf2e-core-l1 | sì: `src/gameDataModuleScan.test.ts` (+ `startupClosure.test.ts`) | 1 | — | — |
| `check-dist-assets` nello smoke del build | sf-l13, sf-l7 | sì: `scripts/smoke-build.mjs:122` | 2 | — | — |
| Scritture/letture dirette di chiavi di storage fuori da `safeSetItem` | sf-l2, sf2-b606, sf2-scan-storage | sì: `src/utils/storageWritesScan.test.ts` | 3 | — | — |
| `localizeSpellDamage`/`stripHealingUntyped` sparsi nei componenti | sf2-basse-la, sf2-basse-le | sì: `src/utils/spellDamageLocalizeScan.test.ts` | 2 | — | — |
| Stato di modulo che sopravvive tra test (`isolate:false`), slot di sessione | sf2-basse-ld1, sf2-basse-lf, sf2-flaky-ally | parziale: `src/utils/testResetModulesScan.test.ts`; manca il reset per-file degli slot di sessione in `src/testSetup.ts` | 3 | piccolo | test flaky |
| Grant `ensure*` con `level: 1` fisso | sf2-livello-slot, sf2-basse-h1, sf2-basse-h2, sf2-basse-lk/lm | sì: `src/utils/grantedFeatLevels.audit.test.ts`, helper `ensureGrantedFeat.ts` | 5 | — | — |
| Spunte `toggleable` dei talenti che non compaiono nel pannello situazionale | qa-sf2-2b-classi, sf2-basse-j1 | sì: `src/utils/situationalToggleCoverage.audit.test.ts` | 2 | — | — |
| Letture grezze di `character.feats` (rawFeatsReads) | sf2-attivi-* (7 report), sf2-4c-* | sì: audit `rawFeatsReads` (citato in `scripts/test-guardie.mjs`); restano i rifinimenti sul pattern `if (character.feats)` e sul conteggio per file | ~52 file citano il tema | piccolo | falsi positivi dell'audit |
| Focus dentro i modali | sf-l6, sf2-b609, qa-sf2-3-modali | parziale: `src/components/modalFocus.dom.test.tsx`; mancano i modali con overlay diverso da `.modal-overlay` | 3 | medio | B533 e simili |
| DOM test al posto dei mini-harness | sf-l2, dom-test | sì: happy-dom, 16 file `*.dom.test.tsx`; restano da migrare i mini-harness più fragili | 2 | medio | — |
| `rawFeats`/slug: alias e letterali fuori da `src/utils` e `src/data` (componenti, pagine, hook) | sf2-audit-costanti, sf2-audit-componenti, sf2-classid-2, sf2-basse-lb | parziale: audit `featSlug*`/`classIdText` solo su `src/utils` e `src/data` | ~5 | medio | slug/`_id` a mano |
| Rilevatori `has*` con voce a livello 20 su PG L1 → falso (regola builder) | sf2-livello-has, sf2-4c-livello, sf2-lh-concessi | **no** (solo test per gruppo) | 4 | medio | una classe intera di bug «talento attivo sopra il livello» |
| Fixture di test con `slotType: 'archetype'` senza `freeArchetype` che poi ricalcolano | sf2-attivi-dedizioni, sf2-fixture-archetipo, sf2-feats-archetipo-2 | **no** | ~20 file citano lo schema; 4 segnalazioni esplicite | piccolo | la causa più ripetuta di rossi quando un lettore passa a `getActiveFeats` |
| Nuova voce di `effect-library.json` rompe 3 test non collegati | l-k16-3b-3, impulsi-l2 | **no** | 2 | piccolo | giri persi a ogni voce di libreria |
| Coerenza `ALLY_BUFF_CATALOG` ↔ libreria; test «ogni voce cambia la scheda» | impulsi-l1/l3, analisi-volo-talenti | parziale: solo le dieci voci degli impulsi | 4 | medio | divergenze catalogo/libreria |
| `ruleCoverage` per forma/occorrenza (`ignoredOccurrences` in un solo array, conflitti F1/F2/F3) | lotto-d1, lotto-f1, lotto-h4, lotto-h5 | parziale: `ignoredOccurrences` esiste | 4 | piccolo | conflitti di unione, una riga di motivo |
| Colpo costruito per ogni fonte (override provati a mano) | lotto-h1, lotto-e1, sf2-colpi-stirpe | **no** | 3 | grande | una scansione che costruisce davvero ogni Colpo; molto valore ma lavoro lungo |
| Parità carta/finestra del danno (due pipeline per lo stesso numero) | lotto-g0, sf2-danno-cumulo(-2) | **no** | 3 | medio | B-danni da doppia pipeline |
| Test «di scansione» con regex sul sorgente fragili | sf2-basse-j2 | **no** | 1 | grande | — |
| `check:delegato` non distingue rossi della base dai propri (audit su `__fixtures__`) | sf2-note-esito | sì: opzione `--audit` (`scripts/check-delegato.mjs`, rilancio su copia della base) | 1 | — | — |
| `check:delegato`: dati generati vecchi in un worktree fanno fallire test su effetti nuovi | seguiti-3b3-correttivi | **no** | 1 | piccolo | falsi rossi |
| `export` mai importato fuori dai test (rilevatori `has*` orfani) | sf2-gunslinger-way | **no** | 1 | medio | codice morto, centinaia di rilevatori |

### C. Controlli sui testi e sulla traduzione

| Voce | Report di origine | Già fatta | Ripetizioni | Costo | Valore |
|---|---|---|---|---|---|
| Un termine del glossario = una sola resa | sf2-finalizzatore-it | **no** | 1 (ma il tema glossario è ricorrente) | medio | rese doppie (Finisher, Subtle, Duskwood) |
| Stringhe `language === 'it' ? … : …` con nomi inglesi nei componenti | sf2-basse-lq | sì: `jsxEnglishCallsScan.test.ts`, `italianLiteralPropsScan.test.ts` | 1 | — | — |
| `.description` mostrata senza hook di localizzazione | fix-qa-giro-h-f | parziale: `localizedEntityTextScan.test.ts` | 1 | — | — |
| Etichette `PF2E.*` dei ChoiceSet non tradotte | fix-qa-lotti-d2, sf-l4 | **no** | 5 file | piccolo | scelte con «Label»/«Prompt» al posto del testo |
| Articolo indeterminativo davanti a segnaposto (`un @Template`) | sf-l4, sf2-articoli-render | sì: `descriptionResidualMarkupScan.test.ts` + test sul testo reso | 2 | — | — |
| Testi dei mostri tradotti a metà (sensi, difese, linguaggi) | sf2-seguiti-testi, sf2-l12-3a | sì: `monsterTextItScan.test.ts`, orfani isolati | 2 | — | — |
| Nomi IT duplicati a mano che divergono dai dati | sf2-qa2-r1 | parziale (un test per le posizioni del Monaco) | 1 | piccolo | divergenza di nomi |
| Chiavi dei lotti creature | lotto-d6, lotto-d7 | sì: `summonTexts.orphans`, `bestiaryTexts.orphans`, `scripts/merge-bestiary-names.mjs` | 3 | — | — |

### D. Strumenti per la QA nel browser

| Voce | Report di origine | Già fatta | Ripetizioni | Costo | Valore |
|---|---|---|---|---|---|
| Ricette per derivare fixture da un PG base | qa-sf2-2a-classi, qa-k16-3b-ricontrollo, qa-login-m6/m6c | parziale: `scripts/qa/derive-fixture.mjs`; mancano le ricette fissate (Aura di Fede, Perfect Finisher, due giocatori senza GM) | ~31 file citano fixture/ricette | medio | tempo di QA ripetuto |
| `check` delle fixture che confrontano il contenuto dichiarato, non solo il livello | sf2-qa2-r3, sf2-qa-fixture | **no** | 2 | piccolo | 6 fixture incomplete nel giro 2 |
| Confronto `outerHTML` dei pannelli prima/dopo un refactoring | lotto-c5-spells, lotto-c5c-impulsi | **no** (lo script è nello scratchpad) | 2 | piccolo | prova deterministica di «markup invariato» |
| Controllo del contrasto effettivo (colore + opacity) | qa-sf2-2a-classi, sf2-ex-testi | **no** (`layout.mjs` misura ingombri) | 2 | medio | bianco su bianco, testo secondario illeggibile |
| Giro livello +1/−1 su un PG seminato | qa-ottimizzazione | **no** | 1 | medio | regressioni del builder sui livelli |
| Warning React «Cannot update a component while rendering» da errore di salvataggio | sf2-qa1-fg | **no** | 1 | medio | — |
| Overflow di ~1 % da `scale(1.01)` su `:focus` | sf2-qa2-r4 | **no** | 1 | piccolo | — |

## Proposta: le 5 voci con il miglior rapporto valore/costo

1. **Audit «talento attivo sopra il livello» per i rilevatori `has*`** (costo medio, valore alto, 4 report).
   - Cosa: per ogni rilevatore `has*(character)` esportato dai `*SimpleFeats.ts`, un personaggio di livello 1 con la voce del talento a livello 20 deve dare `false` (regola builder), a livello pari alla voce `true`.
   - Come: nuovo `src/audit/featLevelGate.audit.test.ts` sul modello di `grantedFeatLevels.audit.test.ts`, con elenco `KNOWN` per i casi da chiudere e la stessa struttura di baseline degli altri audit. Elenco rilevatori ricavato dal modulo, non a mano. Vedrebbe in un colpo l'intera famiglia sf2-livello-has / sf2-4c-livello / sf2-lh-concessi.

2. **Hook `cd <sottocartella> && cmd` + avviso su `vitest run src/audit/…`** (costo piccolo, 11 report in tutto).
   - Cosa: due nuove regole in `.claude/hooks/shell-pitfalls.cjs`: un avviso quando un comando Bash inizia con `cd` verso una sottocartella del repo senza subshell (`(cd x && cmd)`), e un avviso quando `vitest run` ha un percorso `src/audit/` senza `--config vitest.audit.config.ts`.
   - Come: stesse funzioni pure `analyze` già testate in `.claude/hooks/hooks.test.cjs`; aggiungere i casi alla suite dell'hook. Sono errori già nelle lezioni e ripetuti anche dopo averle scritte.

3. **Controllo delle fixture di test con slot `archetype` senza `freeArchetype`** (costo piccolo, schema tra i più ripetuti).
   - Cosa: un test di scansione dei `*.test.ts` che segnala le fixture/builder con `slotType: 'archetype'` e senza `freeArchetype: true` quando poi chiamano `recalculateCharacter`.
   - Come: scansione testuale come `testResetModulesScan.test.ts`, con elenco chiuso dei casi voluti; in alternativa un helper condiviso di fixture in `src/**/__fixtures__/` che imposta `freeArchetype` di default e un divieto di costruire la voce a mano. Elimina la causa ricorrente dei rossi quando un lettore passa a `getActiveFeats`.

4. **Checklist «nuova voce di libreria degli effetti» in un solo test** (costo piccolo, 2 report con perdita di ~3 min di audit ogni volta).
   - Cosa: un test rapido su `getEffectLibrary()` che, per le voci con regole di tipo non letto, dice subito quali tre baseline/test collegati aggiornare (`activeEffects` nomi IT, `effectSuggestions` conteggio, `loader.fidelity`).
   - Come: nuovo file accanto a `src/data/` che importa le tre sorgenti e confronta i conteggi con un messaggio unico; così il delegato lo sa in secondi e non a fine lavoro.

5. **Ricette fisse per la QA: `confronta-html.mjs` e check delle fixture sul contenuto** (costo piccolo, tempo di QA risparmiato a ogni giro).
   - Cosa: promuovere in `scripts/qa/` lo script che cattura e confronta l'`outerHTML` dei pannelli (oggi `cap.mjs` nello scratchpad, 2 report) e far controllare alle fixture QA il contenuto dichiarato (nome del talento, stirpe, incantesimo) invece del solo livello (`sf2-qa2-r3`: 6 fixture incomplete).
   - Come: `scripts/qa/confronta-html.mjs` su `scripts/qa/lib.mjs`; per le fixture, un controllo in `qaFixtures*.ts` che legge dalla riga del manifest i requisiti e li verifica.

Esclusi dalla proposta pur di valore alto: la costruzione automatica del Colpo di ogni fonte (costo grande) e l'audit dei rilevatori orfani (valore medio).

## Implementate dopo la scelta del coordinatore (a, b, c, d; la e resta in coda)

- **a) Audit `has*` e livello** — `src/audit/featLevelGate.audit.test.ts` + `featLevelGate.known.ts`. Prende i 1155 rilevatori `has*` (un solo argomento) dei 26 `*SimpleFeats.ts` e li chiama su un personaggio di livello 1 con TUTTI i talenti del gioco a livello 20, con `_id` e con slug. Esito: **0 rilevatori fuori regola** (`KNOWN` vuoto): il lavoro `getEffectiveFeats` dei lotti sf2-4c li ha chiusi tutti. Prova che non è vuoto: con gli stessi talenti a livello 1 rispondono `true` 1106 rilevatori su 1155 (la sanità richiede più della metà). Rosso se ne compare uno nuovo o se un voce di `KNOWN` non serve più. Non copre i rilevatori con più di un argomento né quelli fuori dai `*SimpleFeats.ts`. Aggiunto a `GUARDIE_AUDIT`.
- **b) Hook `shell-pitfalls.cjs`** — avvisi (non blocchi): **W6** `cd <percorso relativo> && cmd` fuori da una subshell (i `cd` verso percorsi assoluti, `~`, `$VAR` o `-` non scattano, per non toccare i casi già permessi dal test B6); **W7** `vitest` con un file di `src/audit/` senza `--config vitest.audit.config.ts`. Sei casi nuovi in `.claude/hooks/hooks.test.cjs`: `node .claude/hooks/hooks.test.cjs` → 125/125 ok.
- **c) Scansione fixture archetipo** — `src/utils/archetypeFixtureScan.test.ts`: un file di test con `slotType: 'archetype'` e `recalculateCharacter` deve nominare `freeArchetype`. Elenco chiuso dei 4 casi di oggi (`advancedMulticlassFeats`, `damageDiceOverrides`, `mindSmithWeapon`, `grantedUnarmedStrikes`; su 84 file con `slotType: 'archetype'`). Aggiunto a `GUARDIE`. L'elenco può solo restringersi.
- **d) Checklist voce di libreria** — `src/data/effectLibraryChecklist.test.ts`: per ogni voce di `getEffectLibrary()` verifica nome italiano (`effectNameIt` ≠ nome inglese) e fonte (`getEffectSourceRule`), con messaggi che dicono quale punto della checklist manca; nell'intestazione i 4 punti (nome IT, elenco «unmapped» e conteggio di `effectSuggestions.test.ts`, `activeEffects.test.ts`, baseline `loader.fidelity`). Elenco chiuso `NO_SOURCE` = i 19 effetti generici già nell'altro test (stessi nomi: se ne aggiungi uno vanno aggiornati i due elenchi). `NO_IT_NAME` vuoto: oggi nessuna voce senza nome italiano. Il punto 4 (baseline `loader.fidelity`) resta all'audit completo (~3 min): il test rapido non lo calcola. Aggiunto a `GUARDIE`.
- **Documentazione:** una riga per strumento in `docs/MAPPA-APP.md` §2.13 (tabella dei controlli); avvisi W6/W7 in `docs/DELEGA.md` accanto agli hook.

## Correzioni della revisione di #250 (5 basse)
1. Hook: 4 casi `allow` in più per W6 (`cd "C:/…/x" && …`, `cd /c/x`, `cd "$SP"`, `bash script.sh`): 129/129.
2. `effectLibraryChecklist.test.ts`: intestazione riscritta, il punto 4 è «solo l'audit completo».
3. Elenco unico degli effetti senza fonte in `src/utils/__fixtures__/effectsWithoutSource.ts` (`EFFECTS_WITHOUT_SOURCE`, solo test), importato da `effectSuggestions.test.ts` e da `effectLibraryChecklist.test.ts`; il «- 19» è ora `.length`.
4. `archetypeFixtureScan.test.ts`: criterio allargato a `slotType` con 'archetype' sulla stessa riga, o `slotType: <variabile>` più 'archetype' ultimo argomento di una chiamata. Un criterio più largo dava 5 falsi positivi (verificati a mano: `kind: 'archetype'` di fonti di incantesimi, un commento, i selettori di FeatBrowser). Due veri positivi nuovi nell'elenco chiuso: `audit/sweep.audit.test.ts`, `utils/innateSpellStats.test.ts` (ora 6 voci). Limite scritto nell'intestazione: non vede valori costruiti in altri file (helper importati).
5. `featLevelGate.audit.test.ts`: il JSON ha `untested` (49 rilevatori che danno false anche a livello 1). Durata: da solo 22 s, ma quasi tutto è caricamento dei dati (setup 11,7 s, collect 9,8 s) che nella corsa audit si paga una volta per worker; misurato con `rangeRules.audit` da solo 28,3 s e insieme a `featLevelGate` 30,0 s: **costo marginale ~1,6 s**, quindi resta in `GUARDIE_AUDIT`. L'aumento 111 → 176 s di `test:guardie` non viene da questo audit (da verificare sul prossimo giro; il resto è carico della macchina e dei 3 test nuovi, ognuno con caricamento dei dati).

## Verifiche
- `npx eslint src/components/desktop/WeaponsPanel.tsx`: pulito (dopo il log restava `baseDamage` inutilizzato, tolto dalla destrutturazione di `buildWeaponStrikeViews`).
- `vitest` (maxForks=2) sui 6 file `WeaponsPanel*.test.*`: 14 test verdi.
- Niente `test:guardie`: non c'era il via.

## Non verificato
- I conteggi delle ripetizioni sono stime a parole chiave, non un conteggio esatto per riga.
- Non ho letto per intero i ~270 report: per i temi ricorrenti ho letto le righe «Candidato» e controllato il repo; qualche segnalazione isolata può essere sfuggita.
- Browser: nulla da ricontrollare, a parte che aprendo un Colpo la finestra dei dadi si apre come prima (cambia solo un log).
