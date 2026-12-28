<!-- audit-summary: {"name":"archetype-wizard","kind":"archetype","total":8,"A":6,"B":0,"C":1,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-wizard

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 6 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Wizard Dedication | 2 | P | A | V | regole: ActiveEffectLike; libro degli incantesimi, cantrip, Arcano e competenza (archetypeSpellFeats, dedicationSpellcasting); rif: archetypeSpellFeats, featChoiceParsing, pathbuilderImport | H |
| Arcane School Spell | 4 | P | A | V | senza regole; incantesimo di scuola e punto focus (archetypeSpellFeats, devotionSpellSources, focusCalculator); rif: SorcererModal, archetypeSpellFeats, sorcererSimpleFeats | M |
| Basic Arcana | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento mago 1-2; filtro livello non verificato; nessun rif. | M |
| Basic Wizard Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | M |
| Advanced Arcana | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento mago (meta' livello) non offerta; nessun rif. | M |
| Arcane Breadth | 8 | P | A | V | senza regole; ampiezza degli slot (dedicationSpellcasting, wizardSimpleFeats); rif: dedicationSpellcasting, wizardSimpleFeats | M |
| Expert Wizard Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Wizard Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Wizard Dedication** (Talento, liv 2, A, H): libro degli incantesimi, cantrip, Arcano e competenza (archetypeSpellFeats, dedicationSpellcasting)
2. **Basic Arcana** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento mago 1-2; filtro livello non verificato

