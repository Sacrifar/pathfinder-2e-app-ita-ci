<!-- audit-summary: {"name":"archetype-lich","kind":"archetype","total":7,"A":0,"B":5,"C":0,"D":2,"P":0,"V":7} -->
# Audit archetipo: archetype-lich

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 5 · C 0 · D 2 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Lich Dedication | 12 | P | D | V | regole: ActorTraits+GrantItem; livello 12: ActorTraits/GrantItem non letti; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Drain Soul Cage | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Enshroud Soul Cage | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hand of the Lich | 14 | P | D | V | regole: Strike+ItemAlteration+DamageDice+Note+GrantItem; Strike/ItemAlteration non lette; nessun rif. | L |
| Bolster Soul Cage | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spell Gem | 16 | P | B | V | senza regole; solo testo (riferimenti casuali); nessun rif. | L |
| Frightful Aura | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

