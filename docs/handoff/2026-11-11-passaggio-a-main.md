## 2026-11-11 (coordinatore: passaggio a `main`)
- Il checkout è passato su `main`, allineato a origin/main. I branch `chore/audit-class-script` e `integrazione/fix-classi` erano antenati/indietro: non servono più come branch di lavoro.
- **Regola**: un solo branch di lavoro (`main`); niente nuovi worktree/branch senza richiesta dell'utente.
- **Modifiche non committate presenti** (3 sessioni di fix, ri-applicate con `git apply --3way`):
  - fix Monk Dedication / skill duplicate: `featPlanChoices.ts`, `featSkillGrants.ts`, `fistStrike.ts`, `fistStrike.test.ts`, test `featPlanChoices.monkDedication.test.ts`;
  - ordine alfabetico dei picker: `featPlanChoices.ts`, `featurePlanChoices.ts`, `fighterCombatFlexibilityPlan.test.ts`;
  - Battlefield Surveyor opzionale: `classFeatureChoices.ts`, `initiativeSkill.ts`, `situationalEffects.ts`, `battlefieldSurveyor.test.ts` (rimossa da `classFeatureChoices.ts` la riga di main che azzerava il predicato e ne faceva un buff sempre attivo).
- Preesistenti non nostri: `.claude/skills/`, `docs/audit/STATO-FIX.md`, `docs/ux-reports/`.

