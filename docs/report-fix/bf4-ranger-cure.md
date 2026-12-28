# BF4: Ranger addestrato in Natura (B377) + cure che svegliano da Privo di sensi (B320)

## B377: già corretto, nessuna modifica
Esito: **già risolto** dal commit `3688834f` (già antenato di `lavoro/seguiti-registro`; report `docs/report-fix/b377-ranger-natura.md`). Il registro lo dava ancora "aperto": serve solo aggiornare la riga (file fuori dalla mia area: lo fa il coordinatore).
- Frase del manuale (Player Core r. 11953-11954): il Ranger è addestrato in Natura e Sopravvivenza; col Vindicator Religione al posto di Natura.
- Verificato nel codice: `classRankUpgradeSkills` (`pf2e-loader.ts:1248`) legge l'`ActiveEffectLike` di `ranger.json` e `getClassTrainedSkills` (`classTrainedSkills.ts`) toglie Natura al Vindicator. `src/utils/__reference__/specs/ranger.ts` non contiene più la known `skill:nature` (già tolta). Nessun file `ranger*.ts` in `src/audit`.
- Prova: `classTrainedSkills.test.ts` (16 test) verde: Ranger 1 → Natura e Sopravvivenza addestrate, 4 + Int abilità libere (il «6 con Int 0» della nota non è confermato: la classe dà 4 abilità aggiuntive, non 6; con Int 0 ne restano 4, 5 con Int +1; il numero 5/6 del registro conteggiava Natura tra le scelte); Vindicator → Religione + Sopravvivenza, Natura no.

## B320: corretto
Causa: `restoreHitPoints` a 0 → ≥1 PF già toglieva Morente e Privo di sensi (test esistenti), ma `applyTreatWounds` e `addHealing` (Necromante) non passavano `event`: un PG con Privo di sensi e PF > 0 (a PF massimi, "dorme") non si svegliava con la cura (PC p. 412: «You receive healing other than natural healing» / «You take damage»).
- `src/utils/treatWounds.ts`: `event: 'healing'` su successo, `'damage'` su fallimento critico (danni subiti), nessun evento sul fallimento semplice.
- `src/utils/necromancerThralls.ts` (`addHealing`, usata da Reclaim Power): `event: 'healing'`.
- Altre guarigioni già usavano `event` (HP manager desktop/mobile); `RestModal` usa `naturalHealing` di proposito (il riposo non sveglia).

## Test
- `treatWounds.test.ts` (3 nuovi): a 0 PF cura riuscita → PF > 0, niente Privo di sensi (Prone staccato resta); a PF massimi con Privo di sensi → svegliato; fallimento critico (PF > 0) sveglia, fallimento semplice no.
- `necromancerThralls.test.ts` (1 nuovo): Reclaim Power a PF massimi con Privo di sensi → svegliato.
- Comandi: `npx vitest run src/utils/treatWounds.test.ts src/utils/necromancerThralls.test.ts src/utils/classTrainedSkills.test.ts` → verdi; `npx tsc -b` pulito; eslint sui 4 file toccati: 0 errori.

## NON verificato
- `npm run audit:effects` (audit non toccato), suite completa, browser.

## Da ricontrollare nel browser
- PG con Privo di sensi a PF massimi (condizione aggiunta a mano): Curare ferite riuscito → Privo di sensi sparisce (resta Prone).
- PG a 0 PF Privo di sensi: Curare ferite riuscito → PF > 0, niente Privo di sensi.
- Necromante con Reclaim Power e Privo di sensi: l'uso toglie la condizione.
