<!-- audit-summary: {"name":"archetype-scout","kind":"archetype","total":7,"A":1,"B":4,"C":0,"D":2,"P":0,"V":7} -->
# Audit archetipo: archetype-scout

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 1 · B 4 · C 0 · D 2 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Scout Dedication | 2 | P | D | V | regole: AdjustModifier; AdjustModifier iniziativa non letto; nessun rif. | L |
| Rebel's Map | 4 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Scout's Charge | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Terrain Scout | 4 | P | D | V | regole: GrantItem; GrantItem x2 non letti; nessun rif. | L |
| Fleeting Shadow | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Scout's Speed | 6 | P | A | V | regole: FlatModifier+AdjustModifier; FlatModifier velocita' di terra +10 (activeRules); bonus di viaggio testo; rif: activeRules | L |
| Scout's Pounce | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

