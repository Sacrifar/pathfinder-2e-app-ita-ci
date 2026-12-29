<!-- audit-summary: {"name":"archetype-magus","kind":"archetype","total":8,"A":5,"B":0,"C":2,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-magus

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 5 · B 0 · C 2 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Magus Dedication | 2 | P | A | V | regole: ActiveEffectLike; Arcano (ActiveEffectLike), armi semplici, competenza di lancio e voce arcana preparata (dedicationSpellcasting magus, richiede Basic); libro degli incantesimi di base solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Martial Magic | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento magus 1-2; filtro livello non verificato; nessun rif. | M |
| Hybrid Study Spell | 4 | P | A | V | senza regole; incantesimo di confluenza focus dal 'hybrid study' scelto (archetypeSpellFeats choice hybridStudy); rif: archetypeSpellFeats, featChoiceParsing | M |
| Spellstriker | 4 | P | C | V | regole: GrantItem; GrantItem dell'azione Spellstrike (non risolta); nessuna meccanica di Spellstrike per l'archetipo; nessun rif. | M |
| Advanced Martial Magic | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento magus (meta' livello) non offerta; nessun rif. | M |
| Basic Magus Spellcasting | 6 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | H |
| Expert Magus Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Magus Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Magus Dedication** (Talento, liv 2, A, H): Arcano (ActiveEffectLike), armi semplici, competenza di lancio e voce arcana preparata (dedicationSpellcasting magus, richiede Basic); libro degli incantesimi di base solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Magus Spellcasting** (Talento, liv 6, A, H): slot rango 1/2/3 preparati (dedicationSpellcasting)
3. **Basic Martial Magic** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento magus 1-2; filtro livello non verificato

