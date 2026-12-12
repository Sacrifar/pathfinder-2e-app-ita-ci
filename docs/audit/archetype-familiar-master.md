<!-- audit-summary: {"name":"archetype-familiar-master","kind":"archetype","total":6,"A":0,"B":4,"C":0,"D":0,"P":2,"V":6} -->
# Audit archetipo: archetype-familiar-master

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 4 · C 0 · D 0 · P 2. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Familiar Master Dedication | 2 | P | P | V | regole: GrantItem+ActiveEffectLike; GrantItem + ActiveEffectLike familiarAbilities.value (numero di abilita' del famiglio non letto da questa regola; PetsPanel gestisce famigli); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Familiar Conduit | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Familiar Mascot | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Improved Familiar (Familiar Master) | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mutable Familiar | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Incredible Familiar (Familiar Master) | 10 | P | P | V | regole: ActiveEffectLike; ActiveEffectLike familiarAbilities.value non verificato; nessun rif. | L |

## Top lacune

1. **Familiar Master Dedication** (Talento, liv 2, P, M): GrantItem + ActiveEffectLike familiarAbilities.value (numero di abilita' del famiglio non letto da questa regola; PetsPanel gestisce famigli); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

