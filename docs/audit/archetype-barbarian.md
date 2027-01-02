<!-- audit-summary: {"name":"archetype-barbarian","kind":"archetype","total":6,"A":2,"B":0,"C":1,"D":0,"P":3,"V":6} -->
# Audit archetipo: archetype-barbarian

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 2 · B 0 · C 1 · D 0 · P 3. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Barbarian Dedication | 2 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem+FlatModifier; calcolati: Atletica (ActiveEffectLike), CD di classe barbaro (subfeatures.proficiencies), scelta istinto (ChoiceSet), contatore flag; Furia: il toggle e la UI (RageToggle) compaiono solo per la classe Barbaro, -1 CA e' FlatModifier con predicato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Barbarian Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo barbaro, flag archetypeFeatCount letto da recalculateHP; nessun rif. | M |
| Basic Fury | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento barbaro 1-2; filtro livello non verificato; nessun rif. | M |
| Advanced Fury | 6 | P | C | V | regole: ActiveEffectLike; nessun riferimento: scelta del talento barbaro (meta' livello) non offerta, solo il contatore flag; nessun rif. | M |
| Instinct Ability | 6 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem condizionati all'istinto: concessione non verificata; nessun rif. | M |
| Juggernaut's Fortitude | 12 | P | A | V | regole: ActiveEffectLike; subfeatures: Tempra maestra (featProficiencies); nessun rif. | M |

## Top lacune

1. **Barbarian Dedication** (Talento, liv 2, P, H): calcolati: Atletica (ActiveEffectLike), CD di classe barbaro (subfeatures.proficiencies), scelta istinto (ChoiceSet), contatore flag; Furia: il toggle e la UI (RageToggle) compaiono solo per la classe Barbaro, -1 CA e' FlatModifier con predicato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Fury** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento barbaro 1-2; filtro livello non verificato
3. **Instinct Ability** (Talento, liv 6, P, M): ChoiceSet+GrantItem condizionati all'istinto: concessione non verificata

