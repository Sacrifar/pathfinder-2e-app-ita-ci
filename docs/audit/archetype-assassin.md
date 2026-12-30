<!-- audit-summary: {"name":"archetype-assassin","kind":"archetype","total":8,"A":0,"B":5,"C":0,"D":2,"P":1,"V":8} -->
# Audit archetipo: archetype-assassin

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 5 · C 0 · D 2 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Assassin Dedication | 2 | P | B | V | regole: GrantItem; GrantItem di un'azione (Mark for Death): solo talenti/incantesimi vengono risolti (featChoiceParsing), azione non concessa; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Angel of Vindication | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Eclipsed Vitality | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Backstabber | 4 | P | D | V | regole: AdjustModifier; AdjustModifier non letta; nessun rif. | L |
| Surprise Attack | 4 | P | P | V | regole: EphemeralEffect; iniziativa con Inganno/Furtivita' (initiativeSkill, rogueSimpleFeats); off-guard sui nemici non agiti solo testo; rif: initiativeSkill, rogueSimpleFeats | L |
| Public Execution | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Angel of Death | 10 | P | D | V | regole: AdjustStrike; AdjustStrike non letta; nessun rif. | L |
| Assassinate | 12 | 2a | B | V | regole: RollOption+Note; solo RollOption; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

