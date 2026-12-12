<!-- audit-summary: {"name":"archetype-hellbound-aspirant","kind":"archetype","total":10,"A":3,"B":3,"C":1,"D":2,"P":1,"V":9} -->
# Audit archetipo: archetype-hellbound-aspirant

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 3 · B 3 · C 1 · D 2 · P 1. **Verificate a mano: 9/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Hellbound Aspirant Dedication | 2 | P | P | V | regole: Resistance+GrantItem; Resistance + GrantItem; applicazione della resistenza non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Fiendish Arms | 4 | P | D | V | regole: GrantItem+Strike; regole Strike non lette; nessun rif. | L |
| Unholy Pact | 4 | P | D | V | regole: ActorTraits+Weakness+GrantItem; ActorTraits/Weakness/GrantItem non letti; competenza di lancio senza voce; nessun rif. | M |
| Devil in Disguise | 6 | P | C | V | regole: RollOption+FlatModifier; FlatModifier Inganno/CD con predicato (opzionale); nessun rif. | L |
| Infernal Magic | 6 | P | A | V | senza regole; Divine Lance a volonta' + Fear + Spiritual Armament (innateSpellSourcesArchetype); rif: innateSpellSourcesArchetype | L |
| Call Hellfire | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Infernal Anguish | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Dispute Terms | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| The Devil Inside | 12 | P | A | E | regole: Resistance; nessun rif. | - |
| Devil's Wings | 16 | P | A | V | regole: BaseSpeed; BaseSpeed fly letta da recalcMovementSenses; nessun rif. | L |

## Top lacune

1. **Hellbound Aspirant Dedication** (Talento, liv 2, P, M): Resistance + GrantItem; applicazione della resistenza non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Unholy Pact** (Talento, liv 4, D, M): ActorTraits/Weakness/GrantItem non letti; competenza di lancio senza voce

