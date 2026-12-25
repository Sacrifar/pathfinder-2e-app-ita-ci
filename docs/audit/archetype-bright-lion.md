<!-- audit-summary: {"name":"archetype-bright-lion","kind":"archetype","total":8,"A":1,"B":3,"C":1,"D":2,"P":1,"V":8} -->
# Audit archetipo: archetype-bright-lion

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 1 · B 3 · C 1 · D 2 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bright Lion Dedication | 2 | P | P | V | regole: FlatModifier+ChoiceSet+ActiveEffectLike; Inganno/abilita' a scelta (ChoiceSet+ActiveEffectLike) e FlatModifier Inganno con predicato; background accessibile solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Blessing of the Sun Gods | 4 | P | D | V | senza regole; competenza di lancio in subfeatures ma nessun incantesimo di dominio scelto/registrato; nessun rif. | M |
| Lion's Might | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Warding Light | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sun's Fury | 6 | P | A | V | senza regole; Sun's Fury in archetypeSpellFeats (focus); rif: archetypeSpellFeats | M |
| Elude the Divine | 8 | P | C | V | regole: FlatModifier+GrantItem; FlatModifier Inganno con predicato (opzionale); GrantItem; nessun rif. | L |
| Lion's Fury | 8 | P | B | V | regole: CriticalSpecialization; CriticalSpecialization non letta; nessun rif. | L |
| Greater Sun Blessing | 12 | P | D | V | senza regole; incantesimo di dominio avanzato non gestito; nessun rif. | L |

## Top lacune

1. **Bright Lion Dedication** (Talento, liv 2, P, M): Inganno/abilita' a scelta (ChoiceSet+ActiveEffectLike) e FlatModifier Inganno con predicato; background accessibile solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Blessing of the Sun Gods** (Talento, liv 4, D, M): competenza di lancio in subfeatures ma nessun incantesimo di dominio scelto/registrato

