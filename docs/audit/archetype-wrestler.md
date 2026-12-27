<!-- audit-summary: {"name":"archetype-wrestler","kind":"archetype","total":12,"A":0,"B":8,"C":3,"D":0,"P":1,"V":12} -->
# Audit archetipo: archetype-wrestler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 0 · B 8 · C 3 · D 0 · P 1. **Verificate a mano: 12/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Wrestler Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem+FlatModifier; Atletica esperta (ActiveEffectLike); GrantItem (Titan Wrestler) e FlatModifier CD con predicato non letti; nessun rif. | L |
| Disengaging Twist | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Elbow Breaker | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Suplex | 4 | 1a | C | V | regole: RollOption+Note+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Clinch Strike | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Running Tackle | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Strangle | 8 | 1a | C | V | regole: RollOption+FlatModifier; FlatModifier danno con predicato (opzionale); nessun rif. | L |
| Submission Hold | 8 | 1a | B | V | regole: RollOption+Note; solo RollOption; nessun rif. | L |
| Aerial Piledriver | 10 | 2a | C | V | regole: RollOption+DamageDice+Note; DamageDice con predicato (opzionale); nessun rif. | L |
| Spinebreaker | 10 | 1a | B | V | regole: RollOption+Note; solo RollOption; nessun rif. | L |
| Inescapable Grasp | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Form Lock | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

