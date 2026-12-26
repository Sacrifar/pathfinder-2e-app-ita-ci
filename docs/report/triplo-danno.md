# Triplo danno (×3)

## Esito
Fatto. Branch `claude/intelligent-meitner-75a8fb`, commit `aeef21cd6` (più il commit del report). Nessun push.

## File e comportamento
Accanto a ogni tasto «Critico» del danno c'è «Triplo (×3)»: stesso percorso del critico (conta come colpo: extra «solo su critico», letale/fatale, tick «metà se manchi» spesi, schizzo mai moltiplicato, persistente moltiplicato come nel critico), ma fattore 3. Il critico resta ×2 (test esistenti verdi).

Calcolo condiviso: il booleano «critico» resta (decide cosa è un colpo); il fattore è un parametro separato `2 | 3` (default 2).
- [diceFormula.ts](../../src/utils/diceFormula.ts): `doubleDamageFormula(f, factor)`, tipo `DamageFactor`.
- [weaponCriticalDamage.ts](../../src/utils/weaponCriticalDamage.ts): `weaponCriticalDamage(input, factor)`, `formatMultipliedTitle` (titolo «(…)×3 + dado letale»).
- [gmSessionMonsterRolls.ts](../../src/services/gmSessionMonsterRolls.ts) + [types/dice.ts](../../src/types/dice.ts) + [rollFrom3DResults.ts](../../src/utils/rollFrom3DResults.ts): `doubleRollTotal`/`criticalRoller` col fattore; nuovo campo `DiceRoll.damageFactor?: 3` (assente = ×2) così il ricalcolo dopo i dadi 3D e il tiro condiviso in sessione restano ×3 (nessuna whitelist di campi in Firestore).
- [impulseRollModifiers.ts](../../src/utils/impulseRollModifiers.ts), [impulseDamageTitle.ts](../../src/utils/impulseDamageTitle.ts), [weaponDamageLabel.ts](../../src/utils/weaponDamageLabel.ts), [classFeatureStrikes.ts](../../src/utils/classFeatureStrikes.ts), [situationalEffects.ts](../../src/utils/situationalEffects.ts): fattore nei titoli, nelle note tipate e nell'etichetta «(Triplo ×3)».
- UI: [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx) (arma/Colpi concessi, impulsi con tiro per colpire, incantesimi con tiro per colpire), [GMMonsterStatBlock.tsx](../../src/components/desktop/GMMonsterStatBlock.tsx) (Colpo del mostro e persistente), [BarbarianBlastCards.tsx](../../src/components/desktop/BarbarianBlastCards.tsx) (solo blast con tiro per colpire). Etichette con parti chiave localizzate (chat GM).
- **Decisione del coordinatore (revisione): il ×3 vale solo per i colpi critici con tiro per colpire.** Tolto dove il «critico» è il fallimento critico di un tiro salvezza: `DragonetBreathCard` (tornato com'era), blast del Barbaro con `kind 'save'`, impulsi `impulseType 'damage'` (a tiro salvezza). Chiave `dragonet.tripleFail` rimossa.
- Testi IT/EN in `en.ts`/`it.ts`: `gm.rollTriple*`, `gm.tripleResult`, `weapons.triple*`, `barbarian.blastRollTriple/blastTripleDamage`.
- Promemoria persistente dei Colpi ([weaponOptionalModifiers.ts](../../src/utils/weaponOptionalModifiers.ts)): è un testo calcolato prima di sapere quale tasto si preme, quindi dice entrambi i numeri: «(2d4+4 con un colpo critico; 3d4+6 con il Triplo ×3)». Note Monaco/Exemplar non toccate (stesso limite, solo ×2).
- GM: la nota inline del Critico sta subito dopo il Critico («dopo il raddoppio»); il Triplo ha la sua nota (`gm-crit-note gm-triple-note`: «dopo la moltiplicazione ×3» + nota fatale `gm.rollCriticalFatalNote`, anche nel title).

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`, `npm ci --ignore-scripts` nel worktree (mancavano happy-dom e qrcode-generator).
- Test mirati (diceFormula, rollFrom3DResults, gmSessionMonsterRolls, GMMonsterStatBlock, criticalDamageRules, impulseDamageTitle, impulseRollModifiers, weaponDamageLabel, GlobalDiceDisplay.finalizzatori e .triplo): verdi (286 test).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (4 warning react-refresh preesistenti).
- Suite completa (`vitest run`, 3 fork): 1101 file verdi su 1102; l'unico rosso era `GlobalDiceDisplay.spellTitle.test.ts` (conta i titoli incantesimo via `spellRollTitleFormula`: ora 3 con il Triplo), corretto e riverde. Esclusi dalla suite principale i file `test:isolated`, non rilanciati.
- `check:delegato --base 6ea215969 --audit`: area, residui, stili, i18n, dati, tsc, eslint, fixture QA, audit (435 test) verdi; l'unico KO era lo stesso test spellTitle (sopra). Dopo la correzione rilanciato senza `--audit`.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/components.css` subito dopo `.weapon-actions-grid` (è il file dei componenti condivisi della finestra dadi; la regola a 2 colonne per telefono sta più sotto nello stesso file e, a parità di specificità, viene dopo e vince).
- Elementi toccati: `.weapon-actions-grid:has(> .triple-btn)` (griglia della finestra dadi di arma, impulso con tiro per colpire, incantesimo con tiro per colpire). Regola: 6 colonne solo se la griglia ha il tasto Triplo; senza Triplo restano 5 (verificato: 68,6 px × 5 a 375, 5 colonne invariate a desktop).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| griglia arma (Pugno): colonne | 5 col, Triplo da solo sulla 2ª riga | 6 col, 119,5 px, una riga | 2 col da 154 | 2 col da 154 (invariato) |
| tasto Triplo (×3) | 143×24 (riga 2) | 113×27 (stessa riga di Critico) | 143-146×21 | 143×21 (identico anche togliendo la regola) |
| tasti Attacco/Danno/Critico | 143×28 | 113×27 | 146×27 | 143-146×27 |
| scrollWidth/clientWidth | 1440/1440 | 1440/1440 | 375/375 | 375/375 |

- Le altezze a 375 (21-27 px) dipendono dal pannello della finestra dadi alto 756 di 812 px che comprime le righe; sono uguali con e senza la nuova regola (provato cancellando la regola nel browser). Il valore 44 della prima misura veniva da un pannello con meno contenuto.
- Impulso e incantesimo: stesse classi e stessa regola, non aperti a mano (nessun personaggio di prova con impulsi/incantesimi d'attacco): coperti dai test DOM (tasto presente solo con tiro per colpire).
- GM (blocco mostro, Mangy Wolf): Triplo va a capo sotto «Tira danno», come richiesto (nessuna regola nuova), nessuno scroll.
- Tiro triplo: etichetta «Tiro del danno: Pugno () (Triplo ×3)» (il «()» vuoto c'è anche nel Critico, preesistente).

### Prova nel browser del blocco del mostro (GM > Archivio creature, Mangy Wolf, senza login)
- Tasto «Triplo (×3)» accanto a «Critico»: a 1440 e a 375 va a capo su una seconda riga (104×44), ordine corretto, nessuno scroll orizzontale (scrollWidth = clientWidth).
- Clic su Triplo: risultato «Triplo: 21 (×3)» (7×3) mostrato accanto al Colpo.
- Test DOM `GMMonsterStatBlock.triplo.dom.test.tsx`: clic reali su Colpo (letale d10: (1d8+4)×3 + d10 = 46, `damageFactor 3`, `undoubledDice 1`) e persistente (×3), il Critico resta ×2.

## Da ricontrollare nel browser
- Impulso del Cinetista (Esplosione/Colpo) e incantesimo con tiro per colpire: griglia a 6 colonne a 1440 e a 2 a 375 (stessa regola dell'arma, provata solo sull'arma); carte del Barbaro con tiro per colpire (Triplo presente) e a tiro salvezza (assente): non aperte a mano.
- Le «forme di battaglia» ([BattleFormTab](../../src/components/desktop/BattleFormTab.tsx)) tirano il danno direttamente e non hanno un tasto Critico: nessun Triplo aggiunto lì (nessun critico da imitare).

## Non verificato
Il tiro con dadi 3D reali (in test Math.random=0 e senza 3D).

## Decisioni per il coordinatore
- Ho cambiato un'aspettativa di un test esistente: `GlobalDiceDisplay.spellTitle.test.ts` conta i titoli via `spellRollTitleFormula` (2 → 3, Danni + Critico + Triplo). Test strutturale, nessun comportamento cambiato. Anche `weaponFormulaRules.test.ts` ora controlla il prefisso del promemoria persistente (il testo ha in coda il numero ×3).
- Chiuse con la revisione: griglia a 6 colonne (CSS), carte a tiro salvezza senza Triplo, nota fatale e nota inline del Triplo, promemoria persistente ×3.

## Advisor
2 consultazioni. Prima del calcolo: ha imposto `damageFactor` per il ricalcolo 3D (altrimenti tornava ×2), i titoli/note con «×2» scritto a mano e l'inventario completo dei tasti. Prima di consegnare: ha chiesto il test DOM sul GM e la prova nel browser del blocco del mostro, le correzioni a questo report e i test ×3 su impulso/note tipate (fatti).

## Lezioni
- Candidato hook: `(npx vite … &)` o `sleep` + attesa log per il dev server → `run_in_background` direttamente sul comando `npx vite --port N --strictPort` (il processo con `&` viene ucciso; era già scritto).
- Candidato hook: `pgrep` in un loop di Monitor → non esiste in Git Bash; aspetta la fine del background con la notifica o con `grep` sul file di output.
- Lezione nuova: docs/lezioni/test-tipi-lint.md — `vitest run --changed <ref>` fallisce sul `.d.ts` generato (`pf2e-data.generated.d.ts`): per i test dei file toccati elenca i file a mano; un worktree nuovo senza `node_modules` proprio non ha `happy-dom`/`qrcode-generator` (il junction/parent è vecchio): `npm ci --ignore-scripts` nel worktree prima dei test DOM.
