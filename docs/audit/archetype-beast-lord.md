<!-- audit-summary: {"name":"archetype-beast-lord","kind":"archetype","total":11,"A":0,"B":8,"C":0,"D":1,"P":2,"V":11} -->
# Audit archetipo: archetype-beast-lord

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 8 · C 0 · D 1 · P 2. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Beast Lord Dedication | 12 | P | P | V | senza regole; compagno unito gestito da beastLord.ts + BeastLordModal (livello 12 mitico); dettaglio non verificato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: BeastLordModal, ClassModalHost, beastLord, featurePlanChoices | M |
| Chosen Ward | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Guarded Domain | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| We Are One | 14 | P | B | V | regole: RollOption+EphemeralEffect; solo RollOption/EphemeralEffect non lette; nessun rif. | L |
| Bat Around | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Defend Our Union | 16 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Telepathic Union | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unified Stance | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Creature of Myth | 18 | P | D | V | regole: ChoiceSet+ItemAlteration+DamageAlteration; ChoiceSet/ItemAlteration/DamageAlteration non lette; nessun rif. | L |
| Pack of the Beast Lord | 18 | 3a | P | V | senza regole; voce in BeastLordModal/beastLord.ts; effetto numerico non verificato; rif: BeastLordModal, beastLord | L |
| One Life, Two Vessels | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Beast Lord Dedication** (Talento, liv 12, P, M): compagno unito gestito da beastLord.ts + BeastLordModal (livello 12 mitico); dettaglio non verificato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

