<!-- audit-summary: {"name":"archetype-sorcerer","kind":"archetype","total":8,"A":6,"B":0,"C":1,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-sorcerer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 6 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Sorcerer Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem; stirpe, abilita', repertorio e competenza (archetypeSpellFeats, bloodlineSkills, featChoiceParsing); rif: archetypeSpellFeats, bloodlineSkills | H |
| Basic Blood Potency | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento stregone 1-2; filtro livello non verificato; nessun rif. | M |
| Basic Bloodline Spell | 4 | P | A | V | senza regole; incantesimo di stirpe in devotionSpellSources/archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Basic Sorcerer Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting); nessun rif. | M |
| Advanced Blood Potency | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento stregone (meta' livello) non offerta; nessun rif. | M |
| Bloodline Breadth | 8 | P | A | V | senza regole; ampiezza del repertorio (dedicationSpellcasting); rif: dedicationSpellcasting | M |
| Expert Sorcerer Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Sorcerer Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Sorcerer Dedication** (Talento, liv 2, A, H): stirpe, abilita', repertorio e competenza (archetypeSpellFeats, bloodlineSkills, featChoiceParsing)
2. **Basic Blood Potency** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento stregone 1-2; filtro livello non verificato

