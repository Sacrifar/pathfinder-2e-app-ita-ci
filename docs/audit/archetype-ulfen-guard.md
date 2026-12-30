<!-- audit-summary: {"name":"archetype-ulfen-guard","kind":"archetype","total":7,"A":0,"B":3,"C":1,"D":2,"P":1,"V":7} -->
# Audit archetipo: archetype-ulfen-guard

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 3 · C 1 · D 2 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ulfen Guard Dedication | 2 | P | P | V | regole: GrantItem; Warfare Lore (featSkillGrants); GrantItem (Designate Ally) non letto; rif: featSkillGrants | L |
| Defender's Grit | 4 | P | D | V | regole: GrantItem; GrantItem (Diehard) non letto; nessun rif. | L |
| Guard's Fury | 4 | P | D | V | regole: GrantItem+FlatModifier+RollOption+AdjustModifier; GrantItem, AdjustModifier danno con predicato non letti; nessun rif. | L |
| Guarded Mind | 6 | L | C | V | regole: FlatModifier; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Wounded Party | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tight Follower | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Protective Strike | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

