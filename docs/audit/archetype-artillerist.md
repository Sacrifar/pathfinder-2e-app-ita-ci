<!-- audit-summary: {"name":"archetype-artillerist","kind":"archetype","total":7,"A":0,"B":5,"C":0,"D":2,"P":0,"V":7} -->
# Audit archetipo: archetype-artillerist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 5 · C 0 · D 2 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Artillerist Dedication | 2 | P | D | V | senza regole; nessuna regola ne riferimento: competenze con cannoni/assistenza artiglieria assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Named Artillery | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shorthanded | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cannon Corner Shot | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Field Artillery | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Live Ammunition | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Siege Engineer | 16 | P | D | V | regole: GrantItem+ItemAlteration; GrantItem/ItemAlteration non lette; nessun rif. | L |

## Top lacune

1. **Artillerist Dedication** (Talento, liv 2, D, M): nessuna regola ne riferimento: competenze con cannoni/assistenza artiglieria assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

