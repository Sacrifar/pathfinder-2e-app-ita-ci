<!-- audit-summary: {"name":"archetype-bard","kind":"archetype","total":9,"A":8,"B":0,"C":0,"D":0,"P":1,"V":9} -->
# Audit archetipo: archetype-bard

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 8 · B 0 · C 0 · D 0 · P 1. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bard Dedication | 2 | P | A | V | regole: ChoiceSet+RollOption+ActiveEffectLike; Occultismo+Esibizione (ActiveEffectLike), competenza di lancio e voce di incantesimi occulti da dedicationSpellcasting (con Basic Bard Spellcasting); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: pathbuilderImport, prereqValidator | H |
| Basic Bard Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 e repertorio occulto spontaneo (dedicationSpellcasting); nessun rif. | H |
| Basic Muse's Whispers | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento bardo 1-2; filtro livello non verificato; nessun rif. | M |
| Advanced Muse's Whispers | 6 | P | A | V | senza regole; ChoiceSet in featSupplementRules: un talento bardo fino a meta' livello; rif: featSupplementRules | M |
| Counter Perform | 6 | P | A | V | senza regole; Counter Performance in archetypeSpellFeats (incantesimo focus + punto focus); rif: archetypeSpellFeats | M |
| Anthemic Performance | 8 | P | A | V | senza regole; Courageous Anthem in archetypeSpellFeats (cantrip di composizione); rif: archetypeSpellFeats | M |
| Occult Breadth | 8 | P | A | V | senza regole; slot aggiuntivi (ARCHETYPE_BREADTH_FEATS, dedicationSpellcasting); rif: dedicationSpellcasting | M |
| Expert Bard Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Bard Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Bard Dedication** (Talento, liv 2, A, H): Occultismo+Esibizione (ActiveEffectLike), competenza di lancio e voce di incantesimi occulti da dedicationSpellcasting (con Basic Bard Spellcasting); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Bard Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 e repertorio occulto spontaneo (dedicationSpellcasting)
3. **Basic Muse's Whispers** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento bardo 1-2; filtro livello non verificato

