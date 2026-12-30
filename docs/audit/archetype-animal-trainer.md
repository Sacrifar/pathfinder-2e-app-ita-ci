<!-- audit-summary: {"name":"archetype-animal-trainer","kind":"archetype","total":6,"A":4,"B":0,"C":0,"D":1,"P":1,"V":6} -->
# Audit archetipo: archetype-animal-trainer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 4 · B 0 · C 0 · D 1 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Animal Trainer Dedication | 2 | P | A | V | senza regole; compagno animale giovane con Esibizione al posto della sua abilita' (pets.ts, PetsPanel); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: companionStage | H |
| Beast Speaker | 4 | P | P | V | regole: FlatModifier; FlatModifier Diplomazia +2 con predicato (opzionale); incantesimo innato Speak with Animals non gestito (solo testo); nessun rif. | L |
| Mature Trained Companion | 6 | P | A | V | senza regole; compagno maturo con Esibizione esperta e manovra avanzata (pets.ts companionStage); rif: companionStage | M |
| Insistent Command | 8 | P | D | V | regole: AdjustDegreeOfSuccess; AdjustDegreeOfSuccess non letta; nessun rif. | L |
| Splendid Companion | 12 | P | A | V | senza regole; compagno agile/selvaggio, Esibizione maestra (pets.ts); rif: companionStage | M |
| Specialized Companion (Animal Trainer) | 18 | P | A | V | senza regole; specializzazione e Esibizione leggendaria (pets.ts); rif: companionStage | M |

## Top lacune

1. **Animal Trainer Dedication** (Talento, liv 2, A, H): compagno animale giovane con Esibizione al posto della sua abilita' (pets.ts, PetsPanel); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

