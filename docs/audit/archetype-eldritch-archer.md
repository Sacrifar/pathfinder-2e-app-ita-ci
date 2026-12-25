<!-- audit-summary: {"name":"archetype-eldritch-archer","kind":"archetype","total":11,"A":3,"B":3,"C":2,"D":0,"P":3,"V":11} -->
# Audit archetipo: archetype-eldritch-archer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 3 · B 3 · C 2 · D 0 · P 3. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Eldritch Archer Dedication | 6 | P | P | V | regole: GrantItem; competenza di lancio e voce (dedicationSpellcasting 'eldritch-archer', richiede Basic); GrantItem; armi arco/balestra non gestite; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featChoiceParsing, pathbuilderImport | H |
| Basic Eldritch Archer Spellcasting | 8 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting); nessun rif. | H |
| Enchanting Shot | 8 | 2a | P | V | regole: RollOption+DamageDice+Note; riferimento in eldritchArcherFeats; DamageDice con predicato; effetto non verificato; rif: eldritchArcherFeats | L |
| Magic Ammunition | 8 | P | P | V | regole: GrantItem; GrantItem munizione; non verificato; nessun rif. | L |
| Precious Ammunition | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Eldritch Reload | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Eldritch Archer Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Homing Shot | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Incorporeal Shot | 16 | 1a | C | V | regole: RollOption+FlatModifier; FlatModifier tiro con predicato (opzionale); nessun rif. | L |
| Fatal Shot | 18 | 3a | C | V | regole: RollOption+DamageDice+Note; DamageDice con predicato (opzionale); nessun rif. | L |
| Master Eldritch Archer Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Eldritch Archer Dedication** (Talento, liv 6, P, H): competenza di lancio e voce (dedicationSpellcasting 'eldritch-archer', richiede Basic); GrantItem; armi arco/balestra non gestite; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Eldritch Archer Spellcasting** (Talento, liv 8, A, H): slot rango 1/2/3 spontanei (dedicationSpellcasting)

