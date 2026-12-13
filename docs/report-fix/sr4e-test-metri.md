# SR4e: test IT rimasto in piedi dopo «metri in italiano»

**Esito**: fatto. `npx vitest run src/components/desktop/PlanChoiceModal.test.tsx` verde (11/11).

**File modificato**: `src/components/desktop/PlanChoiceModal.test.tsx` (solo test).

**Causa**: i «10 ft» non erano scritti nel test: l'atteso IT veniva da `getKineticistGateElementDescriptionIt('air')` (testo sorgente in piedi), mentre `kineticistPlanChoices.ts` ora lo passa da `convertFeetInItalianText` (→ «3 m»). L'atteso ora applica lo stesso `convertFeetInItalianText` e, in IT, verifica che contenga «3 m».

**Altri test con «ft»**: provati 20 file candidati (IT o con testi misti). Tutti verdi tranne `src/utils/geomancerAttunement.test.ts` (4 rossi: «aquatic: expected false to be true» su `getTerrainEffectDef`): non c'entra con «ft»/metri (libreria effetti Geomancer), probabile lavoro in corso di altra sessione nel worktree condiviso; non toccato. Le restanti occorrenze di «ft» nei test sono in aspettative inglesi o in test della conversione stessa.

**Non verificato**: suite completa, tsc, lint (compito del coordinatore).
