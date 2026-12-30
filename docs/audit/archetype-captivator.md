<!-- audit-summary: {"name":"archetype-captivator","kind":"archetype","total":11,"A":1,"B":6,"C":0,"D":0,"P":4,"V":11} -->
# Audit archetipo: archetype-captivator

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 1 · B 6 · C 0 · D 0 · P 4. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Captivator Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike; abilita' (ActiveEffectLike/ChoiceSet), competenza di lancio e scelte incantesimi (featChoiceOptions); captivator NON e' in DEDICATION_SPELLCASTING: nessuna voce di lancio verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: captivatorFeats, pathbuilderImport | H |
| Basic Captivator Spellcasting | 4 | P | P | V | regole: ChoiceSet; ChoiceSet di incantesimi innati occulti (featChoiceOptions); voce di lancio non verificata; rif: captivatorFeats, prereqValidator | H |
| Heightened Captivation | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Captivating Intensity | 8 | P | A | V | senza regole; +1 uso/giorno degli incantesimi innati occulti captivator (captivatorFeats.getEffectiveInnateSpellMaxUses, RestModal); rif: captivatorFeats | L |
| Countercharm | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Captivator Spellcasting | 10 | P | P | V | regole: ChoiceSet; ChoiceSet di incantesimi + competenza (subfeatures); non verificato oltre; rif: featChoiceOptions | M |
| Reactive Charm | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Beguiling Aura | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Effortless Captivation | 14 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Captivator Spellcasting | 16 | P | P | V | regole: ChoiceSet; ChoiceSet di incantesimi + competenza (subfeatures); non verificato oltre; nessun rif. | M |
| Look Again | 18 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Captivator Dedication** (Talento, liv 2, P, H): abilita' (ActiveEffectLike/ChoiceSet), competenza di lancio e scelte incantesimi (featChoiceOptions); captivator NON e' in DEDICATION_SPELLCASTING: nessuna voce di lancio verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Captivator Spellcasting** (Talento, liv 4, P, H): ChoiceSet di incantesimi innati occulti (featChoiceOptions); voce di lancio non verificata
3. **Expert Captivator Spellcasting** (Talento, liv 10, P, M): ChoiceSet di incantesimi + competenza (subfeatures); non verificato oltre
4. **Master Captivator Spellcasting** (Talento, liv 16, P, M): ChoiceSet di incantesimi + competenza (subfeatures); non verificato oltre

