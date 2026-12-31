<!-- audit-summary: {"name":"archetype-alkenstar-agent","kind":"archetype","total":4,"A":0,"B":2,"C":1,"D":0,"P":1,"V":4} -->
# Audit archetipo: archetype-alkenstar-agent

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 2 · C 1 · D 0 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Alkenstar Agent Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; Inganno (ActiveEffectLike) e GrantItem; resto testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Loose Cannon | 4 | 1a | C | V | regole: RollOption+FlatModifier+Note; FlatModifier danno armi da fuoco con predicato (opzionale per tiro); 'non gia' attaccato' non tracciato; nessun rif. | L |
| Prepare Papers | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Flash Your Badge | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Alkenstar Agent Dedication** (Talento, liv 2, P, M): Inganno (ActiveEffectLike) e GrantItem; resto testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

