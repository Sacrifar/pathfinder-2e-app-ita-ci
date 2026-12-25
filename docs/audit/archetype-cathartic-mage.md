<!-- audit-summary: {"name":"archetype-cathartic-mage","kind":"archetype","total":7,"A":3,"B":2,"C":0,"D":1,"P":1,"V":7} -->
# Audit archetipo: archetype-cathartic-mage

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 3 · B 2 · C 0 · D 1 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Cathartic Mage Dedication | 2 | P | P | V | regole: GrantItem; competenza di lancio (subfeatures) e voce di incantesimi (dedicationSpellcasting 'cathartic', con Basic Cathartic Spellcasting); GrantItem delle emozioni: concessione non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: dedicationSpellcasting, featChoiceParsing | H |
| Basic Cathartic Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting cathartic); nessun rif. | H |
| Cathartic Focus Spell | 4 | P | D | V | senza regole; incantesimo focus dell'emozione: non registrato (nessun riferimento in archetypeSpellFeats/devotionSpellSources); nessun rif. | M |
| Work Yourself Up | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Cathartic Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Infectious Emotions | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Cathartic Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Cathartic Mage Dedication** (Talento, liv 2, P, H): competenza di lancio (subfeatures) e voce di incantesimi (dedicationSpellcasting 'cathartic', con Basic Cathartic Spellcasting); GrantItem delle emozioni: concessione non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Cathartic Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 spontanei (dedicationSpellcasting cathartic)
3. **Cathartic Focus Spell** (Talento, liv 4, D, M): incantesimo focus dell'emozione: non registrato (nessun riferimento in archetypeSpellFeats/devotionSpellSources)

