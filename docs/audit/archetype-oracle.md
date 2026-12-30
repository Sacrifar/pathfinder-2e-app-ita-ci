<!-- audit-summary: {"name":"archetype-oracle","kind":"archetype","total":8,"A":6,"B":0,"C":1,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-oracle

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 6 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Oracle Dedication | 2 | P | A | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; Religione (ActiveEffectLike), scelta mistero, competenza di lancio e voce divina spontanea (dedicationSpellcasting oracle, richiede Basic); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: archetypeSpellFeats | H |
| Basic Mysteries | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento oracolo 1-2; filtro livello non verificato; nessun rif. | M |
| Basic Oracle Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting); nessun rif. | H |
| First Revelation | 4 | P | A | V | senza regole; incantesimo di rivelazione iniziale del mistero (archetypeSpellFeats choice mystery); rif: archetypeSpellFeats | M |
| Advanced Mysteries | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento oracolo (meta' livello) non offerta; nessun rif. | M |
| Mysterious Breadth | 8 | P | A | V | senza regole; slot aggiuntivi (ARCHETYPE_BREADTH_FEATS oracle); rif: dedicationSpellcasting | M |
| Expert Oracle Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Oracle Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Oracle Dedication** (Talento, liv 2, A, H): Religione (ActiveEffectLike), scelta mistero, competenza di lancio e voce divina spontanea (dedicationSpellcasting oracle, richiede Basic); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Oracle Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 spontanei (dedicationSpellcasting)
3. **Basic Mysteries** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento oracolo 1-2; filtro livello non verificato

