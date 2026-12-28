## 2026-11-07 (unione Wizard)

- **Obiettivo**: unire il Wizard (`claude/fix-wizard-2-21fad7`, d4601aa0) in `integrazione/fix-classi`.
- **Responsabile**: coordinatore (sessione ripresa); conflitti risolti a mano.
- **File toccati**: RestModal, SpellsPanel, character.ts, classSpellExtras, preparedSlots (conflitti); audit wizard.
- **Stato**: finito, merge `835ba269`. Wizard D 10 (fuori ambito) / P 1 (Spell Combination). Non archiviate le sessioni fix-wizard-2, wizard-ripresa, wizard-ripresa-3 (attendono OK utente).
- **Baseline**: tsc 0; lint 0 errori / 122 warning; test 268 file / 2847 verdi; isolati 16/16. Nessun test rosso.
- **Non verificato**: UI Wizard nel browser (secondo incantesimo nello slot, Spell Blending, curriculum); rilettura diff dei conflitti in SpellsPanel.
- **Prossimo passo**: OK utente per archiviare le sessioni Wizard; poi rilettura D/P Sorcerer e Alchemist, nuovo giro classi o QA browser.

## 2026-11-07 (fine budget coordinatore)

- **Obiettivo**: audit/fix classi su `integrazione/fix-classi` (HEAD `b4f04f17` + questo commit docs).
- **Integrati nel giro**: Wizard, Sorcerer (lacune residue), Druid, Necromancer, Thaumaturge, Champion, Psychic, Oracle, Exemplar. Controlli verdi a b4f04f17: tsc 0, lint 0 errori/122 warning, 278 file/2962 test, isolati 16/16.
- **D chiuse come B su decisione utente**: Thaumaturge (14, adepto/paragone) e Wizard (10, Runelord/War Mage). Voci 'gestite al tavolo' promosse ad A in Necromancer, Psychic, Oracle: rilettura a campione proposta, non fatta.
- **In corso**: sessione fix-qa-bug (local_e0c42e42-1d34-43fb-afdc-b1f88e3c3461, worktree proprio da integrazione/fix-classi) per i bug del QA: crash Oracle senza Mystery (alto), Shield mancante nei Thaumaturge implement, activeMutagen mai letto, i18n varie, Crossblooded Blood Magic, Cast di Spell Combination. NON ancora unita.
- **QA browser**: report parziale in `claude/zealous-bartik-dc7cf7` (docs/ux-reports/qa-browser-classi.md); sessione qa-browser-classi (local_003cbbf7-a97f-4026-a7ff-bcdd655d8b8c) ferma; 'non provato' elencato nel report.
- **Non fatto**: Witch, Swashbuckler, Gunslinger, Rogue, Fighter, Guardian, Commander, Runesmith; rilettura diff dei conflitti in SpellsPanel; archetipi (`claude/audit-archetypes-2-c240c3`); nessun push/deploy (produzione ferma a a089175e).
- **Prossimo passo**: leggere il report di fix-qa-bug, unire dopo controlli completi e OK utente, riprendere il QA sul 'non provato', poi nuovo giro classi.

