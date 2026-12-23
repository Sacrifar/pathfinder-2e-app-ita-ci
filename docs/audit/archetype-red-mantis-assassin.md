<!-- audit-summary: {"name":"archetype-red-mantis-assassin","kind":"archetype","total":11,"A":5,"B":2,"C":1,"D":2,"P":1,"V":11} -->
# Audit archetipo: archetype-red-mantis-assassin

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 5 · B 2 · C 1 · D 2 · P 1. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Red Mantis Assassin Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+ActorTraits; competenza di lancio (dedicationSpellcasting); Furtivita'/Assassin Lore e ActorTraits non lette; rif: dedicationSpellcasting | M |
| Basic Red Mantis Magic | 4 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | M |
| Crimson Shroud | 6 | 1a | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Red Mantis School Spell | 6 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Achaekek's Grip | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mantis Form | 8 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Fading | 10 | R | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Expert Red Mantis Magic | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Vernai Training | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Prayer Attack | 14 | 1a | C | V | regole: RollOption+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Master Red Mantis Magic | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Red Mantis Assassin Dedication** (Talento, liv 2, P, M): competenza di lancio (dedicationSpellcasting); Furtivita'/Assassin Lore e ActorTraits non lette

