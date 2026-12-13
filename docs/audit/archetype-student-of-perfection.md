<!-- audit-summary: {"name":"archetype-student-of-perfection","kind":"archetype","total":8,"A":1,"B":1,"C":0,"D":4,"P":2,"V":8} -->
# Audit archetipo: archetype-student-of-perfection

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 1 · B 1 · C 0 · D 4 · P 2. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Student of Perfection Dedication | 2 | P | P | V | regole: GrantItem+ChoiceSet+ActiveEffectLike; Acrobazia/Atletica e Warfare Lore (ActiveEffectLike/ChoiceSet), scelta della Casa; GrantItem (Qi Spells) non verificato; nessun rif. | M |
| Perfect Strike | 4 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Perfect Weaponry | 4 | P | D | V | regole: GrantItem; GrantItem (Monastic Weaponry) non letto; nessun rif. | L |
| Perfect Ki Adept | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Perfect Resistance | 8 | P | P | V | regole: Resistance; Resistance mezzo livello letta dal motore; tratto dipendente dalla Casa non verificato; nessun rif. | L |
| Perfect Ki Expert | 10 | P | D | V | senza regole; competenza in subfeatures senza voce di lancio; incantesimo qi non registrato; nessun rif. | M |
| Perfect Ki Exemplar | 14 | P | D | V | senza regole; competenza in subfeatures senza voce di lancio; incantesimo qi non registrato; nessun rif. | M |
| Perfect Ki Grandmaster | 18 | P | D | V | senza regole; competenza in subfeatures senza voce di lancio; incantesimo qi non registrato; nessun rif. | M |

## Top lacune

1. **Student of Perfection Dedication** (Talento, liv 2, P, M): Acrobazia/Atletica e Warfare Lore (ActiveEffectLike/ChoiceSet), scelta della Casa; GrantItem (Qi Spells) non verificato
2. **Perfect Ki Expert** (Talento, liv 10, D, M): competenza in subfeatures senza voce di lancio; incantesimo qi non registrato
3. **Perfect Ki Exemplar** (Talento, liv 14, D, M): competenza in subfeatures senza voce di lancio; incantesimo qi non registrato
4. **Perfect Ki Grandmaster** (Talento, liv 18, D, M): competenza in subfeatures senza voce di lancio; incantesimo qi non registrato

