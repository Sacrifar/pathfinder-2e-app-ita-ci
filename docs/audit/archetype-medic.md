<!-- audit-summary: {"name":"archetype-medic","kind":"archetype","total":6,"A":1,"B":4,"C":0,"D":1,"P":0,"V":6} -->
# Audit archetipo: archetype-medic

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 4 · C 0 · D 1 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Medic Dedication | 2 | P | A | V | regole: ActiveEffectLike; Medicina esperta (ActiveEffectLike); bonus Battle Medicine/Treat Wounds solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Doctor's Visitation | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Treat Condition | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Holistic Care | 6 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Preventative Treatment | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Resuscitate | 16 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

