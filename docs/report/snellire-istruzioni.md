# Snellire i documenti caricati in ogni sessione

## Esito

Fatto, con uno scostamento: **DELEGA.md è a -29%, non alla metà**. Branch `claude/snellire-istruzioni` (da `origin/lavoro/migliorie-6`, `2838763d9`). Solo documentazione: nessun file di codice, hook, script o `CLAUDE.md` toccato.

## Dimensioni (byte con fine riga LF, righe)

| File | Prima | Dopo |
|---|---|---|
| AGENTS.md (caricato in ogni sessione) | 25.082 B, 157 righe (circa 7.000 token) | 10.836 B, 120 righe (circa 3.000 token, stima) |
| docs/DELEGA.md (ogni delegato) | 27.634 B, 159 righe | 19.512 B, 144 righe |
| docs/LEZIONI-AGENTI.md | 8.701 B | invariata |
| docs/COORDINATORE.md | 15.827 B | 16.818 B |
| docs/COMANDI.md (nuovo, a richiesta) | - | 6.353 B |
| docs/ARCHITETTURA.md (nuovo, a richiesta) | - | 9.081 B |
| docs/DELEGA-RIFERIMENTI.md (nuovo, a richiesta) | - | 8.471 B |

**Risparmio reale:**
- Ogni sessione: circa -14 KB (-57% di AGENTS).
- Coordinatore: in più +1 KB quando legge COORDINATORE.md.
- Delegato (AGENTS + DELEGA + LEZIONI): da 61,4 a 39,0 KB (-36%).
- Delegato che tocca uno degli argomenti di ARCHITETTURA (routing, pipeline dei dati, ricalcolo, classi e talenti, heightening, modali, traduzioni) e la apre: 48,1 KB (-22%).

AGENTS.md supera i 10 KB chiesti all'inizio: i rilievi sulla PR hanno fatto tornare le regole sui test e altre righe, con il limite alzato a 11-12 KB dal coordinatore.

**Perché DELEGA non è a metà:** il brief chiede di tenere modello di brief, checklist e regole di consegna. Checklist, modello di brief, modello di report con «Misure CSS», ricette del QA e «A cosa serve l'app» fanno da soli circa 12 KB. Scendere a 14 KB vorrebbe dire riscrivere regole.

## Frase o sezione tolta → dove si trova ora

### Da AGENTS.md

