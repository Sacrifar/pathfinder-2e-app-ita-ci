# SF – pannello situazionale, modificatori di Velocità (Ghoul + test Locomozione Arcana)

## Esito
Due punti chiusi sul branch `lavoro/sf-situaz-vel` (da `lavoro/seguiti-finali`). Nessun JSON dati toccato.

## 1. Ghoul: +10 «pienamente sazio» non è più una conferma manuale
- Causa: in `Grave Strength` il FlatModifier +10 (`land-speed`) ha predicato `ghoul-fully-satiated`, nome della RollOption con toggle di `Glutton for Flesh` (`predicate: ghoul-satiated`, `toggleable`). Con «sazio» spento l'opzione non è tra i toggle (il suo predicato non passa), quindi l'atomo restava «condizione di tiro» e, dopo il correttivo di `sf-arcane-loco` (modificatori di sola velocità → conferme manuali), il +10 finiva tra le conferme manuali: +3 m confermabili senza essere sazi.
- Fix (`situationalEffects.ts`, `collectSituationalEffects`, blocco `optionRequires`): se il predicato della regola nomina un'opzione con toggle e la sua condizione (un toggle del pannello o un'opzione con toggle) è spenta, l'opzione diventa un toggle necessario della regola, anche quando `needed` era vuoto (prima lo faceva solo se `needed` conteneva già un requisito, caso Dire Growth). La regola va quindi sotto il toggle dell'opzione (`listedUnder` esistente), mai tra le conferme manuali.
- Stato osservato (sonda): sazio spento → gruppi `ghoul-fully-satiated` (+10) e `ghoul-satiated` (+5), conferme manuali vuote. Sazio acceso → +5 sotto «sazio» (applicato), +10 sotto «pienamente sazio» una sola volta, conferme manuali vuote (nessun doppione).
- Test nuovo `src/utils/situationalGhoulSatiated.test.ts` (2 rossi prima del fix, 3 verdi dopo): sazio spento → nessuna conferma manuale; +10 sotto `ghoul-fully-satiated`, +5 sotto `ghoul-satiated`; sazio acceso → ogni valore una sola volta e nessuna conferma manuale.

## 2. `errataArcaneLocomotion.test.ts`, it.each finale
Le voci confermabili sono 3 (l'altra velocità climb/swim, miglioria che si esclude con «increase»; il +5 alla terrestre; il BaseSpeed «increase» con tipo = riferimento alla scelta). Il test le confermava tutte; ora asserisce `own.length === 3`, seleziona per `kind` `modifier` (+5 `land-speed`) e `speed` della scelta (tipo = scelta o riferimento `rulesSelections.speed`), verifica che siano esattamente 2 (`['modifier','speed']`) e conferma solo quelle: terrestre 30 e velocità scelta 30 per climb e swim.

## Comandi
- `npx vitest run src/data/errataArcaneLocomotion.test.ts src/utils/situationalGhoulSatiated.test.ts src/utils/situationalEffects.test.ts src/utils/situationalUnresolved.test.ts src/utils/situationalToggles.test.ts src/utils/situationalNoChange.test.ts`: 45 verdi (prima delle modifiche al test Locomozione: 43 + 2 rossi corretti).
- `npm run check:delegato -- --base lavoro/seguiti-finali`: VERDE (tsc -b 0 errori, eslint 0 problemi, i18n allineato, dati intatti; controllo area saltato: senza `--allow`).

## Correttivo (revisione pf2e-reviewer)
1. **Accendere «pienamente sazio» non applicava il +10**: la RollOption di Glutton for Flesh (predicato `ghoul-satiated`) non entra in `toggleableOptions`, l'atomo restava «condizionale». Fix generico in `situationalToggles.ts`: `setSituationToggle`, accendendo un'opzione con toggle, accende anche i toggle (ancora spenti) richiesti dal predicato della sua RollOption (`requiredToggleAtoms`, solo atomi positivi; ricorsivo). Il caso speciale Dire Growth → `change-shape:animal` resta. Non è stato aggiunto il percorso inverso (spegnere «sazio» non spegne «pienamente sazio»).
2. **Atomi positivi**: nuova `positivePredicateAtoms` (`situationalToggles.ts`: stringhe, liste, `and`; esclusi `or`, `not`, `nor`, confronti), usata sia per `optionRequires` in `situationalEffects.ts` sia per i requisiti da accendere.
3. **Test**: Glutton for Flesh a livello 10 (`feat('Glutton for Flesh', 10)`). Nuovi test sul RICALCOLO in `situationalGhoulSatiated.test.ts`: solo «pienamente sazio» → `activeToggles` con entrambi e terrestre +10 ft (3 m); solo «sazio» +5; entrambi accesi (in entrambi gli ordini) +10, non +15; accendere «sazio» non accende altro. Rosso prima del fix (toggle non propagato), verde dopo.
- Vitest: `errataArcaneLocomotion`, `src/utils/situational*`, `src/audit`: 6 file, 48 verdi; `direGrowth`, `werecreaturePickLabels` verdi. `check:delegato -- --base lavoro/seguiti-finali`: VERDE (5 file, tsc 0, eslint 0).
- Fuori dal mio diff: `src/components` ha 1 rosso, `StorageErrorNotice` («il CSS riserva lo spazio… `.gear-panel`»), test sul testo di un CSS che non ho toccato; non indagato.

## Non verificato
Browser non usato. Nota: nel pannello, col toggle «pienamente sazio» acceso e «sazio» spento, il ricalcolo della Velocità non è stato verificato (fuori ambito: il brief riguardava solo la collocazione nel pannello).
