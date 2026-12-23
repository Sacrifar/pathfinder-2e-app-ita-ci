<!-- audit-summary: {"name":"archetype-exemplar","kind":"archetype","total":6,"A":2,"B":0,"C":1,"D":0,"P":3,"V":6} -->
# Audit archetipo: archetype-exemplar

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 2 · B 0 · C 1 · D 0 · P 3. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Exemplar Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem+ChoiceSet; CD di classe esemplare + armi marziali (subfeatures), contatore flag, ChoiceSet/GrantItem dell'ikon; meccaniche degli ikon (exemplarIkons) per l'archetipo non verificate; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Glory | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento esemplare 1-2; filtro livello non verificato; nessun rif. | M |
| Exemplar Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo (flag exemplar.archetypeFeatCount, recalculateHP); nessun rif. | M |
| Advanced Glory | 6 | P | C | V | regole: ActiveEffectLike; nessun riferimento: scelta del talento esemplare (meta' livello) non offerta; nessun rif. | M |
| Exemplar Expertise | 10 | P | A | V | regole: ActiveEffectLike; CD di classe esemplare esperta (subfeatures.proficiencies); nessun rif. | M |
| Second Ikon | 12 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem secondo ikon; effetto non verificato; nessun rif. | M |

## Top lacune

1. **Exemplar Dedication** (Talento, liv 2, P, H): CD di classe esemplare + armi marziali (subfeatures), contatore flag, ChoiceSet/GrantItem dell'ikon; meccaniche degli ikon (exemplarIkons) per l'archetipo non verificate; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Glory** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento esemplare 1-2; filtro livello non verificato
3. **Second Ikon** (Talento, liv 12, P, M): ChoiceSet+GrantItem secondo ikon; effetto non verificato

