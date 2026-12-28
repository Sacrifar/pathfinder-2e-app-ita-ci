# Report lotto P: penalità di stato non cumulative, CD del Negromante (2026-11-13)

Branch: `claude/buff-p-f50944` (base `fix/buff-seguiti`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito
Tutti e 3 i punti fatti, con test. `npx tsc -b` pulito, eslint pulito sui file toccati.

### Punto 1: penalità di stato condizione + buff non si sommano (vale la peggiore)
Regola PF2e implementata: la penalità di stato di una condizione (Spaventato, Infermo, Maldestro, Indebolito, Instupidito, Prosciugato, Affaticato) e una penalità di stato di un buff NON si sommano: vale la peggiore. Idem circostanza. Un bonus di stato (Eroismo) si somma alla penalità di stato (+1 e −1 = 0). Penalità senza tipo si sommano.

Helper centrale in `src/utils/conditionModifiers.ts`:
- `ConditionPenaltyParts { status, other }` + `NO_CONDITION_PENALTY` e i getter `get*PenaltyParts` (attacco, CD, CA, Percezione, salvezza, abilità, danno). `status` = parte di stato (già "peggiore fra Spaventato/Maldestro/…", Infiacchito/Maldestro solo sulle statistiche loro: nessun doppio conteggio); `other` = regole non di stato dei dati delle condizioni (es. Prono −2), trattata come circostanza. I vecchi `get*Penalty` restano e valgono `status + other`.
- `combineSelectedBuffs(buffsSelezionati, rune, condizione)`: unico punto dove si impilano bonus (il più alto per tipo, rune = bonus di oggetto che compete), penalità (la peggiore per tipo; la condizione entra nel pool "stato" / "circostanza") e senza tipo (si sommano).
- `getBuffBonus(..., condition?)` e `combineItemBonus(..., condition?)` prendono la penalità della condizione come ultimo parametro opzionale; `calculateActiveModifiers` usa lo stesso helper (campi `condition` e `penalty` del breakdown invariati, cambia il `total`).

Chiamanti aggiornati (tutti passano la condizione al posto di sommarla a parte):
- Colpo: `WeaponsPanel.tsx` (calcolo attacco) e `pf2e-math.ts` `calculateWeaponAttack`; danno arma `calculateWeaponDamage` (Indebolito + buff `damage` di stato: peggiore; Indebolito solo se danno basato su Forza).
- `pf2e-math.ts` `calculateSavingThrow`; `sheetStats.ts`: CA (`getAC`, anche con Sure-Footed), Percezione, abilità (`calculateSkills`: prima le penalità dei buff si SOMMAVANO di qualunque tipo, ora per tipo con la condizione nel pool di stato).
- Incantesimi: `spellRollModifiers.ts` (`calculateSpellAttackModifier`, `calculateSpellDCValue`; `getSpellAttackBuffBonus`/`getSpellDCBuffBonus` accettano la condizione; nuovi `getSpellAttackConditionParts`/`getSpellDCConditionParts`), Colpo Magico `magusSpellstrikeStrike.ts` (`getMagusSpellstrikeDC`; `getMagusSpellDC` resta senza condizioni, voluto per la CD dell'Eidolon), Colpo Magico Eldritch Shot passa già da `calculateSpellDCValue`.
- Esplosione/impulsi: `impulseRollModifiers.ts` `getImpulseAttackModifier`. Il danno dell'Esplosione usava già `aggregateTypedModifiers` con Indebolito come voce di stato: già corretto.
- Iniziativa: `initiativeSkill.ts`: la penalità dell'iniziativa vs penalità già compresa nell'abilità/Percezione usa ora le parti (stato / circostanza) e il valore "già incluso" è la peggiore per tipo, coerente con la nuova scheda.

Non toccati (fuori area o non applicabili): `classProficiency.ts` (esclusa dal brief: la CD di classe ha solo la penalità di condizione, non esistono buff `class-dc`), `damageBreakdown.ts` (mostra solo i bonus positivi per tipo, non somma penalità).

Prove (test): `conditionModifiers.test.ts` (helper), nuovo `penaltyStacking.test.ts` (Colpo, danno, incantesimo attacco/CD, Spellstrike del Magus, impulso, CA, Percezione, salvezza, abilità):
- Spaventato 2 + buff −1 di stato all'attacco → −2 (non −3)
- Spaventato 1 + buff −2 di stato → −2
- Spaventato 1 + buff −1 di circostanza → −2
- Eroismo +1 + Spaventato 1 → 0
- CA con Spaventato 2 + buff −1 di stato alla CA → −2
- Indebolito 2 + buff −1 di stato ai danni → −2

### Punto 2: CD e attacco del Negromante
`getNecromancerSpellStats` (`graveSpellEffects.ts`) ora passa da `calculateSpellDCValue`/`calculateSpellAttackModifier` (stesse regole delle altre CD). Test in `graveSpellEffects.test.ts`: Spaventato 1 → CD e attacco −1; Spaventato 1 + buff −2 di stato → −2; Eroismo +1 → attacco +1, CD invariata; la CD di salvezza degli effetti grave spell segue.
Scelta: il modificatore d'attacco dei thrall (`necromancerThrallModel.ts`, creature a parte) resta sul valore base, senza condizioni del Negromante (come l'Eidolon del Summoner nella CD del Magus).

### Punto 3: codice morto
Rimossa `calculateSpellDC` (e il suo helper `getSpellcastingKeyAbility`) da `pf2e-math.ts`; nessun chiamante, nessun test. `src/data/module/` non toccato.

## File
`src/utils/conditionModifiers.ts` (+ test), `src/utils/pf2e-math.ts`, `src/utils/sheetStats.ts`, `src/utils/spellRollModifiers.ts`, `src/utils/impulseRollModifiers.ts`, `src/utils/initiativeSkill.ts`, `src/utils/magusSpellstrikeStrike.ts`, `src/utils/graveSpellEffects.ts` (+ test), `src/components/desktop/WeaponsPanel.tsx`, nuovo `src/utils/penaltyStacking.test.ts`, questo report.

## Comandi eseguiti
- `npm install` + `npm run generate:pf2e-data` (+ `git checkout public/assets/themes`)
- `npx vitest run` mirato: `conditionModifiers`, `penaltyStacking`, `spellRollModifiers`, `impulseRollModifiers`, `sheetStats`, `initiativeSkill`, `magusSpellstrikeStrike`, `graveSpellEffects` e gli altri 62 test che importano i moduli toccati: verdi (vedi sotto l'esito finale)
- `npx tsc -b`: pulito; `npx eslint <file toccati>`: pulito

## Non verificato
- Nessun browser/dev server (come da brief). La schermata Colpi (`WeaponsPanel.tsx`) duplica il calcolo di `calculateWeaponAttack`: la logica è la stessa e provata via `calculateWeaponAttack`, ma il componente non ha un test proprio.
- Suite completa non lanciata (la fa il coordinatore).
- Le regole non di stato delle condizioni (`other`: Prono, Fuori guardia…) sono trattate come circostanza: se un dato di condizione avesse una penalità senza tipo (non di circostanza), nel caso raro di un buff di circostanza negativo sulla stessa statistica si prenderebbe la peggiore anziché la somma.
- Il `NecromancerModal.tsx` (non in area) mostra l'attacco come `+{spellAttack}`: con una penalità diventa "+-1". Da correggere in un lotto successivo (formato con segno).
- `calculateSkills` non filtra i buff condizionali (`condition`) come fanno gli altri selettori: comportamento preesistente, non toccato.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → Combattimento → riga di un'arma: aggiungi la condizione Spaventato 2 e un buff personalizzato "−1 di stato all'attacco": "Tira attacco" deve mostrare il bonus base −2 (non −3). Con buff "−1 di circostanza" e Spaventato 1: −2.
2. Scheda (CA, Percezione, salvezze, abilità): Spaventato 2 + buff "−1 di stato" alla statistica → la statistica scende di 2 (non 3). Eroismo +1 di stato + Spaventato 1 → invariata.
3. Incantesimi: stesso test su attacco e CD mostrati nell'intestazione degli incantesimi.
4. Cineticista, Esplosione Elementale: Spaventato 2 + buff "−1 di stato all'attacco" → −2.
5. Negromante: Spaventato 1 → CD e attacco nella scheda del Negromante scendono di 1 (l'attacco compare come "+-1": segnalato sopra).
6. Mago/Magus Colpo Magico: CD mostrata con Spaventato + buff "−1 di stato" alla CD → −2.

## Aggiunta (autorizzata dal coordinatore): segno dell'attacco nel modale del Negromante
`NecromancerModal.tsx` mostrava `+{valore}` ("+-1" con una penalità). Nel progetto non c'è un formatter condiviso (solo copie locali `formatModifier` nei componenti), quindi ho aggiunto la funzione pura `formatSignedModifier` in `graveSpellEffects.ts` (test in `graveSpellEffects.test.ts`: 7 → "+7", 0 → "+0", −1 → "-1") e l'ho usata per l'attacco con incantesimo e per l'attacco del Colpo del thrall nel modale. File: `NecromancerModal.tsx`, `graveSpellEffects.ts`, `graveSpellEffects.test.ts`. Da ricontrollare nel browser (1440 e 375 px): Negromante con Spaventato 1 → riga "Attacco incantesimo" mostra "-1" e non "+-1".

## Correzione dopo la revisione opus: regole dei dati delle condizioni instradate per `rule.type`
Difetto: le regole lette dai dati (attack/ac/saving-throw/perception) finivano tutte nella parte "circostanza". Ora `calculateConditionPenalties` le instrada per `rule.type` (`addTypedRulePenalty`): `status` → campi di stato (`statusAttack`, `statusAC`, `statusSave`, `statusPerception`, nuovi quelli non esistenti; peggiore), `circumstance` → `attack`/`ac`/`savingThrow`/`perception` (peggiore), altro (untyped/item) → nuovi `untyped*` (si sommano). `ConditionPenaltyParts` ha il campo opzionale `untyped`, che entra nel pool "senza tipo" di `combineSelectedBuffs` e nelle somme dei getter semplici. Il loader assegna "stato" alle regole senza tipo; nei dati nessuna regola su questi selettori è senza tipo.
Test (`conditionModifiers.test.ts`): Accecato (Percezione −4 di stato) + Spaventato 2 → −4 (non −6); Accecato + buff −1 di circostanza alla Percezione → −5; Impreparato (CA −2 circostanza) + buff −1 di circostanza alla CA → −2 (non −3), con buff −1 di stato → −3; Prono + buff −1 di circostanza all'attacco → −2; untyped si somma.
Non toccato (loader, fuori area): le regole Foundry con selettore a elenco (Assordato, Privo di sensi: `['perception','skill-check']`, `['ac','perception','reflex']`) vengono lette come selettore 'all' perché `String(array)` non coincide con nessun caso: bug preesistente del loader (pf2e-loader.ts ~960), da segnalare.

## Decisioni richieste
Nessuna.
