<!-- audit-summary: {"name":"archetype-spellshot","kind":"archetype","total":6,"A":0,"B":3,"C":0,"D":2,"P":1,"V":6} -->
# Audit archetipo: archetype-spellshot

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 3 · C 0 · D 2 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Spellshot Dedication | 2 | P | P | V | regole: ActiveEffectLike; competenza di lancio e Arcano (subfeatures/ActiveEffectLike); libro e preparazione cantrip senza voce di lancio dedicata; nessun rif. | M |
| Spell-Woven Shot | 4 | P | D | V | regole: GrantItem; GrantItem (azione) non letto; nessun rif. | L |
| Fulminating Shot | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Call Gun | 8 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Phase Bullet | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Black Powder Embodiment | 18 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Spellshot Dedication** (Talento, liv 2, P, M): competenza di lancio e Arcano (subfeatures/ActiveEffectLike); libro e preparazione cantrip senza voce di lancio dedicata

