<!-- audit-summary: {"name":"archetype-worm-caller","kind":"archetype","total":13,"A":2,"B":7,"C":0,"D":2,"P":2,"V":13} -->
# Audit archetipo: archetype-worm-caller

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 13 · A 2 · B 7 · C 0 · D 2 · P 2. **Verificate a mano: 13/13**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (13)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Worm Caller Dedication | 2 | P | D | V | regole: GrantItem; GrantItem (Shake It Off) non letto; nessun rif. | L |
| Worm Sense | 4 | P | P | V | regole: Sense; Sense tremorsense letta dal motore; visione oscura e portata solo testo; nessun rif. | L |
| Wormskin | 4 | P | P | V | regole: ChoiceSet+Resistance; ChoiceSet + Resistance mezzo livello; non verificato oltre; nessun rif. | L |
| Inexorable | 6 | P | D | V | regole: Immunity+FlatModifier; Immunity/FlatModifier CD con predicato non letti; nessun rif. | L |
| Worm's Feast | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Worm Empathy | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Azure Fins | 10 | P | A | V | regole: BaseSpeed; BaseSpeed nuoto letta da recalcMovementSenses; nessun rif. | L |
| Call Worm Spirit | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tunnel | 10 | P | A | V | regole: BaseSpeed; BaseSpeed scavare 10 ft letta da recalcMovementSenses; nessun rif. | L |
| Crimson Breath | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Venomous Touch | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Worm Form | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Call the Worm | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

