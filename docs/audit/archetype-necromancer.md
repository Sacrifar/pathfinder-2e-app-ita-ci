<!-- audit-summary: {"name":"archetype-necromancer","kind":"archetype","total":9,"A":5,"B":1,"C":2,"D":0,"P":1,"V":9} -->
# Audit archetipo: archetype-necromancer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 5 · B 1 · C 2 · D 0 · P 1. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Necromancer Dedication | 2 | P | A | V | regole: ActiveEffectLike; Occultismo (ActiveEffectLike), competenza di lancio e voce occulta preparata (dedicationSpellcasting necromancer, richiede Basic); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Death Dealing | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento negromante 1-2; filtro livello non verificato; nessun rif. | M |
| Basic Necromancer Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 (dedicationSpellcasting); nessun rif. | H |
| Necrotic Bomber | 4 | P | A | V | senza regole; Necrotic Bomb focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Thrall Charger | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Death Dealing | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento negromante (meta' livello) non offerta; nessun rif. | M |
| Inevitable Thralls | 6 | P | C | V | regole: GrantItem; GrantItem dell'azione (non risolta); nessuna meccanica thrall per l'archetipo; nessun rif. | M |
| Expert Necromancer Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Necromancer Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Necromancer Dedication** (Talento, liv 2, A, H): Occultismo (ActiveEffectLike), competenza di lancio e voce occulta preparata (dedicationSpellcasting necromancer, richiede Basic); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Necromancer Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 (dedicationSpellcasting)
3. **Basic Death Dealing** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento negromante 1-2; filtro livello non verificato

