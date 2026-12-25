# Creature: residui finali delle righe in italiano (2026-12-06)

Dipende dalla PR delle note degli incantesimi (branch `claude/note-incantesimi-it-9ca583`, commit b8224df8e): stessi file (`monsterRowsIt.ts`, `monsterRowsItScan.test.ts`).

## Esito in breve

- **Tranche 1** (animali di Evoca Animale + Monster Core 1 e 2, quella del cricchetto `monsterRowsItScan.test.ts`): residui **4 → 2**. Restano solo `mortasheen` e `cacodaemonia`, nomi lasciati in originale dall'utente (tabella C, 2026-12-03). `monsterRowsIt.test.ts` non ha liste chiuse (grep su «resta», «invariat», «KNOWN»: vuoto).
- **Catalogo intero** (tutte le 6.121 creature dell'indice, stessa resa della scheda, stessa definizione di residuo del cricchetto: pezzo tra virgole/«;»/parentesi identico in inglese e in italiano): schemi distinti **470 → 351** (-119). Il resto non è «gli ultimi residui»: sono 351 schemi di PNG e creature di avventura fuori dalla tranche 1, in gran parte voci una per una. Va in un lotto a parte (elenco per campo qui sotto).

| campo | prima | dopo |
|---|---|---|
| lingue | 123 | 93 |
| TS (nota) | 89 | 48 |
| sensi | 66 | 45 |
| abilità | 42 | 15 |
| velocità | 28 | 28 |
| CA (nota) | 30 | 30 |
| PF (nota) | 23 | 23 |
| danni | 13 | 13 |
| incantesimi (nota) | 48 | 48 |
| immunità / debolezze / resistenze | 8 | 8 |
| **totale** | **470** | **351** |

Lo scan era uno script temporaneo (un test vitest che girava tutto l'indice, cancellato prima del commit); non sta nel repo. «Dopo» è l'ultimo giro prima dei test e del commit; le uniche modifiche successive riguardano test e commenti.

## I tre residui di HANDOFF

1. **Conoscenze «della X»**: nei testi `it` dei JSON non ne restano (restano solo nomi interi di capacità, leciti: «Conoscenza della Tomba», «dell'Illusione»; e «Ricordare Conoscenza della creatura» che è l'azione). Il vero residuo erano le Conoscenze dei PNG/draghi rese ancora in inglese nella riga abilità: «Settlement Lore (…)», «Woodland Lore (…)», «Dwelling Lore (…)», «Cult Lore (…)», «Lore (any three)» ecc. (26 creature). Ora «Conoscenza (Insediamento) (un insediamento controllato dal drago)», con le note in `LORE_NOTES_IT`. La guardia `creatureSkillNamesItScan.test.ts` resta verde.
2. **«Block»**: nei testi italiani e nei nomi delle azioni mostrate non compare più (scan: 0 righe e 0 nomi di azione con «Block» non reso).
3. **Miglia**: le righe dei sensi con «1 mile» restavano in inglese («dander scent (1 mile, imprecise)»). `convertFeetInItalianText` ora converte anche le miglia (1 mile = 1,5 km, regola dei testi creature e della portata degli incantesimi): «1 mile» → «1,5 km», «1,000 miles» → «1.500 km». Due descrizioni con «per miglia / da miglia di distanza» (n3b-02, n4c-02) → «chilometri».

## Residui della tranche 1 (lista chiusa)

- `saveNote: Will:` → tolto dalla lista: l'etichetta del TS («Will:», «Fortitude:», «Reflex:») restava in inglese davanti al dettaglio. Ora «Volontà: (+1 di stato a tutti i tiri salvezza contro la magia)».
- `languages: Muan cant speak any language` → tolto: Ambush Copse, il manuale dice «Muan (can't speak any language)». Resa: «Comune, Fatato (Muan, non può parlare alcuna lingua)».

## Cosa è cambiato nel codice

- `formatDistance.ts`: miglia → km in `convertFeetInItalianText`.
- `monsterTextIt.ts`: etichette dei TS; forme libere di «vs./versus/against» nelle note dei TS (tabella `SAVE_AGAINST_FREE_IT`, solo se il bersaglio è nella tabella); lingue: nomi pre-Remaster o in minuscolo risolti con `resolveExternalLanguage` («Taldane», «auran», «arcadian»), frasi con numero e aggettivi («plus five additional languages», «up to 3 other languages», «one planar language»), elenchi «aquan auran ignan or terran»; sensi: note con bonus anche senza parentesi, conversione di distanze anche nelle parentesi dei dettagli.
- `monsterRowsIt.ts`: note delle Conoscenze, nomi di abilità-frase, note dei sensi.
- `translations.ts`: sottotipi di Conoscenza.
- Test: `monsterRowsIt.test.ts` (nuovo caso), `formatDistance.test.ts`, `monsterRowsItScan.test.ts` (lista da 4 a 2 voci).

## Termini nuovi (inglese → proposta, scelta consigliata, non ancora approvati dall'utente)

| inglese | proposta |
|---|---|
| Settlement Lore | Conoscenza (Insediamento) |
| Woodland Lore | Conoscenza (Bosco) |
| Baking (Conoscenza) | Panificazione |
| Lore about a magical creature type | Conoscenza (un tipo di creatura magica) |
| All Lores | Tutte le Conoscenze |
| Ghoran Memories | Memorie dei Ghoran |
| Craft (abilità) | Artigianato |
| Muan cant speak any language | Muan, non può parlare alcuna lingua |
| a/«any three» (Conoscenze) | tre a scelta |
| Diggen's Rest | resta «Diggen's Rest» (luogo) |
| enchantment(s) / divination / bleed (bersagli dei TS) | ammaliamenti / divinazione / sanguinamento |

## Elenco del resto (351 schemi, campo per campo, esempi)

- **Lingue (93)**: frasi libere dei dati («any one language spoken in life», «can speak only through simulacra», «X only» dei leshy, «typically …» con punteggiatura irregolare), «Cannot speak», «Special Communication Types»; elenchi con nomi di lingua fuori dalle parentesi.
- **TS (48)**: «+# status vs. …» con bersagli non in tabella, «Ref and Will», «Fort and Ref», nomi di capacità («mythic resilience», «nerves of steel»), un «Will: Items shortsword» (dato sporco).
- **Sensi (45)**: nomi di sensi propri della creatura (bonesense, sporesense…), «+# to Seek …», «Constant», «chaotic and lawful only».
- **Abilità (15)**: note libere («+# blacksmithing», «+# singing»), «Cannot Move».
- **Velocità (28), CA (30), PF (23), danni (13), incantesimi (48), difese (8)**: invariati, voci una per una (nomi di scudi, «# squares», «Thresholds #», «rejuvenation», nomi propri).

## Verifiche

- `npx vitest run` (maxForks=2): `monsterTextIt.test.ts`, `monsterRowsIt.test.ts`, `formatDistance.test.ts`, `creatureSkillNamesItScan.test.ts`, `GMMonsterStatBlock.resaItaliana.dom.test.tsx` verdi.
- `npx vitest run --config vitest.isolated.config.ts src/utils/monsterRowsItScan.test.ts`: verde (lista da 4 a 2 voci).
- `npx tsc -b` e `npx eslint` sui file toccati: puliti.
- `npm run test:guardie`: vedi report finale.
