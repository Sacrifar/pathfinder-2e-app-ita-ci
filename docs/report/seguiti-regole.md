# Seguiti regole (ondata 3): Mindfog Aura e bombe con ABP

Branch `claude/seguiti-regole` (base `lavoro/migliorie-6`).

## Esito

- Punto 1 (Mindfog Aura): **corretto**. Nessun'altra capacità dei lotti tradotti perde una distanza o un numero.
- Punto 2 (bombe con ABP): **nessuna modifica al codice**, decisione del coordinatore (vedi §2).

## 1. Mindfog Aura (corretto)

- **Difetto**: nel lotto 1 del bestiario (`src/data/i18n/creatures-bestiary-texts/lotto-1.it.json`) la traduzione di «Mindfog Aura» (seugathi) omette la portata «20 feet».
- **Test rosso prima**: `creatureTextGuards.test.ts` («i testi di capacità di tutti i lotti…») teneva un'eccezione nota per questa sola voce. Tolta l'eccezione, il test diventa rosso con `Mindfog Aura: misura in piedi nell'originale senza una misura in metri nell'italiano`.
- **Fix**: aggiunto «6 m.» dopo «(Mentale)», come le altre aure del lotto («(Aura, Emozione, Paura, Mentale) 27 m.»). 20 ft = 6 m (il brief scrive «6 metri»; il lotto usa la forma abbreviata «m»).
- **Resa all'app**: i file `lotto-*.it.json` sono la sorgente anche dell'app (il plugin `creature-texts-compact` li comprime al volo; `src/data/generated/creatures/` è ignorato da git: nulla da rigenerare). Nuovo test in `creatureTextGuards.test.ts`: `loadSummonTexts()` + `summonTextIt(<en>)` dà «(Mentale) 6 m. Una creatura…».
- **Confronto numeri EN/IT** (script nello scratchpad, non nel repo), 1856 voci con `en` e `it` in `creatures-*-texts` e `creatures-descriptions`. Voci per file: bestiary lotto-1 409, lotto-2 447, descriptions d01 74, extra x01 3, summon lotto-1 256, lotto-2 212, lotto-3 212, lotto-4 243 (somma 1856).
  - Primo script: dadi, numeri, distanze con conversione (piedi → metri ×0,3, anche come cm), numeri scritti in lettere (two…twelve).
  - Secondo script: per ogni voce conta le quantità imperiali EN (feet/foot/ft, miles, inches, pounds, gallons, anche intervalli «X to Y») e le metriche IT (m, km, cm, kg, l).
  - Esito: l'unica perdita era Mindfog Aura. I residui dei due script sono tutti conversioni corrette di unità composte o artefatti del conteggio (Bisonte 2000 lb → 1000 kg, Cane da guardia 20–50 lb → 10–25 kg, Alce 3–5 ft → 0,9–1,5 m e 350–550 lb → 175–275 kg, Gatto «Land on Feet» 10–100 ft → 3–30 m, Sostegno ×2 «–5-foot» → «–1,5 m», «Troop Movement» 20×20 ft → 6×6 m, Mental Rebirth e Mist Step 1 mile → 1,5 km, Bloodseeker «a foot» → 30 cm, «a mile» → 1,5 km, tridattilo = «three-toed»).
  - Limite: i lotti non presenti nel repo (mc, ecc.) non sono coperti; la guardia `creatureTextGuards` (piedi senza metri) resta a coprire ogni lotto nuovo, ora senza eccezioni.
- **Candidato strumento**: portare il confronto numeri (dadi, numeri, distanze con conversione) dentro `creatureTextGuards.ts` come controllo generale. Non fatto qui: richiede una lista di unità convertibili e di eccezioni.

## 2. Bombe con ABP — nessuna modifica al codice

