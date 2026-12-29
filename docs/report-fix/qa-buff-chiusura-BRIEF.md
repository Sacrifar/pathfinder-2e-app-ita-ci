# Brief: QA nel browser, chiusura buff (lotti F1 e F2, 2026-11-13)

QA, solo report: nessun fix, nessuna modifica a `src/`, niente git che scrive, NON lanciare `npm install`. Kit e metodo: `docs/QA-PLAYBOOK.md` e `docs/LEZIONI-AGENTI.md` (leggi le righe "QA creazione PG": NON creare personaggi dall'interfaccia, seminali in `localStorage` `pf2e-characters`). Fixture: `scripts/qa/fixtures/`; i giri precedenti (`docs/report-fix/qa-buff-seguiti-3-*.md`) descrivono come sono stati preparati Cineticista L18, Bardo e Morente. Cosa è cambiato: `docs/report-fix/buff-chiusura-F1.md` e `-F2.md`.

- **Stato**: worktree condiviso, branch `fix/buff-chiusura`. Coordinatore `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`, unico destinatario di report e domande.
- **Ambiente**: dev server porta **5240** (se occupata, la prima libera sopra; chiudilo alla fine e verifica che la porta sia libera), un solo Chromium, lingua **italiano**, desktop **1440×900 esplicito**, 375×812 dove indicato.
- **Lista chiusa**, al massimo due tentativi di preparazione per percorso, poi "NON PROVATO" con il motivo. Anomalie di passaggio in "Fuori lista", una riga.
- **Report** `docs/report-fix/qa-buff-chiusura.md`, scritto percorso per percorso appena concluso (esito OK/KO/NON PROVATO, passi, atteso/osservato, screenshot in `docs/report-fix/qa-buff-chiusura-shots/`, file sospetto, gravità), più `pageerror` di console. A fine lavoro messaggio breve al coordinatore; budget in esaurimento → messaggio SUBITO dopo aver salvato il report.
- Lista dei passi aggiornata (`update_plan`). Il Cineticista con Esplosione a 1 e a 2 azioni è voluto.

## Percorsi
- **Q1 Condannato e Morente** (1440 e 375, tab Difesa a 375): Condannato 1 + Morente: il "+" di Morente si ferma a 3 e la nota del valore di morte dice 3. Con Ferito 2 + Condannato 1 il "+" di Ferito resta attivo fino a 3.
- **Q2 "+" su Morente**: Morente 1 + Ferito 1, "+" su Morente → Morente 2, Ferito resta 1.
- **Q3 Guarigione da 0 PF**: PF 0 con Morente 2 (+ Privo di sensi), cura a ≥ 1 PF dal campo PF → Morente e Privo di sensi spariscono, Ferito +1 (o 1 se assente), Prono resta.
- **Q4 Spunta situazionale "Privo di sensi"**: trova dove compare (cerca in `src/` la spunta del pannello situazionale legata a Privo di sensi, sola lettura) e prepara il PG che la mostra; accendila e spegnila → resta Prono. Se nessun PG può mostrarla, NON PROVATO con il motivo letto nel codice.
- **Q5 "Concessi da oggetti"**: oggetto personalizzato che concede Guarigione (o un incantesimo a più azioni) a un PG con Guarigione anche di classe: la riga "Concessi da oggetti" ha il selettore delle azioni; 2 azioni sulla riga di classe → la riga da oggetto resta a 1 azione e la sua finestra dadi tira la variante a 1 azione.
- **Q6 Tiri a parte degli impulsi** (1440 e 375): Cineticista L18, Inferno di 1.000.000 Aghi: il bottone "Danno al mantenimento · …" sta su riga propria, testo intero, a capo solo tra le parole, niente taglio né scroll orizzontale, nella card e nel dettaglio; Pioggia di Rasoi: terreno e altri bottoni uno per riga, senza sovrapposizioni.
- **Q7 Cure degli impulsi**: Pizzico d'Erbe e Balsamo dell'Oceano, finestra dadi dalla card: un solo bottone "Cura", nessun "Critico", il tiro funziona; un impulso con danno conserva "Danno" e "Critico".
- **Q8 Inno sul persistente**: Bardo con Dedica del Cineticista e Inno Coraggioso armato, Retch Rust: il tiro del danno è `9d10+1` sulla parte iniziale e il persistente `7d4` senza +1 (leggi la formula nella finestra dadi).
