## 2026-11-05 (coordinatore audit/fix per classe, ripartenza)

- **Obiettivo**: chiudere i fix per classe, integrare i `claude/fix-*` principali, una sola suite/tsc/lint sull'integrato, rigenerare `docs/audit/INDEX.md`.
- **Responsabile**: coordinatore (sessione avviata da audit-script, subentrata a local_36a0da2c per budget).
- **File assegnati**: nessuno (il coordinatore non scrive codice di fix).
- **Modifiche non committate presenti (di chi)**: non committati `.claude/skills/`, `docs/audit/STATO-FIX.md`, `docs/ux-reports/` (preesistenti).
- **Stato**: a metà. Proposte (card, in attesa dell'utente) per Monk (task_5fd70479), Magus (task_1c0d6c49), Inventor (task_4946a646). Non ancora proposte: Investigator, Runesmith, Wizard, Witch, Summoner, Cleric, Sorcerer, Psychic, Ranger (limite 3 card per turno). Integrazione e INDEX non iniziati. Dettaglio per classe: `docs/audit/STATO-FIX.md`.
- **Baseline**: suite/tsc/lint mai lanciati sull'unione dei branch.
- **Prossimo passo**: all'OK dell'utente avviare le card (attenzione: la card scarta `source_branch`, verificare che la sessione parta dal branch `claude/fix-<classe>-<hash>` della tabella); poi proporre le altre classi; poi ordine di merge, integrazione, `pf2e-checker`, `node scripts/audit-class.mjs --index`.

