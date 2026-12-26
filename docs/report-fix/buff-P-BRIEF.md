# Brief lotto P: penalità di stato non cumulative, CD del Negromante (2026-11-13)

Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Contesto: `docs/report-fix/analisi-buff.md` (decisione utente in cima: si seguono le regole per buff e debuff, penalità dello stesso tipo non cumulative: vale la peggiore).

## Punto 1 (alta): penalità di stato da condizioni + buff negativi di stato
Oggi le penalità di stato delle condizioni (Spaventato, Nauseato, Stupefatto, Infiacchito, Maldestro, Affaticato: `ConditionPenalties` in `src/utils/conditionModifiers.ts`) e i buff negativi di tipo `status` (buff personalizzato "-2 di stato all'attacco", effetti della libreria) si SOMMANO. Regola PF2e: penalità dello stesso tipo non si sommano, vale la peggiore (le penalità di circostanza idem fra loro; quelle senza tipo si sommano).
Fix centrale in `conditionModifiers.ts`: un helper unico che dato (penalità di stato della condizione, buff del selettore) restituisce il totale corretto (bonus di stato migliore + peggiore penalità di stato fra condizione e buff, idem circostanza), usato da `calculateActiveModifiers` e dai punti che oggi sommano `getBuffBonus(...)` + `get*Penalty(...)`. Trova i chiamanti (grep `getBuffBonus`, `combineItemBonus`, `getAttackPenalty`, `getDCPenalty`, `getDamagePenalty`, `getSavePenalty`, `getSkillPenalty`, `getACPenalty`, `getPerceptionPenalty`): almeno `WeaponsPanel.tsx`, `spellRollModifiers.ts`, `impulseRollModifiers.ts`, `sheetStats.ts`, `pf2e-math.ts`, `magusSpellstrikeStrike.ts`, `eldritchShotStrike.ts`, `damageBreakdown.ts`. Attenzione: Infiacchito/Maldestro valgono solo su certe statistiche; non conteggiare due volte.
Prove attese (test): Spaventato 2 + buff "-1 di stato all'attacco" → attacco −2 (non −3); Spaventato 1 + buff "-2 di stato" → −2; Spaventato 1 + buff "-1 di circostanza" → −2; Eroismo +1 + Spaventato 1 → 0; CD di classe e CA con Spaventato 2 + buff "-1 di stato alla CA" → CA −2. Stessi casi su Colpo (WeaponsPanel/total), incantesimo (attacco e CD), Esplosione Elementale.

## Punto 2 (media): CD del Negromante
`getNecromancerSpellStats` in `src/utils/graveSpellEffects.ts:~107` ignora condizioni e buff. Applica le stesse regole delle CD/attacchi degli incantesimi (`calculateSpellDCValue`/`calculateSpellAttackModifier` in `spellRollModifiers.ts`). Prova: Negromante con Spaventato 1 → CD e attacco −1; Eroismo → attacco +1.

## Punto 3 (bassa): codice morto
`calculateSpellDC` in `src/utils/pf2e-math.ts:~518` non è chiamata da nessuno: rimuovila (e i suoi test, se ci sono). NON toccare `src/data/module/`.

## File
Modificabili: `src/utils/conditionModifiers.ts`, i chiamanti elencati al punto 1 (e altri che trovi sommando penalità di stato), `src/utils/graveSpellEffects.ts`, `src/utils/pf2e-math.ts`, i loro `*.test.ts`. Esclusi (altro lotto in parallelo): `src/utils/barbarianRageBlasts.ts`, `src/utils/recalcModifiers.ts`, `src/components/desktop/ImpulsePanel.tsx`, `src/utils/classProficiency.ts`. Se ti serve uno di questi, finisci il resto e scrivimi.
Worktree DEDICATO (base `fix/buff-seguiti`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-seguiti --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-P.md` nel tuo worktree (esito, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con branch e SHA.
