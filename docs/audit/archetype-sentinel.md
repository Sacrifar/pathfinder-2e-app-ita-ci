<!-- audit-summary: {"name":"archetype-sentinel","kind":"archetype","total":4,"A":0,"B":2,"C":0,"D":1,"P":1,"V":4} -->
# Audit archetipo: archetype-sentinel

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 2 · C 0 · D 1 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Sentinel Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike; ActiveEffectLike competenza armature con predicato e ChoiceSet; non verificato oltre; nessun rif. | M |
| Steel Skin | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Armor Specialist | 6 | P | D | V | regole: Resistance; Resistance condizionali per materiale/tipo di armatura non lette; nessun rif. | L |
| Armored Rebuff | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Sentinel Dedication** (Talento, liv 2, P, M): ActiveEffectLike competenza armature con predicato e ChoiceSet; non verificato oltre