La premessa del brief («una bomba con bonus d'oggetto proprio più alto del potenziamento ABP lo perde») **non è sostenuta dal manuale**, e contraddice un test esistente.

- **GM Core, Automatic Bonus Progression** (righe 4325 e 4353 del .txt):
  - «This variant removes the item bonus to rolls and DCs usually provided by magic items (with the exception of armor's item bonus) and replaces it with a new kind of bonus—potency».
  - «Remove all potency runes, striking runes, and resilient runes. Items that normally grant an item bonus to statistics or damage dice no longer do, other than the base item bonus to AC from armor.»
  - Il Treasure Vault (Remastered) rimanda solo a GM Core. Nessuna frase su oggetti alchemici o consumabili.
- **Letture possibili**: (a) la bomba (+1/+2/+3 «item bonus to attack rolls» nel testo dell'oggetto) è «un oggetto che normalmente dà un bonus oggetto» e con ABP non lo dà più → codice attuale giusto; (b) la bomba è alchemica, non magica, quindi il suo bonus resta, ma allora sarebbe un bonus di tipo diverso da «potency» e si sommerebbe, non `max`. Nessuna lettura giustifica `max(abp, bonus proprio)`.
- **Test esistente che fissa la scelta opposta**: `weaponAttackBonus.test.ts` «Bonus Progressivo Automatico: la bomba usa il potenziamento di livello, non il bonus oggetto del tipo (L5: +1)» (B400, `docs/report-fix/b400.md`: «ABP invariato»). Con `max` un Acid Flask Major a L5 passerebbe da 11 a 13.
- **Decisione del coordinatore (messaggio in sessione)**: punto 2 invariato, nessun `max`, il test B400 resta com'è, citazioni GM Core nel report. La correzione di `strikeData.ts:117` (runa di potenza salvata su una bomba, senza ABP) era autorizzata solo se i chiamanti non passassero già `withoutBombRunes`: lo passano (`weaponStrikeView.ts:53`, unico chiamante di produzione), quindi nessuna modifica; `getWeaponAttackBonus` e `getStrikeExistingBonuses` danno lo stesso numero con ABP (solo potenziamento di livello).
- Dadi di danno della bomba con ABP («Devastating attacks»): non verificati in questo lotto.

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok.
- Test rosso poi verde: `npx vitest run src/utils/creatureTextGuards.test.ts` (8/8 verdi), con `creatureTextKey` e `creatureTextEffettiIt` (15/15).
- `npm run test:guardie`: tutto verde in 290 s.
- `npm run audit:effects`: 64 file su 65 verdi, 679 test verdi, 5 saltati; 6 errori di timeout del worker (`Timeout calling "onTaskUpdate"`) su `src/audit/k9Invariants.audit.test.ts`, nessun test fallito. `k9Invariants` rilanciato da solo (`vitest.audit.config.ts`): 19/19 verdi. Non verificato che il PC fosse libero: un'altra sessione lavorava in parallelo.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): ESITO VERDE (tsc -b 0 errori, eslint, fixture QA).
- `npm run lint`: 0 errori, 62 avvisi (al tetto di 62).

## test:guardie: esito

Tutto verde in 290 s (`npm run test:guardie`, incluse isolata e audit del gruppo guardie).

## Test visti rossi prima del fix

- `src/utils/creatureTextGuards.test.ts › i testi di capacità di tutti i lotti (evocati, bestiario, mc, extra) rispettano gli stessi controlli`: tolta l'eccezione nota, rosso con `lotto-1.it.json · Mindfog Aura: misura in piedi nell'originale senza una misura in metri nell'italiano`; verde dopo il fix.
- `creatureTextGuards.test.ts › Mindfog Aura del seugathi: la resa che arriva all'app ha la portata in metri`: aggiunto dopo il fix come test sul risultato finale (`summonTextIt`); sul vecchio testo darebbe «(Mentale) Una creatura…» e fallirebbe, ma non l'ho eseguito sul vecchio dato.

## Checklist

1. Test rosso prima: sì (vedi sopra). 2. Stringhe EN/IT: n.a., solo testo italiano di un lotto. 3. Nomi inglesi/unità in metri: sì (6 m). 4. Slug e `_id`: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati calcolati: n.a. 8. Desktop e mobile: n.a. (testo del bestiario). 9. Doppia applicazione: n.a. 10. Report = codice: sì (conteggi dagli script). 11. Regola dal manuale: sì per il punto 2 (GM Core, citazioni sopra). 12. Advisor: sì, prima dell'inizio e a lavoro committato. 13. Estensione ad altri oggetti: sì, il confronto su tutti i lotti non trova altre perdite. 14. Test di tutta l'area: sì, `creatureTextGuards`, `creatureTextKey`, `creatureTextEffettiIt`, guardie complete. 15. Tutte le strade del dato: sì per il testo (sorgente → compatto → `summonTextIt`); per il punto 2 `getWeaponAttackBonus` e `getStrikeExistingBonuses` coerenti, nessuna modifica. 16. Collisioni di chiavi: n.a., la chiave inglese non cambia (la guardia sui doppioni è nelle guardie).

## Non verificato

- Nessuna suite completa né `test:isolated` completo (solo le guardie `test:guardie`, che includono l'isolata).
- Nessuna verifica nel browser.
- Sezioni di MAPPA-APP.md/DELEGA.md non rilette per intero per la parte creature.

## Da ricontrollare nel browser

- Bestiario del GM, Seugathi (Servo/Guardia/Ricercatore): la capacità «Aura di Nebbia Mentale» in italiano mostra «(Mentale) 6 m. Una creatura…».
