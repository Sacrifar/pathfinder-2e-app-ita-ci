<!-- audit-summary: {"name":"archetype-fighter","kind":"archetype","total":6,"A":3,"B":0,"C":2,"D":0,"P":1,"V":6} -->
# Audit archetipo: archetype-fighter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 3 · B 0 · C 2 · D 0 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Fighter Dedication | 2 | P | A | V | regole: ActiveEffectLike+ChoiceSet; CD di classe combattente + armi marziali (subfeatures), abilita' (ChoiceSet/ActiveEffectLike), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Maneuver | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento combattente 1-2; filtro livello non verificato; nessun rif. | M |
| Fighter Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo (flag fighterDedicationCount, recalculateHP); nessun rif. | M |
| Reactive Striker | 4 | P | C | V | regole: ActiveEffectLike+GrantItem; GrantItem dell'azione Reactive Strike (non risolta: solo talenti/incantesimi); nessuna reazione dedicata per l'archetipo; nessun rif. | M |
| Advanced Maneuver | 6 | P | C | V | regole: ActiveEffectLike; solo contatore flag: scelta del talento combattente (meta' livello) non offerta; rif: pets, character | M |
| Diverse Weapon Expert | 12 | P | A | V | regole: ActiveEffectLike; competenze armi semplici/marziali esperte e avanzate addestrate (subfeatures, featProficiencies); nessun rif. | M |

## Top lacune

1. **Fighter Dedication** (Talento, liv 2, A, H): CD di classe combattente + armi marziali (subfeatures), abilita' (ChoiceSet/ActiveEffectLike), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Maneuver** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento combattente 1-2; filtro livello non verificato

