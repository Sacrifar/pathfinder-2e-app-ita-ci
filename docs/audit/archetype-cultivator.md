<!-- audit-summary: {"name":"archetype-cultivator","kind":"archetype","total":10,"A":2,"B":5,"C":0,"D":2,"P":1,"V":10} -->
# Audit archetipo: archetype-cultivator

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 2 · B 5 · C 0 · D 2 · P 1. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Cultivator Dedication | 2 | P | A | V | regole: ActiveEffectLike; Occultismo (ActiveEffectLike) + incantesimo devozionale e punto focus (devotionSpellSources); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: devotionSpellSources | H |
| Immortal Lightness | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lotus Above the Wind | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Three Clear Breaths | 6 | P | P | V | regole: GrantItem; GrantItem x3: concessione non verificata; nessun rif. | L |
| Wisteria-and-Peony Reunion | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cultivator's Keen Eye | 8 | P | A | V | senza regole; subfeatures.senses lifesense impreciso 30 ft (recalcMovementSenses); nessun rif. | L |
| Ghost-Path Epiphany | 10 | P | D | V | regole: ActorTraits; ActorTraits non letta; nessun rif. | L |
| Three Pecks of Dew | 10 | P | D | V | regole: ActorTraits; ActorTraits non letta; nessun rif. | L |
| The Bitter Scholar's Promotion | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| The Immortal Attains the Summit | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Cultivator Dedication** (Talento, liv 2, A, H): Occultismo (ActiveEffectLike) + incantesimo devozionale e punto focus (devotionSpellSources); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

