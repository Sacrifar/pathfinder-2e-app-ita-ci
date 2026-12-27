# Ritocchi 3b-5

**Esito**: due punti fatti, test verdi, `check:delegato` VERDE. Commit sul branch `claude/k16-gradi-ts-2`, nessun push.

## Punti
1. `describeDegreeWhen` ([degreeOfSuccess.ts](../../src/utils/degreeOfSuccess.ts)): in italiano il giunto è «ed» quando la parte seguente inizia per «e» («solo con totale ≥ CD ed esito: successo critico»), «e» davanti alle altre parole; inglese sempre «and». Test in `degreeOfSuccess.test.ts`.
2. Assordato su Percezione ([situationalEffects.ts](../../src/utils/situationalEffects.ts) `getDeafenedRollModifiers`): nuova spunta `condition:deafened:sound-other-senses` (−2 di stato, selettore `perception`, esclusa l'iniziativa, che ha la propria) accanto alla FC `condition:deafened:auditory-degree`. Testo della condizione: «−2 … alle prove di Percezione per l'iniziativa e alle prove che coinvolgono il suono ma si affidano anche ad altri sensi»; la FC vale per le prove che richiedono l'udito.
   - **Esclusione reciproca** (soluzione più piccola, nel punto in cui si attivano): nuovo campo opzionale `exclusiveWith?: string[]` su `OptionalRollModifier`; `setArmedModifier` ([optionalRollStore.ts](../../src/utils/optionalRollStore.ts), una riga) spegne le spunte elencate quando se ne accende una. Le due spunte si elencano a vicenda. Alternativa scartata: due atomi distinti senza esclusione lascerebbero accendere entrambe (−2 e FC insieme, incoerente).
   - Atomi/etichette: la FC ora ha la condizione `deafened:hearing-only` (prima `item:trait:auditory`, che mostrava «Tratto: auditory»), la nuova `deafened:sound-other-senses`. Chiavi `situational.situation.deafened:hearing-only` / `…:sound-other-senses` in en.ts e it.ts (CRLF rispettato).
   - Test (`initiativeSkill.test.ts`): «suono + altri sensi» → −2 senza `degreeRule`; «solo udito» → `degreeRule` senza −2; accendere una spegne l'altra (e viceversa); l'iniziativa resta fuori. Aggiornati i punti ~200-206 e 249-250 e `checkRollDegree.test.ts` (atomo della condizione).

## File
`degreeOfSuccess.ts`, `situationalEffects.ts`, `optionalRollStore.ts` (fuori elenco, 1 riga: necessaria per l'esclusione), `en.ts`, `it.ts`, test: `degreeOfSuccess`, `initiativeSkill`, `checkRollDegree`. `rollAtomLabel.ts` non toccato (le chiavi `situational.situation.<atomo>` bastano).

## Comandi
- `npx vitest run degreeOfSuccess initiativeSkill checkRollDegree`: 89 test verdi.
- `npx vitest run optionalRollStore situationalEffects rollAtomLabel* src/i18n`: 89 test verdi.
- `npm run check:delegato -- --base lavoro/k16-3b`: VERDE (tsc 0 errori, eslint 0, i18n allineati; area saltata: nessun `--allow`).

## Non verificato
Suite completa non lanciata (spetta al coordinatore). Nessuna prova nel browser.

## Da ricontrollare nel browser
Scheda con Assordato → Percezione: compaiono due spunte «Assordato (solo se: la prova richiede solo l'udito)» e «−2 Assordato (solo se: la prova coinvolge il suono ma si affida anche ad altri sensi)»; accendendone una si spegne l'altra; il tiro applica −2 oppure il fallimento critico, non entrambi.

## Lezione nuova
Nessuna.
