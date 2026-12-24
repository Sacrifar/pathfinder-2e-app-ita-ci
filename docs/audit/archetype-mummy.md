<!-- audit-summary: {"name":"archetype-mummy","kind":"archetype","total":12,"A":1,"B":7,"C":1,"D":3,"P":0,"V":11} -->
# Audit archetipo: archetype-mummy

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 1 · B 7 · C 1 · D 3 · P 0. **Verificate a mano: 11/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Mummy Dedication | 2 | P | D | V | regole: ActorTraits+GrantItem+Strike+ItemAlteration+ChoiceSet+Weakness; ActorTraits/Strike/ItemAlteration/Weakness non letti; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| One with the Land | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Semblance of Life | 4 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Grave Mummification | 6 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Mummy's Despair | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Accursed Touch | 8 | P | A | E | regole: DamageDice+Note; nessun rif. | - |
| Storm Shroud | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Channel Rot | 10 | P | C | V | regole: DamageDice+Note; DamageDice con predicato (opzionale); nessun rif. | L |
| Ensnaring Wrappings | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Terrain Form | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Desiccating Inhalation | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Despair | 12 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |

## Top lacune

1. **Mummy Dedication** (Talento, liv 2, D, M): ActorTraits/Strike/ItemAlteration/Weakness non letti; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

