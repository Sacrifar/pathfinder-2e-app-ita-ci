<!-- audit-summary: {"name":"archetype-ranger","kind":"archetype","total":5,"A":1,"B":0,"C":1,"D":1,"P":2,"V":5} -->
# Audit archetipo: archetype-ranger

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 1 · B 0 · C 1 · D 1 · P 2. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ranger Dedication | 2 | P | P | V | regole: GrantItem+RollOption+ActiveEffectLike+ChoiceSet; CD ranger e Sopravvivenza (subfeatures/ActiveEffectLike); Cacciare la preda e GrantItem non verificati per l'archetipo; flag rangerDedicationCount non letto; nessun rif. | M |
| Basic Hunter's Trick | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento ranger 1-2; filtro livello non verificato; nessun rif. | M |
| Ranger Resiliency | 4 | P | D | V | regole: ActiveEffectLike+FlatModifier; FlatModifier PF a formula (rangerDedicationCount) non letto; nessun rif. | L |
| Advanced Hunter's Trick | 6 | P | C | V | regole: ActiveEffectLike; nessun riferimento: scelta del talento ranger (meta' livello) non offerta; nessun rif. | M |
| Master Spotter (Ranger) | 12 | P | A | V | regole: ActiveEffectLike; Percezione maestra (subfeatures); nessun rif. | M |

## Top lacune

1. **Ranger Dedication** (Talento, liv 2, P, M): CD ranger e Sopravvivenza (subfeatures/ActiveEffectLike); Cacciare la preda e GrantItem non verificati per l'archetipo; flag rangerDedicationCount non letto
2. **Basic Hunter's Trick** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento ranger 1-2; filtro livello non verificato

