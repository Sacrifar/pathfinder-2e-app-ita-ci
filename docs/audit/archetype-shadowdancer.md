<!-- audit-summary: {"name":"archetype-shadowdancer","kind":"archetype","total":7,"A":3,"B":1,"C":0,"D":1,"P":2,"V":7} -->
# Audit archetipo: archetype-shadowdancer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 3 · B 1 · C 0 · D 1 · P 2. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Shadowdancer Dedication | 8 | P | P | V | regole: FlatModifier; visione oscura superiore 30 ft (subfeatures); FlatModifier furtivita' con predicato opzionale; nessun rif. | L |
| Shadow Magic | 10 | P | A | V | senza regole; scelta focus spell in archetypeSpellFeats/featChoiceParsing; rif: archetypeSpellFeats, featChoiceParsing, pathbuilderImport | M |
| Shadow Sneak Attack | 10 | P | P | V | regole: ActiveEffectLike+GrantItem+RollOption; ActiveEffectLike attacco furtivo 1d6 (come Sneak Attacker); verifica del livello fisso non dedicata; nessun rif. | M |
| Additional Shadow Magic | 12 | P | A | V | senza regole; scelta focus spell aggiuntivo in archetypeSpellFeats; rif: archetypeSpellFeats, featChoiceParsing, pathbuilderImport | M |
| Shadow Illusion | 12 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Shadow Power | 14 | P | D | V | senza regole; competenza senza voce di lancio; Shadow Blast innato non registrato; nessun rif. | L |
| Shadow Master | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Shadow Sneak Attack** (Talento, liv 10, P, M): ActiveEffectLike attacco furtivo 1d6 (come Sneak Attacker); verifica del livello fisso non dedicata

