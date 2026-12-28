# Analisi audit, parte 1: archivio per fase e registro dei bug (2026-11-13)

Sessione di analisi e documentazione (sola scrittura di file nuovi in `docs/`). Brief: `docs/report-fix/analisi-audit-BRIEF.md`. Nessuna modifica a `src/`, `scripts/`, `AGENTS.md`, `docs/HANDOFF.md`; `docs/HANDOFF-ARCHIVIO.md` non toccato né cancellato; nessun git che scrive.

## File creati

- `docs/handoff/` con 30 file di fase (`<AAAA-MM-GG>-<fase>.md`) più `_intestazione-archivio.md` (titolo e introduzione originali) e `INDICE.md` (una riga per file, dalla più recente: data, fase, PR, esito, seguiti sì/no).
- `docs/BUG-REGISTRO.md`: 305 righe di bug (B001-B305) in tabella a colonne fisse, con legenda, conteggi riproducibili con `grep -c` e sezione "Esclusi".
- Questo report.

## Divisione dell'archivio (metodo e verifica)

Metodo: uno script node di sola copia (autorizzato dal coordinatore) nello scratchpad della sessione (`scratchpad/split-archivio.cjs`, fuori dal repo): legge `HANDOFF-ARCHIVIO.md` come byte, taglia per intervalli di righe contigui (il controllo interno fallisce se ci sono buchi o sovrapposizioni) e scrive solo file nuovi. Gli intervalli partono tutti da un'intestazione `## ` dell'originale; le sezioni della stessa fase o dello stesso giorno sono state raggruppate (per esempio le righe 616-717, un'unica sezione `##` di 100 righe sui coordinatori archetipi 5-22, restano in un solo file perché non hanno intestazioni intermedie).

Esito del controllo di completezza (tutto in sola lettura, eseguito dopo la scrittura e prima di creare `INDICE.md`):

| Controllo | Esito |
|---|---|
| Righe: archivio 777, concatenazione dei file 777 | uguali |
| Byte: archivio 317925, concatenazione 317925 (somma scritta dallo script 317925) | uguali |
| `grep -vxF -f <concatenazione> docs/HANDOFF-ARCHIVIO.md`, righe non vuote | 0 mancanti |
| `grep -vxF -f docs/HANDOFF-ARCHIVIO.md <concatenazione>`, righe non vuote | 0 in più |
| `sort` dell'archivio contro `sort` della concatenazione (`cmp`) | identici |
| Ogni file di `docs/handoff/` è citato in `INDICE.md` e ogni link dell'indice esiste | sì |

Quindi nulla è perso e nulla è stato alterato. Il coordinatore può togliere `HANDOFF-ARCHIVIO.md` quando vuole (i rimandi che lo citano, per esempio in `AGENTS.md` e `docs/HANDOFF.md`, vanno aggiornati da lui).

Nota: i file sono ordinati per nome (data) ma il loro ordine originale nell'archivio non era cronologico (la cronaca più recente stava in cima, poi blocchi di giorni diversi). Questo non cambia i contenuti.

## Registro dei bug

- **Quanti**: 305 righe (B001-B305), più la sezione "Esclusi" a parte. Conteggi in testa al registro: per Fonte (utente 30, qa 160, revisione 88, test 6, audit 21), Area (talenti 61, traduzioni 55, privilegi 26, incantesimi 24, condizioni 17, equipaggiamento 16, buff 15, layout-mobile 14, builder-livelli 12, dadi 12, impulsi 11, persistenza 11, layout-desktop 8, dati 6, gm-sessione 5, difese 4, compagni 4, armi-danni 2, ricalcolo 2, abilità 0), Audit (visto 24, mancato 4, fuori 277) e Classe.
- **Fonti lette per intero**: `HANDOFF-ARCHIVIO.md` (tutte le 777 righe) e `HANDOFF.md`. Dai report di `docs/report-fix/` ho letto solo `analisi-buff.md`, `qa-buff-chiusura.md`, `buff-chiusura-F1.md` e `buff-chiusura-F2.md`, e una passata mirata su `qa-desktop.md`: i KO e i difetti degli altri report (`qa-*.md`, `seguiti*.md`, `lotto-*.md`, `fix-*.md`, `buff-*.md`) sono già riassunti nelle righe dell'archivio e di `HANDOFF.md`, che li citano con il nome del file. **Non ho riletto quei 90 file uno per uno**: è il punto debole della copertura. Se la parte 2 vuole più dettaglio sulla causa, può aprire il report indicato nella colonna Fix o nel file di fase.
- **Prima stima di Audit e Classe**: Audit è `fuori` per 277 righe su 305 perché le fonti non dicono che un audit coprisse l'area e non ho letto il codice degli audit (la brief lascia la verifica alla parte 2). Le stime `visto` (24) vengono dalle righe in cui la fonte dice che il difetto lo ha trovato l'audit (audit di classe, `audit:effects`, analisi dei talenti); le 4 `mancato` sono i casi originali già analizzati in `ANALISI-BUCHI-AUDIT.md` (Weapon Infusion, Advanced multiclasse, taglia su mobile e Advanced Trickery). Tutte le altre andrebbero rivedute, soprattutto le aree `talenti`, `privilegi`, `incantesimi`, `impulsi` e `buff`, dove esiste un audit dinamico o statico che avrebbe potuto vederle.
- **Elenchi chiusi**: nessun valore aggiunto alle liste della brief. L'area `abilità` ha zero righe (nessun difetto del periodo era chiaramente sulle abilità). Una riga con Classe `dati` e una con barre verticali nel testo sono state corrette.
- **Colonna Fix**: PR o commit se citati; per i difetti chiusi in una fase ho scritto la PR della fase (per esempio `PR #85`) quando la fonte non cita un commit proprio; `non committato a HEAD …` per quelli chiusi nel working tree di un coordinatore senza notizia di merge; `aperto` per i seguiti senza notizia di chiusura. Le righe `aperto` sono 48 (`grep '^| B[0-9]' docs/BUG-REGISTRO.md | grep -c '| aperto'`), in gran parte seguiti bassi di traduzione e layout.

## Casi dubbi

1. **Granularità.** Le fonti spesso elencano molti difetti in una riga (per esempio "inglese residuo in X, Y, Z"). Ho raggruppato per fonte, fase e stesso tipo (una riga per gruppo di stringhe inglesi della stessa fase), non per singola stringa. Il numero 305 è quindi un limite inferiore dei difetti reali, e conta tutto ciò che fu un difetto per l'utente o per un QA, non solo quello che un audit avrebbe potuto vedere.
2. **Falsi allarmi e richieste.** Esclusi, con motivo, nella sezione "Esclusi" del registro: il falso allarme "scudo alzato non persiste", "talenti persi" (PG integro), `GATE_OTHER ×1957` dell'audit (artefatto del test), i 228 warning di `validateProficiencyIncreases`, test instabili (`gmItemLibraryCloud`, `FeatBrowserUnmetPrereq`, `LanguagePickerModal`), la sovrascrittura accidentale di `localStorage` fatta da una riserva nel browser pane, le decisioni di terminologia, le richieste di funzionalità (Large Weapon, libreria Effetti, buff con resistenza, icone), la pulizia del codice morto.
3. **Difetti non riprodotti o da chiarire:** "icona focus `used` appena creata la riserva" (B078), "menu a scorrimento per le abilità a volte bloccato" (B266), `TypeError ... reading 'push'` in `FeatsPanel.tsx:35` (messo negli esclusi), "Dedizione del Leone Splendente — Scelta richiesta" (esclusi).
4. **Importer Pathbuilder.** Alcuni difetti riguardano l'importer, poi rimosso per decisione dell'utente (B247 e altri nelle righe dei lotti Dedizioni): li ho registrati come difetti della loro epoca, con Fix "rimosso con l'import Pathbuilder" dove la fonte lo dice, e ho lasciato fuori il rosso del test `pathbuilderImport.test.ts` (sparisce con la funzione).
5. **Date.** La Data è quella della sezione di handoff, non il giorno esatto della scoperta: le sezioni "coordinatori archetipi" coprono più giorni e ho usato la data in cui il difetto compare per la prima volta nel testo.
6. **PR #82/#83 e altre.** Nella colonna Fix ho accorpato in `PR #82/#83` ciò che le fonti attribuiscono alla stessa coppia di PR; per i lotti di archetipi chiusi senza numero di PR nelle fonti ho scritto "fix archetipi (nome del lotto)".
7. **Casi mancanti per costruzione.** Le righe di handoff "AVANZAMENTO" e i report che descrivono solo funzioni (non difetti) sono stati ignorati. Le fasi di cui l'archivio parla solo al livello di processo (cambi di coordinatore, riserve, archiviazione sessioni) non producono bug.

## Cosa NON è verificato

- La coerenza fra la colonna Fix e lo stato reale del codice (ho copiato dalle fonti, non ho controllato `git log` per PR e commit).
- La classificazione Audit e Classe (prima stima, vedi sopra).
- Le righe dei KO di `qa-*.md`, `seguiti*.md`, `lotto-*.md`, `fix-*.md`, `buff-*.md` non lette integralmente (solo i riassunti nell'archivio e `HANDOFF.md`).
- Il registro non è stato ricontato dopo l'ultima modifica di qualche riga (i conteggi in testa vengono dai `grep -c` documentati nel file stesso: ricontare con gli stessi comandi prima di fidarsi).
