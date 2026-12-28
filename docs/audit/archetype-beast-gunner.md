<!-- audit-summary: {"name":"archetype-beast-gunner","kind":"archetype","total":6,"A":3,"B":2,"C":0,"D":0,"P":1,"V":6} -->
# Audit archetipo: archetype-beast-gunner

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 3 · B 2 · C 0 · D 0 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Beast Gunner Dedication | 6 | P | P | V | regole: GrantItem; competenza di lancio (subfeatures) e voce di incantesimi (dedicationSpellcasting 'beast-gunner', richiede Basic Beast Gunner Spellcasting); armi bestia come marziali per la competenza non calcolato; GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featChoiceParsing | H |
| Basic Beast Gunner Spellcasting | 8 | P | A | V | senza regole; slot rango 1/2/3 (dedicationSpellcasting beast-gunner); nessun rif. | H |
| Drain Vitality | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Beast Gunner Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Controlled Bullet | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Beast Gunner Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Beast Gunner Dedication** (Talento, liv 6, P, H): competenza di lancio (subfeatures) e voce di incantesimi (dedicationSpellcasting 'beast-gunner', richiede Basic Beast Gunner Spellcasting); armi bestia come marziali per la competenza non calcolato; GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Beast Gunner Spellcasting** (Talento, liv 8, A, H): slot rango 1/2/3 (dedicationSpellcasting beast-gunner)

