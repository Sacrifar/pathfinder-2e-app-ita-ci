<!-- audit-summary: {"name":"archetype-guardian","kind":"archetype","total":7,"A":3,"B":0,"C":3,"D":0,"P":1,"V":7} -->
# Audit archetipo: archetype-guardian

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 3 · B 0 · C 3 · D 0 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Guardian Dedication | 2 | P | A | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; CD di classe guardiano + armature leggere/medie (subfeatures), Atletica (ActiveEffectLike), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Defender | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento guardiano 1-2; filtro livello non verificato; nessun rif. | M |
| Guardian Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo (flag guardianDedicationCount, recalculateHP); nessun rif. | M |
| Advanced Defender | 6 | P | C | V | regole: ActiveEffectLike; solo contatore flag: scelta del talento guardiano (meta' livello) non offerta; nessun rif. | M |
| Guardian's Intercept | 6 | P | C | V | regole: ActiveEffectLike+GrantItem; GrantItem dell'azione Intercept (non risolta): nessuna azione dedicata; nessun rif. | M |
| Armored Resistance | 8 | P | C | V | regole: ActiveEffectLike+RollOption+Resistance; Resistance con RollOption (armatura media/pesante): situazionale, non verificato; nessun rif. | L |
| Ironclad Fortitude | 12 | P | A | V | regole: ActiveEffectLike; Tempra maestra (subfeatures, featProficiencies); nessun rif. | M |

## Top lacune

1. **Guardian Dedication** (Talento, liv 2, A, H): CD di classe guardiano + armature leggere/medie (subfeatures), Atletica (ActiveEffectLike), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Defender** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento guardiano 1-2; filtro livello non verificato

