<!-- audit-summary: {"name":"archetype-golem-grafter","kind":"archetype","total":5,"A":1,"B":1,"C":1,"D":2,"P":0,"V":5} -->
# Audit archetipo: archetype-golem-grafter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 1 · B 1 · C 1 · D 2 · P 0. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Golem Grafter Dedication | 8 | P | A | V | regole: FlatModifier+ActiveEffectLike+Resistance; FlatModifier hp (flag golemGrafter.featCount, recalculateHP) e Resistance; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Accursed Clay Fist | 10 | P | D | V | regole: ActiveEffectLike+Strike+Note; regola Strike non letta; nessun rif. | L |
| Quicken Heartbeat | 10 | 1a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun rif. | L |
| Legs of Stone | 12 | P | C | V | regole: FlatModifier+ActiveEffectLike; FlatModifier CD Tempra/Riflessi con predicato (opzionale); nessun rif. | L |
| Iron Lung | 14 | P | D | V | regole: ActiveEffectLike+GrantItem+AdjustDegreeOfSuccess; GrantItem/AdjustDegreeOfSuccess non letti; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

