<!-- audit-summary: {"name":"archetype-stalwart-defender","kind":"archetype","total":13,"A":1,"B":6,"C":3,"D":3,"P":0,"V":13} -->
# Audit archetipo: archetype-stalwart-defender

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 13 · A 1 · B 6 · C 3 · D 3 · P 0. **Verificate a mano: 13/13**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (13)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Stalwart Defender Dedication | 2 | P | D | V | regole: GrantItem; GrantItem (Tenacious Stance) non letto; nessun rif. | L |
| Mountain Skin | 4 | P | A | V | regole: ActiveEffectLike; armature media/pesante addestrate (subfeatures, ActiveEffectLike defenses); nessun rif. | M |
| Stalwart Song | 4 | R | C | V | regole: RollOption+FlatModifier; FlatModifier TS con predicato (reazione, opzionale); nessun rif. | L |
| Tunnel Wall | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Crushing Step | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Gravel Guts | 6 | P | C | V | regole: FlatModifier+Note; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Upset Balance | 6 | R | C | V | regole: FlatModifier; FlatModifier Atletica con predicato (reazione, opzionale); nessun rif. | L |
| Rupture Stomp | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stalwart Chant | 8 | P | D | V | regole: ItemAlteration+RollOption+Resistance; ItemAlteration/Resistance con predicato non lette; nessun rif. | L |
| Unshaken in Iron | 8 | P | D | V | regole: Resistance; Resistance dipendenti da specializzazione armatura non lette; nessun rif. | L |
| Gathering Moss | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cracked Mountain | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stone Body | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

