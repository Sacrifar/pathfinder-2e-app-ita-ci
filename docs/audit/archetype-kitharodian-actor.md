<!-- audit-summary: {"name":"archetype-kitharodian-actor","kind":"archetype","total":10,"A":1,"B":6,"C":2,"D":0,"P":1,"V":10} -->
# Audit archetipo: archetype-kitharodian-actor

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 1 · B 6 · C 2 · D 0 · P 1. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Kitharodian Actor Dedication | 2 | P | A | V | regole: FlatModifier; competenze curate (featSkillGrants) + FlatModifier Esibizione/Inganno con predicato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Animal Actor | 4 | P | P | V | regole: FlatModifier+ChoiceSet+ActiveEffectLike; Natura (ActiveEffectLike con scelta) + FlatModifier con predicato; nessun rif. | L |
| Heaven's Step Offense | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Clean Take | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Monumental Maestro | 8 | P | C | V | regole: FlatModifier; FlatModifier Esibizione con predicato (opzionale); nessun rif. | L |
| Stunt Performer Stance | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bleak Humorist | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sympathetic Portrayal | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Of Lions and Wyrms | 14 | P | C | V | regole: FlatModifier; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Ruthless Orator | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

