<!-- audit-summary: {"name":"archetype-celebrity","kind":"archetype","total":8,"A":0,"B":5,"C":0,"D":3,"P":0,"V":8} -->
# Audit archetipo: archetype-celebrity

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 5 · C 0 · D 3 · P 0. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Celebrity Dedication | 2 | P | D | V | regole: GrantItem; GrantItem dell'azione Upstage (non risolto) e resto testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Never Tire | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| You're an Embarrassment! | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mesmerizing Gaze | 6 | 2a | D | V | regole: ChoiceSet+ItemAlteration; ChoiceSet/ItemAlteration non lette; nessun rif. | L |
| Grudging Compliment | 7 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Command Attention | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Acknowledge Fan | 12 | 1a | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Primadonna | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Celebrity Dedication** (Talento, liv 2, D, M): GrantItem dell'azione Upstage (non risolto) e resto testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