| Tolto | Ora |
|---|---|
| Elenco completo dei comandi con i commenti | COMANDI «Commands» (alla lettera) |
| Paragrafi sui test (`isolate: false`, tempi) ed elenco dei test isolati | COMANDI «Test» (alla lettera); le regole in breve sono tornate in AGENTS «Test» |
| Controlli pesanti: storia, date, CI pubblica, `ATTENDI`, eccezione `test:guardie` | COMANDI «Controlli pesanti in CI» (alla lettera); in AGENTS resta il divieto |
| Deploy & Hosting | COMANDI (alla lettera) |
| Project Overview completo (link a export e sync) | ARCHITETTURA «Project Overview»; in AGENTS la versione breve |
| Routing, pipeline dei dati, barrel, classi e talenti, validazione in DEV | ARCHITETTURA (alla lettera) |
| Ricalcolo (ordine dei passi), localizzazione completa | ARCHITETTURA (alla lettera); in AGENTS il riassunto |
| Spell heightening, pattern di UI | ARCHITETTURA «Spell heightening e pattern di UI» (alla lettera) |
| Gotchas: `pf2e-json-slim`, `prebuild-data`, `reference/` | ARCHITETTURA «Altre trappole» (il plugin ha anche una riga in AGENTS) |
| Regola Edit/Write per esteso (`bypass permissions`, `sed` su Windows, cosa blocca ogni hook) | DELEGA-RIFERIMENTI «Hook»; in AGENTS il divieto e l'elenco dei comandi |
| `.claude/README.md`, `QUICKREF.md`, `agent-skills.json`: descrizione | ARCHITETTURA «Skill per gli agenti» |
| Delegato: letture consentite, percorso/motivo/dipendenza fuori area | DELEGA «Ambiente e file» |
| Delegato: lista dei passi «anche se il brief non lo chiede», niente `clear_session`, «decisioni richieste» nel report | DELEGA «Verifiche e consegna» e «Modello di report» (riga «## Decisioni richieste», già chiesta dal testo di AGENTS) |
| Delegato: regole sulle lezioni e cosa contiene la lista breve | LEZIONI-AGENTI, intestazione e «Come si aggiorna» (doppione) |
| «Other docs»: descrizioni lunghe dei documenti (BUG-REGISTRO, ANALISI, CSS-MAPPA, CODEX, MODULARITY, PF2E-ANNOTATIONS…) | righe brevi in «Da leggere quando serve»; il dettaglio è nell'intestazione di ogni documento, non ricopiato |

### Da DELEGA.md

| Tolto | Ora |
|---|---|
| Dettaglio degli hook e avvisi W6, W7 | DELEGA-RIFERIMENTI «Hook» |
| Watch della CI, limite di GitHub, incidente, `gh workflow run` | DELEGA-RIFERIMENTI «Seguire una CI» |
| `check:delegato --audit` (paragrafo intero) | DELEGA-RIFERIMENTI (stesso testo, diviso in punti); in DELEGA resta «NON lo usano» |
| Motivo del controllo «Misure CSS» e suoi limiti | DELEGA-RIFERIMENTI «Misure CSS: perché» |
| Storia e tempi di `test:guardie` | DELEGA-RIFERIMENTI «test:guardie» |
| Casi veri dietro le righe della checklist, «lotti piccoli», regole di gioco | DELEGA-RIFERIMENTI «Esempi della checklist» (numerazione 1-16 invariata) |
| «Dimensione di un compito» | COORDINATORE §4 «Dimensione» |
| «Chi avvia le sessioni» | COORDINATORE §3 «Note di fine turno» e §8 «Passaggio di consegne» |
| «Verifiche integrate» | COORDINATORE §7 |

### Doppioni tolti (esistono già altrove)

| Tolto | Dove esiste |
|---|---|
| Procedura delle lezioni | LEZIONI-AGENTI «Come si aggiorna» |
| «Il coordinatore le rilegge a chiusura fase e promuove (tetto 40-50 righe)» | COORDINATORE §8 punto 5 (dice **40 voci**, vedi sotto) |
| «Se lo schema si ripete (≥2) delega lo strumento» | COORDINATORE §8 punto 5 |
| «File solo con Edit/Write» | AGENTS «Gotchas» |
| «Mai editare `src/data/pf2e/`, leggi la description» | AGENTS «Dati e regole di gioco» |
| `.diff` del confronto HTML e come lo produce | QA-PLAYBOOK «Confronto HTML tra due basi» |
| La regola sulle fixture QA scritta due volte | unita nella voce «Personaggio» della ricetta |

## Rimandi aggiornati

- `docs/MAPPA-APP.md`: due «(AGENTS.md)» ora puntano ad ARCHITETTURA (tre ranghi) e COMANDI (test isolati).
- `docs/CODEX.md`: il contratto di delega rimanda anche a DELEGA.
- I titoli citati da hook, script e commenti restano: «Gotchas», «Feat / item identifiers», «Builder-mode invariant», «Effetti situazionali», «Se sei un agente delegato», «Misure CSS», «Prima di aprire la PR», «Da ricontrollare nel browser».

## Comandi eseguiti

- `npm run -s handoff:check`: HANDOFF conforme (il controllo guarda solo HANDOFF.md).
- `node .claude/hooks/hooks.test.cjs`: 129/129.
- Due script di sola lettura nello scratchpad sui vecchi AGENTS e DELEGA: (1) codice tra apici inversi, date, frasi tra «» e misure; (2) frase per frase, con finestre di 4 parole. Le segnalazioni rimaste le ho lette una a una: sono frasi riformulate o i doppioni sopra. Il secondo script ha trovato frasi di prosa perse al primo giro (builder-mode, «esbuild», «di preferenza»), poi rimesse.
- Link relativi dei file nuovi e toccati: uno solo segnalato, `qa|audit`, che è un pezzo del comando PowerShell (falso positivo).
- Base ricontrollata con `git fetch`: nessun commit nuovo su `lavoro/migliorie-6` per i file toccati.
- Non eseguiti, per brief: test, build, `tsc`, lint, `check:delegato`.
- test:guardie: non lanciato (nessun codice toccato).

## Proposte per LEZIONI-AGENTI (la modifica il coordinatore)

- Righe 13-14 (`sed`, hook B6): una voce sola; il divieto è già in AGENTS «Gotchas».
- Righe 23-24 (risorse del PC, `npm test`, `vitest related`): una voce; i tempi stanno in COMANDI.
- Righe 29-32 (processi, porte, Vite stantio, chi ferma il server): una voce «dev server» con rimando a QA-PLAYBOOK.
- Righe 37-38 (`tsc`, `check:delegato`): una voce; la chiusura è già in DELEGA.
- Righe 44-45 (report e `SendMessage`): una voce; in buona parte già in DELEGA.
- Riga 46 (Misure CSS): ridurre al rimando a DELEGA «Misure CSS».

## Incoerenze già presenti (non corrette: cambierebbero una regola)

1. **`tsc -b`**: AGENTS e COMANDI dicono che il giro completo va in CI e non sul PC; DELEGA e LEZIONI chiedono `npx tsc -b` al delegato.
2. **Fork di vitest**: AGENTS e DELEGA dicono `maxForks=2`; LEZIONI riga 23 dice 3 «a ogni vitest».
3. **Porte**: LEZIONI riga 30 dice «scegli un'altra porta»; QA-PLAYBOOK «Porte fisse» vieta qualsiasi altra porta (2026-12-13).
4. **Tetto delle lezioni**: 40 righe (LEZIONI), 40 voci (COORDINATORE), 40-50 righe (vecchio DELEGA, tolto come doppione).
5. **`qa:lingua-layout`**: «~23 min, le due larghezze in parallelo» (COMANDI) contro «circa 13 insieme, 23 in fila» (QA-PLAYBOOK).
6. **Riferimenti rotti**: `QA-PLAYBOOK.md:3` cita la sezione «QA nel browser» di AGENTS, `CODEX.md:16` la sezione «Prompt di delega»: nessuna delle due esisteva già prima.

La settima (sessioni «solo» o «di preferenza» avviate da sé) è risolta: vale «solo», per decisione del coordinatore. La frase sul caso di una sessione avviata da un altro coordinatore resta.

## Rilievi sulla PR (Gemini, 7: 1 alto, 4 medi, 2 bassi)

| # | Gravità | Correzione |
|---|---|---|
| 1 | alta | AGENTS ha di nuovo una sezione «Test» (file accanto al sorgente, `isolate: false`, `vitest related`, `npm test -- --run`) |
| 2 | media | LEZIONI-AGENTI è tornata nell'elenco generale di AGENTS |
| 3 | media | In AGENTS «Dati e regole di gioco»: plugin `pf2e-json-slim`, API di patch non collegata, console del browser |
| 4 | media | DELEGA «Misure CSS» richiama DELEGA-RIFERIMENTI «Misure CSS: perché» |
| 5 | media | COORDINATORE: resta solo «solo a sessioni avviate da sé»; un solo elenco dei controlli completi |
| 6 | bassa | Percorso `.claude/QUICKREF.md` e una riga sul perché aprire quei file e MODULARITY.md |
| 7 | bassa | Stesso innesco per ARCHITETTURA in AGENTS, DELEGA e testata del file |

Dopo le correzioni: controllo di segni e link rilanciato (stesse assenze di prima, tutti doppioni), `handoff:check` conforme, hook 129/129. Test, build e `tsc` non eseguiti (solo documentazione). Advisor non riconsultato: correzioni puntuali già indicate.

## Non verificato

- Che una sessione nuova, con i documenti snelliti, apra davvero COMANDI, ARCHITETTURA e RIFERIMENTI quando serve.
- Il conteggio in token è una stima dai byte.

## Worktree

L'unico worktree di questa sessione è quello in cui lavora (il branch del #768 era qui): nessuna cartella da togliere. `docs/report/qa-n264-W.md`, non tracciato e non mio, è rimasto com'era.

## Advisor

2 consultazioni.
1. Prima di spostare: ha indicato i titoli da non rinominare, il controllo automatico dei segni persi, il cambio di base dei link relativi e il divieto di `@percorso` (verrebbe caricato in ogni sessione).
2. Prima di consegnare: ha trovato prosa persa che il primo controllo non vedeva (aggiunto il confronto per frasi, frasi rimesse) e ha fatto cambiare l'innesco di ARCHITETTURA da «prima di toccare il codice» a un elenco di argomenti, con una riga in AGENTS per `getProgressionValue`, `formulaEvaluator` e `migrateCharacter`.
