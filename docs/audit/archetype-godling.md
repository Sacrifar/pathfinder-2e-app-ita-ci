<!-- audit-summary: {"name":"archetype-godling","kind":"archetype","total":14,"A":0,"B":7,"C":2,"D":5,"P":0,"V":14} -->
# Audit archetipo: archetype-godling

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 0 · B 7 · C 2 · D 5 · P 0. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Godling Dedication | 12 | P | D | V | regole: RollOption+ActiveEffectLike; livello 12 mitico: competenza di lancio in subfeatures senza voce; flag danno dominio non letti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Claim Cardinal Domains | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Divine Invulnerability | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Heroic Weakness | 14 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Myth of Quick-Thinking | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Myth of Realm-Walking | 14 | P | C | V | regole: FlatModifier; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Receive Prayers | 14 | P | C | V | regole: RollOption+FlatModifier; FlatModifier Percezione con predicato (opzionale); nessun rif. | L |
| Absolve Sins | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Font of Life or Death | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Gird Champion | 16 | P | D | V | regole: ChoiceSet+MartialProficiency+DamageDice+CriticalSpecialization; MartialProficiency/DamageDice con flag non letti; nessun rif. | L |
| Pass Vengeful Judgment | 18 | 1a | D | V | regole: DamageAlteration; DamageAlteration non letta; nessun rif. | L |
| Sanctified Relic | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stymie the Gods | 18 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Assume Godhood | 20 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

