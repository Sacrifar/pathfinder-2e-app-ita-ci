<!-- audit-summary: {"name":"archetype-hallowed-necromancer","kind":"archetype","total":7,"A":2,"B":4,"C":0,"D":0,"P":1,"V":7} -->
# Audit archetipo: archetype-hallowed-necromancer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 2 · B 4 · C 0 · D 0 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Hallowed Necromancer Dedication | 2 | P | A | V | senza regole; incantesimo devozionale + punto focus (devotionSpellSources); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: devotionSpellSources, qaFixturesSacred | M |
| Hallowed Initiate | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; rif: archetypeSpellFeats, archetypeSpellPicks | L |
| Sacred Spells | 4 | P | A | V | senza regole; lista, repertorio e firme (spontanei), preparabili da libro: utils/sacredSpells (sacredSpells.test.ts); rif: featurePlanChoices, sacredSpells, qaFixturesSacred | L |
| Death Warden | 6 | P | P | V | regole: Resistance+FlatModifier; Resistance + FlatModifier TS con predicato (opzionale); copertura delle resistenze non verificata; nessun rif. | L |
| Advanced Hallowed Spell | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; rif: archetypeSpellFeats, archetypeSpellPicks | L |
| Positive Luminance | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; rif: remasterAliases.generated | L |
| Consecrated Aura | 14 | P | B | V | regole: Aura; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

