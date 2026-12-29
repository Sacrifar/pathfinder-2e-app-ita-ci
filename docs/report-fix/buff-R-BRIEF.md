# Brief lotto R: danni di armi e impulsi (Indebolito, Consume Power, formula @Damage) (2026-11-13)

Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Contesto: `docs/report-fix/analisi-buff.md` (decisione utente: si seguono le regole per buff e debuff, su ogni tiro per i danni; stesso tipo non cumulativo, vale il più alto/la peggiore), `docs/report-fix/buff-B.md` (lotto Cineticista già unito). Leggi la descrizione completa di ogni talento/condizione nel JSON prima di implementare.

## Punto 1 (bassa): Indebolito sui danni senza Forza
`src/utils/damageBreakdown.ts` legge `character.conditions` e applica Indebolito (Enfeebled) anche ai danni che non aggiungono la Forza. Regola: Indebolito dà una penalità di stato ai tiri per i danni basati sulla Forza. Verifica come il resto dell'app lo applica (`conditionModifiers.ts`, `getDamagePenalty` con caratteristica) e allinea `damageBreakdown.ts` (niente doppio conteggio).
Prove (test): Indebolito 2, arma da mischia con For → danno −2; arma a distanza senza For (o Accurata con Des ai danni, se l'app la gestisce) → danno invariato.

## Punto 2 (bassa): Consume Power solo sull'Esplosione
Consume Power (`src/data/pf2e/feats/class/kineticist/level-6/consume-power.json` e `feat-effects/effect-consume-power.json`) oggi entra solo nel danno dell'Esplosione; leggi il testo e, se il talento vale anche per gli altri impulsi di metallo con danno (o per quelli indicati), applicalo lì con lo stesso pool di stato del lotto B (vale il più alto, Inno compreso). Se il testo lo limita all'Esplosione, lascia così e scrivilo nel report.
Prove (test): con Consume Power attivo, un impulso di metallo con `@Damage` riceve il bonus previsto dal testo; con Inno +1 di stato non si sommano due bonus di stato.

## Punto 3 (bassa): buff sommato all'ultima parte `@Damage`
Nella formula mostrata (e nel tiro) degli impulsi con più parti `@Damage`, il bonus/penalità ai danni finisce sull'ultima parte, anche se è il danno persistente. Regola: i modificatori ai danni si applicano al danno iniziale, non al persistente (salvo indicazione del testo). Correggi in `src/utils/impulseRollModifiers.ts` (e `ImpulsePanel.tsx` se la formula mostrata si costruisce lì) scegliendo la prima parte non persistente.
Prove (test): impulso con "2d6 fuoco + 1d4 fuoco persistente" e buff +1 di stato ai danni → "2d6+1 fuoco" e "1d4 persistente" invariato.

## File
Modificabili: `src/utils/damageBreakdown.ts`, `src/utils/impulseRollModifiers.ts`, `src/utils/kineticistBlast.ts`, `src/components/desktop/ImpulsePanel.tsx`, i rispettivi `*.test.ts`, `src/i18n/en.ts`/`it.ts` solo se servono stringhe nuove. Esclusi (altri lotti in parallelo): `src/data/pf2e-loader.ts`, `src/utils/conditionModifiers.ts`, `src/utils/situationalEffects.ts`, `src/utils/situationalToggles.ts`, `src/components/desktop/CustomBuffModal.tsx`, `src/components/desktop/SpellRow.tsx`, `src/utils/spellRollModifiers.ts`, `src/utils/psychicUnleashPsyche.ts`, `src/utils/sorcererPotency.ts`. Se ti serve un file fuori elenco, finisci il resto e scrivimi.
Worktree DEDICATO (base `fix/buff-seguiti-2`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-seguiti-2 --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-R.md` nel tuo worktree (esito, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con branch e SHA.
