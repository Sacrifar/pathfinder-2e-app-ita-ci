<!-- audit-summary: {"name":"archetype-archaeologist","kind":"archetype","total":6,"A":2,"B":2,"C":0,"D":0,"P":2,"V":6} -->
# Audit archetipo: archetype-archaeologist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 2 · B 2 · C 0 · D 0 · P 2. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Archaeologist Dedication | 2 | P | P | V | regole: FlatModifier+ActiveEffectLike; Societa' e Furtivita' esperte (ActiveEffectLike); FlatModifier +1 a prove di conoscenza con predicato (opzionale); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Magical Scholastics | 4 | P | A | V | senza regole; incantesimi innati registrati in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |
| Settlement Scholastics | 4 | P | P | V | regole: GrantItem; GrantItem Additional Lore + slot lingua (subfeatures.languages); scelta insediamento; nessun rif. | L |
| Scholastic Identification | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Archaeologist's Luck | 8 | L | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Magical Scholastics | 10 | P | A | V | senza regole; incantesimi innati registrati in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |

## Top lacune

1. **Archaeologist Dedication** (Talento, liv 2, P, M): Societa' e Furtivita' esperte (ActiveEffectLike); FlatModifier +1 a prove di conoscenza con predicato (opzionale); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

