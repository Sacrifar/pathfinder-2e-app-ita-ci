<!-- audit-summary: {"name":"archetype-infernal-pactbreaker","kind":"archetype","total":14,"A":4,"B":9,"C":0,"D":0,"P":1,"V":14} -->
# Audit archetipo: archetype-infernal-pactbreaker

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 4 · B 9 · C 0 · D 0 · P 1. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Infernal Pactbreaker Dedication | 2 | P | A | V | senza regole; voce di lancio divina preparata (dedicationSpellcasting 'pactbreaker', con Basic Pactbreaker Spellcasting); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: dedicationSpellcasting | H |
| Basic Pactbreaker Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 (dedicationSpellcasting); nessun rif. | H |
| Contract Blade | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Diabolic Usurpation | 4 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Annul Compulsion | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Impose Order (Infernal Pactbreaker) | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Condemn Soul | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fine Print | 8 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Clarify Hellfire | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Proscribe Devilry | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Archdiabolic Usurpation | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Pactbreaker Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Commandeer Hellmouth | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Pactbreaker Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Infernal Pactbreaker Dedication** (Talento, liv 2, A, H): voce di lancio divina preparata (dedicationSpellcasting 'pactbreaker', con Basic Pactbreaker Spellcasting); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Pactbreaker Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 (dedicationSpellcasting)

