<!-- audit-summary: {"name":"archetype-butterfly-blade","kind":"archetype","total":6,"A":1,"B":4,"C":0,"D":1,"P":0,"V":5} -->
# Audit archetipo: archetype-butterfly-blade

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 4 · C 0 · D 1 · P 0. **Verificate a mano: 5/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Butterfly Blade Dedication | 4 | P | A | V | senza regole; Inganno+Furtivita' addestrate o esperte se gia' addestrate (featSkillGrants); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Butterfly's Kiss | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Butterfly's Sting | 6 | P | D | E | regole: ActiveEffectLike+GrantItem+RollOption; chiavi non lette: GrantItem; nessun rif. | M |
| Mastermind's Eye | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Deadly Butterfly | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Innocent Butterfly | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Butterfly's Sting** (Talento, liv 6, D, M): chiavi non lette: GrantItem

