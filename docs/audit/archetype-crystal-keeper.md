<!-- audit-summary: {"name":"archetype-crystal-keeper","kind":"archetype","total":5,"A":0,"B":3,"C":0,"D":2,"P":0,"V":5} -->
# Audit archetipo: archetype-crystal-keeper

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 0 · B 3 · C 0 · D 2 · P 0. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Crystal Keeper Dedication | 4 | P | D | V | regole: AdjustDegreeOfSuccess+RollOption+Resistance; AdjustDegreeOfSuccess/Resistance con predicato non letti; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Crystal Ward Spells | 4 | P | D | V | senza regole; competenza di lancio in subfeatures ma incantesimi focus/ward non registrati; nessun rif. | M |
| Simple Crystal Magic | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Armor Rune Shifter | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Weapon-Rune Shifter | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Crystal Keeper Dedication** (Talento, liv 4, D, M): AdjustDegreeOfSuccess/Resistance con predicato non letti; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Crystal Ward Spells** (Talento, liv 4, D, M): competenza di lancio in subfeatures ma incantesimi focus/ward non registrati

