# SF2 — Barbaro Guard's Fury (MEDIA dal QA SF2-2b, P3)

Branch: `lavoro/sf2-guards-fury` (da `lavoro/seguiti-finali-2`). Report per Coord-B.

## Regola (verificata)
Lost Omens: Shining Kingdoms, Furia della Guardia (Guard's Fury, talento 4 di Ulfen Guard): «Mentre sei in ira subisci −1 alla CA. Se sei adiacente al tuo alleato designato mentre sei in ira, il danno aggiuntivo dell'ira passa da 2 a 4.» Coincide con la descrizione JSON (`AdjustModifier upgrade` a 4 sullo slug `rage`, predicato `guards-fury-adjacent`, che a sua volta richiede `self:effect:rage`). È un «upgrade»: non abbassa mai un valore già ≥ 4.

## Causa
- Il toggle compariva solo se una regola `FlatModifier`/`DamageDice` lo richiedeva nel predicato; qui l'unica regola che lo legge è l'`AdjustModifier`, non letto dal pannello → nessun gruppo.
- Il danno dell'ira non è un FlatModifier con slug `rage` (lo calcola `getRageDamageBonus`), quindi l'`AdjustModifier` non aveva dove agire.

## Fix
- [barbarianRage.ts](src/utils/barbarianRage.ts): `getRageDamageBonus` applica `max(base, 4)` quando `isGuardsFuryAdjacent` (talento + ira + toggle `guards-fury-adjacent` in `activeToggles`). Nuove export: `GUARDS_FURY_TOGGLE`, `hasGuardsFury` (slug con apostrofo, `guards-fury`, `_id`), `isGuardsFuryAdjacent`, `getGuardsFuryRageIncrease` (+2, 0 se la base è già ≥ 4). Il dimezzamento per armi agili segue il valore 4 (→ 2). Il modale Barbaro legge lo stesso `getRageDamageBonus`, quindi si allinea senza toggle duplicato.
- [situationalEffects.ts](src/utils/situationalEffects.ts): `collectSituationalEffects` costruisce il gruppo `guards-fury-adjacent` (una riga «+2 Senza tipo – Danni» come aumento) solo con il talento. Nessun toggle nella modale Barbaro (nessun duplicato, regola AGENTS sul pannello situazionale).
- i18n en/it: `situational.situation.guards-fury-adjacent` («Adiacente all'alleato designato (Furia della Guardia)»).
- Riconciliazione (J1) già esistente: accendere il toggle accende l'ira; spegnere l'ira spegne il toggle.

## Test
[barbarianGuardsFury.test.ts](src/utils/barbarianGuardsFury.test.ts) (7 test): riconoscimento slug/_id; toggle spento = 2, acceso = 4, agile = 2; accendere il toggle accende l'ira e spegnere l'ira lo spegne; sopravvive al ricalcolo; toggle forzato senza talento = nessun effetto; gruppo nel pannello solo con il talento (valore +2, una sola riga); chiavi i18n en/it.

Comandi: `npx vitest run src/utils/barbarianGuardsFury.test.ts` verde (7); `npx vitest run src/utils/barbarianRage src/utils/situationalToggles src/utils/situationalNoChange src/utils/situationalEffects src/utils/archetypeLabels` verde (9 file, 108 test). `check:delegato`: vedi sotto.

## Correttivo (rilievo MEDIO del reviewer, richiesto da Coord-B)
- `hasGuardsFury` ([barbarianRage.ts](src/utils/barbarianRage.ts)) ora controlla `f.level <= character.level` (invariante del builder, come `activeRules.ts` e `hasElementalEvolution`): talento al 4°, scheda al 2° → niente toggle e danno dell'ira 2 anche con il toggle in `activeToggles`; risalendo al 4° tutto torna. Una voce senza `level` non è attiva (come nel resto del file).
- Test: in [barbarianGuardsFury.test.ts](src/utils/barbarianGuardsFury.test.ts) (ora 9) aggiunti «invariante del builder» (L4 → L2 → L4: `hasGuardsFury`, toggle nel pannello, danno 4/2/4, il talento resta in `feats`) e «voce senza livello»; il test di riconoscimento slug/_id ora usa personaggi di livello 4.
- Verifiche: `npx vitest run src/utils/barbarianGuardsFury.test.ts` verde (9); `npm run check:delegato -- --base lavoro/seguiti-finali-2` VERDE (tsc 0 errori, eslint 0 su 5 file; area saltata, nessun `--allow`).

## Da ricontrollare nel browser
1. Barbaro L4 con Dedizione della Guardia Ulfen + Furia della Guardia, ira spenta: nel pannello situazionale compare «Adiacente all'alleato designato (Furia della Guardia)» (spento), riga «+2 … Danni».
2. Accendere il toggle: l'ira si accende da sola; danno del Pugno 1d4+2 → 1d4+4; modale Barbaro tab Furia «+4 ai Colpi in mischia». Spegnere il toggle: torna 1d4+2.
3. «Termina Furia»: il toggle si spegne; rientrando in ira resta spento, danno 1d4+2.
4. Stesso PG senza il talento: nessun toggle.

## Non verificato
Niente prova nel browser (solo test). Il file `docs/audit/archetype-ulfen-guard.md` (riga Guard's Fury «non letti») è un'uscita dell'audit: non l'ho riscritta a mano.

## Candidato strumento
Test/script che, per ogni talento con `RollOption toggleable`, costruisce un PG con il talento e verifica che l'opzione compaia tra i gruppi di `collectSituationalEffects` (o che sia dichiarata altrove come «ha una sua UI»): avrebbe trovato `guards-fury-adjacent`. Non realizzato (serve una lista di eccezioni e un loop pesante sui talenti): lo segnalo.

Lezione nuova: nessuna.
Candidato hook: nessuno.
