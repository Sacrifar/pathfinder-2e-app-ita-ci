## 2026-11-01 (checkpoint a fine budget)

- **Obiettivo**: dedication con scelte per tag (Bard, Barbarian, Gunslinger, Inventor, Psychic, Swashbuckler, Witch patron, Champion, Kineticist, Thaumaturge); effetti della muse per dedication.
- **Responsabile**: coordinatore (sessione principale).
- **File assegnati**: `src/utils/featChoiceParsing.ts`, `src/utils/featChoiceParsing.test.ts`.
- **Modifiche non committate presenti (di chi)**: Codex sulle opzioni per tag in `featChoiceParsing.ts` e test (35/35 verdi). Nessun commit.
- **Stato**: a metà. Opzioni per tag fatte; effetti della muse per dedication (feat, focus, incantesimi) NON iniziati. Il grant `item:tag` viene ancora saltato in `parseFeatGrants`: va verificato che le muse ricevano le feat/incantesimi.
- **Baseline**: `tsc -b` ok; test `featChoiceParsing` e `prereqValidator` verdi. Suite completa e lint non rieseguite dopo queste modifiche. Commit `4fc42ff8` (Nephilim Eyes + Bard muse) senza suite completa.
- **Rischi aperti**: Champion: predicati holy/unholy non esposti come roll option. Mortal Herald (`deity`) e Jalmeri (`item:trait:monk`) non verificati. Non verificato nel browser.
- **Prossimo passo**: sonnet sugli effetti della muse per dedication (classGrantedFeats / focusCalculator / recalculateCharacter), poi suite completa, tsc, lint, commit.

