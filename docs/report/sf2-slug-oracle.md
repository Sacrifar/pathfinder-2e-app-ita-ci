# sf2-slug-oracle: oracleSimpleFeats.ts + oracleCurse.ts a slug + _id

## Esito
- `src/utils/oracleSimpleFeats.ts` (37 casi `featSlugOnly`) e `src/utils/oracleCurse.ts` (7, compreso `forestall-curse` solo-slug segnalato in revisione) sono a 0: righe tolte da `featSlugOnly.known.ts` (nessun'altra riga toccata; nessuna riga oracle in `featSlugUnknown.known.ts`: tutti gli slug esistono nei dati).
- 36 rilevatori di talento + il contatore di Domain Acumen + `hasOracleFeat` passano da `characterHasEffectiveFeatId` (alias `hasEffectiveFeat`) o `featIdMatches`: slug e Foundry `_id`, stessi filtri di prima (`getEffectiveFeats`: attivi e a livello ≤ del personaggio). Nessun `_id` scritto a mano.
- Doppione tolto: `isCurseboundFeat` in `oracleCurse.ts` (lista di 5 slug, solo-slug, nessun chiamante). Resta quello di `oracleSimpleFeats.ts` (tratto `cursebound` dai dati, risolve slug e `_id`), l'unico usato (`getCurseboundFeats` → `OracleModal`).

## Chiamanti e effetti (controllati)
Fuori dai due file e dai test:
- `OracleModal.tsx`: `hasAdvancedRevelation`, `hasGreaterRevelation` (carte degli incantesimi di rivelazione), `getDomainAcumenCount` (conteggio), `getCurseboundFeats` (gia' slug+`_id` via dati). Dopo `migrateFeatIds` le schede salvate per slug funzionavano gia': la novita' e' solo il riconoscimento per `_id`.
- `characterRecalculator.ts` → `recalculateOracleCurse` → `initializeForestallCurseResource`: crea la risorsa giornaliera «Forestall Curse» (1 al giorno) quando il talento e' presente. Descrizione del talento: «Frequency once per day … your cursebound value doesn't increase» e `frequency {max 1, per day}`: la risorsa (max 1, daily) e' coerente. Ora si crea anche con il talento salvato per `_id` (prima no).
- Gli altri rilevatori (30+) non hanno chiamanti nell'app (usano le funzioni omonime di `oracleChoices.ts` dove servono): nessun effetto.

## Badge e numeri dell'OracleModal confrontati con le descrizioni
- Cursebound massimo 2 / 3 (liv. 11, Major Curse) / 4 (liv. 17, Extreme Curse): coerente con i JSON (`major-curse`, `extreme-curse`).
- Advanced Revelation («You learn the advanced revelation spell associated with your mystery») e Greater Revelation («You gain your mystery's greater revelation spell»): carte sbloccate dal talento; coerente.
- Domain Acumen: «You can select this feat multiple times, selecting a different domain each time»: il conteggio delle selezioni (`getDomainAcumenCount`) e' giusto, ora conta anche le copie salvate per `_id`.
- **Corretto**: la carta «Iniziale (Liv. 1)» degli incantesimi di rivelazione portava la classe `unlocked`/`locked` in base a `hasAdvancedRevelation` (si vedeva «bloccata» senza Advanced Revelation, ma e' automatica al livello 1 e dice «Automatico»). Ora e' sempre `unlocked`. Una sola riga in `OracleModal.tsx`, nessun CSS toccato.

## Test
`src/utils/oracleSimpleFeats.featId.test.ts` (nuovo, modello psychic): tabella dal sorgente (36 rilevatori, uguali a talenti di classe dell'Oracolo con trait `oracle` nei dati); per ognuno `_id` dai dati → true, slug → true, assente/altro → false; sopra livello e archetipo inattivo → false; nessun confronto grezzo nei due file; Domain Acumen (conteggio con slug e `_id` insieme); `hasOracleFeat` e `isCurseboundFeat` con slug e `_id`; il doppione non esiste piu'; Forestall Curse (risorsa 1/1 daily con slug e `_id`, esaurita → non utilizzabile, senza talento o sopra livello → nessuna risorsa). 44 test verdi. Non rieseguito sul vecchio file: il rosso «prima» e' l'audit `featSlugOnly` (44 casi dichiarati → 0) e, per la risorsa, il ramo `_id` (prima false).

## Comandi eseguiti (2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2`: oracleSimpleFeats.featId, oracleSimpleFeats.activeFeats, incantatori.activeFeats, oracleCurseEffects, importCycles, rawFeatsReads.audit: 6 file, 99/99 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 40/40 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse). Browser: solo la classe della carta «Iniziale» in `OracleModal`.

## Da ricontrollare nel browser
- Scheda Oracolo senza Advanced Revelation, tab Mistero: la carta «Iniziale (Liv. 1)» e' sbloccata (come «Automatico»), «Avanzato» e «Maggiore» restano bloccate finche' non si prendono i talenti.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `oracleChoices.ts` ha rilevatori omonimi (`hasDiverseMystery`, `hasParadoxicalMystery`…) di quelli di `oracleSimpleFeats.ts`: stesso schema dei doppioni del Pistolero; il controllo «stesso export in due moduli» li troverebbe.
- Lezione nuova: nessuna.
