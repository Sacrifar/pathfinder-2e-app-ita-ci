<!-- audit-summary: {"name":"archetype-verduran-shadow","kind":"archetype","total":6,"A":0,"B":2,"C":1,"D":2,"P":1,"V":6} -->
# Audit archetipo: archetype-verduran-shadow

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 2 · C 1 · D 2 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Verduran Shadow Dedication | 2 | P | P | V | regole: ActiveEffectLike; Sopravvivenza esperta (ActiveEffectLike); sostituzione per i prerequisiti solo testo; nessun rif. | L |
| Canopy Predator | 4 | P | D | V | regole: RollOption+AdjustDegreeOfSuccess+BaseSpeed; BaseSpeed scalare con predicato e AdjustDegreeOfSuccess non letti; nessun rif. | L |
| Underbrush Trailblazer | 4 | P | D | V | regole: GrantItem; GrantItem (Terrain Stalker) non letto; nessun rif. | L |
| Verduran Ambush | 6 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Death from Above | 8 | 2a | C | V | regole: RollOption+ItemAlteration+DamageDice; DamageDice con predicato (opzionale); ItemAlteration non letta; nessun rif. | L |
| Sense the Strike | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

