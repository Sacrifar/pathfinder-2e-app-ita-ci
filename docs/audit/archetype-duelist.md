<!-- audit-summary: {"name":"archetype-duelist","kind":"archetype","total":5,"A":1,"B":3,"C":1,"D":0,"P":0,"V":5} -->
# Audit archetipo: archetype-duelist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 1 · B 3 · C 1 · D 0 · P 0. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Duelist Dedication | 2 | P | A | V | regole: GrantItem; GrantItem Quick Draw risolto come talento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Duelist's Challenge | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tut-Tut | 4 | L | C | V | regole: RollOption+FlatModifier; FlatModifier Intimidire con predicato (opzionale per tiro); nessun rif. | L |
| Selfless Parry | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Student of the Dueling Arts | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

