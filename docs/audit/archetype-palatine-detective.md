<!-- audit-summary: {"name":"archetype-palatine-detective","kind":"archetype","total":9,"A":0,"B":4,"C":0,"D":5,"P":0,"V":9} -->
# Audit archetipo: archetype-palatine-detective

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 0 · B 4 · C 0 · D 5 · P 0. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Palatine Detective Dedication | 2 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Esoteric Spellcasting | 4 | P | D | V | regole: ChoiceSet; ChoiceSet di incantesimo innato: nessun codice; nessun rif. | L |
| Text Decoder | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Palatine Enchantment | 6 | P | D | V | regole: RollOption+AdjustStrike; AdjustStrike non letta; nessun rif. | L |
| Challenge Insight | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Palatine Strike | 8 | P | D | V | regole: RollOption+DamageAlteration; DamageAlteration non letta; nessun rif. | L |
| Cursebreaker | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Open the Blazing Eye | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Esoteric Spellcasting | 12 | P | D | V | regole: ChoiceSet; competenza in subfeatures senza voce di lancio; nessun rif. | M |

## Top lacune

1. **Greater Esoteric Spellcasting** (Talento, liv 12, D, M): competenza in subfeatures senza voce di lancio

