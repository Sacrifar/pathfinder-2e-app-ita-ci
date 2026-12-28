<!-- audit-summary: {"name":"archetype-nidalese-horselord","kind":"archetype","total":11,"A":0,"B":5,"C":3,"D":3,"P":0,"V":11} -->
# Audit archetipo: archetype-nidalese-horselord

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 5 · C 3 · D 3 · P 0. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Nidalese Horselord Dedication | 2 | P | D | V | senza regole; nessuna regola: visione del buio e bonus di stato (te e cavallo) assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Face Your Fears | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Repel Darkness | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fear No Pain! | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Swift Support | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Dismounting Strike | 8 | 1a | C | V | regole: RollOption+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Swallow Pain | 8 | P | C | V | regole: Resistance; Resistance non verificata; nessun rif. | L |
| Horselord's Bond | 10 | P | D | V | regole: AdjustDegreeOfSuccess; AdjustDegreeOfSuccess non letta; nessun rif. | L |
| Shadowpiercing Charge | 12 | 3a | C | V | regole: DamageDice+RollOption; DamageDice con predicato (opzionale); nessun rif. | L |
| Defy Chains | 14 | P | D | V | regole: Note+EphemeralEffect; EphemeralEffect non letta; nessun rif. | L |
| Gallop Across Shadow | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Nidalese Horselord Dedication** (Talento, liv 2, D, M): nessuna regola: visione del buio e bonus di stato (te e cavallo) assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

