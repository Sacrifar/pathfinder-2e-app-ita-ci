<!-- audit-summary: {"name":"archetype-pactbinder","kind":"archetype","total":15,"A":2,"B":5,"C":0,"D":2,"P":6,"V":15} -->
# Audit archetipo: archetype-pactbinder

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 15 · A 2 · B 5 · C 0 · D 2 · P 6. **Verificate a mano: 15/15**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (15)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Pactbinder Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; abilita' via ChoiceSet+ActiveEffectLike, Diplomazia, GrantItem patto; patti solo parzialmente concessi; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Pact of Fey Glamour | 4 | P | A | V | senza regole; incantesimi innati in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |
| Pact of Huldra's Renewal | 4 | P | A | V | senza regole; incantesimi innati in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |
| Sociable Vow | 4 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Pact of Draconic Fury | 6 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Ouroboric Pact | 8 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Pact of Infernal Prowess | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pact of the Nightblossom | 10 | P | D | V | regole: AdjustDegreeOfSuccess; AdjustDegreeOfSuccess non letta; nessun rif. | L |
| Pact of the Crossroads | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pact of the Final Breath | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pact of Eldritch Eyes | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pact of the Death Hunter | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pact of the Fey Paths | 14 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Pact of the Rune Dragon | 16 | P | P | V | senza regole; subfeatures languages.slots 10 (da verificare); resto testo; nessun rif. | L |
| Pact of the Living Pact | 18 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |

## Top lacune

1. **Pactbinder Dedication** (Talento, liv 2, P, M): abilita' via ChoiceSet+ActiveEffectLike, Diplomazia, GrantItem patto; patti solo parzialmente concessi; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

