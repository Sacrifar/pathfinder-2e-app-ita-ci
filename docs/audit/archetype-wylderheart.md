<!-- audit-summary: {"name":"archetype-wylderheart","kind":"archetype","total":8,"A":0,"B":5,"C":1,"D":1,"P":1,"V":8} -->
# Audit archetipo: archetype-wylderheart

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 5 · C 1 · D 1 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Wylderheart Dedication | 2 | P | P | V | regole: FlatModifier+ActiveEffectLike+GrantItem; Demon Lore (featSkillGrants); FlatModifier iniziativa con predicato (opzionale), GrantItem non letto; rif: featSkillGrants | L |
| Demon-Hunting Companion | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wyldsinger | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Blessed Sentinel | 6 | 2a | D | V | regole: RollOption+DamageDice+DamageAlteration+ItemAlteration; DamageAlteration/ItemAlteration non lette; nessun rif. | L |
| Primal Guardian | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wild Dance | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fiend Slayer | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sacred Weapon | 18 | P | C | V | regole: Note+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

