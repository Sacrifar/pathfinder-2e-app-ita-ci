<!-- audit-summary: {"name":"archetype-shieldmarshal","kind":"archetype","total":4,"A":0,"B":1,"C":1,"D":1,"P":1,"V":4} -->
# Audit archetipo: archetype-shieldmarshal

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 1 · C 1 · D 1 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Shieldmarshal Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; Societa' addestrata/esperta (ActiveEffectLike); GrantItem non letto; nessun rif. | L |
| Consolidated Overlay Panopticon | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Equitable Defense | 8 | R | C | V | regole: RollOption+Resistance; Resistance con predicato (reazione, opzionale); nessun rif. | L |
| Counterclockwork Focus | 10 | P | D | V | regole: RollOption+DamageDice+AdjustStrike; DamageDice/AdjustStrike con predicato non letti; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

