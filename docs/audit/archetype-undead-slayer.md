<!-- audit-summary: {"name":"archetype-undead-slayer","kind":"archetype","total":10,"A":0,"B":5,"C":3,"D":1,"P":1,"V":10} -->
# Audit archetipo: archetype-undead-slayer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 0 · B 5 · C 3 · D 1 · P 1. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Undead Slayer Dedication | 2 | P | P | V | regole: GrantItem; due Lore (featSkillGrants); GrantItem (Slayer's Identification) non letto; rif: featSkillGrants | L |
| Blessed Medicine | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hunter's Sanctum | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Necromantic Resistance | 4 | P | C | V | regole: FlatModifier+Resistance; FlatModifier TS con predicato (opzionale); Resistance a formula; nessun rif. | L |
| Necromantic Resistance (Undead Slayer) | 4 | P | C | V | regole: Resistance+FlatModifier; FlatModifier TS con predicato (opzionale); Resistance a formula; nessun rif. | L |
| Slayer's Strike | 4 | 2a | C | V | regole: RollOption+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Frighten Undead | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Gear Up | 6 | P | D | V | regole: GrantItem; GrantItem x2 non letti; nessun rif. | L |
| Slayer's Blessing | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Slayer's Presence | 10 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

