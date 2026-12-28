<!-- audit-summary: {"name":"archetype-rivethun-emissary","kind":"archetype","total":10,"A":0,"B":7,"C":0,"D":1,"P":2,"V":10} -->
# Audit archetipo: archetype-rivethun-emissary

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 0 · B 7 · C 0 · D 1 · P 2. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Rivethun Emissary Dedication | 2 | P | P | V | regole: GrantItem; Diplomazia/Religione esperte (featSkillGrants), focus spell Entreat Spirit (devotionSpellSources); Bond with Spirit via GrantItem non verificato; rif: devotionSpellSources, featSkillGrants | M |
| Emissary Familiar | 4 | P | P | V | regole: GrantItem+ActiveEffectLike; GrantItem familiare e ActiveEffectLike familiarAbilities non verificati; nessun rif. | L |
| Domain Spirit | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Kaleidoscopic Entreaty | 8 | 1a | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Rivethun Devotion | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Domain Spirit | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Consult the Spirits (Rivethun Emissary) | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Manifold Conduit | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rivethun Adept | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Emboldened with Glorious Purpose | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Rivethun Emissary Dedication** (Talento, liv 2, P, M): Diplomazia/Religione esperte (featSkillGrants), focus spell Entreat Spirit (devotionSpellSources); Bond with Spirit via GrantItem non verificato

