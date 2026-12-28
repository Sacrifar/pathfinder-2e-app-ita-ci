<!-- audit-summary: {"name":"archetype-lastwall-sentry","kind":"archetype","total":23,"A":0,"B":16,"C":3,"D":3,"P":1,"V":23} -->
# Audit archetipo: archetype-lastwall-sentry

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 23 · A 0 · B 16 · C 3 · D 3 · P 1. **Verificate a mano: 23/23**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (23)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Lastwall Sentry Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; Atletica (ActiveEffectLike) + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Always Ready | 4 | P | C | V | regole: ActiveEffectLike+FlatModifier; FlatModifier iniziativa con predicato; attributes.flanking non letto; nessun rif. | L |
| Bless Shield | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Eye of Ozem | 4 | P | C | V | regole: FlatModifier; FlatModifier iniziativa con predicato (opzionale); nessun rif. | L |
| Familiar Foe | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Final Rest | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Nonlethal Takedown | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rescuer's Press | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Grave Sense | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Practiced Opposition | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Repulse the Wicked | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sacred Armaments | 6 | P | D | V | regole: AdjustStrike; AdjustStrike non letta; nessun rif. | L |
| Flashing Shield | 8 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Necromantic Bulwark | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Necromantic Tenacity | 8 | P | D | V | regole: AdjustDegreeOfSuccess+Note; AdjustDegreeOfSuccess non letta; nessun rif. | L |
| Lastwall Warden | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| No Stranger to Death | 12 | P | C | V | regole: FlatModifier+AdjustModifier; FlatModifier TS con predicato; AdjustModifier non letta; nessun rif. | L |
| Resolute Defender | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Thwart Evil | 14 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Withstand Death | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spirit of Vigil | 18 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike attributes.dying.max non letta (dyingMax dai talenti generali); nessun rif. | L |
| Uncanny Vitae | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cenotaph Stance | 20 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Lastwall Sentry Dedication** (Talento, liv 2, P, M): Atletica (ActiveEffectLike) + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

