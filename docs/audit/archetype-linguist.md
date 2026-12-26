<!-- audit-summary: {"name":"archetype-linguist","kind":"archetype","total":7,"A":0,"B":4,"C":2,"D":0,"P":1,"V":7} -->
# Audit archetipo: archetype-linguist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 4 · C 2 · D 0 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Linguist Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; Societa' (ChoiceSet+ActiveEffectLike, upgrade se gia' addestrata) + GrantItem lingue; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Multilingual Cipher | 4 | P | C | V | regole: FlatModifier; FlatModifier prove con predicato (opzionale); nessun rif. | L |
| Phonetic Training | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spot Translate | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Analyze Idiolect | 6 | P | C | V | regole: FlatModifier+RollOption; FlatModifier Inganno con predicato (opzionale); nessun rif. | L |
| Read Shibboleths | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Crude Communication | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Linguist Dedication** (Talento, liv 2, P, M): Societa' (ChoiceSet+ActiveEffectLike, upgrade se gia' addestrata) + GrantItem lingue; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

