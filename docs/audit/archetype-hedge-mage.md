<!-- audit-summary: {"name":"archetype-hedge-mage","kind":"archetype","total":12,"A":0,"B":6,"C":0,"D":4,"P":2,"V":11} -->
# Audit archetipo: archetype-hedge-mage

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 0 · B 6 · C 0 · D 4 · P 2. **Verificate a mano: 11/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Hedge Mage Dedication | 2 | P | P | V | senza regole; competenze curate (featSkillGrants) e competenza di lancio; 'hedge-mage' NON in DEDICATION_SPELLCASTING: nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | H |
| Basic Hedge Mage Spellcasting | 4 | P | D | V | senza regole; nessun riferimento: slot da Hedge Mage non calcolati; nessun rif. | H |
| Peer Past the Hedge | 4 | P | P | V | senza regole; registro innato dell'archetipo (cantrip del feticcio); vedi note in innateSpellSourcesArchetype; nessun rif. | L |
| Tender Ministrations | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Humble Spell | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Practical Magic | 6 | P | B | E | senza regole; nessun rif. | L |
| Cantrip Supremacy | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Simple Mastery | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Keepsake of Power | 10 | P | D | V | regole: ActiveEffectLike; resources.investiture.max non letta; nessun rif. | L |
| Expert Hedge Mage Spellcasting | 12 | P | D | V | senza regole; competenza in subfeatures senza voce di lancio; nessun rif. | M |
| Community Needs | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Hedge Mage Spellcasting | 18 | P | D | V | senza regole; competenza in subfeatures senza voce di lancio; nessun rif. | M |

## Top lacune

1. **Hedge Mage Dedication** (Talento, liv 2, P, H): competenze curate (featSkillGrants) e competenza di lancio; 'hedge-mage' NON in DEDICATION_SPELLCASTING: nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Hedge Mage Spellcasting** (Talento, liv 4, D, H): nessun riferimento: slot da Hedge Mage non calcolati
3. **Expert Hedge Mage Spellcasting** (Talento, liv 12, D, M): competenza in subfeatures senza voce di lancio
4. **Master Hedge Mage Spellcasting** (Talento, liv 18, D, M): competenza in subfeatures senza voce di lancio

