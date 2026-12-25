## 2026-11-03 (delega Codex: iniziativa con abilità alternative)

- **Obiettivo**: scelta dell'abilità per l'iniziativa (Rogue Stealth/Deception e altre fonti verificate sui manuali), integrata nella sessione GM/remote.
- **Responsabile**: Codex (`gpt-6.1-sol`, high), brief in `.codex-prompt-initiative.md` (file temporaneo, da rimuovere a fine lavoro); coordinatore per la revisione.
- **File assegnati**: nuovo `src/utils/initiativeSkill.ts`(+test), `CombatColumn.tsx`, `MobileInitiativePanel.tsx`, `gmSession*.ts`, tabelle iniziativa, tipi, i18n.
- **Modifiche non committate presenti (di chi)**: coordinatore (UI mobile swipe, icone azione, ordine slot planner, card impulsi: ImpulsePanel, LevelSidebar, levelSections, MobileCharacterSheet, i18n, css, actionIcons).
- **Stato**: a metà (Codex in corso).
- **Prossimo passo**: rivedere diff e report di Codex, poi suite completa, tsc, lint.

## 2026-11-03 (esito Codex: iniziativa con abilità alternative)

- **Obiettivo**: scelta persistente dell'abilità d'iniziativa, calcolo condiviso desktop/mobile, dado fisico, metadati e visualizzazione nella sessione GM.
- **Responsabile**: Codex per implementazione e test mirati; coordinatore per revisione e QA integrata.
- **File assegnati / modificati**: `initiativeSkill.ts` e test, `useInitiativeRoll.ts`, `InitiativeSkillSelector.tsx`, `InitiativeRollControls.tsx`, CombatColumn, DesktopCharacterLayout, MobileCharacterSheet (edit mirati), MobileInitiativePanel, SessionPanel, SheetInitiativePanel, gmSession, gmSessionLogic e test, tipi character/dice, useDiceRoller, optionalRollStore e test, sheetStats, sole aggiunte i18n; report `docs/INITIATIVE-SKILLS.md`.
- **Modifiche non committate presenti (di chi)**: Codex sui file indicati sopra; preservate quelle del coordinatore a ImpulsePanel, LevelSidebar, levelSections, MobileCharacterSheet, i18n, desktop.css, mobile-character-sheet.css, actionIcons e HANDOFF preesistente. Durante il lavoro sono comparsi anche TopBar, FreeDiceRoller, relativo test/CSS: altra sessione, non toccati.
- **Stato**: implementazione finita; compilazione completa bloccata dall'accesso a useLanguage.tsx; browser e Firebase reale non verificati. Nessun commit.
- **Baseline**: 2026-11-03, commit `d70fb322`; `git status --short` iniziale: HANDOFF, ImpulsePanel, LevelSidebar, levelSections, MobileCharacterSheet, en/it, desktop.css, mobile-character-sheet.css, actionIcons modificati e brief non tracciato. `rg` riportava già accesso negato a `src/hooks/useLanguage.tsx`. Prima verifica mirata su sessione/store: 27 test verdi. Nessun lint o suite completa eseguiti, secondo il brief specifico.
- **Verifiche finali**: `npm.cmd test -- --run src/utils/initiativeSkill.test.ts src/services/gmSessionLogic.test.ts src/utils/optionalRollStore.test.ts src/utils/sheetStats.test.ts src/utils/conditionModifiers.test.ts src/utils/situationalEffects.test.ts`: 84/84 verdi. Dopo l'ultima modifica al costruttore puro del risultato manuale, rieseguito initiativeSkill: 24/24 verdi. `npx.cmd tsc -b`: TS6053 sul file inaccessibile useLanguage.tsx. Diagnostica TypeScript parziale dei file leggibili senza ulteriori errori nei file dell'iniziativa; non equivale a tsc completo. `git diff --check` senza errori.
- **Decisioni / limiti**: nessuna decisione richiesta. Off-guard e altri effetti successivi al tiro esclusi perché fuori dal calcolo d'iniziativa. Fonti integrate e fonti trovate senza automazione specifica elencate in `docs/INITIATIVE-SKILLS.md`. La scelta del tomo esemplare richiede conferma esplicita perché il modello degli implementi non la distingue.
- **Prossimo passo**: rivedere diff e report, ripetere tsc dopo il ripristino dell'accesso a useLanguage.tsx; QA desktop/mobile, dado fisico e sessione remota. Il brief temporaneo è conservato per la revisione del coordinatore.

