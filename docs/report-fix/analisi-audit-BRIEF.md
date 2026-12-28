# Brief: analisi dei bug sfuggiti agli audit + riorganizzazione dell'archivio (2026-11-13)

Coordinatore: "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande solo a questo id.
Tipo: analisi e documentazione. NESSUNA modifica a `src/`, `scripts/`, `AGENTS.md`, `docs/HANDOFF.md` (lo tiene il coordinatore). Niente git che scrive. Worktree condiviso. Regole comuni: `docs/DELEGA.md`, `docs/LEZIONI-AGENTI.md`.
Richiesta dell'utente: "se guardi tutto l'handoff ce ne sono parecchi che sono sfuggiti all'audit" e "trovare un modo migliore per gestirli" (HANDOFF e archivio sono troppo grandi).
Punto di partenza già fatto, da NON rifare: `docs/audit/ANALISI-BUCHI-AUDIT.md` (3 casi originali: Weapon Infusion, Advanced multiclasse, taglia su mobile; cosa controllano davvero gli audit, sezione 1) e `docs/audit/CONTROLLI-TESTO-E-SUBOPTIONS.md` (controlli nati da lì). Leggili per primi.
Lista dei passi (`update_plan`) aggiornata a ogni passo. Budget in esaurimento: salva il lavoro e manda SUBITO un messaggio al coordinatore con dove sei arrivato.

## Parte 1 (sessione `local_29fe365b-…`): archivio per fase + registro dei bug

1. **Archivio per fase.** Dividi `docs/HANDOFF-ARCHIVIO.md` in `docs/handoff/<AAAA-MM-GG>-<fase-in-kebab>.md`, una sezione `## ` (o un gruppo di sezioni della stessa fase) per file, testo IDENTICO (solo Edit/Write; per i blocchi lunghi Write del file nuovo). Crea `docs/handoff/INDICE.md`: una riga per file, dalla più recente: data, fase, PR (se citata), esito in 10-15 parole, seguiti lasciati aperti (sì/no). Verifica che nulla sia perso: la concatenazione dei file (senza le intestazioni aggiunte) deve contenere ogni riga non vuota dell'archivio (controllo in sola lettura, es. `grep -vxF -f`). NON cancellare `HANDOFF-ARCHIVIO.md`: lo toglie il coordinatore dopo il controllo.
2. **Registro dei bug** `docs/BUG-REGISTRO.md`. Fonti: `docs/HANDOFF.md`, l'archivio, `docs/report-fix/qa-*.md` e i report dei lotti (`docs/report-fix/*.md`, righe dei KO e dei difetti corretti). Un bug per riga, solo difetti reali (no richieste di funzionalità, no falsi allarmi, no decisioni di design: tienili fuori o in una sezione "Esclusi" con il motivo). Tabella Markdown con colonne FISSE:
   `| ID | Data | Fonte | Area | Sintomo | Causa | Fix | Audit | Classe |`
   - ID `B001`…; Data della scoperta; Fix = PR o commit se citati, altrimenti `aperto`.
   - **Fonte** (elenco chiuso): `utente`, `qa`, `revisione`, `test`, `audit`.
   - **Area** (elenco chiuso, estendibile solo dichiarandolo in testa al file): `talenti`, `privilegi`, `incantesimi`, `impulsi`, `condizioni`, `buff`, `armi-danni`, `difese`, `abilità`, `equipaggiamento`, `compagni`, `builder-livelli`, `ricalcolo`, `persistenza`, `traduzioni`, `layout-desktop`, `layout-mobile`, `dadi`, `gm-sessione`, `dati`.
   - **Audit** (prima stima, la parte 2 la verifica): `visto` (trovato da un audit), `mancato` (un audit esistente copriva l'area ma non l'ha visto), `fuori` (nessun audit copre quel tipo di difetto).
   - **Classe** (prima stima, elenco chiuso, estendibile dichiarandolo): `testo-non-regole`, `suboptions-ui`, `calcolato-non-mostrato`, `layout`, `traduzione`, `stato-persistenza`, `interazione-sistemi`, `formula`, `livello-builder`, `id-slug`, `ui-flusso`, `regola-sbagliata`, `altro`.
   - In testa: legenda dei valori e conteggi per Area, Fonte, Audit e Classe (righe `grep -c` riproducibili).
3. Report breve `docs/report-fix/analisi-audit-parte1.md`: file creati, verifica di completezza dell'archivio (esito del confronto), numero di bug, casi dubbi.

## Parte 2 (sessione `local_cd32aa4c-…`, dopo la parte 1): classi di buco e controlli

Lavora sul registro, non sulle cronache (aprile solo per un caso dubbio, via `docs/handoff/INDICE.md`).
1. Per ogni bug con Audit `mancato` o `fuori`: conferma o correggi Audit e Classe leggendo il codice degli audit (`src/audit/`, `docs/EFFECTS-AUDIT.md`, sezione 1 di `ANALISI-BUCHI-AUDIT.md`). Aggiorna il registro.
2. Report `docs/audit/ANALISI-BUCHI-AUDIT-2.md`: per ogni classe di buco: quanti bug, esempi (ID), perché gli audit attuali non la vedono, quale controllo la coprirebbe (test automatico, audit nuovo, controllo di parità desktop/mobile, scatti QA, revisione), costo stimato e resa (quanti bug passati avrebbe preso). Ordina per resa/costo. Aggiungi le voci ancora sospette (stesso profilo, mai segnalate) se uno script di sola lettura le trova a basso costo.
3. Proposta di lotti (2-3 punti per area di file) per i controlli nuovi, con la prova attesa per ciascuno. Nessun fix.
