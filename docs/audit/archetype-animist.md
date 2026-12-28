<!-- audit-summary: {"name":"archetype-animist","kind":"archetype","total":7,"A":2,"B":0,"C":1,"D":1,"P":3,"V":7} -->
# Audit archetipo: archetype-animist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 2 · B 0 · C 1 · D 1 · P 3. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Animist Dedication | 2 | P | P | V | senza regole; nessuna regola: dedicationSpellcasting (animist) offre voce divina preparata (Sag, 2 trucchetti) dal talento Basic; scelta e attunement dell'apparizione non gestiti per l'archetipo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Animist Spellcasting | 4 | P | P | V | senza regole; slot divini preparati (dedicationSpellcasting); incantesimi dell'apparizione negli slot non gestiti; nessun rif. | H |
| Spiritual Awakening | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem: concede un talento animista di livello 1-2; nessun rif. | M |
| Animist's Power | 6 | P | C | V | senza regole; nessun riferimento: scelta di un talento animista (meta' livello) non offerta; nessun rif. | M |
| Apparition Magic | 8 | P | D | V | senza regole; slot aggiuntivi dai talenti animista non calcolati (nessun riferimento; ARCHETYPE_BREADTH_FEATS non copre animist); nessun rif. | L |
| Expert Animist Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Animist Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Animist Dedication** (Talento, liv 2, P, H): nessuna regola: dedicationSpellcasting (animist) offre voce divina preparata (Sag, 2 trucchetti) dal talento Basic; scelta e attunement dell'apparizione non gestiti per l'archetipo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Animist Spellcasting** (Talento, liv 4, P, H): slot divini preparati (dedicationSpellcasting); incantesimi dell'apparizione negli slot non gestiti
3. **Spiritual Awakening** (Talento, liv 4, P, M): ChoiceSet+GrantItem: concede un talento animista di livello 1-2

