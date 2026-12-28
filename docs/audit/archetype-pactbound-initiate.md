<!-- audit-summary: {"name":"archetype-pactbound-initiate","kind":"archetype","total":6,"A":0,"B":1,"C":1,"D":2,"P":2,"V":6} -->
# Audit archetipo: archetype-pactbound-initiate

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 1 · C 1 · D 2 · P 2. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Pactbound Dedication | 2 | P | P | V | regole: Resistance; Resistance al freddo letta dal motore (valore a formula non verificato); Hide/Sneak nella neve solo testo; nessun rif. | L |
| Ice Crafter | 4 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Crown of the Saumen Kar | 6 | P | P | V | regole: Strike+FlatModifier; Scent 30 ft impreciso (subfeatures); Strike (corna) e FlatModifier furtivita' con predicato non letti; nessun rif. | L |
| Frostbite Runes | 12 | P | C | V | regole: FlatModifier; FlatModifier con predicato (opzionale); danno corna non letto; nessun rif. | L |
| Curse of the Saumen Kar | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bound in Ice | 16 | P | D | V | regole: Resistance+CreatureSize+GrantItem; CreatureSize/Resistance/GrantItem: taglia Grande e resistenze non verificate per l'archetipo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

